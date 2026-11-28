import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  RotateCw,
  Sparkles,
} from 'lucide-react';
import { Card } from '@/src/components/ui/card';
import { Button } from '@/src/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { cn } from '@/src/lib/utils';
import type { CourseItem, CourseMaterial } from '@/src/data/seedData';

interface AiNotesVisualsViewProps {
  courses: CourseItem[];
  materials: CourseMaterial[];
  selectedCourseId: string;
  onSelectCourse: (id: string) => void;
}

export function AiNotesVisualsView({
  courses,
  materials,
  selectedCourseId,
  onSelectCourse,
}: AiNotesVisualsViewProps) {
  const activeCourse = useMemo(
    () => courses.find((c) => c.id === selectedCourseId) || courses[0],
    [courses, selectedCourseId]
  );

  const courseMaterials = useMemo(
    () => materials.filter((m) => m.courseId === activeCourse.id),
    [materials, activeCourse.id]
  );

  const [handwrittenMode, setHandwrittenMode] = useState(false);
  const [packLoading, setPackLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [bullets, setBullets] = useState<string[]>([
    'Process Lifecycle: Processes transition across New → Ready → Running → Waiting → Terminated states managed by kernel PCB queues.',
    'CPU Scheduling: Round-Robin limits response latency via time quantum q, while MLFQ dynamically prioritizes interactive I/O workloads.',
    'Last-Minute Formula: Effective Access Time (EAT) = α(TLB + Mem) + (1 − α)(TLB + 2·Mem).',
  ]);
  const [flashcards, setFlashcards] = useState([
    {
      front: 'What triggers a transition from Running to Waiting?',
      back: 'An I/O request or explicit wait/sleep system call issued by the process.',
    },
    {
      front: 'What is the key advantage of B+ Trees over B-Trees in databases?',
      back: 'All records/pointers reside in linked leaf nodes, accelerating sequential range scans.',
    },
  ]);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  async function handleRegenerateWithAi() {
    setPackLoading(true);
    setApiError(null);
    const matSummary = courseMaterials.map((m) => `${m.title}: ${m.summary}`).join('\n');
    try {
      const res = await fetch('/api/ai/generate-study-pack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseTitle: `${activeCourse.code} ${activeCourse.title}`,
          topic: courseMaterials[0]?.title || activeCourse.title,
          materialText: matSummary || activeCourse.description,
        }),
      });
      const data = (await res.json()) as {
        summaryBullets?: string[];
        flashcards?: Array<{ front: string; back: string }>;
        error?: string;
      };
      if (!res.ok) {
        setApiError(data.error || 'Failed to generate AI visual study notes.');
      } else {
        if (data.summaryBullets?.length) setBullets(data.summaryBullets);
        if (data.flashcards?.length) {
          setFlashcards(data.flashcards);
          setCardIdx(0);
          setFlipped(false);
        }
      }
    } catch {
      setApiError('Network error reaching /api/ai/generate-study-pack.');
    } finally {
      setPackLoading(false);
    }
  }

  function handleDownloadNotes() {
    const md = `# ${activeCourse.code} · ${activeCourse.title} — Revision Sheet\n\n${bullets
      .map((b, i) => `${i + 1}. ${b}`)
      .join('\n')}\n\n## Important Exam Questions\n- Explain time quantum tradeoffs in Round-Robin vs MLFQ.\n- Compare Snapshot Isolation write-skew prevention strategies.\n`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCourse.code}_Study_Notes.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const currentCard = flashcards[cardIdx % flashcards.length];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0B192C]">
            AI Notes &amp; Visual Learning Generator
          </h1>
          <p className="mt-1 text-sm text-[#5B6B82]">
            Convert course documents into revision notes, handwritten sheets, mind maps, flowcharts, and architecture diagrams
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

          <Button variant="outline" onClick={handleDownloadNotes}>
            <Download className="h-4 w-4" />
            Export Notes
          </Button>
          <Button onClick={handleRegenerateWithAi} disabled={packLoading}>
            {packLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 text-[#93C5FD]" />
            )}
            Generate with AI
          </Button>
        </div>
      </div>

      {apiError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]"
        >
          <span>{apiError}</span>
          <button type="button" onClick={() => setApiError(null)} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      <Card className="p-5 sm:p-6">
        <Tabs defaultValue="notes">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList>
              <TabsTrigger value="notes">Chapter &amp; Handwritten Notes</TabsTrigger>
              <TabsTrigger value="diagrams">Mind Map &amp; Lifecycle</TabsTrigger>
              <TabsTrigger value="architecture">Architecture Diagram</TabsTrigger>
              <TabsTrigger value="flashcards">Flashcards</TabsTrigger>
              <TabsTrigger value="exam-prep">Last-Minute Exam Sheet</TabsTrigger>
            </TabsList>
          </div>

          {/* 1. Chapter & Handwritten-Style Notes */}
          <TabsContent value="notes" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#5B6B82]">
                <FileText className="h-4 w-4 text-[#1D4ED8]" />
                <span>
                  Source: {courseMaterials[0]?.title || activeCourse.title} ({activeCourse.code})
                </span>
              </div>
              <Button
                size="sm"
                variant={handwrittenMode ? 'cobalt' : 'outline'}
                onClick={() => setHandwrittenMode((v) => !v)}
              >
                {handwrittenMode ? 'Handwritten Sheet: On' : 'Switch to Handwritten Style'}
              </Button>
            </div>

            <div
              className={cn(
                'rounded-2xl border p-6 space-y-3 transition-colors',
                handwrittenMode
                  ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#1E293B]'
                  : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0B192C]'
              )}
              style={
                handwrittenMode
                  ? {
                      backgroundImage:
                        'repeating-linear-gradient(transparent, transparent 31px, rgba(148,163,184,0.22) 32px)',
                      lineHeight: '32px',
                    }
                  : undefined
              }
            >
              <h2 className="font-display text-base font-bold">
                {activeCourse.code} · {activeCourse.title} — Concise Revision Notes
              </h2>
              <ul className="space-y-3 text-sm">
                {bullets.map((b, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#1D4ED8] mt-1 tabular-nums">
                      0{i + 1}.
                    </span>
                    <span className={handwrittenMode ? 'italic' : ''}>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </TabsContent>

          {/* 2. Mind Map & Process Lifecycle Flowchart */}
          <TabsContent value="diagrams" className="space-y-5">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 overflow-x-auto">
              <p className="text-xs font-semibold text-[#0F2544] mb-3">
                Process Lifecycle State Flowchart ({activeCourse.code})
              </p>
              <svg viewBox="0 0 760 170" className="w-full min-w-[600px] h-44" role="img" aria-label="Process Lifecycle Flowchart">
                <defs>
                  <marker id="arrowNavy" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                    <path d="M0,0 L8,4 L0,8 Z" fill="#0F2544" />
                  </marker>
                </defs>
                <rect x="16" y="54" width="110" height="46" rx="12" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="1.5" />
                <text x="71" y="82" textAnchor="middle" fill="#0F2544" fontSize="12" fontWeight="700">New</text>

                <line x1="126" y1="77" x2="176" y2="77" stroke="#0F2544" strokeWidth="1.8" markerEnd="url(#arrowNavy)" />

                <rect x="180" y="54" width="120" height="46" rx="12" fill="#0F2544" />
                <text x="240" y="82" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">Ready Queue</text>

                <line x1="300" y1="77" x2="352" y2="77" stroke="#0F2544" strokeWidth="1.8" markerEnd="url(#arrowNavy)" />

                <rect x="356" y="54" width="120" height="46" rx="12" fill="#1D4ED8" />
                <text x="416" y="82" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="700">Running (CPU)</text>

                <line x1="476" y1="77" x2="528" y2="77" stroke="#0F2544" strokeWidth="1.8" markerEnd="url(#arrowNavy)" />

                <rect x="532" y="54" width="120" height="46" rx="12" fill="#DCFCE7" stroke="#15803D" strokeWidth="1.5" />
                <text x="592" y="82" textAnchor="middle" fill="#14532D" fontSize="12" fontWeight="700">Terminated</text>

                {/* Preemption loop */}
                <path d="M 416 54 C 416 14, 240 14, 240 50" fill="none" stroke="#1D4ED8" strokeWidth="1.6" markerEnd="url(#arrowNavy)" />
                <text x="328" y="20" textAnchor="middle" fill="#1D4ED8" fontSize="10" fontWeight="600">Time Quantum Expired</text>

                {/* I/O Wait branch */}
                <rect x="356" y="120" width="120" height="38" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
                <text x="416" y="143" textAnchor="middle" fill="#78350F" fontSize="11" fontWeight="700">Waiting (I/O)</text>
                <line x1="416" y1="100" x2="416" y2="117" stroke="#0F2544" strokeWidth="1.5" markerEnd="url(#arrowNavy)" />
                <path d="M 356 139 L 240 139 L 240 104" fill="none" stroke="#0F2544" strokeWidth="1.5" markerEnd="url(#arrowNavy)" />
              </svg>
            </div>
          </TabsContent>

          {/* 3. Architecture Diagram */}
          <TabsContent value="architecture">
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 overflow-x-auto">
              <p className="text-xs font-semibold text-[#0F2544] mb-3">
                EduNexus RAG &amp; Vector Retrieval Architecture Diagram
              </p>
              <svg viewBox="0 0 760 190" className="w-full min-w-[600px] h-48" role="img" aria-label="RAG Architecture Diagram">
                {[
                  { x: 16, title: 'PDF / PPTX', sub: 'Faculty Upload', fill: '#E0ECFF', text: '#0F2544' },
                  { x: 168, title: 'Text Chunker', sub: '400-tok · 15% overlap', fill: '#0F2544', text: '#FFFFFF' },
                  { x: 320, title: 'Embeddings', sub: 'Vector Store Index', fill: '#1D4ED8', text: '#FFFFFF' },
                  { x: 472, title: 'Cosine Search', sub: 'Top-K Scoped Chunks', fill: '#EDE9FE', text: '#3B0764' },
                  { x: 624, title: 'LLM Synthesis', sub: 'Grounded + Cited', fill: '#DCFCE7', text: '#14532D' },
                ].map((box, idx) => (
                  <g key={box.title}>
                    <rect x={box.x} y="55" width="124" height="68" rx="14" fill={box.fill} />
                    <text x={box.x + 62} y="85" textAnchor="middle" fill={box.text} fontSize="12" fontWeight="700">
                      {box.title}
                    </text>
                    <text x={box.x + 62} y="104" textAnchor="middle" fill={box.text} opacity="0.85" fontSize="10">
                      {box.sub}
                    </text>
                    {idx < 4 && (
                      <line
                        x1={box.x + 124}
                        y1="89"
                        x2={box.x + 150}
                        y2="89"
                        stroke="#0F2544"
                        strokeWidth="2"
                      />
                    )}
                  </g>
                ))}
              </svg>
            </div>
          </TabsContent>

          {/* 4. Flashcards */}
          <TabsContent value="flashcards" className="space-y-4">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="flex min-h-[190px] w-full flex-col items-center justify-center rounded-2xl border border-[#CBD5E1] bg-[#EFF6FF] p-8 text-center cursor-pointer"
            >
              <span className="text-xs font-semibold text-[#1D4ED8]">
                {flipped ? 'Answer · Click to flip' : 'Prompt · Click to reveal'}
              </span>
              <p className="mt-2 font-display text-lg font-semibold text-[#0B192C] max-w-xl">
                {flipped ? currentCard.back : currentCard.front}
              </p>
            </button>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#5B6B82] tabular-nums">
                Card {(cardIdx % flashcards.length) + 1} of {flashcards.length}
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" onClick={() => setFlipped((f) => !f)}>
                  <RotateCw className="h-3.5 w-3.5" />
                  Flip
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setFlipped(false);
                    setCardIdx((i) => (i + 1) % flashcards.length);
                  }}
                >
                  Next Card
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* 5. Last-Minute Exam Prep Sheet */}
          <TabsContent value="exam-prep" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-[#E2E8F0] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#0B192C]">
                  High-Yield Short-Answer Questions
                </h3>
                <ul className="space-y-2 text-xs text-[#475569]">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                    Why does FIFO suffer from Belady&apos;s anomaly while LRU does not?
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                    Derive Effective Access Time when TLB hit ratio drops from 98% to 90%.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                    How does Serializable Snapshot Isolation prevent write skew?
                  </li>
                </ul>
              </div>
              <div className="rounded-2xl border border-[#E2E8F0] p-4 space-y-2.5">
                <h3 className="font-display text-sm font-bold text-[#0B192C]">
                  Interview &amp; Viva Quick Prompts
                </h3>
                <ul className="space-y-2 text-xs text-[#475569]">
                  <li>1. Compare Mutex vs Binary Semaphore ownership semantics.</li>
                  <li>2. Explain how priority inheritance resolves priority inversion.</li>
                  <li>3. Discuss HNSW index recall-vs-latency tradeoffs in RAG.</li>
                </ul>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}
