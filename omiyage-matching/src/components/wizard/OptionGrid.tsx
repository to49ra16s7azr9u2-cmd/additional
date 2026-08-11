"use client";

import type { ReactNode } from "react";

export interface OptionItem<T extends string> {
  value: T;
  label: string;
  /** 絵文字またはアイコン要素 */
  visual: ReactNode;
  description?: string;
}

export function OptionGrid<T extends string>({
  options,
  selected,
  onSelect,
  columns = 3,
}: {
  options: OptionItem<T>[];
  selected: T | null;
  onSelect: (value: T) => void;
  columns?: 2 | 3;
}) {
  const gridCols = columns === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3";

  return (
    <div className={`grid grid-cols-2 gap-3 ${gridCols}`} role="radiogroup">
      {options.map((option) => {
        const isSelected = selected === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onSelect(option.value)}
            className={`option-card ${isSelected ? "option-card-selected" : ""}`}
          >
            <span className="text-3xl">{option.visual}</span>
            <span className="text-sm font-bold text-gray-700">{option.label}</span>
            {option.description && (
              <span className="text-[11px] leading-tight text-gray-400">{option.description}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
