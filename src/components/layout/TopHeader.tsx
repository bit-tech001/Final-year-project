import React from 'react';
import { Bell, ChevronDown, Menu, PanelLeftOpen, Search, Check } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/src/components/ui/popover';
import { PERSONAS, type NavSection, type NotificationItem, type UserRole } from '@/src/data/seedData';
import { cn } from '@/src/lib/utils';

interface TopHeaderProps {
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  onOpenSearch: () => void;
  onOpenMobileMenu: () => void;
  desktopSidebarOpen: boolean;
  onToggleDesktopSidebar: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onSelectNotification: (item: NotificationItem) => void;
  onNavigate: (section: NavSection) => void;
  activeSection: NavSection;
}

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  courses: 'Courses & Study Materials',
  'ai-studio': 'AI Study Assistant (RAG)',
  'ai-notes': 'AI Notes & Visual Generator',
  classroom: 'Online Classroom',
  'ai-agent': 'AI Faculty Agent',
  exams: 'Online Examinations',
  assignments: 'Assignment Management',
  attendance: 'Attendance Management',
  analytics: 'GPA Analytics & Predictor',
  coding: 'Coding Contests & DSA',
  placement: 'Placement & Career Hub',
  events: 'Events & Admit Cards',
  leaderboard: 'Leaderboard & Progress',
  notifications: 'Notification Center',
  'admin-governance': 'Institutional Governance',
  profile: 'Profile & Authentication',
};

export function TopHeader({
  role,
  onChangeRole,
  onOpenSearch,
  onOpenMobileMenu,
  desktopSidebarOpen,
  onToggleDesktopSidebar,
  notifications,
  onMarkAllRead,
  onSelectNotification,
  onNavigate,
  activeSection,
}: TopHeaderProps) {
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [roleOpen, setRoleOpen] = React.useState(false);
  const persona = PERSONAS[role];
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/70 bg-white/72 backdrop-blur-lg shadow-[0_1px_16px_rgba(15,37,68,0.04)] px-4 sm:px-7 py-3.5">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl border border-white/80 bg-white/80 backdrop-blur-sm text-[#0B192C] hover:bg-white cursor-pointer shrink-0"
        >
          <Menu className="h-5 w-5" />
        </button>

        {!desktopSidebarOpen && (
          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            aria-label="Open sidebar"
            title="Open sidebar"
            className="hidden lg:flex h-10 w-10 items-center justify-center rounded-xl border border-white/80 bg-white/80 backdrop-blur-sm text-[#0B192C] hover:bg-white transition-colors cursor-pointer shrink-0"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search courses, materials, and exams"
          className="flex h-10 w-44 sm:w-80 items-center justify-between rounded-xl border border-[#DCE5F2] bg-white/75 backdrop-blur-sm px-3.5 text-sm text-[#64748B] hover:border-[#94A3B8] hover:bg-white/90 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 truncate">
            <Search className="h-4 w-4 shrink-0 text-[#475569]" />
            <span className="truncate text-xs sm:text-sm">
              Search courses, notes, exams...
            </span>
          </span>
          <kbd className="hidden sm:inline-flex items-center rounded-md border border-[#E2E8F0] bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#475569]">
            ⌘K
          </kbd>
        </button>
      </div>

      <div className="hidden xl:block text-xs font-medium text-[#5B6B82] whitespace-nowrap">
        {SECTION_TITLES[activeSection]} · Fall Semester 2026
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {/* Notifications Popover */}
        <Popover open={notifOpen} onOpenChange={setNotifOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label={`Notifications (${unreadCount} unread)`}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0B192C] hover:bg-[#F4F7FB] transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1D4ED8] px-1 text-[10px] font-semibold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-80 sm:w-96 p-0" align="end">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
              <div>
                <p className="font-display text-sm font-semibold text-[#0B192C]">Notifications</p>
                <p className="text-xs text-[#5B6B82]">{unreadCount} unread updates</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onNavigate('notifications');
                  }}
                  className="text-xs font-semibold text-[#0F2544] hover:underline cursor-pointer"
                >
                  View all
                </button>
              </div>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF2F7]">
              {notifications.slice(0, 5).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setNotifOpen(false);
                    onSelectNotification(item);
                  }}
                  className={cn(
                    'flex w-full flex-col gap-0.5 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC] cursor-pointer',
                    !item.read && 'bg-[#EFF6FF]/60'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0B192C] truncate">
                      {item.title}
                    </span>
                    <span className="text-[11px] text-[#64748B] shrink-0">{item.time}</span>
                  </div>
                  <p className="text-xs text-[#475569] line-clamp-2">{item.detail}</p>
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* User Profile & Role Switcher */}
        <Popover open={roleOpen} onOpenChange={setRoleOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Switch user role or view profile"
              className="flex h-10 items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white pl-1.5 pr-3 hover:bg-[#F4F7FB] transition-colors cursor-pointer"
            >
              <span
                className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold text-white shrink-0"
                style={{ backgroundColor: persona.avatarBg }}
              >
                {persona.initials}
              </span>
              <span className="hidden sm:flex flex-col items-start leading-tight text-left">
                <span className="text-xs font-semibold text-[#0B192C] whitespace-nowrap">
                  {persona.name}
                </span>
                <span className="text-[11px] text-[#5B6B82] whitespace-nowrap capitalize">
                  {role === 'admin' ? 'Super Admin' : `${role} View`}
                </span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#5B6B82] shrink-0" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-76 p-2" align="end">
            <div className="px-2.5 py-2 border-b border-[#E2E8F0] mb-1.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0B192C] truncate">{persona.name}</p>
                <p className="text-[11px] text-[#5B6B82] truncate">
                  {persona.idCode} · {persona.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRoleOpen(false);
                  onNavigate('profile');
                }}
                className="text-[11px] font-semibold text-[#1D4ED8] hover:underline shrink-0 cursor-pointer"
              >
                Profile
              </button>
            </div>
            <p className="px-2.5 py-1 text-[11px] font-medium text-[#5B6B82]">
              Switch Role-Based Workspace
            </p>
            <div className="space-y-1">
              {(['student', 'faculty', 'admin'] as UserRole[]).map((r) => {
                const p = PERSONAS[r];
                const selected = role === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRoleOpen(false);
                      onChangeRole(r);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer',
                      selected ? 'bg-[#DBEAFE] text-[#0F2544]' : 'hover:bg-[#F4F7FB]'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-semibold text-white shrink-0"
                        style={{ backgroundColor: p.avatarBg }}
                      >
                        {p.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#0B192C] truncate">{p.name}</p>
                        <p className="text-[11px] text-[#5B6B82] truncate">{p.subtitle}</p>
                      </div>
                    </div>
                    {selected && <Check className="h-4 w-4 text-[#1D4ED8] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}
