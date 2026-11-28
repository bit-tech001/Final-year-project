import vm from 'node:vm';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { performance } from 'node:perf_hooks';
import type {
  CodingCaseResult,
  CodingExecutionResponse,
  CodingLanguage,
  CodingParamType,
  CodingSignature,
  CodingTestCaseInput,
} from '../src/lib/codingTypes.ts';

const execFileAsync = promisify(execFile);

export interface SandboxExecutionRequest {
  language: CodingLanguage;
  code: string;
  functionName: string;
  signature: CodingSignature;
  testCases: CodingTestCaseInput[];
}

const VALID_TYPES = new Set<CodingParamType>([
  'int',
  'int[]',
  'int[][]',
  'string',
  'string[]',
  'boolean',
]);

function roundMs(ms: number): number {
  return Math.max(0.1, Math.round(ms * 10) / 10);
}

function sanitizeCompilerMessage(raw: string, tmpDir: string): string {
  const escapedDir = tmpDir.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return raw
    .replace(new RegExp(escapedDir + '[\\\\/]?', 'g'), '')
    .replace(/user_code\.hpp:/g, 'Line ')
    .replace(/user_solution\.py", line /g, 'Line ')
    .trim()
    .slice(0, 1800);
}

function formatInputDisplay(signature: CodingSignature, args: unknown[]): string {
  return signature.params
    .map((p, idx) => `${p.name} = ${JSON.stringify(args[idx])}`)
    .join(', ');
}

function validateRequest(req: SandboxExecutionRequest): string | null {
  if (!['JavaScript', 'Python', 'C++'].includes(req.language)) {
    return 'Unsupported language. Choose JavaScript, Python, or C++.';
  }
  if (typeof req.code !== 'string' || !req.code.trim()) {
    return 'Code editor cannot be empty.';
  }
  if (req.code.length > 32000) {
    return 'Code exceeds maximum allowed size (32 KB).';
  }
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(req.functionName)) {
    return 'Invalid target function name.';
  }
  if (
    !req.signature ||
    !Array.isArray(req.signature.params) ||
    !VALID_TYPES.has(req.signature.returnType) ||
    req.signature.params.some((p) => !VALID_TYPES.has(p.type) || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(p.name))
  ) {
    return 'Invalid function signature metadata.';
  }
  if (!Array.isArray(req.testCases) || req.testCases.length === 0 || req.testCases.length > 12) {
    return 'Provide between 1 and 12 test cases.';
  }
  return null;
}

