/**
 * Booking wizard state, powered by Zustand.
 *
 * Why Zustand and not useState? The wizard is split across several components
 * (steps, summary sidebar, mobile footer). With a store, any component can read
 * or update the selection without prop-drilling, and only the components that
 * use a changed field re-render.
 *
 * Server data (businesses, services, slots) does NOT live here — that stays on
 * the server / in fetch results. The store only holds what the user picked.
 *
 * `persist` saves the selection to sessionStorage so a refresh doesn't wipe it.
 * `skipHydration` stops Zustand from reading storage during the server render,
 * which would cause a hydration mismatch; we call `rehydrate()` in an effect.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type BookingStep = "service" | "staff" | "time" | "review";

export type SelectedSlot = { start: string; staffIds: string[] };

type BookingState = {
  businessSlug: string | null;
  step: BookingStep;
  serviceId: string | null;
  staffId: string; // a staff id, or "any"
  date: string | null; // "YYYY-MM-DD"
  slot: SelectedSlot | null;
  /** A message for the user, e.g. "that time was just taken" */
  notice: string | null;
};

type BookingActions = {
  /** Called when the wizard mounts: resets if we switched to another business. */
  init: (businessSlug: string, preselectServiceId?: string | null) => void;
  selectService: (serviceId: string) => void;
  selectStaff: (staffId: string) => void;
  selectDate: (date: string) => void;
  selectSlot: (slot: SelectedSlot) => void;
  goTo: (step: BookingStep) => void;
  setNotice: (notice: string | null) => void;
  reset: () => void;
};

const initialState: BookingState = {
  businessSlug: null,
  step: "service",
  serviceId: null,
  staffId: "any",
  date: null,
  slot: null,
  notice: null,
};

export const useBookingStore = create<BookingState & BookingActions>()(
  persist(
    (set, get) => ({
      ...initialState,

      init: (businessSlug, preselectServiceId) => {
        const sameBusiness = get().businessSlug === businessSlug;
        if (!sameBusiness) set({ ...initialState, businessSlug });
        if (preselectServiceId && preselectServiceId !== get().serviceId) {
          set({ serviceId: preselectServiceId, slot: null, step: "staff" });
        }
      },

      // Changing an earlier choice invalidates the chosen time slot.
      selectService: (serviceId) => set({ serviceId, slot: null, step: "staff" }),
      selectStaff: (staffId) => set({ staffId, slot: null, step: "time" }),
      selectDate: (date) => set({ date, slot: null }),
      selectSlot: (slot) => set({ slot, step: "review", notice: null }),
      goTo: (step) => set({ step }),
      setNotice: (notice) => set({ notice }),
      reset: () => set(initialState),
    }),
    {
      name: "bookly-booking",
      storage: createJSONStorage(() => sessionStorage),
      skipHydration: true,
    },
  ),
);
