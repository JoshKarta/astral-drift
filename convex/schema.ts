import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const languageValidator = v.union(
  v.literal("nl"),
  v.literal("en"),
  v.literal("both"),
);

export const categoryValidator = v.union(
  v.literal("jongens"),
  v.literal("meisjes"),
  v.literal("dieren"),
  v.literal("vruchten"),
  v.literal("landen"),
);

export const statusValidator = v.union(
  v.literal("correct"),
  v.literal("unknown"),
  v.literal("wrong_letter"),
  v.literal("empty"),
);

export default defineSchema({
  users: defineTable({
    clerkId: v.string(), // Clerk User ID
    name: v.string(),
  }),
  playgrounds: defineTable({
    code: v.string(), // unique join code
    hostId: v.string(), // username of the host
    playerIds: v.array(v.string()),
    status: v.string(), // waiting, playing, finished
    rounds: v.number(),
    timer: v.number(), // in seconds
    currentRound: v.number(),
    currentLetter: v.string(),
    roundLetters: v.optional(v.record(v.string(), v.string())),
    roundEndsAt: v.optional(v.number()),
    forDummies: v.optional(v.boolean()), // whether this playground is for dummies
    language: v.optional(languageValidator), // which words count; missing = both
  }).index("by_code", ["code"]),
  players: defineTable({
    username: v.string(),
    // Secret kept in the player's browser. Never return this from a query.
    token: v.optional(v.string()),
    playgroundId: v.string(),
    score: v.number(),
    answers: v.array(
      v.object({
        round: v.number(),
        fields: v.record(v.string(), v.string()),
        // Outcome of the player's last check in this round, per category
        checked: v.optional(
          v.record(
            v.string(),
            v.object({ word: v.string(), status: statusValidator }),
          ),
        ),
        // Final outcome, written once when the round ends
        results: v.optional(
          v.record(
            v.string(),
            v.object({
              status: statusValidator,
              points: v.number(),
              duplicateWith: v.array(v.string()),
            }),
          ),
        ),
      }),
    ),
  }).index("by_playground", ["playgroundId", "username"]),
  // Accepted words. Filled by `npx convex run words:load`.
  words: defineTable({
    category: categoryValidator,
    language: v.union(v.literal("nl"), v.literal("en"), v.literal("all")),
    key: v.string(), // normalizeWord(word)
    word: v.string(),
    // Words in the same group are one answer ("USA" and "United States")
    group: v.optional(v.string()),
  }).index("by_lookup", ["category", "language", "key"]),
  // Answers players gave that are not in the word list, for review.
  missingWords: defineTable({
    category: categoryValidator,
    language: languageValidator,
    key: v.string(),
    word: v.string(),
    count: v.number(),
    lastSeen: v.number(),
  }).index("by_key", ["category", "language", "key"]),
  // The original word records. Still accepted as answers.
  data: defineTable({
    man: v.string(),
    woman: v.string(),
    fruit: v.string(),
    country: v.string(),
    animal: v.string(),
  })
    .index("by_man", ["man"])
    .index("by_woman", ["woman"])
    .index("by_fruit", ["fruit"])
    .index("by_country", ["country"])
    .index("by_animal", ["animal"]),
});
