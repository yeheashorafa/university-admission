import { Lock } from "lucide-react";

/** Shared look of every text input in the wizard: the hint text is clearly lighter than a value. */
export const PLACEHOLDER_CLASS = "placeholder:text-muted-foreground/50 placeholder:font-normal";

type ReadOnlyFieldProps = {
  label: string;
  value: string | number | null | undefined;
  /** Where the value comes from, e.g. "from your account". */
  sourceLabel: string;
  mono?: boolean;
  className?: string;
};

/**
 * A value the student cannot edit here, with its source shown next to the label.
 * Rendered as text, not as a disabled input, so it is never mistaken for a hint.
 */
export function ReadOnlyField({ label, value, sourceLabel, mono, className }: ReadOnlyFieldProps) {
  const text = value === null || value === undefined || value === "" ? "-" : String(value);
  return (
    <div className={`space-y-2 ${className ?? ""}`} data-readonly-field>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-foreground">{label}</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
          <Lock className="size-3" aria-hidden="true" />
          {sourceLabel}
        </span>
      </div>
      <div
        aria-readonly="true"
        className={`flex min-h-11 items-center rounded-xl border border-border bg-muted/50 px-3 text-sm font-semibold text-foreground ${mono ? "font-mono" : ""}`}
      >
        {text}
      </div>
    </div>
  );
}
