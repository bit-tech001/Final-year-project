import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Code2,
  Eraser,
  Flame,
  Lightbulb,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Terminal,
  XCircle,
  Zap,
} from 'lucide-react';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { Input } from '@/src/components/ui/input';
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
import {
  formatCustomTestPlaceholder,
  formatDurationClock,
  parseCustomTestArgs,
  type CodingExecutionResponse,
  type CodingLanguage,
  type CodingSubmissionRecord,
  type CodingTestCaseInput,
} from '@/src/lib/codingTypes';
import { CodeEditorPane } from '@/src/components/arena/CodeEditorPane';
import type { CodingContest, DsaProblem, UserRole } from '@/src/data/seedData';

interface CodingContestsViewProps {
  role: UserRole;
  problems: DsaProblem[];
  contests: CodingContest[];
  onToggleContestRegister: (id: string) => void;
  onAddProblem: (prob: DsaProblem) => void;
}

const LANGUAGES: CodingLanguage[] = ['JavaScript', 'Python', 'C++'];

export function CodingContestsView({
  role,
  problems,
  contests,
  onToggleContestRegister,
  onAddProblem,
}: CodingContestsViewProps) {
  const [selectedProblemId, setSelectedProblemId] = useState(problems[0].id);
  const activeProblem = useMemo(
    () => problems.find((p) => p.id === selectedProblemId) || problems[0],
    [problems, selectedProblemId]
  );

  const [language, setLanguage] = useState<CodingLanguage>('JavaScript');
  const [codeMap, setCodeMap] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const p of problems) {
      for (const lang of LANGUAGES) {
        initial[`${p.id}:${lang}`] =
          p.starterCodeByLang?.[lang] ?? p.starterCode ?? '';
      }
    }
    return initial;
  });

  const [leftPaneTab, setLeftPaneTab] = useState<'description' | 'hint' | 'submissions'>(
    'description'
  );
  const [consoleTab, setConsoleTab] = useState<'testcase' | 'result'>('testcase');
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [customMode, setCustomMode] = useState(false);
  const [customInputText, setCustomInputText] = useState<string>(() =>
    formatCustomTestPlaceholder(
      problems[0].signature,
      problems[0].testCases[0]?.args ?? []
    )
  );
  const [customParseError, setCustomParseError] = useState<string | null>(null);

  const [isExecuting, setIsExecuting] = useState(false);
  const [execMode, setExecMode] = useState<'run' | 'submit'>('run');
  const [executionResult, setExecutionResult] = useState<CodingExecutionResponse | null>(null);
  const [selectedResultCaseIdx, setSelectedResultCaseIdx] = useState(0);
  const [autoRunEnabled, setAutoRunEnabled] = useState(false);

  const [solvedIds, setSolvedIds] = useState<string[]>(['dsa-1']);
  const [submissions, setSubmissions] = useState<CodingSubmissionRecord[]>([
    {
      id: 'sub-1',
      problemId: 'dsa-1',
      problemTitle: '1. Two Sum Index Pair',
      language: 'JavaScript',
      verdict: 'Accepted',
      passedCount: 5,
      totalCount: 5,
      runtimeMs: 1.4,
      time: 'Today · 09:42 AM',
      code: problems[0]?.starterCode ?? '',
    },
  ]);

  const [hintText, setHintText] = useState<string | null>(null);
  const [hintLoading, setHintLoading] = useState(false);
  const [arenaError, setArenaError] = useState<string | null>(null);

  // Stopwatch timer
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  // Faculty Create Challenge Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTopic, setNewTopic] = useState('Arrays & Prefix Sum');
  const [newDiff, setNewDiff] = useState<DsaProblem['difficulty']>('Medium');

  const codeKey = `${activeProblem.id}:${language}`;
  const currentCode =
    codeMap[codeKey] ??
    activeProblem.starterCodeByLang?.[language] ??
    activeProblem.starterCode;

  function updateCurrentCode(nextCode: string) {
    setCodeMap((prev) => ({ ...prev, [codeKey]: nextCode }));
  }

  function handleSelectProblem(prob: DsaProblem) {
    setSelectedProblemId(prob.id);
    setExecutionResult(null);
    setSelectedCaseIdx(0);
    setSelectedResultCaseIdx(0);
    setCustomMode(false);
    setCustomParseError(null);
    setCustomInputText(
      formatCustomTestPlaceholder(prob.signature, prob.testCases[0]?.args ?? [])
    );
    setConsoleTab('testcase');
    setHintText(null);
    setArenaError(null);
  }

  function handleResetTemplate() {
    const template =
      activeProblem.starterCodeByLang?.[language] ?? activeProblem.starterCode;
    updateCurrentCode(template);
    setExecutionResult(null);
  }

  function handleClearToStub() {
    const stub =
      activeProblem.stubCodeByLang?.[language] ?? activeProblem.starterCode;
    updateCurrentCode(stub);
    setExecutionResult(null);
  }

  const runCodeAgainstSandbox = async (mode: 'run' | 'submit', silent = false) => {
    setArenaError(null);
    setCustomParseError(null);

    let testCasesPayload: CodingTestCaseInput[] = [];
    if (mode === 'run' && customMode) {
      const parsed = parseCustomTestArgs(customInputText, activeProblem.signature);
      if (!parsed.ok) {
        setCustomParseError(parsed.error);
        setConsoleTab('testcase');
        return;
      }
      testCasesPayload = [
        {
          label: 'Custom Case',
          args: parsed.args,
          hasExpected: false,
        },
      ];
    } else if (mode === 'submit') {
      const allCases = [
        ...activeProblem.testCases,
        ...(activeProblem.hiddenTestCases ?? []),
      ];
      testCasesPayload = allCases.map((tc) => ({
        label: tc.label,
        args: tc.args,
        expected: tc.expected,
        hasExpected: true,
      }));
    } else {
      testCasesPayload = activeProblem.testCases.map((tc) => ({
        label: tc.label,
        args: tc.args,
        expected: tc.expected,
        hasExpected: true,
      }));
    }

    setExecMode(mode);
    setIsExecuting(true);
    try {
      const res = await fetch('/api/code/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          code: currentCode,
          functionName: activeProblem.functionName,
          signature: activeProblem.signature,
          testCases: testCasesPayload,
        }),
      });
      const data = (await res.json()) as CodingExecutionResponse & { error?: string };
      if (!res.ok) {
        if (!silent) {
          setArenaError(data.error || 'Real-time execution service returned an error.');
        }
        return;
      }

      setExecutionResult(data);
      setSelectedResultCaseIdx(0);
      setConsoleTab('result');

      if (mode === 'submit') {
        if (data.verdict === 'Accepted') {
          setSolvedIds((prev) =>
            prev.includes(activeProblem.id) ? prev : [...prev, activeProblem.id]
          );
        }
        setSubmissions((prev) => [
          {
            id: `sub-${Date.now()}`,
            problemId: activeProblem.id,
            problemTitle: activeProblem.title,
            language,
            verdict: data.verdict,
            passedCount: data.passedCount,
            totalCount: data.totalCount,
            runtimeMs: data.totalRuntimeMs,
            time: 'Just now',
            code: currentCode,
          },
          ...prev,
        ]);
      }
    } catch {
      if (!silent) {
        setArenaError('Network error reaching real-time execution sandbox.');
      }
    } finally {
      setIsExecuting(false);
    }
  };

  // Optional debounced live Auto-Run while editing
  const autoRunRef = useRef(runCodeAgainstSandbox);
  autoRunRef.current = runCodeAgainstSandbox;
  const skipFirstAutoRun = useRef(true);

  useEffect(() => {
    if (!autoRunEnabled) {
      skipFirstAutoRun.current = true;
      return;
    }
    if (skipFirstAutoRun.current) {
      skipFirstAutoRun.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      void autoRunRef.current('run', true);
    }, 850);
    return () => window.clearTimeout(timer);
  }, [currentCode, language, activeProblem.id, autoRunEnabled]);

  async function handleGetHint() {
    setHintLoading(true);
    setArenaError(null);
    setLeftPaneTab('hint');
    try {
      const res = await fetch('/api/ai/dsa-hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemTitle: activeProblem.title,
          description: activeProblem.description,
          currentCode,
        }),
      });
      const data = (await res.json()) as { hint?: string; error?: string };
      if (!res.ok) {
        setArenaError(data.error || 'Could not fetch AI DSA hint.');
      } else {
        setHintText(data.hint || null);
      }
    } catch {
      setArenaError('Network error reaching /api/ai/dsa-hint.');
    } finally {
      setHintLoading(false);
    }
  }

  function handleCreateChallenge(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const newId = `dsa-${Date.now()}`;
    const jsStarter = `function solve(nums) {\n  return nums.reduce((a, b) => a + b, 0);\n}`;
    const pyStarter = `class Solution:\n    def solve(self, nums: list[int]) -> int:\n        return sum(nums)`;
    const cppStarter = `class Solution {\npublic:\n    int solve(vector<int>& nums) {\n        int total = 0;\n        for (int x : nums) total += x;\n        return total;\n    }\n};`;
    const newProblem: DsaProblem = {
      id: newId,
      title: `${problems.length + 1}. ${newTitle.trim()}`,
      difficulty: newDiff,
      topic: newTopic,
      acceptance: 'New',
      functionName: 'solve',
      description: `Faculty-authored challenge (${newTopic}): given an integer array nums, return the sum of all elements.`,
      examples: [
        { input: 'nums = [1, 2, 3]', output: '6' },
        { input: 'nums = [10, -2, 7]', output: '15' },
      ],
      constraints: ['1 <= nums.length <= 10^4', '-10^4 <= nums[i] <= 10^4'],
      signature: {
        params: [{ name: 'nums', type: 'int[]' }],
        returnType: 'int',
      },
      starterCode: jsStarter,
      starterCodeByLang: {
        JavaScript: jsStarter,
        Python: pyStarter,
        'C++': cppStarter,
      },
      stubCodeByLang: {
        JavaScript: `function solve(nums) {\n  return 0;\n}`,
        Python: `class Solution:\n    def solve(self, nums: list[int]) -> int:\n        return 0`,
        'C++': `class Solution {\npublic:\n    int solve(vector<int>& nums) {\n        return 0;\n    }\n};`,
      },
      testCases: [
        { label: 'Case 1', args: [[[1, 2, 3]][0]], expected: 6 },
        { label: 'Case 2', args: [[[10, -2, 7]][0]], expected: 15 },
      ],
      hiddenTestCases: [{ label: 'Single Element', args: [[42]], expected: 42 }],
    };
    onAddProblem(newProblem);
    setCodeMap((prev) => ({
      ...prev,
      [`${newId}:JavaScript`]: jsStarter,
      [`${newId}:Python`]: pyStarter,
      [`${newId}:C++`]: cppStarter,
    }));
    handleSelectProblem(newProblem);
    setNewTitle('');
    setCreateOpen(false);
  }

  const difficultyTextClass = (diff: DsaProblem['difficulty']) =>
    diff === 'Easy'
      ? 'text-[#15803D]'
      : diff === 'Medium'
      ? 'text-[#B45309]'
      : 'text-[#B91C1C]';

  const activeCase = activeProblem.testCases[selectedCaseIdx] || activeProblem.testCases[0];
  const activeResultCase =
    executionResult?.results[selectedResultCaseIdx] || executionResult?.results[0];
  const problemSubmissions = submissions.filter((s) => s.problemId === activeProblem.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            Coding Contests &amp; Real-Time IDE
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            LeetCode-style multi-language coding platform with live JavaScript, Python &amp; C++ execution
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2544] tabular-nums">
            <CheckCircle2 className="h-4 w-4 text-[#15803D]" />
            <span>
              {solvedIds.length} / {problems.length} Solved
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2544] tabular-nums">
            <Flame className="h-4 w-4 text-[#D97706]" />
            <span>19 Day Streak</span>
          </div>
          <button
            type="button"
            onClick={() => setTimerRunning((r) => !r)}
            title="Toggle practice stopwatch"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F2544] tabular-nums hover:bg-[#F8FAFC] cursor-pointer"
          >
            <Clock className={cn('h-3.5 w-3.5', timerRunning ? 'text-[#1D4ED8]' : 'text-[#64748B]')} />
            <span>{formatDurationClock(elapsedSec)}</span>
          </button>
          {role !== 'student' && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Coding Challenge
            </Button>
          )}
        </div>
      </div>

      {arenaError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]"
        >
          <span>{arenaError}</span>
          <button
            type="button"
            onClick={() => setArenaError(null)}
            className="underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <Tabs defaultValue="arena">
        <TabsList>
          <TabsTrigger value="arena">Real-Time Coding Arena</TabsTrigger>
          <TabsTrigger value="contests">Coding Contests</TabsTrigger>
          <TabsTrigger value="history">Submission History</TabsTrigger>
        </TabsList>

        <TabsContent value="arena" className="space-y-4">
          {/* Problem Selector Strip */}
          <div className="flex flex-wrap items-center gap-2">
            {problems.map((prob) => {
              const isSolved = solvedIds.includes(prob.id);
              const isActive = prob.id === activeProblem.id;
              return (
                <button
                  key={prob.id}
                  type="button"
                  onClick={() => handleSelectProblem(prob)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                    isActive
                      ? 'bg-[#0F2544] border-[#0F2544] text-white font-semibold'
                      : 'bg-white border-[#E2E8F0] text-[#0B192C] hover:border-[#94A3B8] hover:bg-[#F8FAFC]'
                  )}
                >
                  {isSolved ? (
                    <CheckCircle2
                      className={cn(
                        'h-3.5 w-3.5 shrink-0',
                        isActive ? 'text-[#86EFAC]' : 'text-[#15803D]'
                      )}
                    />
                  ) : (
                    <Code2
                      className={cn(
                        'h-3.5 w-3.5 shrink-0',
                        isActive ? 'text-[#93C5FD]' : 'text-[#64748B]'
                      )}
                    />
                  )}
                  <span>{prob.title}</span>
                  <span
                    className={cn(
                      'text-[11px]',
                      isActive ? 'text-[#CBD5E1]' : difficultyTextClass(prob.difficulty)
                    )}
                  >
                    {prob.difficulty}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Split-Pane LeetCode IDE */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            {/* Left Pane: Problem Description, Hints & Submissions */}
            <Card className="xl:col-span-5 p-5 space-y-4">
              <div className="flex items-center gap-1 border-b border-[#E2E8F0] pb-3">
                {(
                  [
                    { id: 'description', label: 'Description' },
                    { id: 'hint', label: 'AI Hint' },
                    {
                      id: 'submissions',
                      label: `Submissions (${problemSubmissions.length})`,
                    },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLeftPaneTab(t.id)}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      leftPaneTab === t.id
                        ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'text-[#5B6B82] hover:text-[#0B192C] hover:bg-[#F8FAFC]'
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {leftPaneTab === 'description' && (
                <div className="space-y-4">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-bold text-[#0B192C]">
                        {activeProblem.title}
                      </h2>
                      {solvedIds.includes(activeProblem.id) && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Solved
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                      <span className={cn('font-semibold', difficultyTextClass(activeProblem.difficulty))}>
                        {activeProblem.difficulty}
                      </span>
                      <span className="text-[#94A3B8]">·</span>
                      <span className="text-[#475569] font-medium">{activeProblem.topic}</span>
                      <span className="text-[#94A3B8]">·</span>
                      <span className="text-[#5B6B82] tabular-nums">
                        {activeProblem.acceptance} Acceptance
                      </span>
                    </div>
                  </div>

                  <p className="text-[13px] leading-relaxed text-[#334155]">
                    {activeProblem.description}
                  </p>

                  <div className="space-y-3">
                    {activeProblem.examples.map((ex, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs space-y-1.5"
                      >
                        <p className="font-semibold text-[#0B192C]">Example {idx + 1}</p>
                        <p className="font-mono text-[#334155]">
                          <span className="font-semibold text-[#0B192C]">Input: </span>
                          {ex.input}
                        </p>
                        <p className="font-mono text-[#334155]">
                          <span className="font-semibold text-[#0B192C]">Output: </span>
                          {ex.output}
                        </p>
                        {ex.explanation && (
                          <p className="text-[#5B6B82]">
                            <span className="font-semibold text-[#334155]">Explanation: </span>
                            {ex.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-semibold text-[#0B192C]">Constraints</p>
                    <ul className="space-y-1 text-xs font-mono text-[#475569] list-disc pl-5">
                      {activeProblem.constraints.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {leftPaneTab === 'hint' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
                    <p className="text-xs font-semibold text-[#0B192C]">
                      Socratic Complexity Coach
                    </p>
                    <p className="text-xs leading-relaxed text-[#5B6B82]">
                      Request an algorithmic hint tailored to your current {language} code without spoiling the full solution.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={handleGetHint}
                      disabled={hintLoading}
                    >
                      {hintLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8]" />
                      )}
                      {hintText ? 'Refresh AI Hint' : 'Generate AI Hint'}
                    </Button>
                  </div>

                  {hintText && (
                    <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-4 text-xs text-[#0B192C] space-y-1.5">
                      <p className="font-semibold flex items-center gap-1.5 text-[#1D4ED8]">
                        <Lightbulb className="h-3.5 w-3.5" />
                        AI Socratic Hint
                      </p>
                      <p className="leading-relaxed">{hintText}</p>
                    </div>
                  )}
                </div>
              )}

              {leftPaneTab === 'submissions' && (
                <div className="space-y-2.5">
                  {problemSubmissions.length === 0 ? (
                    <p className="text-xs text-[#5B6B82] py-6 text-center">
                      No submissions yet for this problem. Click Submit to evaluate against hidden test cases.
                    </p>
                  ) : (
                    problemSubmissions.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p
                            className={cn(
                              'font-semibold',
                              sub.verdict === 'Accepted' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            )}
                          >
                            {sub.verdict} ({sub.passedCount}/{sub.totalCount})
                          </p>
                          <p className="text-[#5B6B82] mt-0.5 tabular-nums">
                            {sub.language} · {sub.runtimeMs} ms · {sub.time}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setLanguage(sub.language);
                            setCodeMap((prev) => ({
                              ...prev,
                              [`${sub.problemId}:${sub.language}`]: sub.code,
                            }));
                          }}
                        >
                          Load
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </Card>

            {/* Right Pane: Real-Time Editor + Testcase / Execution Console */}
            <Card className="xl:col-span-7 p-5 space-y-4">
              {/* Top Editor Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Select
                    value={language}
                    onValueChange={(v) => {
                      setLanguage(v as CodingLanguage);
                      setExecutionResult(null);
                    }}
                  >
                    <SelectTrigger className="w-32" aria-label="Programming language">
                      <span className="truncate">
                        <SelectValue />
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="JavaScript">JavaScript</SelectItem>
                      <SelectItem value="Python">Python 3</SelectItem>
                      <SelectItem value="C++">C++ 17</SelectItem>
                    </SelectContent>
                  </Select>

                  <button
                    type="button"
                    onClick={() => setAutoRunEnabled((prev) => !prev)}
                    aria-pressed={autoRunEnabled}
                    title="Auto-run tests as you type"
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-xl border px-2.5 h-9 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                      autoRunEnabled
                        ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                    )}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>Auto-Run</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleClearToStub}
                    title="Clear to empty LeetCode stub"
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    Stub
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleResetTemplate}
                    title="Reset starter template"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void runCodeAgainstSandbox('run')}
                    disabled={isExecuting}
                  >
                    {isExecuting && execMode === 'run' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Play className="h-3.5 w-3.5 text-[#0F2544]" />
                    )}
                    Run
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => void runCodeAgainstSandbox('submit')}
                    disabled={isExecuting}
                  >
                    {isExecuting && execMode === 'submit' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Send className="h-3.5 w-3.5" />
                    )}
                    Submit
                  </Button>
                </div>
              </div>

              {/* Line-Numbered Code Editor */}
              <CodeEditorPane
                value={currentCode}
                onChange={updateCurrentCode}
                onRunShortcut={() => void runCodeAgainstSandbox('run')}
                onSubmitShortcut={() => void runCodeAgainstSandbox('submit')}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                <span>
                  Shortcuts: <span className="font-mono text-[#0F2544]">Ctrl/Cmd + Enter</span> to Run ·{' '}
                  <span className="font-mono text-[#0F2544]">Tab</span> indents 2 spaces
                </span>
                <span className="font-mono">
                  Target: {activeProblem.functionName}(
                  {activeProblem.signature.params.map((p) => p.name).join(', ')})
                </span>
              </div>

              {/* Bottom Execution Console Panel */}
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-4 py-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setConsoleTab('testcase')}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer transition-colors',
                        consoleTab === 'testcase'
                          ? 'bg-[#0F2544] text-white'
                          : 'text-[#5B6B82] hover:bg-[#F1F5F9]'
                      )}
                    >
                      <Terminal className="h-3.5 w-3.5" />
                      Testcase
                    </button>
                    <button
                      type="button"
                      onClick={() => setConsoleTab('result')}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer transition-colors',
                        consoleTab === 'result'
                          ? 'bg-[#0F2544] text-white'
                          : 'text-[#5B6B82] hover:bg-[#F1F5F9]'
                      )}
                    >
                      Test Result
                      {executionResult && (
                        <span
                          className={cn(
                            'ml-1 inline-block h-2 w-2 rounded-full',
                            executionResult.verdict === 'Accepted' ||
                              executionResult.verdict === 'Executed'
                              ? 'bg-[#22C55E]'
                              : 'bg-[#EF4444]'
                          )}
                        />
                      )}
                    </button>
                  </div>

                  {consoleTab === 'testcase' && (
                    <button
                      type="button"
                      onClick={() => {
                        setCustomMode((m) => !m);
                        setCustomParseError(null);
                      }}
                      className={cn(
                        'text-xs font-semibold cursor-pointer transition-colors',
                        customMode
                          ? 'text-[#1D4ED8] underline'
                          : 'text-[#475569] hover:text-[#0B192C]'
                      )}
                    >
                      {customMode ? 'Use Sample Testcases' : '+ Custom Input'}
                    </button>
                  )}
                </div>

                <div className="p-4">
                  {consoleTab === 'testcase' && !customMode && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {activeProblem.testCases.map((tc, idx) => (
                          <button
                            key={tc.label}
                            type="button"
                            onClick={() => setSelectedCaseIdx(idx)}
                            className={cn(
                              'rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors border',
                              selectedCaseIdx === idx
                                ? 'bg-white border-[#0F2544] text-[#0B192C]'
                                : 'bg-[#EEF2F7] border-transparent text-[#5B6B82] hover:text-[#0B192C]'
                            )}
                          >
                            {tc.label}
                          </button>
                        ))}
                      </div>

                      {activeCase && (
                        <div className="space-y-2">
                          {activeProblem.signature.params.map((param, pIdx) => (
                            <div
                              key={param.name}
                              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2"
                            >
                              <p className="text-[11px] font-semibold text-[#64748B]">
                                {param.name} =
                              </p>
                              <p className="mt-0.5 font-mono text-xs text-[#0B192C]">
                                {JSON.stringify(activeCase.args[pIdx])}
                              </p>
                            </div>
                          ))}
                          <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
                            <p className="text-[11px] font-semibold text-[#64748B]">
                              Expected Output =
                            </p>
                            <p className="mt-0.5 font-mono text-xs text-[#0B192C]">
                              {JSON.stringify(activeCase.expected)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {consoleTab === 'testcase' && customMode && (
                    <div className="space-y-2.5">
                      <p className="text-xs text-[#475569]">
                        Enter one JSON line per parameter (
                        <span className="font-mono text-[#0B192C]">
                          {activeProblem.signature.params.map((p) => p.name).join(', ')}
                        </span>
                        ) and click <span className="font-semibold">Run</span>.
                      </p>
                      <textarea
                        aria-label="Custom testcase input"
                        rows={Math.max(2, activeProblem.signature.params.length + 1)}
                        value={customInputText}
                        onChange={(e) => {
                          setCustomInputText(e.target.value);
                          setCustomParseError(null);
                        }}
                        spellCheck={false}
                        className="w-full rounded-lg border border-[#CBD5E1] bg-white p-3 font-mono text-xs text-[#0B192C] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                      {customParseError && (
                        <p className="text-xs font-medium text-[#B91C1C]">
                          {customParseError}
                        </p>
                      )}
                    </div>
                  )}

                  {consoleTab === 'result' && (
                    <div>
                      {isExecuting ? (
                        <div className="flex items-center gap-2.5 py-6 justify-center text-xs font-medium text-[#475569]">
                          <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" />
                          <span>
                            Compiling &amp; executing {language} in isolated sandbox...
                          </span>
                        </div>
                      ) : !executionResult ? (
                        <p className="py-6 text-center text-xs text-[#64748B]">
                          Click <span className="font-semibold text-[#0B192C]">Run</span> or{' '}
                          <span className="font-semibold text-[#0B192C]">Submit</span> to execute your code in real time.
                        </p>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              {executionResult.verdict === 'Accepted' ||
                              executionResult.verdict === 'Executed' ? (
                                <CheckCircle2 className="h-5 w-5 text-[#15803D]" />
                              ) : (
                                <XCircle className="h-5 w-5 text-[#B91C1C]" />
                              )}
                              <span
                                className={cn(
                                  'font-display text-base font-bold',
                                  executionResult.verdict === 'Accepted' ||
                                    executionResult.verdict === 'Executed'
                                    ? 'text-[#15803D]'
                                    : 'text-[#B91C1C]'
                                )}
                              >
                                {executionResult.verdict}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 text-xs text-[#475569] tabular-nums">
                              <span>
                                {executionResult.passedCount}/{executionResult.totalCount}{' '}
                                {executionResult.verdict === 'Executed' ? 'ran' : 'passed'}
                              </span>
                              <span>·</span>
                              <span className="font-semibold text-[#0B192C]">
                                Runtime: {executionResult.totalRuntimeMs} ms
                              </span>
                            </div>
                          </div>

                          {executionResult.compileError ? (
                            <pre className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 font-mono text-[11.5px] leading-relaxed text-[#991B1B] overflow-x-auto whitespace-pre-wrap">
                              {executionResult.compileError}
                            </pre>
                          ) : (
                            <>
                              <div className="flex flex-wrap items-center gap-2">
                                {executionResult.results.map((res, idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setSelectedResultCaseIdx(idx)}
                                    className={cn(
                                      'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer border transition-colors',
                                      selectedResultCaseIdx === idx
                                        ? 'border-[#0F2544] bg-white text-[#0B192C]'
                                        : 'border-transparent bg-[#EEF2F7] text-[#475569]'
                                    )}
                                  >
                                    {res.passed ? (
                                      <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
                                    ) : (
                                      <XCircle className="h-3.5 w-3.5 text-[#B91C1C]" />
                                    )}
                                    <span>{res.label}</span>
                                  </button>
                                ))}
                              </div>

                              {activeResultCase && (
                                <div className="space-y-2 text-xs">
                                  <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
                                    <p className="text-[11px] font-semibold text-[#64748B]">
                                      Input ({activeResultCase.runtimeMs} ms)
                                    </p>
                                    <p className="mt-0.5 font-mono text-[#0B192C]">
                                      {activeResultCase.inputDisplay}
                                    </p>
                                  </div>

                                  {activeResultCase.stdout && (
                                    <div className="rounded-lg border border-[#E2E8F0] bg-[#0B192C] px-3 py-2">
                                      <p className="text-[11px] font-semibold text-[#94A3B8]">
                                        Stdout
                                      </p>
                                      <pre className="mt-0.5 font-mono text-xs text-[#F8FAFC] whitespace-pre-wrap">
                                        {activeResultCase.stdout}
                                      </pre>
                                    </div>
                                  )}

                                  {activeResultCase.error && (
                                    <pre className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 font-mono text-[11.5px] text-[#991B1B] whitespace-pre-wrap">
                                      {activeResultCase.error}
                                    </pre>
                                  )}

                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div
                                      className={cn(
                                        'rounded-lg border px-3 py-2',
                                        activeResultCase.passed
                                          ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                                          : 'border-[#FECACA] bg-[#FEF2F2]'
                                      )}
                                    >
                                      <p className="text-[11px] font-semibold text-[#64748B]">
                                        Output
                                      </p>
                                      <p className="mt-0.5 font-mono font-semibold text-[#0B192C]">
                                        {activeResultCase.actual}
                                      </p>
                                    </div>
                                    <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2">
                                      <p className="text-[11px] font-semibold text-[#64748B]">
                                        Expected
                                      </p>
                                      <p className="mt-0.5 font-mono font-semibold text-[#0B192C]">
                                        {activeResultCase.expected}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="contests">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {contests.map((cnt) => (
              <Card key={cnt.id} className="p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-[#1D4ED8]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {cnt.window}
                    </span>
                    <span>{cnt.status}</span>
                  </div>
                  <h2 className="mt-2 font-display text-base font-bold text-[#0B192C]">
                    {cnt.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#5B6B82] tabular-nums">
                    {cnt.durationMin} min · {cnt.problemsCount} problems · {cnt.participants}{' '}
                    registered
                  </p>
                </div>
                <div className="flex justify-end pt-3 border-t border-[#EEF2F7]">
                  <Button
                    size="sm"
                    variant={cnt.registered ? 'lime' : 'default'}
                    onClick={() => onToggleContestRegister(cnt.id)}
                  >
                    {cnt.registered ? 'Registered' : 'Register for Contest'}
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card className="p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[#0B192C]">
              Recent Code Submissions
            </h2>
            <div className="divide-y divide-[#EEF2F7]">
              {submissions.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between py-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#0B192C]">{sub.problemTitle}</p>
                    <p className="text-[#5B6B82]">
                      {sub.language} · {sub.runtimeMs} ms
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={cn(
                        'font-semibold',
                        sub.verdict === 'Accepted' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      )}
                    >
                      {sub.verdict} ({sub.passedCount}/{sub.totalCount})
                    </p>
                    <p className="text-[#5B6B82]">{sub.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Faculty Coding Challenge</DialogTitle>
            <DialogDescription>
              Add a problem to the multi-language DSA Practice &amp; Contest bank.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateChallenge} className="mt-4 space-y-3">
            <Input
              placeholder="Problem title (e.g., Subarray Sum Equals K)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="Topic"
              />
              <select
                value={newDiff}
                onChange={(e) => setNewDiff(e.target.value as DsaProblem['difficulty'])}
                className="h-9 rounded-xl border border-[#CBD5E1] px-3 text-xs bg-white"
              >
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Publish Challenge</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
