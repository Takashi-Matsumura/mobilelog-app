"use client";

import type { Choice } from "@/lib/masters/types";

type ChoiceGridProps<T extends string> = {
  choices: readonly Choice[];
  value: T | null;
  onChange: (id: T) => void;
  columns?: 1 | 2;
};

/** 単一選択。大きめのタップターゲット（min-h-tap = 56px）のボタングリッド。
 *  ネイティブ <select> は使わない（片手操作・タップだけで完結させるため）。 */
export function ChoiceGrid<T extends string>({
  choices,
  value,
  onChange,
  columns = 2,
}: ChoiceGridProps<T>) {
  return (
    <div
      className={`grid gap-2 ${columns === 2 ? "grid-cols-2" : "grid-cols-1"}`}
      role="radiogroup"
    >
      {choices.map((choice) => {
        const selected = choice.id === value;
        return (
          <button
            key={choice.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(choice.id as T)}
            className={`min-h-tap rounded-xl border px-3 py-2 text-left text-sm font-medium leading-snug transition-transform active:scale-[0.98] ${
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
