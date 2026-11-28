export interface CourseGradeInput {
  id: string;
  code: string;
  title: string;
  credits: number;
  gradePoints: number; // 0.0 to 4.0 (or 0 to 10 normalized; we use 4.0 scale with display helper)
  internalScore: number; // 0 - 100
  attendancePct: number; // 0 - 100
}

export type GpaModelType = 'linear' | 'random_forest' | 'gradient_boosting';

export interface GpaPredictionInput {
  priorSemesters: number[]; // e.g. [3.52, 3.64, 3.71]
  currentCourses: CourseGradeInput[];
  weeklyStudyHours: number;
  modelType?: GpaModelType;
}

export interface GpaPredictionResult {
  estimatedGpa: number;
  lowBound: number;
  highBound: number;
  trendSlope: number;
  modelLabel: string;
  weakestCourses: Array<{ code: string; title: string; reason: string; suggestedFocus: string }>;
  confidenceNote: string;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function calculateSemesterGpa(courses: Array<{ credits: number; gradePoints: number }>): number {
  const valid = courses.filter((c) => c.credits > 0);
  if (valid.length === 0) return 0;
  const totalCredits = valid.reduce((sum, c) => sum + c.credits, 0);
  const weighted = valid.reduce((sum, c) => sum + c.credits * clamp(c.gradePoints, 0, 4), 0);
  return round2(weighted / totalCredits);
}

export function calculateCgpa(
  priorSemesters: Array<{ credits: number; gpa: number }>,
  currentCourses: Array<{ credits: number; gradePoints: number }>
): number {
  const currentCredits = currentCourses.reduce((s, c) => s + Math.max(0, c.credits), 0);
  const currentPoints = currentCourses.reduce(
    (s, c) => s + Math.max(0, c.credits) * clamp(c.gradePoints, 0, 4),
    0
  );

  const priorCredits = priorSemesters.reduce((s, sem) => s + Math.max(0, sem.credits), 0);
  const priorPoints = priorSemesters.reduce(
    (s, sem) => s + Math.max(0, sem.credits) * clamp(sem.gpa, 0, 4),
    0
  );

  const totalCredits = priorCredits + currentCredits;
  if (totalCredits === 0) return 0;
  return round2((priorPoints + currentPoints) / totalCredits);
}

/**
 * Deterministic academic regression predictor (0.00 - 4.00 scale).
 * Supports Linear Regression, Random Forest Regression (tree-bucketed ensemble),
 * and Gradient Boosting Regression (residual-adjusted projection).
 */
export function predictFutureGpa(input: GpaPredictionInput): GpaPredictionResult {
  const { priorSemesters, currentCourses, weeklyStudyHours, modelType = 'linear' } = input;

  let trendSlope = 0;
  let trendProjection = 3.4;

  if (priorSemesters.length >= 2) {
    const n = priorSemesters.length;
    const meanX = (n - 1) / 2;
    const meanY = priorSemesters.reduce((a, b) => a + b, 0) / n;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (i - meanX) * (priorSemesters[i] - meanY);
      den += (i - meanX) * (i - meanX);
    }
    trendSlope = den > 0 ? num / den : 0;
    trendProjection = clamp(meanY + trendSlope * (n - meanX), 0, 4);
  } else if (priorSemesters.length === 1) {
    trendProjection = clamp(priorSemesters[0], 0, 4);
  }

  const totalCredits = currentCourses.reduce((s, c) => s + Math.max(0, c.credits), 0);
  const avgInternal =
    totalCredits > 0
      ? currentCourses.reduce((s, c) => s + c.internalScore * c.credits, 0) / totalCredits
      : 80;
  const avgAttendance =
    totalCredits > 0
      ? currentCourses.reduce((s, c) => s + c.attendancePct * c.credits, 0) / totalCredits
      : 85;

  const internalGpaSignal = clamp((avgInternal - 40) / 15, 0, 4);
  const attendanceModifier = avgAttendance < 75 ? -0.18 : avgAttendance >= 90 ? 0.08 : 0;
  const studyModifier = clamp((weeklyStudyHours - 20) * 0.012, -0.15, 0.16);

  let blended = clamp(
    trendProjection * 0.42 + internalGpaSignal * 0.58 + attendanceModifier + studyModifier,
    0,
    4
  );
  let modelLabel = 'Linear Regression';
  let spread = priorSemesters.length >= 3 ? 0.14 : 0.22;

