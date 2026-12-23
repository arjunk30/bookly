import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonClass } from "@/components/ui/button";

// Shown for unknown URLs and whenever a page calls notFound().
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-28 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-brand-100">
        <Compass className="size-7" aria-hidden />
      </span>
      <p className="mt-6 font-mono text-sm text-stone-400">404</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">
        This page took a <span className="font-display font-normal italic">day off</span>
      </h1>
      <p className="mt-3 text-stone-500">It may have moved, or the business is no longer on Bookly.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/businesses" className={buttonClass()}>Explore businesses</Link>
        <Link href="/" className={buttonClass({ variant: "outline" })}>Home</Link>
      </div>
    </div>
  );
}
