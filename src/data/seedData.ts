import type { CourseGradeInput, DocumentChunk, DsaTestCase, ExamQuestion } from '@/src/lib/academics';
import type { CodingLanguage, CodingSignature } from '@/src/lib/codingTypes';

export type UserRole = 'student' | 'faculty' | 'admin';

export type NavSection =
  | 'dashboard'
  | 'courses'
  | 'ai-studio'
  | 'ai-notes'
  | 'classroom'
  | 'ai-agent'
  | 'exams'
  | 'assignments'
  | 'attendance'
  | 'analytics'
  | 'coding'
  | 'placement'
  | 'events'
  | 'leaderboard'
  | 'notifications'
  | 'admin-governance'
  | 'profile';

export interface UserPersona {
  role: UserRole;
  name: string;
  subtitle: string;
  idCode: string;
  department: string;
  email: string;
  phone: string;
  semesterOrDesignation: string;
  sessionOrTenure: string;
  verified: boolean;
  initials: string;
  avatarBg: string;
  avatarUrl?: string;
}

export const PERSONAS: Record<UserRole, UserPersona> = {
  student: {
    role: 'student',
    name: 'Ava Richardson',
    subtitle: 'B.Tech CSE · Sem 6',
    idCode: 'STU-2026-0412',
    department: 'Computer Science & Engineering',
    email: 'ava.richardson@edunexus.edu',
    phone: '+1 (415) 555-0192',
    semesterOrDesignation: 'Semester 6 · Batch 2023–2027',
    sessionOrTenure: 'Fall 2026 · Enrolled 2023',
    verified: true,
    initials: 'AR',
    avatarBg: '#0F2544',
    avatarUrl: '/src/assets/images/avatar_student_ava_1795889110115.jpg',
  },
  faculty: {
    role: 'faculty',
    name: 'Dr. Elena Rostova',
    subtitle: 'Associate Professor · Systems',
    idCode: 'FAC-2019-0109',
    department: 'Computer Science & Engineering',
    email: 'elena.rostova@edunexus.edu',
    phone: '+1 (415) 555-0148',
    semesterOrDesignation: 'Associate Professor · Kernel & Distributed Systems',
    sessionOrTenure: 'Faculty Since 2019 · CS301, CS310',
    verified: true,
    initials: 'ER',
    avatarBg: '#1D4ED8',
  },
  admin: {
    role: 'admin',
    name: 'Dean Marcus Vance',
    subtitle: 'Academic Governance',
    idCode: 'ADM-2021-0004',
    department: 'University Administration',
    email: 'dean.vance@edunexus.edu',
    phone: '+1 (415) 555-0101',
    semesterOrDesignation: 'Super Administrator · Academic Dean',
    sessionOrTenure: 'Institutional Oversight · Fall 2026',
    verified: true,
    initials: 'MV',
    avatarBg: '#0B192C',
  },
};

export interface CourseMaterial {
  id: string;
  courseId: string;
  unit: string;
  title: string;
  type: 'PDF' | 'PPTX' | 'DOCX' | 'Image' | 'Video' | 'Notes';
  pagesOrDuration: string;
  uploadedAt: string;
  availableFrom?: string;
  bookmarked: boolean;
  summary: string;
}

export interface CourseAnnouncement {
  id: string;
  courseId: string;
  title: string;
  body: string;
  postedBy: string;
  postedAt: string;
}

export interface CourseItem {
  id: string;
  code: string;
  title: string;
  description: string;
  instructor: string;
  instructorInitials: string;
  credits: number;
  progress: number;
  dueLabel: string;
  category: 'Mandatory' | 'Completed' | 'Recommended';
  cardTint: string;
  accentBar: string;
  enrolledCount: number;
  attendanceAttended: number;
  attendanceTotal: number;
}

export const INITIAL_COURSES: CourseItem[] = [
  {
    id: 'os-301',
    code: 'CS301',
    title: 'Operating Systems & Kernel Design',
    description: 'Process scheduling, deadlocks, virtual memory paging, and POSIX threads.',
    instructor: 'Dr. Elena Rostova',
    instructorInitials: 'ER',
    credits: 4,
    progress: 72,
    dueLabel: 'Exam Jun 25',
    category: 'Mandatory',
    cardTint: '#FDE6C4',
    accentBar: '#D97706',
    enrolledCount: 118,
    attendanceAttended: 23,
    attendanceTotal: 28,
  },
  {
    id: 'ml-305',
    code: 'CS305',
    title: 'Applied Machine Learning & RAG',
    description: 'Regression models, vector embeddings, semantic retrieval, and evaluation.',
    instructor: 'Prof. Lucas Moreau',
    instructorInitials: 'LM',
    credits: 4,
    progress: 64,
    dueLabel: 'Lab Jul 05',
    category: 'Mandatory',
    cardTint: '#EAD9FF',
    accentBar: '#7C3AED',
    enrolledCount: 142,
    attendanceAttended: 26,
    attendanceTotal: 28,
  },
  {
    id: 'db-302',
    code: 'CS302',
    title: 'Distributed Database Systems',
    description: 'B+ Trees, MVCC transactions, Raft consensus, and sharded indexing.',
    instructor: 'Dr. Sofia Martinez',
    instructorInitials: 'SM',
    credits: 3,
    progress: 86,
    dueLabel: 'Project Jul 12',
    category: 'Mandatory',
    cardTint: '#DCF899',
    accentBar: '#4D7C0F',
    enrolledCount: 104,
    attendanceAttended: 18,
    attendanceTotal: 26,
  },
  {
    id: 'sys-310',
    code: 'CS310',
    title: 'Cloud Architecture & Microservices',
    description: 'Container orchestration, event queues, API gateways, and observability.',
    instructor: 'Prof. Emma Carter',
    instructorInitials: 'EC',
    credits: 3,
    progress: 48,
    dueLabel: 'Quiz Aug 15',
    category: 'Recommended',
    cardTint: '#DCEEFF',
    accentBar: '#2563EB',
    enrolledCount: 89,
    attendanceAttended: 21,
    attendanceTotal: 24,
  },
  {
    id: 'dsa-204',
    code: 'CS204',
    title: 'Algorithms & Graph Theory',
    description: 'Dynamic programming, shortest paths, network flows, and amortized bounds.',
    instructor: 'Dr. Kenji Sato',
    instructorInitials: 'KS',
    credits: 4,
    progress: 100,
    dueLabel: 'Completed',
    category: 'Completed',
    cardTint: '#E5F7EE',
    accentBar: '#15803D',
    enrolledCount: 165,
    attendanceAttended: 32,
    attendanceTotal: 32,
  },
];

