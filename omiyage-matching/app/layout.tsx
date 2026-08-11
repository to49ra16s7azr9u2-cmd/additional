import type { Metadata } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/seo";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SouvenirMarket",
    template: "%s｜SouvenirMarket",
  },
  description:
    "自分の国籍・相手の国籍・関係性・用途・予算・持ち運び方法の6条件で、失敗しないお土産を探せる口コミプラットフォーム",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body className="min-h-screen bg-base">
        <LocaleProvider initialLocale="ja">{children}</LocaleProvider>
      </body>
    </html>
  );
}
