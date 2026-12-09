import { createContext, useContext, useState, ReactNode, useCallback } from "react";
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from "lucide-react";

type ToastType = "success" | "error" | "warning" | "info";

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

interface ToasterContextValue {
  toast: (options: Omit<Toast, "id">) => string;
  dismiss: (id: string) => void;
}

const ToasterContext = createContext<ToasterContextValue | null>(null);

export function useToaster() {
  const context = useContext(ToasterContext);
  if (!context) {
    throw new Error("useToaster must be used within a ToasterProvider");
  }
  return context;
}

interface ToasterProviderProps {
  children: ReactNode;
}

export function ToasterProvider({ children }: ToasterProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((options: Omit<Toast, "id">) => {
    const id = Math.random().toString(36).slice(2, 9);
    const newToast = { ...options, id };
    setToasts((prev) => [...prev, newToast]);

    if (options.duration !== 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, options.duration ?? 5000);
    }
    return id;
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToasterContext.Provider value={{ toast, dismiss }}>
      {children}
      <ToasterView toasts={toasts} onDismiss={dismiss} />
    </ToasterContext.Provider>
  );
}

function ToasterView({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  if (toasts.length === 0) return null;

  const icons = {
    success: CheckCircle,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  };

  const colors = {
    success: "bg-success-50 border-success-200 text-success-700",
    error: "bg-danger-50 border-danger-200 text-danger-700",
    warning: "bg-warning-50 border-warning-200 text-warning-700",
    info: "bg-info-50 border-info-200 text-info-700",
  };

  const iconColors = {
    success: "text-success-500",
    error: "text-danger-500",
    warning: "text-warning-500",
    info: "text-info-500",
  };

  return (
    <div className="toast" role="region" aria-live="polite" aria-label="Notifications">
      {toasts.map((t) => {
        const Icon = icons[t.type];
        return (
          <div
            key={t.id}
            className={`toast-item ${colors[t.type]} flex items-start gap-3`}
            role="alert"
          >
            <div className={`flex-shrink-0 ${iconColors[t.type]}`}>
              <Icon className="w-5 h-5 mt-0.5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">{t.title}</p>
              {t.message && (
                <p className="text-xs mt-0.5 opacity-90">{t.message}</p>
              )}
            </div>
            <button
              onClick={() => onDismiss(t.id)}
              className="flex-shrink-0 p-1 rounded-lg hover:bg-black/5 transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4 opacity-50 hover:opacity-100" />
            </button>
          </div>
        );
      })}
    </div>
  );
}