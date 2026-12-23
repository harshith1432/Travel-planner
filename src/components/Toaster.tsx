import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from "lucide-react";
import { useI18n } from "../i18n";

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
  const { t } = useI18n();
  const region = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Shown again for each message, which puts it above an open dialog.
    if (region.current?.matches(":popover-open")) region.current.hidePopover();
    if (toasts.length) region.current?.showPopover?.();
  }, [toasts]);

  const icons = {
    success: CheckCircle,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  };

  const colors = {
    success: "bg-success-50 border-success-500 text-neutral-800",
    error: "bg-danger-50 border-danger-500 text-neutral-800",
    warning: "bg-warning-50 border-warning-500 text-neutral-800",
    info: "bg-info-50 border-info-500 text-neutral-800",
  };

  const iconColors = {
    success: "text-success-500",
    error: "text-danger-500",
    warning: "text-warning-500",
    info: "text-info-500",
  };

  return (
    <div ref={region} popover="manual" className="toast" role="region" aria-live="polite" aria-label={t("Notifications")}>
      {toasts.map((item) => {
        const Icon = icons[item.type];
        return (
          <div
            key={item.id}
            className={`toast-item ${colors[item.type]} flex items-start gap-3`}
            role={item.type === "error" ? "alert" : undefined}
          >
            <div className={`flex-shrink-0 ${iconColors[item.type]}`}>
              <Icon className="w-5 h-5 mt-0.5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">{item.title}</p>
              {item.message && (
                <p className="text-xs mt-0.5 opacity-90">{item.message}</p>
              )}
            </div>
            <button
              onClick={() => onDismiss(item.id)}
              className="flex-shrink-0 p-1 rounded-lg hover:bg-black/5 transition-colors"
              aria-label={t("Close")}
            >
              <X className="w-4 h-4 opacity-50 hover:opacity-100" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
