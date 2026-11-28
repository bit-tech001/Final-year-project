import React, { useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Download,
  Flame,
  Loader2,
  MessageSquare,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { Progress } from '@/src/components/ui/progress';
import { cn } from '@/src/lib/utils';
import {
  ACHIEVEMENT_BADGES,
  LEADERBOARD_ENTRIES,
  MOCK_INTERVIEW_QUESTIONS,
  SAMPLE_RESUME_TEXT,
  type CompanyDrive,
  type CourseItem,
} from '@/src/data/seedData';

interface ResumeAnalysisResult {
  atsScore: number;
  detectedSkills: string[];
  missingSkills: string[];
  improvements: string[];
  summary: string;
}

interface PlacementHubViewProps {
  currentCgpa: number;
  drives: CompanyDrive[];
  onToggleDriveApply: (id: string) => void;
}

export function PlacementHubView({
  currentCgpa,
  drives,
  onToggleDriveApply,
}: PlacementHubViewProps) {
  const [targetRole, setTargetRole] = useState('Full-Stack Software Engineer');
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME_TEXT);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeAnalysis, setResumeAnalysis] = useState<ResumeAnalysisResult | null>(null);
  const [placementError, setPlacementError] = useState<string | null>(null);

  // Resume Builder state
  const [rbName, setRbName] = useState('Ava Richardson');
  const [rbHeadline, setRbHeadline] = useState('B.Tech Computer Science · Systems & AI Engineering');
  const [rbSkills, setRbSkills] = useState('TypeScript, React, Next.js, Node.js, Python, PostgreSQL, Docker');
  const [rbProject, setRbProject] = useState(
    'Distributed Raft Key-Value Store (4,200 ops/sec) · University RAG Assistant'
  );

  // Mock Interview state
  const [activePromptIdx, setActivePromptIdx] = useState(0);
  const [interviewAnswer, setInterviewAnswer] = useState('');
  const [interviewFeedback, setInterviewFeedback] = useState<string | null>(null);
  const [interviewLoading, setInterviewLoading] = useState(false);

  // Aptitude quick check
  const [aptAnswers, setAptAnswers] = useState<Record<number, number>>({});

  async function handleAnalyzeResume(e: React.FormEvent) {
    e.preventDefault();
    setResumeLoading(true);
    setPlacementError(null);
    try {
      const res = await fetch('/api/ai/analyze-resume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, targetRole }),
      });
      const data = (await res.json()) as Partial<ResumeAnalysisResult> & { error?: string };
      if (!res.ok) {
        setPlacementError(data.error || 'Resume analysis failed.');
      } else if (data.atsScore !== undefined) {
        setResumeAnalysis(data as ResumeAnalysisResult);
      }
    } catch {
      setPlacementError('Network error reaching /api/ai/analyze-resume.');
    } finally {
      setResumeLoading(false);
    }
  }

  function handleSyncResumeBuilder() {
    const compiled = `${rbName} — ${rbHeadline}\nCGPA: ${currentCgpa.toFixed(2)} / 4.00\nSkills: ${rbSkills}\nProjects:\n- ${rbProject}`;
    setResumeText(compiled);
  }

  function handleDownloadResume() {
    const blob = new Blob([resumeText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rbName.replace(/\s+/g, '_')}_Resume.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleMockInterviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!interviewAnswer.trim()) return;
    setInterviewLoading(true);
    setPlacementError(null);
    const prompt = MOCK_INTERVIEW_QUESTIONS[activePromptIdx];
    try {
      const res = await fetch('/api/ai/mock-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roleTitle: targetRole,
          company: prompt.company,
          question: prompt.question,
          studentAnswer: interviewAnswer,
        }),
      });
      const data = (await res.json()) as { feedback?: string; error?: string };
      if (!res.ok) {
        setPlacementError(data.error || 'AI Mock Interview request failed.');
      } else {
        setInterviewFeedback(data.feedback || null);
      }
    } catch {
      setPlacementError('Network error reaching /api/ai/mock-interview.');
    } finally {
      setInterviewLoading(false);
    }
  }

  const activeInterviewPrompt = MOCK_INTERVIEW_QUESTIONS[activePromptIdx];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            Placement Preparation &amp; Career Hub
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Resume builder, AI ATS diagnostics, mock technical/HR interviews, company drives, and roadmap
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2544] tabular-nums">
          <Briefcase className="h-4 w-4 text-[#1D4ED8]" />
          <span>Verified CGPA: {currentCgpa.toFixed(2)}</span>
          <span aria-hidden="true" className="text-[#94A3B8]">·</span>
          <span className="text-[#5B6B82] font-medium">Readiness: 84%</span>
        </div>
      </div>

      {placementError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]"
        >
          <span>{placementError}</span>
          <button type="button" onClick={() => setPlacementError(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      <Tabs defaultValue="analyzer">
        <TabsList>
          <TabsTrigger value="analyzer">AI Resume Analyzer</TabsTrigger>
          <TabsTrigger value="builder">Resume Builder</TabsTrigger>
          <TabsTrigger value="interview">AI Mock Interview</TabsTrigger>
          <TabsTrigger value="drives">Company Drives &amp; Roadmap</TabsTrigger>
        </TabsList>

        {/* 1. AI Resume Analyzer */}
        <TabsContent value="analyzer">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-6 p-5">
              <form onSubmit={handleAnalyzeResume} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="target-role" className="text-xs font-semibold text-[#0B192C]">
                    Target Placement Role
                  </label>
                  <Input
                    id="target-role"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="resume-txt" className="text-xs font-semibold text-[#0B192C]">
                    Resume Content
                  </label>
                  <textarea
                    id="resume-txt"
                    rows={9}
                    value={resumeText}
                    onChange={(e) => setResumeText(e.target.value)}
                    className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={resumeLoading}>
                    {resumeLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-[#93C5FD]" />
                    )}
                    Analyze Resume with AI
                  </Button>
                  <Button type="button" variant="outline" onClick={handleDownloadResume}>
                    <Download className="h-4 w-4" />
                    Export Resume
                  </Button>
                </div>
              </form>
            </Card>

            <Card className="lg:col-span-6 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0B192C]">
                  Skill-Gap &amp; ATS Diagnostics
                </h2>
                <Award className="h-5 w-5 text-[#1D4ED8]" />
              </div>

              {resumeAnalysis ? (
                <div className="space-y-4 text-xs">
                  <div className="rounded-xl bg-[#DBEAFE] p-4 flex items-center justify-between">
                    <span className="font-semibold text-[#0F2544]">ATS Compatibility Indicator</span>
                    <span className="font-display text-2xl font-bold text-[#0F2544] tabular-nums">
                      {resumeAnalysis.atsScore}/100
                    </span>
                  </div>
                  <p className="text-[#475569] leading-relaxed">{resumeAnalysis.summary}</p>
                  <div>
                    <p className="font-semibold text-[#0B192C]">Detected Technical Skills</p>
                    <p className="mt-1 text-[#15803D]">{resumeAnalysis.detectedSkills.join(' · ')}</p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#0B192C]">Skill Gaps for Target Role</p>
                    <p className="mt-1 text-[#D97706]">{resumeAnalysis.missingSkills.join(' · ')}</p>
                  </div>
                  <ul className="space-y-1.5 list-disc pl-4 text-[#334155]">
                    {resumeAnalysis.improvements.map((imp, idx) => (
                      <li key={idx}>{imp}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="space-y-3 text-xs text-[#475569]">
                  <p>
                    Run AI diagnostics to inspect ATS score, missing role skills, and concrete bullet improvements.
                  </p>
                  <div className="rounded-xl bg-[#F4F7FB] p-4 space-y-2">
                    <p className="font-semibold text-[#0F2544]">Core Aptitude &amp; Systems Check</p>
                    <p>1. Operating Systems · Deadlocks, Mutex vs Semaphore, Virtual Memory</p>
                    <p>2. DBMS · B+ Trees, ACID Isolation Levels, Indexing Tradeoffs</p>
                    <p>3. System Design · Rate Limiter, Distributed Cache, Idempotent APIs</p>
                  </div>
                </div>
              )}
            </Card>
          </div>
        </TabsContent>

        {/* 2. Interactive Resume Builder */}
        <TabsContent value="builder">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-6 p-5 space-y-3.5">
              <h2 className="font-display text-base font-semibold text-[#0B192C]">
                Structured Resume Builder
              </h2>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#0B192C]">Full Name</label>
                <Input value={rbName} onChange={(e) => setRbName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#0B192C]">Academic Headline</label>
                <Input value={rbHeadline} onChange={(e) => setRbHeadline(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#0B192C]">Verified Technical Skills</label>
                <Input value={rbSkills} onChange={(e) => setRbSkills(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#0B192C]">Highlighted Projects</label>
                <textarea
                  rows={3}
                  value={rbProject}
                  onChange={(e) => setRbProject(e.target.value)}
                  className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSyncResumeBuilder}>Sync to ATS Analyzer</Button>
                <Button variant="outline" onClick={handleDownloadResume}>
                  <Download className="h-4 w-4" />
                  Download .TXT
                </Button>
              </div>
            </Card>

            <Card className="lg:col-span-6 p-6 bg-[#F8FAFC] space-y-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5B6B82]">
                Live Resume Preview
              </p>
              <div className="rounded-xl bg-white border border-[#E2E8F0] p-5 space-y-3 text-xs">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B192C]">{rbName}</h3>
                  <p className="text-[#1D4ED8] font-medium">
                    {rbHeadline} · CGPA {currentCgpa.toFixed(2)}/4.00
                  </p>
                </div>
                <div className="pt-2 border-t border-[#EEF2F7]">
                  <p className="font-semibold text-[#0F2544]">Technical Skills</p>
                  <p className="mt-1 text-[#475569]">{rbSkills}</p>
                </div>
                <div className="pt-2 border-t border-[#EEF2F7]">
                  <p className="font-semibold text-[#0F2544]">Featured Engineering Projects</p>
                  <p className="mt-1 text-[#475569] leading-relaxed">{rbProject}</p>
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* 3. AI Mock Interview & Aptitude */}
        <TabsContent value="interview">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <Card className="lg:col-span-7 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-[#0B192C]">
                  AI Technical &amp; HR Mock Interviewer
                </h2>
                <div className="flex gap-1.5">
                  {MOCK_INTERVIEW_QUESTIONS.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setActivePromptIdx(idx);
                        setInterviewFeedback(null);
                      }}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer',
                        activePromptIdx === idx
                          ? 'bg-[#0F2544] text-white'
                          : 'bg-[#EEF2F7] text-[#475569]'
                      )}
                    >
                      Q{idx + 1} · {q.company.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-4 space-y-1">
                <p className="text-[11px] font-semibold text-[#1D4ED8]">
                  {activeInterviewPrompt.company} · {activeInterviewPrompt.category}
                </p>
                <p className="text-sm font-semibold text-[#0B192C]">
                  {activeInterviewPrompt.question}
                </p>
              </div>

              <form onSubmit={handleMockInterviewSubmit} className="space-y-3">
                <textarea
                  rows={5}
                  value={interviewAnswer}
                  onChange={(e) => setInterviewAnswer(e.target.value)}
                  placeholder="Structure your spoken/written interview response (architecture, tradeoffs, STAR example)..."
                  className="w-full rounded-xl border border-[#CBD5E1] p-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
                />
                <Button type="submit" disabled={interviewLoading || !interviewAnswer.trim()}>
                  {interviewLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MessageSquare className="h-4 w-4" />
                  )}
                  Evaluate Answer with AI
                </Button>
              </form>

              {interviewFeedback && (
                <div className="rounded-xl bg-[#F4F7FB] border border-[#CBD5E1] p-4 text-xs text-[#0B192C] space-y-1">
                  <p className="font-semibold text-[#1D4ED8]">Interviewer Feedback</p>
                  <p className="leading-relaxed">{interviewFeedback}</p>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-5 p-5 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#0B192C]">
                Aptitude Quick Drill
              </h2>
              {[
                {
                  q: 'A sorted array of 1,024 elements takes at most how many binary search comparisons?',
                  opts: ['8', '11', '64'],
                  correct: 1,
                },
                {
                  q: 'Two fair dice are thrown. What is the probability their sum equals 7?',
                  opts: ['1/6', '1/12', '1/9'],
                  correct: 0,
                },
              ].map((item, idx) => (
                <div key={idx} className="rounded-xl border border-[#E2E8F0] p-3.5 space-y-2 text-xs">
                  <p className="font-semibold text-[#0B192C]">{item.q}</p>
                  <div className="flex flex-wrap gap-2">
                    {item.opts.map((opt, oIdx) => {
                      const picked = aptAnswers[idx] === oIdx;
                      const answered = aptAnswers[idx] !== undefined;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAptAnswers((p) => ({ ...p, [idx]: oIdx }))}
                          className={cn(
                            'rounded-lg border px-3 py-1 font-medium cursor-pointer',
                            !answered
                              ? 'border-[#CBD5E1] hover:bg-[#F4F7FB]'
                              : oIdx === item.correct
                              ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                              : picked
                              ? 'border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]'
                              : 'border-[#E2E8F0] text-[#64748B]'
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </TabsContent>

        {/* 4. Company Drives & Personalized Roadmap */}
        <TabsContent value="drives">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-4">
              {drives.map((drv) => {
                const cgpaOk = currentCgpa >= drv.minCgpa;
                return (
                  <Card key={drv.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-xs text-[#1D4ED8] font-semibold">
                        <span>{drv.company}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{drv.ctcOrStipend}</span>
                        <span aria-hidden="true">·</span>
                        <span>Deadline {drv.deadline}</span>
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0B192C]">{drv.roleTitle}</h3>
                      <p className="text-xs text-[#5B6B82]">
                        Focus: {drv.topics.join(' · ')} · Min CGPA {drv.minCgpa.toFixed(2)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant={drv.applied ? 'lime' : 'default'}
                      disabled={!cgpaOk}
                      onClick={() => onToggleDriveApply(drv.id)}
                    >
                      {!cgpaOk ? 'CGPA Ineligible' : drv.applied ? 'Applied' : 'Apply Drive'}
                    </Button>
                  </Card>
                );
              })}
            </div>

            <Card className="lg:col-span-5 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#0B192C]">
                  Personalized 4-Week Roadmap
                </h2>
                <Target className="h-4 w-4 text-[#1D4ED8]" />
              </div>
              {[
                { label: 'Week 1 · Arrays, Hash Maps & Two Pointers', pct: 100 },
                { label: 'Week 2 · Trees, Graphs & Shortest Paths', pct: 75 },
                { label: 'Week 3 · OS Concurrency & DBMS Internals', pct: 60 },
                { label: 'Week 4 · System Design & Mock Interviews', pct: 40 },
              ].map((step) => (
                <div key={step.label} className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-medium text-[#0B192C]">
                    <span>{step.label}</span>
                    <span className="tabular-nums text-[#1D4ED8]">{step.pct}%</span>
                  </div>
                  <Progress value={step.pct} indicatorClassName="bg-[#1D4ED8]" />
                </div>
              ))}
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

interface LeaderboardProgressViewProps {
  courses: CourseItem[];
}

export function LeaderboardProgressView({ courses }: LeaderboardProgressViewProps) {
  const [rankingWindow, setRankingWindow] = useState<'daily' | 'weekly' | 'monthly'>('weekly');

  const multiplier = rankingWindow === 'daily' ? 0.15 : rankingWindow === 'monthly' ? 3.2 : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            Leaderboard &amp; Student Progress
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Transparent gamification points kept strictly separate from academic grades and CGPA
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#EEF2F7] p-1">
          {(['daily', 'weekly', 'monthly'] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setRankingWindow(w)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium capitalize cursor-pointer',
                rankingWindow === w ? 'bg-[#0F2544] text-white' : 'text-[#5B6B82]'
              )}
            >
              {w === 'daily' ? 'Daily DSA' : w === 'weekly' ? 'Weekly Coding' : 'Monthly Performance'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#0B192C]">
                {rankingWindow === 'daily'
                  ? 'Daily DSA Streak Rankings'
                  : rankingWindow === 'weekly'
                  ? 'Weekly Coding Rankings'
                  : 'Monthly Overall Engagement'}
              </h2>
              <p className="text-xs text-[#5B6B82]">
                Scoring rule: +20 pts Easy · +40 pts Medium · +10 pts daily streak · Independent of CGPA
              </p>
            </div>
            <Trophy className="h-5 w-5 text-[#1D4ED8]" />
          </div>

          <div className="divide-y divide-[#EEF2F7]">
            {LEADERBOARD_ENTRIES.map((row) => (
              <div
                key={row.rank}
                className={cn(
                  'flex items-center justify-between gap-4 py-3 px-3 rounded-xl',
                  row.isSelf && 'bg-[#EFF6FF]'
                )}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="font-mono text-sm font-bold text-[#0F2544] w-6 tabular-nums">
                    #{row.rank}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#0B192C]">
                      {row.name} {row.isSelf ? '(You)' : ''}
                    </p>
                    <p className="text-xs text-[#5B6B82]">{row.dept}</p>
                  </div>
                </div>
                <div className="flex items-center gap-5 text-xs tabular-nums">
                  <span className="text-[#475569] hidden sm:inline">{row.solved} solved</span>
                  <span className="inline-flex items-center gap-1 text-[#D97706] font-semibold">
                    <Flame className="h-3.5 w-3.5" />
                    {row.streak}d
                  </span>
                  <span className="font-mono font-bold text-[#0F2544]">
                    {Math.round(row.points * multiplier)} pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="lg:col-span-5 space-y-5">
          <Card className="p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Course Completion Progress
            </h2>
            {courses.slice(0, 4).map((c) => (
              <div key={c.id} className="space-y-1 text-xs">
                <div className="flex justify-between font-medium text-[#0B192C]">
                  <span>
                    {c.code} · {c.title}
                  </span>
                  <span className="tabular-nums">{c.progress}%</span>
                </div>
                <Progress value={c.progress} indicatorClassName="bg-[#0F2544]" />
              </div>
            ))}
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Achievement Badges
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ACHIEVEMENT_BADGES.map((b) => (
                <div
                  key={b.id}
                  className={cn(
                    'rounded-xl border p-3 text-xs space-y-1',
                    b.earned
                      ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#0B192C]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]'
                  )}
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span>{b.title}</span>
                    {b.earned && <CheckCircle2 className="h-3.5 w-3.5 text-[#1D4ED8]" />}
                  </div>
                  <p className="text-[11px]">{b.detail}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
