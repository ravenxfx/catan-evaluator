import type { Metadata } from "next";
import type { Lang, Paths } from "./i18n";

export const SITE_URL = "https://catan-boards.com";
export const SITE_NAME = "Catan Boards";

/** hreflang links: every page names both languages, English is the fallback for all others. */
export const languageLinks = (paths: Paths) => ({ en: paths.en, de: paths.de, "x-default": paths.en });

export function pageMetadata(lang: Lang, paths: Paths, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: paths[lang], languages: languageLinks(paths) },
    openGraph: {
      title,
      description,
      url: paths[lang],
      siteName: SITE_NAME,
      type: "website",
      locale: lang === "de" ? "de_DE" : "en_US",
      alternateLocale: lang === "de" ? "en_US" : "de_DE",
    },
  };
}

export function layoutMetadata(): Metadata {
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
    other: { "google-adsense-account": "ca-pub-4388511727175069" },
  };
}
