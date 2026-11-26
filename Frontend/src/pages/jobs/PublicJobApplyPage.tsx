import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { jobPostApi } from '../../api/jobPost.api';
import { applicationApi } from '../../api/application.api';
import { JobPost } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
  Briefcase,
  Building2,
  MapPin,
  Clock,
  DollarSign,
  Calendar,
  Award,
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User,
  Linkedin,
  Globe,
  Sparkles,
  ArrowRight,
  Check,
  Share2,
  X,
} from 'lucide-react';

interface InterviewerAvailabilitySlot {
  date?: string;
  startTime?: string;
  endTime?: string;
  dayOfWeek?: number | string;
  slot?: string;
  durationMinutes?: number;
}

interface BookedSlot {
  start: string;
  end: string;
  interviewerId: number;
}

interface AssignedInterviewerInfo {
  id: number;
  availability: InterviewerAvailabilitySlot[];
}

interface PublicJobDetails extends JobPost {
  companyName?: string;
  hide_salary?: boolean;
  salaryRange?: string;
  assignedInterviewersCount?: number;
  assignedInterviewers?: AssignedInterviewerInfo[];
  interviewerAvailability?: InterviewerAvailabilitySlot[];
  bookedSlots?: BookedSlot[];
}

const DAY_NAME_TO_INDEX: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const parseTimeToMinutes = (timeStr: string): number | null => {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  return parseInt(match[1], 10) * 60 + parseInt(match[2], 10);
};

const isSlotWithinRules = (
  slotDate: Date,
  durationMinutes: number,
  rules: InterviewerAvailabilitySlot[]
): boolean => {
  if (!Array.isArray(rules) || rules.length === 0) return true;

  const slotStartMs = slotDate.getTime();
  const slotEndMs = slotStartMs + durationMinutes * 60_000;
  const dayOfWeekNum = slotDate.getDay();
  const isoDateString = `${slotDate.getFullYear()}-${String(slotDate.getMonth() + 1).padStart(2, '0')}-${String(slotDate.getDate()).padStart(2, '0')}`;
  const slotStartMins = slotDate.getHours() * 60 + slotDate.getMinutes();
  const slotEndMins = slotStartMins + durationMinutes;

  for (const rule of rules) {
    if (!rule || typeof rule !== 'object') continue;

    if (rule.slot) {
      const s = new Date(rule.slot);
      if (!isNaN(s.getTime())) {
        const sEnd = s.getTime() + (rule.durationMinutes || 60) * 60_000;
        if (slotStartMs >= s.getTime() && slotEndMs <= sEnd) return true;
      }
      continue;
    }

    if (rule.date && rule.date === isoDateString && rule.startTime && rule.endTime) {
      const startMins = parseTimeToMinutes(rule.startTime);
      const endMins = parseTimeToMinutes(rule.endTime);
      if (startMins !== null && endMins !== null) {
        if (slotStartMins >= startMins && slotEndMins <= endMins) return true;
      }
      continue;
    }

    if (rule.dayOfWeek !== undefined && rule.startTime && rule.endTime) {
      let targetDay: number | undefined;
      if (typeof rule.dayOfWeek === 'number') {
        targetDay = rule.dayOfWeek;
      } else if (typeof rule.dayOfWeek === 'string') {
        const parsedNum = parseInt(rule.dayOfWeek, 10);
        if (!isNaN(parsedNum) && parsedNum >= 0 && parsedNum <= 6) {
          targetDay = parsedNum;
        } else {
          targetDay = DAY_NAME_TO_INDEX[rule.dayOfWeek.trim().toLowerCase()];
        }
      }

      if (targetDay === dayOfWeekNum) {
        const startMins = parseTimeToMinutes(rule.startTime);
        const endMins = parseTimeToMinutes(rule.endTime);
        if (startMins !== null && endMins !== null) {
          if (slotStartMins >= startMins && slotEndMins <= endMins) return true;
        }
      }
      continue;
    }

    if (rule.startTime && rule.endTime) {
      const sDate = new Date(rule.startTime);
      const eDate = new Date(rule.endTime);
      if (!isNaN(sDate.getTime()) && !isNaN(eDate.getTime())) {
        if (slotStartMs >= sDate.getTime() && slotEndMs <= eDate.getTime()) return true;
      }
    }
  }

  return false;
};

