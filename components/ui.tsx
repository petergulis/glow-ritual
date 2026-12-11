import Link from "next/link";
import { cloneElement, isValidElement, useId } from "react";

export function Screen({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`px-5 pb-8 pt-6 ${className}`}>{children}</div>;
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-line-strong bg-paper px-4 py-3 ${className}`}>
      {children}
    </div>
  );
}

export function PrimaryButton({
  children,
  type = "button",
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  type?: "button" | "submit";
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-11 w-full items-center justify-center rounded-full bg-sage px-4 text-[15px] font-semibold text-ink disabled:opacity-50"
    >
      {children}
    </button>
  );
}

export function QuietButton({
  children,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      className="min-h-11 rounded-full border border-line-strong bg-paper px-4 text-sm text-ink"
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  children,
  htmlFor,
}: {
  label: string;
  children: React.ReactNode;
  htmlFor?: string;
}) {
  const autoId = useId();
  const id = htmlFor ?? autoId;
  return (
    <div className="block">
      <label htmlFor={id} className="mb-1 block text-xs tracking-[0.08em] text-muted uppercase">
        {label}
      </label>
      <FieldControlId id={id}>{children}</FieldControlId>
    </div>
  );
}

function FieldControlId({ id, children }: { id: string; children: React.ReactNode }) {
  if (isValidElement<{ id?: string }>(children) && children.props.id == null) {
    return cloneElement(children, { id });
  }
  return <>{children}</>;
}

export function TextInput({
  type = "text",
  inputMode,
  enterKeyHint,
  autoCapitalize,
  autoCorrect,
  spellCheck,
  autoComplete = "off",
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      type={type}
      inputMode={inputMode}
      enterKeyHint={enterKeyHint}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      spellCheck={spellCheck}
      autoComplete={autoComplete}
      // 16px floor keeps iOS from zooming and helps soft-keyboard presentation.
      className={`min-h-11 w-full rounded-xl border border-line-strong bg-paper px-3 text-base text-ink ${className}`}
    />
  );
}

export function TextArea({
  enterKeyHint,
  autoCapitalize = "sentences",
  autoCorrect = "on",
  spellCheck = true,
  autoComplete = "off",
  className = "",
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      enterKeyHint={enterKeyHint}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      spellCheck={spellCheck}
      autoComplete={autoComplete}
      className={`min-h-28 w-full rounded-xl border border-line-strong bg-paper px-3 py-2 text-base text-ink ${className}`}
    />
  );
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="text-sm text-muted">
      {label}
    </Link>
  );
}

export function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-rose-deep/40 bg-paper px-3 py-2 text-sm leading-5 text-ink">
      {children}
    </p>
  );
}
