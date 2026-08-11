"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import {
  COUNTRIES,
  EMPTY_SEARCH_CRITERIA,
  PURPOSES,
  RELATIONSHIPS,
  TRANSPORT_METHODS,
  type CountryCode,
  type PurposeType,
  type RelationshipType,
  type SearchCriteria,
  type TransportMethod,
} from "@/types";
import { isStepComplete } from "@/lib/matching";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { defaultNationalityFor } from "@/lib/behavioral";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { Stepper, WIZARD_STEPS } from "./Stepper";
import { OptionGrid } from "./OptionGrid";
import { BudgetStep } from "./BudgetStep";

const CURRENCY_BY_COUNTRY: Record<CountryCode, string> = {
  JP: "JPY",
  US: "USD",
  MX: "MXN",
  KR: "KRW",
  FR: "EUR",
  DE: "EUR",
  IT: "EUR",
  ES: "EUR",
  UK: "GBP",
};

export function SearchWizard({
  initialCriteria,
  onSearch,
}: {
  /** 検索済みの条件。「条件を変更」で戻ったときに入力を失わないための復元値 */
  initialCriteria?: SearchCriteria | null;
  onSearch: (criteria: SearchCriteria) => void;
}) {
  const { locale } = useLocale();

  // デフォルト効果: 自国は表示言語から推定して初期選択しておく。
  // 最初のステップが「選択済み」で始まるので着手のハードルが下がる。
  // もちろん他の国に変更できる。
  const [criteria, setCriteria] = useState<SearchCriteria>(
    () =>
      initialCriteria ?? {
        ...EMPTY_SEARCH_CRITERIA,
        myNationality: defaultNationalityFor(locale),
      }
  );
  // 条件を変更しに戻ったときは、最後のステップから再開する
  const [step, setStep] = useState(initialCriteria ? WIZARD_STEPS.length - 1 : 0);

  const completedSteps = useMemo(
    () => WIZARD_STEPS.map((_, index) => isStepComplete(criteria, index)),
    [criteria]
  );

  const patch = (next: Partial<SearchCriteria>) =>
    setCriteria((current) => ({ ...current, ...next }));

  /** 選択と同時に次のステップへ進む（予算ステップは手入力のため自動遷移しない） */
  const selectAndAdvance = (next: Partial<SearchCriteria>) => {
    patch(next);
    setStep((current) => Math.min(current + 1, WIZARD_STEPS.length - 1));
  };

  const isLastStep = step === WIZARD_STEPS.length - 1;
  const canSearch = completedSteps.every(Boolean);
  const currency = criteria.partnerNationality
    ? CURRENCY_BY_COUNTRY[criteria.partnerNationality]
    : "JPY";

  return (
    <Card className="p-6 sm:p-8">
      <Stepper currentStep={step} completedSteps={completedSteps} onStepClick={setStep} />

      <div className="mt-6">
        <h2 className="text-xl font-black text-gray-800">
          {stepHeading(step)}
        </h2>
        <p className="mt-1 text-sm text-gray-500">{stepDescription(step)}</p>
      </div>

      <div className="mt-6 min-h-[240px]">
        {step === 0 && (
          <OptionGrid<CountryCode>
            options={COUNTRIES.map((c) => ({ value: c.code, label: c.label, visual: c.flag }))}
            selected={criteria.myNationality}
            onSelect={(value) => selectAndAdvance({ myNationality: value })}
          />
        )}

        {step === 1 && (
          <OptionGrid<CountryCode>
            options={COUNTRIES.map((c) => ({ value: c.code, label: c.label, visual: c.flag }))}
            selected={criteria.partnerNationality}
            onSelect={(value) => selectAndAdvance({ partnerNationality: value })}
          />
        )}

        {step === 2 && (
          <OptionGrid<RelationshipType>
            options={RELATIONSHIPS.map((r) => ({
              value: r.value,
              label: r.label,
              visual: <Icon name={r.icon} className="h-8 w-8 text-primary" />,
            }))}
            selected={criteria.relationship}
            onSelect={(value) => selectAndAdvance({ relationship: value })}
          />
        )}

        {step === 3 && (
          <OptionGrid<PurposeType>
            options={PURPOSES.map((p) => ({
              value: p.value,
              label: p.label,
              visual: <Icon name={p.icon} className="h-8 w-8 text-accent" />,
            }))}
            selected={criteria.purpose}
            onSelect={(value) => selectAndAdvance({ purpose: value })}
          />
        )}

        {step === 4 && <BudgetStep criteria={criteria} onChange={patch} currency={currency} />}

        {step === 5 && (
          <OptionGrid<TransportMethod>
            columns={3}
            options={TRANSPORT_METHODS.map((t) => ({
              value: t.value,
              label: t.label,
              description: t.description,
              visual: <Icon name={t.icon} className="h-8 w-8 text-primary" />,
            }))}
            selected={criteria.transportMethod}
            onSelect={(value) => patch({ transportMethod: value })}
          />
        )}
      </div>

      <div className="mt-8 flex items-center justify-between gap-3">
        <button
          type="button"
          className="btn-ghost flex items-center gap-1 disabled:opacity-40"
          disabled={step === 0}
          onClick={() => setStep((current) => Math.max(0, current - 1))}
        >
          <ChevronLeft size={18} aria-hidden />
          戻る
        </button>

        {isLastStep ? (
          <button
            type="button"
            className="btn-primary flex items-center gap-2"
            disabled={!canSearch}
            onClick={() => onSearch(criteria)}
          >
            <Search size={18} aria-hidden />
            この条件でお土産を探す
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary flex items-center gap-1"
            disabled={!completedSteps[step]}
            onClick={() => setStep((current) => Math.min(current + 1, WIZARD_STEPS.length - 1))}
          >
            次へ
            <ChevronRight size={18} aria-hidden />
          </button>
        )}
      </div>
    </Card>
  );
}

function stepHeading(step: number): string {
  return [
    "あなたの国籍を選んでください",
    "誰に渡しますか？（相手の国籍）",
    "相手との関係性は？",
    "どんな用途で渡しますか？",
    "予算と人数を教えてください",
    "どうやって持ち運びますか？",
  ][step];
}

function stepDescription(step: number): string {
  return [
    "文化背景の違いを踏まえたおすすめを出すために使います",
    "相手の国で好まれる／珍しがられる品を優先します",
    "フォーマル度合いに合わせて価格帯と見栄えを調整します",
    "同じ商品でもシーンによって刺さり方が変わります",
    "総額でも、1個あたりの単価×人数でも指定できます",
    "液体・割れ物・温度帯を自動で判定して危険な商品を除外します",
  ][step];
}
