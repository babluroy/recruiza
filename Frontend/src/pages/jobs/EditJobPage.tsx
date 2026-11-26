import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { jobPostApi } from '../../api/jobPost.api';
import { interviewerApi } from '../../api/interviewer.api';
import { extractArray } from '../../lib/utils';
import { JobInterviewRound, EmploymentType, JobStatus, JobPost, Interviewer } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { JobFormSkeleton } from '../../components/shared/SkeletonLoaders';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Briefcase,
  Layers,
  AlertCircle,
  Loader2,
  Save,
  Users,
  Check,
  CheckCircle2,
  X,
  Sparkles,
} from 'lucide-react';

const EMPLOYMENT_TYPES: EmploymentType[] = [
  'Full Time',
  'Part Time',
  'Contract',
  'Temporary',
  'Internship',
  'Other',
];

const STATUS_OPTIONS: { value: JobStatus; label: string; description: string }[] = [
  { value: 'published', label: 'Published', description: 'Active and visible to candidates' },
  { value: 'draft', label: 'Draft', description: 'Private, saved for later editing' },
  { value: 'closed', label: 'Closed', description: 'Archived, not accepting applications' },
];

export const EditJobPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  // Page loading & submission state
  const [loadingJob, setLoadingJob] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [skills, setSkills] = useState('');
  const [location, setLocation] = useState('Remote');
  const [salary, setSalary] = useState('');
  const [hideSalary, setHideSalary] = useState(false);
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full Time');
  const [status, setStatus] = useState<JobStatus>('published');

  // Candidate Requirements & Timeline
  const [minExperienceYears, setMinExperienceYears] = useState<number | string>('');
  const [noticePeriod, setNoticePeriod] = useState('');
  const [applicationDeadline, setApplicationDeadline] = useState('');
  const [maxApplications, setMaxApplications] = useState<number | string>('');
  const [applicationsCount, setApplicationsCount] = useState<number>(0);
  const [isApplicationLimitReached, setIsApplicationLimitReached] = useState<boolean>(false);
  const [resettingCounter, setResettingCounter] = useState(false);
  const [counterResetSuccess, setCounterResetSuccess] = useState(false);

  // Interview Rounds
  const [rounds, setRounds] = useState<JobInterviewRound[]>([]);

  // Organization Interviewers
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [loadingInterviewers, setLoadingInterviewers] = useState(false);

  useEffect(() => {
    if (!id) return;

    const fetchJobAndInterviewers = async () => {
      try {
        setLoadingJob(true);
        setLoadingInterviewers(true);
        setError(null);

        const [jobRes, intrRes] = await Promise.allSettled([
          jobPostApi.getById(Number(id)),
          interviewerApi.getAll({ isActive: true, limit: 100 }),
        ]);

        if (intrRes.status === 'fulfilled') {
          const intrList = extractArray<Interviewer>(intrRes.value.data, 'interviewers');
          setInterviewers(intrList);
        }

        if (jobRes.status === 'fulfilled') {
          const raw = jobRes.value as any;
          const job = (raw?.data || raw) as JobPost;

          if (job) {
            setTitle(job.title || '');
            setDescription(job.description || '');
            setSkills(job.skills || '');
            setLocation(job.location || 'Remote');
            setSalary(job.salary || '');
            setHideSalary(!!job.hideSalary);
            setEmploymentType(job.employmentType || 'Full Time');
            setStatus(job.status || 'published');
            setMinExperienceYears(job.minExperienceYears !== undefined && job.minExperienceYears !== null ? job.minExperienceYears : '');
            setNoticePeriod(job.noticePeriod || '');
            setMaxApplications(job.maxApplications !== undefined && job.maxApplications !== null ? job.maxApplications : '');
            setApplicationsCount(job.applicationsCount ?? 0);
            setIsApplicationLimitReached(!!job.isApplicationLimitReached);

            if (job.applicationDeadline) {
              const d = new Date(job.applicationDeadline);
              if (!isNaN(d.getTime())) {
                setApplicationDeadline(d.toISOString().split('T')[0]);
              }
            }

            if (Array.isArray(job.rounds) && job.rounds.length > 0) {
              setRounds(
                job.rounds.map((r, idx) => ({
                  id: r.id,
                  roundNumber: r.roundNumber ?? idx + 1,
                  name: r.name || `Round ${idx + 1}`,
                  title: r.title || 'technical',
                  type: (r as any).type || r.title || 'technical',
                  durationMinutes: r.durationMinutes || 45,
                  description: r.description || '',
                  interviewers: Array.isArray(r.interviewers)
                    ? r.interviewers.map((i: any) => ({
                      id: i.id,
                      roundId: i.roundId,
                      interviewerEmail: i.interviewerEmail || i.email || i.user?.email,
                      interviewerId: i.interviewerId || i.id,
                      name: i.name || i.user?.name || (i.interviewerEmail || i.email || '').split('@')[0],
                    }))
                    : [],
                }))
              );
            } else {
              setRounds([]);
            }
          } else {
            setError('Job post not found');
          }
        } else {
          setError('Failed to load job post details');
        }
      } catch (err: any) {
        console.error('Failed to load job post or interviewers', err);
        setError(err.response?.data?.message || err.message || 'Failed to load job post');
      } finally {
        setLoadingJob(false);
        setLoadingInterviewers(false);
      }
    };

    fetchJobAndInterviewers();
  }, [id]);

  const handleAddRound = () => {
    const nextNumber = rounds.length + 1;
    setRounds([
      ...rounds,
      {
        roundNumber: nextNumber,
        name: `Round ${nextNumber}: Technical Assessment`,
        title: 'technical',
        type: 'technical',
        durationMinutes: 45,
        description: '',
        interviewers: [],
      },
    ]);
  };

  const handleRemoveRound = (index: number) => {
    const updated = rounds
      .filter((_, i) => i !== index)
      .map((r, i) => ({ ...r, roundNumber: i + 1 }));
    setRounds(updated);
  };

  const handleRoundChange = (
    index: number,
    field: keyof JobInterviewRound,
    value: any
  ) => {
    const updated = [...rounds];
    updated[index] = { ...updated[index], [field]: value };
    setRounds(updated);
  };

  const handleToggleInterviewerForRound = (roundIdx: number, interviewer: Interviewer) => {
    const updated = [...rounds];
    const currentRound = updated[roundIdx];
    const currentInterviewers = currentRound.interviewers || [];
    const exists = currentInterviewers.some(
      (i) => i.interviewerId === interviewer.id || i.interviewerEmail?.toLowerCase() === interviewer.email.toLowerCase()
    );

    if (exists) {
      updated[roundIdx] = {
        ...currentRound,
        interviewers: currentInterviewers.filter(
          (i) => !(i.interviewerId === interviewer.id || i.interviewerEmail?.toLowerCase() === interviewer.email.toLowerCase())
        ),
      };
    } else {
      updated[roundIdx] = {
        ...currentRound,
        interviewers: [
          ...currentInterviewers,
          {
            interviewerId: interviewer.id,
            interviewerEmail: interviewer.email,
            name: interviewer.name,
          },
        ],
      };
    }
    setRounds(updated);
  };

  const handleResetCounter = async () => {
    if (!id) return;
    try {
      setResettingCounter(true);
      await jobPostApi.resetApplicationLimit(Number(id), {
        maxApplications: null,
        resetCounter: true,
      });
      // Reset limit on the field and clear active count
      setMaxApplications('');
      setApplicationsCount(0);
      setIsApplicationLimitReached(false);
      setCounterResetSuccess(true);
      setTimeout(() => setCounterResetSuccess(false), 3000);
    } catch (err: any) {
      console.error('Failed to reset application limit', err);
    } finally {
      setResettingCounter(false);
    }
  };

  const handleSubmit = async (submitStatus?: JobStatus) => {
    if (!id) return;
    const chosenStatus = submitStatus || status;

    if (!title.trim()) {
      setError('Job title is required');
      return;
    }
    if (!description.trim()) {
      setError('Job description is required');
      return;
    }

    const allAssignedIds = Array.from(new Set(
      rounds.flatMap((r) => (r.interviewers || []).map((i) => i.interviewerId || (i as any).id)).filter(Boolean)
    ));

    try {
      setSubmitting(true);
      setError(null);

      const payload: any = {
        title: title.trim(),
        description: description.trim(),
        skills: skills.trim() || null,
        location: location.trim() || null,
        salary: salary.trim() || null,
        hideSalary,
        employmentType,
        status: chosenStatus,
        minExperienceYears: minExperienceYears === '' ? 0 : Number(minExperienceYears),
        noticePeriod: noticePeriod.trim() || null,
        applicationDeadline: applicationDeadline ? new Date(`${applicationDeadline}T23:59:59.999Z`).toISOString() : null,
        maxApplications: maxApplications !== '' && Number(maxApplications) > 0 ? Number(maxApplications) : null,
        rounds: rounds.map((r) => ({
          roundNumber: r.roundNumber,
          name: r.name,
          title: r.title,
          type: r.type || r.title,
          description: r.description || null,
          durationMinutes: r.durationMinutes || 45,
          interviewers: (r.interviewers || []).map((i: any) => ({
            interviewerEmail: i.interviewerEmail || i.email,
            ...(i.interviewerId || i.id ? { interviewerId: i.interviewerId || i.id } : {}),
          })),
        })),
        interviewRounds: rounds.length > 0 ? rounds.length : 1,
        interviewerIds: allAssignedIds.length > 0 ? allAssignedIds : undefined,
      };

      await jobPostApi.update(Number(id), payload);
      navigate('/jobs');
    } catch (err: any) {
      console.error('Failed to update job post', err);
      const msg = err.response?.data?.message || err.message || 'Failed to update job post';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingJob) {
    return <JobFormSkeleton />;
  }

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/50">
        <div className="flex items-center gap-3">
          <Link
            to="/jobs"
            className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            title="Back to Job Postings"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-primary" />
              Edit Job Posting
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Update role description, requirements, status, and interview pipeline stages.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/jobs')}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleSubmit('draft')}
            disabled={submitting}
          >
            Save as Draft
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => handleSubmit()}
            disabled={submitting}
            className="gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            {submitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Form Content */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
        className="space-y-6"
      >
        {/* Section 1: Core Job Details */}
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="border-b border-border/60 pb-2">
            <h2 className="text-sm font-semibold text-foreground">Core Role Information</h2>
            <p className="text-xs text-muted-foreground">Title, employment type, visibility status, and scope.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Title */}
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="text-xs font-medium block mb-1 text-foreground">
                Job Title <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder="e.g. Senior Full Stack Engineer, Product Designer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="text-sm"
              />
            </div>

            {/* Employment Type */}
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Employment Type <span className="text-destructive">*</span>
              </label>
              <select
                className="w-full h-9 text-xs rounded-md border border-input bg-card px-3 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
              >
                {EMPLOYMENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            {/* Status */}
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Status <span className="text-destructive">*</span>
              </label>
              <select
                className="w-full h-9 text-xs rounded-md border border-input bg-card px-3 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={status}
                onChange={(e) => setStatus(e.target.value as JobStatus)}
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label} — {opt.description}
                  </option>
                ))}
              </select>
            </div>

            {/* Location */}
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Location / Workplace
              </label>
              <Input
                placeholder="e.g. Remote, San Francisco, CA, Hybrid"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            {/* Compensation */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-foreground">
                  Compensation / Salary
                </label>
                <label className="text-[11px] text-muted-foreground flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hideSalary}
                    onChange={(e) => setHideSalary(e.target.checked)}
                    className="rounded border-input text-primary focus:ring-0"
                  />
                  Hide salary
                </label>
              </div>
              <Input
                placeholder="e.g. $130,000 - $160,000 / year"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
              />
            </div>

            {/* Description */}
            <div className="sm:col-span-2 lg:col-span-4">
              <label className="text-xs font-medium block mb-1 text-foreground">
                Job Description & Requirements <span className="text-destructive">*</span>
              </label>
              <textarea
                className="w-full h-32 p-3 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring placeholder:text-muted-foreground/60 resize-y"
                placeholder="Describe role responsibilities, key deliverables, expectations, and benefits..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>
          </div>
        </div>

        {/* Section 2: Candidate Requirements & Timeline */}
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="border-b border-border/60 pb-2">
            <h2 className="text-sm font-semibold text-foreground">Candidate Criteria & Timeline</h2>
            <p className="text-xs text-muted-foreground">Experience requirements, notice expectations, deadline, and skills.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Minimum Experience Years */}
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Min Experience (Years)
              </label>
              <Input
                type="number"
                min={0}
                step={1}
                placeholder="e.g. 2, 5"
                value={minExperienceYears}
                onChange={(e) =>
                  setMinExperienceYears(e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0))
                }
              />
              <span className="text-[11px] text-muted-foreground mt-0.5 block">
                Minimum professional years required
              </span>
            </div>

            {/* Notice Period */}
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Notice Period
              </label>
              <Input
                placeholder="e.g. Immediate, 15 Days, 30 Days"
                value={noticePeriod}
                onChange={(e) => setNoticePeriod(e.target.value)}
              />
              <span className="text-[11px] text-muted-foreground mt-0.5 block">
                Acceptable candidate notice period
              </span>
            </div>

            {/* Application Deadline */}
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Application Deadline
              </label>
              <Input
                type="date"
                value={applicationDeadline}
                onChange={(e) => setApplicationDeadline(e.target.value)}
              />
              <span className="text-[11px] text-muted-foreground mt-0.5 block">
                Closing date for new applications
              </span>
            </div>

            {/* Application Limit */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium block text-foreground">
                  Application Limit (Optional)
                </label>
                {maxApplications !== '' && Number(maxApplications) > 0 && (
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${isApplicationLimitReached ? 'bg-destructive/15 text-destructive font-bold' : 'bg-primary/10 text-primary'}`}>
                    {applicationsCount} / {maxApplications}
                  </span>
                )}
              </div>
              <Input
                type="number"
                min={1}
                placeholder="e.g. 50 (Leave empty for unlimited)"
                value={maxApplications}
                onChange={(e) => setMaxApplications(e.target.value === '' ? '' : Math.max(1, parseInt(e.target.value, 10) || 1))}
              />
              <div className="flex items-center justify-between mt-1 text-[11px]">
                <span className="text-muted-foreground">
                  {isApplicationLimitReached ? (
                    <span className="text-destructive font-medium">Limit reached! Submissions blocked.</span>
                  ) : (
                    'Auto-closes when limit reached'
                  )}
                </span>
                {maxApplications !== '' && Number(maxApplications) > 0 && (
                  <button
                    type="button"
                    onClick={handleResetCounter}
                    disabled={resettingCounter}
                    className="text-primary hover:underline text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {counterResetSuccess ? '✓ Reset!' : resettingCounter ? 'Resetting...' : 'Reset Counter'}
                  </button>
                )}
              </div>
            </div>

            {/* Required Skills */}
            <div className="col-span-full">
              <label className="text-xs font-medium block mb-1 text-foreground">
                Required Skills & Tech Stack
              </label>
              <Input
                placeholder="e.g. React, TypeScript, Node.js, PostgreSQL, Docker, AWS"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
              />
              <span className="text-[11px] text-muted-foreground mt-0.5 block">
                Comma-separated tags matched by the AI screening engine
              </span>
            </div>
          </div>
        </div>

        {/* Section 3: Interview Rounds Pipeline */}
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Layers className="w-4 h-4 text-primary" />
                Interview Rounds Pipeline ({rounds.length})
              </h2>
              <p className="text-xs text-muted-foreground">
                Configure interview stages for AI screening and interviewer assessments.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddRound}
              className="gap-1.5 text-xs shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Round
            </Button>
          </div>

          {rounds.length === 0 ? (
            <div className="rounded-md border border-dashed border-border/80 p-8 text-center space-y-2 bg-muted/10">
              <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                <Layers className="w-4 h-4" />
              </div>
              <h4 className="text-xs font-medium text-foreground">No interview rounds configured</h4>
              <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                No rounds configured for this job post. You can add custom rounds or leave it empty.
              </p>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={handleAddRound}
                className="gap-1 mt-2"
              >
                <Plus className="w-3 h-3" />
                Add Round
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {rounds.map((round, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-md border border-border bg-muted/20 space-y-2.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded bg-primary/10 text-primary font-semibold text-[11px] flex items-center justify-center">
                        {round.roundNumber}
                      </span>
                      <span className="text-xs font-medium text-foreground">
                        Round {round.roundNumber} Configuration
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveRound(idx)}
                      className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                      title="Remove round"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
                    <div className="sm:col-span-6">
                      <label className="text-[11px] font-medium block mb-1 text-muted-foreground">
                        Round Name *
                      </label>
                      <Input
                        className="h-8 text-xs"
                        placeholder="e.g. AI Technical Screen, System Design"
                        value={round.name}
                        onChange={(e) => handleRoundChange(idx, 'name', e.target.value)}
                        required
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="text-[11px] font-medium block mb-1 text-muted-foreground">
                        Round Type
                      </label>
                      <select
                        className="w-full h-8 text-xs rounded border border-input bg-card px-2 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        value={round.type || round.title}
                        onChange={(e) => {
                          const val = e.target.value;
                          handleRoundChange(idx, 'title', val);
                          handleRoundChange(idx, 'type', val);
                        }}
                      >
                        <option value="screening">Initial Screening (AI)</option>
                        <option value="ai_interview">AI Interview / Qualification</option>
                        <option value="technical">Technical Assessment</option>
                        <option value="managerial">System Design / Managerial</option>
                        <option value="behavioral">Behavioral & Leadership</option>
                        <option value="coding_challenge">Coding Challenge</option>
                        <option value="hr">HR & Cultural Fit</option>
                        <option value="other">Other</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="text-[11px] font-medium block mb-1 text-muted-foreground">
                        Duration (Minutes)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <Input
                          type="number"
                          min={10}
                          step={5}
                          className="h-8 text-xs"
                          value={round.durationMinutes}
                          onChange={(e) =>
                            handleRoundChange(idx, 'durationMinutes', Math.max(1, parseInt(e.target.value, 10) || 30))
                          }
                        />
                        <span className="text-[11px] text-muted-foreground shrink-0">min</span>
                      </div>
                    </div>

                    <div className="sm:col-span-12">
                      <label className="text-[11px] font-medium block mb-1 text-muted-foreground">
                        Round Description / Guidelines (Optional)
                      </label>
                      <Input
                        className="h-8 text-xs"
                        placeholder="Focus areas, question rubrics, or instructions for candidate / interviewer..."
                        value={round.description || ''}
                        onChange={(e) => handleRoundChange(idx, 'description', e.target.value)}
                      />
                    </div>

                    {/* Per-Round Interviewer Configuration */}
                    <div className="sm:col-span-12 border-t border-border/50 pt-2.5 mt-1 space-y-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                        <label className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-primary" />
                          Round Interviewer(s)
                          <span className="text-[10px] font-normal text-muted-foreground ml-1">
                            (Optional)
                          </span>
                        </label>

                        {round.interviewers && round.interviewers.length > 0 && (
                          <span className="text-[10.5px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full border border-primary/20">
                            {round.interviewers.length} selected
                          </span>
                        )}
                      </div>

                      {/* Display AI banner or Checkbox options for interviewers */}
                      {round.title === 'ai_interview' || round.type === 'ai_interview' ? (
                        <div className="p-2.5 rounded-md bg-secondary/50 border border-border/80 text-[11px] text-muted-foreground flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>
                            <strong>AI Automated Screening:</strong> Handled by AI screening agent without requiring human interviewer schedules.
                          </span>
                        </div>
                      ) : loadingInterviewers ? (
                        <div className="py-3 text-center text-xs text-muted-foreground">
                          <Loader2 className="w-3.5 h-3.5 animate-spin inline-block mr-1.5" />
                          Loading interviewers...
                        </div>
                      ) : interviewers.length === 0 ? (
                        <div className="p-2.5 rounded-md border border-dashed border-border bg-muted/20 text-xs text-muted-foreground flex items-center justify-between gap-2">
                          <span>No interviewers found in your organization.</span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => navigate('/interviewers')}
                            className="text-xs h-7"
                          >
                            Add Interviewers
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {interviewers.map((intr) => {
                              const isSelected = (round.interviewers || []).some(
                                (i) =>
                                  i.interviewerId === intr.id ||
                                  i.interviewerEmail?.toLowerCase() === intr.email.toLowerCase()
                              );

                              return (
                                <label
                                  key={intr.id}
                                  className={`flex items-start gap-2.5 p-2 rounded-lg border text-xs cursor-pointer select-none transition-all ${
                                    isSelected
                                      ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/25 text-foreground shadow-2xs'
                                      : 'border-border/80 bg-card hover:bg-muted/40 hover:border-border text-muted-foreground hover:text-foreground'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    className="mt-0.5 rounded border-border text-primary focus:ring-primary h-3.5 w-3.5 cursor-pointer shrink-0"
                                    checked={isSelected}
                                    onChange={() => handleToggleInterviewerForRound(idx, intr)}
                                  />
                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    <div className="flex items-center justify-between gap-1">
                                      <span className="font-medium text-foreground truncate text-[11.5px]">
                                        {intr.name}
                                      </span>
                                      {isSelected && (
                                        <span className="text-[9.5px] font-semibold text-primary shrink-0">
                                          ✓ Selected
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[10.5px] text-muted-foreground truncate font-mono">
                                      {intr.email}
                                    </div>
                                  </div>
                                </label>
                              );
                            })}
                          </div>

                          {(!round.interviewers || round.interviewers.length === 0) && (
                            <p className="text-[10.5px] text-muted-foreground flex items-center gap-1 pt-0.5">
                              No interviewer assigned (Optional — can be assigned later)
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/jobs')}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleSubmit('draft')}
            disabled={submitting}
          >
            Save as Draft
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={submitting}
            className="gap-1.5"
          >
            <Save className="w-3.5 h-3.5" />
            {submitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
};
