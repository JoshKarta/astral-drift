"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, Ellipsis, LogOut } from "lucide-react";
import toast from "react-hot-toast";
import ThemeSwitch from "@/components/ThemeSwitch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function CopyCodeButton({
  code,
  label,
  className,
}: {
  code: string;
  label: React.ReactNode;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Room code copied!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy code");
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy room code ${code}`}
      className={className ?? "small-button"}
    >
      {label}
      {copied ? (
        <Check aria-hidden className="size-5" />
      ) : (
        <Copy aria-hidden className="size-5" />
      )}
    </button>
  );
}

export default function RoomHeader({
  code,
  username,
  score,
  onLeave,
}: {
  code: string;
  username: string | null;
  score: number | undefined;
  onLeave?: () => void;
}) {
  return (
    <header className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-5 py-3 md:px-10 md:py-6">
      <div className="flex items-center gap-6">
        <Link
          href="/"
          aria-label="Back to start"
          className="flex min-h-11 items-center gap-3 text-2xl font-extrabold tracking-tight"
        >
          <ArrowLeft aria-hidden className="size-6" strokeWidth={3} />
          <span className="hidden md:inline">Thinkfast</span>
        </Link>
        <span className="hidden md:block">
          <CopyCodeButton
            code={code}
            label={<span className="tracking-wider">{code}</span>}
          />
        </span>
      </div>

      <div className="flex min-w-0 items-center gap-3 md:gap-4">
        {score !== undefined && (
          <p className="flex min-w-0 items-baseline gap-2 text-lg md:text-xl">
            <span className="font-word truncate font-semibold">{username}</span>
            <span className="text-score shrink-0 font-extrabold tabular-nums">
              {score} pts
            </span>
          </p>
        )}
        <span className="hidden md:block">
          <ThemeSwitch />
        </span>
        <Popover>
          <PopoverTrigger
            aria-label="Room menu"
            className="focus-visible:outline-ring -mr-2.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl focus-visible:outline-3"
          >
            <Ellipsis aria-hidden className="size-7" strokeWidth={3} />
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-64 rounded-2xl border-2 p-2 text-base"
          >
            <div className="flex items-center justify-between gap-3 px-3 py-2 md:hidden">
              <span className="font-semibold">Theme</span>
              <ThemeSwitch />
            </div>
            <CopyCodeButton
              code={code}
              label={`Copy code ${code}`}
              className="hover:bg-muted flex min-h-12 w-full cursor-pointer items-center justify-between rounded-xl px-3 font-semibold"
            />
            {onLeave && (
              <button
                type="button"
                onClick={onLeave}
                className="text-bad hover:bg-bad-soft flex min-h-12 w-full cursor-pointer items-center justify-between rounded-xl px-3 font-semibold"
              >
                Leave game
                <LogOut aria-hidden className="size-5" />
              </button>
            )}
          </PopoverContent>
        </Popover>
      </div>
    </header>
  );
}
