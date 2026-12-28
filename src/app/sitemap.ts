import type { MetadataRoute } from "next";
import { ALL_BOARDS, pathsOf } from "@/lib/fairest";
import { LANGS, PATHS, Paths } from "@/lib/i18n";
import { languageLinks, SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: Paths[] = [...Object.values(PATHS), ...ALL_BOARDS.map(pathsOf)];
  return pages.flatMap((paths) => {
    const languages = Object.fromEntries(
      Object.entries(languageLinks(paths)).map(([lang, path]) => [lang, `${SITE_URL}${path}`])
    );
    return LANGS.map((lang) => ({ url: `${SITE_URL}${paths[lang]}`, alternates: { languages } }));
  });
}
