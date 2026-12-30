import {
  internalMutation,
  mutation,
  MutationCtx,
  query,
} from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { Doc, Id } from "./_generated/dataModel";
import {
  CATEGORIES,
  Language,
  MAX_ANSWER_LENGTH,
  normalizeWord,
} from "../lib/words";
import { judgeAnswer, playableLetters, recordMissingWord } from "./words";
import { scoreRound } from "./points";
import { findPlayground, requireHost, requirePlayer } from "./playground";

// The round closes slightly after the countdown shows zero, so the last
// letters a player typed still arrive.
const GRACE_MS = 1000;

const playerArgs = {
  code: v.string(),
  username: v.string(),
  token: v.string(),
};

async function beginRound(
  ctx: MutationCtx,
  playground: Doc<"playgrounds">,
  round: number,
) {
  const usedLetters = round === 1 ? {} : { ...(playground.roundLetters ?? {}) };
  const playable = await playableLetters(ctx, playground.language ?? "both");
  if (playable.length === 0) {
    throw new ConvexError(
      "The word list is empty. Run: npx convex run words:load",
    );
  }
  const fresh = playable.filter((l) => !Object.values(usedLetters).includes(l));
  const options = fresh.length > 0 ? fresh : playable;
  const letter = options[Math.floor(Math.random() * options.length)];
  const roundEndsAt = Date.now() + playground.timer * 1000;

  await ctx.db.patch(playground._id, {
    status: "playing",
    currentRound: round,
    currentLetter: letter,
    roundLetters: { ...usedLetters, [String(round)]: letter },
    roundEndsAt,
  });
  await ctx.scheduler.runAt(roundEndsAt + GRACE_MS, internal.game.endRound, {
    playgroundId: playground._id,
    roundEndsAt,
  });
}

async function finishRound(ctx: MutationCtx, playground: Doc<"playgrounds">) {
  await scoreRound(ctx, playground);
  if (playground.currentRound >= playground.rounds) {
    await ctx.db.patch(playground._id, {
      status: "finished",
      roundEndsAt: undefined,
    });
  } else {
    await beginRound(ctx, playground, playground.currentRound + 1);
  }
}

/** Runs once per round, on the server, when the time is up. */
export const endRound = internalMutation({
  args: { playgroundId: v.id("playgrounds"), roundEndsAt: v.number() },
  handler: async (ctx, { playgroundId, roundEndsAt }) => {
    const playground = await ctx.db.get(playgroundId);
    // Ignore timers from rounds that were skipped or restarted
    if (
      !playground ||
      playground.status !== "playing" ||
      playground.roundEndsAt !== roundEndsAt
    )
      return;
    await finishRound(ctx, playground);
  },
});

/** Host only. Starts the game, or restarts it from round 1 with empty scores. */
export const startGame = mutation({
  args: { ...playerArgs, restart: v.optional(v.boolean()) },
  handler: async (ctx, { restart, ...args }) => {
    const playground = await requireHost(ctx, args);
    if (playground.status === "playing" && !restart) {
      throw new ConvexError("The game has already started.");
    }

    const players = await ctx.db
      .query("players")
      .withIndex("by_playground", (q) => q.eq("playgroundId", playground._id))
      .collect();
    for (const player of players) {
      await ctx.db.patch(player._id, { score: 0, answers: [] });
    }
    await beginRound(ctx, playground, 1);
  },
});

/** Host only. Ends the current round early, keeping everyone's scores. */
export const skipRound = mutation({
  args: { ...playerArgs, round: v.number() },
  handler: async (ctx, { round, ...args }) => {
    const playground = await requireHost(ctx, args);
    // A double click, or the timer got there first
    if (playground.status !== "playing" || playground.currentRound !== round)
      return;
    await finishRound(ctx, playground);
  },
});

/** Merges typed answers into the round, leaving accepted ones untouched. */
function mergeAnswers(
  player: Doc<"players">,
  round: number,
  fields: Record<string, string>,
) {
  const entry = player.answers.find((a) => a.round === round);
  const merged: Record<string, string> = { ...(entry?.fields ?? {}) };
  for (const category of CATEGORIES) {
    if (entry?.checked?.[category]?.status === "correct") continue;
    if (fields[category] !== undefined) {
      merged[category] = fields[category].trim().slice(0, MAX_ANSWER_LENGTH);
    }
  }
  return { ...entry, round, fields: merged };
}

async function saveEntry(
  ctx: MutationCtx,
  playerId: Id<"players">,
  answers: Doc<"players">["answers"],
  entry: Doc<"players">["answers"][number],
) {
  await ctx.db.patch(playerId, {
    answers: [...answers.filter((a) => a.round !== entry.round), entry],
  });
}

const answerArgs = {
  ...playerArgs,
  round: v.number(),
  // Guards against answers from before a restart landing in the new round 1
  roundEndsAt: v.number(),
  fields: v.record(v.string(), v.string()),
};

function isOpen(
  playground: Doc<"playgrounds">,
  round: number,
  roundEndsAt: number,
) {
  return (
    playground.status === "playing" &&
    playground.currentRound === round &&
    playground.roundEndsAt === roundEndsAt
  );
}

