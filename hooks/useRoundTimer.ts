"use client";
import { useEffect, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

// Difference between the server's clock and this device's, shared by all timers
let clockOffset = 0;
let offsetRequested = false;

/** Whole seconds left until `roundEndsAt`, or null when no round is running. */
export function useRoundTimer(roundEndsAt: number | undefined): number | null {
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const serverTime = useMutation(api.playground.serverTime);

  useEffect(() => {
    if (offsetRequested) return;
    offsetRequested = true;
    const sentAt = Date.now();
    serverTime({})
      .then((now) => {
        clockOffset = now - (sentAt + Date.now()) / 2;
      })
      .catch(() => {
        offsetRequested = false;
      });
  }, [serverTime]);

  useEffect(() => {
    if (!roundEndsAt) {
      setTimeLeft(null);
      return;
    }
    const update = () =>
      setTimeLeft(
        Math.max(
          0,
          Math.ceil((roundEndsAt - (Date.now() + clockOffset)) / 1000),
        ),
      );
    update();
    const interval = setInterval(update, 250);
    return () => clearInterval(interval);
  }, [roundEndsAt]);

  return timeLeft;
}
