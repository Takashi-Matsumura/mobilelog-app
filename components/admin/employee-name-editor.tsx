"use client";

import { useState } from "react";

export function EmployeeNameEditor({
  name,
  action,
}: {
  name: string;
  action: (formData: FormData) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);

  if (!editing) {
    return (
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-semibold text-foreground">{name}</h1>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="text-sm font-medium text-accent"
        >
          修正
        </button>
      </div>
    );
  }

  return (
    <form
      action={async (formData) => {
        await action(formData);
        setEditing(false);
      }}
      className="flex items-center gap-2"
    >
      <input
        type="text"
        name="name"
        defaultValue={name}
        required
        autoFocus
        className="h-9 min-w-0 flex-1 rounded-lg border border-black/10 bg-surface px-2 text-base font-semibold text-foreground"
      />
      <button
        type="submit"
        className="h-9 shrink-0 rounded-lg bg-accent px-3 text-xs font-semibold text-accent-foreground active:scale-[0.98]"
      >
        保存
      </button>
      <button
        type="button"
        onClick={() => setEditing(false)}
        className="h-9 shrink-0 rounded-lg border border-black/10 px-3 text-xs font-medium text-foreground/70 active:scale-[0.98]"
      >
        キャンセル
      </button>
    </form>
  );
}
