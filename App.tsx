import { useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import type {
  ActivityMode,
  ChatMessage,
  ProductEvaluationInput,
  RoutineFormInput,
  RoutineModificationInput,
  SessionContextPayload,
  SkinSyncResponse,
} from '../shared/types.ts';
import {
  requestFollowUpChat,
  requestProductEvaluation,
  requestRoutineGeneration,
  requestRoutineModification,
} from './utils/api.ts';
import { EvaluateForm } from './components/EvaluateForm.tsx';
import { Header } from './components/Header.tsx';
import { HomeView } from './components/HomeView.tsx';
import { ModifyForm } from './components/ModifyForm.tsx';
import { ResultsView } from './components/ResultsView.tsx';
import { RoutineForm } from './components/RoutineForm.tsx';

const INITIAL_ROUTINE_INPUT: RoutineFormInput = {
  skinType: '',
  concerns: [],
  customConcerns: '',
  allergiesStatus: '',
  allergiesDetails: '',
  existingProducts: '',
  budgetAmount: '',
  budgetCurrency: 'USD',
  preferredBrands: '',
  routineLength: '',
};

const INITIAL_EVALUATION_INPUT: ProductEvaluationInput = {
  productName: '',
  ingredientsAndConcentrations: '',
  skinType: '',
  concerns: '',
  otherProducts: '',
  allergiesStatus: '',
  allergiesDetails: '',
};

const INITIAL_MODIFY_INPUT: RoutineModificationInput = {
  instruction: '',
  pastedRoutine: '',
  useSessionRoutine: true,
};

export default function App() {
  const [mode, setMode] = useState<ActivityMode>('home');
  const [showResults, setShowResults] = useState(false);

  const [routineInput, setRoutineInput] = useState<RoutineFormInput>(INITIAL_ROUTINE_INPUT);
  const [evalInput, setEvalInput] = useState<ProductEvaluationInput>(INITIAL_EVALUATION_INPUT);
  const [modifyInput, setModifyInput] = useState<RoutineModificationInput>(INITIAL_MODIFY_INPUT);

  const [activeResult, setActiveResult] = useState<SkinSyncResponse | null>(null);
  const [lastActiveActivity, setLastActiveActivity] = useState<'create' | 'evaluate' | 'modify'>('create');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryAction, setRetryAction] = useState<(() => void) | null>(null);

  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [lastChatMessage, setLastChatMessage] = useState<string | null>(null);

  const buildSessionPayload = (): SessionContextPayload => ({
    routineInput,
    lastEvaluationInput: evalInput.productName ? evalInput : null,
    activeResult,
    chatHistory: chatMessages.map((m) => ({ role: m.role, text: m.text })),
  });

  const handleNavigate = (nextMode: ActivityMode) => {
    setError(null);
    setMode(nextMode);
    setShowResults(false);

    if (nextMode === 'evaluate') {
      setEvalInput((prev) => ({
        ...prev,
        skinType: prev.skinType || routineInput.skinType,
        concerns:
          prev.concerns ||
          [...routineInput.concerns, routineInput.customConcerns.trim()].filter(Boolean).join(', '),
        otherProducts: prev.otherProducts || routineInput.existingProducts,
        allergiesStatus: prev.allergiesStatus || routineInput.allergiesStatus,
        allergiesDetails: prev.allergiesDetails || routineInput.allergiesDetails,
      }));
    }

    if (nextMode === 'modify') {
      setModifyInput((prev) => ({
        ...prev,
        useSessionRoutine: Boolean(activeResult?.routine),
      }));
    }
  };

  const handleResetSession = () => {
    setRoutineInput(INITIAL_ROUTINE_INPUT);
    setEvalInput(INITIAL_EVALUATION_INPUT);
    setModifyInput(INITIAL_MODIFY_INPUT);
    setActiveResult(null);
    setChatMessages([]);
    setError(null);
    setRetryAction(null);
    setChatError(null);
    setLastChatMessage(null);
    setShowResults(false);
    setMode('home');
  };

  const handleGenerateRoutine = async (input: RoutineFormInput, clarificationAnswer?: string) => {
    setIsLoading(true);
    setError(null);
    setLastActiveActivity('create');
    setRetryAction(() => () => handleGenerateRoutine(input, clarificationAnswer));

    try {
      const result = await requestRoutineGeneration(
        input,
        clarificationAnswer,
        buildSessionPayload()
      );
      setActiveResult(result);
      setShowResults(true);
      if (result.routine) {
        setModifyInput((prev) => ({ ...prev, useSessionRoutine: true }));
      }
      if (clarificationAnswer) {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-clarify`,
            role: 'user',
            text: clarificationAnswer,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate your routine. Please retry.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEvaluateProduct = async (
    input: ProductEvaluationInput,
    clarificationAnswer?: string
  ) => {
    setIsLoading(true);
    setError(null);
    setLastActiveActivity('evaluate');
    setRetryAction(() => () => handleEvaluateProduct(input, clarificationAnswer));

    try {
      const result = await requestProductEvaluation(
        input,
        buildSessionPayload(),
        clarificationAnswer
      );
      setActiveResult(result);
      setShowResults(true);
      if (clarificationAnswer) {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-clarify-eval`,
            role: 'user',
            text: clarificationAnswer,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate this product. Please retry.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleModifyRoutine = async (
    input: RoutineModificationInput,
    clarificationAnswer?: string
  ) => {
    setIsLoading(true);
    setError(null);
    setLastActiveActivity('modify');
    setRetryAction(() => () => handleModifyRoutine(input, clarificationAnswer));

    try {
      const result = await requestRoutineModification(
        input,
        buildSessionPayload(),
        clarificationAnswer
      );
      setActiveResult(result);
      setShowResults(true);
      if (result.routine) {
        setModifyInput((prev) => ({ ...prev, instruction: '', useSessionRoutine: true }));
      }
      if (clarificationAnswer) {
        setChatMessages((prev) => [
          ...prev,
          {
            id: `${Date.now()}-clarify-mod`,
            role: 'user',
            text: clarificationAnswer,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to modify the routine. Please retry.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleClarificationReply = (answer: string) => {
    if (lastActiveActivity === 'evaluate') {
      handleEvaluateProduct(evalInput, answer);
    } else if (lastActiveActivity === 'modify') {
      handleModifyRoutine(modifyInput, answer);
    } else {
      handleGenerateRoutine(routineInput, answer);
    }
  };

  const handleSendChat = async (message: string, isRetry = false) => {
    setIsChatLoading(true);
    setChatError(null);
    setLastChatMessage(message);

    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const nextUserMsg: ChatMessage = {
      id: `${Date.now()}-user`,
      role: 'user',
      text: message,
      timestamp: timeLabel,
    };

    const currentHistory = isRetry ? chatMessages : [...chatMessages, nextUserMsg];
    if (!isRetry) {
      setChatMessages(currentHistory);
    }

    try {
      const sessionPayload: SessionContextPayload = {
        ...buildSessionPayload(),
        chatHistory: currentHistory.map((m) => ({ role: m.role, text: m.text })),
      };

      const reply = await requestFollowUpChat(message, sessionPayload);

      const botMsg: ChatMessage = {
        id: `${Date.now()}-model`,
        role: 'model',
        text: reply.answer,
        safetyWarning: reply.safetyWarning ?? null,
        updatedRoutine: reply.updatedRoutine ?? null,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatMessages((prev) => [...prev, botMsg]);

      if (reply.updatedRoutine && activeResult) {
        setActiveResult({
          ...activeResult,
          responseType: 'routine',
          routine: reply.updatedRoutine,
        });
      }
    } catch (err) {
      setChatError(
        err instanceof Error ? err.message : 'Unable to send your follow-up question. Please retry.'
      );
    } finally {
      setIsChatLoading(false);
    }
  };

  const hasSessionData = Boolean(
    activeResult ||
      routineInput.skinType ||
      routineInput.concerns.length > 0 ||
      evalInput.productName ||
      chatMessages.length > 0
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5EE] text-[#172A1E]">
      <Header
        mode={showResults ? lastActiveActivity : mode}
        onNavigate={handleNavigate}
        onResetSession={handleResetSession}
        hasSessionData={hasSessionData}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Global API Error Banner with Retry */}
        {error && (
          <div
            role="alert"
            className="mx-auto mb-6 flex max-w-4xl flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-sm text-red-950 shadow-xs"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">Unable to complete your request</p>
                <p className="mt-0.5 text-red-900">{error}</p>
              </div>
            </div>
            {retryAction && (
              <button
                type="button"
                onClick={retryAction}
                disabled={isLoading}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-900 transition-colors hover:bg-red-100 whitespace-nowrap cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Try Again</span>
              </button>
            )}
          </div>
        )}

        {/* Loading State Card */}
        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto mb-8 flex max-w-4xl items-center gap-4 rounded-2xl border border-[#C6D1C2] bg-white p-6 shadow-[0_2px_14px_-4px_rgba(23,42,30,0.06)]"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF3EC] text-[#1F4532]">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-lg font-semibold text-[#172A1E]">
                Analyzing your skincare profile...
              </p>
              <p className="mt-0.5 text-sm text-[#425046]">
                Checking ingredient compatibility, safety precautions, and budget fit.
              </p>
            </div>
          </div>
        )}

        {showResults && activeResult ? (
          <ResultsView
            result={activeResult}
            onBackToMenu={() => {
              setShowResults(false);
              setMode('home');
            }}
            onEditCurrentInput={() => {
              setShowResults(false);
              setMode(lastActiveActivity);
            }}
            onOpenModify={() => {
              setShowResults(false);
              setModifyInput((prev) => ({
                ...prev,
                useSessionRoutine: Boolean(activeResult.routine),
              }));
              setMode('modify');
            }}
            onSubmitClarification={handleClarificationReply}
            isClarifying={isLoading}
            chatMessages={chatMessages}
            onSendChat={(msg) => handleSendChat(msg, false)}
            isChatLoading={isChatLoading}
            chatError={chatError}
            onRetryChat={() => {
              if (lastChatMessage) handleSendChat(lastChatMessage, true);
            }}
          />
        ) : mode === 'home' ? (
          <HomeView
            onSelectMode={handleNavigate}
            hasActiveResult={Boolean(activeResult)}
            onViewActiveResult={() => setShowResults(true)}
          />
        ) : mode === 'create' ? (
          <RoutineForm
            value={routineInput}
            onChange={setRoutineInput}
            onSubmit={(input) => handleGenerateRoutine(input)}
            onBack={() => handleNavigate('home')}
            isLoading={isLoading}
            hasActiveResult={Boolean(activeResult)}
            onViewActiveResult={() => setShowResults(true)}
          />
        ) : mode === 'evaluate' ? (
          <EvaluateForm
            value={evalInput}
            onChange={setEvalInput}
            onSubmit={(input) => handleEvaluateProduct(input)}
            onBack={() => handleNavigate('home')}
            isLoading={isLoading}
            hasActiveResult={Boolean(activeResult)}
            onViewActiveResult={() => setShowResults(true)}
          />
        ) : (
          <ModifyForm
            value={modifyInput}
            onChange={setModifyInput}
            onSubmit={(input) => handleModifyRoutine(input)}
            onBack={() => handleNavigate('home')}
            sessionRoutine={activeResult?.routine ?? null}
            sessionProfile={routineInput}
            isLoading={isLoading}
            hasActiveResult={Boolean(activeResult)}
            onViewActiveResult={() => setShowResults(true)}
          />
        )}
      </main>

      <footer className="border-t border-[#DCE3D8] bg-[#EEF3EC]/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-[#425046] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-start gap-2.5 sm:items-center">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1F4532] sm:mt-0" aria-hidden="true" />
            <p className="leading-relaxed">
              <span className="font-semibold text-[#172A1E]">Educational Guidance Disclaimer:</span>{' '}
              SkinSync provides educational skincare guidance and does not provide medical diagnoses
              or treatment. For persistent skin conditions or severe reactions, consult a qualified
              healthcare professional.
            </p>
          </div>
          <p className="shrink-0 font-medium text-[#5F7D67]">
            SkinSync · Your skin. Your routine.
          </p>
        </div>
      </footer>
    </div>
  );
}
