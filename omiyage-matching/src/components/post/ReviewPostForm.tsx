"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import {
  COUNTRIES,
  PURPOSES,
  RELATIONSHIPS,
  TRANSPORT_METHODS,
  type CountryCode,
  type NormalizedProduct,
  type PurposeType,
  type RelationshipType,
  type SearchCriteria,
  type TransportMethod,
} from "@/types";
import { Card } from "@/components/ui/Card";
import { ProductSuggestInput } from "./ProductSuggestInput";

export interface ReviewDraft {
  productName: string;
  selectedProduct: NormalizedProduct | null;
  isNewProduct: boolean;
  authorNickname: string;
  authorAttributeSummary: string;
  authorAttributeDuration: string;
  giverNationality: CountryCode;
  receiverNationality: CountryCode;
  relationship: RelationshipType;
  purpose: PurposeType;
  transportMethod: TransportMethod;
  rating: number;
  reactionText: string;
  failureStory: string;
}

const INITIAL_DRAFT: ReviewDraft = {
  productName: "",
  selectedProduct: null,
  isNewProduct: false,
  authorNickname: "",
  authorAttributeSummary: "",
  authorAttributeDuration: "",
  giverNationality: "JP",
  receiverNationality: "MX",
  relationship: "friend",
  purpose: "sightseeing_gift",
  transportMethod: "flight_carryon",
  rating: 5,
  reactionText: "",
  failureStory: "",
};

export function ReviewPostForm({
  initialCriteria,
  onSubmit,
}: {
  /** 直前の検索条件。同じ内容を2回入力させないための初期値 */
  initialCriteria?: SearchCriteria | null;
  onSubmit: (draft: ReviewDraft) => void;
}) {
  const [draft, setDraft] = useState<ReviewDraft>(() => ({
    ...INITIAL_DRAFT,
    giverNationality: initialCriteria?.myNationality ?? INITIAL_DRAFT.giverNationality,
    receiverNationality: initialCriteria?.partnerNationality ?? INITIAL_DRAFT.receiverNationality,
    relationship: initialCriteria?.relationship ?? INITIAL_DRAFT.relationship,
    purpose: initialCriteria?.purpose ?? INITIAL_DRAFT.purpose,
    transportMethod: initialCriteria?.transportMethod ?? INITIAL_DRAFT.transportMethod,
  }));

  const prefilled = Boolean(initialCriteria?.partnerNationality);

  const patch = (next: Partial<ReviewDraft>) => setDraft((current) => ({ ...current, ...next }));

  const canSubmit =
    draft.productName.trim().length > 0 &&
    draft.authorNickname.trim().length > 0 &&
    draft.reactionText.trim().length >= 10;

  return (
    <Card className="p-6 sm:p-8">
      <header className="flex items-center gap-2">
        <Sparkles className="text-primary" size={22} aria-hidden />
        <h2 className="text-xl font-black text-gray-800">お土産の口コミを投稿する</h2>
      </header>
      <p className="mt-1 text-sm text-gray-500">
        投稿するとその日から30日間、すべての口コミが見放題になります。本名は公開されません。
      </p>

      <form
        className="mt-6 space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(draft);
        }}
      >
        <ProductSuggestInput
          targetCountry={draft.receiverNationality}
          value={draft.productName}
          onChange={(value) => patch({ productName: value, selectedProduct: null, isNewProduct: false })}
          onSelectProduct={(product) =>
            patch({ productName: product.name, selectedProduct: product, isNewProduct: false })
          }
          onCreateNew={(name) => patch({ productName: name, selectedProduct: null, isNewProduct: true })}
        />

        {draft.isNewProduct && (
          <p className="rounded-card bg-accent-50 px-4 py-3 text-sm font-bold text-accent-600">
            「{draft.productName}」を新規商品として登録します。
          </p>
        )}

        <fieldset className="space-y-3">
          <legend className="text-sm font-black text-gray-600">
            半匿名プロフィール（本名は使いません）
          </legend>
          <div className="grid gap-3 sm:grid-cols-3">
            <TextField
              label="ペンネーム"
              placeholder="タカ"
              value={draft.authorNickname}
              onChange={(value) => patch({ authorNickname: value })}
            />
            <TextField
              label="属性（年代・立場）"
              placeholder="30代男性・メキシコ駐在員"
              value={draft.authorAttributeSummary}
              onChange={(value) => patch({ authorAttributeSummary: value })}
            />
            <TextField
              label="滞在歴"
              placeholder="1年"
              value={draft.authorAttributeDuration}
              onChange={(value) => patch({ authorAttributeDuration: value })}
            />
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="text-sm font-black text-gray-600">
            渡したシチュエーション
            {prefilled && (
              <span className="ml-2 rounded-full bg-accent-50 px-2 py-0.5 text-[10px] font-bold text-accent-600">
                検索条件から自動入力済み
              </span>
            )}
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectField
              label="自分の国籍"
              value={draft.giverNationality}
              options={COUNTRIES.map((c) => ({ value: c.code, label: `${c.flag} ${c.label}` }))}
              onChange={(value) => patch({ giverNationality: value as CountryCode })}
            />
            <SelectField
              label="相手の国籍"
              value={draft.receiverNationality}
              options={COUNTRIES.map((c) => ({ value: c.code, label: `${c.flag} ${c.label}` }))}
              onChange={(value) => patch({ receiverNationality: value as CountryCode })}
            />
            <SelectField
              label="相手との関係性"
              value={draft.relationship}
              options={RELATIONSHIPS.map((r) => ({ value: r.value, label: r.label }))}
              onChange={(value) => patch({ relationship: value as RelationshipType })}
            />
            <SelectField
              label="用途"
              value={draft.purpose}
              options={PURPOSES.map((p) => ({ value: p.value, label: p.label }))}
              onChange={(value) => patch({ purpose: value as PurposeType })}
            />
            <SelectField
              label="持ち運び方法"
              value={draft.transportMethod}
              options={TRANSPORT_METHODS.map((t) => ({ value: t.value, label: t.label }))}
              onChange={(value) => patch({ transportMethod: value as TransportMethod })}
            />
            <SelectField
              label="評価"
              value={String(draft.rating)}
              options={[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: "★".repeat(n) }))}
              onChange={(value) => patch({ rating: Number(value) })}
            />
          </div>
        </fieldset>

        <TextAreaField
          label="渡した時のリアクション（必須・10文字以上）"
          placeholder="オフィスで配ったら「抹茶の味は初めて！」と大盛り上がりでした。"
          value={draft.reactionText}
          onChange={(value) => patch({ reactionText: value })}
        />

        <TextAreaField
          label="失敗談（任意）"
          placeholder="機内持ち込みにしようとして保安検査で没収されました…"
          value={draft.failureStory}
          onChange={(value) => patch({ failureStory: value })}
        />

        <button type="submit" className="btn-primary w-full" disabled={!canSubmit}>
          投稿して1ヶ月見放題にする
        </button>
      </form>
    </Card>
  );
}

function TextField({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-gray-500">{label}</span>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-card border-2 border-gray-100 bg-white px-4 py-2.5 text-sm font-bold text-gray-800 outline-none focus:border-primary"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-gray-500">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-card border-2 border-gray-100 bg-white px-4 py-2.5 text-sm font-bold text-gray-800 outline-none focus:border-primary"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextAreaField({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-bold text-gray-600">{label}</span>
      <textarea
        rows={4}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="w-full resize-y rounded-card border-2 border-gray-100 bg-white px-4 py-3 text-sm leading-relaxed text-gray-800 outline-none focus:border-primary"
      />
    </label>
  );
}
