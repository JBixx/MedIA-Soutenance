import * as React from 'react';
import { create } from 'zustand';
import { cn } from '@/lib/utils';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastProps {
  id: string;
  type: ToastType;
  message: string;
  onClose: () => void;
  duration?: number;
}

interface ToastState {
  toasts: ToastProps[];
  addToast: (toast: Omit<ToastProps, 'id' | 'onClose'>) => void;
  removeToast: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = Math.random().toString(36).substring(2, 9);
    const onClose = () => set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id, onClose }],
    }));
    const duration = toast.duration ?? 5000;
    if (duration > 0) {
      setTimeout(onClose, duration);
    }
  },
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

const toastStyles: Record<ToastType, string> = {
  success: 'bg-success-500 text-white border-success-600',
  error: 'bg-danger-500 text-white border-danger-600',
  warning: 'bg-warning-500 text-white border-warning-600',
  info: 'bg-primary-500 text-white border-primary-600',
};

function Toast({ type, message, onClose }: ToastProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 rounded-lg border px-4 py-3 shadow-lg',
        toastStyles[type]
      )}
      role="alert"
    >
      <span className="text-sm font-medium">{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="rounded-md p-1 opacity-80 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-white/50"
        aria-label="Close"
      >
        <svg
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </div>
  );
}

function ToastContainer() {
  const { toasts } = useToastStore();
  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <Toast key={toast.id} {...toast} />
      ))}
    </div>
  );
}

/**
 * Les fonctions retournées sont stables (même référence à chaque rendu) : elles peuvent
 * figurer sans risque dans les dépendances d'un useEffect / useCallback.
 */
function useToast() {
  const addToast = useToastStore((state) => state.addToast);
  return React.useMemo(
    () => ({
      toast: addToast,
      success: (message: string, duration?: number) =>
        addToast({ type: 'success', message, duration }),
      error: (message: string, duration?: number) =>
        addToast({ type: 'error', message, duration }),
      warning: (message: string, duration?: number) =>
        addToast({ type: 'warning', message, duration }),
      info: (message: string, duration?: number) =>
        addToast({ type: 'info', message, duration }),
    }),
    [addToast]
  );
}

export { Toast, ToastContainer, useToast };
