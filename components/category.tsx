/**
 * Visual identity per category: icon, tint and the colours used to generate
 * each business's cover art.
 */
import Image from "next/image";
import { Dumbbell, Flower2, Hand, Scissors, Sparkles, Stethoscope, type LucideIcon } from "lucide-react";
import type { BusinessCategory } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

type CategoryStyle = {
  icon: LucideIcon;
  /** chip / tile tint */
  tint: string;
  /** three colours for the mesh-gradient cover */
  palette: [string, string, string];
};

export const CATEGORY_STYLE: Record<BusinessCategory, CategoryStyle> = {
  salon: { icon: Sparkles, tint: "bg-rose-50 text-rose-700 ring-rose-100", palette: ["#f43f5e", "#fb923c", "#fbcfe8"] },
  barber: { icon: Scissors, tint: "bg-sky-50 text-sky-800 ring-sky-100", palette: ["#1e3a8a", "#0ea5e9", "#a5f3fc"] },
  spa: { icon: Flower2, tint: "bg-emerald-50 text-emerald-700 ring-emerald-100", palette: ["#047857", "#2dd4bf", "#ecfccb"] },
  nails: { icon: Hand, tint: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-100", palette: ["#a21caf", "#f472b6", "#fde68a"] },
  clinic: { icon: Stethoscope, tint: "bg-cyan-50 text-cyan-800 ring-cyan-100", palette: ["#0369a1", "#22d3ee", "#e0f2fe"] },
  fitness: { icon: Dumbbell, tint: "bg-amber-50 text-amber-800 ring-amber-100", palette: ["#c2410c", "#f59e0b", "#fef08a"] },
};

/** Small deterministic hash so the same business always gets the same cover. */
function hash(input: string) {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) h = Math.imul(h ^ input.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * A business's cover.
 *
 * With `image`, it shows the photo through next/image, which resizes and
 * converts it (to AVIF/WebP) for each screen. `sizes` tells the browser how
 * wide the image will be on screen, so it downloads the right size.
 *
 * Without `image`, it falls back to generated art: a soft mesh gradient
 * (blurred colour blobs placed by a hash of the slug), film grain and a large
 * category icon. The gradient also shows briefly while a photo loads.
 */
export function Cover({
  seed,
  category,
  image,
  alt = "",
  sizes = "100vw",
  preload = false,
  className,
  iconClassName,
}: {
  seed: string;
  category: BusinessCategory;
  image?: string | null;
  alt?: string;
  sizes?: string;
  /** true only for the main image above the fold (it's the LCP element) */
  preload?: boolean;
  className?: string;
  iconClassName?: string;
}) {
  const { palette, icon: Icon } = CATEGORY_STYLE[category];
  const h = hash(seed);
  const pos = (shift: number) => `${(h >> shift) % 70}%`;

  if (image) {
    return (
      <div className={cn("relative isolate overflow-hidden", className)} style={{ backgroundColor: palette[0] }}>
        <Image
          src={image}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          fetchPriority={preload ? "high" : undefined}
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div className={cn("relative isolate overflow-hidden", className)} style={{ backgroundColor: palette[0] }}>
      <div
        className="absolute -inset-1/4 blur-3xl"
        style={{
          background: [
            `radial-gradient(circle at ${pos(0)} ${pos(4)}, ${palette[1]} 0, transparent 45%)`,
            `radial-gradient(circle at ${pos(8)} ${pos(12)}, ${palette[2]} 0, transparent 40%)`,
            `radial-gradient(circle at ${pos(16)} ${pos(20)}, ${palette[0]} 0, transparent 50%)`,
          ].join(","),
        }}
      />
      <div className="grain absolute inset-0 opacity-40" />
      <Icon
        aria-hidden
        strokeWidth={1.25}
        className={cn("absolute -bottom-6 -right-4 size-36 rotate-[-12deg] text-white/35", iconClassName)}
      />
    </div>
  );
}

export function CategoryIcon({ category, className }: { category: BusinessCategory; className?: string }) {
  const Icon = CATEGORY_STYLE[category].icon;
  return <Icon aria-hidden className={className} />;
}