/** Saves what a player is typing, so nothing is lost when time runs out. */
export const saveDraft = mutation({
  args: answerArgs,
  handler: async (ctx, { round, roundEndsAt, fields, ...args }) => {
    const { playground, player } = await requirePlayer(ctx, args);
    if (!isOpen(playground, round, roundEndsAt)) return;
    await saveEntry(
      ctx,
      player._id,
      player.answers,
      mergeAnswers(player, round, fields),
    );
  },
});

/** Checks all answers. Correct ones lock, the others can be tried again. */
export const checkAnswers = mutation({
  args: answerArgs,
  handler: async (ctx, { round, roundEndsAt, fields, ...args }) => {
    const { playground, player } = await requirePlayer(ctx, args);
    if (!isOpen(playground, round, roundEndsAt)) {
      throw new ConvexError("This round is over.");
    }
    const language: Language = playground.language ?? "both";
    const entry = mergeAnswers(player, round, fields);
    const previous = entry.checked ?? {};
    const checked = { ...previous };

    for (const category of CATEGORIES) {
      if (previous[category]?.status === "correct") continue;
      const word = entry.fields[category] ?? "";
      const { status } = await judgeAnswer(
        ctx,
        category,
        word,
        playground.currentLetter,
        language,
      );
      const isRepeat =
        normalizeWord(previous[category]?.word ?? "") === normalizeWord(word);
      if (status === "unknown" && !isRepeat) {
        await recordMissingWord(ctx, category, language, word);
      }
      checked[category] = { word, status };
    }

    await saveEntry(ctx, player._id, player.answers, { ...entry, checked });
    return checked;
  },
});

/** The calling player's own answers in the current round. */
export const myRound = query({
  args: playerArgs,
  handler: async (ctx, { code, username, token }) => {
    const playground = await findPlayground(ctx, code);
    if (!playground) return null;
    const player = await ctx.db
      .query("players")
      .withIndex("by_playground", (q) =>
        q.eq("playgroundId", playground._id).eq("username", username),
      )
      .unique();
    if (!player || player.token !== token) return { joined: false as const };
    const entry = player.answers.find(
      (a) => a.round === playground.currentRound,
    );
    return {
      joined: true as const,
      roundEndsAt: playground.roundEndsAt,
      fields: entry?.fields ?? {},
      checked: entry?.checked ?? {},
    };
  },
});

export const getPlayerScore = query({
  args: { code: v.string(), username: v.string() },
  handler: async (ctx, { code, username }) => {
    const playground = await findPlayground(ctx, code);
    if (!playground) return null;
    const player = await ctx.db
      .query("players")
      .withIndex("by_playground", (q) =>
        q.eq("playgroundId", playground._id).eq("username", username),
      )
      .unique();
    if (!player) return null;
    return {
      username: player.username,
      score: player.score,
      currentRound: playground.currentRound,
      totalRounds: playground.rounds,
    };
  },
});

export const getPlaygroundLeaderboard = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const playground = await findPlayground(ctx, code);
    if (!playground) return [];
    const players = await ctx.db
      .query("players")
      .withIndex("by_playground", (q) => q.eq("playgroundId", playground._id))
      .collect();
    return players
      .map(({ username, score }) => ({ username, score }))
      .sort((a, b) => b.score - a.score);
  },
});

/** Answers and points per round. Only rounds that have ended are included. */
export const getPlaygroundResults = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    const playground = await findPlayground(ctx, code);
    if (!playground) return null;
    const players = await ctx.db
      .query("players")
      .withIndex("by_playground", (q) => q.eq("playgroundId", playground._id))
      .collect();

    const roundsPlayed = [
      ...new Set(
        players.flatMap((p) =>
          p.answers.filter((a) => a.results).map((a) => a.round),
        ),
      ),
    ].sort((a, b) => a - b);

    const roundLetters: Record<number, string> = {};
    const resultsByRound: Record<
      number,
      Array<{
        username: string;
        answers: Record<string, string>;
        categoryDetails: Record<
          string,
          {
            answer: string;
            points: number;
            isValid: boolean;
            isDuplicate: boolean;
            duplicateWith: string[];
          }
        >;
        roundScore: number;
        score: number;
      }>
    > = {};

    for (const round of roundsPlayed) {
      roundLetters[round] = playground.roundLetters?.[String(round)] ?? "";
      resultsByRound[round] = players.map((player) => {
        const entry = player.answers.find((a) => a.round === round);
        const answers: Record<string, string> = {};
        const categoryDetails: (typeof resultsByRound)[number][number]["categoryDetails"] =
          {};
        let roundScore = 0;
        for (const category of CATEGORIES) {
          const result = entry?.results?.[category];
          const answer = entry?.fields[category] ?? "";
          answers[category] = answer;
          roundScore += result?.points ?? 0;
          categoryDetails[category] = {
            answer,
            points: result?.points ?? 0,
            isValid: result?.status === "correct",
            isDuplicate: (result?.duplicateWith.length ?? 0) > 0,
            duplicateWith: result?.duplicateWith ?? [],
          };
        }
        return {
          username: player.username,
          answers,
          categoryDetails,
          roundScore,
          score: player.score,
        };
      });
    }

    return {
      playground: {
        code: playground.code,
        rounds: playground.rounds,
        status: playground.status,
        currentRound: playground.currentRound,
        language: playground.language ?? ("both" as const),
      },
      roundLetters,
      resultsByRound,
      roundsPlayed,
      fieldNames: [...CATEGORIES],
    };
  },
});
