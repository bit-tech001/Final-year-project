import React, { useMemo, useState } from 'react';
import {
  Send,
  Sparkles,
  FileText,
  Download,
  RotateCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { cn } from '@/src/lib/utils';
import { retrieveRelevantChunks, type DocumentChunk } from '@/src/lib/academics';
import type { CourseItem } from '@/src/data/seedData';

interface AiStudyStudioViewProps {
  courses: CourseItem[];
  chunks: DocumentChunk[];
  selectedCourseId: string;
  onSelectCourse: (id: string) => void;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  citations?: string[];
}

interface StudyPack {
  summaryBullets: string[];
  flashcards: Array<{ front: string; back: string }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

const DEFAULT_STUDY_PACK: StudyPack = {
  summaryBullets: [
    'Round-Robin scheduling assigns a fixed time quantum q; ~80% of CPU bursts should complete within one quantum to avoid excessive context switching.',
    'Multi-Level Feedback Queue (MLFQ) demotes CPU-bound processes while prioritizing interactive I/O workloads and prevents starvation with periodic boosts.',
    'TLB caching reduces effective memory access time from 200 ns to ~112 ns at a 98% hit ratio.',
  ],
  flashcards: [
    {
      front: 'What happens if the Round-Robin time quantum q is too small?',
      back: 'Context-switch overhead dominates CPU execution time, reducing overall system throughput.',
    },
    {
      front: 'How does MLFQ prevent starvation of long CPU-bound jobs?',
      back: 'By performing periodic priority boosts that move all jobs back into the highest-priority queue.',
    },
    {
      front: 'Why can Snapshot Isolation still exhibit write skew?',
      back: 'Two concurrent transactions can read overlapping rows and update disjoint rows without triggering a write-write conflict.',
    },
  ],
  quiz: [
    {
      question: 'Which property is preserved by MLFQ periodic priority boosts?',
      options: [
        'Zero page faults',
        'Starvation freedom for long-running jobs',
        'Elimination of TLB misses',
      ],
      correctIndex: 1,
      explanation: 'Priority boosts ensure low-priority CPU jobs eventually receive CPU slices.',
    },
    {
      question: 'What is the recommended overlap ratio when chunking documents for RAG?',
      options: ['0%', '10–20% (e.g., 15%)', '90%'],
      correctIndex: 1,
      explanation: 'A ~15% token overlap preserves sentence continuity across chunk boundaries.',
    },
  ],
};

export function AiStudyStudioView({
  courses,
  chunks,
  selectedCourseId,
  onSelectCourse,
}: AiStudyStudioViewProps) {
  const activeCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || courses[0],
    [courses, selectedCourseId]
  );

  const [language, setLanguage] = useState('English');
  const [question, setQuestion] = useState('');
  const [chatTurns, setChatTurns] = useState<ChatTurn[]>([
    {
      id: 'init-1',
      role: 'assistant',
      text: 'Select a course on the left and ask any question about uploaded PDFs or slides. I retrieve matching lecture chunks first and include page citations.',
      citations: ['Preemptive_Scheduling_MLFQ.pdf · p.14'],
    },
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Study pack state (Notes, Flashcards, Quiz)
  const [studyPack, setStudyPack] = useState<StudyPack>(DEFAULT_STUDY_PACK);
  const [packLoading, setPackLoading] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [masteredIndices, setMasteredIndices] = useState<number[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  const retrievedChunks = useMemo(() => {
    const query = question.trim() || activeCourse.title;
    return retrieveRelevantChunks(query, chunks, activeCourse.id, 3);
  }, [question, chunks, activeCourse]);

  async function handleAskSubmit(e: React.FormEvent, overridePrompt?: string) {
    e.preventDefault();
    const text = (overridePrompt ?? question).trim();
    if (!text || chatLoading) return;

    const matched = retrieveRelevantChunks(text, chunks, activeCourse.id, 3);
    const userTurn: ChatTurn = { id: `u-${Date.now()}`, role: 'user', text };
    setChatTurns((prev) => [...prev, userTurn]);
    setQuestion('');
    setApiError(null);
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: text,
          courseTitle: `${activeCourse.code} ${activeCourse.title}`,
          language,
          chunks: matched.map((c) => ({ source: c.source, page: c.page, content: c.content })),
          history: chatTurns.map((t) => ({ role: t.role, text: t.text })),
        }),
      });
      const data = (await res.json()) as { answer?: string; citations?: string[]; error?: string };
      if (!res.ok) {
        setApiError(data.error || 'Failed to get AI Study Assistant response.');
      } else {
        setChatTurns((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: data.answer || 'No answer returned.',
            citations: data.citations,
          },
        ]);
      }
    } catch {
      setApiError('Network error reaching /api/ai/chat.');
    } finally {
      setChatLoading(false);
    }
  }

  async function handleGenerateStudyPack() {
    setPackLoading(true);
    setApiError(null);
    const materialText = retrievedChunks.map((c) => `${c.topic}: ${c.content}`).join('\n');
    try {
      const res = await fetch('/api/ai/generate-study-pack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseTitle: `${activeCourse.code} ${activeCourse.title}`,
          topic: retrievedChunks[0]?.topic || activeCourse.title,
          materialText,
        }),
      });
      const data = (await res.json()) as Partial<StudyPack> & { error?: string };
      if (!res.ok) {
        setApiError(data.error || 'Failed to generate AI study pack.');
      } else if (data.summaryBullets && data.flashcards && data.quiz) {
        setStudyPack({
          summaryBullets: data.summaryBullets,
          flashcards: data.flashcards,
          quiz: data.quiz,
        });
        setCardIndex(0);
        setCardFlipped(false);
        setQuizAnswers({});
      }
    } catch {
      setApiError('Network error reaching /api/ai/generate-study-pack.');
    } finally {
      setPackLoading(false);
    }
  }

  function handleDownloadNotes() {
    const content = `# ${activeCourse.code}: ${activeCourse.title} — AI Revision Sheet\n\n## Key Takeaways\n${studyPack.summaryBullets
      .map((b) => `- ${b}`)
      .join('\n')}\n\n## Flashcards\n${studyPack.flashcards
      .map((f, i) => `${i + 1}. **Q:** ${f.front}\n   **A:** ${f.back}`)
      .join('\n')}\n`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCourse.code}_Revision_Notes.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const currentCard = studyPack.flashcards[cardIndex] || studyPack.flashcards[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">
            AI Study Studio
          </h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Retrieval-Augmented Q&amp;A, revision sheets, flashcards, quizzes, and concept maps
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select value={activeCourse.id} onValueChange={onSelectCourse}>
            <SelectTrigger className="w-64 sm:w-72">
              <span className="truncate">
                <SelectValue />
              </span>
            </SelectTrigger>
            <SelectContent>
              {courses.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.code} · {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="English">English</SelectItem>
              <SelectItem value="Spanish">Spanish</SelectItem>
              <SelectItem value="Hindi">Hindi</SelectItem>
              <SelectItem value="French">French</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-[#DC2626] mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">AI Service Notice</p>
            <p className="mt-0.5">{apiError}</p>
          </div>
          <button
            type="button"
            onClick={() => setApiError(null)}
            className="font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left RAG Grounding Context Rail */}
        <Card className="lg:col-span-4 h-fit">
          <CardHeader className="border-b border-[#F1F3F6]">
            <CardTitle className="text-sm">Retrieved Course Excerpts</CardTitle>
            <p className="text-xs text-[#6B7280]">
              Scoped to {activeCourse.code} · Semantic &amp; keyword match
            </p>
          </CardHeader>
          <CardContent className="pt-4 space-y-3">
            {retrievedChunks.map((chk) => (
              <div key={chk.id} className="rounded-xl bg-[#F8F9FA] p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#111827]">
                  <span className="flex items-center gap-1.5 truncate">
                    <FileText className="h-3.5 w-3.5 text-[#6B7280] shrink-0" />
                    <span className="truncate">{chk.source}</span>
                  </span>
                  <span className="text-[#6B7280] tabular-nums shrink-0">p.{chk.page}</span>
                </div>
                <p className="text-xs font-medium text-[#111827]">{chk.topic}</p>
                <p className="text-xs text-[#4B5563] leading-relaxed">{chk.content}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Main Studio Tabs */}
        <Card className="lg:col-span-8 p-5">
          <Tabs defaultValue="chat">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <TabsList>
                <TabsTrigger value="chat">RAG Chat</TabsTrigger>
                <TabsTrigger value="notes">Notes</TabsTrigger>
                <TabsTrigger value="flashcards">Flashcards</TabsTrigger>
                <TabsTrigger value="quiz">Practice Quiz</TabsTrigger>
                <TabsTrigger value="mindmap">Mind Map</TabsTrigger>
              </TabsList>

              <Button
                size="sm"
                variant="lime"
                onClick={handleGenerateStudyPack}
                disabled={packLoading}
              >
                {packLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Generate Study Pack
              </Button>
            </div>

            {/* 1. RAG Chat */}
            <TabsContent value="chat" className="space-y-4">
              <div className="h-96 overflow-y-auto space-y-3 pr-1">
                {chatTurns.map((turn) => (
                  <div
                    key={turn.id}
                    className={cn(
                      'rounded-2xl p-4 text-sm leading-relaxed',
                      turn.role === 'user'
                        ? 'ml-8 bg-[#0F2544] text-white'
                        : 'mr-8 bg-[#F4F7FB] text-[#0B192C]'
                    )}
                  >
                    <p className="whitespace-pre-wrap">{turn.text}</p>
                    {turn.citations && turn.citations.length > 0 && (
                      <p className="mt-2 pt-2 border-t border-black/10 text-[11px] font-medium text-[#6B7280]">
                        Sources: {turn.citations.join(' · ')}
                      </p>
                    )}
                  </div>
                ))}
                {chatLoading && (
                  <div className="mr-8 flex items-center gap-2 rounded-2xl bg-[#F6F7F9] p-4 text-xs text-[#6B7280]">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Synthesizing grounded explanation from {activeCourse.code} chunks...
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  `Explain ${retrievedChunks[0]?.topic || 'core concepts'} step by step`,
                  'Give me 2 exam-style questions from this material',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={(e) => handleAskSubmit(e, prompt)}
                    className="rounded-lg border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAskSubmit} className="flex items-center gap-2.5">
                <Input
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={`Ask a question grounded in ${activeCourse.code} materials...`}
                  aria-label="Ask AI Study Assistant"
                />
                <Button type="submit" disabled={chatLoading || !question.trim()}>
                  <Send className="h-4 w-4" />
                  Ask
                </Button>
              </form>
            </TabsContent>

            {/* 2. Revision Notes */}
            <TabsContent value="notes" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#111827]">
                  Structured Revision Sheet · {activeCourse.code}
                </h2>
                <Button size="sm" variant="outline" onClick={handleDownloadNotes}>
                  <Download className="h-3.5 w-3.5" />
                  Export Markdown
                </Button>
              </div>
              <ul className="space-y-2.5">
                {studyPack.summaryBullets.map((bullet, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-xl bg-[#F8F9FA] p-3.5 text-sm text-[#111827]"
                  >
                    <span className="font-mono text-xs font-semibold text-[#6B7280] mt-0.5 tabular-nums">
                      0{idx + 1}
                    </span>
                    <span className="leading-relaxed">{bullet}</span>
                  </li>
                ))}
              </ul>
            </TabsContent>

            {/* 3. Interactive Flashcards */}
            <TabsContent value="flashcards" className="space-y-4">
              <div className="flex items-center justify-between text-xs text-[#6B7280]">
                <span className="tabular-nums">
                  Card {cardIndex + 1} of {studyPack.flashcards.length}
                </span>
                <span className="tabular-nums font-medium text-[#15803D]">
                  {masteredIndices.length} mastered
                </span>
              </div>

              <button
                type="button"
                onClick={() => setCardFlipped((f) => !f)}
                className="flex min-h-[210px] w-full flex-col items-center justify-center rounded-2xl border border-[#CBD5E1] bg-[#EFF6FF] p-8 text-center transition-all duration-150 hover:bg-[#DBEAFE] cursor-pointer"
              >
                <span className="text-xs font-semibold text-[#6B7280]">
                  {cardFlipped ? 'Answer · Click to view prompt' : 'Prompt · Click to reveal answer'}
                </span>
                <p className="mt-3 font-display text-lg font-semibold text-[#111827] max-w-lg text-balance">
                  {cardFlipped ? currentCard.back : currentCard.front}
                </p>
              </button>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setCardFlipped(false);
                      setCardIndex((i) => (i - 1 + studyPack.flashcards.length) % studyPack.flashcards.length);
                    }}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setCardFlipped(false);
                      setCardIndex((i) => (i + 1) % studyPack.flashcards.length);
                    }}
                  >
                    Next
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setCardFlipped((f) => !f)}
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Flip
                  </Button>
                  <Button
                    size="sm"
                    variant="lime"
                    onClick={() => {
                      if (!masteredIndices.includes(cardIndex)) {
                        setMasteredIndices((prev) => [...prev, cardIndex]);
                      }
                      setCardFlipped(false);
                      setCardIndex((i) => (i + 1) % studyPack.flashcards.length);
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Mastered
                  </Button>
                </div>
              </div>
            </TabsContent>

            {/* 4. Practice Quiz */}
            <TabsContent value="quiz" className="space-y-4">
              {studyPack.quiz.map((q, qIdx) => {
                const chosen = quizAnswers[qIdx];
                return (
                  <div key={qIdx} className="rounded-2xl border border-[#ECEEF2] p-4 space-y-3">
                    <p className="text-sm font-semibold text-[#111827]">
                      {qIdx + 1}. {q.question}
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const isPicked = chosen === oIdx;
                        const isCorrect = oIdx === q.correctIndex;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                            className={cn(
                              'rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer',
                              chosen === undefined
                                ? 'border-[#E5E7EB] hover:bg-[#F9FAFB]'
                                : isCorrect
                                ? 'border-[#15803D] bg-[#DCFCE7] text-[#14532D]'
                                : isPicked
                                ? 'border-[#DC2626] bg-[#FEE2E2] text-[#991B1B]'
                                : 'border-[#E5E7EB] text-[#6B7280]'
                            )}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {chosen !== undefined && (
                      <p className="text-xs text-[#4B5563] bg-[#F8F9FA] rounded-lg px-3 py-2">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </TabsContent>

            {/* 5. Visual Mind Map */}
            <TabsContent value="mindmap">
              <div className="rounded-2xl bg-[#F8F9FA] p-4 overflow-x-auto">
                <svg viewBox="0 0 680 280" className="w-full min-w-[540px] h-64" role="img" aria-label="Course Concept Mind Map">
                  {/* Edges */}
                  <path d="M 340 140 C 260 140, 220 68, 150 68" stroke="#CBD5E1" strokeWidth="2" fill="none" />
                  <path d="M 340 140 C 260 140, 220 212, 150 212" stroke="#CBD5E1" strokeWidth="2" fill="none" />
                  <path d="M 340 140 C 420 140, 460 68, 530 68" stroke="#CBD5E1" strokeWidth="2" fill="none" />
                  <path d="M 340 140 C 420 140, 460 212, 530 212" stroke="#CBD5E1" strokeWidth="2" fill="none" />

                  {/* Root Node */}
                  <rect x="250" y="112" width="180" height="56" rx="14" fill="#0F2544" />
                  <text x="340" y="137" textAnchor="middle" fill="#93C5FD" fontSize="11" fontWeight="700">
                    {activeCourse.code}
                  </text>
                  <text x="340" y="154" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="600">
                    Core Concept Map
                  </text>

                  {/* Leaf Nodes */}
                  <rect x="20" y="38" width="170" height="58" rx="12" fill="#FDE6C4" />
                  <text x="105" y="63" textAnchor="middle" fill="#111827" fontSize="12" fontWeight="700">
                    Scheduling &amp; Latency
                  </text>
                  <text x="105" y="81" textAnchor="middle" fill="#4B5563" fontSize="10">
                    MLFQ · Quantum Sizing
                  </text>

                  <rect x="20" y="182" width="170" height="58" rx="12" fill="#EAD9FF" />
                  <text x="105" y="207" textAnchor="middle" fill="#111827" fontSize="12" fontWeight="700">
                    Memory Hierarchy
                  </text>
                  <text x="105" y="225" textAnchor="middle" fill="#4B5563" fontSize="10">
                    TLB · Paging · Belady
                  </text>

                  <rect x="490" y="38" width="170" height="58" rx="12" fill="#DCF899" />
                  <text x="575" y="63" textAnchor="middle" fill="#111827" fontSize="12" fontWeight="700">
                    Concurrency Safety
                  </text>
                  <text x="575" y="81" textAnchor="middle" fill="#4B5563" fontSize="10">
                    Banker · Snapshot Isolation
                  </text>

                  <rect x="490" y="182" width="170" height="58" rx="12" fill="#DCEEFF" />
                  <text x="575" y="207" textAnchor="middle" fill="#111827" fontSize="12" fontWeight="700">
                    RAG Retrieval Flow
                  </text>
                  <text x="575" y="225" textAnchor="middle" fill="#4B5563" fontSize="10">
                    Chunks · Vectors · Citations
                  </text>
                </svg>
              </div>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}