export const INITIAL_MATERIALS: CourseMaterial[] = [
  {
    id: 'mat-1',
    courseId: 'os-301',
    unit: 'Unit 2 · CPU Scheduling',
    title: 'Preemptive Scheduling & MLFQ Deep Dive',
    type: 'PDF',
    pagesOrDuration: '28 pages',
    uploadedAt: '2 days ago',
    bookmarked: true,
    summary:
      'Covers Shortest Remaining Time First, Round-Robin quantum tradeoffs, and Multi-Level Feedback Queue starvation prevention.',
  },
  {
    id: 'mat-2',
    courseId: 'os-301',
    unit: 'Unit 3 · Memory Management',
    title: 'Virtual Memory, TLB & Page Replacement',
    type: 'PPTX',
    pagesOrDuration: '42 slides',
    uploadedAt: '5 days ago',
    bookmarked: false,
    summary:
      'Explains multi-level page tables, TLB hit-rate impact on effective access time, and Belady anomaly in FIFO vs LRU.',
  },
  {
    id: 'mat-3',
    courseId: 'ml-305',
    unit: 'Unit 4 · Retrieval-Augmented Generation',
    title: 'Chunking Strategies & Cosine Vector Search',
    type: 'PDF',
    pagesOrDuration: '19 pages',
    uploadedAt: '1 day ago',
    bookmarked: true,
    summary:
      'Details semantic text splitting, dense embeddings, HNSW approximate nearest neighbors, and citation grounding.',
  },
  {
    id: 'mat-4',
    courseId: 'db-302',
    unit: 'Unit 2 · Concurrency Control',
    title: 'Snapshot Isolation & Two-Phase Locking',
    type: 'Notes',
    pagesOrDuration: '14 min read',
    uploadedAt: '6 days ago',
    bookmarked: false,
    summary:
      'Compares strict 2PL deadlock prevention (wait-die/wound-wait) against MVCC write-skew anomalies.',
  },
  {
    id: 'mat-5',
    courseId: 'sys-310',
    unit: 'Unit 1 · Service Resilience',
    title: 'Circuit Breakers & Backpressure Patterns',
    type: 'Video',
    pagesOrDuration: '34 min',
    uploadedAt: '1 week ago',
    bookmarked: false,
    summary:
      'Walkthrough of token-bucket rate limiting, idempotent retries with jitter, and dead-letter queues.',
  },
];

export const DOCUMENT_CHUNKS: DocumentChunk[] = [
  {
    id: 'chk-1',
    courseId: 'os-301',
    source: 'Preemptive_Scheduling_MLFQ.pdf',
    page: 14,
    topic: 'Round-Robin & Time Quantum Sizing',
    content:
      'Round-Robin (RR) scheduling assigns each ready process a fixed time quantum q (typically 10–100 ms). If q is very large, RR degenerates into FCFS; if q is too small, context-switch overhead dominates CPU throughput. Rule of thumb: 80% of CPU bursts should finish within one quantum.',
  },
  {
    id: 'chk-2',
    courseId: 'os-301',
    source: 'Preemptive_Scheduling_MLFQ.pdf',
    page: 21,
    topic: 'Multi-Level Feedback Queue (MLFQ)',
    content:
      'MLFQ balances turnaround time and responsiveness by placing new jobs in the highest-priority queue. Jobs consuming their entire time slice are demoted, favoring interactive I/O-bound workloads. Periodic priority boosts prevent starvation of long-running CPU-bound processes.',
  },
  {
    id: 'chk-3',
    courseId: 'os-301',
    source: 'Virtual_Memory_TLB.pptx',
    page: 9,
    topic: 'Effective Access Time & TLB',
    content:
      'Translation Lookaside Buffer (TLB) caches recent virtual-to-physical page translations. With a 98% TLB hit ratio, 10 ns TLB lookup, and 100 ns main memory access, Effective Access Time (EAT) drops from 200 ns to 112 ns.',
  },
  {
    id: 'chk-4',
    courseId: 'ml-305',
    source: 'RAG_Chunking_Vectors.pdf',
    page: 7,
    topic: 'Semantic Chunking & Overlap',
    content:
      'Sliding-window chunking with 300–500 token windows and 15% overlap preserves cross-sentence context before embedding generation. Storing metadata (courseId, page, unit) enables role-scoped vector filtering prior to LLM synthesis.',
  },
  {
    id: 'chk-5',
    courseId: 'db-302',
    source: 'MVCC_Concurrency.md',
    page: 4,
    topic: 'Write Skew under Snapshot Isolation',
    content:
      'Snapshot Isolation eliminates dirty reads and non-repeatable reads by giving each transaction a consistent read timestamp, but two concurrent transactions reading overlapping sets and writing disjoint rows can still trigger write skew unless Serializable Snapshot Isolation (SSI) tracks rw-antidependencies.',
  },
];

export const WEEKLY_STUDY_HOURS = [
  { day: 'MON', hours: 2.2, target: 3.0 },
  { day: 'TUE', hours: 3.4, target: 3.0 },
  { day: 'WED', hours: 4.5, target: 3.5, highlight: true },
  { day: 'THU', hours: 2.9, target: 3.5 },
  { day: 'FRI', hours: 4.1, target: 3.5 },
  { day: 'SAT', hours: 4.8, target: 4.0 },
  { day: 'SUN', hours: 3.6, target: 3.0 },
];

export const MONTHLY_PERFORMANCE_SERIES = [
  { label: 'Jul', score: 78, study: 52 },
  { label: 'Aug', score: 82, study: 61 },
  { label: 'Sep', score: 85, study: 68 },
  { label: 'Oct', score: 84, study: 64 },
  { label: 'Nov', score: 91, study: 79 },
  { label: 'Dec', score: 94, study: 84 },
];

export interface LessonSession {
  id: string;
  courseId: string;
  courseCode: string;
  title: string;
  instructor: string;
  instructorInitials: string;
  dayNumber: number;
  dayLabel: string;
  time: string;
  duration: string;
  status: 'Completed' | 'Live Now' | 'Scheduled' | 'AI Agent Assigned';
  aiAgentApproved?: boolean;
  topic: string;
  objectives: string[];
  segments: Array<{ title: string; durationMin: number; keyPoint: string; script: string }>;
}

