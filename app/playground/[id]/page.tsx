"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import toast from "react-hot-toast";
import { api } from "@/convex/_generated/api";
import GameOver from "@/components/game/GameOver";
import RoomHeader from "@/components/game/RoomHeader";
import RoundView from "@/components/game/RoundView";
import WaitingRoom from "@/components/game/WaitingRoom";
import { useUsername } from "@/hooks/useUsername";
import { errorMessage, getPlayerToken } from "@/lib/player";
import { cn } from "@/lib/utils";

export default function Page() {
  const code = useParams().id as string;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { username } = useUsername();
  const player = username ? { code, username, token: getPlayerToken() } : null;

  const playground = useQuery(api.playground.playground, { code });
  const myRound = useQuery(api.game.myRound, player ?? "skip");
  const leaderboard = useQuery(api.game.getPlaygroundLeaderboard, { code });

  const joinPlayground = useMutation(api.playground.joinPlayground);
  const leavePlayground = useMutation(api.playground.leavePlayground);
  const startGame = useMutation(api.game.startGame);
  const skipRound = useMutation(api.game.skipRound);

  if (playground === null) {
    return (
      <Message title="Room not found">
        <p className="text-muted-foreground text-lg">
          There is no room with the code {code}.
        </p>
        <Link href="/" className="cta">
          Back to start
        </Link>
      </Message>
    );
  }
  if (!playground || !player || !myRound || !leaderboard) {
    return <Message title="Loading..." />;
  }

  const attempt = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      toast.error(errorMessage(error, "Something went wrong. Try again."));
    }
  };

  const start = (restart: boolean) =>
    attempt(() => startGame({ ...player, restart }));

  const leave = async () => {
    try {
      await leavePlayground(player);
    } catch (error) {
      console.error("Error leaving playground:", error);
    }
    router.push("/");
  };

  const { status } = playground;
  const isPlaying = status === "playing" && myRound.joined;

  return (
    <div
      className={cn("flex min-h-dvh flex-col", {
        // The round itself stays free of scenery
        "scene-shore": !isPlaying,
        "scene-wide-only": status === "finished",
      })}
    >
      <RoomHeader
        code={code}
        username={username}
        score={leaderboard.find((p) => p.username === username)?.score}
        onLeave={myRound.joined ? leave : undefined}
      />

      {!myRound.joined ? (
        <main className="flex flex-1 flex-col items-center justify-center gap-6 px-5 text-center">
          <h1 className="display text-5xl md:text-7xl">
            You&apos;re not in this game yet
          </h1>
          <button
            type="button"
            className="cta"
            onClick={() => attempt(() => joinPlayground(player))}
          >
            Join as {username}
          </button>
        </main>
      ) : status === "waiting" ? (
        <WaitingRoom
          playground={playground}
          username={username}
          onStart={() => start(false)}
        />
      ) : status === "finished" ? (
        <GameOver
          code={code}
          hostId={playground.hostId}
          username={username}
          players={leaderboard}
          onPlayAgain={() => start(true)}
        />
      ) : (
        <RoundView
          playground={playground}
          player={player}
          myRound={myRound}
          scores={leaderboard}
          countryPicker={
            searchParams.get("mode") === "dummy" || !!playground.forDummies
          }
          onSkip={() =>
            attempt(() =>
              skipRound({ ...player, round: playground.currentRound }),
            )
          }
          onRestart={() => start(true)}
        />
      )}
    </div>
  );
}

function Message({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <main className="scene-shore flex min-h-dvh flex-col items-center justify-center gap-5 px-5 text-center">
      <h1 className="display text-5xl">{title}</h1>
      {children}
    </main>
  );
}
