"use client";

import { FormEvent, useState } from "react";
import CreatePlaygroundForm from "@/components/forms/CreatePlaygroundForm";
import JoinPlaygroundForm from "@/components/forms/JoinPlaygroundForm";
import ThemeSwitch from "@/components/ThemeSwitch";
import {
  AlphabetGrid,
  SampleRound,
  useAlphabetDemo,
} from "@/components/AlphabetDemo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useUsername } from "@/hooks/useUsername";

const STEPS = [
  {
    title: "Get everyone in",
    text: "Create a game, pick Dutch, English or both, and share the room code. Up to five people can play.",
  },
  {
    title: "Wait for the letter",
    text: "Fill in a boy's name, a girl's name, an animal, a fruit and a country that start with it.",
  },
  {
    title: "Beat the clock",
    text: "Check your words as often as you like. If one isn't accepted, try another before time runs out.",
  },
];

const SCORES = [
  {
    points: 10,
    color: "text-good",
    text: "points if nobody else wrote your word",
  },
  {
    points: 5,
    color: "text-score",
    text: "points if someone had the same one",
  },
  {
    points: 0,
    color: "text-bad",
    text: "if it's blank or not in the word list",
  },
];

export default function Page() {
  const { username, setUsername } = useUsername();
  const [isChangingName, setIsChangingName] = useState(false);
  const demo = useAlphabetDemo();

  return (
    <>
      <div className="scene-forest">
        <header className="mx-auto flex max-w-[1360px] items-center justify-between px-5 pt-4 md:px-10 md:pt-6">
          <span className="text-xl font-extrabold tracking-tight md:text-2xl">
            Thinkfast
          </span>
          <ThemeSwitch />
        </header>

        <main className="mx-auto grid max-w-[1360px] items-center gap-10 px-5 pt-6 pb-10 md:px-10 md:pb-18 lg:grid-cols-2 lg:gap-18">
          <div className="flex flex-col gap-6 md:gap-7">
            <h1 className="display text-[clamp(3.25rem,6.2vw,5.75rem)]">
              One letter.
              <br />
              Five words.
              <br />
              Go!
            </h1>
            <p className="text-muted-foreground max-w-[32em] text-lg leading-normal text-pretty md:text-xl">
              It&apos;s jongens meisjes, the game you played on paper at school.
              Now everyone fills in the same round from their own phone.
            </p>

            {username === null || isChangingName ? (
              <NameForm
                key={username ?? ""}
                username={username ?? ""}
                onSave={(name) => {
                  setUsername(name);
                  setIsChangingName(false);
                }}
                onCancel={username ? () => setIsChangingName(false) : undefined}
              />
            ) : (
              <div className="flex max-w-[30rem] flex-col gap-4">
                <div className="flex items-center justify-between gap-3 text-xl font-semibold sm:justify-start">
                  <span className="min-w-0 truncate">
                    Hi, <span className="font-word">{username}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsChangingName(true)}
                    className="min-h-11 shrink-0 cursor-pointer px-2 text-base font-medium underline underline-offset-4"
                  >
                    Change name
                  </button>
                </div>
                <div className="flex flex-col gap-4 sm:flex-row sm:gap-3">
                  <GameDialog
                    trigger="Create a game"
                    className="cta flex-1"
                    title="Create a game"
                    description="You'll be the host."
                  >
                    <CreatePlaygroundForm />
                  </GameDialog>
                  <GameDialog
                    trigger="Join with a code"
                    className="quiet flex-1"
                    title="Join a game"
                    description="Ask the host for the six characters."
                  >
                    <JoinPlaygroundForm />
                  </GameDialog>
                </div>
              </div>
            )}
          </div>

          <AlphabetGrid demo={demo} />
        </main>
      </div>

      <div className="paper">
        <div className="mx-auto max-w-[1360px] px-5 py-10 md:px-10 md:py-16">
          <SampleRound demo={demo} />
        </div>
      </div>

      <section className="bg-card text-card-foreground">
        <div className="mx-auto grid max-w-[1360px] items-start gap-8 px-5 py-12 md:px-10 md:py-18 lg:grid-cols-3 lg:gap-18 lg:pb-24">
          <h2 className="display text-title text-[clamp(2.75rem,5vw,4.5rem)]">
            How it works
          </h2>
          <ol className="flex flex-col gap-6 md:gap-8">
            {STEPS.map((step) => (
              <li key={step.title} className="flex flex-col gap-1.5">
                <h3 className="text-xl font-extrabold tracking-tight md:text-2xl">
                  {step.title}
                </h3>
                <p className="text-muted-foreground leading-normal text-pretty md:text-lg">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
          <ul className="border-highlight divide-border divide-y rounded-2xl md:border-[3px] md:px-6 md:py-2">
            {SCORES.map(({ points, color, text }) => (
              <li key={points} className="flex items-center gap-5 py-4">
                <span
                  className={`${color} w-18 shrink-0 text-5xl leading-none font-extrabold tracking-tighter md:text-[3.5rem]`}
                >
                  {points}
                </span>
                <span className="leading-snug md:text-lg">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

function NameForm({
  username,
  onSave,
  onCancel,
}: {
  username: string;
  onSave: (name: string) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(username);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim()) onSave(name.trim());
  };

  return (
    <form onSubmit={submit} className="flex max-w-[30rem] flex-col gap-2.5">
      <label htmlFor="name" className="font-semibold">
        Your name
      </label>
      <div className="flex flex-wrap gap-3">
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="What should we call you?"
          maxLength={20}
          autoComplete="off"
          autoFocus={!!onCancel}
          className="font-word bg-tile border-input focus-visible:border-ring placeholder:text-muted-foreground h-15 min-w-0 flex-[1_1_17rem] rounded-xl border-[3px] px-4 text-xl font-medium outline-none"
        />
        <button type="submit" className="cta max-sm:flex-1">
          Save
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="quiet max-sm:flex-1"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function GameDialog({
  trigger,
  className,
  title,
  description,
  children,
}: {
  trigger: string;
  className: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog>
      <DialogTrigger className={className}>{trigger}</DialogTrigger>
      <DialogContent className="panel bg-card max-h-[calc(100dvh-1.5rem)] max-w-[calc(100%-1.5rem)] gap-6 overflow-y-auto rounded-3xl border-0 p-6 sm:max-w-[37.5rem] sm:gap-8 sm:p-10 [&>[data-slot=dialog-close]]:top-5 [&>[data-slot=dialog-close]]:right-5">
        <DialogHeader className="pr-10 text-left">
          <DialogTitle className="display text-title text-4xl font-extrabold sm:text-[2.75rem]">
            {title}
          </DialogTitle>
          <DialogDescription className="text-base sm:text-lg">
            {description}
          </DialogDescription>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}
