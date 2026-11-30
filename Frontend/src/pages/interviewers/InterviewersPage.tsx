import React, { useEffect, useState } from 'react';
import { useOrgStore } from '../../store/orgStore';
import { interviewerApi } from '../../api/interviewer.api';
import { Interviewer, InterviewerAvailabilitySlot, PaginationInfo } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { extractArray } from '../../lib/utils';
import { InterviewersGridSkeleton } from '../../components/shared/SkeletonLoaders';
import {
  Plus,
  UserCheck,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Check,
  X,
  Trash2,
  Edit2,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';

const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const InterviewersPage: React.FC = () => {
  const { currentOrg } = useOrgStore();
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState<'all' | 'active' | 'inactive'>('all');

  // Pagination State
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(9);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);

  // Add modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roles, setRoles] = useState('Frontend, FullStack, System Design');
  const [submitting, setSubmitting] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Edit modal state
  const [editingInterviewer, setEditingInterviewer] = useState<Interviewer | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRoles, setEditRoles] = useState('');
  const [editIsActive, setEditIsActive] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Action states
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [interviewerToDelete, setInterviewerToDelete] = useState<Interviewer | null>(null);

  // Availability modal
  const [selectedInterviewer, setSelectedInterviewer] = useState<Interviewer | null>(null);
  const [availabilitySlots, setAvailabilitySlots] = useState<InterviewerAvailabilitySlot[]>([]);
  const [newDay, setNewDay] = useState(1);
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('17:00');
  const [savingAvailability, setSavingAvailability] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);

  const fetchInterviewers = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        limit,
      };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (filterActive === 'active') params.isActive = true;
      if (filterActive === 'inactive') params.isActive = false;

      const res = await interviewerApi.getAll(params);
      const raw = (res.data as any)?.data || res.data;
      setInterviewers(extractArray<Interviewer>(res.data, 'interviewers'));
      if (raw?.pagination) {
        setPagination(raw.pagination);
      } else {
        setPagination(null);
      }
    } catch (err) {
      console.error('Failed to load interviewers', err);
      setInterviewers([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  };

  // Reset to page 1 when search or filter changes or org changes
  useEffect(() => {
    setPage(1);
  }, [searchQuery, filterActive, currentOrg?.id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInterviewers();
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, filterActive, page, limit, currentOrg?.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    try {
      setSubmitting(true);
      await interviewerApi.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        roles: roles.split(',').map((r) => r.trim()).filter(Boolean),
      });
      setIsAddModalOpen(false);
      setName('');
      setEmail('');
      setAddError(null);
      fetchInterviewers();
    } catch (err: any) {
      console.error('Failed to create interviewer', err);
      const msg = err.response?.data?.message || err.message || 'Failed to create interviewer';
      setAddError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = async (interviewer: Interviewer) => {
    try {
      // Use getById to verify and load fresh details
      const res = await interviewerApi.getById(interviewer.id);
      const data = (res.data as any)?.data || res.data || interviewer;
      setEditingInterviewer(data);
      setEditName(data.name || '');
      setEditEmail(data.email || '');
      setEditRoles(Array.isArray(data.roles) ? data.roles.join(', ') : '');
      setEditIsActive(data.isActive ?? true);
    } catch (err) {
      // Fallback to existing interviewer object
      setEditingInterviewer(interviewer);
      setEditName(interviewer.name || '');
      setEditEmail(interviewer.email || '');
      setEditRoles(Array.isArray(interviewer.roles) ? interviewer.roles.join(', ') : '');
      setEditIsActive(interviewer.isActive ?? true);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInterviewer) return;
    try {
      setUpdating(true);
      await interviewerApi.update(editingInterviewer.id, {
        name: editName.trim(),
        email: editEmail.trim().toLowerCase(),
        roles: editRoles.split(',').map((r) => r.trim()).filter(Boolean),
        isActive: editIsActive,
      });
      setEditingInterviewer(null);
      fetchInterviewers();
    } catch (err: any) {
      console.error('Failed to update interviewer', err);
      alert(err.response?.data?.message || err.message || 'Failed to update interviewer');
    } finally {
      setUpdating(false);
    }
  };

  const handleToggleActive = async (interviewer: Interviewer) => {
    try {
      await interviewerApi.patch(interviewer.id, {
        isActive: !interviewer.isActive,
      });
      fetchInterviewers();
    } catch (err: any) {
      console.error('Failed to toggle status', err);
      alert(err.response?.data?.message || err.message || 'Failed to toggle status');
    }
  };

  const handleConfirmDelete = async () => {
    if (!interviewerToDelete) return;
    try {
      setDeletingId(interviewerToDelete.id);
      await interviewerApi.delete(interviewerToDelete.id);
      setInterviewerToDelete(null);
      fetchInterviewers();
    } catch (err: any) {
      console.error('Failed to delete interviewer', err);
      alert(err.response?.data?.message || err.message || 'Failed to delete interviewer');
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenAvailability = (interviewer: Interviewer) => {
    setSelectedInterviewer(interviewer);
    setAvailabilitySlots(interviewer.availability || []);
    setSlotError(null);
  };

  const handleAddSlot = () => {
    setSlotError(null);
    if (!newStartTime || !newEndTime) {
      setSlotError('Please select both start and end time.');
      return;
    }
    if (newStartTime >= newEndTime) {
      setSlotError('End time must be after start time.');
      return;
    }

    const isDuplicate = availabilitySlots.some(
      (s) =>
        Number(s.dayOfWeek) === Number(newDay) &&
        s.startTime === newStartTime &&
        s.endTime === newEndTime
    );
    if (isDuplicate) {
      setSlotError('This availability slot has already been added.');
      return;
    }

    setAvailabilitySlots([
      ...availabilitySlots,
      {
        dayOfWeek: newDay,
        startTime: newStartTime,
        endTime: newEndTime,
      },
    ]);
  };

  const handleRemoveSlot = (index: number) => {
    setAvailabilitySlots(availabilitySlots.filter((_, i) => i !== index));
  };

  const handleSaveAvailability = async () => {
    if (!selectedInterviewer) return;
    try {
      setSavingAvailability(true);
      await interviewerApi.updateAvailability(selectedInterviewer.id, availabilitySlots);
      setSelectedInterviewer(null);
      fetchInterviewers();
    } catch (err: any) {
      console.error('Failed to save availability', err);
      alert(err.response?.data?.message || err.message || 'Failed to update availability');
    } finally {
      setSavingAvailability(false);
    }
  };

  const safeInterviewers = Array.isArray(interviewers) ? interviewers : [];

  return (
    <div className="h-full flex-1 min-h-0 flex flex-col gap-3.5">
      {/* Page Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2.5 border-b border-border/50">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Interviewer Pool
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Interviewer roster, calendar synchronization, and recurring availability windows.
          </p>
        </div>

        <Button onClick={() => setIsAddModalOpen(true)} size="sm" className="gap-1.5 text-xs">
          <Plus className="w-3.5 h-3.5" />
          Add Interviewer
        </Button>
      </div>

      {/* Search / Filter Toolbar */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
          <Input
            placeholder="Search interviewers by name, email, or skill..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 text-xs h-8"
          />
        </div>

        <div className="flex items-center gap-1 bg-secondary/50 p-0.5 rounded-lg border border-border text-xs self-start sm:self-auto">
          {(['all', 'active', 'inactive'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setFilterActive(filter)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors ${filterActive === filter
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Interviewers Grid */}
      {loading && interviewers.length === 0 ? (
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
          <InterviewersGridSkeleton count={6} />
        </div>
      ) : safeInterviewers.length === 0 ? (
        <div className="flex-1 min-h-0 rounded-lg border border-border border-dashed p-10 flex flex-col items-center justify-center text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-foreground">No interviewers found</h3>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-sm mx-auto">
              {searchQuery || filterActive !== 'all'
                ? 'No interviewers match your active search or filters.'
                : 'Add technical interviewers to automate candidate interview scheduling.'}
            </p>
          </div>
          <Button size="sm" onClick={() => setIsAddModalOpen(true)}>
            Add Interviewer
          </Button>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {safeInterviewers.map((interviewer) => (
              <div
                key={interviewer.id}
                className="p-4 rounded-lg border border-border bg-card hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-secondary border border-border flex items-center justify-center text-xs font-semibold text-foreground shrink-0">
                        {interviewer.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span className="text-[13.5px] font-medium text-foreground block truncate">
                          {interviewer.name}
                        </span>
                        <span className="text-xs text-muted-foreground block truncate">
                          {interviewer.email}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(interviewer)}
                        title="Toggle active status"
                        className={`inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-full font-medium border cursor-pointer transition-colors ${interviewer.isActive
                            ? 'border-emerald-500/20 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400'
                            : 'border-border bg-secondary text-muted-foreground hover:bg-secondary/80'
                          }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${interviewer.isActive ? 'bg-emerald-500' : 'bg-zinc-400'
                            }`}
                        />
                        {interviewer.isActive ? 'Active' : 'Inactive'}
                      </button>

                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground"
                        onClick={() => handleOpenEdit(interviewer)}
                        title="Edit Interviewer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={deletingId === interviewer.id}
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={() => setInterviewerToDelete(interviewer)}
                        title="Delete Interviewer"
                      >
                        {deletingId === interviewer.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Skill Chips */}
                  <div className="flex flex-wrap gap-1">
                    {interviewer.roles?.map((role, i) => (
                      <span
                        key={i}
                        className="text-[11px] bg-secondary border border-border/60 text-secondary-foreground px-1.5 py-0.2 rounded font-medium"
                      >
                        {role}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1 text-[11px]">
                    <Clock className="w-3 h-3 text-muted-foreground/70" />
                    {interviewer.availability?.length || 0} slots configured
                  </span>
                  <Button
                    variant="outline"
                    size="xs"
                    className="text-[11.5px] h-7"
                    onClick={() => handleOpenAvailability(interviewer)}
                  >
                    Availability
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pagination Controls Bar (Fixed at bottom) */}
      {pagination && pagination.total > 0 && (
        <div className="shrink-0 pt-3 pb-1 border-t border-border/60 bg-background/95 backdrop-blur z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <span>
              Showing {(page - 1) * limit + 1} to{' '}
              {Math.min(page * limit, pagination.total)} of {pagination.total} interviewers
            </span>
            <span className="text-border">|</span>
            <div className="flex items-center gap-1">
              <span>Per page:</span>
              <select
                className="h-7 text-xs rounded border border-input bg-card px-1.5 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={9}>9</option>
                <option value={18}>18</option>
                <option value={30}>30</option>
                <option value={60}>60</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={!pagination.hasPrevPage}
              className="h-7 px-2.5 gap-1 text-xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </Button>

            {/* Page number buttons */}
            <div className="flex items-center gap-1 px-1">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                .filter(
                  (p) => p === 1 || p === pagination.totalPages || Math.abs(p - page) <= 1
                )
                .map((p, idx, arr) => {
                  const prev = arr[idx - 1];
                  const hasGap = prev && p - prev > 1;
                  return (
                    <React.Fragment key={p}>
                      {hasGap && <span className="px-1 text-muted-foreground">...</span>}
                      <button
                        type="button"
                        onClick={() => setPage(p)}
                        className={`w-7 h-7 rounded text-xs font-medium transition-colors ${p === page
                            ? 'bg-primary text-primary-foreground font-semibold'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                          }`}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  );
                })}
            </div>

            <Button
              variant="outline"
              size="xs"
              onClick={() => setPage((p) => p + 1)}
              disabled={!pagination.hasNextPage}
              className="h-7 px-2.5 gap-1 text-xs"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* Add Interviewer Modal */}
      <Dialog
        open={isAddModalOpen}
        onOpenChange={(open) => {
          setIsAddModalOpen(open);
          if (!open) setAddError(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Interviewer</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Add a team member to conduct technical or behavioral interview rounds.
            </p>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-3.5 pt-1">
            <div className="p-2.5 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-md flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>Note:</strong> The interviewer must already have a registered account on the platform with this email address before being added.
              </span>
            </div>

            {addError && (
              <div className="p-2.5 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-md flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{addError}</span>
              </div>
            )}

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Full Name *
              </label>
              <Input
                placeholder="Alex Rivers"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (addError) setAddError(null);
                }}
                required
              />
            </div>

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Email Address *
              </label>
              <Input
                type="email"
                placeholder="alex@company.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (addError) setAddError(null);
                }}
                required
              />
            </div>

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Roles & Skills (comma-separated)
              </label>
              <Input
                placeholder="Frontend, System Design, Behavioral"
                value={roles}
                onChange={(e) => setRoles(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsAddModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? 'Adding...' : 'Add Interviewer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Interviewer Modal */}
      <Dialog
        open={!!editingInterviewer}
        onOpenChange={(open) => !open && setEditingInterviewer(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Interviewer</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Update profile details, primary interview skills, calendar provider, and status.
            </p>
          </DialogHeader>

          <form onSubmit={handleUpdate} className="space-y-3.5 pt-1">
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Full Name *
              </label>
              <Input
                placeholder="Alex Rivers"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Email Address *
              </label>
              <Input
                type="email"
                placeholder="alex@company.com"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Roles & Skills (comma-separated)
              </label>
              <Input
                placeholder="Frontend, System Design, Behavioral"
                value={editRoles}
                onChange={(e) => setEditRoles(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="editIsActive"
                checked={editIsActive}
                onChange={(e) => setEditIsActive(e.target.checked)}
                className="h-4 w-4 rounded border-input text-primary focus:ring-primary cursor-pointer"
              />
              <label
                htmlFor="editIsActive"
                className="text-xs text-foreground font-medium cursor-pointer"
              >
                Active Interviewer (Available for scheduling)
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEditingInterviewer(null)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={updating}>
                {updating ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Availability Builder Modal */}
      <Dialog
        open={!!selectedInterviewer}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedInterviewer(null);
            setSlotError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Configure Weekly Availability</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Define recurring available interview windows for {selectedInterviewer?.name}.
            </p>
          </DialogHeader>

          <div className="space-y-3.5 pt-1">
            <div className="p-3 rounded-md border border-border bg-muted/20 flex flex-wrap sm:flex-nowrap items-center gap-2 text-xs">
              <select
                className="h-8 px-2.5 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring shrink-0"
                value={newDay}
                onChange={(e) => setNewDay(parseInt(e.target.value, 10))}
              >
                {DAYS_OF_WEEK.map((day, idx) => (
                  <option key={idx} value={idx}>
                    {day}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1.5 shrink-0">
                <Input
                  type="time"
                  className="h-8 w-32 sm:w-36 px-2.5 text-xs"
                  value={newStartTime}
                  onChange={(e) => {
                    setNewStartTime(e.target.value);
                    if (slotError) setSlotError(null);
                  }}
                />
                <span className="text-muted-foreground text-xs">to</span>
                <Input
                  type="time"
                  className="h-8 w-32 sm:w-36 px-2.5 text-xs"
                  value={newEndTime}
                  onChange={(e) => {
                    setNewEndTime(e.target.value);
                    if (slotError) setSlotError(null);
                  }}
                />
              </div>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddSlot}
                className="h-8 text-xs shrink-0 ml-auto sm:ml-0"
              >
                Add Slot
              </Button>
            </div>

            {slotError && (
              <p className="text-[11.5px] text-destructive flex items-center gap-1 font-medium px-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {slotError}
              </p>
            )}

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
              {availabilitySlots.map((slot, i) => {
                const dayLabel =
                  slot.dayOfWeek !== undefined && slot.dayOfWeek !== null
                    ? DAYS_OF_WEEK[Number(slot.dayOfWeek)] ?? String(slot.dayOfWeek)
                    : slot.date || 'Slot';
                return (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2 rounded-md border border-border bg-card text-xs"
                  >
                    <span className="font-medium text-foreground">
                      {dayLabel}: {slot.startTime} – {slot.endTime}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(i)}
                      className="text-muted-foreground hover:text-destructive text-xs p-1 rounded hover:bg-muted/50 transition-colors"
                      title="Remove slot"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}

              {availabilitySlots.length === 0 && (
                <div className="py-6 text-center text-xs text-muted-foreground border border-dashed border-border rounded-md">
                  No availability slots configured yet.
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedInterviewer(null);
                setSlotError(null);
              }}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={handleSaveAvailability} disabled={savingAvailability}>
              {savingAvailability ? 'Saving...' : 'Save Availability'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Interviewer Confirmation Dialog */}
      <ConfirmDialog
        open={!!interviewerToDelete}
        onOpenChange={(open) => !open && setInterviewerToDelete(null)}
        title="Delete Interviewer"
        description={
          <span>
            Are you sure you want to remove <strong className="text-foreground">{interviewerToDelete?.name}</strong> from the active interviewer roster? Any upcoming rounds assigned to them should be reassigned.
          </span>
        }
        confirmText="Delete Interviewer"
        variant="danger"
        loading={deletingId !== null}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
