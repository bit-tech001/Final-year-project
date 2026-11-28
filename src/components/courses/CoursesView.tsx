import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  FileText,
  Film,
  Plus,
  Search,
  Sparkles,
  Presentation,
  BookOpen,
  Image as ImageIcon,
  Megaphone,
  Trash2,
  Download,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { cn } from '@/src/lib/utils';
import type {
  CourseAnnouncement,
  CourseItem,
  CourseMaterial,
  NavSection,
  UserRole,
} from '@/src/data/seedData';

interface CoursesViewProps {
  role: UserRole;
  courses: CourseItem[];
  materials: CourseMaterial[];
  announcements: CourseAnnouncement[];
  selectedCourseId: string;
  onSelectCourse: (id: string) => void;
  onToggleBookmark: (materialId: string) => void;
  onAddMaterial: (mat: Omit<CourseMaterial, 'id' | 'uploadedAt' | 'bookmarked'>) => void;
  onDeleteMaterial: (materialId: string) => void;
  onAddCourse: (course: Omit<CourseItem, 'id'>) => void;
  onAddAnnouncement: (ann: Omit<CourseAnnouncement, 'id' | 'postedAt'>) => void;
  onNavigate: (section: NavSection, contextId?: string) => void;
}

export function CoursesView({
  role,
  courses,
  materials,
  announcements,
  selectedCourseId,
  onSelectCourse,
  onToggleBookmark,
  onAddMaterial,
  onDeleteMaterial,
  onAddCourse,
  onAddAnnouncement,
  onNavigate,
}: CoursesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [createCourseOpen, setCreateCourseOpen] = useState(false);

  // Upload form state (FR-04: PDF, PPTX, DOCX, Image, Video, Notes + schedule availability)
  const [newTitle, setNewTitle] = useState('');
  const [newUnit, setNewUnit] = useState('Unit 4 · Advanced Topics');
  const [newType, setNewType] = useState<CourseMaterial['type']>('PDF');
  const [availableFrom, setAvailableFrom] = useState('Immediate');
  const [newSummary, setNewSummary] = useState('');
  const [formError, setFormError] = useState('');

  // Create Course state
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [courseDesc, setCourseDesc] = useState('');
  const [courseCredits, setCourseCredits] = useState(3);

  // Announcement state
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const activeCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || courses[0],
    [courses, selectedCourseId]
  );

  const courseMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return materials.filter((m) => {
      if (m.courseId !== activeCourse?.id) return false;
      if (onlyBookmarked && !m.bookmarked) return false;
      if (!q) return true;
      return `${m.title} ${m.unit} ${m.summary} ${m.type}`.toLowerCase().includes(q);
    });
  }, [materials, activeCourse, searchQuery, onlyBookmarked]);

  const courseAnnouncements = useMemo(
    () => announcements.filter((a) => a.courseId === activeCourse?.id),
    [announcements, activeCourse]
  );

  function handleUploadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newSummary.trim()) {
      setFormError('Please enter both a material title and summary for RAG indexing.');
      return;
    }
    onAddMaterial({
      courseId: activeCourse.id,
      unit: newUnit.trim() || 'Unit 1',
      title: newTitle.trim(),
      type: newType,
      pagesOrDuration:
        newType === 'Video' ? '25 min' : newType === 'Image' ? 'Diagram PNG' : '16 pages',
      availableFrom,
      summary: newSummary.trim(),
    });
    setNewTitle('');
    setNewSummary('');
    setFormError('');
    setUploadOpen(false);
  }

  function handleCreateCourseSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!courseCode.trim() || !courseTitle.trim()) return;
    onAddCourse({
      code: courseCode.trim().toUpperCase(),
      title: courseTitle.trim(),
      description: courseDesc.trim() || 'Core university curriculum module.',
      instructor: 'Dr. Elena Rostova',
      instructorInitials: 'ER',
      credits: courseCredits,
      progress: 0,
      dueLabel: 'Spring 2027',
      category: 'Mandatory',
      cardTint: '#DCEEFF',
      accentBar: '#1D4ED8',
      enrolledCount: 45,
      attendanceAttended: 0,
      attendanceTotal: 0,
    });
    setCourseCode('');
    setCourseTitle('');
    setCourseDesc('');
    setCreateCourseOpen(false);
  }

  function handlePostAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    if (!annTitle.trim() || !annBody.trim()) return;
    onAddAnnouncement({
      courseId: activeCourse.id,
      title: annTitle.trim(),
      body: annBody.trim(),
      postedBy: role === 'admin' ? 'Dean Marcus Vance' : 'Dr. Elena Rostova',
    });
    setAnnTitle('');
    setAnnBody('');
  }

  function handleDownloadMaterial(mat: CourseMaterial) {
    const content = `${activeCourse.code} · ${mat.title}\nUnit: ${mat.unit}\nFormat: ${mat.type}\n\nSummary:\n${mat.summary}\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${mat.title.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const TypeIcon = (t: CourseMaterial['type']) => {
    if (t === 'Video') return Film;
    if (t === 'PPTX') return Presentation;
    if (t === 'Image') return ImageIcon;
    if (t === 'Notes') return BookOpen;
    return FileText;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            Courses &amp; Study Materials
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Browse enrolled subjects, lecture resources (PDF, PPTX, DOCX, Images, Videos), announcements, and AI RAG indexing
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {role !== 'student' && (
            <>
              <Button variant="outline" onClick={() => setCreateCourseOpen(true)}>
                <Plus className="h-4 w-4" />
                Create Course
              </Button>
              <Button variant="outline" onClick={() => setUploadOpen(true)}>
                <Plus className="h-4 w-4" />
                Upload Material
              </Button>
            </>
          )}
          <Button onClick={() => onNavigate('ai-studio', activeCourse.id)}>
            <Sparkles className="h-4 w-4 text-[#93C5FD]" />
            Ask AI on {activeCourse.code}
          </Button>
        </div>
      </div>

      {/* Horizontal Course Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {courses.map((course) => {
          const isSelected = course.id === activeCourse.id;
          return (
            <button
              key={course.id}
              type="button"
              onClick={() => onSelectCourse(course.id)}
              className={cn(
                'flex flex-col justify-between rounded-2xl p-4 text-left transition-all duration-150 cursor-pointer border-2',
                isSelected
                  ? 'border-[#0F2544] shadow-sm'
                  : 'border-transparent hover:border-[#94A3B8]'
              )}
              style={{ backgroundColor: course.cardTint }}
            >
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-[#0F2544]/80">
                  <span>{course.code}</span>
                  <span className="tabular-nums">{course.credits} Cr</span>
                </div>
                <p className="mt-2 font-display text-sm font-bold text-[#0B192C] leading-snug line-clamp-2">
                  {course.title}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Progress value={course.progress} className="h-1.5 bg-white/80" />
                <span className="text-[11px] font-semibold text-[#0B192C] tabular-nums">
                  {course.progress}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Active Course Materials Panel */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#EEF2F7] pb-4">
            <div>
              <CardTitle className="text-lg">
                {activeCourse.code} · {activeCourse.title}
              </CardTitle>
              <p className="mt-1 text-xs text-[#5B6B82]">
                Instructor: {activeCourse.instructor} · {activeCourse.enrolledCount} enrolled ·{' '}
                {activeCourse.dueLabel}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#94A3B8]" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter unit or topic..."
                  aria-label="Filter course materials"
                  className="pl-8 h-9 text-xs"
                />
              </div>
              <Button
                size="sm"
                variant={onlyBookmarked ? 'default' : 'outline'}
                onClick={() => setOnlyBookmarked((v) => !v)}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Bookmarked
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-0 divide-y divide-[#EEF2F7]">
            {courseMaterials.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <p className="text-sm font-semibold text-[#0B192C]">No materials match this filter</p>
                <p className="mt-1 text-xs text-[#5B6B82]">
                  Clear your search or bookmark filter, or upload a new resource.
                </p>
                <div className="mt-4 flex justify-center">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSearchQuery('');
                      setOnlyBookmarked(false);
                    }}
                  >
                    Reset filters
                  </Button>
                </div>
              </div>
            ) : (
              courseMaterials.map((mat) => {
                const Icon = TypeIcon(mat.type);
                return (
                  <div
                    key={mat.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-[#F8FAFC] transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8EEF7] text-[#0F2544] shrink-0">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5B6B82]">
                          <span className="font-medium text-[#0B192C]">{mat.unit}</span>
                          <span aria-hidden="true">·</span>
                          <span>{mat.type}</span>
                          <span aria-hidden="true">·</span>
                          <span>{mat.pagesOrDuration}</span>
                          <span aria-hidden="true">·</span>
                          <span>{mat.availableFrom ? `Release: ${mat.availableFrom}` : mat.uploadedAt}</span>
                        </div>
                        <h3 className="mt-1 text-sm font-semibold text-[#0B192C]">{mat.title}</h3>
                        <p className="mt-1 text-xs text-[#5B6B82] leading-relaxed max-w-2xl">
                          {mat.summary}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Download ${mat.title}`}
                        onClick={() => handleDownloadMaterial(mat)}
                      >
                        <Download className="h-4 w-4 text-[#475569]" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={mat.bookmarked ? `Remove bookmark for ${mat.title}` : `Bookmark ${mat.title}`}
                        onClick={() => onToggleBookmark(mat.id)}
                      >
                        <Bookmark
                          className={cn(
                            'h-4 w-4',
                            mat.bookmarked ? 'fill-[#1D4ED8] text-[#1D4ED8]' : 'text-[#64748B]'
                          )}
                        />
                      </Button>
                      {role !== 'student' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Delete ${mat.title}`}
                          onClick={() => onDeleteMaterial(mat.id)}
                        >
                          <Trash2 className="h-4 w-4 text-[#DC2626]" />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onNavigate('ai-studio', activeCourse.id)}
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8]" />
                        Study AI
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Course Announcements Rail */}
        <Card className="lg:col-span-4 p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Course Announcements
            </h2>
            <Megaphone className="h-4 w-4 text-[#1D4ED8]" />
          </div>

          <div className="space-y-3">
            {courseAnnouncements.length === 0 ? (
              <p className="text-xs text-[#5B6B82]">No recent announcements for {activeCourse.code}.</p>
            ) : (
              courseAnnouncements.map((ann) => (
                <div key={ann.id} className="rounded-xl bg-[#F4F7FB] p-3.5 space-y-1 text-xs">
                  <p className="font-semibold text-[#0B192C]">{ann.title}</p>
                  <p className="text-[#475569] leading-relaxed">{ann.body}</p>
                  <p className="text-[11px] text-[#5B6B82]">
                    {ann.postedBy} · {ann.postedAt}
                  </p>
                </div>
              ))
            )}
          </div>

          {role !== 'student' && (
            <form onSubmit={handlePostAnnouncement} className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
              <p className="text-xs font-semibold text-[#0B192C]">Post Course Announcement</p>
              <Input
                placeholder="Announcement headline"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
              />
              <textarea
                rows={2}
                placeholder="Message to enrolled students..."
                value={annBody}
                onChange={(e) => setAnnBody(e.target.value)}
                className="w-full rounded-xl border border-[#CBD5E1] p-2.5 text-xs"
              />
              <Button type="submit" size="sm" className="w-full">
                Publish Announcement
              </Button>
            </form>
          )}
        </Card>
      </div>

      {/* Faculty Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload &amp; Index Course Material</DialogTitle>
            <DialogDescription>
              Published resources are accessible to enrolled students and indexed into the RAG store for {activeCourse.code}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="mat-unit" className="text-xs font-medium text-[#0B192C]">
                  Unit / Chapter
                </label>
                <Input id="mat-unit" value={newUnit} onChange={(e) => setNewUnit(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#0B192C]">Format</label>
                <Select
                  value={newType}
                  onValueChange={(v) => setNewType(v as CourseMaterial['type'])}
                >
                  <SelectTrigger className="w-full">
                    <span className="truncate">
                      <SelectValue />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PDF">PDF Document</SelectItem>
                    <SelectItem value="PPTX">Presentation (PPTX)</SelectItem>
                    <SelectItem value="DOCX">Word Document (DOCX)</SelectItem>
                    <SelectItem value="Image">Diagram / Image</SelectItem>
                    <SelectItem value="Notes">Lecture Notes</SelectItem>
                    <SelectItem value="Video">Video Lecture</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="mat-title" className="text-xs font-medium text-[#0B192C]">
                  Resource Title
                </label>
                <Input
                  id="mat-title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Semaphores & Monitors"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="mat-sched" className="text-xs font-medium text-[#0B192C]">
                  Availability Schedule
                </label>
                <Input
                  id="mat-sched"
                  value={availableFrom}
                  onChange={(e) => setAvailableFrom(e.target.value)}
                  placeholder="Immediate or Dec 05, 2026"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mat-summary" className="text-xs font-medium text-[#0B192C]">
                Abstract / Text Excerpt for RAG Chunker
              </label>
              <textarea
                id="mat-summary"
                rows={3}
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder="Paste key definitions or chapter abstract..."
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0B192C] placeholder:text-[#94A3B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
              />
            </div>

            {formError && <p className="text-xs font-medium text-[#DC2626]">{formError}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setUploadOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Publish &amp; Index</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Faculty Create Course Dialog */}
      <Dialog open={createCourseOpen} onOpenChange={setCreateCourseOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create University Course</DialogTitle>
            <DialogDescription>Add a new course module to the semester catalog.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateCourseSubmit} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Code (e.g., CS402)"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
              />
              <Input
                type="number"
                min={1}
                max={6}
                value={courseCredits}
                onChange={(e) => setCourseCredits(Number(e.target.value))}
              />
            </div>
            <Input
              placeholder="Course Title"
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
            />
            <textarea
              rows={2}
              placeholder="Short syllabus description..."
              value={courseDesc}
              onChange={(e) => setCourseDesc(e.target.value)}
              className="w-full rounded-xl border border-[#CBD5E1] p-2.5 text-xs"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateCourseOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Course</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
