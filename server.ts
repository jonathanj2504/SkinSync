import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import type {
  ProductEvaluationInput,
  RoutineFormInput,
  RoutineModificationInput,
  SessionContextPayload,
} from './shared/types.ts';
import {
  detectUrgentMedicalKeywords,
  evaluateProduct,
  generateRoutine,
  modifyRoutine,
  sendFollowUpChat,
} from './server/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function sanitizeString(value: unknown, maxLength = 2000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function sanitizeStringArray(value: unknown, maxItems = 20): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, 200))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeRoutineInput(raw: unknown): RoutineFormInput {
  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const validSkinTypes = new Set(['oily', 'dry', 'combination', 'normal', 'sensitive', 'unsure', '']);
  const validAllergies = new Set(['known', 'none', 'unsure', '']);
  const validLengths = new Set(['', 'minimal', 'balanced', 'comprehensive', 'no-preference']);

  const skinTypeRaw = sanitizeString(obj.skinType, 40);
  const allergiesRaw = sanitizeString(obj.allergiesStatus, 20);
  const lengthRaw = sanitizeString(obj.routineLength, 30);

  return {
    skinType: (validSkinTypes.has(skinTypeRaw) ? skinTypeRaw : '') as RoutineFormInput['skinType'],
    concerns: sanitizeStringArray(obj.concerns),
    customConcerns: sanitizeString(obj.customConcerns, 600),
    allergiesStatus: (validAllergies.has(allergiesRaw) ? allergiesRaw : '') as RoutineFormInput['allergiesStatus'],
    allergiesDetails: sanitizeString(obj.allergiesDetails, 600),
    existingProducts: sanitizeString(obj.existingProducts, 1500),
    budgetAmount: sanitizeString(obj.budgetAmount, 40),
    budgetCurrency: sanitizeString(obj.budgetCurrency, 12) || 'USD',
    preferredBrands: sanitizeString(obj.preferredBrands, 400),
    routineLength: (validLengths.has(lengthRaw) ? lengthRaw : '') as RoutineFormInput['routineLength'],
  };
}

function sanitizeEvaluationInput(raw: unknown): ProductEvaluationInput {
  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const validSkinTypes = new Set(['oily', 'dry', 'combination', 'normal', 'sensitive', 'unsure', '']);
  const validAllergies = new Set(['known', 'none', 'unsure', '']);
  const skinTypeRaw = sanitizeString(obj.skinType, 40);
  const allergiesRaw = sanitizeString(obj.allergiesStatus, 20);

  return {
    productName: sanitizeString(obj.productName, 300),
    ingredientsAndConcentrations: sanitizeString(obj.ingredientsAndConcentrations, 3000),
    skinType: (validSkinTypes.has(skinTypeRaw) ? skinTypeRaw : '') as ProductEvaluationInput['skinType'],
    concerns: sanitizeString(obj.concerns, 600),
    otherProducts: sanitizeString(obj.otherProducts, 1500),
    allergiesStatus: (validAllergies.has(allergiesRaw)
      ? allergiesRaw
      : '') as ProductEvaluationInput['allergiesStatus'],
    allergiesDetails: sanitizeString(obj.allergiesDetails, 600),
  };
}

