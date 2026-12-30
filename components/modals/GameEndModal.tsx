"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Trophy, Home, RotateCcw, FileText } from "lucide-react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import toast from "react-hot-toast";
import { useUsername } from "@/hooks/useUsername";
import { errorMessage, getPlayerToken } from "@/lib/player";

interface GameEndModalProps {
  isOpen: boolean;
  onClose: () => void;
  finalRound: number;
  totalRounds: number;
  playgroundCode: string;
  isHost: boolean;
}

function LeaderboardInModal({ playgroundCode }: { playgroundCode: string }) {
  const leaderboard = useQuery(
    api.game.getPlaygroundLeaderboard,
    playgroundCode ? { code: playgroundCode } : "skip",
  );

  return (
    <div className="rounded-lg bg-gray-50 p-4 text-center">
      <p className="mb-2 text-sm text-gray-600">Leaderboard</p>
      {leaderboard && leaderboard.length > 0 ? (
        leaderboard.map((player, index) => (
          <div
            key={player.username}
            className="flex items-center justify-between py-1"
          >
            <span className="text-xs text-gray-500">#{index + 1}</span>
            <span className="ml-2 flex-1 text-left text-sm">
              {player.username}
            </span>
            <span className="font-semibold text-neutral-500/70">
              {player.score}
            </span>
          </div>
        ))
      ) : (
        <div className="text-sm text-gray-500">No players yet</div>
      )}
    </div>
  );
}

export default function GameEndModal({
  isOpen,
  onClose,
  totalRounds,
  playgroundCode,
  isHost,
}: GameEndModalProps) {
  const router = useRouter();
  const resetAndRestart = useMutation(api.game.startGame);
  const { username } = useUsername();

  const handleGoHome = () => {
    router.push("/");
    onClose();
  };

  const handleViewResults = () => {
    router.push(`/results/${playgroundCode}`);
    onClose();
  };

  const handlePlayAgain = async () => {
    if (!username) return;
    try {
      await toast.promise(
        resetAndRestart({
          code: playgroundCode,
          username,
          token: getPlayerToken(),
          restart: true,
        }),
        {
          loading: "Restarting game...",
          success: "Game restarted! Get ready for round 1!",
          error: (error) => errorMessage(error, "Failed to restart game"),
        },
      );
      onClose();
    } catch (error) {
      console.error("Error restarting game:", error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-yellow-100">
            <Trophy className="h-8 w-8 text-yellow-600" />
          </div>
          <DialogTitle className="text-center text-2xl font-bold">
            Game Completed!
          </DialogTitle>
          <DialogDescription className="text-center text-lg">
            You&apos;ve completed all {totalRounds} rounds!
          </DialogDescription>
        </DialogHeader>

        <div className="mt-6 space-y-4">
          {/* Leaderboard display instead of rounds */}
          <LeaderboardInModal playgroundCode={playgroundCode} />

          <div className="flex flex-col gap-2">
            {isHost ? (
              <Button onClick={handlePlayAgain} className="w-full">
                <RotateCcw className="mr-2 h-4 w-4" />
                Play Again
              </Button>
            ) : (
              <p className="text-muted-foreground text-center text-sm">
                The host can start a new game.
              </p>
            )}
            <div className="flex flex-col gap-2 lg:flex-row">
              <Button
                variant="outline"
                onClick={handleViewResults}
                className="flex-1"
              >
                <FileText className="mr-2 h-4 w-4" />
                View Results
              </Button>
              <Button
                variant="outline"
                onClick={handleGoHome}
                className="flex-1"
              >
                <Home className="mr-2 h-4 w-4" />
                Go to Home
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
