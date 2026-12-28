"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface ModalSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "md:max-w-lg",
}: ModalSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px] md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-sheet-in flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-3xl border-2 border-[var(--cafe-border)] bg-[var(--cafe-surface)] text-[var(--cafe-ink)] shadow-2xl md:rounded-3xl ${maxWidthClass}`}
      >
        <div className="cafe-awning shrink-0" aria-hidden="true" />
        <div className="flex items-center justify-between gap-3 border-b border-[var(--cafe-border)] px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="font-cafe-display truncate text-lg font-bold tracking-tight">{title}</h2>
            {subtitle && (
              <p className="truncate text-xs text-[var(--cafe-muted)]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--cafe-border)] bg-[var(--cafe-mat)] text-[var(--cafe-ink)] transition-colors hover:border-[var(--cafe-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
