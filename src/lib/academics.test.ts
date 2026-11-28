import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSemesterGpa,
  calculateCgpa,
  predictFutureGpa,
  evaluateMcqExam,
  calculateAttendancePercentage,
  retrieveRelevantChunks,
  runJsSolution,
} from './academics';

test('calculateSemesterGpa computes weighted credit average accurately', () => {
  const gpa = calculateSemesterGpa([
    { credits: 4, gradePoints: 4.0 },
    { credits: 3, gradePoints: 3.0 },
    { credits: 3, gradePoints: 3.5 },
  ]);
  // (16 + 9 + 10.5) / 10 = 3.55
  assert.equal(gpa, 3.55);
});

test('calculateCgpa blends prior semesters and current courses', () => {
  const cgpa = calculateCgpa(
    [{ credits: 30, gpa: 3.6 }],
    [{ credits: 10, gradePoints: 4.0 }]
  );
  // (108 + 40) / 40 = 3.7
  assert.equal(cgpa, 3.7);
});

test('predictFutureGpa produces bounded estimate and flags weak courses', () => {
  const result = predictFutureGpa({
    priorSemesters: [3.2, 3.4, 3.55],
    weeklyStudyHours: 24,
    currentCourses: [
      {
        id: 'c1',
        code: 'CS301',
        title: 'Operating Systems',
        credits: 4,
        gradePoints: 3.3,
        internalScore: 71,
        attendancePct: 72,
      },
      {
        id: 'c2',
        code: 'CS305',
        title: 'Machine Learning',
        credits: 4,
        gradePoints: 3.8,
        internalScore: 92,
        attendancePct: 94,
      },
    ],
  });

  assert.ok(result.estimatedGpa >= 0 && result.estimatedGpa <= 4);
  assert.ok(result.lowBound <= result.estimatedGpa);
  assert.ok(result.highBound >= result.estimatedGpa);
  assert.equal(result.weakestCourses.length, 1);
  assert.equal(result.weakestCourses[0].code, 'CS301');
});

test('evaluateMcqExam scores answers deterministically', () => {
  const res = evaluateMcqExam(
    [
      { id: 'q1', prompt: 'P1', options: ['A', 'B'], correctIndex: 1, marks: 5, explanation: '' },
      { id: 'q2', prompt: 'P2', options: ['A', 'B'], correctIndex: 0, marks: 5, explanation: '' },
    ],
    { q1: 1, q2: 1 }
  );
  assert.equal(res.obtainedMarks, 5);
  assert.equal(res.totalMarks, 10);
  assert.equal(res.percentage, 50);
  assert.equal(res.correctCount, 1);
});

test('calculateAttendancePercentage classifies shortage below 75%', () => {
  assert.deepEqual(calculateAttendancePercentage(14, 20), { percentage: 70, status: 'Shortage' });
  assert.deepEqual(calculateAttendancePercentage(16, 20), { percentage: 80, status: 'Warning' });
  assert.deepEqual(calculateAttendancePercentage(18, 20), { percentage: 90, status: 'Nominal' });
});

test('retrieveRelevantChunks respects course scope and matches topic keywords', () => {
  const chunks = [
    {
      id: '1',
      courseId: 'os',
      source: 'OS_Ch3.pdf',
      page: 12,
      topic: 'CPU Scheduling',
      content: 'Round-robin scheduling uses time quantum preemption.',
    },
    {
      id: '2',
      courseId: 'db',
      source: 'DB_Ch2.pdf',
      page: 5,
      topic: 'B-Tree Indexing',
      content: 'Balanced trees accelerate range queries.',
    },
  ];
  const hits = retrieveRelevantChunks('Explain time quantum scheduling', chunks, 'os', 2);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].id, '1');
});

