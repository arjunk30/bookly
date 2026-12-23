/**
 * Photos come from Unsplash (free to use under the Unsplash License).
 *
 * Every URL uses the same fixed query string. next.config.ts only allows
 * images.unsplash.com URLs with exactly this query, so nobody can make our
 * server resize arbitrary images (see `images.remotePatterns`).
 *
 * w=1600 asks Unsplash for a reasonably sized original; next/image then
 * makes the smaller versions each screen actually needs.
 */
import type { BusinessCategory } from "@/lib/db/schema";

export const UNSPLASH_QUERY = "?auto=format&fit=crop&w=1600&q=80";

export function unsplash(photoId: string): string {
  return `https://images.unsplash.com/photo-${photoId}${UNSPLASH_QUERY}`;
}

/** Photos for the category tiles on the home page. */
export const CATEGORY_IMAGES: Record<BusinessCategory, string> = {
  salon: unsplash("1522337360788-8b13dee7a37e"),
  barber: unsplash("1503951914875-452162b0f3f1"),
  spa: unsplash("1544161515-4ab6ce6db874"),
  nails: unsplash("1519014816548-bf5fe059798b"),
  clinic: unsplash("1588776814546-1ffcf47267a5"),
  fitness: unsplash("1517836357463-d25dfeac3438"),
};

/** Background photo for the sign-in / sign-up panel. */
export const AUTH_PANEL_IMAGE = unsplash("1570172619644-dfd03ed5d881");
