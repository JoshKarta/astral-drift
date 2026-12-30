"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useQuery } from "convex/react";
import { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import RoomHeader from "@/components/game/RoomHeader";
import Standings, { winnerTitle } from "@/components/game/Standings";
import { useUsername } from "@/hooks/useUsername";
import { cn } from "@/lib/utils";
import { CATEGORY_LABELS } from "@/lib/words";

type Results = NonNullable<
  FunctionReturnType<typeof api.game.getPlaygroundResults>
>;
type PlayerResult = Results["resultsByRound"][number][number];
type Detail = PlayerResult["categoryDetails"][string];

export default function ResultsPage() {
  const code = useParams().code as string;
  const { username } = useUsername();
  const results = useQuery(api.game.getPlaygroundResults, { code });
  const leaderboard = useQuery(api.game.getPlaygroundLeaderboard, { code });

  if (!results || !leaderboard) {
    return (
      <main className="scene-shore flex min-h-dvh flex-col items-center justify-center gap-5 px-5 text-center">
        <h1 className="display text-5xl">
          {results === null ? "Room not found" : "Loading..."}
        </h1>
        {results === null && (
          <Link href="/" className="cta">
            Back to start
          </Link>
        )}
      </main>
    );
  }

  const labels = CATEGORY_LABELS[results.playground.language];
  const isFinished = results.playground.status === "finished";

  return (
    <div className="bg-card min-h-dvh">
      <div className="scene-shore bg-background">
        <RoomHeader
          code={code}
          username={username}
          score={leaderboard.find((p) => p.username === username)?.score}
        />
        <div className="mx-auto grid max-w-[1440px] items-center gap-x-20 gap-y-24 px-5 pt-4 pb-12 md:px-10 md:pt-8 lg:grid-cols-2 lg:pb-16">
          <div className="flex flex-col items-start gap-8">
            <h1 className="display max-w-full text-[clamp(3.75rem,8vw,7.25rem)] break-words">
              {isFinished ? winnerTitle(leaderboard) : "Scores so far"}
            </h1>
            <Link href={`/playground/${code}`} className="cta">
              Back to the game
            </Link>
          </div>
          <Standings players={leaderboard} currentUsername={username} />
        </div>
      </div>

      <main className="text-card-foreground mx-auto flex max-w-[1440px] flex-col gap-12 px-5 py-12 md:px-10 md:py-18">
        <div className="flex flex-wrap items-baseline justify-between gap-x-10 gap-y-3">
          <h2 className="display text-title text-[2.75rem] md:text-[3.5rem]">
            Every word
          </h2>
          <p className="text-muted-foreground md:text-lg">
            <b className="text-good">10</b> only you,{" "}
            <b className="text-score">5</b> shared,{" "}
            <b className="text-bad">0</b> blank or not in the list
          </p>
        </div>

        {results.roundsPlayed.length === 0 && (
          <p className="text-muted-foreground text-lg">
            The words appear here after the first round.
          </p>
        )}

        {results.roundsPlayed.map((round) => (
          <section
            key={round}
            className="flex flex-col gap-5 md:flex-row md:gap-10"
          >
            <div className="flex shrink-0 items-center gap-4 md:w-30 md:flex-col md:items-start md:gap-2.5">
              <span className="tile bg-round-tile text-round-tile-foreground size-18 text-5xl md:size-30 md:text-[5.25rem]">
                {results.roundLetters[round]}
              </span>
              <h3 className="text-xl font-semibold md:text-lg">
                Round {round}
              </h3>
            </div>

            {/* Phones: one block per player */}
            <div className="flex flex-col gap-6 md:hidden">
              {results.resultsByRound[round].map((player) => (
                <div key={player.username}>
                  <div className="flex items-baseline justify-between gap-3 pb-1.5 text-xl font-extrabold">
                    <h4 className="min-w-0 truncate">{player.username}</h4>
                    <span className="tabular-nums">{player.roundScore}</span>
                  </div>
                  <dl>
                    {results.fieldNames.map((field) => (
                      <div
                        key={field}
                        className="border-border flex min-h-12 items-center justify-between gap-4 border-t"
                      >
                        <dt className="text-label font-semibold">
                          {labels[field]}
                        </dt>
                        <dd className="min-w-0 text-right">
                          <Word detail={player.categoryDetails[field]} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>

            <div className="hidden min-w-0 flex-1 overflow-x-auto md:block">
              <table className="w-full min-w-[54rem] table-fixed border-separate border-spacing-0 text-left">
                <thead className="text-label">
                  <tr>
                    <th scope="col" className="w-[13%] px-4 pb-3">
                      Player
                    </th>
                    {results.fieldNames.map((field) => (
                      <th scope="col" key={field} className="px-4 pb-3">
                        {labels[field]}
                      </th>
                    ))}
                    <th scope="col" className="w-[9%] px-4 pb-3 text-right">
                      Points
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_td]:border-border [&_th]:border-border [&_td]:border-t [&_th]:border-t">
                  {results.resultsByRound[round].map((player) => (
                    <tr key={player.username}>
                      <th
                        scope="row"
                        className="truncate px-4 py-3.5 text-lg font-semibold"
                      >
                        {player.username}
                      </th>
                      {results.fieldNames.map((field) => (
                        <td key={field} className="px-4 py-3.5">
                          <Word detail={player.categoryDetails[field]} />
                        </td>
                      ))}
                      <td className="px-4 py-3.5 text-right text-2xl font-extrabold tabular-nums">
                        {player.roundScore}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

function Word({ detail }: { detail: Detail | undefined }) {
  if (!detail?.answer) {
    return <span className="text-muted-foreground">Blank</span>;
  }
  const { answer, points, isValid, duplicateWith } = detail;
  return (
    <span
      className="inline-flex flex-wrap items-baseline gap-x-2.5"
      title={
        duplicateWith.length > 0
          ? `Same as ${duplicateWith.join(", ")}`
          : undefined
      }
    >
      <span
        className={cn(
          "font-word text-[1.35rem] leading-tight font-semibold break-all",
          !isValid && "decoration-bad line-through decoration-3",
        )}
      >
        {answer}
      </span>
      <span
        className={cn(
          "text-lg font-extrabold",
          points === 10
            ? "text-good"
            : points === 5
              ? "text-score"
              : "text-bad",
        )}
      >
        {points}
      </span>
    </span>
  );
}
