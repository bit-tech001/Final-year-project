import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  FileCheck2,
  MapPin,
  Presentation,
  Printer,
  QrCode,
  ShieldCheck,
  Ticket,
  Plus,
  Users,
  Wrench,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Progress } from '@/src/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { cn } from '@/src/lib/utils';
import { calculateAttendancePercentage } from '@/src/lib/academics';
import {
  PERSONAS,
  type AttendanceCorrectionRequest,
  type CampusEvent,
  type CourseItem,
  type UserRole,
} from '@/src/data/seedData';

interface AttendanceViewProps {
  role: UserRole;
  courses: CourseItem[];
  corrections: AttendanceCorrectionRequest[];
  onMarkAttendance: (courseId: string, present: boolean) => void;
  onSubmitCorrection: (req: Omit<AttendanceCorrectionRequest, 'id' | 'status'>) => void;
  onResolveCorrection: (id: string, approve: boolean) => void;
}

export function AttendanceView({
  role,
  courses,
  corrections,
  onMarkAttendance,
  onSubmitCorrection,
  onResolveCorrection,
}: AttendanceViewProps) {
  const [reportPeriod, setReportPeriod] = useState<'monthly' | 'daily'>('monthly');
  const [qrOpen, setQrOpen] = useState(false);
  const [qrCourseCode, setQrCourseCode] = useState(courses[0]?.code || 'CS301');
  const [corrCourse, setCorrCourse] = useState(courses[2]?.code || 'CS302');
  const [corrDate, setCorrDate] = useState('Nov 26, 2026');
  const [corrReason, setCorrReason] = useState('');

  function handleRequestCorrection(e: React.FormEvent) {
    e.preventDefault();
    if (!corrReason.trim()) return;
    onSubmitCorrection({
      studentName: 'Ava Richardson',
      studentId: 'STU-2026-0412',
      courseCode: corrCourse,
      sessionDate: corrDate,
      reason: corrReason.trim(),
    });
    setCorrReason('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            Attendance Management
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Subject-wise attendance tracking, shortage alerts, QR check-in, and correction approvals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-[#EEF2F7] p-1">
            {(['monthly', 'daily'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setReportPeriod(mode)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-medium capitalize cursor-pointer',
                  reportPeriod === mode ? 'bg-[#0F2544] text-white' : 'text-[#5B6B82]'
                )}
              >
                {mode} Report
              </button>
            ))}
          </div>
          <Button variant="outline" onClick={() => setQrOpen(true)}>
            <QrCode className="h-4 w-4" />
            {role === 'student' ? 'QR Check-In' : 'Generate Session QR'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {courses.map((c) => {
          const att = calculateAttendancePercentage(c.attendanceAttended, c.attendanceTotal);
          return (
            <Card key={c.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#5B6B82]">
                    {c.code} · {c.instructor}
                  </p>
                  <h2 className="mt-0.5 font-display text-base font-semibold text-[#0B192C]">
                    {c.title}
                  </h2>
                </div>
                <span
                  className={cn(
                    'inline-flex items-center gap-1 text-xs font-semibold tabular-nums',
                    att.status === 'Shortage'
                      ? 'text-[#DC2626]'
                      : att.status === 'Warning'
                      ? 'text-[#D97706]'
                      : 'text-[#15803D]'
                  )}
                >
                  {att.status === 'Shortage' && <AlertTriangle className="h-3.5 w-3.5" />}
                  {att.percentage}% ({att.status})
                </span>
              </div>

              <Progress
                value={att.percentage}
                indicatorClassName={
                  att.status === 'Shortage'
                    ? 'bg-[#DC2626]'
                    : att.status === 'Warning'
                    ? 'bg-[#D97706]'
                    : 'bg-[#1D4ED8]'
                }
              />

              <div className="flex items-center justify-between text-xs text-[#5B6B82]">
                <span className="tabular-nums">
                  {reportPeriod === 'daily'
                    ? `Last Session: ${c.attendanceAttended > 0 ? 'Present' : 'Pending'} · Total ${c.attendanceAttended}/${c.attendanceTotal}`
                    : `Attended ${c.attendanceAttended} of ${c.attendanceTotal} sessions`}
                </span>
                {role !== 'student' && (
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" onClick={() => onMarkAttendance(c.id, true)}>
                      + Present
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onMarkAttendance(c.id, false)}>
                      + Absent
                    </Button>
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Attendance Correction Requests + Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {role === 'student' && (
          <Card className="lg:col-span-5 p-5">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Request Attendance Correction
            </h2>
            <form onSubmit={handleRequestCorrection} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={corrCourse}
                  onChange={(e) => setCorrCourse(e.target.value)}
                  className="h-9 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs"
                  aria-label="Correction course"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
                <Input
                  value={corrDate}
                  onChange={(e) => setCorrDate(e.target.value)}
                  aria-label="Session date"
                  className="text-xs"
                />
              </div>
              <textarea
                rows={3}
                value={corrReason}
                onChange={(e) => setCorrReason(e.target.value)}
                placeholder="Reason for duty leave or biometric/QR discrepancy..."
                className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              />
              <Button type="submit" size="sm">
                Submit Correction Request
              </Button>
            </form>
          </Card>
        )}

        <Card className={cn('p-5', role === 'student' ? 'lg:col-span-7' : 'lg:col-span-12')}>
          <CardHeader className="p-0 pb-3">
            <CardTitle className="text-base">Correction Audit Queue</CardTitle>
          </CardHeader>
          <CardContent className="p-0 divide-y divide-[#EEF2F7]">
            {corrections.map((req) => (
              <div key={req.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-xs font-semibold text-[#0B192C]">
                    {req.studentName} ({req.studentId}) · {req.courseCode} · {req.sessionDate}
                  </p>
                  <p className="text-xs text-[#5B6B82] mt-0.5">{req.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  {role !== 'student' && req.status === 'Pending' ? (
                    <>
                      <Button size="sm" variant="outline" onClick={() => onResolveCorrection(req.id, false)}>
                        Reject
                      </Button>
                      <Button size="sm" onClick={() => onResolveCorrection(req.id, true)}>
                        Approve
                      </Button>
                    </>
                  ) : (
                    <span
                      className={cn(
                        'text-xs font-semibold',
                        req.status === 'Approved'
                          ? 'text-[#15803D]'
                          : req.status === 'Rejected'
                          ? 'text-[#DC2626]'
                          : 'text-[#D97706]'
                      )}
                    >
                      {req.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* QR Code Check-in Dialog */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader>
            <DialogTitle>Session QR Attendance</DialogTitle>
            <DialogDescription>
              Verified dynamic token for {qrCourseCode} · Valid for 5 minutes
            </DialogDescription>
          </DialogHeader>
          <div className="my-4 flex flex-col items-center gap-3">
            <select
              value={qrCourseCode}
              onChange={(e) => setQrCourseCode(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#CBD5E1] px-3 text-xs"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code} · {c.title}
                </option>
              ))}
            </select>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <svg viewBox="0 0 100 100" className="h-36 w-36" aria-label="Attendance QR Matrix">
                <rect x="6" y="6" width="28" height="28" fill="none" stroke="#0B192C" strokeWidth="6" />
                <rect x="14" y="14" width="12" height="12" fill="#0B192C" />
                <rect x="66" y="6" width="28" height="28" fill="none" stroke="#0B192C" strokeWidth="6" />
                <rect x="74" y="14" width="12" height="12" fill="#0B192C" />
                <rect x="6" y="66" width="28" height="28" fill="none" stroke="#0B192C" strokeWidth="6" />
                <rect x="14" y="74" width="12" height="12" fill="#0B192C" />
                <rect x="44" y="12" width="10" height="10" fill="#1D4ED8" />
                <rect x="44" y="44" width="14" height="14" fill="#0B192C" />
                <rect x="66" y="46" width="10" height="10" fill="#1D4ED8" />
                <rect x="46" y="68" width="12" height="12" fill="#0B192C" />
                <rect x="72" y="70" width="16" height="16" fill="#0B192C" />
              </svg>
            </div>
            {role === 'student' && (
              <Button
                className="w-full"
                onClick={() => {
                  const target = courses.find((c) => c.code === qrCourseCode);
                  if (target) onMarkAttendance(target.id, true);
                  setQrOpen(false);
                }}
              >
                <CheckCircle2 className="h-4 w-4" />
                Confirm QR Check-In
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

interface EventsAdmitCardsViewProps {
  role: UserRole;
  events: CampusEvent[];
  onToggleEventRegistration: (eventId: string) => void;
  onAddEvent: (evt: Omit<CampusEvent, 'id' | 'registered'>) => void;
}

const EVENT_CATEGORY_META: Record<
  CampusEvent['category'],
  { icon: React.ComponentType<{ className?: string }>; gradient: string }
> = {
  Hackathon: { icon: Code2, gradient: 'from-[#0B192C] to-[#1D4ED8]' },
  'Exam Window': { icon: FileCheck2, gradient: 'from-[#0F2544] to-[#334155]' },
  Workshop: { icon: Wrench, gradient: 'from-[#1E3A63] to-[#2563EB]' },
  Seminar: { icon: Presentation, gradient: 'from-[#0B192C] to-[#0284C7]' },
};

export function EventsAdmitCardsView({
  role,
  events,
  onToggleEventRegistration,
  onAddEvent,
}: EventsAdmitCardsViewProps) {
  const [catFilter, setCatFilter] = useState<'All' | CampusEvent['category']>('All');
  const [admitOpen, setAdmitOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CampusEvent['category']>('Workshop');
  const [date, setDate] = useState('Dec 15, 2026');
  const [venue, setVenue] = useState('Main Auditorium');
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const student = PERSONAS.student;
  const visibleEvents =
    catFilter === 'All' ? events : events.filter((e) => e.category === catFilter);

  function handlePublishEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onAddEvent({
      title: title.trim(),
      category,
      date,
      venue,
      eligibility: 'All Enrolled Students · Attendance >= 75%',
      eligible: true,
      seatsLeft: 60,
    });
    setTitle('');
    setCreateOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            Events, Exam Registration &amp; Admit Cards
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            University hackathons, seminars, eligibility-checked exam registrations, and hall tickets
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" onClick={() => setAdmitOpen(true)}>
            <Ticket className="h-4 w-4" />
            Download Admit Card
          </Button>
          {role !== 'student' && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Publish Event
            </Button>
          )}
        </div>
      </div>

      {/* Verified Student Admit Card & Identity Strip */}
      <Card className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 bg-white">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative h-16 w-16 rounded-2xl overflow-hidden border border-[#CBD5E1] bg-[#0F2544] shrink-0 flex items-center justify-center text-white font-display font-bold text-lg">
            {student.avatarUrl && !failedImages['student-avatar'] ? (
              <img
                src={student.avatarUrl}
                alt={`${student.name} Student ID Portrait`}
                referrerPolicy="no-referrer"
                onError={() => setFailedImages((prev) => ({ ...prev, 'student-avatar': true }))}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <span>{student.initials}</span>
            )}
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#15803D] font-semibold">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Exam Hall Ticket Active</span>
              <span aria-hidden="true" className="text-[#94A3B8]">·</span>
              <span className="text-[#475569] font-normal tabular-nums">{student.idCode}</span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0B192C] truncate">
              {student.name}
            </h2>
            <p className="text-xs text-[#5B6B82] truncate">
              {student.department} · {student.semesterOrDesignation}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#334155]">
            <QrCode className="h-5 w-5 text-[#0F2544]" />
            <div>
              <p className="font-semibold text-[#0B192C] tabular-nums">HT-2026-8841</p>
              <p className="text-[11px] text-[#5B6B82]">2 Exams Cleared</p>
            </div>
          </div>
          <Button size="sm" onClick={() => setAdmitOpen(true)}>
            <Printer className="h-3.5 w-3.5" />
            View Hall Ticket
          </Button>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-1.5">
        {(['All', 'Hackathon', 'Workshop', 'Seminar', 'Exam Window'] as const).map((cat) => {
          const Icon = cat === 'All' ? Calendar : EVENT_CATEGORY_META[cat].icon;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors',
                catFilter === cat
                  ? 'bg-[#0F2544] text-white'
                  : 'bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0B192C]'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{cat}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {visibleEvents.map((evt) => {
          const meta = EVENT_CATEGORY_META[evt.category];
          const CatIcon = meta.icon;
          const showImage = evt.imageUrl && !failedImages[evt.id];
          return (
            <Card key={evt.id} className="overflow-hidden flex flex-col justify-between">
              <div>
                <div
                  className={cn(
                    'relative aspect-video w-full overflow-hidden bg-gradient-to-br',
                    meta.gradient
                  )}
                >
                  {showImage ? (
                    <img
                      src={evt.imageUrl}
                      alt={evt.title}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [evt.id]: true }))}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-white/85">
                      <CatIcon className="h-10 w-10" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B192C]/75 via-[#0B192C]/20 to-transparent" />
                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-xs font-medium text-white">
                    <span className="inline-flex items-center gap-1.5">
                      <CatIcon className="h-3.5 w-3.5 text-[#93C5FD]" />
                      <span>{evt.category}</span>
                    </span>
                    <span className="tabular-nums text-[#E2E8F0]">{evt.date}</span>
                  </div>
                </div>

                <div className="p-5 pb-4 space-y-2">
                  <h2 className="font-display text-base font-bold text-[#0B192C] leading-snug">
                    {evt.title}
                  </h2>
                  <p className="flex items-center gap-1.5 text-xs text-[#475569]">
                    <MapPin className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" />
                    <span>{evt.venue}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-[#5B6B82]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
                    <span>{evt.eligibility}</span>
                  </p>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-[#EEF2F7] flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#5B6B82] tabular-nums">
                  <Users className="h-3.5 w-3.5 text-[#64748B]" />
                  <span>{evt.seatsLeft} seats left</span>
                </span>
                <Button
                  size="sm"
                  variant={evt.registered ? 'lime' : 'default'}
                  onClick={() => onToggleEventRegistration(evt.id)}
                >
                  {evt.registered ? 'Registered' : 'Register Now'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Dialog open={admitOpen} onOpenChange={setAdmitOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Examination Admit Card · Fall 2026</DialogTitle>
            <DialogDescription>Official hall ticket verified by EduNexus AI Registrar</DialogDescription>
          </DialogHeader>
          <div className="mt-3 rounded-2xl border border-[#CBD5E1] bg-[#F8FAFC] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="h-16 w-16 rounded-xl overflow-hidden border border-[#CBD5E1] bg-[#0F2544] shrink-0 flex items-center justify-center text-white font-bold">
                  {student.avatarUrl && !failedImages['modal-avatar'] ? (
                    <img
                      src={student.avatarUrl}
                      alt={`${student.name} Admit Card Photo`}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, 'modal-avatar': true }))}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <span>{student.initials}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-display text-base font-bold text-[#0B192C] truncate">
                    {student.name}
                  </p>
                  <p className="text-[#5B6B82] tabular-nums">
                    {student.idCode} · {student.subtitle}
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1 font-mono font-semibold text-[#15803D]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    ELIGIBLE · VERIFIED
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#CBD5E1] bg-white p-2 shrink-0">
                <svg viewBox="0 0 64 64" className="h-12 w-12" aria-label="Admit Card QR Seal">
                  <rect x="4" y="4" width="18" height="18" fill="none" stroke="#0B192C" strokeWidth="4" />
                  <rect x="9" y="9" width="8" height="8" fill="#0B192C" />
                  <rect x="42" y="4" width="18" height="18" fill="none" stroke="#0B192C" strokeWidth="4" />
                  <rect x="47" y="9" width="8" height="8" fill="#0B192C" />
                  <rect x="4" y="42" width="18" height="18" fill="none" stroke="#0B192C" strokeWidth="4" />
                  <rect x="9" y="47" width="8" height="8" fill="#0B192C" />
                  <rect x="28" y="28" width="10" height="10" fill="#1D4ED8" />
                  <rect x="44" y="44" width="14" height="14" fill="#0B192C" />
                </svg>
              </div>
            </div>

            <div className="space-y-2 text-[#334155]">
              <p className="font-semibold text-[#0B192C]">Cleared Examinations</p>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-[#E2E8F0] px-3 py-2">
                <span className="flex items-center gap-2 font-medium text-[#0B192C]">
                  <Building2 className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  EXM-301 · Operating Systems Midterm
                </span>
                <span className="flex items-center gap-1 text-[#5B6B82] tabular-nums">
                  <Clock className="h-3 w-3" />
                  Central Hall B
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-[#E2E8F0] px-3 py-2">
                <span className="flex items-center gap-2 font-medium text-[#0B192C]">
                  <Building2 className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  EXM-305 · ML Evaluation &amp; Regression Quiz
                </span>
                <span className="flex items-center gap-1 text-[#5B6B82] tabular-nums">
                  <Clock className="h-3 w-3" />
                  Systems Lab 4
                </span>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print Admit Card
            </Button>
            <Button onClick={() => setAdmitOpen(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Publish University Event</DialogTitle>
            <DialogDescription>Announce workshops, hackathons, or examination registration windows.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePublishEvent} className="mt-4 space-y-4">
            <Input
              placeholder="Event title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CampusEvent['category'])}
                className="h-9 rounded-xl border border-[#CBD5E1] px-3 text-xs bg-white"
              >
                <option value="Workshop">Workshop</option>
                <option value="Hackathon">Hackathon</option>
                <option value="Seminar">Seminar</option>
                <option value="Exam Window">Exam Window</option>
              </select>
              <Input value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <Input value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Venue" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Publish Event</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