// Formats a Date object into 12-hour AM/PM format (e.g. "10:30 AM", "2:00 PM")
const formatSlotTime12h = (date: Date): string => {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

// Standard business hour slots if interviewer has no specific slots configured
const DEFAULT_BUSINESS_HOURS = [
  { hours: 9, minutes: 30 },
  { hours: 10, minutes: 30 },
  { hours: 11, minutes: 45 },
  { hours: 14, minutes: 0 },
  { hours: 15, minutes: 30 },
  { hours: 16, minutes: 45 },
];

export const PublicJobApplyPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [job, setJob] = useState<PublicJobDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [currentCity, setCurrentCity] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [currentSalary, setCurrentSalary] = useState('');
  const [expectedSalary, setExpectedSalary] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  // Resume State
  const [resumeMode, setResumeMode] = useState<'file' | 'url'>('file');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeUrl, setResumeUrl] = useState('');

  // Selected Date and Selected Slots State
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);
  const [selectedSlotIsos, setSelectedSlotIsos] = useState<string[]>([]);
  const [slotLimitNotice, setSlotLimitNotice] = useState<string | null>(null);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Check if job deadline is crossed
  const isDeadlinePassed = useMemo(() => {
    if (!job?.applicationDeadline) return false;
    const deadline = new Date(job.applicationDeadline);
    if (isNaN(deadline.getTime())) return false;
    const deadlineEnd = new Date(deadline);
    // If deadline time is midnight UTC (00:00:00), allow until end of that calendar day UTC
    if (deadline.getUTCHours() === 0 && deadline.getUTCMinutes() === 0 && deadline.getUTCSeconds() === 0) {
      deadlineEnd.setUTCHours(23, 59, 59, 999);
    }
    return new Date() > deadlineEnd;
  }, [job?.applicationDeadline]);

  const isLimitReached = Boolean(job?.isApplicationLimitReached);
  const isClosed = Boolean(job?.status === 'closed' || isDeadlinePassed || isLimitReached);

  useEffect(() => {
    const fetchJob = async () => {
      if (!id) return;
      try {
        setLoading(true);
        setError(null);
        const res = await jobPostApi.getPublicById(Number(id));
        const data = (res.data as any)?.data || res.data;
        if (data) {
          setJob(data);
        } else {
          setError('Job post not found or has been removed.');
        }
      } catch (err: any) {
        console.error('Failed to load public job post', err);
        setError(
          err.response?.data?.message ||
          err.message ||
          'Unable to load job posting. Please check the link and try again.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
  }, [id]);

  // Update document title and Open Graph meta tags for LinkedIn & social crawlers
  useEffect(() => {
    if (!job) return;

    document.title = `${job.title} | ${job.companyName || 'Careers'}`;

    const setMetaTag = (attrName: string, attrVal: string, contentVal: string) => {
      let meta = document.querySelector(`meta[${attrName}="${attrVal}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attrName, attrVal);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', contentVal);
    };

    const locationStr = job.location ? ` • ${job.location}` : '';
    const salaryStr = !job.hideSalary && job.salary ? ` • ${job.salary}` : '';
    const desc = `Join ${job.companyName || 'our team'} as ${job.title}${locationStr}${salaryStr}. Apply directly online.`;

    setMetaTag('property', 'og:title', `We're Hiring: ${job.title}`);
    setMetaTag('property', 'og:description', desc);
    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:url', window.location.href);
    setMetaTag('property', 'og:site_name', job.companyName || 'Careers Portal');
    setMetaTag('name', 'description', desc);
    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', `We're Hiring: ${job.title} at ${job.companyName || 'Careers'}`);
    setMetaTag('name', 'twitter:description', desc);
  }, [job]);

  // Compute available 5 upcoming days and their slots based on interviewer availability & booked slots
  const calendarDays = useMemo(() => {
    const rawAvailability = job?.interviewerAvailability || [];
    const hasRawAvailability = Array.isArray(rawAvailability) && rawAvailability.length > 0;
    const bookedSlots = job?.bookedSlots || [];
    const assignedInterviewers = job?.assignedInterviewers || [];
    const assignedCount =
      job?.assignedInterviewersCount ||
      (assignedInterviewers.length > 0 ? assignedInterviewers.length : 1);

    const isSlotFilled = (slotDate: Date, duration = 60): boolean => {
      if (!bookedSlots || bookedSlots.length === 0) return false;
      const slotStart = slotDate.getTime();
      const slotEnd = slotStart + duration * 60_000;

      if (assignedInterviewers && assignedInterviewers.length > 0) {
        let availableInterviewersCount = 0;
        let bookedInterviewersCount = 0;

        for (const interviewer of assignedInterviewers) {
          const isAvail = isSlotWithinRules(slotDate, duration, interviewer.availability);
          if (!isAvail) continue;
          availableInterviewersCount++;

          const isBooked = bookedSlots.some((b) => {
            if (b.interviewerId !== interviewer.id) return false;
            const bStart = new Date(b.start).getTime();
            const bEnd = new Date(b.end).getTime();
            return Math.max(slotStart, bStart) < Math.min(slotEnd, bEnd);
          });

          if (isBooked) {
            bookedInterviewersCount++;
          }
        }

        if (availableInterviewersCount > 0 && bookedInterviewersCount >= availableInterviewersCount) {
          return true;
        }
        return false;
      }

      // Fallback check against total overlapping bookings
      const overlapping = bookedSlots.filter((b) => {
        const bStart = new Date(b.start).getTime();
        const bEnd = new Date(b.end).getTime();
        return Math.max(slotStart, bStart) < Math.min(slotEnd, bEnd);
      });

      return overlapping.length >= assignedCount;
    };

    const days = [];
    const now = new Date();

    for (let i = 1; i <= 5; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() + i);
      d.setHours(0, 0, 0, 0);

      const isTomorrow = i === 1;
      const weekday = d.toLocaleDateString(undefined, { weekday: 'short' });
      const monthDay = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const isoDateString = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const dayOfWeekNum = d.getDay(); // 0 is Sunday, 1 is Monday ...

      let daySlots: { label: string; dateObj: Date; isoString: string; isFilled: boolean }[] = [];

      if (hasRawAvailability) {
        // Filter slots that fall within interviewer availability
        for (const rule of rawAvailability) {
          if (!rule || typeof rule !== 'object') continue;

          // 1. Direct slot datetime
          if (rule.slot) {
            const slotDate = new Date(rule.slot);
            if (!isNaN(slotDate.getTime())) {
              const ruleDateStr = `${slotDate.getFullYear()}-${String(slotDate.getMonth() + 1).padStart(2, '0')}-${String(slotDate.getDate()).padStart(2, '0')}`;
              if (ruleDateStr === isoDateString && slotDate.getTime() > now.getTime()) {
                const label = formatSlotTime12h(slotDate);
                daySlots.push({
                  label,
                  dateObj: slotDate,
                  isoString: slotDate.toISOString(),
                  isFilled: isSlotFilled(slotDate, rule.durationMinutes || 60),
                });
              }
            }
            continue;
          }

          // 2. Date specific availability (e.g. date: "2026-11-25", startTime: "10:00", endTime: "16:00")
          if (rule.date && rule.date === isoDateString && rule.startTime && rule.endTime) {
            const startMins = parseTimeToMinutes(rule.startTime);
            const endMins = parseTimeToMinutes(rule.endTime);
            if (startMins !== null && endMins !== null && endMins > startMins) {
              const step =
                rule.durationMinutes && rule.durationMinutes >= 15 && rule.durationMinutes <= 120
                  ? rule.durationMinutes
                  : 60;
              for (let m = startMins; m + 30 <= endMins; m += step) {
                const slotDate = new Date(d);
                slotDate.setHours(Math.floor(m / 60), m % 60, 0, 0);
                if (slotDate.getTime() > now.getTime()) {
                  const label = formatSlotTime12h(slotDate);
                  daySlots.push({
                    label,
                    dateObj: slotDate,
                    isoString: slotDate.toISOString(),
                    isFilled: isSlotFilled(slotDate, step),
                  });
                }
              }
            }
            continue;
          }

          // 3. Day of week recurring availability (e.g. dayOfWeek: 2 or "tuesday")
          if (rule.dayOfWeek !== undefined && rule.startTime && rule.endTime) {
            let targetDay: number | undefined;
            if (typeof rule.dayOfWeek === 'number') {
              targetDay = rule.dayOfWeek;
            } else if (typeof rule.dayOfWeek === 'string') {
              const parsedNum = parseInt(rule.dayOfWeek, 10);
              if (!isNaN(parsedNum) && parsedNum >= 0 && parsedNum <= 6) {
                targetDay = parsedNum;
              } else {
                targetDay = DAY_NAME_TO_INDEX[rule.dayOfWeek.trim().toLowerCase()];
              }
            }

            if (targetDay === dayOfWeekNum) {
              const startMins = parseTimeToMinutes(rule.startTime);
              const endMins = parseTimeToMinutes(rule.endTime);
              if (startMins !== null && endMins !== null && endMins > startMins) {
                const step =
                  rule.durationMinutes && rule.durationMinutes >= 15 && rule.durationMinutes <= 120
                    ? rule.durationMinutes
                    : 60;
                for (let m = startMins; m + 30 <= endMins; m += step) {
                  const slotDate = new Date(d);
                  slotDate.setHours(Math.floor(m / 60), m % 60, 0, 0);
                  if (slotDate.getTime() > now.getTime()) {
                    const label = formatSlotTime12h(slotDate);
                    daySlots.push({
                      label,
                      dateObj: slotDate,
                      isoString: slotDate.toISOString(),
                      isFilled: isSlotFilled(slotDate, step),
                    });
                  }
                }
              }
            }
            continue;
          }

          // 4. General startTime and endTime (e.g. ISO range)
          if (rule.startTime && rule.endTime) {
            const sDate = new Date(rule.startTime);
            const eDate = new Date(rule.endTime);
            if (!isNaN(sDate.getTime()) && !isNaN(eDate.getTime())) {
              const sDateStr = `${sDate.getFullYear()}-${String(sDate.getMonth() + 1).padStart(2, '0')}-${String(sDate.getDate()).padStart(2, '0')}`;
              if (sDateStr === isoDateString) {
                const startMins = sDate.getHours() * 60 + sDate.getMinutes();
                const endMins = eDate.getHours() * 60 + eDate.getMinutes();
                const step =
                  rule.durationMinutes && rule.durationMinutes >= 15 && rule.durationMinutes <= 120
                    ? rule.durationMinutes
                    : 60;
                for (let m = startMins; m + 30 <= endMins; m += step) {
                  const slotDate = new Date(d);
                  slotDate.setHours(Math.floor(m / 60), m % 60, 0, 0);
                  if (slotDate.getTime() > now.getTime()) {
                    const label = formatSlotTime12h(slotDate);
                    daySlots.push({
                      label,
                      dateObj: slotDate,
                      isoString: slotDate.toISOString(),
                      isFilled: isSlotFilled(slotDate, step),
                    });
                  }
                }
              }
            }
          }
        }

        // Deduplicate daySlots by timestamp and attach isFilled
        const seen = new Set<number>();
        daySlots = daySlots
          .filter((s) => {
            const ts = s.dateObj.getTime();
            if (seen.has(ts)) return false;
            seen.add(ts);
            return true;
          })
          .map((s) => ({
            ...s,
            isFilled: isSlotFilled(s.dateObj),
          }));
        daySlots.sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime());
      }

      days.push({
        date: d,
        isoDateString,
        labelDay: isTomorrow ? 'Tomorrow' : weekday,
        labelDate: monthDay,
        slots: daySlots,
        isAvailable: daySlots.some((s) => !s.isFilled),
      });
    }

    const totalInterviewerSlots = days.reduce((acc, day) => acc + day.slots.length, 0);
    const totalFreeSlots = days.reduce(
      (acc, day) => acc + day.slots.filter((s) => !s.isFilled).length,
      0
    );

    // If interviewer availability was provided AND there is at least 1 UNBOOKED slot across the 5 days:
    if (hasRawAvailability && totalFreeSlots > 0) {
      return {
        hasInterviewerSchedule: true,
        allSlotsFilled: false,
        days,
      };
    }

    // Fallback: If no interviewer is assigned, or interviewer has no availability configured,
    // OR IF ALL SLOTS ARE ALREADY FILLED UP, let candidate select preferred slots up to next 5 days
    const fallbackDays = days.map((day) => {
      const fallbackSlots = DEFAULT_BUSINESS_HOURS.map((item) => {
        const slotDate = new Date(day.date);
        slotDate.setHours(item.hours, item.minutes, 0, 0);
        return {
          label: formatSlotTime12h(slotDate),
          dateObj: slotDate,
          isoString: slotDate.toISOString(),
          isFilled: false,
        };
      }).filter((s) => s.dateObj.getTime() > now.getTime());

      return {
        ...day,
        slots: fallbackSlots,
        isAvailable: fallbackSlots.length > 0,
      };
    });

    return {
      hasInterviewerSchedule: false,
      allSlotsFilled: hasRawAvailability && totalInterviewerSlots > 0 && totalFreeSlots === 0,
      days: fallbackDays,
    };
  }, [
    job?.interviewerAvailability,
    job?.bookedSlots,
    job?.assignedInterviewers,
    job?.assignedInterviewersCount,
  ]);

  // Set active date tab to first available day if currently selected day is unavailable
  useEffect(() => {
    if (calendarDays.days.length > 0) {
      const currentDay = calendarDays.days[selectedDayIdx];
      if (!currentDay || !currentDay.isAvailable) {
        const firstAvail = calendarDays.days.findIndex((d) => d.isAvailable);
        if (firstAvail !== -1) {
          setSelectedDayIdx(firstAvail);
        }
      }
    }
  }, [calendarDays, selectedDayIdx]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleToggleSlot = (isoString: string) => {
    if (isClosed) return;

    // Check if slot is filled in calendarDays
    const allSlots = calendarDays.days.flatMap((d) => d.slots);
    const target = allSlots.find((s) => s.isoString === isoString);
    if ((target as any)?.isFilled) {
      setSlotLimitNotice('This time slot is already filled. Please select an available slot.');
      return;
    }

    setSlotLimitNotice(null);
    setSelectedSlotIsos((prev) => {
      // Allow only one selected slot: clicking same slot deselects it, clicking another selects that one
      if (prev.includes(isoString)) {
        return [];
      }
      return [isoString];
    });
  };

  const handleRemoveSlot = (isoString: string) => {
    setSlotLimitNotice(null);
    setSelectedSlotIsos((prev) => prev.filter((s) => s !== isoString));
  };

  const scrollToApply = () => {
    const el = document.getElementById('apply-form-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToError = () => {
    setTimeout(() => {
      const errorEl = document.getElementById('apply-form-error') || document.getElementById('apply-form-section');
      if (errorEl) {
        errorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 50);
  };

  const reportFormError = (msg: string) => {
    setFormError(msg);
    scrollToError();
  };

  useEffect(() => {
    if (formError) {
      scrollToError();
    }
  }, [formError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;

    if (isClosed) {
      reportFormError(
        isDeadlinePassed
          ? 'The application deadline for this job position has passed.'
          : 'This job posting is closed and no longer accepting applications.'
      );
      return;
    }

    if (!name.trim()) {
      reportFormError('Please enter your full name.');
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      reportFormError('Please enter a valid email address.');
      return;
    }

    if (resumeMode === 'file' && !resumeFile && !resumeUrl) {
      reportFormError('Please upload your resume file (PDF or DOCX).');
      return;
    }

    if (resumeMode === 'url' && !resumeUrl.trim()) {
      reportFormError('Please provide a valid resume link URL.');
      return;
    }

    // Filter out any filled slots
    const allSlots = calendarDays.days.flatMap((d) => d.slots);
    const validChosenSlots = selectedSlotIsos.filter((iso) => {
      const target = allSlots.find((s) => s.isoString === iso);
      return !(target as any)?.isFilled;
    });

    if (validChosenSlots.length === 0) {
      reportFormError('Please select an available preferred interview time slot.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError(null);

      let finalResumeUrl = resumeUrl.trim();

      // If user uploaded a resume file, upload it
      if (resumeMode === 'file' && resumeFile) {
        const formData = new FormData();
        formData.append('resume', resumeFile);
        const uploadRes = await applicationApi.uploadResumeOnly(formData);
        const uploadedUrl = (uploadRes.data as any)?.resumeUrl || (uploadRes as any)?.resumeUrl;
        if (!uploadedUrl) {
          throw new Error('Could not upload resume file. Please try again or provide a resume URL.');
        }
        finalResumeUrl = uploadedUrl;
      }

      // Submit application
      await applicationApi.create({
        jobPostId: job.id,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || undefined,
        resumeUrl: finalResumeUrl,
        currentCity: currentCity.trim() || undefined,
        experienceYears: experienceYears.trim() || undefined,
        currentSalary: currentSalary.trim() || undefined,
        expectedSalary: expectedSalary.trim() || undefined,
        linkedinUrl: linkedinUrl.trim() || undefined,
        portfolioUrl: portfolioUrl.trim() || undefined,
        preferredSlots: validChosenSlots,
      });

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      console.error('Application submission failed:', err);
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Failed to submit your application. Please check your inputs and try again.';
      reportFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const skillsList = useMemo(() => {
    if (!job?.skills) return [];
    return job.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [job?.skills]);

  // Loading skeleton
  if (loading) {
    return (
      <div className="min-h-screen bg-muted/20 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-4xl space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-card border border-border animate-pulse" />
            <div className="space-y-2 flex-1">
              <div className="h-7 w-2/3 bg-card border border-border animate-pulse rounded-lg" />
              <div className="h-4 w-1/3 bg-card border border-border animate-pulse rounded" />
            </div>
          </div>
          <div className="h-48 bg-card border border-border animate-pulse rounded-2xl" />
          <div className="h-96 bg-card border border-border animate-pulse rounded-2xl" />
        </div>
      </div>
    );
  }

  // Error state
  if (error || !job) {
    return (
      <div className="min-h-screen bg-muted/20 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md text-center bg-card border border-border p-8 rounded-2xl shadow-sm space-y-4">
          <div className="w-14 h-14 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-foreground">Job Post Unavailable</h2>
            <p className="text-sm text-muted-foreground mt-1.5">
              {error || 'This job posting could not be found or is no longer accessible.'}
            </p>
          </div>
          <div className="pt-2">
            <Button variant="outline" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Helper values for location, salary range, deadline, experience, etc.
  const isHideSalary = Boolean(job.hideSalary || job.hide_salary);
  const salaryText = isHideSalary
    ? 'Confidential'
    : (job.salary || job.salaryRange || 'Competitive / Open');

  const locationText = job.location?.trim() || 'Remote / Flexible';
  const deadlineText = job.applicationDeadline
    ? new Date(job.applicationDeadline).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
    : 'Open until filled';

  const expText =
    job.minExperienceYears !== undefined && job.minExperienceYears !== null
      ? job.minExperienceYears === 0
        ? 'Any experience level'
        : `${job.minExperienceYears}+ Years Experience`
      : 'Any experience level';

  const employmentTypeText = job.employmentType || 'Full Time';
  const noticeText = job.noticePeriod || 'Immediate / Flexible';

  const activeDay = calendarDays.days[selectedDayIdx] || calendarDays.days[0];

  return (
    <div className="min-h-screen w-full bg-background text-foreground flex flex-col">
      {/* Top Navigation Bar - Full Width */}
      <header className="w-full bg-card/90 backdrop-blur-md border-b border-border sticky top-0 z-40">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-base shadow-sm shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold tracking-tight text-foreground truncate">
                {job.companyName || 'Careers'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyLink}
              className="text-xs h-9 px-2.5 sm:px-3.5 rounded-xl gap-1.5 transition-all cursor-pointer"
            >
              {linkCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-emerald-500 font-medium hidden sm:inline">Link Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Share Job</span>
                </>
              )}
            </Button>

            {!isClosed && !submitted && (
              <Button
                size="sm"
                onClick={scrollToApply}
                className="text-xs h-9 px-3 sm:px-4 rounded-xl font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all flex items-center gap-1 cursor-pointer"
              >
                <span>Apply</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Banner - Full Width */}
      <section className="w-full bg-gradient-to-b from-muted/50 via-muted/20 to-transparent border-b border-border/60 py-6 sm:py-10">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6">
            <div className="space-y-3 sm:space-y-4 max-w-4xl">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  {job.status === 'published' ? 'Actively Hiring' : job.status}
                </span>

                {job.employmentType && (
                  <span className="text-xs bg-secondary border border-border/80 text-secondary-foreground px-2.5 py-1 rounded-full font-medium">
                    {job.employmentType}
                  </span>
                )}

                <span className="text-xs text-muted-foreground flex items-center gap-1 truncate max-w-[200px] sm:max-w-none">
                  <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate">{job.companyName || 'Hiring Organization'}</span>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground break-words">
                {job.title}
              </h1>

              {/* Prominent High-Visibility Details Badges */}
              <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap pt-1">
                {/* Location Badge */}
                <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-card border border-border shadow-2xs text-xs max-w-full">
                  <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-muted-foreground font-medium shrink-0">Location:</span>
                  <span className="font-semibold text-foreground truncate">{locationText}</span>
                </div>

                {/* Salary Range Badge */}
                <div className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border shadow-2xs text-xs max-w-full ${
                  isHideSalary
                    ? 'bg-card border-border'
                    : 'bg-emerald-500/10 border-emerald-500/30'
                }`}>
                  <DollarSign className={`w-3.5 h-3.5 shrink-0 ${
                    isHideSalary ? 'text-muted-foreground' : 'text-emerald-600 dark:text-emerald-400'
                  }`} />
                  <span className={`font-medium shrink-0 ${
                    isHideSalary ? 'text-muted-foreground' : 'text-emerald-700 dark:text-emerald-300'
                  }`}>
                    {isHideSalary ? 'Salary:' : 'Salary Range:'}
                  </span>
                  <span className={`font-bold truncate ${
                    isHideSalary ? 'text-foreground' : 'text-emerald-800 dark:text-emerald-200'
                  }`}>
                    {salaryText}
                  </span>
                </div>

                {/* Application Deadline Badge */}
                <div className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border shadow-2xs text-xs max-w-full ${
                  isDeadlinePassed
                    ? 'bg-destructive/10 border-destructive/30 text-destructive'
                    : 'bg-card border-border text-foreground'
                }`}>
                  <Calendar className={`w-3.5 h-3.5 shrink-0 ${isDeadlinePassed ? 'text-destructive' : 'text-amber-500'}`} />
                  <span className={`font-medium shrink-0 ${isDeadlinePassed ? 'text-destructive' : 'text-muted-foreground'}`}>
                    Deadline:
                  </span>
                  <span className={`font-semibold truncate ${isDeadlinePassed ? 'text-destructive font-bold' : 'text-foreground'}`}>
                    {deadlineText} {isDeadlinePassed && '(Expired)'}
                  </span>
                </div>

                {/* Experience Badge */}
                <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-card border border-border shadow-2xs text-xs max-w-full">
                  <Award className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-muted-foreground font-medium shrink-0">Experience:</span>
                  <span className="font-semibold text-foreground truncate">{expText}</span>
                </div>
              </div>
            </div>

            {!isClosed && !submitted && (
              <div className="shrink-0 pt-2 lg:pt-0">
                <Button
                  size="default"
                  onClick={scrollToApply}
                  className="w-full sm:w-auto h-11 px-6 rounded-xl font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Apply for this Role</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content Area - Full Width Container */}
      <main className="w-full max-w-[1400px] mx-auto px-3 sm:px-6 lg:px-10 py-6 sm:py-8 flex-1">
        {/* Closed / Expired / Limit Reached Banner */}
        {isClosed && (
          <div className="p-4 mb-6 rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <div>
              <span className="font-semibold">
                {isLimitReached
                  ? 'Application Limit Reached.'
                  : isDeadlinePassed
                    ? 'Application Deadline Passed.'
                    : 'This position is closed.'}
              </span>{' '}
              {isLimitReached
                ? 'This job position has reached its maximum application limit and is no longer accepting new submissions.'
                : isDeadlinePassed
                  ? `The application deadline for this position was ${deadlineText}. We are no longer accepting new submissions for this role.`
                  : 'We are no longer accepting candidate applications for this role.'}
            </div>
          </div>
        )}

        {/* Success View */}
        {submitted ? (
          <section className="bg-card border border-border rounded-3xl p-6 sm:p-14 text-center shadow-lg space-y-6 max-w-2xl mx-auto my-6 sm:my-8">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center mx-auto ring-8 ring-emerald-500/5">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                Application Received!
              </h2>
              <p className="text-sm text-muted-foreground">
                Thank you for applying to <span className="font-semibold text-foreground">{job.title}</span> at{' '}
                <span className="font-semibold text-foreground">{job.companyName || 'our team'}</span>.
              </p>
            </div>

            <div className="bg-muted/40 border border-border rounded-2xl p-4 sm:p-5 text-left text-xs space-y-3">
              <div className="flex justify-between py-1 border-b border-border/50">
                <span className="text-muted-foreground">Candidate Name:</span>
                <span className="font-semibold text-foreground">{name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/50">
                <span className="text-muted-foreground">Contact Email:</span>
                <span className="font-semibold text-foreground">{email}</span>
              </div>
              <div className="flex justify-between py-1 border-border/50">
                <span className="text-muted-foreground">Applied Position:</span>
                <span className="font-semibold text-foreground">{job.title}</span>
              </div>
            </div>
          </section>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            {/* Left Column: Job Description & Details */}
            <div className="lg:col-span-5 xl:col-span-5 space-y-6">
              <div className="bg-card border border-border rounded-2xl p-4 sm:p-7 shadow-sm space-y-5 sm:space-y-6">
                <div>
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-primary" />
                    Role Overview
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Position specifications and qualifications
                  </p>
                </div>

                {/* Key Job Highlights Grid */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-1">
                  {/* Location Card */}
                  <div className="p-3 sm:p-3.5 rounded-xl border border-border/80 bg-muted/30 space-y-1 overflow-hidden">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-wider truncate">Location</span>
                    </div>
                    <div className="text-xs sm:text-[13px] font-bold text-foreground truncate">
                      {locationText}
                    </div>
                  </div>

                  {/* Salary Range Card */}
                  <div className={`p-3 sm:p-3.5 rounded-xl border space-y-1 overflow-hidden ${
                    isHideSalary
                      ? 'border-border/80 bg-muted/30'
                      : 'border-emerald-500/30 bg-emerald-500/5'
                  }`}>
                    <div className="flex items-center gap-1.5">
                      <DollarSign className={`w-3.5 h-3.5 shrink-0 ${
                        isHideSalary ? 'text-muted-foreground' : 'text-emerald-600 dark:text-emerald-400'
                      }`} />
                      <span className={`text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-wider truncate ${
                        isHideSalary ? 'text-muted-foreground' : 'text-emerald-600 dark:text-emerald-400'
                      }`}>
                        {isHideSalary ? 'Salary' : 'Salary Range'}
                      </span>
                    </div>
                    <div className={`text-xs sm:text-[13px] font-bold truncate ${
                      isHideSalary ? 'text-foreground' : 'text-emerald-700 dark:text-emerald-300'
                    }`}>
                      {salaryText}
                    </div>
                  </div>

                  {/* Deadline Card */}
                  <div className="p-3 sm:p-3.5 rounded-xl border border-border/80 bg-muted/30 space-y-1 overflow-hidden">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Calendar className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-wider truncate">Deadline</span>
                    </div>
                    <div className="text-xs sm:text-[13px] font-bold text-foreground truncate">
                      {deadlineText}
                    </div>
                  </div>

                  {/* Experience Card */}
                  <div className="p-3 sm:p-3.5 rounded-xl border border-border/80 bg-muted/30 space-y-1 overflow-hidden">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Award className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-wider truncate">Experience</span>
                    </div>
                    <div className="text-xs sm:text-[13px] font-bold text-foreground truncate">
                      {expText}
                    </div>
                  </div>

                  {/* Employment Type Card */}
                  <div className="p-3 sm:p-3.5 rounded-xl border border-border/80 bg-muted/30 space-y-1 overflow-hidden">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Briefcase className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-wider truncate">Job Type</span>
                    </div>
                    <div className="text-xs sm:text-[13px] font-bold text-foreground truncate">
                      {employmentTypeText}
                    </div>
                  </div>

                  {/* Notice Period Card */}
                  <div className="p-3 sm:p-3.5 rounded-xl border border-border/80 bg-muted/30 space-y-1 overflow-hidden">
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-[10px] sm:text-[10.5px] font-semibold uppercase tracking-wider truncate">Notice Period</span>
                    </div>
                    <div className="text-xs sm:text-[13px] font-bold text-foreground truncate">
                      {noticeText}
                    </div>
                  </div>
                </div>

                {/* Skills tags */}
                {skillsList.length > 0 && (
                  <div className="space-y-2.5 pt-3 border-t border-border/60">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Required Skills & Competencies
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {skillsList.map((skill, index) => (
                        <span
                          key={index}
                          className="px-2.5 py-1 bg-secondary text-secondary-foreground border border-border/80 rounded-lg text-xs font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Full Job Description */}
                <div className="space-y-2.5 pt-3 border-t border-border/60">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Detailed Description
                  </h3>
                  <div className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed whitespace-pre-wrap break-words max-h-[480px] overflow-y-auto pr-2 space-y-2">
                    {job.description}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Candidate Application Form */}
            <div id="apply-form-section" className="lg:col-span-7 xl:col-span-7">
              <div className="bg-card border border-border rounded-2xl p-4 sm:p-8 lg:p-9 shadow-sm space-y-6 sm:space-y-7">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    {isClosed ? 'Applications Closed' : 'Apply for this Position'}
                  </h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isClosed
                      ? isDeadlinePassed
                        ? 'The application deadline has passed. Submissions are no longer accepted for this role.'
                        : 'This position is currently closed and not accepting submissions.'
                      : (
                        <>
                          Complete the application form below. All fields marked with{' '}
                          <span className="text-destructive">*</span> are required.
                        </>
                      )}
                  </p>
                </div>

                {formError && (
                  <div
                    id="apply-form-error"
                    className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs flex items-start gap-3 scroll-mt-24 shadow-sm"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="flex-1 font-medium">{formError}</div>
                  </div>
                )}

                <form noValidate onSubmit={handleSubmit} className="space-y-6">
                  {/* Personal Information */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <User className="w-4 h-4 text-primary shrink-0" />
                      <span>1. Personal Information</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Full Name <span className="text-destructive">*</span>
                        </label>
                        <Input
                          placeholder="e.g. Alex Johnson"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          disabled={isClosed || submitting}
                          required
                          className="h-10 text-sm rounded-xl"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Email Address <span className="text-destructive">*</span>
                        </label>
                        <Input
                          type="email"
                          placeholder="e.g. alex.johnson@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          disabled={isClosed || submitting}
                          required
                          className="h-10 text-sm rounded-xl"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Phone Number
                        </label>
                        <Input
                          type="tel"
                          placeholder="e.g. +1 (555) 234-5678"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          disabled={isClosed || submitting}
                          className="h-10 text-sm rounded-xl"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Current City / Location
                        </label>
                        <Input
                          placeholder="e.g. New York, NY"
                          value={currentCity}
                          onChange={(e) => setCurrentCity(e.target.value)}
                          disabled={isClosed || submitting}
                          className="h-10 text-sm rounded-xl"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Professional Background */}
                  <div className="space-y-4 pt-4 border-t border-border/60">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                      <Briefcase className="w-4 h-4 text-primary shrink-0" />
                      <span>2. Experience & Compensation</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Total Experience (Years)
                        </label>
                        <Input
                          type="number"
                          min="0"
                          step="0.5"
                          placeholder="e.g. 5"
                          value={experienceYears}
                          onChange={(e) => setExperienceYears(e.target.value)}
                          disabled={isClosed || submitting}
                          className="h-10 text-sm rounded-xl"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Current CTC
                        </label>
                        <Input
                          placeholder="e.g. $95,000"
                          value={currentSalary}
                          onChange={(e) => setCurrentSalary(e.target.value)}
                          disabled={isClosed || submitting}
                          className="h-10 text-sm rounded-xl"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                          Expected CTC
                        </label>
                        <Input
                          placeholder="e.g. $115,000"
                          value={expectedSalary}
                          onChange={(e) => setExpectedSalary(e.target.value)}
                          disabled={isClosed || submitting}
                          className="h-10 text-sm rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 pt-1">
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                          <Linkedin className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>LinkedIn Profile URL</span>
                        </label>
                        <Input
                          placeholder="https://linkedin.com/in/username"
                          value={linkedinUrl}
                          onChange={(e) => setLinkedinUrl(e.target.value)}
                          disabled={isClosed || submitting}
                          className="h-10 text-sm rounded-xl"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                          <Globe className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>Portfolio / GitHub URL</span>
                        </label>
                        <Input
                          placeholder="https://github.com/username"
                          value={portfolioUrl}
                          onChange={(e) => setPortfolioUrl(e.target.value)}
                          disabled={isClosed || submitting}
                          className="h-10 text-sm rounded-xl"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Clean, Direct Preferred Interview Availability Slot Picker */}
                  <div className="space-y-4 pt-4 border-t border-border/60">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-1">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <Clock className="w-4 h-4 text-primary shrink-0" />
                        <span>3. Preferred Interview Time (Select 1 Slot)</span>
                      </h3>
                      {calendarDays.hasInterviewerSchedule ? (
                        <span className="self-start sm:self-auto text-[10.5px] sm:text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                          Interviewer Availability Applied
                        </span>
                      ) : calendarDays.allSlotsFilled ? (
                        <span className="self-start sm:self-auto text-[10.5px] sm:text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
                          All Interviewer Slots Booked • Open Choice
                        </span>
                      ) : (
                        <span className="self-start sm:self-auto text-[10.5px] sm:text-[11px] font-semibold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20">
                          Candidate Choice (Next 5 Days)
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {calendarDays.hasInterviewerSchedule
                        ? 'Select an available interview time slot that works best for you below:'
                        : calendarDays.allSlotsFilled
                        ? 'All standard interviewer slots are currently booked. You can propose your preferred time slot over the next 5 business days below:'
                        : 'Select your preferred time slot across any of the next 5 days below:'}
                    </p>

                    {calendarDays.allSlotsFilled && (
                      <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>All pre-configured interviewer time slots are currently booked. Please pick a time slot that suits you best, and our recruiting team will accommodate your schedule!</span>
                      </div>
                    )}

                    {slotLimitNotice && (
                      <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs flex items-center justify-between gap-2">
                        <span>{slotLimitNotice}</span>
                        <button
                          type="button"
                          onClick={() => setSlotLimitNotice(null)}
                          className="hover:opacity-75 text-amber-600 dark:text-amber-400 font-bold px-1"
                        >
                          ✕
                        </button>
                      </div>
                    )}

                    {/* Selected Slot Badge Display */}
                    <div className="p-3 sm:p-3.5 rounded-xl border border-border/80 bg-muted/20 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">
                          Selected Interview Time:
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {selectedSlotIsos.length > 0 ? '1 slot selected' : 'Click any time slot to select'}
                        </span>
                      </div>

                      {selectedSlotIsos.length === 0 ? (
                        <div className="text-xs text-muted-foreground py-1">
                          No slot chosen yet. Select a date and click your preferred time slot below.
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 sm:gap-2 pt-1">
                          {selectedSlotIsos.map((iso) => {
                            const d = new Date(iso);
                            return (
                              <div
                                key={iso}
                                className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/30 text-xs font-semibold text-foreground shadow-2xs max-w-full"
                              >
                                <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span className="truncate">
                                  {d.toLocaleDateString(undefined, {
                                    weekday: 'short',
                                    month: 'short',
                                    day: 'numeric',
                                  })}{' '}
                                  • {formatSlotTime12h(d)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSlot(iso)}
                                  className="w-4 h-4 rounded-full hover:bg-destructive/20 text-muted-foreground hover:text-destructive flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-1"
                                  title="Change / remove this slot"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Unified Date & Time Selection Panel */}
                    <div className="p-3 sm:p-5 rounded-2xl border border-border/80 bg-muted/30 space-y-4">
                      {/* Step 1: Date Selector Tabs */}
                      <div className="space-y-2">
                        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>1. Select Date:</span>
                        </label>

                        <div className="flex sm:grid sm:grid-cols-5 gap-2 overflow-x-auto pb-1.5 pt-0.5 scrollbar-none snap-x -mx-1 px-1">
                          {calendarDays.days.map((day, idx) => {
                            const isSelected = selectedDayIdx === idx;
                            const isAvailable = day.isAvailable;

                            return (
                              <button
                                key={day.isoDateString}
                                type="button"
                                disabled={!isAvailable}
                                onClick={() => setSelectedDayIdx(idx)}
                                className={`min-w-[76px] sm:min-w-0 flex-1 snap-start p-2 sm:p-2.5 rounded-xl text-center border transition-all cursor-pointer shrink-0 sm:shrink ${
                                  isSelected
                                    ? 'bg-primary text-primary-foreground border-primary shadow-sm ring-1 ring-primary font-semibold'
                                    : isAvailable
                                    ? 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted/60'
                                    : 'bg-muted/40 border-border/40 text-muted-foreground/40 cursor-not-allowed opacity-50'
                                }`}
                              >
                                <div className="text-[10px] uppercase font-medium opacity-80 whitespace-nowrap">
                                  {day.labelDay}
                                </div>
                                <div className="text-xs font-bold mt-0.5 whitespace-nowrap">{day.labelDate}</div>
                                {calendarDays.hasInterviewerSchedule && !isAvailable && (
                                  <div className="text-[9px] mt-0.5 text-muted-foreground/60 whitespace-nowrap">
                                    {day.slots.length > 0 && day.slots.every((s) => s.isFilled) ? 'All Booked' : 'Unavailable'}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Step 2: Available Time Slots on Selected Date */}
                      <div className="space-y-2.5 pt-2 border-t border-border/40">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>
                              2. Available Times on{' '}
                              <span className="text-primary font-bold">
                                {activeDay.labelDay}, {activeDay.labelDate}
                              </span>
                              :
                            </span>
                          </label>
                          <span className="text-[11px] text-muted-foreground">
                            {activeDay.slots.filter((s) => !s.isFilled).length} available
                            {activeDay.slots.some((s) => s.isFilled) &&
                              ` (${activeDay.slots.filter((s) => s.isFilled).length} booked)`}
                          </span>
                        </div>

                        {activeDay.slots.length === 0 ? (
                          <div className="p-4 rounded-xl border border-dashed border-border bg-card/60 text-center text-xs text-muted-foreground">
                            No interviewer time slots available on this day. Please select another date above.
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {activeDay.slots.map((slot) => {
                              const isSelected = selectedSlotIsos.includes(slot.isoString);
                              const isFilled = slot.isFilled;

                              return (
                                <button
                                  key={slot.isoString}
                                  type="button"
                                  disabled={isClosed || isFilled}
                                  onClick={() => handleToggleSlot(slot.isoString)}
                                  title={isClosed ? 'Applications closed' : isFilled ? 'This slot is already booked' : undefined}
                                  className={`py-2 px-2 sm:px-3 rounded-xl text-xs font-medium border text-center transition-all flex items-center justify-center gap-1.5 whitespace-nowrap ${
                                    isClosed || isFilled
                                      ? 'bg-muted/40 border-border/40 text-muted-foreground/45 cursor-not-allowed opacity-60 line-through select-none'
                                      : isSelected
                                      ? 'bg-primary text-primary-foreground border-primary shadow-sm ring-1 ring-primary font-bold cursor-pointer'
                                      : 'bg-card border-border text-foreground hover:border-primary/60 hover:bg-muted/50 cursor-pointer'
                                  }`}
                                >
                                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                                  <span className="truncate">{slot.label}</span>
                                  {isFilled && (
                                    <span className="text-[9px] uppercase px-1 py-0.5 rounded bg-muted-foreground/15 text-muted-foreground font-semibold no-underline shrink-0">
                                      Booked
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Resume Upload Section */}
                  <div className="space-y-4 pt-4 border-t border-border/60">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                        <FileText className="w-4 h-4 text-primary shrink-0" />
                        <span>4. Resume <span className="text-destructive">*</span></span>
                      </h3>

                      <div className="inline-flex self-start sm:self-auto rounded-xl border border-border p-0.5 bg-muted/60 text-xs">
                        <button
                          type="button"
                          onClick={() => setResumeMode('file')}
                          className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                            resumeMode === 'file'
                              ? 'bg-card text-foreground shadow-sm font-semibold'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setResumeMode('url')}
                          className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                            resumeMode === 'url'
                              ? 'bg-card text-foreground shadow-sm font-semibold'
                              : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Paste URL
                        </button>
                      </div>
                    </div>

                    {resumeMode === 'file' ? (
                      <div className="space-y-2">
                        <label
                          htmlFor="resume-file-input"
                          className={`border-2 border-dashed rounded-2xl p-5 sm:p-8 flex flex-col items-center justify-center cursor-pointer transition-all ${
                            resumeFile
                              ? 'border-primary/60 bg-primary/5'
                              : 'border-border/90 hover:border-primary/50 bg-muted/20 hover:bg-muted/40'
                          }`}
                        >
                          <input
                            id="resume-file-input"
                            type="file"
                            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                            className="hidden"
                            disabled={isClosed || submitting}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) setResumeFile(f);
                            }}
                          />
                          {resumeFile ? (
                            <div className="text-center space-y-1.5 max-w-full px-2">
                              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto shadow-sm">
                                <FileText className="w-6 h-6" />
                              </div>
                              <p className="text-sm font-semibold text-foreground truncate max-w-xs sm:max-w-md mx-auto">
                                {resumeFile.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {(resumeFile.size / 1024 / 1024).toFixed(2)} MB • Click to replace file
                              </p>
                            </div>
                          ) : (
                            <div className="text-center space-y-2">
                              <div className="w-12 h-12 rounded-2xl bg-muted border border-border flex items-center justify-center mx-auto text-muted-foreground shadow-2xs">
                                <Upload className="w-6 h-6" />
                              </div>
                              <div>
                                <p className="text-sm font-semibold text-foreground">
                                  Click or tap to upload resume
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  PDF or Word document (max 10MB)
                                </p>
                              </div>
                            </div>
                          )}
                        </label>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Input
                          placeholder="https://drive.google.com/... or public resume document link"
                          value={resumeUrl}
                          onChange={(e) => setResumeUrl(e.target.value)}
                          disabled={isClosed || submitting}
                          className="h-10 text-sm rounded-xl"
                        />
                        <p className="text-[11px] text-muted-foreground">
                          Please ensure the document link is publicly accessible so our AI screening engine can analyze it.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Submission Action */}
                  <div className="pt-4">
                    <Button
                      type="submit"
                      disabled={isClosed || submitting}
                      className="w-full h-11 rounded-xl text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Submitting Application...</span>
                        </>
                      ) : isClosed ? (
                        <span>
                          {isLimitReached
                            ? 'Application Limit Reached'
                            : isDeadlinePassed
                              ? 'Application Deadline Passed'
                              : 'Position Closed'}
                        </span>
                      ) : (
                        <>
                          <span>Submit Application</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                    <p className="text-[11px] text-muted-foreground text-center mt-2.5">
                      {isClosed
                        ? 'Applications for this role are currently inactive.'
                        : 'By submitting, you agree to allow the recruitment team to evaluate your profile for this job opportunity.'}
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer - Full Width */}
      <footer className="w-full border-t border-border bg-card/60 py-6 mt-12 text-center text-xs text-muted-foreground">
        <div className="w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" />
            <span className="font-semibold text-foreground">{job.companyName || 'AI HR Recruitment Platform'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
