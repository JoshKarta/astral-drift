import { cn } from "@/lib/utils";

type Player = { username: string; score: number };

export function winnerTitle(players: Player[]) {
  const best = players[0]?.score ?? 0;
  const winners = players.filter((player) => player.score === best);
  return winners.length === 1 ? `${winners[0].username} wins!` : "It's a tie!";
}

/** Final scores as bars. Everyone level with the top score is highlighted. */
export default function Standings({
  players,
  currentUsername,
}: {
  players: Player[];
  currentUsername: string | null;
}) {
  const best = players[0]?.score ?? 0;
  return (
    <ol className="flex flex-col gap-2 md:gap-2.5">
      {players.map(({ username, score }, index) => {
        const isWinner = score === best;
        return (
          <li
            key={username}
            className="relative"
            style={{ width: `${best > 0 ? 55 + (45 * score) / best : 100}%` }}
          >
            {/* The winner's capybara; on larger screens it sits by the lake */}
            {index === 0 && (
              <span
                aria-hidden
                className="capybara absolute right-1.5 bottom-full -mb-1.5 md:hidden!"
              />
            )}
            <div
              className={cn(
                "panel flex items-center justify-between gap-4 rounded-2xl px-5 md:px-7",
                isWinner
                  ? "bg-highlight! text-highlight-foreground! h-21 md:h-26"
                  : "h-16 md:h-19",
              )}
            >
              <span
                className={cn(
                  "font-word min-w-0 truncate font-semibold",
                  isWinner ? "text-3xl md:text-4xl" : "text-2xl md:text-3xl",
                )}
              >
                {username}
                {username === currentUsername && (
                  <span className="ml-2 font-sans text-base font-medium">
                    you
                  </span>
                )}
              </span>
              <span
                className={cn(
                  "leading-none font-extrabold tracking-tighter tabular-nums",
                  isWinner
                    ? "text-[2.75rem] md:text-6xl"
                    : "text-3xl md:text-4xl",
                )}
              >
                {score}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
