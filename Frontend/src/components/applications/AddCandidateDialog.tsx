import React, { useState, useEffect } from 'react';
import { applicationApi } from '../../api/application.api';
import { jobPostApi } from '../../api/jobPost.api';
import { JobPost } from '../../types';
import { extractArray } from '../../lib/utils';
import { Skeleton } from '../ui/skeleton';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../ui/dialog';
import {
  UserPlus,
  Upload,
  Link as LinkIcon,
  Loader2,
  AlertCircle,
  FileText,
  Briefcase,
  CheckCircle2,
} from 'lucide-react';

interface AddCandidateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultJobPostId?: number;
  onSuccess?: () => void;
}

export const AddCandidateDialog: React.FC<AddCandidateDialogProps> = ({
  open,
  onOpenChange,
  defaultJobPostId,
  onSuccess,
}) => {
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number | undefined>(defaultJobPostId);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [currentCity, setCurrentCity] = useState('');
  const [experienceYears, setExperienceYears] = useState('');
  const [currentSalary, setCurrentSalary] = useState('');
  const [expectedSalary, setExpectedSalary] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');

  // Resume handling
  const [resumeMode, setResumeMode] = useState<'file' | 'url'>('file');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeUrl, setResumeUrl] = useState('');
  const [isUploadingResume, setIsUploadingResume] = useState(false);

  const [loading, setLoading] = useState(false);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      if (defaultJobPostId) {
        setSelectedJobId(defaultJobPostId);
      }
      // Load jobs list
      setLoadingJobs(true);
      jobPostApi
        .getAll({ limit: 100 })
        .then((res) => {
          setJobs(extractArray<JobPost>(res.data, 'jobPosts'));
        })
        .catch((err) => {
          console.error('Failed to load jobs', err);
        })
        .finally(() => {
          setLoadingJobs(false);
        });
    }
  }, [open, defaultJobPostId]);

  const resetForm = () => {
    setName('');
    setEmail('');
    setPhone('');
    setCurrentCity('');
    setExperienceYears('');
    setCurrentSalary('');
    setExpectedSalary('');
    setLinkedinUrl('');
    setPortfolioUrl('');
    setResumeFile(null);
    setResumeUrl('');
    setError(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeFile(file);
  };

  const handleUploadResumeFile = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('resume', file);
    const res = await applicationApi.uploadResumeOnly(formData);
    const uploadedUrl = (res.data as any)?.resumeUrl || (res as any)?.resumeUrl;
    if (!uploadedUrl) {
      throw new Error('Failed to retrieve uploaded resume URL');
    }
    return uploadedUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJobId) {
      setError('Please select a job position');
      return;
    }
    if (!name.trim()) {
      setError('Candidate name is required');
      return;
    }
    if (!email.trim()) {
      setError('Candidate email is required');
      return;
    }

    if (resumeMode === 'file' && !resumeFile && !resumeUrl) {
      setError('Please attach a resume file (PDF or DOCX)');
      return;
    }
    if (resumeMode === 'url' && !resumeUrl.trim()) {
      setError('Please provide a valid resume URL');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      let finalResumeUrl = resumeUrl;
      // If a file is selected and not yet uploaded, upload it using uploadResumeOnly
      if (resumeMode === 'file' && resumeFile) {
        setIsUploadingResume(true);
        finalResumeUrl = await handleUploadResumeFile(resumeFile);
        setIsUploadingResume(false);
      }

      await applicationApi.create({
        jobPostId: Number(selectedJobId),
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
      });

      resetForm();
      onOpenChange(false);
      onSuccess?.();
    } catch (err: any) {
      console.error('Failed to submit application', err);
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        'Failed to submit candidate application';
      setError(errMsg);
    } finally {
      setIsUploadingResume(false);
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <UserPlus className="w-4 h-4 text-primary" />
            Add Candidate Application
          </DialogTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            Submit an application into the ATS pipeline for AI screening and interview tracking.
          </p>
        </DialogHeader>

        {error && (
          <div className="p-3 rounded-md bg-destructive/10 border border-destructive/30 flex items-start gap-2 text-xs text-destructive">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 pt-1">
          {/* Job Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-muted-foreground" />
              Target Position <span className="text-destructive">*</span>
            </label>
            {loadingJobs ? (
              <Skeleton className="w-full h-8 rounded-md" />
            ) : (
              <select
                value={selectedJobId || ''}
                onChange={(e) => setSelectedJobId(Number(e.target.value))}
                className="w-full h-8 text-xs rounded-md border border-input bg-card px-2.5 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                required
              >
                <option value="">Select a job position...</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title} (#{job.id}) - {job.status}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Candidate Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Candidate Name <span className="text-destructive">*</span>
              </label>
              <Input
                placeholder="Jane Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-8 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">
                Email Address <span className="text-destructive">*</span>
              </label>
              <Input
                type="email"
                placeholder="jane@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-8 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Phone Number</label>
              <Input
                placeholder="+1 (555) 000-0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Current City / Location</label>
              <Input
                placeholder="San Francisco, CA"
                value={currentCity}
                onChange={(e) => setCurrentCity(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Experience (Years)</label>
              <Input
                placeholder="e.g. 5"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Expected Salary</label>
              <Input
                placeholder="$120k / yr"
                value={expectedSalary}
                onChange={(e) => setExpectedSalary(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">LinkedIn Profile URL</label>
              <Input
                placeholder="https://linkedin.com/in/..."
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-foreground">Portfolio / GitHub URL</label>
              <Input
                placeholder="https://github.com/..."
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* Resume Upload / URL */}
          <div className="space-y-2 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-primary" />
                Resume Document <span className="text-destructive">*</span>
              </label>

              <div className="flex items-center gap-1 text-[11px] bg-secondary p-0.5 rounded border border-border">
                <button
                  type="button"
                  onClick={() => setResumeMode('file')}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    resumeMode === 'file'
                      ? 'bg-card text-foreground shadow-sm font-medium'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setResumeMode('url')}
                  className={`px-2 py-0.5 rounded transition-colors ${
                    resumeMode === 'url'
                      ? 'bg-card text-foreground shadow-sm font-medium'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Document URL
                </button>
              </div>
            </div>

            {resumeMode === 'file' ? (
              <div className="p-3 rounded-md border border-dashed border-border bg-muted/20 text-center space-y-1.5">
                <input
                  type="file"
                  id="resume-file-input"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label
                  htmlFor="resume-file-input"
                  className="cursor-pointer inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {resumeFile ? resumeFile.name : 'Choose PDF or Word Document (Max 10MB)'}
                </label>
                {resumeFile && (
                  <p className="text-[11px] text-muted-foreground">
                    {(resumeFile.size / (1024 * 1024)).toFixed(2)} MB selected
                  </p>
                )}
              </div>
            ) : (
              <div className="relative">
                <LinkIcon className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
                <Input
                  placeholder="https://storage... or public PDF link"
                  value={resumeUrl}
                  onChange={(e) => setResumeUrl(e.target.value)}
                  className="pl-8 text-xs h-8"
                />
              </div>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={loading}
              className="gap-1.5 text-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {isUploadingResume ? 'Uploading Resume...' : 'Submitting...'}
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Submit Application
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