export const INITIAL_LESSONS: LessonSession[] = [
  {
    id: 'les-1',
    courseId: 'os-301',
    courseCode: 'CS301',
    title: 'Deadlock Detection & Banker Algorithm',
    instructor: 'Dr. Elena Rostova',
    instructorInitials: 'ER',
    dayNumber: 27,
    dayLabel: 'THU',
    time: '10:30 AM',
    duration: '50 min',
    status: 'AI Agent Assigned',
    aiAgentApproved: true,
    topic: 'Resource Allocation Graphs & Banker Safety Check',
    objectives: [
      'Identify the four Coffman conditions for deadlock.',
      'Trace the Banker safety algorithm step by step on a multi-resource matrix.',
      'Compare deadlock avoidance vs detection and recovery overhead.',
    ],
    segments: [
      {
        title: '1. Four Necessary Conditions',
        durationMin: 12,
        keyPoint: 'Mutual exclusion, hold-and-wait, no preemption, circular wait.',
        script:
          'Welcome to CS301. I am the AI Faculty Agent covering for Dr. Rostova with her approved lesson plan. Let us examine why all four Coffman conditions must hold simultaneously for a deadlock to occur.',
      },
      {
        title: '2. Resource Allocation Graphs',
        durationMin: 14,
        keyPoint: 'Cycles imply deadlock only for single-instance resource types.',
        script:
          'When each resource type has a single instance, a cycle in the allocation graph is both necessary and sufficient for deadlock. With multiple instances, a cycle is necessary but not sufficient.',
      },
      {
        title: '3. Banker Safety Algorithm Walkthrough',
        durationMin: 16,
        keyPoint: 'Verify Need[i] <= Work iteratively to construct a safe sequence.',
        script:
          'In the Banker algorithm, we track Available, Max, Allocation, and Need matrices. We never grant a request unless the resulting state admits at least one safe completion sequence.',
      },
      {
        title: '4. Live Q&A & Key Takeaways',
        durationMin: 8,
        keyPoint: 'Break circular wait via canonical lock ordering in production kernels.',
        script:
          'In real OS kernels, full Banker checks are costly at runtime, so engineers enforce strict lock-ordering hierarchies to break circular wait deterministically.',
      },
    ],
  },
  {
    id: 'les-2',
    courseId: 'ml-305',
    courseCode: 'CS305',
    title: 'Dense Vector Retrieval & Reranking',
    instructor: 'Prof. Lucas Moreau',
    instructorInitials: 'LM',
    dayNumber: 27,
    dayLabel: 'THU',
    time: '01:00 PM',
    duration: '45 min',
    status: 'Live Now',
    topic: 'Hybrid BM25 + Cosine Similarity Retrieval',
    objectives: [
      'Contrast lexical BM25 matching with dense bi-encoder embeddings.',
      'Apply Reciprocal Rank Fusion (RRF) for hybrid search.',
    ],
    segments: [
      {
        title: '1. Bi-Encoders vs Cross-Encoders',
        durationMin: 15,
        keyPoint: 'Fast approximate retrieval followed by high-precision reranking.',
        script:
          'Bi-encoders precompute document embeddings offline for millisecond HNSW lookup, while cross-encoders score top-20 candidates jointly.',
      },
      {
        title: '2. Grounded Citation Prompting',
        durationMin: 15,
        keyPoint: 'Attach document chunk IDs and page numbers to every retrieved context.',
        script:
          'Attaching verifiable page references prevents unsupported claims and allows students to audit every explanation.',
      },
    ],
  },
  {
    id: 'les-3',
    courseId: 'db-302',
    courseCode: 'CS302',
    title: 'Raft Leader Election & Log Replication',
    instructor: 'Dr. Sofia Martinez',
    instructorInitials: 'SM',
    dayNumber: 27,
    dayLabel: 'THU',
    time: '03:30 PM',
    duration: '50 min',
    status: 'Scheduled',
    topic: 'Consensus Safety & Term Numbers',
    objectives: [
      'Explain randomized election timeouts to avoid split votes.',
      'Verify log matching and commit index propagation.',
    ],
    segments: [
      {
        title: '1. Terms and Heartbeats',
        durationMin: 20,
        keyPoint: 'Logical clocks detect stale leaders immediately.',
        script:
          'Every RPC in Raft carries the sender currentTerm so stale leaders step down to follower automatically.',
      },
    ],
  },
  {
    id: 'les-4',
    courseId: 'sys-310',
    courseCode: 'CS310',
    title: 'Event-Driven Queues & Idempotency',
    instructor: 'Prof. Emma Carter',
    instructorInitials: 'EC',
    dayNumber: 26,
    dayLabel: 'WED',
    time: '03:30 PM',
    duration: '40 min',
    status: 'Completed',
    topic: 'At-least-once delivery semantics',
    objectives: ['Design idempotency keys for payment and grading webhooks.'],
    segments: [],
  },
];

export interface AcademicWorkItem {
  id: string;
  kind: 'Assignment' | 'Exam';
  code: string;
  title: string;
  courseCode: string;
  courseTitle: string;
  dueDate: string;
  status: 'Pending' | 'Submitted' | 'Evaluated' | 'Registered';
  maxMarks: number;
  obtainedMarks?: number;
  durationMin?: number;
  instructions: string;
  feedback?: string;
  submissionText?: string;
  attachedFileName?: string;
  similarityScore?: number;
  lateSubmission?: boolean;
  randomizeQuestions?: boolean;
  descriptivePrompt?: string;
  descriptiveResponse?: string;
  questions?: ExamQuestion[];
}

