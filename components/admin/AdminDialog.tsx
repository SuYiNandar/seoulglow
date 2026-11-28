"use client";

import {
  useEffect,
  useId,
  useRef,
  type MouseEvent,
  type ReactNode,
} from "react";

type AdminDialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  size?: "md" | "lg" | "xl";
  preventClose?: boolean;
};

const sizeClasses = {
  md: "max-w-xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
};

export default function AdminDialog({
  open,
  onClose,
  title,
  description,
  children,
  size = "lg",
  preventClose = false,
}: AdminDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (!preventClose && event.target === dialogRef.current) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onCancel={event => { if (preventClose) event.preventDefault(); }}
      onClick={handleBackdropClick}
      className={`m-auto w-[calc(100%-2rem)] ${sizeClasses[size]} bg-transparent p-0 backdrop:bg-[#2B2226]/60`}
    >
      <div className="flex max-h-[min(90vh,56rem)] min-h-0 flex-col overflow-hidden rounded-3xl border border-[#E5D7D0] bg-[#FFFDFB] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#EDE2DD] px-5 py-4 sm:px-6 sm:py-5">
          <div>
            <h2
              id={titleId}
              className="font-serif text-2xl font-semibold tracking-[-0.01em] text-[#2D2529]"
            >
              {title}
            </h2>
            {description ? (
              <p
                id={descriptionId}
                className="mt-1.5 text-sm leading-6 text-[#7A6B66]"
              >
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            disabled={preventClose}
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#74615F] transition-colors hover:bg-[#F4E8E5] hover:text-[#4D343C]"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          {children}
        </div>
      </div>
    </dialog>
  );
}
