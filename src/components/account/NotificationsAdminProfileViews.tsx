import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  Code2,
  FileCheck2,
  KeyRound,
  Lock,
  MailCheck,
  Plus,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Video,
  XCircle,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { stepLiveFeed } from '@/src/lib/academics';
import { cn } from '@/src/lib/utils';
import {
  PERSONAS,
  type AuditLogEntry,
  type DepartmentRecord,
  type DirectoryAccount,
  type NavSection,
  type NotificationItem,
  type PendingFacultyItem,
  type UserPersona,
  type UserRole,
} from '@/src/data/seedData';

/* -------------------------------------------------------------------------- */
/* FR-16: NOTIFICATION CENTER                                                 */
/* -------------------------------------------------------------------------- */

interface NotificationsCenterViewProps {
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onSelectNotification: (item: NotificationItem) => void;
}

const NOTIFICATION_TONE: Record<
  NotificationItem['category'],
  { icon: React.ComponentType<{ className?: string }>; badge: string; tag: string }
> = {
  Materials: { icon: BookOpen, badge: 'bg-teal-500/15 text-teal-700', tag: 'text-teal-700' },
  Classroom: { icon: Video, badge: 'bg-[#DBEAFE] text-[#1D4ED8]', tag: 'text-[#1D4ED8]' },
  Exams: { icon: FileCheck2, badge: 'bg-indigo-500/15 text-indigo-700', tag: 'text-indigo-700' },
  Attendance: { icon: AlertTriangle, badge: 'bg-orange-500/15 text-orange-700', tag: 'text-orange-700' },
  Coding: { icon: Code2, badge: 'bg-emerald-500/15 text-emerald-700', tag: 'text-emerald-700' },
  Placement: { icon: Briefcase, badge: 'bg-amber-400/20 text-amber-800', tag: 'text-amber-800' },
  Events: { icon: Sparkles, badge: 'bg-sky-500/15 text-sky-700', tag: 'text-sky-700' },
};

const VISIBLE_LIVE_ITEMS = 5;