test('runJsSolution executes student code against test cases', () => {
  const results = runJsSolution(
    `function twoSum(nums, target) {
      const map = new Map();
      for (let i = 0; i < nums.length; i++) {
        const diff = target - nums[i];
        if (map.has(diff)) return [map.get(diff), i];
        map.set(nums[i], i);
      }
      return [];
    }`,
    'twoSum',
    [
      { label: 'Case 1', args: [[2, 7, 11, 15], 9], expected: [0, 1] },
      { label: 'Case 2', args: [[3, 2, 4], 6], expected: [1, 2] },
    ]
  );
  assert.equal(results.every((r) => r.passed), true);
});

import {
  deterministicShuffle,
  checkEventEligibility,
  buildCourseInsightsScript,
  stepLiveFeed,
} from './academics';

test('predictFutureGpa supports Random Forest and Gradient Boosting modes', () => {
  const base = {
    priorSemesters: [3.4, 3.5, 3.65],
    weeklyStudyHours: 28,
    currentCourses: [
      {
        id: 'c1',
        code: 'CS301',
        title: 'Operating Systems',
        credits: 4,
        gradePoints: 3.7,
        internalScore: 89,
        attendancePct: 90,
      },
    ],
  };
  const rf = predictFutureGpa({ ...base, modelType: 'random_forest' });
  const gb = predictFutureGpa({ ...base, modelType: 'gradient_boosting' });
  assert.equal(rf.modelLabel, 'Random Forest Regression');
  assert.equal(gb.modelLabel, 'Gradient Boosting Regression');
  assert.ok(rf.estimatedGpa >= 3.0 && rf.estimatedGpa <= 4.0);
  assert.ok(gb.estimatedGpa >= 3.0 && gb.estimatedGpa <= 4.0);
});

test('deterministicShuffle preserves items and checkEventEligibility enforces threshold', () => {
  const shuffled = deterministicShuffle([1, 2, 3, 4], 99);
  assert.equal(shuffled.length, 4);
  assert.deepEqual([...shuffled].sort(), [1, 2, 3, 4]);
  assert.equal(checkEventEligibility(75, 74), false);
  assert.equal(checkEventEligibility(75, 75), true);
});

test('buildCourseInsightsScript produces 5 grounded turns referencing course and chunks', () => {
  const turns = buildCourseInsightsScript(
    {
      id: 'os-301',
      code: 'CS301',
      title: 'Operating Systems',
      progress: 72,
      attendanceAttended: 18,
      attendanceTotal: 25,
    },
    [
      {
        id: 'chk-1',
        courseId: 'os-301',
        source: 'MLFQ.pdf',
        page: 14,
        topic: 'Multi-Level Feedback Queue',
        content: 'Priority boost avoids starvation.',
      },
      {
        id: 'chk-2',
        courseId: 'os-301',
        source: 'Paging.pdf',
        page: 21,
        topic: 'TLB Effective Access Time',
        content: '98% hit rate lowers EAT.',
      },
    ]
  );

  assert.equal(turns.length, 5);
  assert.equal(turns[0].from, 'user');
  assert.equal(turns[1].from, 'assistant');
  assert.ok(turns[1].text.includes('72%'));
  assert.ok(turns[1].text.includes('Shortage'));
  assert.ok(turns[2].text.includes('Multi-Level Feedback Queue'));
  assert.ok(turns[4].text.includes('TLB Effective Access Time'));
});

test('stepLiveFeed prepends incoming item with unique keys and caps list to visibleCount', () => {
  const pool = ['A', 'B', 'C', 'D', 'E', 'F'];
  let feed = stepLiveFeed([], pool, 5);
  assert.equal(feed.length, 3);
  assert.deepEqual(
    feed.map((f) => f.feedKey),
    [0, 1, 2]
  );

  feed = stepLiveFeed(feed, pool, 5);
  feed = stepLiveFeed(feed, pool, 5);
  feed = stepLiveFeed(feed, pool, 5);
  assert.equal(feed.length, 5);
  assert.equal(feed[0].feedKey, 5);
  assert.equal(feed[0].item, 'F');
  assert.equal(new Set(feed.map((f) => f.feedKey)).size, 5);
});