export const INITIAL_ACADEMIC_ITEMS: AcademicWorkItem[] = [
  {
    id: 'wrk-101',
    kind: 'Exam',
    code: 'EXM-301',
    title: 'Operating Systems Midterm',
    courseCode: 'CS301',
    courseTitle: 'Operating Systems & Kernel Design',
    dueDate: 'Today · 30 min',
    status: 'Registered',
    maxMarks: 20,
    durationMin: 20,
    instructions:
      '4 multiple-choice questions covering CPU scheduling, virtual memory, and deadlock prevention. Auto-evaluated on submission.',
    questions: [
      {
        id: 'q1',
        prompt:
          'In Multi-Level Feedback Queue (MLFQ) scheduling, why are periodic priority boosts applied to all jobs?',
        options: [
          'To increase page table size',
          'To prevent starvation of long-running CPU-bound processes',
          'To disable context switching',
          'To force FIFO ordering across every queue',
        ],
        correctIndex: 1,
        marks: 5,
        explanation:
          'Periodic priority boosts move all jobs back to the top queue so CPU-bound tasks do not starve behind continuous interactive arrivals.',
      },
      {
        id: 'q2',
        prompt:
          'Which condition is NOT one of the four Coffman conditions required for deadlock?',
        options: [
          'Mutual exclusion',
          'Circular wait',
          'Preemptive scheduling',
          'Hold and wait',
        ],
        correctIndex: 2,
        marks: 5,
        explanation:
          'Deadlock requires No Preemption (resources cannot be forcibly taken away), not preemptive scheduling.',
      },
      {
        id: 'q3',
        prompt:
          'If a TLB hit ratio is 98%, TLB lookup takes 10 ns, and memory access takes 100 ns, what happens when a TLB miss occurs?',
        options: [
          '1 page-table lookup + 1 data access (200 ns + 10 ns TLB)',
          '0 memory accesses',
          'The process immediately terminates',
          'Disk swap is always required',
        ],
        correctIndex: 0,
        marks: 5,
        explanation:
          'On a TLB miss (2% of accesses), the CPU checks the TLB (10 ns), reads the page table from RAM (100 ns), then reads the target byte (100 ns).',
      },
      {
        id: 'q4',
        prompt: 'Which page replacement policy suffers from Belady anomaly?',
        options: ['LRU', 'Optimal', 'FIFO', 'Clock'],
        correctIndex: 2,
        marks: 5,
        explanation:
          'FIFO is not a stack algorithm, so allocating more physical frames can paradoxically increase page faults.',
      },
    ],
  },
  {
    id: 'wrk-102',
    kind: 'Assignment',
    code: 'ASN-305',
    title: 'RAG Pipeline Chunk Evaluator',
    courseCode: 'CS305',
    courseTitle: 'Applied Machine Learning & RAG',
    dueDate: 'Nov 30, 2026',
    status: 'Pending',
    maxMarks: 25,
    instructions:
      'Compare fixed 512-token vs semantic boundary chunking on 10 university lecture excerpts and submit your precision@3 findings.',
  },
  {
    id: 'wrk-103',
    kind: 'Assignment',
    code: 'ASN-302',
    title: 'MVCC Anomaly Trace Report',
    courseCode: 'CS302',
    courseTitle: 'Distributed Database Systems',
    dueDate: 'Nov 24, 2026',
    status: 'Evaluated',
    maxMarks: 20,
    obtainedMarks: 19,
    instructions: 'Demonstrate write skew in Snapshot Isolation and resolve it with SELECT FOR UPDATE.',
    feedback: 'Clear transaction timeline diagram and accurate lock-granularity analysis.',
    submissionText: 'Submitted PostgreSQL transaction schedule trace and SSI comparison.',
  },
  {
    id: 'wrk-104',
    kind: 'Exam',
    code: 'EXM-305',
    title: 'ML Evaluation & Regression Quiz',
    courseCode: 'CS305',
    courseTitle: 'Applied Machine Learning & RAG',
    dueDate: 'Dec 04, 2026',
    status: 'Registered',
    maxMarks: 15,
    durationMin: 15,
    instructions: '3 applied questions on linear regression, cross-validation, and vector similarity.',
    questions: [
      {
        id: 'mq1',
        prompt: 'Why does cosine similarity suit normalized dense text embeddings?',
        options: [
          'It measures angular alignment regardless of vector magnitude differences',
          'It requires integer-only inputs',
          'It ignores semantic meaning',
          'It sorts strings alphabetically',
        ],
        correctIndex: 0,
        marks: 5,
        explanation: 'Cosine similarity compares the angle between vectors, making it invariant to document length scaling.',
      },
      {
        id: 'mq2',
        prompt: 'What does k-fold cross-validation primarily mitigate?',
        options: [
          'High learning rate divergence only',
          'Variance in generalization estimates from a single train/val split',
          'SQL injection',
          'Tokenization speed',
        ],
        correctIndex: 1,
        marks: 5,
        explanation: 'Averaging metrics across k folds produces a much more reliable estimate of out-of-sample error.',
      },
      {
        id: 'mq3',
        prompt: 'In Gradient Boosting Regression, each new weak learner is trained to predict:',
        options: [
          'Random labels',
          'The negative gradient (residuals) of the prior ensemble',
          'Only the largest outlier',
          'Unscaled feature names',
        ],
        correctIndex: 1,
        marks: 5,
        explanation: 'Sequential additive trees fit the residual errors of preceding trees to minimize overall loss.',
      },
    ],
  },
  {
    id: 'wrk-105',
    kind: 'Assignment',
    code: 'ASN-310',
    title: 'Circuit Breaker Load Test',
    courseCode: 'CS310',
    courseTitle: 'Cloud Architecture & Microservices',
    dueDate: 'Nov 29, 2026',
    status: 'Submitted',
    maxMarks: 20,
    instructions: 'Benchmark p99 latency under 200 RPS fault injection.',
    submissionText: 'Attached k6 load profile and open/half-open state transition logs.',
  },
];

export const INITIAL_GPA_COURSES: CourseGradeInput[] = [
  {
    id: 'g1',
    code: 'CS301',
    title: 'Operating Systems & Kernel Design',
    credits: 4,
    gradePoints: 3.7,
    internalScore: 86,
    attendancePct: 82,
  },
  {
    id: 'g2',
    code: 'CS305',
    title: 'Applied Machine Learning & RAG',
    credits: 4,
    gradePoints: 4.0,
    internalScore: 94,
    attendancePct: 93,
  },
  {
    id: 'g3',
    code: 'CS302',
    title: 'Distributed Database Systems',
    credits: 3,
    gradePoints: 3.3,
    internalScore: 76,
    attendancePct: 69,
  },
  {
    id: 'g4',
    code: 'CS310',
    title: 'Cloud Architecture & Microservices',
    credits: 3,
    gradePoints: 3.7,
    internalScore: 88,
    attendancePct: 88,
  },
];

export const PRIOR_SEMESTERS = [
  { semester: 'Sem 1', credits: 20, gpa: 3.42 },
  { semester: 'Sem 2', credits: 21, gpa: 3.55 },
  { semester: 'Sem 3', credits: 22, gpa: 3.63 },
  { semester: 'Sem 4', credits: 21, gpa: 3.71 },
  { semester: 'Sem 5', credits: 20, gpa: 3.78 },
];

export interface DsaProblem {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  topic: string;
  acceptance: string;
  dailyChallenge?: boolean;
  functionName: string;
  description: string;
  examples: Array<{ input: string; output: string; explanation?: string }>;
  constraints: string[];
  signature: CodingSignature;
  starterCode: string;
  starterCodeByLang: Record<CodingLanguage, string>;
  stubCodeByLang: Record<CodingLanguage, string>;
  testCases: DsaTestCase[];
  hiddenTestCases?: DsaTestCase[];
}

