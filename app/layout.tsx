import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "STRIDE - Lessons built around what you get wrong",
  description: "STRIDE generates each lesson from your last result, so you spend time on what you're actually getting wrong.",
  manifest: "/manifest.json",
  appleWebApp: { title: "STRIDE", statusBarStyle: "black-translucent" },
};
export const viewport = { themeColor: "#08090d" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (<html lang="en"><body className="min-h-screen flex flex-col">{children}</body></html>);
}
