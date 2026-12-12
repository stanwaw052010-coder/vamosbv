import type { Locale } from "../config";
import type { Dictionary } from "./en";
import en from "./en";
import nl from "./nl";
import de from "./de";
import fr from "./fr";
import ru from "./ru";

const dictionaries: Record<Locale, Dictionary> = { en, nl, de, fr, ru };
export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? en;
}
export type { Dictionary };