export const DSA_PROBLEMS: DsaProblem[] = [
  {
    id: 'dsa-1',
    title: '1. Two Sum Index Pair',
    difficulty: 'Easy',
    topic: 'Hash Map',
    acceptance: '68%',
    dailyChallenge: true,
    functionName: 'twoSum',
    description:
      'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target. You may assume that each input has exactly one solution, and you may not use the same element twice.',
    examples: [
      {
        input: 'nums = [2, 7, 11, 15], target = 9',
        output: '[0, 1]',
        explanation: 'Because nums[0] + nums[1] == 9, return [0, 1].',
      },
      {
        input: 'nums = [3, 2, 4], target = 6',
        output: '[1, 2]',
      },
    ],
    constraints: [
      '2 <= nums.length <= 10^4',
      '-10^9 <= nums[i] <= 10^9',
      'Only one valid answer exists.',
    ],
    signature: {
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'target', type: 'int' },
      ],
      returnType: 'int[]',
    },
    starterCode: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
    starterCodeByLang: {
      JavaScript: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
      Python: `class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        seen = {}\n        for i, val in enumerate(nums):\n            need = target - val\n            if need in seen:\n                return [seen[need], i]\n            seen[val] = i\n        return []`,
      'C++': `class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        unordered_map<int, int> seen;\n        for (int i = 0; i < (int)nums.size(); ++i) {\n            int need = target - nums[i];\n            if (seen.count(need)) return {seen[need], i};\n            seen[nums[i]] = i;\n        }\n        return {};\n    }\n};`,
    },
    stubCodeByLang: {
      JavaScript: `function twoSum(nums, target) {\n  // Write your solution here\n  return [];\n}`,
      Python: `class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        # Write your solution here\n        return []`,
      'C++': `class Solution {\npublic:\n    vector<int> twoSum(vector<int>& nums, int target) {\n        // Write your solution here\n        return {};\n    }\n};`,
    },
    testCases: [
      { label: 'Case 1', args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { label: 'Case 2', args: [[3, 2, 4], 6], expected: [1, 2] },
      { label: 'Case 3', args: [[3, 3], 6], expected: [0, 1] },
    ],
    hiddenTestCases: [
      { label: 'Negative Values', args: [[-3, 4, 3, 90], 0], expected: [0, 2] },
      { label: 'Pair at Tail', args: [[1, 5, 8, 12, 19], 31], expected: [3, 4] },
    ],
  },
  {
    id: 'dsa-2',
    title: '2. Valid Parentheses Balance',
    difficulty: 'Easy',
    topic: 'Stack',
    acceptance: '61%',
    functionName: 'isValid',
    description:
      'Given a string s containing only the characters "(", ")", "{", "}", "[" and "]", determine if the input string is valid. Open brackets must be closed by the same type of brackets in the correct order.',
    examples: [
      { input: 's = "()[]{}"', output: 'true' },
      { input: 's = "([)]"', output: 'false', explanation: 'Brackets overlap out of LIFO order.' },
    ],
    constraints: ['1 <= s.length <= 10^4', 's consists only of parentheses ()[]{}.'],
    signature: {
      params: [{ name: 's', type: 'string' }],
      returnType: 'boolean',
    },
    starterCode: `function isValid(s) {\n  const pairs = { ')': '(', '}': '{', ']': '[' };\n  const stack = [];\n  for (const ch of s) {\n    if (ch === '(' || ch === '{' || ch === '[') {\n      stack.push(ch);\n    } else if (stack.pop() !== pairs[ch]) {\n      return false;\n    }\n  }\n  return stack.length === 0;\n}`,
    starterCodeByLang: {
      JavaScript: `function isValid(s) {\n  const pairs = { ')': '(', '}': '{', ']': '[' };\n  const stack = [];\n  for (const ch of s) {\n    if (ch === '(' || ch === '{' || ch === '[') {\n      stack.push(ch);\n    } else if (stack.pop() !== pairs[ch]) {\n      return false;\n    }\n  }\n  return stack.length === 0;\n}`,
      Python: `class Solution:\n    def isValid(self, s: str) -> bool:\n        pairs = {')': '(', '}': '{', ']': '['}\n        stack = []\n        for ch in s:\n            if ch in '({[':\n                stack.append(ch)\n            elif not stack or stack.pop() != pairs.get(ch):\n                return False\n        return len(stack) == 0`,
      'C++': `class Solution {\npublic:\n    bool isValid(string s) {\n        stack<char> st;\n        for (char c : s) {\n            if (c == '(' || c == '{' || c == '[') {\n                st.push(c);\n            } else {\n                if (st.empty()) return false;\n                char top = st.top();\n                st.pop();\n                if ((c == ')' && top != '(') || (c == '}' && top != '{') || (c == ']' && top != '[')) return false;\n            }\n        }\n        return st.empty();\n    }\n};`,
    },
    stubCodeByLang: {
      JavaScript: `function isValid(s) {\n  // Write your solution here\n  return false;\n}`,
      Python: `class Solution:\n    def isValid(self, s: str) -> bool:\n        # Write your solution here\n        return False`,
      'C++': `class Solution {\npublic:\n    bool isValid(string s) {\n        // Write your solution here\n        return false;\n    }\n};`,
    },
    testCases: [
      { label: 'Case 1', args: ['()[]{}'], expected: true },
      { label: 'Case 2', args: ['([)]'], expected: false },
      { label: 'Case 3', args: ['{[]}'], expected: true },
    ],
    hiddenTestCases: [
      { label: 'Unclosed Open', args: ['((('], expected: false },
      { label: 'Leading Close', args: [']()'], expected: false },
    ],
  },
  {
    id: 'dsa-3',
    title: '3. Maximum Subarray Sum (Kadane)',
    difficulty: 'Medium',
    topic: 'Dynamic Programming',
    acceptance: '54%',
    functionName: 'maxSubArray',
    description:
      'Given an integer array nums, find the contiguous non-empty subarray with the largest sum and return its sum.',
    examples: [
      {
        input: 'nums = [-2, 1, -3, 4, -1, 2, 1, -5, 4]',
        output: '6',
        explanation: 'The subarray [4, -1, 2, 1] has the largest sum 6.',
      },
      { input: 'nums = [5, 4, -1, 7, 8]', output: '23' },
    ],
    constraints: ['1 <= nums.length <= 10^5', '-10^4 <= nums[i] <= 10^4'],
    signature: {
      params: [{ name: 'nums', type: 'int[]' }],
      returnType: 'int',
    },
    starterCode: `function maxSubArray(nums) {\n  let best = nums[0];\n  let curr = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    curr = Math.max(nums[i], curr + nums[i]);\n    best = Math.max(best, curr);\n  }\n  return best;\n}`,
    starterCodeByLang: {
      JavaScript: `function maxSubArray(nums) {\n  let best = nums[0];\n  let curr = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    curr = Math.max(nums[i], curr + nums[i]);\n    best = Math.max(best, curr);\n  }\n  return best;\n}`,
      Python: `class Solution:\n    def maxSubArray(self, nums: list[int]) -> int:\n        best = curr = nums[0]\n        for x in nums[1:]:\n            curr = max(x, curr + x)\n            best = max(best, curr)\n        return best`,
      'C++': `class Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        int best = nums[0], curr = nums[0];\n        for (size_t i = 1; i < nums.size(); ++i) {\n            curr = max(nums[i], curr + nums[i]);\n            best = max(best, curr);\n        }\n        return best;\n    }\n};`,
    },
    stubCodeByLang: {
      JavaScript: `function maxSubArray(nums) {\n  // Write your solution here\n  return 0;\n}`,
      Python: `class Solution:\n    def maxSubArray(self, nums: list[int]) -> int:\n        # Write your solution here\n        return 0`,
      'C++': `class Solution {\npublic:\n    int maxSubArray(vector<int>& nums) {\n        // Write your solution here\n        return 0;\n    }\n};`,
    },
    testCases: [
      { label: 'Case 1', args: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6 },
      { label: 'Case 2', args: [[1]], expected: 1 },
      { label: 'Case 3', args: [[5, 4, -1, 7, 8]], expected: 23 },
    ],
    hiddenTestCases: [
      { label: 'All Negative', args: [[-8, -3, -6, -2, -5]], expected: -2 },
    ],
  },
  {
    id: 'dsa-4',
    title: '4. Merge Overlapping Intervals',
    difficulty: 'Medium',
    topic: 'Sorting',
    acceptance: '49%',
    functionName: 'mergeIntervals',
    description:
      'Given an array of intervals where intervals[i] = [start_i, end_i], merge all overlapping intervals and return an array of the non-overlapping intervals sorted by start time.',
    examples: [
      {
        input: 'intervals = [[1,3],[2,6],[8,10],[15,18]]',
        output: '[[1,6],[8,10],[15,18]]',
        explanation: 'Intervals [1,3] and [2,6] overlap and merge into [1,6].',
      },
      { input: 'intervals = [[1,4],[4,5]]', output: '[[1,5]]' },
    ],
    constraints: ['1 <= intervals.length <= 10^4', 'intervals[i].length == 2'],
    signature: {
      params: [{ name: 'intervals', type: 'int[][]' }],
      returnType: 'int[][]',
    },
    starterCode: `function mergeIntervals(intervals) {\n  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);\n  const merged = [sorted[0]];\n  for (let i = 1; i < sorted.length; i++) {\n    const last = merged[merged.length - 1];\n    if (sorted[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], sorted[i][1]);\n    } else {\n      merged.push(sorted[i]);\n    }\n  }\n  return merged;\n}`,
    starterCodeByLang: {
      JavaScript: `function mergeIntervals(intervals) {\n  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);\n  const merged = [[...sorted[0]]];\n  for (let i = 1; i < sorted.length; i++) {\n    const last = merged[merged.length - 1];\n    if (sorted[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], sorted[i][1]);\n    } else {\n      merged.push([...sorted[i]]);\n    }\n  }\n  return merged;\n}`,
      Python: `class Solution:\n    def mergeIntervals(self, intervals: list[list[int]]) -> list[list[int]]:\n        intervals.sort(key=lambda x: x[0])\n        merged = [intervals[0][:]]\n        for start, end in intervals[1:]:\n            if start <= merged[-1][1]:\n                merged[-1][1] = max(merged[-1][1], end)\n            else:\n                merged.append([start, end])\n        return merged`,
      'C++': `class Solution {\npublic:\n    vector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {\n        sort(intervals.begin(), intervals.end());\n        vector<vector<int>> merged;\n        for (const auto& iv : intervals) {\n            if (merged.empty() || iv[0] > merged.back()[1]) {\n                merged.push_back(iv);\n            } else {\n                merged.back()[1] = max(merged.back()[1], iv[1]);\n            }\n        }\n        return merged;\n    }\n};`,
    },
    stubCodeByLang: {
      JavaScript: `function mergeIntervals(intervals) {\n  // Write your solution here\n  return [];\n}`,
      Python: `class Solution:\n    def mergeIntervals(self, intervals: list[list[int]]) -> list[list[int]]:\n        # Write your solution here\n        return []`,
      'C++': `class Solution {\npublic:\n    vector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {\n        // Write your solution here\n        return {};\n    }\n};`,
    },
    testCases: [
      {
        label: 'Case 1',
        args: [[[1, 3], [2, 6], [8, 10], [15, 18]]],
        expected: [[1, 6], [8, 10], [15, 18]],
      },
      { label: 'Case 2', args: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
    ],
    hiddenTestCases: [
      { label: 'Unsorted Nested', args: [[[1, 10], [2, 3], [4, 5]]], expected: [[1, 10]] },
    ],
  },
  {
    id: 'dsa-5',
    title: '5. Search in Rotated Sorted Array',
    difficulty: 'Medium',
    topic: 'Binary Search',
    acceptance: '44%',
    functionName: 'searchRotated',
    description:
      'Given a rotated ascending integer array nums (with distinct values) and an integer target, return the index of target if it is in nums, or -1 if it is not in nums. Target O(log n) runtime complexity.',
    examples: [
      { input: 'nums = [4,5,6,7,0,1,2], target = 0', output: '4' },
      { input: 'nums = [4,5,6,7,0,1,2], target = 3', output: '-1' },
    ],
    constraints: ['1 <= nums.length <= 5000', 'All values of nums are unique.'],
    signature: {
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'target', type: 'int' },
      ],
      returnType: 'int',
    },
    starterCode: `function searchRotated(nums, target) {\n  let lo = 0, hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = (lo + hi) >> 1;\n    if (nums[mid] === target) return mid;\n    if (nums[lo] <= nums[mid]) {\n      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;\n      else lo = mid + 1;\n    } else {\n      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;\n      else hi = mid - 1;\n    }\n  }\n  return -1;\n}`,
    starterCodeByLang: {
      JavaScript: `function searchRotated(nums, target) {\n  let lo = 0, hi = nums.length - 1;\n  while (lo <= hi) {\n    const mid = (lo + hi) >> 1;\n    if (nums[mid] === target) return mid;\n    if (nums[lo] <= nums[mid]) {\n      if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;\n      else lo = mid + 1;\n    } else {\n      if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;\n      else hi = mid - 1;\n    }\n  }\n  return -1;\n}`,
      Python: `class Solution:\n    def searchRotated(self, nums: list[int], target: int) -> int:\n        lo, hi = 0, len(nums) - 1\n        while lo <= hi:\n            mid = (lo + hi) // 2\n            if nums[mid] == target:\n                return mid\n            if nums[lo] <= nums[mid]:\n                if nums[lo] <= target < nums[mid]:\n                    hi = mid - 1\n                else:\n                    lo = mid + 1\n            else:\n                if nums[mid] < target <= nums[hi]:\n                    lo = mid + 1\n                else:\n                    hi = mid - 1\n        return -1`,
      'C++': `class Solution {\npublic:\n    int searchRotated(vector<int>& nums, int target) {\n        int lo = 0, hi = (int)nums.size() - 1;\n        while (lo <= hi) {\n            int mid = lo + (hi - lo) / 2;\n            if (nums[mid] == target) return mid;\n            if (nums[lo] <= nums[mid]) {\n                if (nums[lo] <= target && target < nums[mid]) hi = mid - 1;\n                else lo = mid + 1;\n            } else {\n                if (nums[mid] < target && target <= nums[hi]) lo = mid + 1;\n                else hi = mid - 1;\n            }\n        }\n        return -1;\n    }\n};`,
    },
    stubCodeByLang: {
      JavaScript: `function searchRotated(nums, target) {\n  // Write your solution here\n  return -1;\n}`,
      Python: `class Solution:\n    def searchRotated(self, nums: list[int], target: int) -> int:\n        # Write your solution here\n        return -1`,
      'C++': `class Solution {\npublic:\n    int searchRotated(vector<int>& nums, int target) {\n        // Write your solution here\n        return -1;\n    }\n};`,
    },
    testCases: [
      { label: 'Case 1', args: [[4, 5, 6, 7, 0, 1, 2], 0], expected: 4 },
      { label: 'Case 2', args: [[4, 5, 6, 7, 0, 1, 2], 3], expected: -1 },
      { label: 'Case 3', args: [[1], 0], expected: -1 },
    ],
    hiddenTestCases: [
      { label: 'Two Elements', args: [[3, 1], 1], expected: 1 },
    ],
  },
];

