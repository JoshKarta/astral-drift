import HostAction from "@/components/game/HostAction";
import { CopyCodeButton } from "@/components/game/RoomHeader";
import { Doc } from "@/convex/_generated/dataModel";
import { LANGUAGE_NAMES } from "@/lib/words";

const SEATS = 5;

export default function WaitingRoom({
  playground,
  username,
  onStart,
}: {
  playground: Doc<"playgrounds">;
  username: string | null;
  onStart: () => void;
}) {
  const { code, hostId, playerIds, rounds, timer } = playground;
  const isHost = username === hostId;
  const language =
    playground.language && playground.language !== "both"
      ? LANGUAGE_NAMES[playground.language]
      : "Dutch and English";
  const players = `${playerIds.length} ${playerIds.length === 1 ? "player" : "players"}`;

  return (
    <main className="mx-auto grid w-full max-w-[1440px] flex-1 content-start items-center gap-7 px-5 pt-2 pb-8 md:content-center md:px-10 lg:grid-cols-2 lg:gap-20">
      <div className="flex flex-col gap-5 md:gap-8">
        <h1 className="display text-[clamp(2.4rem,5.4vw,5rem)] break-words">
          {isHost ? "Get your friends in" : `Waiting for ${hostId} to start`}
        </h1>
        <p className="text-muted-foreground text-lg md:text-xl">
          {isHost
            ? "Share this code. They type it in after tapping Join."
            : "More friends coming? Share this code."}
        </p>
        <div
          role="img"
          aria-label={`Room code ${code}`}
          className="flex gap-1.5 md:gap-2"
        >
          {code.split("").map((character, i) => (
            <span
              key={i}
              className="tile bg-code-tile text-code-tile-foreground aspect-square min-w-0 flex-1 text-[clamp(1.75rem,4.2vw,3.75rem)]"
            >
              {character}
            </span>
          ))}
        </div>
        <div>
          <CopyCodeButton code={code} label="Copy code" />
        </div>
      </div>

      <section className="panel flex flex-col gap-5 p-6 md:gap-7 md:p-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-title text-[1.7rem] font-extrabold tracking-tight md:text-[2rem]">
            {players} in
          </h2>
          <p className="text-muted-foreground">
            {language}, {rounds} rounds of {timer} seconds
          </p>
        </div>
        <ul className="border-border border-t">
          {Array.from({ length: SEATS }, (_, i) => playerIds[i]).map(
            (player, i) => (
              <li
                key={player ?? i}
                className="border-border flex min-h-15 items-center justify-between gap-3 border-b md:min-h-18"
              >
                {player ? (
                  <>
                    <span className="font-word min-w-0 truncate text-[1.6rem] font-semibold md:text-[2rem]">
                      {player}
                    </span>
                    <span className="text-label shrink-0 font-semibold">
                      {[
                        player === username && "You",
                        player === hostId && "Host",
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </>
                ) : (
                  <span className="text-muted-foreground text-lg">
                    Open seat
                  </span>
                )}
              </li>
            ),
          )}
        </ul>
        {isHost ? (
          <HostAction
            label="Start game"
            className="cta w-full"
            question="Start the game?"
            detail={`${players} in the room.`}
            onConfirm={onStart}
          />
        ) : (
          <p className="text-muted-foreground text-center">
            Your letter appears when {hostId} starts.
          </p>
        )}
      </section>
    </main>
  );
}
