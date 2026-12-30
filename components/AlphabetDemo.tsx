"use client";

import { useEffect, useState } from "react";
import Krul from "@/components/Krul";
import { cn } from "@/lib/utils";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const LABELS = ["Jongen", "Meisje", "Dier", "Vrucht", "Land"];
const ROUNDS = [
  { letter: "K", words: ["Kevin", "Kim", "koala", "kiwi", "Kenia"] },
  { letter: "M", words: ["Marco", "Maria", "muis", "mango", "Marokko"] },
  { letter: "D", words: ["Daan", "Diana", "dolfijn", "druif", "Duitsland"] },
  { letter: "S", words: ["Sam", "Sara", "slak", "soursop", "Suriname"] },
];

const TICK_MS = 90;
const TICKS_PER_WORD = 5;
const TICKS_PER_STOP = 60;

/**
 * Runs through the alphabet, stops on a letter and fills in a sample round.
 * Starts on a finished round, which is also what reduced motion shows.
 */
export function useAlphabetDemo() {
  const [state, setState] = useState({
    round: 0,
    at: ALPHABET.indexOf(ROUNDS[0].letter),
    ticks: TICKS_PER_WORD * LABELS.length,
  });

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let interval: ReturnType<typeof setInterval> | undefined;

    const update = () => {
      clearInterval(interval);
      if (reduced.matches) return;
      interval = setInterval(() => {
        if (document.hidden) return;
        setState((s) => {
          const target = ALPHABET.indexOf(ROUNDS[s.round].letter);
          const next = (s.at + 1) % ALPHABET.length;
          if (s.at !== target) return { ...s, at: next, ticks: 0 };
          if (s.ticks < TICKS_PER_STOP) return { ...s, ticks: s.ticks + 1 };
          return { round: (s.round + 1) % ROUNDS.length, at: next, ticks: 0 };
        });
      }, TICK_MS);
    };

    update();
    reduced.addEventListener("change", update);
    return () => {
      clearInterval(interval);
      reduced.removeEventListener("change", update);
    };
  }, []);

  const round = ROUNDS[state.round];
  const isStopped = ALPHABET[state.at] === round.letter;
  return {
    letter: ALPHABET[state.at],
    isStopped,
    words: round.words.map((word, i) =>
      isStopped && state.ticks >= (i + 1) * TICKS_PER_WORD ? word : "",
    ),
  };
}

type Demo = ReturnType<typeof useAlphabetDemo>;

export function AlphabetGrid({ demo }: { demo: Demo }) {
  return (
    <div
      aria-hidden
      className="grid grid-cols-7 gap-1 md:grid-cols-6 md:gap-1.5"
    >
      {ALPHABET.map((letter) => {
        const isCurrent = letter === demo.letter;
        return (
          <span
            key={letter}
            className={cn(
              "tile aspect-square text-[clamp(1.6rem,4.8vw,4.25rem)] transition-[background-color,color,scale] duration-150",
              isCurrent
                ? "bg-highlight text-highlight-foreground"
                : "bg-tile text-foreground",
              isCurrent && demo.isStopped && "z-10 scale-[1.14]",
            )}
          >
            {letter}
          </span>
        );
      })}
      <span className="font-shout text-highlight col-span-2 flex -rotate-4 items-center justify-center text-[clamp(1.5rem,4vw,3.5rem)] leading-none font-semibold whitespace-nowrap md:col-span-4">
        {demo.isStopped ? "Stop!" : "a, b, c..."}
      </span>
    </div>
  );
}

export function SampleRound({ demo }: { demo: Demo }) {
  return (
    <div
      aria-hidden
      className="bg-card border-highlight grid overflow-hidden rounded-2xl border-[3px] md:grid-cols-[8.5rem_repeat(5,minmax(0,1fr))]"
    >
      <span className="bg-highlight text-highlight-foreground flex items-center justify-center py-2 text-6xl leading-none font-extrabold md:py-0 md:text-[5.5rem]">
        {demo.letter}
      </span>
      {LABELS.map((label, i) => (
        <div
          key={label}
          className="border-border md:border-highlight mx-4 flex h-13 items-center border-b last:border-b-0 md:mx-0 md:h-[8.5rem] md:flex-col md:items-stretch md:justify-center md:gap-3 md:border-b-0 md:border-l-[3px] md:px-4 md:first-of-type:border-l-0"
        >
          <span className="text-label w-21 text-base font-semibold md:w-auto">
            {label}
          </span>
          <span className="font-word flex min-h-10 flex-1 items-center justify-between gap-2 text-2xl font-semibold tracking-tight md:flex-none">
            {demo.words[i]}
            {demo.words[i] && <Krul className="text-good w-9 shrink-0" />}
          </span>
        </div>
      ))}
    </div>
  );
}