function sanitizeSession(raw: unknown): SessionContextPayload {
  const obj = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const chatHistoryRaw = Array.isArray(obj.chatHistory) ? obj.chatHistory : [];
  const chatHistory = chatHistoryRaw
    .filter((entry): entry is { role: 'user' | 'model'; text: string } => {
      if (typeof entry !== 'object' || entry === null) return false;
      const rec = entry as Record<string, unknown>;
      return (rec.role === 'user' || rec.role === 'model') && typeof rec.text === 'string';
    })
    .slice(-20)
    .map((entry) => ({
      role: entry.role,
      text: entry.text.slice(0, 3000),
    }));

  return {
    routineInput: sanitizeRoutineInput(obj.routineInput),
    lastEvaluationInput: obj.lastEvaluationInput ? sanitizeEvaluationInput(obj.lastEvaluationInput) : null,
    activeResult: (obj.activeResult as SessionContextPayload['activeResult']) ?? null,
    chatHistory,
  };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/skinsync/routine', async (req, res) => {
    try {
      const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<string, unknown>;
      const input = sanitizeRoutineInput(body.input);
      const clarificationAnswer = sanitizeString(body.clarificationAnswer, 1500);
      const session = body.session ? sanitizeSession(body.session) : undefined;

      const isUrgent = detectUrgentMedicalKeywords([
        input.customConcerns,
        input.allergiesDetails,
        input.existingProducts,
        clarificationAnswer,
      ]);

      if (!isUrgent && !clarificationAnswer) {
        const hasConcerns = input.concerns.length > 0 || input.customConcerns.length > 0;
        const hasAllergies =
          input.allergiesStatus === 'none' ||
          input.allergiesStatus === 'unsure' ||
          (input.allergiesStatus === 'known' && input.allergiesDetails.length > 0);

        if (!input.skinType || !hasConcerns || !hasAllergies) {
          res.status(400).json({
            error: 'Please complete all required fields (skin type, primary concerns, and allergies/sensitivities).',
          });
          return;
        }
      }

      const result = await generateRoutine(input, clarificationAnswer || undefined, session);
      res.json(result);
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode || 500;
      const message =
        error instanceof Error ? error.message : 'Unable to generate your skincare routine. Please try again.';
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/skinsync/evaluate', async (req, res) => {
    try {
      const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<string, unknown>;
      const input = sanitizeEvaluationInput(body.input);
      const clarificationAnswer = sanitizeString(body.clarificationAnswer, 1500);
      const session = body.session ? sanitizeSession(body.session) : undefined;

      const isUrgent = detectUrgentMedicalKeywords([
        input.productName,
        input.ingredientsAndConcentrations,
        input.concerns,
        input.otherProducts,
        input.allergiesDetails,
        clarificationAnswer,
      ]);

      if (!isUrgent && !clarificationAnswer && !input.productName) {
        res.status(400).json({
          error: 'Please enter the product name you would like SkinSync to evaluate.',
        });
        return;
      }

      const result = await evaluateProduct(input, session, clarificationAnswer || undefined);
      res.json(result);
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode || 500;
      const message = error instanceof Error ? error.message : 'Unable to evaluate this product. Please try again.';
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/skinsync/modify', async (req, res) => {
    try {
      const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<string, unknown>;
      const rawInput = (typeof body.input === 'object' && body.input !== null ? body.input : {}) as Record<
        string,
        unknown
      >;
      const input: RoutineModificationInput = {
        instruction: sanitizeString(rawInput.instruction, 2000),
        pastedRoutine: sanitizeString(rawInput.pastedRoutine, 4000),
        useSessionRoutine: Boolean(rawInput.useSessionRoutine),
      };
      const clarificationAnswer = sanitizeString(body.clarificationAnswer, 1500);
      const session = sanitizeSession(body.session);

      const isUrgent = detectUrgentMedicalKeywords([
        input.instruction,
        input.pastedRoutine,
        clarificationAnswer,
      ]);

      if (!isUrgent && !clarificationAnswer) {
        if (!input.instruction) {
          res.status(400).json({
            error: 'Please enter instructions describing how you would like to modify the routine.',
          });
          return;
        }
        const hasSessionRoutine = Boolean(input.useSessionRoutine && session.activeResult?.routine);
        if (!hasSessionRoutine && !input.pastedRoutine) {
          res.status(400).json({
            error: 'Please paste an existing routine to modify, or generate a routine first.',
          });
          return;
        }
      }

      const result = await modifyRoutine(input, session, clarificationAnswer || undefined);
      res.json(result);
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode || 500;
      const message = error instanceof Error ? error.message : 'Unable to modify your routine. Please try again.';
      res.status(statusCode).json({ error: message });
    }
  });

  app.post('/api/skinsync/chat', async (req, res) => {
    try {
      const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<string, unknown>;
      const message = sanitizeString(body.message, 2000);
      const session = sanitizeSession(body.session);

      if (!message) {
        res.status(400).json({ error: 'Please enter a question to continue.' });
        return;
      }

      const result = await sendFollowUpChat(message, session);
      res.json(result);
    } catch (error) {
      const statusCode = (error as { statusCode?: number }).statusCode || 500;
      const message =
        error instanceof Error ? error.message : 'Unable to process your follow-up question. Please try again.';
      res.status(statusCode).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`SkinSync server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SkinSync server:', err);
  process.exit(1);
});
