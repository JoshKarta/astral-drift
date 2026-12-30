import Link from "next/link";
import HostAction from "@/components/game/HostAction";
import Standings, { winnerTitle } from "@/components/game/Standings";

export default function GameOver({
  code,
  hostId,
  username,
  players,
  onPlayAgain,
}: {
  code: string;
  hostId: string;
  username: string | null;
  players: { username: string; score: number }[];
  onPlayAgain: () => void;
}) {
  return (
    <main className="mx-auto grid w-full max-w-[1440px] flex-1 content-between items-center gap-x-20 gap-y-24 px-5 pt-4 pb-8 md:px-10 lg:grid-cols-2 lg:grid-rows-[1fr_auto_auto_1fr] lg:content-center lg:gap-y-8">
      <h1 className="display text-[clamp(3.75rem,8vw,7.25rem)] break-words lg:row-start-2">
        {winnerTitle(players)}
      </h1>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-2">
        <Standings players={players} currentUsername={username} />
      </div>
      <div className="flex flex-col gap-4 self-end lg:row-start-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-3 lg:self-start">
        {username === hostId ? (
          <HostAction
            label="Play again"
            className="cta"
            question="Play again?"
            detail="Everyone's scores and answers are cleared."
            onConfirm={onPlayAgain}
          />
        ) : (
          <p className="text-muted-foreground lg:order-last lg:w-full">
            {hostId} can start a new game.
          </p>
        )}
        <Link
          href={`/results/${code}`}
          className={username === hostId ? "quiet" : "cta"}
        >
          See every word
        </Link>
        <Link href="/" className="quiet">
          Back to start
        </Link>
      </div>
    </main>
  );
}
