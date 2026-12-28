import type { Metadata } from "next";
import { JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const schibsted = Schibsted_Grotesk({ variable: "--font-schibsted", subsets: ["latin"] });
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "CodeViva: can you explain your own code?", template: "%s · CodeViva" },
  description: "Paste a public GitHub repo, answer questions about its real functions, and see what to revise.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${schibsted.variable} ${jetbrains.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="button-main sr-only z-10 focus:not-sr-only focus:absolute focus:top-3 focus:left-3">
          Skip to content
        </a>
        <header className="border-b border-line">
          <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
            <Link href="/" className="rounded text-lg font-bold tracking-tight">
              Code<span className="marked ml-0.5">Viva</span>
            </Link>
            <div className="-mr-2 flex gap-1 font-medium sm:-mr-3">
              <Link href="/" className="rounded-lg px-2 py-2.5 whitespace-nowrap sm:px-3 hover:bg-sunken">
                New quiz
              </Link>
              <Link href="/progress" className="rounded-lg px-2 py-2.5 whitespace-nowrap sm:px-3 hover:bg-sunken">
                Progress
              </Link>
            </div>
          </nav>
        </header>
        <main id="main" className="flex-1">
          {children}
        </main>
      </body>
    </html>
  );
}