export function NotificationsCenterView({
  notifications,
  onMarkAllRead,
  onSelectNotification,
}: NotificationsCenterViewProps) {
  const reduce = useReducedMotion();
  const [categoryFilter, setCategoryFilter] = useState<'All' | NotificationItem['category']>('All');
  const [prefs, setPrefs] = useState({ inApp: true, email: true, push: false });

  const visible = useMemo(
    () =>
      categoryFilter === 'All'
        ? notifications
        : notifications.filter((n) => n.category === categoryFilter),
    [notifications, categoryFilter]
  );

  const [liveFeed, setLiveFeed] = useState<Array<{ item: NotificationItem; feedKey: number }>>(() =>
    stepLiveFeed([], visible, VISIBLE_LIVE_ITEMS)
  );

  useEffect(() => {
    setLiveFeed(stepLiveFeed([], visible, VISIBLE_LIVE_ITEMS));
  }, [visible]);

  useEffect(() => {
    if (visible.length <= 1) return;
    const timer = window.setInterval(() => {
      setLiveFeed((current) => stepLiveFeed(current, visible, VISIBLE_LIVE_ITEMS));
    }, 1800);
    return () => window.clearInterval(timer);
  }, [visible]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            Notification Center
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Real-time alerts across study materials, classrooms, attendance, exams, coding, and placements
          </p>
        </div>
        <Button variant="outline" onClick={onMarkAllRead}>
          <CheckCircle2 className="h-4 w-4 text-[#1D4ED8]" />
          Mark All Read
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-8 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                ['All', 'Materials', 'Classroom', 'Exams', 'Attendance', 'Coding', 'Placement', 'Events'] as const
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors',
                    categoryFilter === cat
                      ? 'bg-[#0F2544] text-white'
                      : 'bg-[#F4F7FB] text-[#475569] hover:text-[#0B192C]'
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            <span className="flex items-center gap-1.5 text-xs font-semibold text-teal-600 shrink-0">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-teal-500 opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex size-2 rounded-full bg-teal-500" />
              </span>
              Live
            </span>
          </div>

          <div data-testid="live-notifications-feed" className="overflow-hidden">
            <ul className="flex h-[348px] flex-col gap-2 overflow-hidden" aria-live="polite">
              <AnimatePresence initial={false}>
                {liveFeed.map(({ item, feedKey }) => {
                  const tone = NOTIFICATION_TONE[item.category] ?? {
                    icon: Bell,
                    badge: 'bg-[#DBEAFE] text-[#0F2544]',
                    tag: 'text-[#64748B]',
                  };
                  const Icon = tone.icon;
                  return (
                    <motion.li
                      key={feedKey}
                      layout={!reduce}
                      initial={reduce ? false : { opacity: 0, y: -16, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectNotification(item)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl border border-[#E2E8F0]/90 px-3.5 py-3 text-left transition-colors hover:bg-[#F8FAFC] cursor-pointer',
                          !item.read ? 'bg-[#EFF6FF]/70' : 'bg-white/60'
                        )}
                      >
                        <span
                          className={cn(
                            'flex size-9 shrink-0 items-center justify-center rounded-full',
                            tone.badge
                          )}
                        >
                          <Icon className="size-4" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-xs font-semibold text-[#0B192C]">
                            {item.title}
                          </span>
                          <span className="truncate text-xs text-[#475569]">{item.detail}</span>
                        </span>
                        <span className={cn('text-[11px] font-medium shrink-0 tabular-nums', tone.tag)}>
                          {item.category} · {item.time}
                        </span>
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </div>
        </Card>

        <Card className="lg:col-span-4 p-5 space-y-4 h-fit">
          <h2 className="font-display text-base font-semibold text-[#0B192C]">
            Delivery Channels (FR-16)
          </h2>
          {(
            [
              { key: 'inApp' as const, label: 'In-App Real-Time Feed', desc: 'Instant Socket.IO updates' },
              { key: 'email' as const, label: 'Email Digests', desc: 'Deadlines, attendance & exam notices' },
              { key: 'push' as const, label: 'Optional Browser Push', desc: 'Live class start reminders' },
            ]
          ).map((ch) => (
            <label
              key={ch.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] p-3 cursor-pointer"
            >
              <div>
                <p className="text-xs font-semibold text-[#0B192C]">{ch.label}</p>
                <p className="text-[11px] text-[#5B6B82]">{ch.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={prefs[ch.key]}
                onChange={(e) => setPrefs((p) => ({ ...p, [ch.key]: e.target.checked }))}
                className="h-4 w-4 accent-[#1D4ED8]"
              />
            </label>
          ))}
        </Card>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* FR-01 & §3.3: SUPER ADMIN INSTITUTIONAL GOVERNANCE                         */
/* -------------------------------------------------------------------------- */

interface AdminGovernanceViewProps {
  pendingFaculty: PendingFacultyItem[];
  departments: DepartmentRecord[];
  accounts: DirectoryAccount[];
  auditLogs: AuditLogEntry[];
  onApproveFaculty: (id: string, approve: boolean) => void;
  onAddDepartment: (dept: Omit<DepartmentRecord, 'id'>) => void;
  onToggleAccountActive: (id: string) => void;
  onAddAccount: (acc: Omit<DirectoryAccount, 'id' | 'active'>) => void;
}

export function AdminGovernanceView({
  pendingFaculty,
  departments,
  accounts,
  auditLogs,
  onApproveFaculty,
  onAddDepartment,
  onToggleAccountActive,
  onAddAccount,
}: AdminGovernanceViewProps) {
  const [deptCode, setDeptCode] = useState('');
  const [deptName, setDeptName] = useState('');
  const [deptHead, setDeptHead] = useState('');

  const [accName, setAccName] = useState('');
  const [accEmail, setAccEmail] = useState('');
  const [accRole, setAccRole] = useState<'Student' | 'Faculty'>('Student');

  function handleCreateDepartment(e: React.FormEvent) {
    e.preventDefault();
    if (!deptCode.trim() || !deptName.trim()) return;
    onAddDepartment({
      code: deptCode.trim().toUpperCase(),
      name: deptName.trim(),
      head: deptHead.trim() || 'TBA',
      coursesCount: 4,
      studentsCount: 120,
      activeSession: 'Fall 2026',
    });
    setDeptCode('');
    setDeptName('');
    setDeptHead('');
  }

  function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!accName.trim() || !accEmail.trim()) return;
    onAddAccount({
      name: accName.trim(),
      email: accEmail.trim(),
      role: accRole,
      department: 'CSE',
    });
    setAccName('');
    setAccEmail('');
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
          Institutional Governance &amp; Administration
        </h1>
        <p className="mt-1 text-sm text-[#5B6B82]">
          Faculty verification, account lifecycle, departments, academic sessions, timetables, and audit logs
        </p>
      </div>

      <Tabs defaultValue="verification">
        <TabsList>
          <TabsTrigger value="verification">Faculty Verification</TabsTrigger>
          <TabsTrigger value="accounts">User Accounts</TabsTrigger>
          <TabsTrigger value="departments">Departments &amp; Sessions</TabsTrigger>
          <TabsTrigger value="timetables">Timetables &amp; Exams</TabsTrigger>
          <TabsTrigger value="audit">Audit Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="verification">
          <Card className="p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Pending Faculty Authorizations
            </h2>
            <div className="divide-y divide-[#EEF2F7]">
              {pendingFaculty.map((fac) => (
                <div key={fac.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0B192C]">{fac.name}</p>
                    <p className="text-xs text-[#5B6B82]">
                      {fac.email} · {fac.designation} · {fac.department} · {fac.submittedAt}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {fac.status === 'Pending' ? (
                      <>
                        <Button size="sm" variant="outline" onClick={() => onApproveFaculty(fac.id, false)}>
                          <XCircle className="h-3.5 w-3.5 text-[#DC2626]" />
                          Reject
                        </Button>
                        <Button size="sm" onClick={() => onApproveFaculty(fac.id, true)}>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#93C5FD]" />
                          Approve Faculty
                        </Button>
                      </>
                    ) : (
                      <span
                        className={cn(
                          'text-xs font-semibold',
                          fac.status === 'Approved' ? 'text-[#15803D]' : 'text-[#DC2626]'
                        )}
                      >
                        {fac.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="accounts">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-8 p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#0B192C]">
                University Account Directory
              </h2>
              <div className="divide-y divide-[#EEF2F7]">
                {accounts.map((acc) => (
                  <div key={acc.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-[#0B192C]">
                        {acc.name} · {acc.role}
                      </p>
                      <p className="text-[#5B6B82]">
                        {acc.email} · Dept {acc.department}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={acc.active ? 'outline' : 'default'}
                      onClick={() => onToggleAccountActive(acc.id)}
                    >
                      {acc.active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="lg:col-span-4 p-5 space-y-3 h-fit">
              <h2 className="font-display text-base font-semibold text-[#0B192C]">
                Provision User Account
              </h2>
              <form onSubmit={handleCreateAccount} className="space-y-3">
                <Input placeholder="Full name" value={accName} onChange={(e) => setAccName(e.target.value)} />
                <Input placeholder="Institutional email" value={accEmail} onChange={(e) => setAccEmail(e.target.value)} />
                <select
                  value={accRole}
                  onChange={(e) => setAccRole(e.target.value as 'Student' | 'Faculty')}
                  className="h-9 w-full rounded-xl border border-[#CBD5E1] px-3 text-xs bg-white"
                >
                  <option value="Student">Student</option>
                  <option value="Faculty">Faculty</option>
                </select>
                <Button type="submit" size="sm" className="w-full">
                  <UserPlus className="h-4 w-4" />
                  Create Account
                </Button>
              </form>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="departments">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {departments.map((d) => (
                <Card key={d.id} className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#1D4ED8]">
                    <span>{d.code}</span>
                    <span>{d.activeSession}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0B192C]">{d.name}</h3>
                  <p className="text-xs text-[#5B6B82]">Head: {d.head}</p>
                  <p className="text-xs font-semibold text-[#0F2544] tabular-nums">
                    {d.coursesCount} courses · {d.studentsCount} students
                  </p>
                </Card>
              ))}
            </div>

            <Card className="lg:col-span-4 p-5 space-y-3 h-fit">
              <h2 className="font-display text-base font-semibold text-[#0B192C]">
                Create Department
              </h2>
              <form onSubmit={handleCreateDepartment} className="space-y-3">
                <Input placeholder="Code (e.g., ECE)" value={deptCode} onChange={(e) => setDeptCode(e.target.value)} />
                <Input placeholder="Department name" value={deptName} onChange={(e) => setDeptName(e.target.value)} />
                <Input placeholder="Department Head" value={deptHead} onChange={(e) => setDeptHead(e.target.value)} />
                <Button type="submit" size="sm" className="w-full">
                  <Building2 className="h-4 w-4" />
                  Add Department
                </Button>
              </form>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="timetables">
          <Card className="p-5 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Institutional Timetables &amp; Examination Windows (Fall 2026)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {[
                { slot: 'Mon / Thu · 10:30 AM', title: 'CS301 Operating Systems', room: 'Room 304 + AI Agent Ready' },
                { slot: 'Tue / Thu · 01:00 PM', title: 'CS305 Applied ML & RAG', room: 'Systems Lab 2' },
                { slot: 'Dec 18 – Dec 28', title: 'End-Semester Theory Exams', room: 'Central Hall B' },
              ].map((row) => (
                <div key={row.title} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1">
                  <p className="font-semibold text-[#1D4ED8]">{row.slot}</p>
                  <p className="font-semibold text-[#0B192C] text-sm">{row.title}</p>
                  <p className="text-[#5B6B82]">{row.room}</p>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="audit">
          <Card className="p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              System Security &amp; Governance Audit Logs
            </h2>
            <div className="divide-y divide-[#EEF2F7]">
              {auditLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#0B192C]">{log.action}</p>
                    <p className="text-[#5B6B82]">
                      Actor: {log.actor} · Scope: {log.scope}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B]">{log.timestamp}</span>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* FR-01: PROFILE, EMAIL VERIFICATION, JWT SESSION & AUTH FLOWS               */
/* -------------------------------------------------------------------------- */

interface ProfileAuthViewProps {
  role: UserRole;
  onChangeRole: (r: UserRole) => void;
  onSubmitFacultyRegistration: (item: Omit<PendingFacultyItem, 'id' | 'submittedAt' | 'status'>) => void;
}

export function ProfileAuthView({
  role,
  onChangeRole,
  onSubmitFacultyRegistration,
}: ProfileAuthViewProps) {
  const [profiles, setProfiles] = useState<Record<UserRole, UserPersona>>(PERSONAS);
  const active = profiles[role];

  const [phone, setPhone] = useState(active.phone);
  const [bioOrSem, setBioOrSem] = useState(active.semesterOrDesignation);
  const [savedNotice, setSavedNotice] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [regOpen, setRegOpen] = useState(false);

  const [regRole, setRegRole] = useState<'student' | 'faculty'>('faculty');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDept, setRegDept] = useState('Computer Science & Engineering');

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfiles((prev) => ({
      ...prev,
      [role]: { ...prev[role], phone, semesterOrDesignation: bioOrSem },
    }));
    setSavedNotice('Profile preferences saved.');
    window.setTimeout(() => setSavedNotice(''), 2500);
  }

  function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim()) return;
    if (regRole === 'faculty') {
      onSubmitFacultyRegistration({
        name: regName.trim(),
        email: regEmail.trim(),
        department: regDept,
        designation: 'Assistant Professor',
      });
      setSavedNotice('Faculty registration submitted for Super Admin verification.');
    } else {
      setSavedNotice(`Student account registered for ${regName.trim()} with email verification sent.`);
    }
    setRegName('');
    setRegEmail('');
    setRegOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            Profile, RBAC &amp; Authentication
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Manage academic profile details, email verification, password reset, and JWT refresh sessions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setResetOpen(true)}>
            <KeyRound className="h-4 w-4" />
            Password Reset
          </Button>
          <Button onClick={() => setRegOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Register Student / Faculty
          </Button>
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs font-medium text-[#0F2544]">
          {savedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="flex items-center gap-4 border-b border-[#EEF2F7] pb-4">
            <span
              className="flex h-14 w-14 items-center justify-center rounded-2xl text-lg font-bold text-white shrink-0"
              style={{ backgroundColor: active.avatarBg }}
            >
              {active.initials}
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B192C]">{active.name}</h2>
              <p className="text-xs text-[#5B6B82]">
                {active.idCode} · {active.department} · {active.sessionOrTenure}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                <MailCheck className="h-3.5 w-3.5" />
                Email Verified ({active.email})
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#0B192C]">Contact Phone</label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#0B192C]">
                  {role === 'student' ? 'Semester & Batch' : 'Designation & Subjects'}
                </label>
                <Input value={bioOrSem} onChange={(e) => setBioOrSem(e.target.value)} />
              </div>
            </div>
            <Button type="submit">Save Profile Details</Button>
          </form>
        </Card>

        <Card className="lg:col-span-5 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              JWT Session &amp; Role Access
            </h2>
            <ShieldCheck className="h-5 w-5 text-[#1D4ED8]" />
          </div>
          <div className="rounded-xl bg-[#F4F7FB] p-4 space-y-2 text-xs text-[#334155]">
            <p className="flex items-center gap-2 font-semibold text-[#0F2544]">
              <Lock className="h-3.5 w-3.5 text-[#1D4ED8]" />
              Access Token: Active (HS256 · 15m TTL)
            </p>
            <p>Refresh Token Rotation: Enabled · HttpOnly Scope</p>
            <p>Active Role Guard: {role.toUpperCase()} RBAC Policy</p>
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#0B192C]">Quick Role Switch</p>
            <div className="grid grid-cols-3 gap-2">
              {(['student', 'faculty', 'admin'] as UserRole[]).map((r) => (
                <Button
                  key={r}
                  size="sm"
                  variant={role === r ? 'default' : 'outline'}
                  onClick={() => onChangeRole(r)}
                  className="capitalize"
                >
                  {r === 'admin' ? 'Admin' : r}
                </Button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Password Reset Modal */}
      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Password Reset Request</DialogTitle>
            <DialogDescription>
              Send a signed password reset link to {active.email}.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setResetOpen(false);
                setSavedNotice(`Password reset link dispatched to ${active.email}.`);
              }}
            >
              Send Reset Link
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Registration Modal */}
      <Dialog open={regOpen} onOpenChange={setRegOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Register New University Account</DialogTitle>
            <DialogDescription>
              Faculty registrations enter the Super Admin approval queue prior to accessing course tools.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRegisterSubmit} className="mt-4 space-y-3">
            <select
              value={regRole}
              onChange={(e) => setRegRole(e.target.value as 'student' | 'faculty')}
              className="h-9 w-full rounded-xl border border-[#CBD5E1] px-3 text-xs bg-white"
            >
              <option value="student">Student Account</option>
              <option value="faculty">Faculty Account (Requires Admin Verification)</option>
            </select>
            <Input placeholder="Full Name" value={regName} onChange={(e) => setRegName(e.target.value)} />
            <Input placeholder="Institutional Email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} />
            <Input placeholder="Department" value={regDept} onChange={(e) => setRegDept(e.target.value)} />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setRegOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <UserCheck className="h-4 w-4" />
                Submit Registration
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
