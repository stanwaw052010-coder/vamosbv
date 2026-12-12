/** Declarative description of a generated "studio render" used as demo product imagery. */
export type RenderKind =
  | "racket"
  | "junior-racket"
  | "padel"
  | "ball-tube"
  | "ball-bucket"
  | "padel-balls"
  | "shoe"
  | "polo"
  | "tee"
  | "skirt"
  | "dress"
  | "shorts"
  | "halfzip"
  | "bag"
  | "backpack"
  | "string-reel"
  | "string-set"
  | "overgrip"
  | "replacement-grip"
  | "cap"
  | "wristband"
  | "headband"
  | "dampener"
  | "socks";

export type RenderSpec = {
  kind: RenderKind;
  /** Main colour of the object. */
  primary: string;
  /** Secondary colour (trim, sole, lettering…). */
  secondary: string;
  /** Small accent details. */
  accent: string;
  /** Background tint for the studio backdrop. */
  backdrop?: string;
  /** Wordmark printed on the item. */
  mark?: string;
  /** Extra numeric parameter, e.g. string pattern mains for rackets, ball colour stage. */
  variant?: string;
};

export type RenderView = 1 | 2 | 3 | 4 | 5;
