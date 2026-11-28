import React, { useMemo, useState } from 'react';
import {
  Bot,
  Download,
  Loader2,
  Mic,
  Send,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { OrbitingCirclesBackground } from '@/src/components/ui/orbiting-circles';
import { cn } from '@/src/lib/utils';
import type { CourseItem, CourseMaterial, LessonSession, UserRole } from '@/src/data/seedData';

interface ClassroomAgentViewProps {
  role: UserRole;
  lessons: LessonSession[];
  courses: CourseItem[];
  materials: CourseMaterial[];
  selectedLessonId: string;
  onSelectLesson: (id: string) => void;
  onAssignAiAgent: (
    lessonId: string,
    plan: {
      objectives: string[];
      segments: Array<{ title: string; durationMin: number; keyPoint: string; script: string }>;
    }
  ) => void;
}

export function ClassroomAgentView({
  role,
  lessons,
  courses,
  materials,
  selectedLessonId,
  onSelectLesson,
  onAssignAiAgent,
}: ClassroomAgentViewProps) {
  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === selectedLessonId) || lessons[0],
    [lessons, selectedLessonId]
  );

  const courseMaterials = useMemo(
    () => materials.filter((m) => m.courseId === activeLesson.courseId),
    [materials, activeLesson.courseId]
  );

  const [segmentIndex, setSegmentIndex] = useState(0);
  const [speechEnabled, setSpeechEnabled] = useState(false);
  const [facultyUnavailable, setFacultyUnavailable] = useState(true);
  const [selectedMaterialTitle, setSelectedMaterialTitle] = useState(
    courseMaterials[0]?.title || activeLesson.topic
  );
  const [attendanceMarked, setAttendanceMarked] = useState<Record<string, boolean>>({});
  const [studentQuestion, setStudentQuestion] = useState('');
  const [qaMessages, setQaMessages] = useState<
    Array<{ id: string; sender: string; text: string; isAi?: boolean }>
  >([
    {
      id: 'm1',
      sender: 'AI Faculty Agent',
      text: 'Hello everyone! I am the EduNexus AI Faculty Agent delivering Dr. Rostova’s approved lecture plan. Ask questions anytime in chat.',
      isAi: true,
    },
  ]);
  const [qaLoading, setQaLoading] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);

  const segments =
    activeLesson.segments.length > 0
      ? activeLesson.segments
      : [
          {
            title: '1. Core Lecture Overview',
            durationMin: 20,
            keyPoint: activeLesson.topic,
            script: `Welcome to ${activeLesson.courseCode}: ${activeLesson.title}. Today we review ${activeLesson.topic}.`,
          },
        ];

  const currentSegment = segments[Math.min(segmentIndex, segments.length - 1)];

  function speakScript(text: string) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1.02;
    window.speechSynthesis.speak(utter);
  }

  function handleToggleSpeech() {
    if (!speechEnabled) {
      setSpeechEnabled(true);
      speakScript(currentSegment.script);
    } else {
      setSpeechEnabled(false);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  function handleChangeSegment(nextIdx: number) {
    const clamped = Math.max(0, Math.min(segments.length - 1, nextIdx));
    setSegmentIndex(clamped);
    if (speechEnabled) {
      speakScript(segments[clamped].script);
    }
  }

  async function handleDraftAiPlan() {
    setPlanLoading(true);
    setAgentError(null);
    const course = courses.find((c) => c.id === activeLesson.courseId);
    const chosenMat = courseMaterials.find((m) => m.title === selectedMaterialTitle);
    try {
      const res = await fetch('/api/ai/agent-lecture-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseTitle: `${activeLesson.courseCode} ${course?.title || ''}`,
          topic: activeLesson.title,
          durationMinutes: 50,
          materialSummary: chosenMat?.summary || course?.description || activeLesson.topic,
        }),
      });
      const data = (await res.json()) as {
        objectives?: string[];
        segments?: LessonSession['segments'];
        error?: string;
      };
      if (!res.ok) {
        setAgentError(data.error || 'Unable to draft AI lecture plan.');
      } else if (data.segments && data.objectives) {
        onAssignAiAgent(activeLesson.id, {
          objectives: data.objectives,
          segments: data.segments,
        });
        setSegmentIndex(0);
      }
    } catch {
      setAgentError('Network error drafting lecture plan.');
    } finally {
      setPlanLoading(false);
    }
  }

  function handleApproveExistingPlan() {
    onAssignAiAgent(activeLesson.id, {
      objectives:
        activeLesson.objectives.length > 0
          ? activeLesson.objectives
          : [`Master core concepts of ${activeLesson.title}`],
      segments,
    });
  }

  async function handleAskInClass(e: React.FormEvent) {
    e.preventDefault();
    if (!studentQuestion.trim() || qaLoading) return;
    const q = studentQuestion.trim();
    setStudentQuestion('');
    setAgentError(null);
    setQaMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'You', text: q }]);
    setQaLoading(true);

    try {
      const res = await fetch('/api/ai/agent-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentQuestion: q,
          courseTitle: activeLesson.courseCode,
          topic: activeLesson.title,
          approvedNotes: segments.map((s) => `${s.title}: ${s.script}`).join('\n'),
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) {
        setAgentError(data.error || 'AI Faculty Q&A failed.');
      } else {
        setQaMessages((prev) => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: 'AI Faculty Agent',
            text: data.reply || 'Logged for faculty review.',
            isAi: true,
          },
        ]);
      }
    } catch {
      setAgentError('Network error reaching AI Faculty Agent.');
    } finally {
      setQaLoading(false);
    }
  }

  function handleDownloadReport() {
    const report = `EduNexus AI — Post-Class Session Report\nCourse: ${activeLesson.courseCode}\nSession: ${activeLesson.title}\nMode: ${activeLesson.status}\nApproved Material: ${selectedMaterialTitle}\n\nApproved Learning Objectives:\n${activeLesson.objectives.map((o) => `- ${o}`).join('\n')}\n\nCovered Segments:\n${segments.map((s) => `- ${s.title} (${s.durationMin}m): ${s.keyPoint}`).join('\n')}\n\nStudent Q&A Transcript:\n${qaMessages.map((m) => `[${m.sender}]: ${m.text}`).join('\n')}\n`;
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeLesson.courseCode}_Session_Report.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            AI Faculty Agent &amp; Virtual Avatar
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Faculty-approved autonomous teaching avatar with TTS narration, RAG-scoped Q&amp;A, and session governance reports
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Button variant="outline" onClick={handleDownloadReport}>
            <Download className="h-4 w-4" />
            Session Report
          </Button>
          {role !== 'student' && (
            <Button onClick={handleApproveExistingPlan}>
              <Bot className="h-4 w-4 text-[#93C5FD]" />
              Approve &amp; Assign AI Agent
            </Button>
          )}
        </div>
      </div>

      {agentError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]"
        >
          <span>{agentError}</span>
          <button type="button" onClick={() => setAgentError(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Class Schedule Selector + Faculty Continuity Controls */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-[#EEF2F7]">
            <CardTitle className="text-sm">Scheduled Sessions</CardTitle>
          </CardHeader>
          <CardContent className="p-3 space-y-2">
            {lessons.map((les) => {
              const active = les.id === activeLesson.id;
              return (
                <button
                  key={les.id}
                  type="button"
                  onClick={() => {
                    onSelectLesson(les.id);
                    setSegmentIndex(0);
                  }}
                  className={cn(
                    'flex w-full flex-col gap-1 rounded-xl p-3 text-left transition-colors cursor-pointer border',
                    active
                      ? 'bg-[#EFF6FF] border-[#1D4ED8]'
                      : 'bg-[#F8FAFC] border-transparent hover:bg-[#EEF2F7]'
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="text-[#0F2544]">{les.courseCode}</span>
                    <span
                      className={cn(
                        les.status === 'AI Agent Assigned'
                          ? 'text-[#1D4ED8]'
                          : les.status === 'Live Now'
                          ? 'text-[#D97706]'
                          : 'text-[#5B6B82]'
                      )}
                    >
                      {les.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#0B192C] leading-snug">{les.title}</p>
                  <p className="text-[11px] text-[#5B6B82]">
                    {les.dayLabel} {les.dayNumber} · {les.time} · {les.instructor}
                  </p>
                </button>
              );
            })}

            {role !== 'student' && (
              <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                <p className="text-xs font-semibold text-[#0B192C]">Faculty Continuity Control</p>
                <label className="flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] px-3 py-2 text-xs cursor-pointer">
                  <span>Mark Faculty Unavailable</span>
                  <input
                    type="checkbox"
                    checked={facultyUnavailable}
                    onChange={(e) => setFacultyUnavailable(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                </label>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#5B6B82]">
                    Approved Study Material
                  </label>
                  <select
                    value={selectedMaterialTitle}
                    onChange={(e) => setSelectedMaterialTitle(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#CBD5E1] bg-white px-2.5 text-xs"
                  >
                    {courseMaterials.length > 0 ? (
                      courseMaterials.map((m) => (
                        <option key={m.id} value={m.title}>
                          {m.title}
                        </option>
                      ))
                    ) : (
                      <option value={activeLesson.topic}>{activeLesson.topic}</option>
                    )}
                  </select>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={handleDraftAiPlan}
                  disabled={planLoading || !facultyUnavailable}
                >
                  {planLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8]" />
                  )}
                  Draft Plan with Gemini AI
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Center/Right: Virtual AI Classroom Stage + Live Q&A */}
        <div className="lg:col-span-8 space-y-5">
          <Card className="overflow-hidden">
            {/* Stage Header Governance Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B192C] px-5 py-3.5 text-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <Bot className="h-4 w-4 text-[#93C5FD] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">
                    {activeLesson.courseCode} · {activeLesson.title}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate">
                    AI Faculty Agent Disclosure · Approved by {activeLesson.instructor}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={handleToggleSpeech}
                  aria-label={speechEnabled ? 'Mute voice narration' : 'Enable voice narration'}
                >
                  {speechEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  {speechEnabled ? 'Voice On' : 'Voice Off'}
                </Button>
                <Button
                  size="sm"
                  variant={attendanceMarked[activeLesson.id] ? 'lime' : 'secondary'}
                  onClick={() =>
                    setAttendanceMarked((prev) => ({ ...prev, [activeLesson.id]: true }))
                  }
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  {attendanceMarked[activeLesson.id] ? 'Checked In' : 'Check Attendance'}
                </Button>
              </div>
            </div>

            {/* Split Virtual Avatar + Synchronized Lesson Slide */}
            <div className="grid grid-cols-1 md:grid-cols-12 bg-[#F8FAFC]">
              {/* Virtual Avatar Presenter */}
              <div className="relative md:col-span-5 flex flex-col items-center justify-center overflow-hidden px-6 py-5 border-b md:border-b-0 md:border-r border-[#E2E8F0] bg-gradient-to-b from-[#EFF6FF] to-[#F8FAFC]">
                <div className="relative flex h-60 w-full items-center justify-center">
                  <OrbitingCirclesBackground />
                  <div className="relative z-10 flex h-32 w-32 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm border-2 border-[#CBD5E1]">
                    <img
                      src="/assets/aistudio/1000_F_935991864_N0a3KRcAqm9VuGROLO7wvtXvLUzIq7jD_ee7c4046.jpg"
                      alt="Virtual AI Faculty Presenter Avatar"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                </div>
                <p className="relative z-10 mt-1 text-xs font-semibold text-[#0B192C]">
                  Virtual Faculty Presenter (AI)
                </p>
                <p className="relative z-10 mt-0.5 text-[11px] text-[#5B6B82] text-center">
                  Grounded strictly in approved {activeLesson.courseCode} syllabus
                </p>
              </div>

              {/* Active Slide & Script */}
              <div className="md:col-span-7 p-5 flex flex-col justify-between bg-white">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#5B6B82]">
                    <span className="font-semibold text-[#0B192C]">{currentSegment.title}</span>
                    <span className="tabular-nums">{currentSegment.durationMin} min</span>
                  </div>
                  <div className="mt-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-4">
                    <p className="text-[11px] font-semibold text-[#1D4ED8]">Slide Key Point</p>
                    <p className="mt-1 font-display text-base font-bold text-[#0B192C]">
                      {currentSegment.keyPoint}
                    </p>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#475569]">
                    &ldquo;{currentSegment.script}&rdquo;
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between pt-3 border-t border-[#EEF2F7]">
                  <span className="text-xs text-[#5B6B82] tabular-nums">
                    Segment {segmentIndex + 1} of {segments.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={segmentIndex === 0}
                      onClick={() => handleChangeSegment(segmentIndex - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      disabled={segmentIndex >= segments.length - 1}
                      onClick={() => handleChangeSegment(segmentIndex + 1)}
                    >
                      Next Slide
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Live Classroom Q&A */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4 text-[#1D4ED8]" />
                <h2 className="font-display text-base font-semibold text-[#0B192C]">
                  Classroom Q&amp;A Feed
                </h2>
              </div>
              <span className="flex items-center gap-1.5 text-[11px] text-[#5B6B82]">
                <ShieldAlert className="h-3.5 w-3.5 text-[#1D4ED8]" />
                Scope-checked · No grade modification
              </span>
            </div>

            <div className="max-h-52 overflow-y-auto space-y-2.5 pr-1">
              {qaMessages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'rounded-xl px-3.5 py-2.5 text-xs leading-relaxed',
                    m.isAi ? 'bg-[#F4F7FB] text-[#0B192C]' : 'bg-[#0F2544] text-white ml-8'
                  )}
                >
                  <p className="font-semibold mb-0.5">{m.sender}</p>
                  <p>{m.text}</p>
                </div>
              ))}
              {qaLoading && (
                <div className="flex items-center gap-2 text-xs text-[#5B6B82] px-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  AI Faculty Agent is preparing an answer...
                </div>
              )}
            </div>

            <form onSubmit={handleAskInClass} className="flex items-center gap-2">
              <Input
                value={studentQuestion}
                onChange={(e) => setStudentQuestion(e.target.value)}
                placeholder="Ask the AI Faculty Agent a question about this slide..."
                aria-label="Ask in classroom chat"
              />
              <Button type="submit" disabled={qaLoading || !studentQuestion.trim()}>
                <Mic className="h-4 w-4 hidden sm:inline" />
                <Send className="h-4 w-4 sm:hidden" />
                Send
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
