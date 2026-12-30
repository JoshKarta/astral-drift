"use client"

import NumberFlow from "@number-flow/react"

/** Whole seconds left, rolling from one number to the next. */
export default function AnimatedTimer({
  seconds,
  className,
}: {
  seconds: number | null
  className?: string
}) {
  if (seconds === null) return <span className={className}>--</span>
  return <NumberFlow value={seconds} className={className} />
}
