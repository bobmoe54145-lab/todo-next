import type { Metadata, Viewport } from "next";
import { Noto_Sans_JP } from "next/font/google";
import "./globals.css";

// 日本語の文字。ファイルが大きいので、先読みはしない（表示はすぐ端末の文字で始まり、届いたら切り替わる）
const notoSansJP = Noto_Sans_JP({
  variable: "--font-noto-sans-jp",
  weight: ["400", "500", "700"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "ToDo",
  description: "やることを、カードで見やすく。ログインして使う ToDo リスト",
};

export const viewport: Viewport = {
  themeColor: "#eef5fd",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${notoSansJP.variable} antialiased`}>
      <body className="min-h-dvh">
        <div className="ambient ambient-1" aria-hidden="true" />
        <div className="ambient ambient-2" aria-hidden="true" />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
