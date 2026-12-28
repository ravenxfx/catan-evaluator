"use client";

import { usePathname } from "next/navigation";
import { Lang, LANG_NAMES, LANGS, translatePath } from "@/lib/i18n";

/** Links to the same page in the other language. */
export default function LanguageSwitch({ lang }: { lang: Lang }) {
  const pathname = usePathname();
  return (
    <nav aria-label={lang === "de" ? "Sprache" : "Language"} className="flex gap-1 text-sm">
      {LANGS.map((l) => (
        <a
          key={l}
          href={translatePath(pathname, l)}
          hrefLang={l}
          lang={l}
          aria-current={l === lang ? "true" : undefined}
          className={`rounded-md px-2 py-1.5 ${l === lang ? "bg-foam font-semibold" : "text-muted hover:bg-foam"}`}
        >
          {LANG_NAMES[l]}
        </a>
      ))}
    </nav>
  );
}
