import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';
import { executeCodeInSandbox, type SandboxExecutionRequest } from './server/codeSandbox.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(getAiClient()) });
  });

  // 1. RAG-grounded Study Assistant Chat
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in Secrets. Add a valid key in Settings > Secrets to run live AI Study Assistant queries.',
      });
      return;
    }

    const { question, courseTitle, chunks, language = 'English', history = [] } = req.body as {
      question?: string;
      courseTitle?: string;
      chunks?: Array<{ source: string; page: number; content: string }>;
      language?: string;
      history?: Array<{ role: 'user' | 'assistant'; text: string }>;
    };

    if (!question || !question.trim()) {
      res.status(400).json({ error: 'Question is required.' });
      return;
    }

    const contextBlock = (chunks || [])
      .map((c, idx) => `[Source ${idx + 1}: ${c.source}, p.${c.page}]\n${c.content}`)
      .join('\n\n');

    const conversationHistory = history
      .slice(-6)
      .map((h) => `${h.role === 'user' ? 'Student' : 'Assistant'}: ${h.text}`)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `${conversationHistory ? `Prior Conversation:\n${conversationHistory}\n\n` : ''}Retrieved Course Excerpts for ${courseTitle || 'Course'}:\n${contextBlock || 'No matching excerpt found.'}\n\nStudent Question: ${question}`,
        config: {
          systemInstruction: `You are EduNexus AI Study Assistant for university students. Answer in ${language}. Base your explanation strictly on the provided Retrieved Course Excerpts when relevant, and cite sources inline like [Source 1, p.14]. If the retrieved excerpts do not cover the question, clearly state what is outside the uploaded material before offering brief foundational context. Keep explanations structured, clear, and concise (under 220 words).`,
        },
      });

      res.json({
        answer: response.text || 'No response returned by model.',
        citations: (chunks || []).map((c) => `${c.source} · p.${c.page}`),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to reach Gemini API.';
      res.status(500).json({ error: message });
    }
  });

  // 2. AI Notes, Flashcards & Quiz Generator
  app.post('/api/ai/generate-study-pack', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in Secrets. Add a valid key in Settings > Secrets to generate custom AI study packs.',
      });
      return;
    }

    const { topic, courseTitle, materialText } = req.body as {
      topic?: string;
      courseTitle?: string;
      materialText?: string;
    };

    if (!topic?.trim()) {
      res.status(400).json({ error: 'Topic is required.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Course: ${courseTitle || 'University Course'}\nTopic: ${topic}\nSource Material:\n${materialText || topic}`,
        config: {
          systemInstruction:
            'Generate a concise, high-utility university study pack based on the source material.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summaryBullets: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    front: { type: Type.STRING },
                    back: { type: Type.STRING },
                  },
                },
              },
              quiz: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate study pack.';
      res.status(500).json({ error: message });
    }
  });

  // 3. AI Faculty Agent Lecture Plan Generator
  app.post('/api/ai/agent-lecture-plan', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured in Secrets. Add a valid key in Settings > Secrets to draft a new AI lecture plan.',
      });
      return;
    }

    const { courseTitle, topic, durationMinutes, materialSummary } = req.body as {
      courseTitle?: string;
      topic?: string;
      durationMinutes?: number;
      materialSummary?: string;
    };

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Course: ${courseTitle}\nTopic: ${topic}\nDuration: ${durationMinutes || 50} minutes\nApproved Material: ${materialSummary}`,
        config: {
          systemInstruction:
            'Draft a structured university lecture plan for an AI Faculty Agent substituting for an absent professor. Include 4 clear teaching segments with speaking scripts.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
              segments: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    durationMin: { type: Type.INTEGER },
                    keyPoint: { type: Type.STRING },
                    script: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to draft lecture plan.';
      res.status(500).json({ error: message });
    }
  });

  // 4. AI Faculty Agent Classroom Q&A
  app.post('/api/ai/agent-qa', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Secrets for live AI Faculty Q&A.',
      });
      return;
    }

    const { studentQuestion, courseTitle, topic, approvedNotes } = req.body as {
      studentQuestion?: string;
      courseTitle?: string;
      topic?: string;
      approvedNotes?: string;
    };

    if (!studentQuestion?.trim()) {
      res.status(400).json({ error: 'Question cannot be empty.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Course: ${courseTitle}\nLecture Topic: ${topic}\nApproved Notes:\n${approvedNotes}\n\nStudent asks in live chat: ${studentQuestion}`,
        config: {
          systemInstruction:
            'You are an AI Faculty Teaching Agent conducting a scheduled university lecture. Identify yourself concisely when helpful, stay strictly within the approved course knowledge scope, never alter grades, and answer in 2-4 clear sentences.',
        },
      });
      res.json({ reply: response.text || 'I will log this question for the course instructor.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI Faculty Agent request failed.';
      res.status(500).json({ error: message });
    }
  });

  // 5. AI Resume Analyzer
  app.post('/api/ai/analyze-resume', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Secrets for live AI Resume Analysis.',
      });
      return;
    }

    const { resumeText, targetRole } = req.body as { resumeText?: string; targetRole?: string };
    if (!resumeText?.trim()) {
      res.status(400).json({ error: 'Resume text is required.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Target Role: ${targetRole || 'Software Engineer'}\n\nResume Content:\n${resumeText}`,
        config: {
          systemInstruction:
            'Evaluate this student resume for technical placement readiness and ATS alignment.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              atsScore: { type: Type.INTEGER },
              detectedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
              summary: { type: Type.STRING },
            },
          },
        },
      });
      res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Resume analysis failed.';
      res.status(500).json({ error: message });
    }
  });

  // 6. DSA Hint Generator
  app.post('/api/ai/dsa-hint', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Secrets for AI DSA Hints.',
      });
      return;
    }

    const { problemTitle, description, currentCode } = req.body as {
      problemTitle?: string;
      description?: string;
      currentCode?: string;
    };

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Problem: ${problemTitle}\nDescription: ${description}\nStudent Code:\n${currentCode || '(none yet)'}`,
        config: {
          systemInstruction:
            'Give a helpful Socratic hint (2-3 sentences) without revealing the complete solution code. Point out time/space complexity considerations.',
        },
      });
      res.json({ hint: response.text || 'Consider using a hash map or two-pointer invariant.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'DSA hint request failed.';
      res.status(500).json({ error: message });
    }
  });

  // 7. AI Mock Interviewer (FR-14)
  app.post('/api/ai/mock-interview', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Secrets for live AI Mock Interviews.',
      });
      return;
    }

    const { roleTitle, company, question, studentAnswer } = req.body as {
      roleTitle?: string;
      company?: string;
      question?: string;
      studentAnswer?: string;
    };

    if (!studentAnswer?.trim()) {
      res.status(400).json({ error: 'Interview answer is required.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Target Role: ${roleTitle || 'Software Engineer'} at ${company || 'Tech Co'}\nInterview Question: ${question}\nCandidate Answer: ${studentAnswer}`,
        config: {
          systemInstruction:
            'Evaluate the candidate interview answer concisely. Return constructive technical + communication feedback and a follow-up question in 3-5 sentences.',
        },
      });
      res.json({ feedback: response.text || 'Good structure. Consider quantifying latency or complexity bounds.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Mock interview evaluation failed.';
      res.status(500).json({ error: message });
    }
  });

  // 8. AI-Assisted Assignment / Descriptive Answer Evaluation Suggestion (FR-09 / FR-10)
  app.post('/api/ai/evaluate-descriptive', async (req: Request, res: Response) => {
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in Secrets for AI evaluation suggestions.',
      });
      return;
    }

    const { prompt, submissionText, maxMarks } = req.body as {
      prompt?: string;
      submissionText?: string;
      maxMarks?: number;
    };

    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        contents: `Rubric/Prompt: ${prompt}\nMax Marks: ${maxMarks || 20}\nStudent Submission: ${submissionText}`,
        config: {
          systemInstruction:
            'Suggest a fair numeric score and 2 sentences of constructive academic feedback for faculty review.',
        },
      });
      res.json({ suggestion: response.text || 'Suggested review ready.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AI evaluation suggestion failed.';
      res.status(500).json({ error: message });
    }
  });

  // 9. Real-time Multi-Language Code Execution Sandbox (LeetCode-style Arena)
  app.post('/api/code/execute', async (req: Request, res: Response) => {
    try {
      const payload = req.body as Partial<SandboxExecutionRequest>;
      if (!payload || typeof payload !== 'object') {
        res.status(400).json({ error: 'Invalid request body.' });
        return;
      }
      const result = await executeCodeInSandbox({
        language: payload.language as SandboxExecutionRequest['language'],
        code: payload.code ?? '',
        functionName: payload.functionName ?? '',
        signature: payload.signature as SandboxExecutionRequest['signature'],
        testCases: Array.isArray(payload.testCases) ? payload.testCases : [],
      });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sandbox execution failed.';
      res.status(500).json({ error: message });
    }
  });

  // Vite dev middleware or production static files
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EduNexus AI server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
