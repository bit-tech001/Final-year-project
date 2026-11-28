import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Copy,
  Check,
  Mic,
  MicOff,
  MonitorUp,
  Plus,
  Send,
  UserCheck,
  Video,
  VideoOff,
  Radio,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { cn } from '@/src/lib/utils';
import type { CourseItem, LessonSession, UserRole } from '@/src/data/seedData';

interface OnlineClassroomViewProps {
  role: UserRole;
  courses: CourseItem[];
  lessons: LessonSession[];
  selectedLessonId: string;
  onSelectLesson: (id: string) => void;
  onScheduleClass: (lesson: Omit<LessonSession, 'id'>) => void;
  onOpenAiAgentPage: (lessonId: string) => void;
}

export function OnlineClassroomView({
  role,
  courses,
  lessons,
  selectedLessonId,
  onSelectLesson,
  onScheduleClass,
  onOpenAiAgentPage,
}: OnlineClassroomViewProps) {
  const activeLesson = useMemo(
    () => lessons.find((l) => l.id === selectedLessonId) || lessons[0],
    [lessons, selectedLessonId]
  );

  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [recordingConsent, setRecordingConsent] = useState(false);
  const [checkedIn, setCheckedIn] = useState<Record<string, boolean>>({});
  const [copiedLink, setCopiedLink] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatLog, setChatLog] = useState([
    { id: 'c1', sender: 'Prof. Lucas Moreau', text: 'Slide 12 covers Reciprocal Rank Fusion weights.' },
    { id: 'c2', sender: 'Rohan Kulkarni', text: 'Does RRF require normalizing BM25 and cosine scores?' },
  ]);

  // Schedule modal (Faculty/Admin)
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('04:30 PM');
  const [newCourseId, setNewCourseId] = useState(courses[0]?.id || 'os-301');

  const roomLink = `https://meet.edunexus.edu/room/${activeLesson.courseCode.toLowerCase()}-${activeLesson.id}`;

  function handleCopyLink() {
    navigator.clipboard?.writeText(roomLink).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 1800);
  }

  function handleSendChat(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setChatLog((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        sender: role === 'faculty' ? 'Dr. Elena Rostova (Host)' : 'Ava Richardson',
        text: chatInput.trim(),
      },
    ]);
    setChatInput('');
  }

  function handleCreateSchedule(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const course = courses.find((c) => c.id === newCourseId) || courses[0];
    onScheduleClass({
      courseId: course.id,
      courseCode: course.code,
      title: newTitle.trim(),
      instructor: course.instructor,
      instructorInitials: course.instructorInitials,
      dayNumber: 28,
      dayLabel: 'FRI',
      time: newTime,
      duration: '50 min',
      status: 'Scheduled',
      topic: newTitle.trim(),
      objectives: [`Cover ${newTitle.trim()} with live Q&A`],
      segments: [],
    });
    setNewTitle('');
    setScheduleOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            Online Classroom
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            WebRTC live classes, presentation sharing, consent-based recording, and real-time chat
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" onClick={handleCopyLink}>
            {copiedLink ? <Check className="h-4 w-4 text-[#15803D]" /> : <Copy className="h-4 w-4" />}
            {copiedLink ? 'Room Link Copied' : 'Copy Secure Link'}
          </Button>
          {role !== 'student' && (
            <Button onClick={() => setScheduleOpen(true)}>
              <Plus className="h-4 w-4" />
              Schedule Class
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Class Roster / Sessions */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-[#EEF2F7]">
            <CardTitle className="text-sm">Classroom Sessions</CardTitle>
          </CardHeader>
          <CardContent className="p-3 space-y-2">
            {lessons.map((les) => {
              const active = les.id === activeLesson.id;
              return (
                <button
                  key={les.id}
                  type="button"
                  onClick={() => onSelectLesson(les.id)}
                  className={cn(
                    'flex w-full flex-col gap-1 rounded-xl p-3 text-left transition-colors cursor-pointer border',
                    active
                      ? 'bg-[#EFF6FF] border-[#1D4ED8]'
                      : 'bg-[#F8FAFC] border-transparent hover:bg-[#EEF2F7]'
                  )}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-[#0F2544]">{les.courseCode}</span>
                    <span className="text-[#1D4ED8]">{les.status}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#0B192C]">{les.title}</p>
                  <p className="text-[11px] text-[#5B6B82]">
                    {les.dayLabel} {les.dayNumber} · {les.time} · {les.instructor}
                  </p>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Live Video + Slide Stage & Real-Time Chat */}
        <div className="lg:col-span-8 space-y-5">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B192C] px-5 py-3.5 text-white">
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">
                  {activeLesson.courseCode} · {activeLesson.title}
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">
                  Host: {activeLesson.instructor} · Room: {roomLink}
                </p>
              </div>
              {activeLesson.status === 'AI Agent Assigned' && (
                <Button size="sm" variant="cobalt" onClick={() => onOpenAiAgentPage(activeLesson.id)}>
                  Open AI Avatar Mode
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 bg-[#0F2544] text-white">
              <div className="md:col-span-8 p-6 min-h-[230px] flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#1E3A63]">
                <div className="flex items-center justify-between text-xs text-[#93C5FD]">
                  <span>{screenSharing ? 'Shared Screen · Code & Architecture' : 'Presentation Deck'}</span>
                  {recordingConsent && (
                    <span className="inline-flex items-center gap-1.5 text-[#FCA5A5]">
                      <Radio className="h-3.5 w-3.5" />
                      Recording with Consent
                    </span>
                  )}
                </div>

                <div className="my-4 rounded-xl bg-[#162C4A] p-5">
                  <p className="text-xs text-[#93C5FD]">Active Topic</p>
                  <p className="mt-1 font-display text-lg font-bold text-white">
                    {activeLesson.topic}
                  </p>
                  <p className="mt-2 text-xs text-[#CBD5E1]">
                    {activeLesson.objectives[0] || 'Interactive lecture & live student Q&A'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant={micOn ? 'secondary' : 'destructive'}
                    onClick={() => setMicOn((v) => !v)}
                  >
                    {micOn ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                    {micOn ? 'Mic On' : 'Muted'}
                  </Button>
                  <Button
                    size="sm"
                    variant={camOn ? 'secondary' : 'destructive'}
                    onClick={() => setCamOn((v) => !v)}
                  >
                    {camOn ? <Video className="h-3.5 w-3.5" /> : <VideoOff className="h-3.5 w-3.5" />}
                    {camOn ? 'Camera On' : 'Cam Off'}
                  </Button>
                  <Button
                    size="sm"
                    variant={screenSharing ? 'cobalt' : 'secondary'}
                    onClick={() => setScreenSharing((v) => !v)}
                  >
                    <MonitorUp className="h-3.5 w-3.5" />
                    {screenSharing ? 'Sharing Screen' : 'Share Screen'}
                  </Button>
                  <Button
                    size="sm"
                    variant={recordingConsent ? 'cobalt' : 'secondary'}
                    onClick={() => setRecordingConsent((v) => !v)}
                  >
                    {recordingConsent ? 'Recording Enabled' : 'Consent Record'}
                  </Button>
                </div>
              </div>

              <div className="md:col-span-4 p-5 flex flex-col justify-between bg-[#132948]">
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#93C5FD]">Host Feed</p>
                  <div className="flex items-center gap-3 rounded-xl bg-[#1E3A63] p-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1D4ED8] text-xs font-bold">
                      {activeLesson.instructorInitials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{activeLesson.instructor}</p>
                      <p className="text-[11px] text-[#CBD5E1]">42 participants connected</p>
                    </div>
                  </div>
                </div>

                <Button
                  variant={checkedIn[activeLesson.id] ? 'lime' : 'cobalt'}
                  className="w-full mt-4"
                  onClick={() =>
                    setCheckedIn((prev) => ({ ...prev, [activeLesson.id]: true }))
                  }
                >
                  <UserCheck className="h-4 w-4" />
                  {checkedIn[activeLesson.id] ? 'Attendance Recorded' : 'Mark Class Attendance'}
                </Button>
              </div>
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#0B192C]">
                Real-Time Classroom Chat &amp; Post-Class Summary
              </h2>
              <span className="text-xs text-[#5B6B82]">WebRTC / Socket.IO Channel</span>
            </div>
            <div className="max-h-44 overflow-y-auto space-y-2">
              {chatLog.map((m) => (
                <div key={m.id} className="rounded-xl bg-[#F4F7FB] px-3.5 py-2 text-xs">
                  <span className="font-semibold text-[#0F2544]">{m.sender}: </span>
                  <span className="text-[#334155]">{m.text}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendChat} className="flex gap-2">
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Send a live message or question to the classroom..."
                aria-label="Live classroom message"
              />
              <Button type="submit">
                <Send className="h-4 w-4" />
                Send
              </Button>
            </form>
          </Card>
        </div>
      </div>

      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Online Class</DialogTitle>
            <DialogDescription>
              Enrolled students will receive an automatic notification and secure room link.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSchedule} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#0B192C]">Course</label>
              <select
                value={newCourseId}
                onChange={(e) => setNewCourseId(e.target.value)}
                className="h-9 w-full rounded-xl border border-[#CBD5E1] px-3 text-xs bg-white"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#0B192C]">Lecture Topic</label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., POSIX Condition Variables & Semaphores"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#0B192C]">Time</label>
              <Input value={newTime} onChange={(e) => setNewTime(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setScheduleOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">
                <Calendar className="h-4 w-4" />
                Publish Schedule
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
