import { Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

interface LoadingModalProps {
  isOpen: boolean;
}

export function LoadingModal({ isOpen }: LoadingModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loading-modal-title"
      aria-describedby="loading-modal-desc"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-8 text-center shadow-2xl"
      >
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-700">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        </div>
        <h2
          id="loading-modal-title"
          className="text-lg font-semibold text-slate-900"
        >
          Aguarde um momento...
        </h2>
        <p
          id="loading-modal-desc"
          className="mt-2 text-sm leading-relaxed text-slate-500"
        >
          Consultando suas indicações, isso leva menos de 20 segundos
        </p>
      </motion.div>
    </div>
  );
}
