import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  Users,
  AlertTriangle,
  Bot,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Progress } from '@/src/components/ui/progress';
import { cn } from '@/src/lib/utils';
import {
  MONTHLY_PERFORMANCE_SERIES,
  WEEKLY_STUDY_HOURS,
  type AcademicWorkItem,
  type CourseItem,
  type LessonSession,
  type NavSection,
  type PendingFacultyItem,
  type UserRole,
} from '@/src/data/seedData';
import { calculateAttendancePercentage } from '@/src/lib/academics';

interface OverviewViewProps {
  role: UserRole;
  courses: CourseItem[];
  lessons: LessonSession[];
  workItems: AcademicWorkItem[];
  pendingFaculty: PendingFacultyItem[];
  currentCgpa: number;
  onNavigate: (section: NavSection, contextId?: string) => void;
  onApproveFaculty: (id: string, approve: boolean) => void;
}

type CourseFilter = 'All' | 'Mandatory' | 'Recommended' | 'Completed';

export function OverviewView({
  role,
  courses,
  lessons,
  workItems,
  pendingFaculty,
  currentCgpa,
  onNavigate,
  onApproveFaculty,
}: OverviewViewProps) {
  const [courseFilter, setCourseFilter] = useState<CourseFilter>('All');
  const [selectedDay, setSelectedDay] = useState<number>(27);
  const [chartWindow, setChartWindow] = useState<'6m' | '3m'>('6m');
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);

  const filteredCourses = useMemo(() => {
    if (courseFilter === 'All') return courses.slice(0, 4);
    return courses.filter((c) => c.category === courseFilter).slice(0, 4);
  }, [courses, courseFilter]);

  const totalHours = useMemo(
    () => WEEKLY_STUDY_HOURS.reduce((sum, d) => sum + d.hours, 0).toFixed(1),
    []
  );

  const avgAttendance = useMemo(() => {
    const attended = courses.reduce((s, c) => s + c.attendanceAttended, 0);
    const total = courses.reduce((s, c) => s + c.attendanceTotal, 0);
    return calculateAttendancePercentage(attended, total).percentage;
  }, [courses]);

  const shortageCourse = useMemo(() => {
    return courses.find(
      (c) => calculateAttendancePercentage(c.attendanceAttended, c.attendanceTotal).status === 'Shortage'
    );
  }, [courses]);

  const visibleLessons = useMemo(() => {
    const matching = lessons.filter((l) => l.dayNumber === selectedDay);
    return matching.length > 0 ? matching : lessons;
  }, [lessons, selectedDay]);

  const perfSeries = useMemo(
    () => (chartWindow === '3m' ? MONTHLY_PERFORMANCE_SERIES.slice(-3) : MONTHLY_PERFORMANCE_SERIES),
    [chartWindow]
  );

  if (role === 'admin') {
    const pendingCount = pendingFaculty.filter((f) => f.status === 'Pending').length;
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] text-balance">
              Institutional Governance
            </h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Dean Marcus Vance · Fall 2026 Academic Operations &amp; Faculty Verification
            </p>
          </div>
          <Button onClick={() => onNavigate('admin-governance')}>
            Open Governance Console
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Admin KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Active Students', value: '2,840', delta: '+6.2% YoY', icon: Users, tint: '#DCEEFF' },
            { label: 'Verified Faculty', value: '148', delta: `${pendingCount} pending`, icon: UserCheck, tint: '#DCF899' },
            { label: 'AI Agent Sessions', value: '34', delta: '100% approved', icon: Bot, tint: '#EAD9FF' },
            { label: 'System Compliance', value: '99.4%', delta: 'Audit ready', icon: ShieldCheck, tint: '#FDE6C4' },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.label}>
                <CardContent className="p-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#6B7280]">{stat.label}</p>
                    <p className="mt-1.5 font-display text-2xl font-bold text-[#111827] tabular-nums">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280]">{stat.delta}</p>
                  </div>
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[#111827] shrink-0"
                    style={{ backgroundColor: stat.tint }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Faculty Verification Queue */}
          <Card className="lg:col-span-7">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Faculty Verification Queue</CardTitle>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Authorize faculty accounts before granting course and AI Agent access
                </p>
              </div>
              <span className="text-xs font-medium text-[#6B7280] tabular-nums">
                {pendingCount} awaiting action
              </span>
            </CardHeader>
            <CardContent className="divide-y divide-[#F1F3F6]">
              {pendingFaculty.map((fac) => (
                <div
                  key={fac.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{fac.name}</p>
                    <p className="text-xs text-[#6B7280]">
                      {fac.designation} · {fac.department} · {fac.submittedAt}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {fac.status === 'Pending' ? (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onApproveFaculty(fac.id, false)}
                        >
                          <XCircle className="h-3.5 w-3.5 text-[#DC2626]" />
                          Reject
                        </Button>
                        <Button size="sm" onClick={() => onApproveFaculty(fac.id, true)}>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#D9F99D]" />
                          Approve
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
            </CardContent>
          </Card>

          {/* Panze-style Department Donut Summary */}
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Enrollment by Department</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-6">
              <div className="relative h-36 w-36 shrink-0">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="60" cy="60" r="46" fill="none" stroke="#F1F3F5" strokeWidth="14" />
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="#8B5CF6"
                    strokeWidth="14"
                    strokeDasharray="135 289"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="#D9F99D"
                    strokeWidth="14"
                    strokeDasharray="82 289"
                    strokeDashoffset="-142"
                    strokeLinecap="round"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="#FDBA74"
                    strokeWidth="14"
                    strokeDasharray="58 289"
                    strokeDashoffset="-230"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] text-[#6B7280]">Total</span>
                  <span className="font-display text-lg font-bold text-[#111827] tabular-nums">
                    2,840
                  </span>
                </div>
              </div>
              <div className="space-y-2.5 flex-1">
                {[
                  { name: 'Computer Science', pct: '48%', color: '#8B5CF6' },
                  { name: 'AI & Data Science', pct: '29%', color: '#84CC16' },
                  { name: 'Cloud & Systems', pct: '23%', color: '#F59E0B' },
                ].map((dept) => (
                  <div key={dept.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#4B5563]">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: dept.color }}
                      />
                      {dept.name}
                    </span>
                    <span className="font-semibold text-[#111827] tabular-nums">{dept.pct}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (role === 'faculty') {
    const pendingEval = workItems.filter((w) => w.status === 'Submitted' || w.status === 'Pending');
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] text-balance">
              Faculty Teaching Console
            </h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Dr. Elena Rostova · Manage assigned courses, evaluations, and AI Faculty Agents
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="outline" onClick={() => onNavigate('courses')}>
              Upload Material
            </Button>
            <Button onClick={() => onNavigate('ai-agent')}>
              <Bot className="h-4 w-4" />
              Configure AI Agent
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {courses.slice(0, 3).map((course) => (
            <div
              key={course.id}
              className="rounded-2xl p-5 transition-transform duration-150 hover:-translate-y-0.5"
              style={{ backgroundColor: course.cardTint }}
            >
              <div className="flex items-center justify-between text-xs text-[#374151]">
                <span className="font-semibold">{course.code}</span>
                <span className="tabular-nums">{course.enrolledCount} students</span>
              </div>
              <h2 className="mt-3 font-display text-base font-bold text-[#111827] leading-snug">
                {course.title}
              </h2>
              <p className="mt-1.5 text-xs text-[#4B5563] line-clamp-2">{course.description}</p>
              <div className="mt-4 flex items-center justify-between gap-3">
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => onNavigate('courses', course.id)}
                >
                  Manage Materials
                </Button>
                <span className="text-xs font-semibold text-[#111827] tabular-nums">
                  {course.progress}% syllabus
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-7">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>Submissions &amp; Exams Queue</CardTitle>
              <button
                type="button"
                onClick={() => onNavigate('assignments')}
                className="text-xs font-medium text-[#0F2544] hover:underline cursor-pointer"
              >
                Open full table
              </button>
            </CardHeader>
            <CardContent className="divide-y divide-[#F1F3F6]">
              {pendingEval.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0B192C] truncate">
                      {item.courseCode} · {item.title}
                    </p>
                    <p className="text-xs text-[#5B6B82]">
                      {item.kind} · Due {item.dueDate} · Max {item.maxMarks} marks
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onNavigate(item.kind === 'Exam' ? 'exams' : 'assignments')}
                  >
                    Review
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>AI Faculty Agent Schedule</CardTitle>
              <button
                type="button"
                onClick={() => onNavigate('ai-agent')}
                className="text-xs font-medium text-[#0F2544] hover:underline cursor-pointer"
              >
                Open studio
              </button>
            </CardHeader>
            <CardContent className="space-y-3">
              {lessons.slice(0, 3).map((les) => (
                <div
                  key={les.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#F4F7FB] p-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0B192C] truncate">
                      {les.courseCode} · {les.title}
                    </p>
                    <p className="text-[11px] text-[#5B6B82]">
                      {les.dayLabel} {les.dayNumber} · {les.time} · {les.status}
                    </p>
                  </div>
                  <Button size="sm" variant="lime" onClick={() => onNavigate('ai-agent', les.id)}>
                    {les.status === 'AI Agent Assigned' ? 'Preview' : 'Assign AI'}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // STUDENT DASHBOARD (Reference-matched Elevate + Panze + Mate fusion)
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            Courses &amp; Overview
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Thursday, Nov 27 · Fall Semester 2026 · 4 Active Courses
          </p>
        </div>
        <Button onClick={() => onNavigate('ai-studio')}>
          <Sparkles className="h-4 w-4 text-[#D9F99D]" />
          Open AI Study Studio
        </Button>
      </div>

      {/* SECTION 1: Elevate-inspired My Courses pastel card container */}
      <Card className="p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 min-w-0 max-w-full">
            <h2 className="font-display text-lg font-semibold text-[#111827]">My Courses</h2>
            <div
              className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F3F4F6] p-1 max-w-full"
              role="group"
              aria-label="Filter courses"
            >
              {(['All', 'Mandatory', 'Recommended', 'Completed'] as CourseFilter[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setCourseFilter(tab)}
                  className={cn(
                    'rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                    courseFilter === tab
                      ? 'bg-[#0F2544] text-white'
                      : 'text-[#5B6B82] hover:text-[#0B192C]'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="text-xs font-semibold text-[#111827] hover:underline cursor-pointer whitespace-nowrap"
          >
            View all courses
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {filteredCourses.map((course, idx) => (
            <motion.button
              key={course.id}
              type="button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.04 }}
              onClick={() => onNavigate('courses', course.id)}
              className="group flex flex-col justify-between rounded-2xl p-4 sm:p-5 text-left transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111827] cursor-pointer min-h-[188px]"
              style={{ backgroundColor: course.cardTint }}
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#1F2937]/80">
                  <Calendar className="h-3.5 w-3.5 shrink-0" />
                  <span>{course.dueLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{course.code}</span>
                </div>
                <h3 className="mt-3 font-display text-[15px] font-bold leading-snug text-[#111827] group-hover:underline">
                  {course.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#374151] line-clamp-2">
                  {course.description}
                </p>
              </div>

              <div className="mt-5 flex items-center gap-3">
                <Progress
                  value={course.progress}
                  className="h-2 bg-white/75"
                  indicatorClassName="bg-[#111827]"
                />
                <span className="text-xs font-semibold text-[#111827] tabular-nums shrink-0">
                  {course.progress}%
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </Card>

      {/* SECTION 2: Weekly Progress + Next Lessons (Elevate & Panze Bento) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weekly Progress Chart */}
        <Card className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-[#111827]">
                Weekly Progress
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                aria-label="Open full GPA and study analytics"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#ECEEF2] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-3xl font-bold text-[#111827] tabular-nums">
                  {totalHours}
                </span>
                <span className="text-xs font-medium text-[#6B7280]">Hours Studied</span>
              </div>
              <span className="text-xs font-semibold text-[#15803D] tabular-nums">
                +8.4% vs last week
              </span>
            </div>

            {/* Mon - Sun Interactive Bar Chart with subtle scale lines */}
            <div className="relative mt-6 pt-4">
              <div className="pointer-events-none absolute inset-x-0 top-4 bottom-6 flex flex-col justify-between">
                {['5h', '3h', '1h'].map((tick) => (
                  <div key={tick} className="flex items-center gap-2">
                    <span className="w-5 text-[10px] text-[#9CA3AF] tabular-nums">{tick}</span>
                    <div className="flex-1 border-t border-dashed border-[#ECEEF2]" />
                  </div>
                ))}
              </div>
              <div className="relative pl-7 grid grid-cols-7 gap-2.5 items-end h-40">
                {WEEKLY_STUDY_HOURS.map((bar) => {
                  const heightPct = Math.round((bar.hours / 5) * 100);
                  const isActive = bar.highlight || hoveredBar === bar.day;
                  return (
                    <div
                      key={bar.day}
                      onMouseEnter={() => setHoveredBar(bar.day)}
                      onMouseLeave={() => setHoveredBar(null)}
                      className="flex flex-col items-center gap-2 h-full justify-end"
                    >
                      <span
                        className={cn(
                          'text-[11px] font-medium tabular-nums transition-opacity',
                          hoveredBar === bar.day ? 'opacity-100 text-[#111827]' : 'opacity-0'
                        )}
                      >
                        {bar.hours}h
                      </span>
                      <div className="w-full flex-1 flex items-end">
                        <div
                          className={cn(
                            'w-full rounded-xl transition-all duration-200',
                            isActive ? 'bg-[#FDE6C4]' : 'bg-[#F3F4F6] hover:bg-[#E5E7EB]'
                          )}
                          style={{ height: `${heightPct}%` }}
                          title={`${bar.day}: ${bar.hours} hrs`}
                        />
                      </div>
                      <span
                        className={cn(
                          'text-[11px] font-medium tracking-wide',
                          bar.highlight ? 'font-bold text-[#111827]' : 'text-[#9CA3AF]'
                        )}
                      >
                        {bar.day}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#F1F3F6] grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Courses Completed', value: '8' },
              { label: 'In Progress', value: '4' },
              { label: 'Avg Attendance', value: `${avgAttendance}%` },
              { label: 'Current CGPA', value: currentCgpa.toFixed(2) },
            ].map((m) => (
              <div key={m.label}>
                <p className="text-[11px] text-[#6B7280] leading-tight">{m.label}</p>
                <p className="mt-1 font-display text-xl font-bold text-[#111827] tabular-nums">
                  {m.value}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Next Lessons + Calendar Strip (Elevate-inspired) */}
        <Card className="lg:col-span-6 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-[#111827]">Next Lessons</h2>
            <button
              type="button"
              onClick={() => onNavigate('classroom')}
              className="text-xs font-semibold text-[#111827] hover:underline cursor-pointer"
            >
              View classroom
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center">
            {[
              { label: 'MON', num: 24 },
              { label: 'TUE', num: 25 },
              { label: 'WED', num: 26 },
              { label: 'THU', num: 27 },
              { label: 'FRI', num: 28 },
              { label: 'SAT', num: 29 },
              { label: 'SUN', num: 30 },
            ].map((d) => {
              const active = selectedDay === d.num;
              return (
                <button
                  key={d.num}
                  type="button"
                  onClick={() => setSelectedDay(d.num)}
                  className="flex flex-col items-center gap-1.5 py-1 cursor-pointer group"
                >
                  <span
                    className={cn(
                      'text-[11px] font-medium',
                      active ? 'font-bold text-[#111827]' : 'text-[#9CA3AF]'
                    )}
                  >
                    {d.label}
                  </span>
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors',
                      active
                        ? 'bg-[#0F2544] text-white'
                        : 'text-[#475569] group-hover:bg-[#EEF2F7]'
                    )}
                  >
                    {d.num}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 divide-y divide-[#F1F3F6]">
            {visibleLessons.slice(0, 4).map((les) => (
              <button
                key={les.id}
                type="button"
                onClick={() => onNavigate('classroom', les.id)}
                className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-[#F9FAFB] -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#111827] truncate">{les.title}</p>
                  <p
                    className={cn(
                      'text-xs font-medium mt-0.5',
                      les.status === 'Completed'
                        ? 'text-[#15803D]'
                        : les.status === 'AI Agent Assigned'
                        ? 'text-[#6D28D9]'
                        : les.status === 'Live Now'
                        ? 'text-[#D97706]'
                        : 'text-[#6B7280]'
                    )}
                  >
                    {les.status} · {les.courseCode}
                  </p>
                </div>

                <div className="hidden sm:flex items-center gap-2 shrink-0">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F1F3F5] text-[11px] font-semibold text-[#111827]">
                    {les.instructorInitials}
                  </span>
                  <span className="text-xs text-[#4B5563] w-28 truncate">{les.instructor}</span>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-xs font-semibold text-[#111827] tabular-nums">{les.time}</p>
                  <p className="text-[11px] text-[#9CA3AF] tabular-nums">{les.duration}</p>
                </div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* SECTION 3: Panze Dual-Bar Performance + Mate Readiness Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#111827]">
                Academic Score &amp; Study Velocity
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Assessment scores vs weekly engagement index
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-[#F3F4F6] p-1">
              {[
                { id: '6m' as const, label: '6 Months' },
                { id: '3m' as const, label: 'Last 3 Months' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setChartWindow(opt.id)}
                  className={cn(
                    'rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer',
                    chartWindow === opt.id
                      ? 'bg-[#0F2544] text-white'
                      : 'text-[#5B6B82] hover:text-[#0B192C]'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-6 gap-4 items-end h-40">
            {perfSeries.map((item) => (
              <div key={item.label} className="flex flex-col items-center gap-2 h-full justify-end">
                <div className="flex items-end gap-1.5 h-32">
                  <div
                    className="w-3 sm:w-3.5 rounded-t-full bg-gradient-to-t from-[#7C3AED] to-[#C4B5FD] transition-all duration-300"
                    style={{ height: `${item.score}%` }}
                    title={`Exam Score: ${item.score}%`}
                  />
                  <div
                    className="w-3 sm:w-3.5 rounded-t-full bg-gradient-to-t from-[#F59E0B] to-[#FDE68A] transition-all duration-300"
                    style={{ height: `${item.study}%` }}
                    title={`Study Index: ${item.study}%`}
                  />
                </div>
                <span className="text-[11px] font-medium text-[#6B7280]">{item.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-5 text-xs text-[#4B5563]">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#8B5CF6]" />
              Assessment Score
            </span>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#F59E0B]" />
              Study Consistency
            </span>
          </div>
        </Card>

        {/* Mate-inspired Right Summary Rail */}
        <Card className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#111827]">
                Term Readiness Gauge
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs font-semibold text-[#111827] hover:underline cursor-pointer"
              >
                Predict GPA
              </button>
            </div>

            <div className="mt-4 flex flex-col items-center">
              <svg viewBox="0 0 200 112" className="w-48 h-28" aria-label={`CGPA ${currentCgpa} out of 4.00`}>
                <path
                  d="M 20 96 A 80 80 0 0 1 180 96"
                  fill="none"
                  stroke="#E5E7EB"
                  strokeWidth="14"
                  strokeLinecap="round"
                />
                <path
                  d="M 20 96 A 80 80 0 0 1 180 96"
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray="251.2"
                  strokeDashoffset={251.2 - 251.2 * Math.min(1, currentCgpa / 4)}
                />
                <text
                  x="100"
                  y="78"
                  textAnchor="middle"
                  className="fill-[#0B192C] font-display text-2xl font-bold"
                >
                  {currentCgpa.toFixed(2)}
                </text>
                <text x="100" y="98" textAnchor="middle" className="fill-[#5B6B82] text-[11px]">
                  CGPA / 4.00
                </text>
              </svg>
            </div>
          </div>

          <div className="mt-3 space-y-2.5 pt-4 border-t border-[#EEF2F7]">
            {shortageCourse && (
              <button
                type="button"
                onClick={() => onNavigate('attendance')}
                className="flex w-full items-center justify-between gap-3 rounded-xl bg-[#FEF2F2] px-3.5 py-2.5 text-left hover:bg-[#FEE2E2] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <AlertTriangle className="h-4 w-4 text-[#DC2626] shrink-0" />
                  <span className="text-xs font-medium text-[#991B1B] truncate">
                    {shortageCourse.code} Attendance at{' '}
                    {
                      calculateAttendancePercentage(
                        shortageCourse.attendanceAttended,
                        shortageCourse.attendanceTotal
                      ).percentage
                    }
                    % (Below 75%)
                  </span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#DC2626] shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('coding')}
              className="flex w-full items-center justify-between gap-3 rounded-xl bg-[#EFF6FF] px-3.5 py-2.5 text-left hover:bg-[#DBEAFE] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Clock className="h-4 w-4 text-[#1D4ED8] shrink-0" />
                <span className="text-xs font-medium text-[#0F2544] truncate">
                  Daily DSA Streak: 19 Days · Solve Two Sum Pair
                </span>
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0" />
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
