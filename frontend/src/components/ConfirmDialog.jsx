import { AlertTriangle } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

export default function ConfirmDialog({
  isOpen,
  title = 'Delete Task',
  message,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const cancelRef = useRef(null);
  const headingId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) dialog.showModal();
      requestAnimationFrame(() => cancelRef.current?.focus());
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={headingId}
      onClose={onCancel}
      className="taskflow-dialog max-w-md"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FDECEC] flex items-center justify-center shrink-0">
            <AlertTriangle aria-hidden="true" className="w-5 h-5 text-[#A83838]" />
          </div>
          <div>
            <h1 id={headingId} className="text-base font-bold text-[#493B35]">
              {title}
            </h1>
            <p className="text-sm text-[#78665E] mt-1">{message}</p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-xl border border-[#F0E5DC] bg-white hover:bg-[#FFF8F3] text-[#493B35] font-medium text-sm min-h-[44px] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2.5 rounded-xl bg-[#C94A4A] hover:bg-[#B33D3D] text-white font-semibold text-sm min-h-[44px] cursor-pointer"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
