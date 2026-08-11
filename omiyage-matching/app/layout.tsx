import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "お土産マッチング（仮）",
  description:
    "自分の国籍・相手の国籍・関係性・用途・予算・持ち運び方法の6条件で、失敗しないお土産を探せる口コミプラットフォーム",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="min-h-screen bg-base">{children}</body>
    </html>
  );
}
