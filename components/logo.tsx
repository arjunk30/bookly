import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 text-[17px] font-semibold tracking-tight", className)}>
      <span
        className={cn(
          "grid size-8 place-items-center rounded-[10px] shadow-soft",
          inverted ? "bg-white text-ink" : "bg-ink text-white",
        )}
        aria-hidden
      >
        {/* A "b" made of a booking-slot shape */}
        <svg viewBox="0 0 24 24" className="size-4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M7 4v16" />
          <path d="M7 12.5a5 5 0 1 1 0 .01" />
          <circle cx="12" cy="12.5" r="1.4" fill="currentColor" stroke="none" className="text-brand-500" />
        </svg>
      </span>
      <span className={inverted ? "text-white" : "text-ink"}>
        Bookly<span className="text-brand-600">.</span>
      </span>
    </Link>
  );
}
