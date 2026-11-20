import React, { useEffect, useState } from 'react';
import { interviewerApi } from '../../api/interviewer.api';
import { Interviewer, InterviewerAvailabilitySlot } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { extractArray } from '../../lib/utils';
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
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';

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
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roles, setRoles] = useState('Frontend, FullStack, System Design');
  const [preferredCalendar, setPreferredCalendar] = useState('both');
  const [submitting, setSubmitting] = useState(false);

  // Availability modal
  const [selectedInterviewer, setSelectedInterviewer] = useState<Interviewer | null>(null);
  const [availabilitySlots, setAvailabilitySlots] = useState<InterviewerAvailabilitySlot[]>([]);
  const [newDay, setNewDay] = useState(1);
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('17:00');

  const fetchInterviewers = async () => {
    try {
      setLoading(true);
      const res = await interviewerApi.getAll();
      setInterviewers(extractArray<Interviewer>(res.data, 'interviewers'));
    } catch (err) {
      console.error('Failed to load interviewers', err);
      setInterviewers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterviewers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await interviewerApi.create({
        name,
        email,
        roles: roles.split(',').map((r) => r.trim()),
        preferredCalendar,
      });
      setIsAddModalOpen(false);
      setName('');
      setEmail('');
      fetchInterviewers();
    } catch (err) {
      console.error('Failed to create interviewer', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenAvailability = (interviewer: Interviewer) => {
    setSelectedInterviewer(interviewer);
    setAvailabilitySlots(interviewer.availability || []);
  };

  const handleAddSlot = () => {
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
      await interviewerApi.updateAvailability(selectedInterviewer.id, availabilitySlots);
      setSelectedInterviewer(null);
      fetchInterviewers();
    } catch (err) {
      console.error('Failed to save availability', err);
    }
  };

  const safeInterviewers = Array.isArray(interviewers) ? interviewers : [];
  const filteredInterviewers = safeInterviewers.filter((int) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    const matchesName = int.name.toLowerCase().includes(query);
    const matchesEmail = int.email.toLowerCase().includes(query);
    const matchesRoles = int.roles?.some((r) => r.toLowerCase().includes(query));
    return matchesName || matchesEmail || matchesRoles;
  });

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-border/50">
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

      {/* Search / Filter */}
      <div className="flex items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
          <Input
            placeholder="Search interviewers by name, email, or skill..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 text-xs h-8"
          />
        </div>
      </div>

      {/* Interviewers Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-muted-foreground">
          Loading interviewer roster...
        </div>
      ) : filteredInterviewers.length === 0 ? (
        <div className="rounded-lg border border-border border-dashed p-10 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-foreground">No interviewers found</h3>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-sm mx-auto">
              {searchQuery
                ? 'No interviewers match your search query.'
                : 'Add technical interviewers to automate candidate interview scheduling.'}
            </p>
          </div>
          <Button size="sm" onClick={() => setIsAddModalOpen(true)}>
            Add Interviewer
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredInterviewers.map((interviewer) => (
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

                  <span
                    className={`inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-full font-medium shrink-0 border ${
                      interviewer.isActive
                        ? 'border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'border-border bg-secondary text-muted-foreground'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        interviewer.isActive ? 'bg-emerald-500' : 'bg-zinc-400'
                      }`}
                    />
                    {interviewer.isActive ? 'Active' : 'Inactive'}
                  </span>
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

                {/* Calendar Sync Providers Status */}
                <div className="p-2.5 rounded-md border border-border/60 bg-muted/20 space-y-1.5 text-[11.5px]">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Google Calendar</span>
                    <span className="font-medium text-foreground flex items-center gap-1">
                      {interviewer.googleAccessToken ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-muted-foreground/60" />
                      )}
                      {interviewer.googleAccessToken ? 'Connected' : 'Not linked'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Outlook Graph</span>
                    <span className="font-medium text-foreground flex items-center gap-1">
                      {interviewer.outlookAccessToken ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-muted-foreground/60" />
                      )}
                      {interviewer.outlookAccessToken ? 'Connected' : 'Not linked'}
                    </span>
                  </div>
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
      )}

      {/* Add Interviewer Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Interviewer</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Add a team member to conduct technical or behavioral interview rounds.
            </p>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-3.5 pt-1">
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Full Name *
              </label>
              <Input
                placeholder="Alex Rivers"
                value={name}
                onChange={(e) => setName(e.target.value)}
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
                onChange={(e) => setEmail(e.target.value)}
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

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Preferred Calendar Provider
              </label>
              <select
                className="w-full h-8 px-2.5 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={preferredCalendar}
                onChange={(e) => setPreferredCalendar(e.target.value)}
              >
                <option value="both">Both (Google & Outlook)</option>
                <option value="google">Google Calendar Only</option>
                <option value="outlook">Microsoft Outlook Only</option>
                <option value="ics">ICS Calendar Sync</option>
              </select>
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

      {/* Availability Builder Modal */}
      <Dialog
        open={!!selectedInterviewer}
        onOpenChange={(open) => !open && setSelectedInterviewer(null)}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Configure Weekly Availability</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Define recurring available interview windows for {selectedInterviewer?.name}.
            </p>
          </DialogHeader>

          <div className="space-y-3.5 pt-1">
            <div className="p-3 rounded-md border border-border bg-muted/20 flex flex-wrap items-center gap-2 text-xs">
              <select
                className="h-8 px-2 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={newDay}
                onChange={(e) => setNewDay(parseInt(e.target.value, 10))}
              >
                {DAYS_OF_WEEK.map((day, idx) => (
                  <option key={idx} value={idx}>
                    {day}
                  </option>
                ))}
              </select>

              <Input
                type="time"
                className="h-8 w-24 text-xs"
                value={newStartTime}
                onChange={(e) => setNewStartTime(e.target.value)}
              />
              <span className="text-muted-foreground text-xs">to</span>
              <Input
                type="time"
                className="h-8 w-24 text-xs"
                value={newEndTime}
                onChange={(e) => setNewEndTime(e.target.value)}
              />

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAddSlot}
                className="h-8 text-xs"
              >
                Add Slot
              </Button>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
              {availabilitySlots.map((slot, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-2 rounded-md border border-border bg-card text-xs"
                >
                  <span className="font-medium text-foreground">
                    {slot.dayOfWeek !== undefined
                      ? DAYS_OF_WEEK[Number(slot.dayOfWeek)]
                      : 'Slot'}
                    : {slot.startTime} – {slot.endTime}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(i)}
                    className="text-muted-foreground hover:text-destructive text-xs p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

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
              onClick={() => setSelectedInterviewer(null)}
            >
              Cancel
            </Button>
            <Button size="sm" onClick={handleSaveAvailability}>
              Save Availability
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
