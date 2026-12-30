/** The "krul": the curl Dutch teachers write next to a correct answer. */
export default function Krul({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 42 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      className={className}
    >
      <path d="M3 18C6 27 14 29 15 20C16 11 8 10 9 17C11 27 27 14 39 4" />
    </svg>
  );
}
