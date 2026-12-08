import { CheckCircle2, Info, X } from 'lucide-react';

export default function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={`fixed bottom-20 lg:bottom-5 right-4 z-50 max-w-sm w-[calc(100vw-2rem)] rounded-xl border px-4 py-3 shadow-lg flex items-start gap-2.5 ${
        isError
          ? 'bg-[#FDECEC] border-[#F8CECE] text-[#A83838]'
          : 'bg-white border-[#E99B83] text-[#493B35]'
      }`}
    >
      {isError ? (
        <Info aria-hidden="true" className="w-4 h-4 mt-0.5 shrink-0" />
      ) : (
        <CheckCircle2 aria-hidden="true" className="w-4 h-4 mt-0.5 shrink-0 text-[#B55C43]" />
      )}
      <p className="text-sm font-medium flex-1">{toast.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="p-1 rounded-lg hover:bg-[#FFF0E9] cursor-pointer"
      >
        <X aria-hidden="true" className="w-4 h-4" />
      </button>
    </div>
  );
}
