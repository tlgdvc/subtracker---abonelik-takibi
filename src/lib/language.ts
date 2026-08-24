import type { Lang } from "../types.ts";

export function resolveLanguage(
  languages: readonly string[],
  saved?: string | null,
): Lang {
  if (saved === "tr" || saved === "en" || saved === "es") return saved;
  for (const browserLanguage of languages) {
    const code = browserLanguage.toLowerCase().split("-")[0];
    if (code === "tr" || code === "en" || code === "es") return code;
  }
  return "tr";
}
