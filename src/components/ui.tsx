import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { Loader2, X } from "lucide-react";
import { useI18n } from "../i18n";

export function Loading({ text }: { text?: string }) {
  const { t } = useI18n();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-neutral-500" role="status">
      <Loader2 className="w-8 h-8 animate-spin text-primary-600" aria-hidden="true" />
      <p>{text ?? t("Loading…")}</p>
      {slow && <p className="text-sm">{t("The server may be waking up. This can take up to a minute.")}</p>}
    </div>
  );
}

export function Failure({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <div className="card p-6 text-center max-w-lg mx-auto my-10" role="alert">
      <p className="mb-4">{t(message)}</p>
      {onRetry && (
        <button className="btn btn-primary" onClick={onRetry}>
          {t("Try again")}
        </button>
      )}
    </div>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  kind?: "primary" | "secondary" | "ghost" | "danger";
  busy?: boolean;
  small?: boolean;
}
export function Button({ kind = "secondary", busy, small, className = "", children, disabled, ...rest }: ButtonProps) {
  return (
    <button type="button" className={`btn btn-${kind} ${small ? "btn-sm" : ""} ${className}`} disabled={disabled || busy} {...rest}>
      {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
}

export function Field({ label, hint, error, className = "", ...rest }: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const described = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} className={`input ${error ? "input-error" : ""}`} aria-invalid={!!error} aria-describedby={described} {...rest} />
      {hint && <p id={`${id}-hint`} className="helper-text">{hint}</p>}
      {error && <p id={`${id}-error`} className="error-text" role="alert">{error}</p>}
    </div>
  );
}

/** Keeps the text while someone types, so an empty box is not turned into a number. */
export function NumberField({ value, onValue, ...rest }: Omit<FieldProps & InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & { value: number | null; onValue: (value: number | null) => void }) {
  const [text, setText] = useState(value === null ? "" : String(value));
  const shown = useRef(value);
  useEffect(() => {
    if (value === shown.current) return;
    shown.current = value;
    setText(value === null ? "" : String(value));
  }, [value]);
  return (
    <Field
      type="number"
      inputMode="decimal"
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        shown.current = e.target.value === "" ? null : Number(e.target.value);
        onValue(shown.current);
      }}
      {...rest}
    />
  );
}

export function Select({ label, hint, options, className = "", ...rest }: FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { options: readonly (readonly [string, string])[] }) {
  const id = useId();
  return (
    <div className={className}>
      <label className="label" htmlFor={id}>{label}</label>
      <select id={id} className="input" aria-describedby={hint ? `${id}-hint` : undefined} {...rest}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>{text}</option>
        ))}
      </select>
      {hint && <p id={`${id}-hint`} className="helper-text">{hint}</p>}
    </div>
  );
}

export function Check({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer py-1">
      <input type="checkbox" className="mt-1 w-5 h-5 accent-primary-600 flex-shrink-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        {label}
        {hint && <span className="block text-sm text-neutral-500">{hint}</span>}
      </span>
    </label>
  );
}

export function Chips({ label, options, selected, onToggle }: { label: string; options: readonly (readonly [string, string])[]; selected: string[]; onToggle: (value: string) => void }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([value, text]) => (
          <button key={value} type="button" className={`chip ${selected.includes(value) ? "active" : ""}`} aria-pressed={selected.includes(value)} onClick={() => onToggle(value)}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Section({ title, children, action, className = "" }: { title: string; children: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <section className={`card p-4 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="font-display font-semibold text-xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    // The browser's own dialog keeps focus inside and gives it back afterwards.
    dialog.current?.showModal();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby={id} className="modal-content m-auto backdrop:bg-black/50" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3 mb-4">
          <h2 id={id} className="font-display font-semibold text-xl">{title}</h2>
          <button type="button" className="p-2 -m-2 rounded-lg hover:bg-neutral-100" onClick={onClose} aria-label={t("Close")}>
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Outside({ href, children, className = "text-primary-700 underline" }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
    </a>
  );
}
