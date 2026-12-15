import type { Metadata } from "next";

import "@kryomrag/design-tokens/tokens.css";

import "./globals.css";

import { ThemeScript } from "@/components/theme/theme-script";

export const metadata: Metadata = {
  title: {
    default: "KryomMind",
    template: "%s · KryomMind",
  },
  description:
    "Enterprise AI retrieval and research intelligence workspace by KryomLabs.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.png", type: "image/png", sizes: "any" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeScript />
        {children}
      </body>
    </html>
  );
}
