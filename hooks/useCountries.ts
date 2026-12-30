"use client";

import { useMemo } from "react";
import { SelectOption } from "@/components/SelectWithSearch";
import { countries } from "@/data/wordlists/countries";
import { Language } from "@/lib/words";

/** Country names for the picker, in the language of the game. */
export function useCountries(language: Language): SelectOption[] {
  return useMemo(() => {
    const names = new Set<string>();
    for (const country of countries) {
      if (language !== "en") names.add(country.nl[0]);
      if (language !== "nl") names.add(country.en[0]);
    }
    return [...names]
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({ value: name, label: name }));
  }, [language]);
}
