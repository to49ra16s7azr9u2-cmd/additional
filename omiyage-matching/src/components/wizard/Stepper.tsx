"use client";

import { Check } from "lucide-react";

export const WIZARD_STEPS = [
  { title: "自分の国籍", emoji: "🙋" },
  { title: "相手の国籍", emoji: "🎁" },
  { title: "関係性", emoji: "🤝" },
  { title: "用途", emoji: "🎯" },
  { title: "予算・人数", emoji: "💰" },
  { title: "持ち運び", emoji: "🧳" },
] as const;

export function Stepper({
  currentStep,
  completedSteps,
  onStepClick,
}: {
  currentStep: number;
  completedSteps: boolean[];
  onStepClick: (step: number) => void;
}) {
  return (
    <nav aria-label="検索ステップ" className="w-full overflow-x-auto pb-2">
      <ol className="flex min-w-max items-center gap-1 sm:gap-2">
        {WIZARD_STEPS.map((step, index) => {
          const isCurrent = index === currentStep;
          const isDone = completedSteps[index];
          const isReachable = index === 0 || completedSteps.slice(0, index).every(Boolean);

          return (
            <li key={step.title} className="flex items-center">
              <button
                type="button"
                disabled={!isReachable}
                onClick={() => onStepClick(index)}
                aria-current={isCurrent ? "step" : undefined}
                className={[
                  "flex flex-col items-center gap-1 rounded-2xl px-3 py-2 transition",
                  isCurrent ? "bg-primary-50" : "bg-transparent",
                  isReachable ? "cursor-pointer hover:bg-primary-50" : "cursor-not-allowed opacity-40",
                ].join(" ")}
              >
                <span
                  className={[
                    "flex h-10 w-10 items-center justify-center rounded-full text-lg font-bold transition",
                    isDone
                      ? "bg-accent text-white"
                      : isCurrent
                        ? "bg-primary text-white"
                        : "bg-gray-100 text-gray-400",
                  ].join(" ")}
                >
                  {isDone && !isCurrent ? <Check size={20} aria-hidden /> : step.emoji}
                </span>
                <span
                  className={[
                    "whitespace-nowrap text-[11px] font-bold",
                    isCurrent ? "text-primary-700" : "text-gray-500",
                  ].join(" ")}
                >
                  {step.title}
                </span>
              </button>
              {index < WIZARD_STEPS.length - 1 && (
                <span
                  className={`mx-0.5 h-1 w-4 rounded-full sm:w-6 ${isDone ? "bg-accent" : "bg-gray-200"}`}
                  aria-hidden
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
