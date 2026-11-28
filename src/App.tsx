/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Sidebar } from '@/src/components/layout/Sidebar';
import { TopHeader } from '@/src/components/layout/TopHeader';
import { CommandSearchDialog } from '@/src/components/layout/CommandSearchDialog';
import { AmbientGlassBackground } from '@/src/components/ui/ambient-glass-bg';
import { OverviewView } from '@/src/components/dashboard/OverviewView';
import { CoursesView } from '@/src/components/courses/CoursesView';
import { AiStudyStudioView } from '@/src/components/ai/AiStudyStudioView';
import { AiNotesVisualsView } from '@/src/components/ai/AiNotesVisualsView';
import { OnlineClassroomView } from '@/src/components/classroom/OnlineClassroomView';
import { ClassroomAgentView } from '@/src/components/classroom/ClassroomAgentView';
import { AcademicOpsView } from '@/src/components/academics/AcademicOpsView';
import {
  AttendanceView,
  EventsAdmitCardsView,
} from '@/src/components/academics/AttendanceEventsViews';
import { GpaAnalyticsView } from '@/src/components/analytics/GpaAnalyticsView';
import { CodingContestsView } from '@/src/components/arena/CodingPlacementView';
import {
  LeaderboardProgressView,
  PlacementHubView,
} from '@/src/components/arena/PlacementLeaderboardViews';
import {
  AdminGovernanceView,
  NotificationsCenterView,
  ProfileAuthView,
} from '@/src/components/account/NotificationsAdminProfileViews';
import { calculateCgpa, type CourseGradeInput, type DocumentChunk } from '@/src/lib/academics';
import {
  DOCUMENT_CHUNKS,
  DSA_PROBLEMS,
  INITIAL_ACADEMIC_ITEMS,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_COMPANY_DRIVES,
  INITIAL_CONTESTS,
  INITIAL_CORRECTION_REQUESTS,
  INITIAL_COURSES,
  INITIAL_DEPARTMENTS,
  INITIAL_DIRECTORY_ACCOUNTS,
  INITIAL_EVENTS,
  INITIAL_GPA_COURSES,
  INITIAL_LESSONS,
  INITIAL_MATERIALS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PENDING_FACULTY,
  PRIOR_SEMESTERS,
  type AcademicWorkItem,
  type AttendanceCorrectionRequest,
  type AuditLogEntry,
  type CampusEvent,
  type CodingContest,
  type CompanyDrive,
  type CourseAnnouncement,
  type CourseItem,
  type CourseMaterial,
  type DepartmentRecord,
  type DirectoryAccount,
  type DsaProblem,
  type LessonSession,
  type NavSection,
  type NotificationItem,
  type PendingFacultyItem,
  type UserRole,
} from '@/src/data/seedData';

const ALLOWED_BY_ROLE: Record<UserRole, NavSection[]> = {
  student: [
    'dashboard',
    'courses',
    'ai-studio',
    'ai-notes',
    'classroom',
    'ai-agent',
    'exams',
    'assignments',
    'attendance',
    'analytics',
    'events',
    'coding',
    'placement',
    'leaderboard',
    'notifications',
    'profile',
  ],
  faculty: [
    'dashboard',
    'courses',
    'ai-studio',
    'ai-notes',
    'classroom',
    'ai-agent',
    'exams',
    'assignments',
    'attendance',
    'analytics',
    'events',
    'coding',
    'leaderboard',
    'notifications',
    'profile',
  ],
  admin: [
    'dashboard',
    'admin-governance',
    'courses',
    'classroom',
    'ai-agent',
    'exams',
    'attendance',
    'events',
    'notifications',
    'profile',
  ],
};

