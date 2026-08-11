/**
 * アプリのロゴマーク。
 * オレンジの果実が緑の土（マウンド）に乗ったモチーフ。ブランドカラー
 * （プライマリ #FF8A00 / アクセント #2ECC71）をそのまま使う。
 * favicon（app/icon.svg）と見た目を揃えてあるので、タブとヘッダーで
 * 同じマークとして認識できる。
 */
export function AppIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      {/* 緑の土（マウンド） */}
      <ellipse cx="32" cy="50" rx="24" ry="9" fill="#2ECC71" />
      <ellipse cx="32" cy="47" rx="24" ry="9" fill="#37D67F" />

      {/* オレンジの果実 */}
      <circle cx="32" cy="27" r="18" fill="#FF8A00" />
      <path
        d="M20 20 C24 15, 40 15, 44 20"
        stroke="#FFA83D"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.55"
      />

      {/* 葉っぱ */}
      <path d="M32 11 C30 4, 22 3, 20 7 C24 12, 29 12, 32 11 Z" fill="#2ECC71" />
      <rect x="30.5" y="7" width="3" height="7" rx="1.5" fill="#1FA35A" />
    </svg>
  );
}