function runJavaScriptSandbox(req: SandboxExecutionRequest): CodingExecutionResponse {
  const logsBuffer: string[] = [];
  const formatConsoleArgs = (args: unknown[]) =>
    args
      .map((item) => {
        if (typeof item === 'string') return item;
        try {
          return JSON.stringify(item);
        } catch {
          return String(item);
        }
      })
      .join(' ');

  const sandboxObj = Object.assign(Object.create(null), {
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    JSON,
    RegExp,
    Date,
    Infinity,
    NaN,
    isNaN,
    isFinite,
    parseInt,
    parseFloat,
    console: {
      log: (...a: unknown[]) => {
        if (logsBuffer.join('\n').length < 4096) logsBuffer.push(formatConsoleArgs(a));
      },
      warn: (...a: unknown[]) => {
        if (logsBuffer.join('\n').length < 4096) logsBuffer.push(formatConsoleArgs(a));
      },
      error: (...a: unknown[]) => {
        if (logsBuffer.join('\n').length < 4096) logsBuffer.push(formatConsoleArgs(a));
      },
      info: (...a: unknown[]) => {
        if (logsBuffer.join('\n').length < 4096) logsBuffer.push(formatConsoleArgs(a));
      },
    },
  });

  const context = vm.createContext(sandboxObj);

  try {
    vm.runInContext(
      `"use strict";\n${req.code}\nif (typeof ${req.functionName} !== 'function') { throw new ReferenceError('Function "${req.functionName}" is not defined.'); }`,
      context,
      { timeout: 1200, filename: 'solution.js' }
    );
  } catch (err) {
    const errObj = err as { code?: string; message?: string };
    const isTimeout = errObj?.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT';
    const message = isTimeout
      ? 'Execution timed out while initializing script (>1200ms).'
      : errObj?.message || 'Syntax error in JavaScript code.';
    return {
      verdict: isTimeout ? 'Time Limit Exceeded' : 'Compile Error',
      totalRuntimeMs: 0,
      passedCount: 0,
      totalCount: req.testCases.length,
      compileError: message,
      results: req.testCases.map((tc) => ({
        label: tc.label,
        inputDisplay: formatInputDisplay(req.signature, tc.args),
        passed: false,
        status: isTimeout ? 'Time Limit Exceeded' : 'Compile Error',
        actual: isTimeout ? 'Time Limit Exceeded' : 'Compile Error',
        expected: tc.hasExpected === false ? 'Custom Input' : JSON.stringify(tc.expected),
        stdout: logsBuffer.join('\n'),
        runtimeMs: 0,
        error: message,
      })),
    };
  }

  const results: CodingCaseResult[] = [];
  let totalRuntimeMs = 0;

  for (const tc of req.testCases) {
    logsBuffer.length = 0;
    const inputDisplay = formatInputDisplay(req.signature, tc.args);
    const hasExpected = tc.hasExpected !== false && tc.expected !== undefined;
    const expectedStr = hasExpected ? JSON.stringify(tc.expected) : 'Custom Input';
    const argsJson = JSON.stringify(tc.args);
    const t0 = performance.now();

    try {
      const outputJson = vm.runInContext(
        `(() => { const __args = JSON.parse(${JSON.stringify(argsJson)}); const __res = ${req.functionName}(...__args); return JSON.stringify(__res === undefined ? null : __res); })()`,
        context,
        { timeout: 1000, filename: 'case-runner.js' }
      ) as string;
      const elapsed = roundMs(performance.now() - t0);
      totalRuntimeMs += elapsed;
      const passed = hasExpected ? outputJson === expectedStr : true;
      results.push({
        label: tc.label,
        inputDisplay,
        passed,
        status: !hasExpected ? 'Executed' : passed ? 'Passed' : 'Wrong Answer',
        actual: outputJson ?? 'undefined',
        expected: expectedStr,
        stdout: logsBuffer.join('\n').slice(0, 2000),
        runtimeMs: elapsed,
      });
    } catch (err) {
      const elapsed = roundMs(performance.now() - t0);
      totalRuntimeMs += elapsed;
      const errObj = err as { code?: string; message?: string };
      const isTimeout = errObj?.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT';
      const msg = isTimeout
        ? 'Time Limit Exceeded (>1000ms for single test case).'
        : errObj?.message || 'Runtime exception';
      results.push({
        label: tc.label,
        inputDisplay,
        passed: false,
        status: isTimeout ? 'Time Limit Exceeded' : 'Runtime Error',
        actual: isTimeout ? 'Time Limit Exceeded' : 'Runtime Error',
        expected: expectedStr,
        stdout: logsBuffer.join('\n').slice(0, 2000),
        runtimeMs: elapsed,
        error: msg,
      });
    }
  }

  const passedCount = results.filter((r) => r.passed).length;
  const hasTle = results.some((r) => r.status === 'Time Limit Exceeded');
  const hasRuntimeErr = results.some((r) => r.status === 'Runtime Error');
  const allCustom = req.testCases.every((t) => t.hasExpected === false);
  const verdict = hasTle
    ? 'Time Limit Exceeded'
    : hasRuntimeErr
    ? 'Runtime Error'
    : allCustom
    ? 'Executed'
    : passedCount === results.length
    ? 'Accepted'
    : 'Wrong Answer';

  return {
    verdict,
    totalRuntimeMs: roundMs(totalRuntimeMs),
    passedCount,
    totalCount: results.length,
    results,
  };
}