export const LEADERBOARD_ENTRIES = [
  { rank: 1, name: 'Rohan Kulkarni', dept: 'CSE · Sem 6', streak: 24, solved: 118, points: 2480 },
  { rank: 2, name: 'Ava Richardson', dept: 'CSE · Sem 6', streak: 19, solved: 106, points: 2310, isSelf: true },
  { rank: 3, name: 'Maya Lin', dept: 'AI & DS · Sem 6', streak: 17, solved: 99, points: 2195 },
  { rank: 4, name: 'Daniel Okafor', dept: 'CSE · Sem 4', streak: 14, solved: 91, points: 1980 },
];

export interface CampusEvent {
  id: string;
  title: string;
  category: 'Hackathon' | 'Seminar' | 'Workshop' | 'Exam Window';
  date: string;
  venue: string;
  eligibility: string;
  eligible: boolean;
  registered: boolean;
  seatsLeft: number;
  imageUrl?: string;
}

export const INITIAL_EVENTS: CampusEvent[] = [
  {
    id: 'evt-1',
    title: 'EduNexus Winter AI Systems Hackathon',
    category: 'Hackathon',
    date: 'Dec 12–13, 2026',
    venue: 'Innovation Atrium + Cloud Lab',
    eligibility: 'Attendance >= 75% · All Semesters',
    eligible: true,
    registered: true,
    seatsLeft: 18,
    imageUrl: '/src/assets/images/event_hackathon_cover_1795889111334.jpg',
  },
  {
    id: 'evt-2',
    title: 'End-Semester Theory Examination Registration',
    category: 'Exam Window',
    date: 'Dec 18 – Dec 28, 2026',
    venue: 'Central Examination Hall B',
    eligibility: 'Registered Courses · Fee Cleared',
    eligible: true,
    registered: false,
    seatsLeft: 240,
    imageUrl: '/src/assets/images/event_exam_hall_cover_1795889110841.jpg',
  },
  {
    id: 'evt-3',
    title: 'Distributed Consensus & Raft Production Workshop',
    category: 'Workshop',
    date: 'Dec 06, 2026',
    venue: 'Systems Seminar Room 302',
    eligibility: 'CS301 or CS302 Enrolled',
    eligible: true,
    registered: false,
    seatsLeft: 12,
    imageUrl: '/src/assets/images/event_workshop_systems_1795889112192.jpg',
  },
];

