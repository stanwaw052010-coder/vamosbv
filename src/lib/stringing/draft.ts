/** Booking-form state for one racket (shared by the booking page and the form). */
import { TENSION_DEFAULT, type ItemInput } from "./shared";

export const OTHER_BRAND = "__other";

export type Draft = ItemInput & { brandChoice: string; otherBrand: string; sameCrosses: boolean };
export function newDraft(over: Partial<Draft> = {}): Draft {
  return {
    racketBrand: "",
    racketModel: "",
    quantity: 1,
    mode: "catalog",
    mainsId: null,
    crossesId: null,
    ownString: null,
    tensionMains: TENSION_DEFAULT,
    tensionCrosses: TENSION_DEFAULT,
    unit: "kg",
    preStretch: false,
    overgrip: false,
    stencil: false,
    notes: null,
    brandChoice: "",
    otherBrand: "",
    sameCrosses: true,
    ...over,
  };
}

