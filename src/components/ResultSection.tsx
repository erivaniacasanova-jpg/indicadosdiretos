import { CheckCircle2, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import type { ParsedSuccessResult } from '../utils/parseWebhookResponse';

interface ResultSectionProps {
  result: ParsedSuccessResult;
  onReset: () => void;
}

export function ResultSection({ result, onReset }: ResultSectionProps) {
  const hasMetrics = result.totalIndicados !== null || result.valorTotal !== null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Resultado da verificação"
      className="mt-8 border-t border-slate-200 pt-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <CheckCircle2
            className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {result.leadMessage || 'Consulta concluída com sucesso'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Dados retornados em tempo real para a senha informada
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Nova consulta
        </button>
      </div>

      {hasMetrics && (
        <div
          className={`mt-6 grid grid-cols-1 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50/70 ${
            result.totalIndicados !== null && result.valorTotal !== null
              ? 'sm:grid-cols-2 sm:divide-x sm:divide-y-0'
              : ''
          }`}
        >
          {result.totalIndicados !== null && (
            <div className="p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">
                Total de indicados diretos
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {result.totalIndicados}
              </p>
            </div>
          )}

          {result.valorTotal !== null && (
            <div className="p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">
                Valor total a receber
              </p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums">
                {result.valorTotal}
              </p>
            </div>
          )}
        </div>
      )}

      {result.indicados.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex items-baseline gap-2 text-sm">
            <h3 className="font-semibold text-slate-900">
              Indicados encontrados
            </h3>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {result.indicados.length}{' '}
              {result.indicados.length === 1 ? 'nome' : 'nomes'}
            </span>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <ol
              className={`-mb-px grid grid-cols-1 ${
                result.indicados.length > 1 ? 'sm:grid-cols-2' : ''
              }`}
            >
              {result.indicados.map((nome, index) => (
                <li
                  key={`${nome}-${index}`}
                  className={`flex items-center gap-3 border-b border-slate-100 px-4 py-3 text-sm ${
                    result.indicados.length > 1 ? 'sm:odd:border-r' : ''
                  }`}
                >
                  <span className="w-6 shrink-0 font-mono text-xs font-medium text-slate-400 tabular-nums">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="font-medium text-slate-800 break-words">
                    {nome}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {result.extraFields.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">
            Informações adicionais
          </h3>
          <dl className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
            {result.extraFields.map((field, idx) => (
              <div
                key={`${field.label}-${idx}`}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
              >
                <dt className="text-xs font-medium text-slate-500">
                  {field.label}
                </dt>
                <dd className="text-sm font-medium text-slate-800 break-words sm:text-right">
                  {field.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {result.extraNotes && (
        <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
          <h3 className="text-xs font-semibold text-slate-700">
            Observações retornadas
          </h3>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-slate-700 break-words">
            {result.extraNotes}
          </p>
        </div>
      )}
    </motion.section>
  );
}