  if (modelType === 'random_forest') {
    modelLabel = 'Random Forest Regression';
    // Tree-bucketed smoothing across attendance & internal strata
    const treeLeaf =
      avgInternal >= 88 && avgAttendance >= 85
        ? 3.82
        : avgInternal >= 78 && avgAttendance >= 75
        ? 3.52
        : 3.12;
    blended = clamp(blended * 0.65 + treeLeaf * 0.35, 0, 4);
    spread = 0.12;
  } else if (modelType === 'gradient_boosting') {
    modelLabel = 'Gradient Boosting Regression';
    const residualStep = clamp((internalGpaSignal - trendProjection) * 0.22, -0.18, 0.18);
    blended = clamp(blended + residualStep + (weeklyStudyHours >= 28 ? 0.05 : 0), 0, 4);
    spread = 0.11;
  }

  const estimatedGpa = round2(blended);
  const lowBound = round2(clamp(estimatedGpa - spread, 0, 4));
  const highBound = round2(clamp(estimatedGpa + spread, 0, 4));

  const weakestCourses = currentCourses
    .filter((c) => c.internalScore < 80 || c.attendancePct < 78)
    .sort((a, b) => a.internalScore - b.internalScore)
    .slice(0, 3)
    .map((c) => {
      const reasons: string[] = [];
      if (c.internalScore < 80) reasons.push(`Internal score ${c.internalScore}%`);
      if (c.attendancePct < 78) reasons.push(`Attendance ${c.attendancePct}%`);
      return {
        code: c.code,
        title: c.title,
        reason: reasons.join(' · '),
        suggestedFocus:
          c.attendancePct < 75
            ? 'Prioritize upcoming live classes to clear the 75% eligibility threshold.'
            : 'Complete 2 targeted practice quizzes and review unit summaries before finals.',
      };
    });

  return {
    estimatedGpa,
    lowBound,
    highBound,
    trendSlope: round2(trendSlope),
    modelLabel,
    weakestCourses,
    confidenceNote: `${modelLabel} estimate combining historical GPA trend, internal assessments, attendance, and study hours. Not a guaranteed final grade.`,
  };
}

export function deterministicShuffle<T>(items: T[], seed = 42): T[] {
  const arr = [...items];
  let state = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    state = (state * 1664525 + 1013904223) % 4294967296;
    const j = state % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function checkEventEligibility(minAttendancePct: number, studentAttendancePct: number): boolean {
  return studentAttendancePct >= minAttendancePct;
}

export interface ExamQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  marks: number;
  explanation: string;
}

export function evaluateMcqExam(
  questions: ExamQuestion[],
  selectedAnswers: Record<string, number>
): {
  obtainedMarks: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
} {
  let obtainedMarks = 0;
  let totalMarks = 0;
  let correctCount = 0;

  for (const q of questions) {
    totalMarks += q.marks;
    if (selectedAnswers[q.id] === q.correctIndex) {
      obtainedMarks += q.marks;
      correctCount += 1;
    }
  }

  const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0;
  return { obtainedMarks, totalMarks, percentage, correctCount };
}

export function calculateAttendancePercentage(attended: number, total: number): {
  percentage: number;
  status: 'Nominal' | 'Warning' | 'Shortage';
} {
  if (total <= 0) return { percentage: 100, status: 'Nominal' };
  const pct = Math.round((clamp(attended, 0, total) / total) * 100);
  if (pct < 75) return { percentage: pct, status: 'Shortage' };
  if (pct < 82) return { percentage: pct, status: 'Warning' };
  return { percentage: pct, status: 'Nominal' };
}

export interface DocumentChunk {
  id: string;
  courseId: string;
  source: string;
  page: number;
  topic: string;
  content: string;
}

/**
 * Deterministic RAG keyword-overlap retriever with course scoping.
 */
export function retrieveRelevantChunks(
  query: string,
  chunks: DocumentChunk[],
  courseId?: string,
  topK = 3
): DocumentChunk[] {
  const scoped = courseId ? chunks.filter((c) => c.courseId === courseId) : chunks;
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);

  if (tokens.length === 0) return scoped.slice(0, topK);

  const scored = scoped.map((chunk) => {
    const haystack = `${chunk.topic} ${chunk.source} ${chunk.content}`.toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (haystack.includes(tok)) {
        score += chunk.topic.toLowerCase().includes(tok) ? 3 : 1;
      }
    }
    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const hits = scored.filter((s) => s.score > 0).slice(0, topK).map((s) => s.chunk);
  return hits.length > 0 ? hits : scoped.slice(0, Math.min(2, topK));
}

