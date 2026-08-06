import type { ReactNode } from "react";

export function Field({
  label,
  required,
  invalid,
  fieldId,
  children,
}: {
  label: string;
  required?: boolean;
  invalid?: boolean;
  fieldId?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={fieldId}
      tabIndex={-1}
      className={`flex scroll-mt-4 flex-col gap-2 rounded-xl outline-none ${
        invalid ? "ring-2 ring-danger/50 ring-offset-2 ring-offset-background" : ""
      }`}
    >
      <span className={`text-sm font-semibold ${invalid ? "text-danger" : "text-foreground"}`}>
        {label}
        {required && <span className="ml-1 text-danger">*</span>}
      </span>
      {children}
    </div>
  );
}