export default function App() {
  const [role, setRole] = useState<UserRole>('student');
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);

  // Core shared application state covering all 17 PRD modules
  const [courses, setCourses] = useState<CourseItem[]>(INITIAL_COURSES);
  const [materials, setMaterials] = useState<CourseMaterial[]>(INITIAL_MATERIALS);
  const [announcements, setAnnouncements] = useState<CourseAnnouncement[]>(INITIAL_ANNOUNCEMENTS);
  const [chunks, setChunks] = useState<DocumentChunk[]>(DOCUMENT_CHUNKS);
  const [lessons, setLessons] = useState<LessonSession[]>(INITIAL_LESSONS);
  const [workItems, setWorkItems] = useState<AcademicWorkItem[]>(INITIAL_ACADEMIC_ITEMS);
  const [events, setEvents] = useState<CampusEvent[]>(INITIAL_EVENTS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [gpaCourses, setGpaCourses] = useState<CourseGradeInput[]>(INITIAL_GPA_COURSES);
  const [pendingFaculty, setPendingFaculty] =
    useState<PendingFacultyItem[]>(INITIAL_PENDING_FACULTY);
  const [problems, setProblems] = useState<DsaProblem[]>(DSA_PROBLEMS);
  const [contests, setContests] = useState<CodingContest[]>(INITIAL_CONTESTS);
  const [corrections, setCorrections] = useState<AttendanceCorrectionRequest[]>(
    INITIAL_CORRECTION_REQUESTS
  );
  const [departments, setDepartments] = useState<DepartmentRecord[]>(INITIAL_DEPARTMENTS);
  const [accounts, setAccounts] = useState<DirectoryAccount[]>(INITIAL_DIRECTORY_ACCOUNTS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [drives, setDrives] = useState<CompanyDrive[]>(INITIAL_COMPANY_DRIVES);

  const [selectedCourseId, setSelectedCourseId] = useState<string>(INITIAL_COURSES[0].id);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(INITIAL_LESSONS[0].id);

  // Cmd+K / Ctrl+K shortcut for Command Search
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentCgpa = useMemo(() => calculateCgpa(PRIOR_SEMESTERS, gpaCourses), [gpaCourses]);
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );
  const pendingFacultyCount = useMemo(
    () => pendingFaculty.filter((f) => f.status === 'Pending').length,
    [pendingFaculty]
  );

  function appendAudit(actor: string, action: string, scope: string) {
    setAuditLogs((prev) => [
      { id: `aud-${Date.now()}`, timestamp: 'Just now', actor, action, scope },
      ...prev,
    ]);
  }

  function handleChangeRole(nextRole: UserRole) {
    setRole(nextRole);
    if (!ALLOWED_BY_ROLE[nextRole].includes(activeSection)) {
      setActiveSection('dashboard');
    }
  }

  function handleNavigate(section: NavSection, contextId?: string) {
    if (ALLOWED_BY_ROLE[role].includes(section)) {
      setActiveSection(section);
    } else {
      setActiveSection('dashboard');
    }
    if (contextId) {
      if (section === 'courses' || section === 'ai-studio' || section === 'ai-notes') {
        setSelectedCourseId(contextId);
      } else if (section === 'classroom' || section === 'ai-agent') {
        setSelectedLessonId(contextId);
      }
    }
  }

  function handleToggleBookmark(materialId: string) {
    setMaterials((prev) =>
      prev.map((m) => (m.id === materialId ? { ...m, bookmarked: !m.bookmarked } : m))
    );
  }

  function handleAddMaterial(mat: Omit<CourseMaterial, 'id' | 'uploadedAt' | 'bookmarked'>) {
    const newId = `mat-${Date.now()}`;
    setMaterials((prev) => [
      { ...mat, id: newId, uploadedAt: 'Just now', bookmarked: false },
      ...prev,
    ]);
    setChunks((prev) => [
      {
        id: `chk-${Date.now()}`,
        courseId: mat.courseId,
        source: `${mat.title.replace(/\s+/g, '_')}.${mat.type.toLowerCase()}`,
        page: 1,
        topic: mat.title,
        content: mat.summary,
      },
      ...prev,
    ]);
    appendAudit('Faculty', `Uploaded & RAG-indexed material "${mat.title}"`, 'Course Materials');
  }

  function handleDeleteMaterial(materialId: string) {
    setMaterials((prev) => prev.filter((m) => m.id !== materialId));
  }

  function handleAddCourse(course: Omit<CourseItem, 'id'>) {
    const id = `crs-${Date.now()}`;
    setCourses((prev) => [...prev, { ...course, id }]);
    setSelectedCourseId(id);
    appendAudit('Faculty / Admin', `Created course ${course.code} (${course.title})`, 'Courses');
  }

  function handleAddAnnouncement(ann: Omit<CourseAnnouncement, 'id' | 'postedAt'>) {
    setAnnouncements((prev) => [
      { ...ann, id: `ann-${Date.now()}`, postedAt: 'Just now' },
      ...prev,
    ]);
  }

  function handleScheduleClass(lesson: Omit<LessonSession, 'id'>) {
    const id = `les-${Date.now()}`;
    setLessons((prev) => [{ ...lesson, id }, ...prev]);
    setSelectedLessonId(id);
    appendAudit('Faculty', `Scheduled online class "${lesson.title}" (${lesson.courseCode})`, 'Classroom');
  }

  function handleAssignAiAgent(
    lessonId: string,
    plan: {
      objectives: string[];
      segments: LessonSession['segments'];
    }
  ) {
    setLessons((prev) =>
      prev.map((l) =>
        l.id === lessonId
          ? {
              ...l,
              status: 'AI Agent Assigned',
              aiAgentApproved: true,
              objectives: plan.objectives,
              segments: plan.segments,
            }
          : l
      )
    );
    appendAudit('Faculty', `Approved & assigned AI Faculty Agent for session ${lessonId}`, 'AI Governance');
  }

  function handleUpdateWorkItem(id: string, patch: Partial<AcademicWorkItem>) {
    setWorkItems((prev) => prev.map((w) => (w.id === id ? { ...w, ...patch } : w)));
  }

  function handleAddWorkItem(item: Omit<AcademicWorkItem, 'id'>) {
    setWorkItems((prev) => [{ ...item, id: `wrk-${Date.now()}` }, ...prev]);
    appendAudit('Faculty', `Published ${item.kind} "${item.title}" (${item.courseCode})`, 'Assessments');
  }

  function handleMarkAttendance(courseId: string, present: boolean) {
    setCourses((prev) =>
      prev.map((c) =>
        c.id === courseId
          ? {
              ...c,
              attendanceAttended: c.attendanceAttended + (present ? 1 : 0),
              attendanceTotal: c.attendanceTotal + 1,
            }
          : c
      )
    );
    appendAudit('Attendance Engine', `Recorded ${present ? 'Present' : 'Absent'} for course ${courseId}`, 'Attendance');
  }

  function handleSubmitCorrection(req: Omit<AttendanceCorrectionRequest, 'id' | 'status'>) {
    setCorrections((prev) => [{ ...req, id: `cr-${Date.now()}`, status: 'Pending' }, ...prev]);
  }

  function handleResolveCorrection(id: string, approve: boolean) {
    setCorrections((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: approve ? 'Approved' : 'Rejected' } : r))
    );
    appendAudit('Faculty / Admin', `${approve ? 'Approved' : 'Rejected'} attendance correction ${id}`, 'Attendance');
  }

  function handleToggleEventRegistration(eventId: string) {
    setEvents((prev) =>
      prev.map((evt) => {
        if (evt.id !== eventId) return evt;
        const nextReg = !evt.registered;
        return {
          ...evt,
          registered: nextReg,
          seatsLeft: nextReg ? Math.max(0, evt.seatsLeft - 1) : evt.seatsLeft + 1,
        };
      })
    );
  }

  function handleAddEvent(evt: Omit<CampusEvent, 'id' | 'registered'>) {
    setEvents((prev) => [{ ...evt, id: `evt-${Date.now()}`, registered: false }, ...prev]);
  }

  function handleApproveFaculty(id: string, approve: boolean) {
    setPendingFaculty((prev) =>
      prev.map((f) => (f.id === id ? { ...f, status: approve ? 'Approved' : 'Rejected' } : f))
    );
    appendAudit('Dean Marcus Vance', `${approve ? 'Approved' : 'Rejected'} faculty registration ${id}`, 'RBAC Governance');
  }

  function handleAddFacultyRegistration(
    item: Omit<PendingFacultyItem, 'id' | 'submittedAt' | 'status'>
  ) {
    setPendingFaculty((prev) => [
      { ...item, id: `pf-${Date.now()}`, submittedAt: 'Just now', status: 'Pending' },
      ...prev,
    ]);
  }

  function handleMarkAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  function handleSelectNotification(item: NotificationItem) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
    );
    handleNavigate(item.target);
  }

  function handleToggleContestRegister(id: string) {
    setContests((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              registered: !c.registered,
              participants: c.registered ? c.participants - 1 : c.participants + 1,
            }
          : c
      )
    );
  }

  function handleAddProblem(prob: DsaProblem) {
    setProblems((prev) => [prob, ...prev]);
  }

  function handleToggleDriveApply(id: string) {
    setDrives((prev) => prev.map((d) => (d.id === id ? { ...d, applied: !d.applied } : d)));
  }

  function handleAddDepartment(dept: Omit<DepartmentRecord, 'id'>) {
    setDepartments((prev) => [...prev, { ...dept, id: `dep-${Date.now()}` }]);
    appendAudit('Dean Marcus Vance', `Created department ${dept.code} (${dept.name})`, 'Departments');
  }

  function handleToggleAccountActive(id: string) {
    setAccounts((prev) => prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a)));
    appendAudit('Dean Marcus Vance', `Toggled account active state for ${id}`, 'User Directory');
  }

  function handleAddAccount(acc: Omit<DirectoryAccount, 'id' | 'active'>) {
    setAccounts((prev) => [{ ...acc, id: `acc-${Date.now()}`, active: true }, ...prev]);
    appendAudit('Dean Marcus Vance', `Provisioned ${acc.role} account for ${acc.email}`, 'User Directory');
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen flex bg-[#EEF3FA] text-[#0B192C]">
        <AmbientGlassBackground />
        <Sidebar
          activeSection={activeSection}
          onSelectSection={(sec) => handleNavigate(sec)}
          role={role}
          unreadNotifications={unreadNotifications}
          pendingFacultyCount={pendingFacultyCount}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          desktopOpen={desktopSidebarOpen}
          onCloseDesktop={() => setDesktopSidebarOpen(false)}
        />

        <div className="relative z-10 flex-1 flex flex-col min-w-0">
          <TopHeader
            role={role}
            onChangeRole={handleChangeRole}
            onOpenSearch={() => setSearchOpen(true)}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            desktopSidebarOpen={desktopSidebarOpen}
            onToggleDesktopSidebar={() => setDesktopSidebarOpen((prev) => !prev)}
            notifications={notifications}
            onMarkAllRead={handleMarkAllRead}
            onSelectNotification={handleSelectNotification}
            onNavigate={(sec) => handleNavigate(sec)}
            activeSection={activeSection}
          />

          <main className="flex-1 px-4 sm:px-7 py-6 max-w-[1440px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeSection}-${role}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeSection === 'dashboard' && (
                  <OverviewView
                    role={role}
                    courses={courses}
                    lessons={lessons}
                    workItems={workItems}
                    pendingFaculty={pendingFaculty}
                    currentCgpa={currentCgpa}
                    onNavigate={handleNavigate}
                    onApproveFaculty={handleApproveFaculty}
                  />
                )}

                {activeSection === 'admin-governance' && (
                  <AdminGovernanceView
                    pendingFaculty={pendingFaculty}
                    departments={departments}
                    accounts={accounts}
                    auditLogs={auditLogs}
                    onApproveFaculty={handleApproveFaculty}
                    onAddDepartment={handleAddDepartment}
                    onToggleAccountActive={handleToggleAccountActive}
                    onAddAccount={handleAddAccount}
                  />
                )}

                {activeSection === 'courses' && (
                  <CoursesView
                    role={role}
                    courses={courses}
                    materials={materials}
                    announcements={announcements}
                    selectedCourseId={selectedCourseId}
                    onSelectCourse={setSelectedCourseId}
                    onToggleBookmark={handleToggleBookmark}
                    onAddMaterial={handleAddMaterial}
                    onDeleteMaterial={handleDeleteMaterial}
                    onAddCourse={handleAddCourse}
                    onAddAnnouncement={handleAddAnnouncement}
                    onNavigate={handleNavigate}
                  />
                )}

                {activeSection === 'ai-studio' && (
                  <AiStudyStudioView
                    courses={courses}
                    chunks={chunks}
                    selectedCourseId={selectedCourseId}
                    onSelectCourse={setSelectedCourseId}
                  />
                )}

                {activeSection === 'ai-notes' && (
                  <AiNotesVisualsView
                    courses={courses}
                    materials={materials}
                    selectedCourseId={selectedCourseId}
                    onSelectCourse={setSelectedCourseId}
                  />
                )}

                {activeSection === 'classroom' && (
                  <OnlineClassroomView
                    role={role}
                    courses={courses}
                    lessons={lessons}
                    selectedLessonId={selectedLessonId}
                    onSelectLesson={setSelectedLessonId}
                    onScheduleClass={handleScheduleClass}
                    onOpenAiAgentPage={(id) => {
                      setSelectedLessonId(id);
                      setActiveSection('ai-agent');
                    }}
                  />
                )}

                {activeSection === 'ai-agent' && (
                  <ClassroomAgentView
                    role={role}
                    lessons={lessons}
                    courses={courses}
                    materials={materials}
                    selectedLessonId={selectedLessonId}
                    onSelectLesson={setSelectedLessonId}
                    onAssignAiAgent={handleAssignAiAgent}
                  />
                )}

                {activeSection === 'exams' && (
                  <AcademicOpsView
                    mode="exams"
                    role={role}
                    courses={courses}
                    workItems={workItems}
                    onUpdateWorkItem={handleUpdateWorkItem}
                    onAddWorkItem={handleAddWorkItem}
                  />
                )}

                {activeSection === 'assignments' && (
                  <AcademicOpsView
                    mode="assignments"
                    role={role}
                    courses={courses}
                    workItems={workItems}
                    onUpdateWorkItem={handleUpdateWorkItem}
                    onAddWorkItem={handleAddWorkItem}
                  />
                )}

                {activeSection === 'attendance' && (
                  <AttendanceView
                    role={role}
                    courses={courses}
                    corrections={corrections}
                    onMarkAttendance={handleMarkAttendance}
                    onSubmitCorrection={handleSubmitCorrection}
                    onResolveCorrection={handleResolveCorrection}
                  />
                )}

                {activeSection === 'analytics' && (
                  <GpaAnalyticsView
                    gpaCourses={gpaCourses}
                    onChangeGpaCourses={setGpaCourses}
                  />
                )}

                {activeSection === 'coding' && (
                  <CodingContestsView
                    role={role}
                    problems={problems}
                    contests={contests}
                    onToggleContestRegister={handleToggleContestRegister}
                    onAddProblem={handleAddProblem}
                  />
                )}

                {activeSection === 'placement' && (
                  <PlacementHubView
                    currentCgpa={currentCgpa}
                    drives={drives}
                    onToggleDriveApply={handleToggleDriveApply}
                  />
                )}

                {activeSection === 'events' && (
                  <EventsAdmitCardsView
                    role={role}
                    events={events}
                    onToggleEventRegistration={handleToggleEventRegistration}
                    onAddEvent={handleAddEvent}
                  />
                )}

                {activeSection === 'leaderboard' && <LeaderboardProgressView courses={courses} />}

                {activeSection === 'notifications' && (
                  <NotificationsCenterView
                    notifications={notifications}
                    onMarkAllRead={handleMarkAllRead}
                    onSelectNotification={handleSelectNotification}
                  />
                )}

                {activeSection === 'profile' && (
                  <ProfileAuthView
                    role={role}
                    onChangeRole={handleChangeRole}
                    onSubmitFacultyRegistration={handleAddFacultyRegistration}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <CommandSearchDialog
          open={searchOpen}
          onOpenChange={setSearchOpen}
          courses={courses}
          materials={materials}
          workItems={workItems}
          problems={problems}
          onNavigate={handleNavigate}
        />
      </div>
    </MotionConfig>
  );
}