export interface DsaTestCase {
  label: string;
  args: unknown[];
  expected: unknown;
}

export interface TestCaseExecutionResult {
  label: string;
  passed: boolean;
  actual: string;
  expected: string;
  error?: string;
}

export function runJsSolution(
  code: string,
  functionName: string,
  testCases: DsaTestCase[]
): TestCaseExecutionResult[] {
  let fn: ((...args: unknown[]) => unknown) | null = null;
  try {
    const factory = new Function(`"use strict"; ${code}\nreturn typeof ${functionName} === 'function' ? ${functionName} : null;`);
    fn = factory() as ((...args: unknown[]) => unknown) | null;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error';
    return testCases.map((tc) => ({
      label: tc.label,
      passed: false,
      actual: 'Compile Error',
      expected: JSON.stringify(tc.expected),
      error: msg,
    }));
  }

  if (!fn) {
    return testCases.map((tc) => ({
      label: tc.label,
      passed: false,
      actual: 'Undefined',
      expected: JSON.stringify(tc.expected),
      error: `Function "${functionName}" was not defined.`,
    }));
  }

  return testCases.map((tc) => {
    try {
      const clonedArgs = structuredClone(tc.args);
      const output = fn!(...clonedArgs);
      const actualStr = JSON.stringify(output);
      const expectedStr = JSON.stringify(tc.expected);
      return {
        label: tc.label,
        passed: actualStr === expectedStr,
        actual: actualStr ?? 'undefined',
        expected: expectedStr,
      };
    } catch (err) {
      return {
        label: tc.label,
        passed: false,
        actual: 'Runtime Error',
        expected: JSON.stringify(tc.expected),
        error: err instanceof Error ? err.message : 'Runtime failure',
      };
    }
  });
}

export interface InsightsTurn {
  id: string;
  from: 'user' | 'assistant';
  text: string;
}

export function buildCourseInsightsScript(
  course: {
    id: string;
    code: string;
    title: string;
    progress: number;
    attendanceAttended: number;
    attendanceTotal: number;
  },
  chunks: DocumentChunk[]
): InsightsTurn[] {
  const topChunk = chunks[0];
  const secondaryChunk = chunks[1] ?? topChunk;
  const attendance = calculateAttendancePercentage(
    course.attendanceAttended,
    course.attendanceTotal
  );

  return [
    {
      id: `${course.id}-1`,
      from: 'user',
      text: `Summarize my ${course.code} study insights and exam focus.`,
    },
    {
      id: `${course.id}-2`,
      from: 'assistant',
      text: `${course.title} is at ${course.progress}% syllabus completion with ${attendance.percentage}% attendance (${attendance.status}).`,
    },
    {
      id: `${course.id}-3`,
      from: 'assistant',
      text: topChunk
        ? `High-yield source: ${topChunk.topic} (${topChunk.source}, p.${topChunk.page}).`
        : `Review recent lecture slides and practice quizzes for ${course.code}.`,
    },
    {
      id: `${course.id}-4`,
      from: 'user',
      text: 'Which topic should I revise next?',
    },
    {
      id: `${course.id}-5`,
      from: 'assistant',
      text: secondaryChunk
        ? `Prioritize ${secondaryChunk.topic} — ask RAG Chat for step-by-step derivations or launch Flashcards.`
        : `Generate a Study Pack on ${course.code} to unlock flashcards and practice quizzes.`,
    },
  ];
}

export function stepLiveFeed<T>(
  current: Array<{ item: T; feedKey: number }>,
  pool: readonly T[],
  visibleCount = 5
): Array<{ item: T; feedKey: number }> {
  if (pool.length === 0) return [];
  if (current.length === 0) {
    return pool.slice(0, Math.min(3, visibleCount)).map((item, idx) => ({ item, feedKey: idx }));
  }
  if (pool.length === 1) {
    return [{ item: pool[0], feedKey: current[0].feedKey }];
  }
  const maxKey = current.reduce((max, entry) => Math.max(max, entry.feedKey), -1);
  const nextKey = maxKey + 1;
  const nextItem = pool[nextKey % pool.length];
  return [{ item: nextItem, feedKey: nextKey }, ...current].slice(0, visibleCount);
}



