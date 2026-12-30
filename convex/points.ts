import { Doc } from "./_generated/dataModel";
import { MutationCtx } from "./_generated/server";
import { AnswerStatus, CATEGORIES, Language } from "../lib/words";
import { judgeAnswer, recordMissingWord } from "./words";

export const UNIQUE_POINTS = 10;
export const DUPLICATE_POINTS = 5;

/**
 * Scores the current round once: 10 points for a valid answer nobody else
 * gave, 5 when players gave the same one, 0 otherwise.
 */
export async function scoreRound(
  ctx: MutationCtx,
  playground: Doc<"playgrounds">,
) {
  const round = playground.currentRound;
  const language: Language = playground.language ?? "both";
  const players = await ctx.db
    .query("players")
    .withIndex("by_playground", (q) => q.eq("playgroundId", playground._id))
    .collect();

  const results = new Map<
    string,
    Record<
      string,
      { status: AnswerStatus; points: number; duplicateWith: string[] }
    >
  >();
  for (const player of players) results.set(player._id, {});

  for (const category of CATEGORIES) {
    const judged = await Promise.all(
      players.map(async (player) => {
        const entry = player.answers.find((a) => a.round === round);
        const answer = entry?.fields[category] ?? "";
        return {
          player,
          answer,
          alreadyRecorded: entry?.checked?.[category]?.word === answer,
          ...(await judgeAnswer(
            ctx,
            category,
            answer,
            playground.currentLetter,
            language,
          )),
        };
      }),
    );

    for (const { player, answer, status, group, alreadyRecorded } of judged) {
      const duplicateWith =
        status === "correct"
          ? judged
              .filter(
                (other) =>
                  other.player._id !== player._id &&
                  other.status === "correct" &&
                  other.group === group,
              )
              .map((other) => other.player.username)
          : [];
      const points =
        status !== "correct"
          ? 0
          : duplicateWith.length > 0
            ? DUPLICATE_POINTS
            : UNIQUE_POINTS;
      results.get(player._id)![category] = { status, points, duplicateWith };

      if (status === "unknown" && !alreadyRecorded) {
        await recordMissingWord(ctx, category, language, answer);
      }
    }
  }

  for (const player of players) {
    const roundResults = results.get(player._id)!;
    const earned = Object.values(roundResults).reduce(
      (sum, r) => sum + r.points,
      0,
    );
    const entry = player.answers.find((a) => a.round === round) ?? {
      round,
      fields: {},
    };
    await ctx.db.patch(player._id, {
      score: player.score + earned,
      answers: [
        ...player.answers.filter((a) => a.round !== round),
        { ...entry, results: roundResults },
      ],
    });
  }
}