async function runPythonSandbox(req: SandboxExecutionRequest): Promise<CodingExecutionResponse> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'edunexus-py-'));
  try {
    await fs.writeFile(path.join(tmpDir, 'user_solution.py'), req.code, 'utf8');
    await fs.writeFile(
      path.join(tmpDir, 'payload.json'),
      JSON.stringify({
        functionName: req.functionName,
        testCases: req.testCases,
      }),
      'utf8'
    );

    const runnerPy = `
import importlib.util
import io
import json
import sys
import time
import traceback
import contextlib

try:
    import resource
    resource.setrlimit(resource.RLIMIT_CPU, (2, 2))
    resource.setrlimit(resource.RLIMIT_AS, (512 * 1024 * 1024, 512 * 1024 * 1024))
except Exception:
    pass

with open('payload.json', 'r', encoding='utf-8') as f:
    payload = json.load(f)

fn_name = payload['functionName']
cases = payload['testCases']

try:
    spec = importlib.util.spec_from_file_location('user_solution', 'user_solution.py')
    if spec is None or spec.loader is None:
        raise RuntimeError('Unable to load user_solution.py')
    user_solution = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(user_solution)
except Exception:
    err_txt = traceback.format_exc()
    print('__EDUNEXUS_COMPILE_ERR__:' + json.dumps({'error': err_txt}))
    sys.exit(0)

target_fn = None
if hasattr(user_solution, 'Solution'):
    try:
        sol_inst = user_solution.Solution()
        if hasattr(sol_inst, fn_name):
            target_fn = getattr(sol_inst, fn_name)
    except Exception:
        err_txt = traceback.format_exc()
        print('__EDUNEXUS_COMPILE_ERR__:' + json.dumps({'error': err_txt}))
        sys.exit(0)

if target_fn is None and hasattr(user_solution, fn_name):
    target_fn = getattr(user_solution, fn_name)

if target_fn is None:
    print('__EDUNEXUS_COMPILE_ERR__:' + json.dumps({'error': f'Function or Solution.{fn_name} not defined.'}))
    sys.exit(0)

results = []
for tc in cases:
    buf = io.StringIO()
    t0 = time.perf_counter()
    try:
        args_copy = json.loads(json.dumps(tc['args']))
        with contextlib.redirect_stdout(buf):
            res = target_fn(*args_copy)
        elapsed_ms = max(0.1, round((time.perf_counter() - t0) * 1000, 1))
        actual_json = json.dumps(res, separators=(',', ':'))
        has_exp = tc.get('hasExpected', True) and ('expected' in tc)
        expected_json = json.dumps(tc.get('expected'), separators=(',', ':')) if has_exp else 'Custom Input'
        passed = (actual_json == expected_json) if has_exp else True
        results.append({
            'label': tc['label'],
            'passed': passed,
            'status': 'Executed' if not has_exp else ('Passed' if passed else 'Wrong Answer'),
            'actual': actual_json,
            'expected': expected_json,
            'stdout': buf.getvalue()[:2000],
            'runtimeMs': elapsed_ms,
        })
    except Exception:
        elapsed_ms = max(0.1, round((time.perf_counter() - t0) * 1000, 1))
        has_exp = tc.get('hasExpected', True) and ('expected' in tc)
        expected_json = json.dumps(tc.get('expected'), separators=(',', ':')) if has_exp else 'Custom Input'
        results.append({
            'label': tc['label'],
            'passed': False,
            'status': 'Runtime Error',
            'actual': 'Runtime Error',
            'expected': expected_json,
            'stdout': buf.getvalue()[:2000],
            'runtimeMs': elapsed_ms,
            'error': traceback.format_exc()[-1200:],
        })

print('__EDUNEXUS_RESULT__:' + json.dumps(results))
`;
    await fs.writeFile(path.join(tmpDir, 'runner.py'), runnerPy, 'utf8');

    const { stdout, stderr } = await execFileAsync('python3', ['-I', '-B', 'runner.py'], {
      cwd: tmpDir,
      timeout: 3000,
      maxBuffer: 512 * 1024,
      env: {
        PATH: '/usr/bin:/bin',
        HOME: tmpDir,
        PYTHONDONTWRITEBYTECODE: '1',
      },
    });

    const lines = stdout.split(/\r?\n/);
    const compileErrLine = lines.find((l) => l.startsWith('__EDUNEXUS_COMPILE_ERR__:'));
    if (compileErrLine) {
      const parsed = JSON.parse(compileErrLine.slice('__EDUNEXUS_COMPILE_ERR__:'.length)) as {
        error: string;
      };
      const cleanErr = sanitizeCompilerMessage(parsed.error, tmpDir);
      return {
        verdict: 'Compile Error',
        totalRuntimeMs: 0,
        passedCount: 0,
        totalCount: req.testCases.length,
        compileError: cleanErr,
        results: req.testCases.map((tc) => ({
          label: tc.label,
          inputDisplay: formatInputDisplay(req.signature, tc.args),
          passed: false,
          status: 'Compile Error',
          actual: 'Compile Error',
          expected: tc.hasExpected === false ? 'Custom Input' : JSON.stringify(tc.expected),
          stdout: '',
          runtimeMs: 0,
          error: cleanErr,
        })),
      };
    }

    const resLine = lines.find((l) => l.startsWith('__EDUNEXUS_RESULT__:'));
    if (!resLine) {
      const errMsg = sanitizeCompilerMessage(stderr || stdout || 'Python runner failed.', tmpDir);
      return {
        verdict: 'Runtime Error',
        totalRuntimeMs: 0,
        passedCount: 0,
        totalCount: req.testCases.length,
        compileError: errMsg,
        results: req.testCases.map((tc) => ({
          label: tc.label,
          inputDisplay: formatInputDisplay(req.signature, tc.args),
          passed: false,
          status: 'Runtime Error',
          actual: 'Runtime Error',
          expected: tc.hasExpected === false ? 'Custom Input' : JSON.stringify(tc.expected),
          stdout: '',
          runtimeMs: 0,
          error: errMsg,
        })),
      };
    }

    const rawCases = JSON.parse(resLine.slice('__EDUNEXUS_RESULT__:'.length)) as Array<{
      label: string;
      passed: boolean;
      status: CodingCaseResult['status'];
      actual: string;
      expected: string;
      stdout: string;
      runtimeMs: number;
      error?: string;
    }>;

    const results: CodingCaseResult[] = rawCases.map((item, idx) => ({
      ...item,
      inputDisplay: formatInputDisplay(req.signature, req.testCases[idx]?.args ?? []),
      error: item.error ? sanitizeCompilerMessage(item.error, tmpDir) : undefined,
    }));

    const passedCount = results.filter((r) => r.passed).length;
    const totalRuntimeMs = roundMs(results.reduce((s, r) => s + r.runtimeMs, 0));
    const hasRuntimeErr = results.some((r) => r.status === 'Runtime Error');
    const allCustom = req.testCases.every((t) => t.hasExpected === false);

    return {
      verdict: hasRuntimeErr
        ? 'Runtime Error'
        : allCustom
        ? 'Executed'
        : passedCount === results.length
        ? 'Accepted'
        : 'Wrong Answer',
      totalRuntimeMs,
      passedCount,
      totalCount: results.length,
      results,
    };
  } catch (err) {
    const errObj = err as { killed?: boolean; signal?: string; message?: string; stderr?: string };
    const isTimeout = errObj?.killed || errObj?.signal === 'SIGTERM' || errObj?.signal === 'SIGKILL';
    const msg = isTimeout
      ? 'Time Limit Exceeded (>3000ms total Python execution).'
      : sanitizeCompilerMessage(errObj?.stderr || errObj?.message || 'Execution failed.', tmpDir);
    return {
      verdict: isTimeout ? 'Time Limit Exceeded' : 'Runtime Error',
      totalRuntimeMs: 0,
      passedCount: 0,
      totalCount: req.testCases.length,
      compileError: msg,
      results: req.testCases.map((tc) => ({
        label: tc.label,
        inputDisplay: formatInputDisplay(req.signature, tc.args),
        passed: false,
        status: isTimeout ? 'Time Limit Exceeded' : 'Runtime Error',
        actual: isTimeout ? 'Time Limit Exceeded' : 'Runtime Error',
        expected: tc.hasExpected === false ? 'Custom Input' : JSON.stringify(tc.expected),
        stdout: '',
        runtimeMs: 0,
        error: msg,
      })),
    };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

function cppTypeName(t: CodingParamType): string {
  switch (t) {
    case 'int':
      return 'int';
    case 'boolean':
      return 'bool';
    case 'string':
      return 'string';
    case 'int[]':
      return 'vector<int>';
    case 'string[]':
      return 'vector<string>';
    case 'int[][]':
      return 'vector<vector<int>>';
  }
}

function cppLiteral(val: unknown, t: CodingParamType): string {
  if (t === 'int') return String(Number(val) | 0);
  if (t === 'boolean') return val ? 'true' : 'false';
  if (t === 'string') return JSON.stringify(String(val ?? ''));
  if (t === 'int[]') {
    const arr = Array.isArray(val) ? val.map((x) => Number(x) | 0) : [];
    return `vector<int>{${arr.join(', ')}}`;
  }
  if (t === 'string[]') {
    const arr = Array.isArray(val) ? val.map((x) => JSON.stringify(String(x ?? ''))) : [];
    return `vector<string>{${arr.join(', ')}}`;
  }
  if (t === 'int[][]') {
    const rows = Array.isArray(val)
      ? val.map(
          (r) =>
            `vector<int>{${(Array.isArray(r) ? r : []).map((x) => Number(x) | 0).join(', ')}}`
        )
      : [];
    return `vector<vector<int>>{${rows.join(', ')}}`;
  }
  return '0';
}

function cppSerializerExpr(varName: string, t: CodingParamType): string {
  switch (t) {
    case 'int':
      return `toJsonInt(${varName})`;
    case 'boolean':
      return `toJsonBool(${varName})`;
    case 'string':
      return `toJsonStr(${varName})`;
    case 'int[]':
      return `toJsonVecInt(${varName})`;
    case 'string[]':
      return `toJsonVecStr(${varName})`;
    case 'int[][]':
      return `toJsonVecVecInt(${varName})`;
  }
}

async function runCppSandbox(req: SandboxExecutionRequest): Promise<CodingExecutionResponse> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'edunexus-cpp-'));
  try {
    await fs.writeFile(path.join(tmpDir, 'user_code.hpp'), req.code, 'utf8');

    const hasSolutionClass = /\b(?:class|struct)\s+Solution\b/.test(req.code);
    const callTarget = hasSolutionClass ? `__sol.${req.functionName}` : req.functionName;

    const caseBlocks = req.testCases
      .map((tc, idx) => {
        const argDecls = req.signature.params
          .map(
            (p, pIdx) =>
              `${cppTypeName(p.type)} __arg_${idx}_${pIdx} = ${cppLiteral(tc.args[pIdx], p.type)};`
          )
          .join('\n      ');
        const argCallList = req.signature.params
          .map((_, pIdx) => `__arg_${idx}_${pIdx}`)
          .join(', ');
        const retType = cppTypeName(req.signature.returnType);
        const serializedActual = cppSerializerExpr(`__out_${idx}`, req.signature.returnType);

        return `
    {
      ${argDecls}
      std::ostringstream __cap;
      std::streambuf* __oldBuf = std::cout.rdbuf(__cap.rdbuf());
      auto __t0 = std::chrono::steady_clock::now();
      ${hasSolutionClass ? 'Solution __sol;' : ''}
      ${retType} __out_${idx} = ${callTarget}(${argCallList});
      auto __t1 = std::chrono::steady_clock::now();
      std::cout.rdbuf(__oldBuf);
      double __ms = std::max(0.1, std::round(std::chrono::duration<double, std::milli>(__t1 - __t0).count() * 10.0) / 10.0);
      std::string __actualJson = ${serializedActual};
      std::string __stdoutStr = __cap.str();
      if (__stdoutStr.size() > 2000) __stdoutStr.resize(2000);
      std::cout << "__EDUNEXUS_CASE_JSON__:{\\"idx\\":" << ${idx}
                << ",\\"ms\\":" << __ms
                << ",\\"actual\\":" << toJsonStr(__actualJson)
                << ",\\"stdout\\":" << toJsonStr(__stdoutStr)
                << "}\\n";
    }`;
      })
      .join('\n');

    const mainCpp = `
#include <iostream>
#include <vector>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <map>
#include <set>
#include <stack>
#include <queue>
#include <deque>
#include <algorithm>
#include <numeric>
#include <sstream>
#include <chrono>
#include <cmath>
#include <climits>
#include <limits>
using namespace std;

#include "user_code.hpp"

namespace __edunexus_harness {
  std::string toJsonInt(long long v) { return std::to_string(v); }
  std::string toJsonBool(bool v) { return v ? "true" : "false"; }
  std::string toJsonStr(const std::string& s) {
    std::string out = "\\"";
    for (unsigned char c : s) {
      if (c == '\\\\') out += "\\\\\\\\";
      else if (c == '\\"') out += "\\\\\\"";
      else if (c == '\\n') out += "\\\\n";
      else if (c == '\\r') out += "\\\\r";
      else if (c == '\\t') out += "\\\\t";
      else if (c < 0x20) {
        char buf[8];
        snprintf(buf, sizeof(buf), "\\\\u%04x", c);
        out += buf;
      } else out += static_cast<char>(c);
    }
    out += "\\"";
    return out;
  }
  std::string toJsonVecInt(const std::vector<int>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
      if (i > 0) out += ",";
      out += std::to_string(v[i]);
    }
    out += "]";
    return out;
  }
  std::string toJsonVecStr(const std::vector<string>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
      if (i > 0) out += ",";
      out += toJsonStr(v[i]);
    }
    out += "]";
    return out;
  }
  std::string toJsonVecVecInt(const std::vector<std::vector<int>>& v) {
    std::string out = "[";
    for (size_t i = 0; i < v.size(); ++i) {
      if (i > 0) out += ",";
      out += toJsonVecInt(v[i]);
    }
    out += "]";
    return out;
  }
}

int main() {
  using namespace __edunexus_harness;
  try {
    ${caseBlocks}
  } catch (const std::exception& ex) {
    std::cerr << "Uncaught std::exception: " << ex.what() << "\\n";
    return 2;
  } catch (...) {
    std::cerr << "Uncaught unknown C++ exception\\n";
    return 2;
  }
  return 0;
}
`;
    await fs.writeFile(path.join(tmpDir, 'main.cpp'), mainCpp, 'utf8');

    try {
      await execFileAsync('g++', ['-std=c++17', '-O2', 'main.cpp', '-o', 'runner'], {
        cwd: tmpDir,
        timeout: 8000,
        maxBuffer: 512 * 1024,
        env: { PATH: '/usr/bin:/bin', TMPDIR: tmpDir },
      });
    } catch (compileErr) {
      const errObj = compileErr as { stderr?: string; message?: string };
      const cleanErr = sanitizeCompilerMessage(
        errObj?.stderr || errObj?.message || 'C++ compilation failed.',
        tmpDir
      );
      return {
        verdict: 'Compile Error',
        totalRuntimeMs: 0,
        passedCount: 0,
        totalCount: req.testCases.length,
        compileError: cleanErr,
        results: req.testCases.map((tc) => ({
          label: tc.label,
          inputDisplay: formatInputDisplay(req.signature, tc.args),
          passed: false,
          status: 'Compile Error',
          actual: 'Compile Error',
          expected: tc.hasExpected === false ? 'Custom Input' : JSON.stringify(tc.expected),
          stdout: '',
          runtimeMs: 0,
          error: cleanErr,
        })),
      };
    }

    const { stdout } = await execFileAsync(path.join(tmpDir, 'runner'), [], {
      cwd: tmpDir,
      timeout: 2000,
      maxBuffer: 512 * 1024,
      env: { PATH: '/usr/bin:/bin' },
    });

    const parsedByIdx = new Map<
      number,
      { ms: number; actual: string; stdout: string }
    >();

    for (const line of stdout.split(/\r?\n/)) {
      if (!line.startsWith('__EDUNEXUS_CASE_JSON__:')) continue;
      try {
        const parsed = JSON.parse(line.slice('__EDUNEXUS_CASE_JSON__:'.length)) as {
          idx: number;
          ms: number;
          actual: string;
          stdout: string;
        };
        parsedByIdx.set(parsed.idx, {
          ms: parsed.ms,
          actual: parsed.actual,
          stdout: parsed.stdout,
        });
      } catch {
        // Ignore malformed lines
      }
    }

    const results: CodingCaseResult[] = req.testCases.map((tc, idx) => {
      const inputDisplay = formatInputDisplay(req.signature, tc.args);
      const hasExpected = tc.hasExpected !== false && tc.expected !== undefined;
      const expectedStr = hasExpected ? JSON.stringify(tc.expected) : 'Custom Input';
      const entry = parsedByIdx.get(idx);
      if (!entry) {
        return {
          label: tc.label,
          inputDisplay,
          passed: false,
          status: 'Runtime Error',
          actual: 'No output',
          expected: expectedStr,
          stdout: '',
          runtimeMs: 0,
          error: 'Program terminated before producing test result.',
        };
      }
      const passed = hasExpected ? entry.actual === expectedStr : true;
      return {
        label: tc.label,
        inputDisplay,
        passed,
        status: !hasExpected ? 'Executed' : passed ? 'Passed' : 'Wrong Answer',
        actual: entry.actual,
        expected: expectedStr,
        stdout: entry.stdout,
        runtimeMs: entry.ms,
      };
    });

    const passedCount = results.filter((r) => r.passed).length;
    const totalRuntimeMs = roundMs(results.reduce((s, r) => s + r.runtimeMs, 0));
    const hasRuntimeErr = results.some((r) => r.status === 'Runtime Error');
    const allCustom = req.testCases.every((t) => t.hasExpected === false);

    return {
      verdict: hasRuntimeErr
        ? 'Runtime Error'
        : allCustom
        ? 'Executed'
        : passedCount === results.length
        ? 'Accepted'
        : 'Wrong Answer',
      totalRuntimeMs,
      passedCount,
      totalCount: results.length,
      results,
    };
  } catch (err) {
    const errObj = err as { killed?: boolean; signal?: string; stderr?: string; message?: string };
    const isTimeout = errObj?.killed || errObj?.signal === 'SIGTERM' || errObj?.signal === 'SIGKILL';
    const msg = isTimeout
      ? 'Time Limit Exceeded (>2000ms C++ execution).'
      : sanitizeCompilerMessage(errObj?.stderr || errObj?.message || 'C++ runtime error.', tmpDir);
    return {
      verdict: isTimeout ? 'Time Limit Exceeded' : 'Runtime Error',
      totalRuntimeMs: 0,
      passedCount: 0,
      totalCount: req.testCases.length,
      compileError: msg,
      results: req.testCases.map((tc) => ({
        label: tc.label,
        inputDisplay: formatInputDisplay(req.signature, tc.args),
        passed: false,
        status: isTimeout ? 'Time Limit Exceeded' : 'Runtime Error',
        actual: isTimeout ? 'Time Limit Exceeded' : 'Runtime Error',
        expected: tc.hasExpected === false ? 'Custom Input' : JSON.stringify(tc.expected),
        stdout: '',
        runtimeMs: 0,
        error: msg,
      })),
    };
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function executeCodeInSandbox(
  req: SandboxExecutionRequest
): Promise<CodingExecutionResponse> {
  const validationError = validateRequest(req);
  if (validationError) {
    return {
      verdict: 'Compile Error',
      totalRuntimeMs: 0,
      passedCount: 0,
      totalCount: Array.isArray(req.testCases) ? req.testCases.length : 0,
      compileError: validationError,
      results: [],
    };
  }

  if (req.language === 'JavaScript') {
    return runJavaScriptSandbox(req);
  }
  if (req.language === 'Python') {
    return runPythonSandbox(req);
  }
  return runCppSandbox(req);
}
