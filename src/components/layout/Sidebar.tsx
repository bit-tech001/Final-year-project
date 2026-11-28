import React from 'react';
import {
  LayoutGrid,
  BookOpen,
  Sparkles,
  FileSpreadsheet,
  Video,
  Bot,
  FileCheck2,
  ClipboardList,
  CalendarCheck,
  TrendingUp,
  Code2,
  Briefcase,
  Ticket,
  Trophy,
  Bell,
  ShieldCheck,
  UserCog,
  PanelLeftClose,
  X,
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { NavSection, UserRole } from '@/src/data/seedData';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  role: UserRole;
  unreadNotifications: number;
  pendingFacultyCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  desktopOpen: boolean;
  onCloseDesktop: () => void;
}

interface NavGroup {
  heading: string;
  items: Array<{
    id: NavSection;
    label: string;
    roles: UserRole[];
    icon: React.ComponentType<{ className?: string }>;
    badge?: (ctx: { unread: number; pendingFaculty: number; role: UserRole }) => number | undefined;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', roles: ['student', 'faculty', 'admin'], icon: LayoutGrid },
      {
        id: 'admin-governance',
        label: 'Admin Governance',
        roles: ['admin'],
        icon: ShieldCheck,
        badge: ({ pendingFaculty }) => (pendingFaculty > 0 ? pendingFaculty : undefined),
      },
      { id: 'courses', label: 'Courses & Materials', roles: ['student', 'faculty', 'admin'], icon: BookOpen },
    ],
  },
  {
    heading: 'AI Learning & Teaching',
    items: [
      { id: 'ai-studio', label: 'AI Study Assistant', roles: ['student', 'faculty'], icon: Sparkles },
      { id: 'ai-notes', label: 'AI Notes & Visuals', roles: ['student', 'faculty'], icon: FileSpreadsheet },
      { id: 'classroom', label: 'Online Classroom', roles: ['student', 'faculty', 'admin'], icon: Video },
      { id: 'ai-agent', label: 'AI Faculty Agent', roles: ['student', 'faculty', 'admin'], icon: Bot },
    ],
  },
  {
    heading: 'Academic Operations',
    items: [
      { id: 'exams', label: 'Examinations', roles: ['student', 'faculty', 'admin'], icon: FileCheck2 },
      { id: 'assignments', label: 'Assignments', roles: ['student', 'faculty'], icon: ClipboardList },
      { id: 'attendance', label: 'Attendance', roles: ['student', 'faculty', 'admin'], icon: CalendarCheck },
      { id: 'analytics', label: 'GPA & Predictor', roles: ['student', 'faculty'], icon: TrendingUp },
      { id: 'events', label: 'Events & Admit Cards', roles: ['student', 'faculty', 'admin'], icon: Ticket },
    ],
  },
  {
    heading: 'Career & Account',
    items: [
      { id: 'coding', label: 'Coding & Contests', roles: ['student', 'faculty'], icon: Code2 },
      { id: 'placement', label: 'Placement Hub', roles: ['student'], icon: Briefcase },
      { id: 'leaderboard', label: 'Leaderboard', roles: ['student', 'faculty'], icon: Trophy },
      {
        id: 'notifications',
        label: 'Notifications',
        roles: ['student', 'faculty', 'admin'],
        icon: Bell,
        badge: ({ unread }) => (unread > 0 ? unread : undefined),
      },
      { id: 'profile', label: 'Profile & Security', roles: ['student', 'faculty', 'admin'], icon: UserCog },
    ],
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  role,
  unreadNotifications,
  pendingFacultyCount,
  mobileOpen,
  onCloseMobile,
  desktopOpen,
  onCloseDesktop,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full w-full lg:w-[252px] flex-col justify-between bg-[#0B192C]/95 backdrop-blur-md text-white px-3.5 py-5 border-r border-white/10">
      <div className="flex flex-col min-h-0 flex-1">
        <div className="flex items-center justify-between px-2.5 pb-5 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1D4ED8] text-white shadow-xs">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z" />
              </svg>
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
              EduNexus
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseDesktop}
            aria-label="Close sidebar"
            title="Close sidebar"
            className="hidden lg:inline-flex rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#162C4A] hover:text-white transition-colors cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-1.5 text-[#94A3B8] hover:bg-[#162C4A] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto space-y-5 pr-1">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => item.roles.includes(role));
            if (visibleItems.length === 0) return null;
            return (
              <div key={group.heading} className="space-y-1">
                <p className="px-3 pb-1 text-[11px] font-medium text-[#64748B] tracking-wide">
                  {group.heading}
                </p>
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  const count = item.badge?.({
                    unread: unreadNotifications,
                    pendingFaculty: pendingFacultyCount,
                    role,
                  });
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectSection(item.id);
                        onCloseMobile();
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'group flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer text-left',
                        isActive
                          ? 'bg-[#1D4ED8] text-white font-semibold shadow-xs'
                          : 'text-[#CBD5E1] hover:bg-[#132948] hover:text-white'
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0 transition-colors',
                            isActive ? 'text-white' : 'text-[#94A3B8] group-hover:text-white'
                          )}
                        />
                        <span className="truncate whitespace-nowrap">{item.label}</span>
                      </span>
                      {count !== undefined && (
                        <span
                          className={cn(
                            'ml-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums',
                            isActive
                              ? 'bg-white text-[#0F2544]'
                              : 'bg-[#1E3A63] text-[#DBEAFE]'
                          )}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="px-2.5 pt-4 mt-3 border-t border-[#162C4A] shrink-0">
        <p className="text-xs font-medium text-[#CBD5E1]">
          {role === 'student'
            ? 'Student Portal · Sem 6'
            : role === 'faculty'
            ? 'Faculty Console · Verified'
            : 'Super Admin · Governance'}
        </p>
        <p className="mt-1 text-[11px] text-[#64748B]">© 2026 EduNexus AI</p>
      </div>
    </div>
  );

  return (
    <>
      <aside
        aria-hidden={!desktopOpen}
        className={cn(
          'hidden lg:block shrink-0 h-screen sticky top-0 z-20 overflow-hidden transition-[width,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
          desktopOpen ? 'w-[252px] opacity-100' : 'w-0 opacity-0 pointer-events-none'
        )}
      >
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0B192C]/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[268px] max-w-[82vw] h-full shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
