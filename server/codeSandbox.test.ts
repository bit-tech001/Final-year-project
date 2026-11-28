import test from 'node:test';
import assert from 'node:assert/strict';
import { executeCodeInSandbox } from './codeSandbox.ts';
import {
  formatCustomTestPlaceholder,
  formatDurationClock,
  parseCustomTestArgs,
} from '../src/lib/codingTypes.ts';

test('parseCustomTestArgs validates typed LeetCode inputs', () => {
  const sig = {
    params: [
      { name: 'nums', type: 'int[]' as const },
      { name: 'target', type: 'int' as const },
    ],
    returnType: 'int[]' as const,
  };
  const valid = parseCustomTestArgs('[2, 7, 11, 15]\n9', sig);
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.deepEqual(valid.args, [[2, 7, 11, 15], 9]);
  }

  const badCount = parseCustomTestArgs('[2, 7]', sig);
  assert.equal(badCount.ok, false);

  const badType = parseCustomTestArgs('[2, 7]\n"not-an-int"', sig);
  assert.equal(badType.ok, false);

  assert.equal(formatCustomTestPlaceholder(sig, [[3, 2, 4], 6]), '[3,2,4]\n6');
  assert.equal(formatDurationClock(125), '02:05');
});

test('JavaScript sandbox executes code, captures stdout, and terminates infinite loops', async () => {
  const okRes = await executeCodeInSandbox({
    language: 'JavaScript',
    functionName: 'twoSum',
    signature: {
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'target', type: 'int' },
      ],
      returnType: 'int[]',
    },
    code: `function twoSum(nums, target) {\n  console.log('checking', target);\n  const map = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    if (map.has(target - nums[i])) return [map.get(target - nums[i]), i];\n    map.set(nums[i], i);\n  }\n  return [];\n}`,
    testCases: [{ label: 'Case 1', args: [[2, 7, 11, 15], 9], expected: [0, 1] }],
  });
  assert.equal(okRes.verdict, 'Accepted');
  assert.equal(okRes.passedCount, 1);
  assert.equal(okRes.results[0].stdout, 'checking 9');

  const tleRes = await executeCodeInSandbox({
    language: 'JavaScript',
    functionName: 'twoSum',
    signature: {
      params: [
        { name: 'nums', type: 'int[]' },
        { name: 'target', type: 'int' },
      ],
      returnType: 'int[]',
    },
    code: `function twoSum(nums, target) { while (true) {} }`,
    testCases: [{ label: 'Case 1', args: [[2, 7], 9], expected: [0, 1] }],
  });
  assert.equal(tleRes.verdict, 'Time Limit Exceeded');
});

test('Python 3 sandbox executes Solution class, captures stdout, and reports syntax errors', async () => {
  const okRes = await executeCodeInSandbox({
    language: 'Python',
    functionName: 'isValid',
    signature: {
      params: [{ name: 's', type: 'string' }],
      returnType: 'boolean',
    },
    code: `class Solution:\n    def isValid(self, s: str) -> bool:\n        print("len=", len(s))\n        pairs = {')':'(', '}':'{', ']':'['}\n        st = []\n        for ch in s:\n            if ch in '({[':\n                st.append(ch)\n            elif not st or st.pop() != pairs.get(ch):\n                return False\n        return not st`,
    testCases: [
      { label: 'Case 1', args: ['()[]{}'], expected: true },
      { label: 'Case 2', args: ['([)]'], expected: false },
    ],
  });
  assert.equal(okRes.verdict, 'Accepted');
  assert.equal(okRes.passedCount, 2);
  assert.match(okRes.results[0].stdout, /len= 6/);

  const errRes = await executeCodeInSandbox({
    language: 'Python',
    functionName: 'isValid',
    signature: {
      params: [{ name: 's', type: 'string' }],
      returnType: 'boolean',
    },
    code: `class Solution:\n    def isValid(self, s: str) -> bool\n        return True`,
    testCases: [{ label: 'Case 1', args: ['()'], expected: true }],
  });
  assert.equal(errRes.verdict, 'Compile Error');
});

test('C++ 17 sandbox compiles and executes 2D vector problems and captures cout', async () => {
  const okRes = await executeCodeInSandbox({
    language: 'C++',
    functionName: 'mergeIntervals',
    signature: {
      params: [{ name: 'intervals', type: 'int[][]' }],
      returnType: 'int[][]',
    },
    code: `class Solution {\npublic:\n    vector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {\n        cout << "count=" << intervals.size() << "\\n";\n        sort(intervals.begin(), intervals.end());\n        vector<vector<int>> merged;\n        for (const auto& iv : intervals) {\n            if (merged.empty() || iv[0] > merged.back()[1]) merged.push_back(iv);\n            else merged.back()[1] = max(merged.back()[1], iv[1]);\n        }\n        return merged;\n    }\n};`,
    testCases: [
      {
        label: 'Case 1',
        args: [[[1, 3], [2, 6], [8, 10], [15, 18]]],
        expected: [[1, 6], [8, 10], [15, 18]],
      },
    ],
  });
  assert.equal(okRes.verdict, 'Accepted');
  assert.equal(okRes.passedCount, 1);
  assert.match(okRes.results[0].stdout, /count=4/);

  const badCpp = await executeCodeInSandbox({
    language: 'C++',
    functionName: 'mergeIntervals',
    signature: {
      params: [{ name: 'intervals', type: 'int[][]' }],
      returnType: 'int[][]',
    },
    code: `class Solution { public: vector<vector<int>> mergeIntervals(vector<vector<int>>& x) { return broken_symbol; } };`,
    testCases: [{ label: 'Case 1', args: [[[1, 3]]], expected: [[1, 3]] }],
  });
  assert.equal(badCpp.verdict, 'Compile Error');
});
