import { ConvexError } from "convex/values";

const TOKEN_KEY = "thinkfast_player_token";
let memoryToken: string | null = null;

/**
 * A secret this browser keeps, so nobody else can answer or host under the
 * same username. Created the first time it is needed.
 */
export function getPlayerToken(): string {
  if (memoryToken) return memoryToken;
  try {
    memoryToken = localStorage.getItem(TOKEN_KEY);
  } catch {
    // Storage can be blocked; the token then lasts until the page closes
  }
  if (!memoryToken) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    memoryToken = Array.from(bytes, (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    try {
      localStorage.setItem(TOKEN_KEY, memoryToken);
    } catch {}
  }
  return memoryToken;
}

/** The message meant for the player, or the fallback for anything unexpected. */
export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ConvexError && typeof error.data === "string"
    ? error.data
    : fallback;
}
