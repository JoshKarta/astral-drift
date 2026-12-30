"use client";
import React from "react";
import { useMutation } from "convex/react";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Doc } from "@/convex/_generated/dataModel";
import { useCountries } from "@/hooks/useCountries";
import { useRoundTimer } from "@/hooks/useRoundTimer";
import { errorMessage } from "@/lib/player";
import {
  AnswerStatus,
  CATEGORIES,
  Category,
  CATEGORY_LABELS,
  MAX_ANSWER_LENGTH,
} from "@/lib/words";
import { cn } from "@/lib/utils";
import Krul from "@/components/Krul";
import SelectWithSearch from "@/components/SelectWithSearch";

type Fields = Record<Category, string>;
type Checked = Record<string, { word: string; status: AnswerStatus }>;

const SAVE_INTERVAL_MS = 300;

export type Player = { code: string; username: string; token: string };
export type MyRound = {
  roundEndsAt?: number;
  fields: Record<string, string>;
  checked: Checked;
};

export default function AnswersForm({
  playgroundData,
  player,
  myRound,
  countryPicker = false,
}: {
  playgroundData: Doc<"playgrounds">;
  player: Player;
  myRound: MyRound;
  countryPicker?: boolean;
}) {
  const { currentRound, roundEndsAt } = playgroundData;

  // The answers of the new round have not arrived yet
  if (!roundEndsAt || myRound.roundEndsAt !== roundEndsAt) return null;

  return (
    <RoundForm
      // A new round is a new form
      key={`${currentRound}-${roundEndsAt}`}
      player={player}
      playgroundData={playgroundData}
      roundEndsAt={roundEndsAt}
      savedFields={myRound.fields}
      checked={myRound.checked}
      countryPicker={countryPicker}
    />
  );
}

