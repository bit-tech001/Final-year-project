export type CodingLanguage = 'JavaScript' | 'Python' | 'C++';

export type CodingParamType =
  | 'int'
  | 'int[]'
  | 'int[][]'
  | 'string'
  | 'string[]'
  | 'boolean';

export interface CodingParamDef {
  name: string;
  type: CodingParamType;
}

export interface CodingSignature {
  params: CodingParamDef[];
  returnType: CodingParamType;
}

export interface CodingTestCaseInput {
  label: string;
  args: unknown[];
  expected?: unknown;
  hasExpected?: boolean;
}

export interface CodingCaseResult {
  label: string;
  inputDisplay: string;
  passed: boolean;
  status:
    | 'Passed'
    | 'Wrong Answer'
    | 'Runtime Error'
    | 'Compile Error'
    | 'Time Limit Exceeded'
    | 'Executed';
  actual: string;
  expected: string;
  stdout: string;
  runtimeMs: number;
  error?: string;
}

export interface CodingExecutionResponse {
  verdict:
    | 'Accepted'
    | 'Wrong Answer'
    | 'Compile Error'
    | 'Runtime Error'
    | 'Time Limit Exceeded'
    | 'Executed';
  totalRuntimeMs: number;
  passedCount: number;
  totalCount: number;
  compileError?: string;
  results: CodingCaseResult[];
}

export interface CodingSubmissionRecord {
  id: string;
  problemId: string;
  problemTitle: string;
  language: CodingLanguage;
  verdict: CodingExecutionResponse['verdict'];
  passedCount: number;
  totalCount: number;
  runtimeMs: number;
  time: string;
  code: string;
}

export function formatCustomTestPlaceholder(
  signature: CodingSignature,
  sampleArgs: unknown[]
): string {
  return signature.params
    .map((param, idx) => {
      const val = sampleArgs[idx];
      return JSON.stringify(val);
    })
    .join('\n');
}

export function parseCustomTestArgs(
  rawText: string,
  signature: CodingSignature
): { ok: true; args: unknown[]; label: string } | { ok: false; error: string } {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length !== signature.params.length) {
    return {
      ok: false,
      error: `Expected ${signature.params.length} input line(s) (${signature.params
        .map((p) => p.name)
        .join(', ')}), got ${lines.length}.`,
    };
  }

  const parsedArgs: unknown[] = [];
  for (let i = 0; i < signature.params.length; i++) {
    const param = signature.params[i];
    const line = lines[i];
    try {
      const val = JSON.parse(line);
      if (param.type === 'int' && (typeof val !== 'number' || !Number.isInteger(val))) {
        return { ok: false, error: `Parameter "${param.name}" must be an integer (e.g., 9).` };
      }
      if (param.type === 'string' && typeof val !== 'string') {
        return {
          ok: false,
          error: `Parameter "${param.name}" must be a JSON string (e.g., "()[]{}").`,
        };
      }
      if (param.type === 'boolean' && typeof val !== 'boolean') {
        return { ok: false, error: `Parameter "${param.name}" must be true or false.` };
      }
      if (param.type === 'int[]' && (!Array.isArray(val) || val.some((x) => !Number.isInteger(x)))) {
        return {
          ok: false,
          error: `Parameter "${param.name}" must be an integer array (e.g., [2, 7, 11, 15]).`,
        };
      }
      if (
        param.type === 'string[]' &&
        (!Array.isArray(val) || val.some((x) => typeof x !== 'string'))
      ) {
        return {
          ok: false,
          error: `Parameter "${param.name}" must be a string array (e.g., ["a", "b"]).`,
        };
      }
      if (
        param.type === 'int[][]' &&
        (!Array.isArray(val) ||
          val.some((row) => !Array.isArray(row) || row.some((x) => !Number.isInteger(x))))
      ) {
        return {
          ok: false,
          error: `Parameter "${param.name}" must be a 2D integer array (e.g., [[1,3],[2,6]]).`,
        };
      }
      parsedArgs.push(val);
    } catch {
      return {
        ok: false,
        error: `Could not parse "${param.name}" as JSON. Strings must use double quotes.`,
      };
    }
  }

  const label = signature.params
    .map((p, idx) => `${p.name}=${JSON.stringify(parsedArgs[idx])}`)
    .join(', ');

  return { ok: true, args: parsedArgs, label };
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
