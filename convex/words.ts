import {
  internalAction,
  internalMutation,
  internalQuery,
  MutationCtx,
  QueryCtx,
} from "./_generated/server";
import { internal } from "./_generated/api";
import { ConvexError, v } from "convex/values";
import { categoryValidator } from "./schema";
import {
  AnswerStatus,
  CATEGORIES,
  Category,
  Language,
  normalizeWord,
} from "../lib/words";
import { boys, girls } from "../data/wordlists/names";
import { animalsEn, animalsNl } from "../data/wordlists/animals";
import { fruitsEn, fruitsNl } from "../data/wordlists/fruits";
import { countries } from "../data/wordlists/countries";

type WordLanguage = "nl" | "en" | "all";

const OLD_FIELDS = {
  jongens: "man",
  meisjes: "woman",
  dieren: "animal",
  vruchten: "fruit",
  landen: "country",
} as const;

function wordLanguages(language: Language): WordLanguage[] {
  return language === "both" ? ["nl", "en", "all"] : [language, "all"];
}

/** Looks a word up. Returns the group it belongs to, or null if unknown. */
async function findWord(
  ctx: QueryCtx,
  category: Category,
  answer: string,
  language: Language,
): Promise<string | null> {
  const key = normalizeWord(answer);
  for (const lang of wordLanguages(language)) {
    const match = await ctx.db
      .query("words")
      .withIndex("by_lookup", (q) =>
        q.eq("category", category).eq("language", lang).eq("key", key),
      )
      .first();
    if (match) return match.group ?? key;
  }

  // The original records are English, except for names, which fit any language.
  const isName = category === "jongens" || category === "meisjes";
  if (language === "nl" && !isName) return null;
  const field = OLD_FIELDS[category];
  const old = await ctx.db
    .query("data")
    .withIndex(`by_${field}`, (q) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (q as any).eq(field, answer.trim().toLowerCase()),
    )
    .first();
  return old ? key : null;
}

/** Judges one answer: does it start with the letter, and is it a known word? */
export async function judgeAnswer(
  ctx: QueryCtx,
  category: Category,
  answer: string,
  letter: string,
  language: Language,
): Promise<{ status: AnswerStatus; group: string }> {
  const key = normalizeWord(answer);
  if (!key) return { status: "empty", group: "" };
  if (key[0] !== letter.toLowerCase()) {
    return { status: "wrong_letter", group: key };
  }
  const group = await findWord(ctx, category, answer, language);
  return group === null
    ? { status: "unknown", group: key }
    : { status: "correct", group };
}

/** Remembers an unknown answer so it can be reviewed later. */
export async function recordMissingWord(
  ctx: MutationCtx,
  category: Category,
  language: Language,
  word: string,
) {
  const key = normalizeWord(word);
  const existing = await ctx.db
    .query("missingWords")
    .withIndex("by_key", (q) =>
      q.eq("category", category).eq("language", language).eq("key", key),
    )
    .first();
  if (existing) {
    await ctx.db.patch(existing._id, {
      count: existing.count + 1,
      lastSeen: Date.now(),
    });
  } else {
    await ctx.db.insert("missingWords", {
      category,
      language,
      key,
      word: word.trim(),
      count: 1,
      lastSeen: Date.now(),
    });
  }
}

/** Letters with enough words in every category to make a fair round. */
export async function playableLetters(
  ctx: QueryCtx,
  language: Language,
): Promise<string[]> {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const playable = await Promise.all(
    letters.map(async (letter) => {
      const from = letter.toLowerCase();
      const to = String.fromCharCode(from.charCodeAt(0) + 1);
      const enough = await Promise.all(
        CATEGORIES.map(async (category) => {
          // Few countries share a letter, so one is enough there.
          const needed = category === "landen" ? 1 : 3;
          let found = 0;
          for (const lang of wordLanguages(language)) {
            const words = await ctx.db
              .query("words")
              .withIndex("by_lookup", (q) =>
                q
                  .eq("category", category)
                  .eq("language", lang)
                  .gte("key", from)
                  .lt("key", to),
              )
              .take(needed);
            found += words.length;
            if (found >= needed) return true;
          }
          return false;
        }),
      );
      return enough.every(Boolean);
    }),
  );
  return letters.filter((_, i) => playable[i]);
}

// ---------------------------------------------------------------------------
// Commands, run from the terminal
// ---------------------------------------------------------------------------

type WordRow = {
  category: Category;
  language: WordLanguage;
  key: string;
  word: string;
  group?: string;
};

