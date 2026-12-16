import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
};

const CLOSE_DRAG_PX = 80;

/**
 * Phone bottom sheet. Closes on backdrop tap, Esc, a downward drag on the handle, and the
 * phone's back button/gesture (it adds a history entry while open). Rises with the on-screen keyboard.
 */
export const BottomSheet: React.FC<BottomSheetProps> = ({ open, onClose, title, description, children }) => {
  const titleId = useId();
  const [drag, setDrag] = useState(0);
  const [keyboard, setKeyboard] = useState(0);
  const dragStart = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // The back button closes the sheet instead of leaving the page.
  useEffect(() => {
    if (!open) return;
    window.history.pushState({ ...window.history.state, bottomSheet: true }, '');
    let closedByBack = false;
    const onPop = () => {
      closedByBack = true;
      onCloseRef.current();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (!closedByBack && window.history.state?.bottomSheet) window.history.back();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return;
    const update = () => setKeyboard(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [open]);

  useEffect(() => {
    if (!open) setDrag(0);
  }, [open]);

  if (!open) return null;

  const handlers = {
    onPointerDown: (e: React.PointerEvent) => {
      dragStart.current = e.clientY;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (dragStart.current != null) setDrag(Math.max(0, e.clientY - dragStart.current));
    },
    onPointerUp: () => {
      dragStart.current = null;
      if (drag > CLOSE_DRAG_PX) onClose();
      else setDrag(0);
    },
  };

  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-slate-950/60 animate-[fadeIn_150ms_ease-out]" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ bottom: keyboard, transform: drag ? `translateY(${drag}px)` : undefined }}
        className={`absolute inset-x-0 flex max-h-[90dvh] flex-col rounded-t-2xl border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131b2e] shadow-2xl animate-[sheetUp_200ms_ease-out] ${
          drag ? '' : 'transition-transform duration-150'
        }`}
      >
        <div className="shrink-0 touch-none cursor-grab px-4 pt-2.5" {...handlers}>
          <div className="mx-auto h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3 pb-3 pt-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-bold text-slate-900 dark:text-white">
                {title}
              </h2>
              {description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>}
            </div>
            <button
              type="button"
              onClick={onClose}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label="Close"
              className="-mr-1.5 rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>,
    document.body
  );
};
