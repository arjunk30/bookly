import { cn } from "@/lib/utils";

/**
 * Button styles as a plain function, so the same look works on <button>,
 * <Link> and <a> without wrapper components.
 */
type Variant = "primary" | "dark" | "outline" | "ghost" | "soft";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-brand-600 text-white shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_8px_20px_-8px_var(--color-brand-600)] hover:bg-brand-700 disabled:bg-stone-300 disabled:shadow-none",
  dark: "bg-ink text-white hover:bg-stone-800 disabled:bg-stone-300",
  outline: "border border-stone-300 bg-white text-ink hover:border-stone-400 hover:bg-stone-50",
  ghost: "text-stone-700 hover:bg-stone-100 hover:text-ink",
  soft: "bg-brand-50 text-brand-700 hover:bg-brand-100",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-13 px-7 text-base",
};

export function buttonClass({
  variant = "primary",
  size = "md",
  className,
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100",
    variants[variant],
    sizes[size],
    className,
  );
}
