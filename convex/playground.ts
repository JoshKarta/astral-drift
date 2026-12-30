import { mutation, MutationCtx, query, QueryCtx } from "./_generated/server";
import { ConvexError, v } from "convex/values";
import { languageValidator } from "./schema";

const MAX_PLAYERS = 5;

function generateCode(length = 6) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(
    { length },
    () => chars[Math.floor(Math.random() * chars.length)],
  ).join("");
}

export async function findPlayground(ctx: QueryCtx, code: string) {
  return await ctx.db
    .query("playgrounds")
    .withIndex("by_code", (q) => q.eq("code", code))
    .first();
}

/** Loads the room and the calling player, and checks they are who they say. */
export async function requirePlayer(
  ctx: MutationCtx,
  { code, username, token }: { code: string; username: string; token: string },
) {
  const playground = await findPlayground(ctx, code);
  if (!playground) throw new ConvexError("Playground not found.");
  const player = await ctx.db
    .query("players")
    .withIndex("by_playground", (q) =>
      q.eq("playgroundId", playground._id).eq("username", username),
    )
    .unique();
  if (!player || player.token !== token) {
    throw new ConvexError("You are not in this playground. Join it first.");
  }
  return { playground, player };
}

export async function requireHost(
  ctx: MutationCtx,
  args: { code: string; username: string; token: string },
) {
  const { playground, player } = await requirePlayer(ctx, args);
  if (playground.hostId !== player.username) {
    throw new ConvexError("Only the host can do that.");
  }
  return playground;
}

export const createPlayground = mutation({
  args: {
    username: v.string(),
    token: v.string(),
    rounds: v.number(),
    timer: v.number(), // in seconds
    language: languageValidator,
    forDummies: v.optional(v.boolean()), // whether this playground is for dummies
  },
  handler: async (ctx, args) => {
    if (!args.username.trim()) throw new ConvexError("Username is required.");
    if (![3, 5, 7].includes(args.rounds) || ![30, 45, 60].includes(args.timer))
      throw new ConvexError("Choose a valid timer and number of rounds.");

    let code = generateCode();
    while (await findPlayground(ctx, code)) code = generateCode();

    const playgroundId = await ctx.db.insert("playgrounds", {
      code,
      hostId: args.username,
      playerIds: [args.username],
      status: "waiting",
      rounds: args.rounds,
      timer: args.timer,
      currentRound: 0,
      currentLetter: "",
      forDummies: args.forDummies || false,
      language: args.language,
    });

    await ctx.db.insert("players", {
      username: args.username,
      token: args.token,
      playgroundId,
      score: 0,
      answers: [],
    });

    return { playgroundId, code };
  },
});

export const joinPlayground = mutation({
  args: {
    username: v.string(),
    token: v.string(),
    code: v.string(),
  },
  handler: async (ctx, { username, token, code }) => {
    if (!username.trim()) throw new ConvexError("Username is required.");
    const playground = await findPlayground(ctx, code);
    if (!playground) throw new ConvexError("Playground not found.");

    const players = await ctx.db
      .query("players")
      .withIndex("by_playground", (q) => q.eq("playgroundId", playground._id))
      .collect();
    const sameName = players.find(
      (p) => p.username.toLowerCase() === username.toLowerCase(),
    );
    if (sameName) {
      // The same browser coming back keeps its place and score.
      if (sameName.token === token && sameName.username === username)
        return { playgroundId: playground._id, code };
      throw new ConvexError(
        `"${sameName.username}" is already taken in this playground. Change your username and try again.`,
      );
    }

    if (players.length >= MAX_PLAYERS)
      throw new ConvexError("Playground is full.");

    await ctx.db.patch(playground._id, {
      playerIds: [...playground.playerIds, username],
      // An abandoned room gets a new host
      ...(players.length === 0 ? { hostId: username } : {}),
    });

    await ctx.db.insert("players", {
      username,
      token,
      playgroundId: playground._id,
      score: 0,
      answers: [],
    });

    return { playgroundId: playground._id, code };
  },
});

export const playground = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => await findPlayground(ctx, code),
});

/** Lets the browser correct its countdown when the device clock is off. */
export const serverTime = mutation({
  args: {},
  handler: async () => Date.now(),
});

export const leavePlayground = mutation({
  args: {
    username: v.string(),
    token: v.string(),
    code: v.string(),
  },
  handler: async (ctx, args) => {
    const { playground, player } = await requirePlayer(ctx, args);
    const remaining = playground.playerIds.filter((id) => id !== args.username);

    await ctx.db.delete(player._id);
    await ctx.db.patch(playground._id, {
      playerIds: remaining,
      // The next player takes over when the host leaves
      ...(playground.hostId === args.username && remaining.length > 0
        ? { hostId: remaining[0] }
        : {}),
      // Nobody left: stop the game
      ...(remaining.length === 0 && playground.status === "playing"
        ? { status: "finished", roundEndsAt: undefined }
        : {}),
    });

    return { remainingPlayers: remaining.length };
  },
});
