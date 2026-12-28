import { Bricolage_Grotesque, Figtree } from "next/font/google";
import Link from "next/link";
import LanguageSwitch from "@/components/LanguageSwitch";
import { Lang, LEGAL_PATHS, PATHS } from "@/lib/i18n";
import { OWNER_COMPLETE } from "@/lib/owner";
import { SITE_NAME } from "@/lib/site";

const heading = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-heading" });
const body = Figtree({ subsets: ["latin"], variable: "--font-body" });

const TEXT = {
  en: {
    menu: "Main",
    ranking: "Fairest boards",
    generator: "Generator",
    check: "Checker",
    method: "Method",
    legal: "Legal",
    notice: "Legal notice",
    privacy: "Privacy",
    footer:
      "An independent fan project for the base game with 3 or 4 players. Not affiliated with or endorsed by CATAN GmbH. CATAN is a trademark of its owner.",
  },
  de: {
    menu: "Hauptmenü",
    ranking: "Rangliste",
    generator: "Generator",
    check: "Brett prüfen",
    method: "Methode",
    legal: "Rechtliches",
    notice: "Impressum",
    privacy: "Datenschutz",
    footer:
      "Unabhängiges Fanprojekt zum Basisspiel für 3 oder 4 Spieler, ohne Verbindung zur CATAN GmbH. CATAN ist eine Marke ihres Inhabers.",
  },
};

export default function SiteShell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const t = TEXT[lang];
  return (
    <html lang={lang} className={`${heading.variable} ${body.variable}`}>
      <body className="flex min-h-dvh flex-col antialiased">
        <header className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <Link href={PATHS.home[lang]} className="mr-auto flex items-center gap-2 font-display text-xl font-bold">
              <svg viewBox="0 0 64 64" className="size-8" aria-hidden>
                <path d="M32 2 58 17v30L32 62 6 47V17Z" fill="#a8431f" />
                <path d="M32 17 45 24.5v15L32 47l-13-7.5v-15Z" fill="#ebc250" />
              </svg>
              {SITE_NAME}
            </Link>
            <nav aria-label={t.menu} className="order-last -mx-2 flex w-full flex-wrap md:order-none md:w-auto">
              {(["ranking", "generator", "check", "method"] as const).map((page) => (
                <Link
                  key={page}
                  href={PATHS[page][lang]}
                  className="rounded-md px-2 py-1.5 text-[0.94rem] font-semibold hover:bg-foam sm:px-3 sm:text-base"
                >
                  {t[page]}
                </Link>
              ))}
            </nav>
            <LanguageSwitch lang={lang} />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12">{children}</main>

        <footer className="border-t border-line bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-10 gap-y-4 px-4 py-6 text-sm text-muted">
            <p className="max-w-prose">{t.footer}</p>
            <nav aria-label={t.legal} className="flex gap-5">
              {(["notice", "privacy"] as const).filter((page) => page !== "notice" || OWNER_COMPLETE).map((page) => (
                <Link key={page} href={LEGAL_PATHS[page][lang]} className="link">
                  {t[page]}
                </Link>
              ))}
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