function allWords(): WordRow[] {
  const rows = new Map<string, WordRow>();
  const add = (
    category: Category,
    language: WordLanguage,
    word: string,
    group?: string,
  ) => {
    const key = normalizeWord(word);
    const id = `${category}/${language}/${key}`;
    if (key && !rows.has(id)) {
      rows.set(id, { category, language, key, word: word.trim(), group });
    }
  };
  const addList = (category: Category, language: WordLanguage, list: string) =>
    list.split(",").forEach((word) => add(category, language, word));

  addList("jongens", "all", boys);
  addList("meisjes", "all", girls);
  addList("dieren", "nl", animalsNl);
  addList("dieren", "en", animalsEn);
  addList("vruchten", "nl", fruitsNl);
  addList("vruchten", "en", fruitsEn);
  for (const country of countries) {
    country.nl.forEach((name) => add("landen", "nl", name, country.code));
    country.en.forEach((name) => add("landen", "en", name, country.code));
  }
  return [...rows.values()];
}

export const insertWords = internalMutation({
  args: {
    rows: v.array(
      v.object({
        category: categoryValidator,
        language: v.union(v.literal("nl"), v.literal("en"), v.literal("all")),
        key: v.string(),
        word: v.string(),
        group: v.optional(v.string()),
      }),
    ),
  },
  handler: async (ctx, { rows }) => {
    let added = 0;
    for (const row of rows) {
      const existing = await ctx.db
        .query("words")
        .withIndex("by_lookup", (q) =>
          q
            .eq("category", row.category)
            .eq("language", row.language)
            .eq("key", row.key),
        )
        .first();
      if (!existing) {
        await ctx.db.insert("words", row);
        added++;
      }
    }
    return added;
  },
});

/**
 * Loads the lists in data/wordlists into the database.
 * Safe to run again: it only adds words that are not there yet.
 *   npx convex run words:load
 */
export const load = internalAction({
  args: {},
  handler: async (ctx): Promise<{ total: number; added: number }> => {
    const rows = allWords();
    let added = 0;
    for (let i = 0; i < rows.length; i += 500) {
      added += await ctx.runMutation(internal.words.insertWords, {
        rows: rows.slice(i, i + 500),
      });
    }
    return { total: rows.length, added };
  },
});

/**
 * Lists answers that were not recognised, most frequent first.
 *   npx convex run words:missing
 */
export const missing = internalQuery({
  args: {},
  handler: async (ctx) => {
    const words = await ctx.db.query("missingWords").order("desc").take(1000);
    return words
      .sort((a, b) => b.count - a.count)
      .map(({ category, language, word, count }) => ({
        category,
        language,
        word,
        count,
      }));
  },
});

async function removeMissing(
  ctx: MutationCtx,
  category: Category,
  key: string,
) {
  let removed = 0;
  for (const language of ["nl", "en", "both"] as const) {
    const rows = await ctx.db
      .query("missingWords")
      .withIndex("by_key", (q) =>
        q.eq("category", category).eq("language", language).eq("key", key),
      )
      .collect();
    for (const row of rows) {
      await ctx.db.delete(row._id);
      removed++;
    }
  }
  return removed;
}

/**
 * Accepts a word from now on. Use language "nl", "en" or "all".
 *   npx convex run words:approve '{"category":"dieren","word":"hond","language":"nl"}'
 */
export const approve = internalMutation({
  args: {
    category: categoryValidator,
    word: v.string(),
    language: v.union(v.literal("nl"), v.literal("en"), v.literal("all")),
  },
  handler: async (ctx, { category, word, language }) => {
    const key = normalizeWord(word);
    if (!key) throw new ConvexError("That word has no letters in it.");
    const existing = await ctx.db
      .query("words")
      .withIndex("by_lookup", (q) =>
        q.eq("category", category).eq("language", language).eq("key", key),
      )
      .first();
    if (!existing) {
      await ctx.db.insert("words", {
        category,
        language,
        key,
        word: word.trim(),
      });
    }
    await removeMissing(ctx, category, key);
    return { approved: word };
  },
});

/**
 * Takes a word off the review list without accepting it.
 *   npx convex run words:dismiss '{"category":"dieren","word":"asdf"}'
 */
export const dismiss = internalMutation({
  args: { category: categoryValidator, word: v.string() },
  handler: async (ctx, { category, word }) => ({
    removed: await removeMissing(ctx, category, normalizeWord(word)),
  }),
});
