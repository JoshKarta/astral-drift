"use client";

import AnswersForm, { MyRound, Player } from "@/components/forms/AnswersForm";
import AnswersFormForDummy from "@/components/forms/AnswerFormForDummy";
import HostAction from "@/components/game/HostAction";
import AnimatedTimer from "@/components/ui/animated-timer";
import { Doc } from "@/convex/_generated/dataModel";
import { useRoundTimer } from "@/hooks/useRoundTimer";
import { cn } from "@/lib/utils";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function RoundView({
  playground,
  player,
  myRound,
  scores,
  countryPicker,
  onSkip,
  onRestart,
}: {
  playground: Doc<"playgrounds">;
  player: Player;
  myRound: MyRound;
  scores: { username: string; score: number }[];
  countryPicker: boolean;
  onSkip: () => void;
  onRestart: () => void;
}) {
  const { currentLetter, currentRound, rounds, roundEndsAt } = playground;
  const isHost = player.username === playground.hostId;
  const isLastRound = currentRound >= rounds;
  const Form = countryPicker ? AnswersFormForDummy : AnswersForm;

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 md:pb-10 lg:px-10">
      <UsedLetters playground={playground} />

      <div className="flex flex-1 flex-col lg:flex-row lg:items-stretch lg:gap-6">
        <LetterPanel
          letter={currentLetter}
          round={currentRound}
          rounds={rounds}
          roundEndsAt={roundEndsAt}
          duration={playground.timer}
        />

        <section className="flush-panel panel flex flex-1 flex-col px-5 pt-4 pb-7 lg:flex-[2_1_0] lg:px-9 lg:py-8">
          <ul
            aria-label="Scores"
            className="border-border mb-3 flex flex-wrap justify-between gap-x-4 border-b pb-2.5 text-lg lg:hidden"
          >
            {scores.map(({ username, score }) => (
              <li
                key={username}
                className="flex min-w-0 items-baseline gap-1.5"
              >
                <span className="font-word max-w-28 truncate font-semibold">
                  {username}
                </span>
                <span className="text-label font-extrabold tabular-nums">
                  {score}
                </span>
              </li>
            ))}
          </ul>
          <Form playgroundData={playground} player={player} myRound={myRound} />
        </section>

        <aside
          className={cn(
            "flex-col justify-between gap-6 px-5 py-6 lg:flex lg:flex-[0_1_300px] lg:px-0 lg:py-2",
            isHost ? "flex" : "hidden",
          )}
        >
          <div className="hidden lg:block">
            <h2 className="mb-4 text-[1.75rem] font-extrabold tracking-tight">
              Scores
            </h2>
            <ol className="border-soft divide-soft divide-y border-y">
              {scores.map(({ username, score }) => (
                <li
                  key={username}
                  className="flex items-baseline justify-between gap-3 py-3.5"
                >
                  <span className="font-word min-w-0 truncate text-2xl font-semibold">
                    {username}
                    {username === player.username && (
                      <span className="text-muted-foreground ml-2 font-sans text-base font-medium">
                        you
                      </span>
                    )}
                  </span>
                  <span className="text-[1.75rem] leading-none font-extrabold tracking-tight tabular-nums">
                    {score}
                  </span>
                </li>
              ))}
            </ol>
          </div>
          {isHost && (
            <div className="flex flex-col gap-3">
              <div className="flex items-end justify-between">
                <span className="text-muted-foreground">
                  You&apos;re the host
                </span>
                <span
                  aria-hidden
                  className="capybara mr-3 -mb-[15px] max-lg:hidden!"
                />
              </div>
              <HostAction
                label={isLastRound ? "End game" : "Next round"}
                question={
                  isLastRound
                    ? "End the last round now?"
                    : "End this round and go to the next?"
                }
                detail="Answers so far are scored and everyone keeps their points."
                onConfirm={onSkip}
              />
              <HostAction
                label="Restart"
                question="Restart from round 1?"
                detail="Everyone's scores and answers are cleared."
                onConfirm={onRestart}
              />
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

function LetterPanel({
  letter,
  round,
  rounds,
  roundEndsAt,
  duration,
}: {
  letter: string;
  round: number;
  rounds: number;
  roundEndsAt: number | undefined;
  duration: number;
}) {
  const timeLeft = useRoundTimer(roundEndsAt);
  const progress = Math.min(1, (timeLeft ?? duration) / duration);

  return (
    <section className="letter-panel flush-panel panel sticky top-0 z-20 flex flex-col gap-3 px-5 pt-3 pb-3.5 lg:static lg:flex-[1_1_0] lg:justify-between lg:px-8 lg:py-7">
      <p className="hidden text-xl font-semibold lg:block">
        Round {round} of {rounds}
      </p>
      <div className="flex items-center justify-between lg:justify-center">
        <h1
          key={`${round}-${letter}`}
          aria-label={`The letter is ${letter}`}
          className="animate-letter-pop text-[6.25rem] leading-[0.86] font-extrabold tracking-tighter lg:text-[min(21rem,24vw)]"
        >
          {letter}
        </h1>
        <div className="text-right font-semibold lg:hidden">
          <p>
            Round {round} of {rounds}
          </p>
          <TimeLeft seconds={timeLeft} />
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <div className="hidden lg:block">
          <TimeLeft seconds={timeLeft} />
        </div>
        <div
          aria-hidden
          className="bg-highlight-deep h-3 overflow-hidden rounded-full lg:h-4"
        >
          <div
            className="h-full origin-left rounded-full bg-white transition-transform duration-1000 ease-linear motion-reduce:transition-none"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
      </div>
    </section>
  );
}

function TimeLeft({ seconds }: { seconds: number | null }) {
  return (
    <p
      role="timer"
      className="flex flex-col items-end lg:flex-row lg:items-baseline lg:gap-2.5"
    >
      <AnimatedTimer
        seconds={seconds}
        className="text-6xl leading-none font-extrabold tracking-tighter tabular-nums [--number-flow-mask-height:0.08em] lg:text-7xl"
      />
      <span className="font-semibold lg:text-xl">seconds left</span>
    </p>
  );
}

/** The alphabet, with the letters of earlier rounds crossed out */
function UsedLetters({ playground }: { playground: Doc<"playgrounds"> }) {
  const used = Object.entries(playground.roundLetters ?? {})
    .filter(([round]) => Number(round) < playground.currentRound)
    .map(([, letter]) => letter);

  return (
    <div
      role="img"
      aria-label={`Letters already played: ${used.join(", ") || "none"}`}
      className="hidden gap-0.5 lg:flex"
    >
      {ALPHABET.map((letter) => (
        <span
          key={letter}
          className={cn(
            "tile h-10 flex-1 rounded-lg text-xl",
            letter === playground.currentLetter
              ? "bg-highlight text-highlight-foreground"
              : used.includes(letter) &&
                  "text-used decoration-highlight line-through decoration-3",
          )}
        >
          {letter}
        </span>
      ))}
    </div>
  );
}
