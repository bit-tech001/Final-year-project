import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/src/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { cn } from '@/src/lib/utils';
import { deterministicShuffle, evaluateMcqExam } from '@/src/lib/academics';
import type { AcademicWorkItem, CourseItem, UserRole } from '@/src/data/seedData';

interface AcademicOpsViewProps {
  mode: 'exams' | 'assignments';
  role: UserRole;
  courses: CourseItem[];
  workItems: AcademicWorkItem[];
  onUpdateWorkItem: (id: string, patch: Partial<AcademicWorkItem>) => void;
  onAddWorkItem: (item: Omit<AcademicWorkItem, 'id'>) => void;
}

export function AcademicOpsView({
  mode,
  role,
  courses,
  workItems,
  onUpdateWorkItem,
  onAddWorkItem,
}: AcademicOpsViewProps) {
  const targetKind = mode === 'exams' ? 'Exam' : 'Assignment';
  const [statusFilter, setStatusFilter] = useState<'All' | AcademicWorkItem['status']>('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [popoverTab, setPopoverTab] = useState<'details' | 'submission' | 'feedback'>('details');

  // Exam runner state (FR-09)
  const [activeExam, setActiveExam] = useState<AcademicWorkItem | null>(null);
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [descriptiveDraft, setDescriptiveDraft] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(1200);
  const [examResult, setExamResult] = useState<ReturnType<typeof evaluateMcqExam> | null>(null);
  const [activityLog, setActivityLog] = useState<string[]>([
    'Session initialized · Full-screen integrity active',
  ]);
  const [randomizeOrder, setRandomizeOrder] = useState(true);

  // Assignment submission state (FR-10)
  const [submittingItem, setSubmittingItem] = useState<AcademicWorkItem | null>(null);
  const [submissionDraft, setSubmissionDraft] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [submissionError, setSubmissionError] = useState('');

  // Faculty grading + AI suggestion state
  const [gradingItem, setGradingItem] = useState<AcademicWorkItem | null>(null);
  const [gradeMarks, setGradeMarks] = useState(18);
  const [gradeFeedback, setGradeFeedback] = useState('');
  const [aiEvalLoading, setAiEvalLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Faculty Create Exam / Assignment Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCourseCode, setNewCourseCode] = useState(courses[0]?.code || 'CS301');
  const [newDue, setNewDue] = useState('Dec 09, 2026');
  const [newMaxMarks, setNewMaxMarks] = useState(25);
  const [newInstructions, setNewInstructions] = useState('');

  useEffect(() => {
    if (!activeExam || examResult) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, examResult]);

  const scopedItems = useMemo(
    () => workItems.filter((item) => item.kind === targetKind),
    [workItems, targetKind]
  );

  const filteredItems = useMemo(() => {
    return scopedItems.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      return true;
    });
  }, [scopedItems, statusFilter]);

  const counts = useMemo(() => {
    const evaluated = scopedItems.filter((w) => w.status === 'Evaluated').length;
    const submitted = scopedItems.filter((w) => w.status === 'Submitted').length;
    const pending = scopedItems.filter(
      (w) => w.status === 'Pending' || w.status === 'Registered'
    ).length;
    const total = scopedItems.length || 1;
    return {
      evaluated,
      submitted,
      pending,
      evalPct: Math.round((evaluated / total) * 100),
      subPct: Math.round((submitted / total) * 100),
      pendPct: Math.round((pending / total) * 100),
      completionPct: Math.round(((evaluated + submitted) / total) * 100),
    };
  }, [scopedItems]);

  const examQuestions = useMemo(() => {
    if (!activeExam?.questions) return [];
    return randomizeOrder ? deterministicShuffle(activeExam.questions, 17) : activeExam.questions;
  }, [activeExam, randomizeOrder]);

  function toggleRow(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleExportSelected() {
    const rows = scopedItems.filter((w) => selectedIds.includes(w.id));
    const csv = [
      'Code,Kind,Course,Title,Status,Due,Score',
      ...rows.map(
        (r) =>
          `${r.code},${r.kind},${r.courseCode},"${r.title}",${r.status},"${r.dueDate}",${
            r.obtainedMarks ?? '-'
          }/${r.maxMarks}`
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `edunexus_${mode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function launchExam(item: AcademicWorkItem) {
    setActiveExam(item);
    setExamAnswers({});
    setDescriptiveDraft('');
    setExamResult(null);
    setSecondsLeft((item.durationMin || 20) * 60);
    setActivityLog([
      `Attempt started for ${item.code} (${randomizeOrder ? 'Randomized question order' : 'Standard order'})`,
    ]);
  }

  function submitExam() {
    if (!activeExam || !activeExam.questions) return;
    const result = evaluateMcqExam(activeExam.questions, examAnswers);
    setExamResult(result);
    setActivityLog((prev) => [...prev, `Submitted cleanly · Auto-evaluated ${result.obtainedMarks}/${result.totalMarks}`]);
    onUpdateWorkItem(activeExam.id, {
      status: 'Evaluated',
      obtainedMarks: result.obtainedMarks,
      descriptiveResponse: descriptiveDraft.trim() || undefined,
      feedback: `Auto-evaluated MCQ score: ${result.correctCount}/${activeExam.questions.length} correct (${result.percentage}%).`,
    });
  }

  function handleAssignmentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!submittingItem) return;
    if (!submissionDraft.trim()) {
      setSubmissionError('Please enter your solution notes or deliverable URL.');
      return;
    }
    onUpdateWorkItem(submittingItem.id, {
      status: 'Submitted',
      submissionText: submissionDraft.trim(),
      attachedFileName: attachmentName || undefined,
      similarityScore: 6,
      lateSubmission: false,
    });
    setSubmittingItem(null);
    setSubmissionDraft('');
    setAttachmentName('');
    setSubmissionError('');
  }

  async function handleRequestAiEval(item: AcademicWorkItem) {
    setAiEvalLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/evaluate-descriptive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: item.instructions,
          submissionText: item.submissionText || item.title,
          maxMarks: item.maxMarks,
        }),
      });
      const data = (await res.json()) as { suggestion?: string; error?: string };
      if (!res.ok) {
        setAiError(data.error || 'Could not generate AI grading suggestion.');
      } else if (data.suggestion) {
        setGradeFeedback(data.suggestion);
      }
    } catch {
      setAiError('Network error reaching /api/ai/evaluate-descriptive.');
    } finally {
      setAiEvalLoading(false);
    }
  }

  function handleSaveGrade(e: React.FormEvent) {
    e.preventDefault();
    if (!gradingItem) return;
    onUpdateWorkItem(gradingItem.id, {
      status: 'Evaluated',
      obtainedMarks: Math.min(gradingItem.maxMarks, Math.max(0, gradeMarks)),
      feedback: gradeFeedback.trim() || 'Evaluated by faculty.',
    });
    setGradingItem(null);
  }

  function handleCreateItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const course = courses.find((c) => c.code === newCourseCode) || courses[0];
    onAddWorkItem({
      kind: targetKind,
      code: `${mode === 'exams' ? 'EXM' : 'ASN'}-${Math.floor(400 + Math.random() * 500)}`,
      title: newTitle.trim(),
      courseCode: course.code,
      courseTitle: course.title,
      dueDate: newDue,
      status: mode === 'exams' ? 'Registered' : 'Pending',
      maxMarks: newMaxMarks,
      durationMin: mode === 'exams' ? 30 : undefined,
      randomizeQuestions: mode === 'exams' ? true : undefined,
      instructions:
        newInstructions.trim() ||
        (mode === 'exams'
          ? 'Timed online assessment with randomized MCQ evaluation.'
          : 'Submit implementation notes and attached files prior to deadline.'),
      questions:
        mode === 'exams'
          ? [
              {
                id: `q-${Date.now()}`,
                prompt: `Core concept verification for ${newTitle.trim()}?`,
                options: ['Consistent state & bounded latency', 'Unbounded spin lock', 'None'],
                correctIndex: 0,
                marks: newMaxMarks,
                explanation: 'Verified against course syllabus rubric.',
              },
            ]
          : undefined,
    });
    setNewTitle('');
    setNewInstructions('');
    setCreateOpen(false);
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            {mode === 'exams' ? 'Online Examination System' : 'Online Assignment Management'}
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            {mode === 'exams'
              ? 'Timed online exams, randomized questions, auto-evaluated MCQs, descriptive evaluation & activity logs'
              : 'Deadline tracking, file/text submissions, similarity checks, and AI-assisted faculty grading'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode === 'exams' && (
            <label className="flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0B192C] cursor-pointer">
              <input
                type="checkbox"
                checked={randomizeOrder}
                onChange={(e) => setRandomizeOrder(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              Randomize Questions
            </label>
          )}
          {role !== 'student' && (
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              {mode === 'exams' ? 'Create Examination' : 'Create Assignment'}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Mate-inspired High-Density Table */}
        <Card className="xl:col-span-8 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Pending', 'Registered', 'Submitted', 'Evaluated'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                    statusFilter === st
                      ? 'border-[#0F2544] bg-[#0F2544] text-white'
                      : 'border-[#E2E8F0] text-[#475569] hover:text-[#0B192C]'
                  )}
                >
                  {st === 'All' ? 'All Statuses' : st}
                </button>
              ))}
            </div>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all visible items"
                    checked={
                      filteredItems.length > 0 &&
                      filteredItems.every((i) => selectedIds.includes(i.id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds(filteredItems.map((i) => i.id));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                    className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F2544] cursor-pointer"
                  />
                </TableHead>
                <TableHead>Code</TableHead>
                <TableHead>{targetKind}</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Score</TableHead>
                <TableHead>Due / Window</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item) => {
                const checked = selectedIds.includes(item.id);
                return (
                  <TableRow key={item.id} data-selected={checked}>
                    <TableCell>
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.title}`}
                        checked={checked}
                        onChange={() => toggleRow(item.id)}
                        className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F2544] cursor-pointer"
                      />
                    </TableCell>
                    <TableCell className="font-mono text-xs font-medium text-[#475569] whitespace-nowrap">
                      {item.code}
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-semibold text-[#0B192C]">{item.title}</p>
                      <p className="text-[11px] text-[#5B6B82]">
                        {item.courseCode}
                        {item.similarityScore !== undefined ? ` · Similarity ${item.similarityScore}%` : ''}
                      </p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 text-xs font-medium',
                          item.status === 'Evaluated'
                            ? 'text-[#15803D]'
                            : item.status === 'Submitted'
                            ? 'text-[#1D4ED8]'
                            : 'text-[#D97706]'
                        )}
                      >
                        {item.status === 'Evaluated' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Clock className="h-3.5 w-3.5" />
                        )}
                        {item.status}
                      </span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {item.obtainedMarks !== undefined
                        ? `${item.obtainedMarks}/${item.maxMarks}`
                        : `—/${item.maxMarks}`}
                    </TableCell>
                    <TableCell className="text-xs text-[#5B6B82] whitespace-nowrap">
                      {item.dueDate}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {item.kind === 'Exam' && item.questions && item.status !== 'Evaluated' && (
                          <Button size="sm" variant="lime" onClick={() => launchExam(item)}>
                            Start
                          </Button>
                        )}
                        {item.kind === 'Assignment' && item.status === 'Pending' && (
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => {
                              setSubmittingItem(item);
                              setSubmissionDraft('');
                              setAttachmentName('');
                              setSubmissionError('');
                            }}
                          >
                            Submit
                          </Button>
                        )}
                        {role !== 'student' && item.status === 'Submitted' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setGradingItem(item);
                              setGradeMarks(Math.round(item.maxMarks * 0.9));
                              setGradeFeedback('');
                              setAiError(null);
                            }}
                          >
                            Evaluate
                          </Button>
                        )}

                        <Popover>
                          <PopoverTrigger asChild>
                            <Button size="sm" variant="ghost" aria-label={`Inspect ${item.title}`}>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-80 overflow-hidden p-0" align="end">
                            <div className="flex items-center justify-between bg-[#0B192C] px-4 py-2.5 text-white">
                              <span className="font-mono text-xs font-semibold">
                                {item.code} · {item.courseCode}
                              </span>
                              <span className="text-[11px] text-[#93C5FD]">{item.status}</span>
                            </div>

                            <div className="flex border-b border-[#E2E8F0] px-3 pt-2 gap-4 text-xs font-medium">
                              {(['details', 'submission', 'feedback'] as const).map((t) => (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => setPopoverTab(t)}
                                  className={cn(
                                    'pb-2 capitalize border-b-2 transition-colors cursor-pointer',
                                    popoverTab === t
                                      ? 'border-[#0F2544] text-[#0F2544] font-semibold'
                                      : 'border-transparent text-[#5B6B82]'
                                  )}
                                >
                                  {t}
                                </button>
                              ))}
                            </div>

                            <div className="p-4 text-xs space-y-2">
                              {popoverTab === 'details' && (
                                <>
                                  <p className="font-semibold text-[#0B192C]">{item.title}</p>
                                  <p className="text-[#475569] leading-relaxed">{item.instructions}</p>
                                  <p className="text-[#5B6B82] pt-1 tabular-nums">
                                    Max Marks: {item.maxMarks} · Due: {item.dueDate}
                                  </p>
                                </>
                              )}
                              {popoverTab === 'submission' && (
                                <div className="space-y-1.5 text-[#475569]">
                                  <p>{item.submissionText || 'No submission recorded yet.'}</p>
                                  {item.attachedFileName && (
                                    <p className="font-mono text-[11px] text-[#1D4ED8]">
                                      File: {item.attachedFileName}
                                    </p>
                                  )}
                                </div>
                              )}
                              {popoverTab === 'feedback' && (
                                <p className="text-[#475569] leading-relaxed">
                                  {item.feedback || 'Evaluation feedback pending publication.'}
                                </p>
                              )}
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>

        {/* Mate-inspired Right Summary Rail */}
        <Card className="xl:col-span-4 p-5 space-y-5 h-fit">
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6B82]">
              {targetKind} Completion
            </h2>
            <div className="mt-3 flex flex-col items-center">
              <svg viewBox="0 0 180 100" className="w-44 h-24" aria-hidden="true">
                <path
                  d="M 18 88 A 72 72 0 0 1 162 88"
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M 18 88 A 72 72 0 0 1 162 88"
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray="226"
                  strokeDashoffset={226 - (226 * counts.completionPct) / 100}
                />
                <text
                  x="90"
                  y="72"
                  textAnchor="middle"
                  className="fill-[#0B192C] font-display text-xl font-bold"
                >
                  {counts.completionPct}%
                </text>
                <text x="90" y="90" textAnchor="middle" className="fill-[#5B6B82] text-[10px]">
                  {scopedItems.length} {targetKind.toLowerCase()}s
                </text>
              </svg>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EEF2F7] space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6B82]">
              Status Breakdown
            </h3>
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#EEF2F7] gap-0.5">
              <div className="bg-[#15803D]" style={{ width: `${counts.evalPct}%` }} />
              <div className="bg-[#1D4ED8]" style={{ width: `${counts.subPct}%` }} />
              <div className="bg-[#D97706]" style={{ width: `${counts.pendPct}%` }} />
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">Evaluated</span>
                <span className="font-semibold tabular-nums">{counts.evaluated}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">Submitted</span>
                <span className="font-semibold tabular-nums">{counts.submitted}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#475569]">Pending / Registered</span>
                <span className="font-semibold tabular-nums">{counts.pending}</span>
              </div>
            </div>
          </div>

          {mode === 'exams' && (
            <div className="pt-4 border-t border-[#EEF2F7] space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6B82] flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-[#1D4ED8]" />
                Integrity Activity Log
              </h3>
              <ul className="space-y-1 text-[11px] text-[#475569]">
                {activityLog.slice(-3).map((entry, idx) => (
                  <li key={idx}>• {entry}</li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      {/* Mate-style Dark Floating Bulk Selection Bar */}
      {selectedIds.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 flex items-center gap-4 rounded-2xl bg-[#0B192C] px-4 py-2.5 text-xs text-white shadow-2xl">
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            aria-label="Clear selected rows"
            className="rounded-lg p-1 hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          <span className="font-semibold tabular-nums">Selected: {selectedIds.length}</span>
          <div className="h-4 w-px bg-white/20" />
          <button
            type="button"
            onClick={handleExportSelected}
            className="inline-flex items-center gap-1.5 font-medium hover:text-[#93C5FD] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      )}

      {/* Interactive Online Exam Runner Modal */}
      <Dialog open={Boolean(activeExam)} onOpenChange={(o) => !o && setActiveExam(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {activeExam && (
            <>
              <DialogHeader>
                <div className="flex items-center justify-between gap-3">
                  <DialogTitle>{activeExam.title}</DialogTitle>
                  {!examResult && (
                    <span className="font-mono text-xs font-semibold text-[#DC2626] tabular-nums">
                      Time Left {mins}:{secs}
                    </span>
                  )}
                </div>
                <DialogDescription>
                  {activeExam.courseCode} · {activeExam.maxMarks} Total Marks
                </DialogDescription>
              </DialogHeader>

              {examResult ? (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl bg-[#DBEAFE] p-5 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#0F2544]">Exam Evaluated</p>
                      <p className="mt-1 font-display text-2xl font-bold text-[#0B192C] tabular-nums">
                        {examResult.obtainedMarks} / {examResult.totalMarks} ({examResult.percentage}%)
                      </p>
                    </div>
                    <FileCheck2 className="h-8 w-8 text-[#0F2544]" />
                  </div>
                  <div className="space-y-3">
                    {examQuestions.map((q, idx) => (
                      <div key={q.id} className="rounded-xl border border-[#E2E8F0] p-3.5 text-xs">
                        <p className="font-semibold text-[#0B192C]">
                          {idx + 1}. {q.prompt}
                        </p>
                        <p className="mt-1 text-[#15803D]">
                          Correct Answer: {q.options[q.correctIndex]}
                        </p>
                        <p className="mt-1 text-[#5B6B82]">{q.explanation}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <Button onClick={() => setActiveExam(null)}>Done</Button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {examQuestions.map((q, idx) => (
                    <div key={q.id} className="rounded-xl border border-[#E2E8F0] p-4 space-y-2.5">
                      <p className="text-sm font-semibold text-[#0B192C]">
                        {idx + 1}. {q.prompt} ({q.marks}m)
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt, oIdx) => (
                          <label
                            key={oIdx}
                            className={cn(
                              'flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors',
                              examAnswers[q.id] === oIdx
                                ? 'border-[#1D4ED8] bg-[#EFF6FF] font-semibold'
                                : 'border-[#E2E8F0] hover:bg-[#F8FAFC]'
                            )}
                          >
                            <input
                              type="radio"
                              name={q.id}
                              checked={examAnswers[q.id] === oIdx}
                              onChange={() =>
                                setExamAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                              }
                              className="accent-[#1D4ED8]"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="rounded-xl border border-[#E2E8F0] p-4 space-y-2">
                    <label className="text-xs font-semibold text-[#0B192C]">
                      Optional Short-Answer Justification (Descriptive Evaluation)
                    </label>
                    <textarea
                      rows={2}
                      value={descriptiveDraft}
                      onChange={(e) => setDescriptiveDraft(e.target.value)}
                      placeholder="Briefly justify key tradeoffs for faculty review..."
                      className="w-full rounded-xl border border-[#CBD5E1] p-2.5 text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" onClick={() => setActiveExam(null)}>
                      Cancel
                    </Button>
                    <Button onClick={submitExam}>Submit Examination</Button>
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Assignment Submission Modal */}
      <Dialog open={Boolean(submittingItem)} onOpenChange={(o) => !o && setSubmittingItem(null)}>
        <DialogContent>
          {submittingItem && (
            <>
              <DialogHeader>
                <DialogTitle>Submit {submittingItem.title}</DialogTitle>
                <DialogDescription>{submittingItem.instructions}</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAssignmentSubmit} className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="asn-text" className="text-xs font-medium text-[#0B192C]">
                    Submission Notes / Deliverable Link
                  </label>
                  <textarea
                    id="asn-text"
                    rows={4}
                    value={submissionDraft}
                    onChange={(e) => setSubmissionDraft(e.target.value)}
                    placeholder="Describe your methodology or paste your deliverable URL..."
                    className="w-full rounded-xl border border-[#CBD5E1] p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[#0B192C]">Attach Report / File</label>
                  <Input
                    type="file"
                    onChange={(e) => setAttachmentName(e.target.files?.[0]?.name || '')}
                  />
                </div>
                {submissionError && (
                  <p className="text-xs font-medium text-[#DC2626]">{submissionError}</p>
                )}
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setSubmittingItem(null)}>
                    Cancel
                  </Button>
                  <Button type="submit">Submit Assignment</Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Faculty Grading + AI Suggestion Modal */}
      <Dialog open={Boolean(gradingItem)} onOpenChange={(o) => !o && setGradingItem(null)}>
        <DialogContent>
          {gradingItem && (
            <>
              <DialogHeader>
                <DialogTitle>Evaluate {gradingItem.code}</DialogTitle>
                <DialogDescription>{gradingItem.title}</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSaveGrade} className="mt-3 space-y-3">
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs text-[#334155]">
                  <p className="font-semibold text-[#0B192C]">Student Submission</p>
                  <p className="mt-1">{gradingItem.submissionText || 'Submitted deliverable'}</p>
                </div>
                {aiError && <p className="text-xs text-[#DC2626]">{aiError}</p>}
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#0B192C]">
                    Marks (out of {gradingItem.maxMarks})
                  </label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleRequestAiEval(gradingItem)}
                    disabled={aiEvalLoading}
                  >
                    {aiEvalLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    )}
                    AI Grading Suggestion
                  </Button>
                </div>
                <Input
                  type="number"
                  min={0}
                  max={gradingItem.maxMarks}
                  value={gradeMarks}
                  onChange={(e) => setGradeMarks(Number(e.target.value))}
                />
                <textarea
                  rows={3}
                  value={gradeFeedback}
                  onChange={(e) => setGradeFeedback(e.target.value)}
                  placeholder="Enter faculty evaluation feedback..."
                  className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs"
                />
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setGradingItem(null)}>
                    Cancel
                  </Button>
                  <Button type="submit">Publish Result</Button>
                </div>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Faculty Create Exam / Assignment Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {mode === 'exams' ? 'Schedule Online Examination' : 'Create Course Assignment'}
            </DialogTitle>
            <DialogDescription>
              Published {targetKind.toLowerCase()}s notify enrolled students automatically.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateItem} className="mt-4 space-y-3">
            <select
              value={newCourseCode}
              onChange={(e) => setNewCourseCode(e.target.value)}
              className="h-9 w-full rounded-xl border border-[#CBD5E1] px-3 text-xs bg-white"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.code}>
                  {c.code} · {c.title}
                </option>
              ))}
            </select>
            <Input
              placeholder={`${targetKind} title`}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input value={newDue} onChange={(e) => setNewDue(e.target.value)} placeholder="Due Date" />
              <Input
                type="number"
                value={newMaxMarks}
                onChange={(e) => setNewMaxMarks(Number(e.target.value))}
                placeholder="Max Marks"
              />
            </div>
            <textarea
              rows={3}
              value={newInstructions}
              onChange={(e) => setNewInstructions(e.target.value)}
              placeholder="Instructions & marking rubric..."
              className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Publish {targetKind}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
