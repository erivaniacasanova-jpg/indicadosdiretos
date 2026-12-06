import { type FormEvent, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Eye,
  EyeOff,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { LoadingModal } from './components/LoadingModal';
import { ResultSection } from './components/ResultSection';
import {
  type ParsedSuccessResult,
  parseWebhookResponse,
} from './utils/parseWebhookResponse';

const WEBHOOK_URL =
  'https://webhook.fiqon.app/webhook/01a24c94-7fe6-7329-8117-8c0ffe3ca279/e485d30c-7ed9-4afb-ac52-203e4a7bff2e';
const REQUEST_TIMEOUT_MS = 25_000;

export default function App() {
  const [senha, setSenha] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [validationWarning, setValidationWarning] = useState<string | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ParsedSuccessResult | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  const handleReset = () => {
    setSenha('');
    setValidationWarning(null);
    setErrorMessage(null);
    setResult(null);
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading) return;

    if (!senha.trim()) {
      setValidationWarning('Por favor, digite sua senha antes de continuar.');
      setErrorMessage(null);
      inputRef.current?.focus();
      return;
    }

    setValidationWarning(null);
    setErrorMessage(null);
    setResult(null);
    setIsLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ senha }),
        signal: controller.signal,
      });

      const rawText = await response.text();
      const parsed = parseWebhookResponse(
        response.ok,
        response.status,
        rawText
      );

      if (parsed.status === 'success') {
        setResult(parsed);
      } else {
        setErrorMessage(parsed.message);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setErrorMessage(
          'Tempo limite da consulta excedido (25 segundos). Verifique sua conexão e tente novamente.'
        );
      } else {
        setErrorMessage(
          'Não foi possível concluir a consulta no momento. Verifique sua conexão e tente novamente.'
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-100 px-4 py-10 text-slate-900 sm:px-6 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(30,58,138,0.06),_transparent_65%)]"
      />

      <main className="relative mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-2xl flex-col items-center justify-center">
        <div className="w-full rounded-xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-900/5 sm:p-10">
          <header className="border-b border-slate-200 pb-6">
            <div className="flex items-center gap-2.5 text-blue-700">
              <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-xs font-semibold tracking-wide text-blue-800">
                Portal de Consulta
              </span>
            </div>

            <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 text-balance sm:text-3xl">
              Verificação de Indicados
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Informe sua senha de acesso para consultar seus indicados diretos
              e o valor total disponível a receber.
            </p>
          </header>

          <form onSubmit={handleSubmit} noValidate className="mt-6">
            <div>
              <label
                htmlFor="senha-input"
                className="mb-2 block text-sm font-semibold text-slate-800"
              >
                Digite sua senha
              </label>

              <div className="relative">
                <input
                  ref={inputRef}
                  id="senha-input"
                  name="senha"
                  type={showPassword ? 'text' : 'password'}
                  value={senha}
                  onChange={(e) => {
                    setSenha(e.target.value);
                    if (validationWarning) setValidationWarning(null);
                  }}
                  disabled={isLoading}
                  autoComplete="current-password"
                  placeholder="Insira sua senha ou código"
                  aria-invalid={Boolean(validationWarning)}
                  aria-describedby={
                    validationWarning ? 'senha-validation-warning' : undefined
                  }
                  className={`block min-h-[46px] w-full rounded-lg border bg-white py-2.5 pr-12 pl-4 text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-700/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
                    validationWarning
                      ? 'border-amber-400 focus:border-amber-500'
                      : 'border-slate-300 focus:border-blue-700'
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isLoading}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-slate-400 transition-colors hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4.5 w-4.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4.5 w-4.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              {validationWarning && (
                <div
                  id="senha-validation-warning"
                  role="alert"
                  className="mt-2.5 flex items-center gap-2 text-sm font-medium text-amber-700"
                >
                  <AlertCircle
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{validationWarning}</span>
                </div>
              )}
            </div>

            <div className="mt-5">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg bg-blue-700 px-7 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 active:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400 sm:w-auto sm:min-w-[180px] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Verificar
              </button>
            </div>
          </form>

          {errorMessage && (
            <div
              role="alert"
              className="mt-7 rounded-lg border border-red-200 bg-red-50 p-4 sm:p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-red-900">
                      Não foi possível validar a consulta
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-red-800">
                      {errorMessage}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Nova consulta
                </button>
              </div>
            </div>
          )}

          {result && <ResultSection result={result} onReset={handleReset} />}
        </div>

        <footer className="mt-6 text-center text-xs text-slate-500">
          Verificação de Indicados · Consulta segura em tempo real
        </footer>
      </main>

      <LoadingModal isOpen={isLoading} />
    </div>
  );
}
