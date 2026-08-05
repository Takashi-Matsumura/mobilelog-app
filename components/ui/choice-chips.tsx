"use client";

import type { Choice } from "@/lib/masters/types";

type ChoiceChipsProps<T extends string> = {
  choices: readonly Choice[];
  values: readonly T[];
  onChange: (ids: T[]) => void;
};

/** 複数選択。トグル式のチップ。 */
export function ChoiceChips<T extends string>({ choices, values, onChange }: ChoiceChipsProps<T>) {
  function toggle(id: T) {
    onChange(values.includes(id) ? values.filter((v) => v !== id) : [...values, id]);
  }

  return (
    <div className="flex flex-wrap gap-2">
      {choices.map((choice) => {
        const selected = values.includes(choice.id as T);
        return (
          <button
            key={choice.id}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(choice.id as T)}
            className={`min-h-tap rounded-full border px-4 py-2 text-sm font-medium transition-transform active:scale-[0.98] ${
              selected
                ? "border-accent bg-accent text-accent-foreground"
                : "border-black/10 bg-surface text-foreground"
            }`}
          >
            {choice.shortLabel ?? choice.label}
          </button>
        );
      })}
    </div>
  );
}