export interface PendingFacultyItem {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  submittedAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export const INITIAL_PENDING_FACULTY: PendingFacultyItem[] = [
  {
    id: 'pf-1',
    name: 'Dr. Aravind Mehta',
    email: 'a.mehta@edunexus.edu',
    department: 'Data Science & AI',
    designation: 'Assistant Professor',
    submittedAt: '2 hours ago',
    status: 'Pending',
  },
  {
    id: 'pf-2',
    name: 'Prof. Claire Dubois',
    email: 'c.dubois@edunexus.edu',
    department: 'Cybersecurity',
    designation: 'Visiting Lecturer',
    submittedAt: 'Yesterday',
    status: 'Pending',
  },
];

export interface NotificationItem {
  id: string;
  category: 'Materials' | 'Classroom' | 'Exams' | 'Attendance' | 'Coding' | 'Placement' | 'Events';
  title: string;
  detail: string;
  time: string;
  read: boolean;
  target: NavSection;
}

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    category: 'Classroom',
    title: 'AI Faculty Agent Assigned · CS301',
    detail: 'Dr. Rostova approved the Deadlock Detection lecture plan for Thu 10:30 AM.',
    time: '12 min ago',
    read: false,
    target: 'ai-agent',
  },
  {
    id: 'n2',
    category: 'Attendance',
    title: 'Attendance Alert · CS302 (69%)',
    detail: 'Attend the next 2 sessions to cross the 75% exam eligibility threshold.',
    time: '1 hr ago',
    read: false,
    target: 'attendance',
  },
  {
    id: 'n3',
    category: 'Materials',
    title: 'New RAG Material Indexed',
    detail: 'Chunking Strategies & Cosine Vector Search (19p) is ready in AI Study Studio.',
    time: '3 hrs ago',
    read: true,
    target: 'ai-studio',
  },
  {
    id: 'n4',
    category: 'Coding',
    title: 'Daily DSA Challenge Live',
    detail: 'Solve Two Sum Index Pair to extend your 19-day coding streak.',
    time: 'Today',
    read: true,
    target: 'coding',
  },
  {
    id: 'n5',
    category: 'Placement',
    title: 'CloudScale Labs SWE Intern Drive',
    detail: 'Applications close Dec 10 · Minimum CGPA 3.30 required.',
    time: 'Yesterday',
    read: true,
    target: 'placement',
  },
  {
    id: 'n6',
    category: 'Exams',
    title: 'Midterm Admit Card Published',
    detail: 'Download your Fall 2026 hall ticket under Events & Admit Cards.',
    time: '2 days ago',
    read: true,
    target: 'events',
  },
];

export const INITIAL_ANNOUNCEMENTS: CourseAnnouncement[] = [
  {
    id: 'ann-1',
    courseId: 'os-301',
    title: 'AI Faculty Agent Covering Thursday CS301 Session',
    body: 'I am attending the Systems Symposium on Thursday. Please join Online Classroom as usual — the approved AI Faculty Agent will cover Deadlock Detection & Banker Algorithm.',
    postedBy: 'Dr. Elena Rostova',
    postedAt: 'Today · 09:15 AM',
  },
  {
    id: 'ann-2',
    courseId: 'ml-305',
    title: 'Dataset & Rubric Uploaded for ASN-305',
    body: 'Use the 10-excerpt RAG evaluation corpus attached in Unit 4 when benchmarking semantic vs fixed-size chunks.',
    postedBy: 'Prof. Lucas Moreau',
    postedAt: 'Yesterday · 04:30 PM',
  },
];

export interface CodingContest {
  id: string;
  title: string;
  window: string;
  durationMin: number;
  problemsCount: number;
  participants: number;
  registered: boolean;
  status: 'Live' | 'Upcoming' | 'Completed';
}

