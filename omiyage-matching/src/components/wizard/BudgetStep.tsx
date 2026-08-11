"use client";

import { useState } from "react";
import type { SearchCriteria } from "@/types";
import { resolveBudgetPerPerson } from "@/lib/matching";
import { formatPrice, formatPriceCompact } from "@/lib/format";
import { budgetPresets } from "@/lib/behavioral";

type BudgetMode = "total" | "per_person";

export function BudgetStep({
  criteria,
  onChange,
  currency = "JPY",
}: {
  criteria: SearchCriteria;
  onChange: (patch: Partial<SearchCriteria>) => void;
  currency?: string;
}) {
  const [mode, setMode] = useState<BudgetMode>(
    criteria.budgetPerPerson !== null ? "per_person" : "total"
  );

  const perPerson = resolveBudgetPerPerson(criteria);
  const presets = budgetPresets(currency);

  const switchMode = (next: BudgetMode) => {
    setMode(next);
    // モード切替時は他方の入力をクリアして、判定ロジックの入力源を一意にする
    onChange(next === "total" ? { budgetPerPerson: null } : { totalBudget: null });
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-2 rounded-full bg-gray-100 p-1">
        <ModeTab active={mode === "total"} onClick={() => switchMode("total")}>
          総額で決める
        </ModeTab>
        <ModeTab active={mode === "per_person"} onClick={() => switchMode("per_person")}>
          単価 × 人数で決める
        </ModeTab>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {mode === "total" ? (
          <NumberField
            label="総額予算"
            unit={currency}
            value={criteria.totalBudget}
            placeholder="10000"
            presets={presets.map((preset) => preset * 10)}
            onChange={(value) => onChange({ totalBudget: value })}
          />
        ) : (
          <NumberField
            label="1個あたりの単価"
            unit={currency}
            value={criteria.budgetPerPerson}
            placeholder="800"
            presets={presets}
            onChange={(value) => onChange({ budgetPerPerson: value })}
          />
        )}

        <NumberField
          label="配る人数"
          unit="人"
          value={criteria.headcount}
          placeholder="10"
          onChange={(value) => onChange({ headcount: value })}
        />
      </div>

      {perPerson !== null && (
        <p className="rounded-card bg-accent-50 px-4 py-3 text-sm font-bold text-accent-600">
          1個あたりの上限予算：{formatPrice(Math.floor(perPerson), currency)}
          {criteria.headcount ? ` × ${criteria.headcount}人` : ""}
        </p>
      )}
    </div>
  );
}

function ModeTab({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-full px-4 py-2 text-sm font-bold transition ${
        active ? "bg-white text-primary shadow-soft" : "text-gray-500"
      }`}
    >
      {children}
    </button>
  );
}

function NumberField({
  label,
  unit,
  value,
  placeholder,
  presets,
  onChange,
}: {
  label: string;
  unit: string;
  value: number | null;
  placeholder: string;
  presets?: number[];
  onChange: (value: number | null) => void;
}) {
  const inputId = `budget-${label}`;

  return (
    <div>
      <label className="block" htmlFor={inputId}>
        <span className="mb-1 block text-sm font-bold text-gray-600">{label}</span>
      </label>
      <div className="flex items-center gap-2 rounded-card border-2 border-gray-100 bg-white px-4 py-3 focus-within:border-primary">
        <input
          id={inputId}
          type="number"
          min={0}
          inputMode="numeric"
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(event) => {
            const raw = event.target.value;
            onChange(raw === "" ? null : Number(raw));
          }}
          className="w-full bg-transparent text-lg font-bold text-gray-800 outline-none"
        />
        <span className="shrink-0 text-sm font-bold text-gray-400">{unit}</span>
      </div>

      {/* 白紙の数値入力は基準が分からず手が止まるため、目安を並べて選べるようにする */}
      {presets && presets.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChange(preset)}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                value === preset
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-gray-500 hover:bg-primary-50 hover:text-primary"
              }`}
            >
              {formatPriceCompact(preset, unit)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