function RoundForm({
  player,
  playgroundData,
  roundEndsAt,
  savedFields,
  checked,
  countryPicker,
}: {
  player: Player;
  playgroundData: Doc<"playgrounds">;
  roundEndsAt: number;
  savedFields: Record<string, string>;
  checked: Checked;
  countryPicker: boolean;
}) {
  const language = playgroundData.language ?? "both";
  const labels = CATEGORY_LABELS[language];
  const letter = playgroundData.currentLetter;
  const round = playgroundData.currentRound;
  const { code, username, token } = player;

  const countries = useCountries(language);
  const timeLeft = useRoundTimer(roundEndsAt);
  const saveDraft = useMutation(api.game.saveDraft);
  const checkAnswers = useMutation(api.game.checkAnswers);
  const [isChecking, setIsChecking] = React.useState(false);

  // Saved answers are only read once, so a page refresh keeps them
  const [fields, setFields] = React.useState<Fields>(
    () =>
      Object.fromEntries(
        CATEGORIES.map((c) => [c, savedFields[c] ?? ""]),
      ) as Fields,
  );
  const latest = React.useRef(fields);
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = React.useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    saveDraft({
      code,
      username,
      token,
      round,
      roundEndsAt,
      fields: latest.current,
    }).catch((error) => console.error("Could not save answers:", error));
  }, [saveDraft, code, username, token, round, roundEndsAt]);

  React.useEffect(
    () => () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    },
    [],
  );

  // Send whatever is still waiting as soon as the countdown hits zero
  React.useEffect(() => {
    if (timeLeft === 0 && saveTimer.current) save();
  }, [timeLeft, save]);

  const change = (category: Category, value: string) => {
    latest.current = { ...latest.current, [category]: value };
    setFields(latest.current);
    if (!saveTimer.current) {
      saveTimer.current = setTimeout(save, SAVE_INTERVAL_MS);
    }
  };

  const statusOf = (category: Category): AnswerStatus | null => {
    const result = checked[category];
    if (!result) return null;
    if (result.status === "correct") return "correct";
    // Once the player edits the word, the old verdict no longer applies
    return result.word === fields[category].trim() ? result.status : null;
  };

  const correctCount = CATEGORIES.filter(
    (c) => checked[c]?.status === "correct",
  ).length;
  const allCorrect = correctCount === CATEGORIES.length;
  const hasChecked = Object.keys(checked).length > 0;

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    setIsChecking(true);
    try {
      const result = await checkAnswers({
        code,
        username,
        token,
        round,
        roundEndsAt,
        fields: latest.current,
      });
      const next = CATEGORIES.find((c) => result[c]?.status !== "correct");
      if (next) document.getElementById(`answer-${next}`)?.focus();
    } catch (error) {
      toast.error(errorMessage(error, "Failed to check your answers"));
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <form
      onSubmit={onSubmit}
      className="flex flex-1 flex-col justify-between gap-3 lg:gap-4"
    >
      {CATEGORIES.map((category) => {
        const id = `answer-${category}`;
        const status = statusOf(category);
        const isCorrect = status === "correct";
        const isWrong = status === "unknown" || status === "wrong_letter";
        return (
          <div key={category} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor={id} className="font-semibold">
                {labels[category]}
              </label>
              <p
                id={`${id}-status`}
                aria-live="polite"
                className={cn(
                  "text-right text-[0.94rem] tracking-tight",
                  isCorrect && "text-good",
                  isWrong && "text-bad",
                  status === "empty" && "text-muted-foreground",
                )}
              >
                {isCorrect && "Accepted"}
                {status === "unknown" && "Not in our list, try another word"}
                {status === "wrong_letter" && `Must start with ${letter}`}
                {status === "empty" && "Still open"}
              </p>
            </div>
            {category === "landen" && countryPicker && !isCorrect ? (
              <SelectWithSearch
                id={id}
                value={fields.landen}
                onValueChange={(value) => change("landen", value)}
                placeholder="Select a country..."
                searchPlaceholder="Search countries..."
                emptyMessage="No countries found."
                options={countries}
                className={cn(
                  "[&_button]:bg-card [&_button]:font-word [&_button]:h-13 [&_button]:scroll-mt-52 [&_button]:rounded-xl [&_button]:border-[3px] [&_button]:text-[1.35rem] lg:[&_button]:h-15 lg:[&_button]:text-[1.6rem]",
                  isWrong && "[&_button]:border-bad [&_button]:bg-bad-soft",
                )}
              />
            ) : (
              <div
                className={cn(
                  "border-input focus-within:border-ring flex h-13 items-center gap-3 rounded-xl border-[3px] pr-4 transition-colors lg:h-15",
                  isCorrect && "border-good! bg-good-soft",
                  isWrong && "border-bad! bg-bad-soft",
                )}
              >
                <input
                  id={id}
                  value={fields[category]}
                  onChange={(e) => change(category, e.target.value)}
                  readOnly={isCorrect}
                  aria-invalid={isWrong}
                  aria-describedby={`${id}-status`}
                  placeholder={`${letter}...`}
                  maxLength={MAX_ANSWER_LENGTH}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="font-word placeholder:text-muted-foreground/70 h-full min-w-0 flex-1 scroll-mt-52 bg-transparent pl-4 text-[1.35rem] font-semibold outline-none lg:text-[1.6rem]"
                />
                {isCorrect && <Krul className="text-good w-10 shrink-0" />}
                {isWrong && (
                  <X
                    aria-hidden
                    strokeWidth={3}
                    className="text-bad size-7 shrink-0"
                  />
                )}
              </div>
            )}
          </div>
        );
      })}

      {allCorrect ? (
        <p className="bg-good-soft text-good mt-2 flex min-h-15 items-center justify-center rounded-xl px-4 text-center text-lg font-semibold">
          All five accepted! Now wait for the clock.
        </p>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="submit"
            disabled={isChecking}
            className="cta flex-[1_1_14rem]"
          >
            {isChecking
              ? "Checking..."
              : hasChecked
                ? "Check again"
                : "Check answers"}
          </button>
          <p className="text-muted-foreground max-lg:w-full max-lg:text-center lg:text-lg">
            {hasChecked
              ? `${correctCount} of 5 accepted`
              : "Answers save as you type"}
          </p>
        </div>
      )}
    </form>
  );
}