export const INITIAL_CONTESTS: CodingContest[] = [
  {
    id: 'cnt-1',
    title: 'EduNexus Weekly Bi-Weekly #14 · Graphs & DP',
    window: 'Live Now · Ends in 01h 42m',
    durationMin: 90,
    problemsCount: 4,
    participants: 312,
    registered: true,
    status: 'Live',
  },
  {
    id: 'cnt-2',
    title: 'Inter-Department Systems & Algorithms Cup',
    window: 'Dec 08, 2026 · 07:00 PM',
    durationMin: 120,
    problemsCount: 5,
    participants: 184,
    registered: false,
    status: 'Upcoming',
  },
];

export interface AttendanceCorrectionRequest {
  id: string;
  studentName: string;
  studentId: string;
  courseCode: string;
  sessionDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export const INITIAL_CORRECTION_REQUESTS: AttendanceCorrectionRequest[] = [
  {
    id: 'cr-1',
    studentName: 'Ava Richardson',
    studentId: 'STU-2026-0412',
    courseCode: 'CS302',
    sessionDate: 'Nov 21, 2026',
    reason: 'Represented CSE department at Regional Robotics Hackathon (duty leave attached).',
    status: 'Pending',
  },
];

export interface DepartmentRecord {
  id: string;
  code: string;
  name: string;
  head: string;
  coursesCount: number;
  studentsCount: number;
  activeSession: string;
}

export const INITIAL_DEPARTMENTS: DepartmentRecord[] = [
  {
    id: 'dep-1',
    code: 'CSE',
    name: 'Computer Science & Engineering',
    head: 'Dr. Elena Rostova',
    coursesCount: 24,
    studentsCount: 1360,
    activeSession: 'Fall 2026',
  },
  {
    id: 'dep-2',
    code: 'AIDS',
    name: 'Artificial Intelligence & Data Science',
    head: 'Prof. Lucas Moreau',
    coursesCount: 16,
    studentsCount: 820,
    activeSession: 'Fall 2026',
  },
  {
    id: 'dep-3',
    code: 'CYB',
    name: 'Cloud Systems & Cybersecurity',
    head: 'Dr. Sofia Martinez',
    coursesCount: 12,
    studentsCount: 660,
    activeSession: 'Fall 2026',
  },
];

export interface DirectoryAccount {
  id: string;
  name: string;
  email: string;
  role: 'Student' | 'Faculty';
  department: string;
  active: boolean;
}

export const INITIAL_DIRECTORY_ACCOUNTS: DirectoryAccount[] = [
  {
    id: 'acc-1',
    name: 'Ava Richardson',
    email: 'ava.richardson@edunexus.edu',
    role: 'Student',
    department: 'CSE',
    active: true,
  },
  {
    id: 'acc-2',
    name: 'Rohan Kulkarni',
    email: 'rohan.k@edunexus.edu',
    role: 'Student',
    department: 'CSE',
    active: true,
  },
  {
    id: 'acc-3',
    name: 'Dr. Elena Rostova',
    email: 'elena.rostova@edunexus.edu',
    role: 'Faculty',
    department: 'CSE',
    active: true,
  },
  {
    id: 'acc-4',
    name: 'Prof. Lucas Moreau',
    email: 'lucas.moreau@edunexus.edu',
    role: 'Faculty',
    department: 'AIDS',
    active: true,
  },
];

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  scope: string;
}

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: 'Today · 10:14 AM',
    actor: 'Dr. Elena Rostova',
    action: 'Approved AI Faculty Agent lecture plan for CS301',
    scope: 'AI Governance',
  },
  {
    id: 'aud-2',
    timestamp: 'Today · 09:02 AM',
    actor: 'Dean Marcus Vance',
    action: 'Published Fall 2026 End-Semester Examination Schedule',
    scope: 'Examinations',
  },
  {
    id: 'aud-3',
    timestamp: 'Yesterday · 04:45 PM',
    actor: 'System Scheduler',
    action: 'Indexed 19 vector chunks for RAG_Chunking_Vectors.pdf',
    scope: 'RAG Pipeline',
  },
];

export interface CompanyDrive {
  id: string;
  company: string;
  roleTitle: string;
  ctcOrStipend: string;
  deadline: string;
  minCgpa: number;
  topics: string[];
  applied: boolean;
}

export const INITIAL_COMPANY_DRIVES: CompanyDrive[] = [
  {
    id: 'drv-1',
    company: 'CloudScale Labs',
    roleTitle: 'Software Engineering Intern (Systems & Backend)',
    ctcOrStipend: '$4,200 / mo',
    deadline: 'Dec 10, 2026',
    minCgpa: 3.3,
    topics: ['OS Concurrency', 'Distributed Caching', 'Graphs & DP'],
    applied: false,
  },
  {
    id: 'drv-2',
    company: 'Vektor AI Systems',
    roleTitle: 'Applied ML & RAG Engineer (New Grad)',
    ctcOrStipend: '$138k Base',
    deadline: 'Dec 18, 2026',
    minCgpa: 3.5,
    topics: ['Vector Indexing', 'Python/FastAPI', 'LLM Evaluation'],
    applied: true,
  },
];

export const MOCK_INTERVIEW_QUESTIONS = [
  {
    id: 'mi-1',
    company: 'CloudScale Labs',
    category: 'Technical · Systems',
    question:
      'How would you design an idempotent rate-limited API gateway that prevents cascading failures under 10x traffic spikes?',
  },
  {
    id: 'mi-2',
    company: 'Vektor AI Systems',
    category: 'Technical · ML & RAG',
    question:
      'Why do naive fixed-token chunking pipelines degrade multi-hop retrieval accuracy, and how do hybrid BM25 + dense rerankers fix it?',
  },
  {
    id: 'mi-3',
    company: 'General HR',
    category: 'Behavioral',
    question:
      'Describe a technical disagreement you had while building a team project and how you resolved it with objective metrics.',
  },
];

export const ACHIEVEMENT_BADGES = [
  { id: 'b1', title: '19-Day DSA Streak', detail: 'Solved daily coding problems consecutively', earned: true },
  { id: 'b2', title: 'RAG Scholar', detail: 'Completed 10+ AI-assisted study sessions', earned: true },
  { id: 'b3', title: 'Dean List Trajectory', detail: 'Maintained CGPA >= 3.60 across 5 terms', earned: true },
  { id: 'b4', title: 'Contest Top 5', detail: 'Finish in top 5 of a weekly coding contest', earned: false },
];
export const SAMPLE_RESUME_TEXT = `Ava Richardson — B.Tech Computer Science (Expected May 2027)
CGPA: 3.74 / 4.00
Skills: TypeScript, React, Next.js, Node.js, Express, Python, PostgreSQL, Docker, Git
Projects:
- Distributed Key-Value Store: Implemented Raft leader election and WAL persistence in Go & TypeScript, sustaining 4,200 ops/sec.
- University RAG Assistant: Built document chunking and cosine similarity search over lecture PDFs using FastAPI and vector embeddings.
Experience:
- Software Engineering Intern, CloudScale Labs (Summer 2026): Reduced API p95 latency by 34% via Redis caching and query indexing.`;
