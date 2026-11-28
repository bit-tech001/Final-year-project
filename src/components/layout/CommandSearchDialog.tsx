import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Code2,
  Sparkles,
  FileSpreadsheet,
  Briefcase,
  CalendarCheck,
  Ticket,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import type {
  AcademicWorkItem,
  CourseItem,
  CourseMaterial,
  DsaProblem,
  NavSection,
} from '@/src/data/seedData';

interface CommandSearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courses: CourseItem[];
  materials: CourseMaterial[];
  workItems: AcademicWorkItem[];
  problems: DsaProblem[];
  onNavigate: (section: NavSection, contextId?: string) => void;
}

export function CommandSearchDialog({
  open,
  onOpenChange,
  courses,
  materials,
  workItems,
  problems,
  onNavigate,
}: CommandSearchDialogProps) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: Array<{
      id: string;
      title: string;
      meta: string;
      section: NavSection;
      contextId?: string;
      icon: React.ComponentType<{ className?: string }>;
    }> = [];

    for (const c of courses) {
      if (!q || `${c.code} ${c.title} ${c.instructor}`.toLowerCase().includes(q)) {
        list.push({
          id: `c-${c.id}`,
          title: `${c.code} · ${c.title}`,
          meta: `Course · ${c.instructor}`,
          section: 'courses',
          contextId: c.id,
          icon: BookOpen,
        });
      }
    }

    for (const m of materials) {
      if (!q || `${m.title} ${m.unit} ${m.type}`.toLowerCase().includes(q)) {
        list.push({
          id: `m-${m.id}`,
          title: m.title,
          meta: `Material · ${m.type} · ${m.unit}`,
          section: 'ai-studio',
          contextId: m.courseId,
          icon: Sparkles,
        });
      }
    }

    for (const w of workItems) {
      if (!q || `${w.code} ${w.title} ${w.courseCode}`.toLowerCase().includes(q)) {
        list.push({
          id: `w-${w.id}`,
          title: `${w.code} · ${w.title}`,
          meta: `${w.kind} · ${w.status} · Due ${w.dueDate}`,
          section: w.kind === 'Exam' ? 'exams' : 'assignments',
          icon: ClipboardCheck,
        });
      }
    }

    for (const p of problems) {
      if (!q || `${p.title} ${p.topic} ${p.difficulty}`.toLowerCase().includes(q)) {
        list.push({
          id: `p-${p.id}`,
          title: p.title,
          meta: `DSA Problem · ${p.difficulty} · ${p.topic}`,
          section: 'coding',
          contextId: p.id,
          icon: Code2,
        });
      }
    }

    const shortcuts: Array<{
      id: string;
      title: string;
      meta: string;
      section: NavSection;
      icon: React.ComponentType<{ className?: string }>;
    }> = [
      { id: 's-notes', title: 'AI Notes & Visual Diagrams', meta: 'Mind maps, flowcharts, handwritten notes', section: 'ai-notes', icon: FileSpreadsheet },
      { id: 's-att', title: 'Attendance Tracker & QR Check-in', meta: 'Subject attendance & correction queue', section: 'attendance', icon: CalendarCheck },
      { id: 's-place', title: 'Placement Hub & Mock Interviews', meta: 'Resume builder, ATS analyzer & drives', section: 'placement', icon: Briefcase },
      { id: 's-evt', title: 'Events & Examination Admit Cards', meta: 'Hall tickets & campus registrations', section: 'events', icon: Ticket },
    ];

    for (const s of shortcuts) {
      if (!q || `${s.title} ${s.meta}`.toLowerCase().includes(q)) {
        list.push(s);
      }
    }

    return list.slice(0, 9);
  }, [query, courses, materials, workItems, problems]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Search EduNexus AI</DialogTitle>
        </DialogHeader>
        <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] px-4 py-3 pr-11">
          <Search className="h-4 w-4 text-[#5B6B82] shrink-0" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to a course, PDF note, exam, attendance, or DSA problem..."
            className="border-0 shadow-none focus-visible:ring-0 px-0 h-8 text-sm"
            autoFocus
          />
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#5B6B82]">
              No matching academic items found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.section, item.contextId);
                    onOpenChange(false);
                    setQuery('');
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[#EFF6FF] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8EEF7] text-[#0F2544] shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0B192C] truncate">{item.title}</p>
                      <p className="text-xs text-[#5B6B82] truncate">{item.meta}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#94A3B8] shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
