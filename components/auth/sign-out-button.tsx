"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { buttonClass } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { useBookingStore } from "@/lib/stores/booking-store";

export function SignOutButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await authClient.signOut(); // deletes the session row + cookie
          useBookingStore.getState().reset(); // don't leave a half-finished booking behind
          router.push("/");
          router.refresh();
        })
      }
      className={buttonClass({ variant: "outline", size: "sm" })}
    >
      {pending ? "Signing out…" : "Sign out"}
    </button>
  );
}
