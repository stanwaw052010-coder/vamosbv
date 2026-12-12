/**
 * Studio render engine
 * ────────────────────
 * Generates consistent, art-directed SVG product imagery for the demo catalog.
 * These are illustrations — they are NOT photos of real products and are meant to be
 * replaced by the client's own product photography via the admin panel.
 *
 * Canvas: 800 × 1000 (4:5 portrait, the store's product image ratio).
 */
import type { RenderKind, RenderSpec, RenderView } from "./types";
import { mix, shade, isLight } from "./color";

export const W = 800;
export const H = 1000;

type Drawn = {
  /** SVG markup of the object, in canvas coordinates. */
  body: string;
  /** Extra <defs>. */
  defs?: string;
  /** Point to zoom into for the detail view. */
  focus: [number, number];
  /** Rotation for the alternate view. */
  tilt?: number;
  /** Re-centre/scale the object: maps (cx, cy) to the canvas centre area with scale s. */
  place?: { cx: number; cy: number; s: number; tx?: number; ty?: number };
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const FONT = `font-family="Helvetica Neue, Helvetica, Arial, sans-serif"`;

function ellipsePath(cx: number, cy: number, rx: number, ry: number) {
  return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy} Z`;
}

/** Horizontal cylinder-style shading gradient. */
function cyl(id: string, base: string, strength = 1, vertical = false) {
  const d = 0.42 * strength;
  const l = 0.28 * strength;
  const dir = vertical ? `x1="0" y1="0" x2="0" y2="1"` : `x1="0" y1="0" x2="1" y2="0"`;
  return `<linearGradient id="${id}" ${dir}>
    <stop offset="0" stop-color="${shade(base, -d)}"/>
    <stop offset="0.18" stop-color="${base}"/>
    <stop offset="0.36" stop-color="${shade(base, l)}"/>
    <stop offset="0.55" stop-color="${base}"/>
    <stop offset="1" stop-color="${shade(base, -d * 1.15)}"/>
  </linearGradient>`;
}

function soft(id: string, base: string, angle = 90) {
  return `<linearGradient id="${id}" gradientTransform="rotate(${angle} .5 .5)">
    <stop offset="0" stop-color="${shade(base, 0.16)}"/>
    <stop offset="0.6" stop-color="${base}"/>
    <stop offset="1" stop-color="${shade(base, -0.22)}"/>
  </linearGradient>`;
}

function initial(mark?: string) {
  return (mark || "S").trim().charAt(0).toUpperCase();
}

// ─── Rackets ────────────────────────────────────────────────────────────────
function racket(s: RenderSpec, opts: { scale?: number; junior?: boolean } = {}): Drawn {
  const cx = 400,
    cy = 292,
    rx = 160,
    ry = 208,
    t = 20;
  const pattern = (s.variant || "16x19").split("x").map(Number);
  const mains = pattern[0] || 16;
  const crosses = pattern[1] || 19;
  const string = isLight(s.secondary) ? s.secondary : "#f1eee4";
  const irx = rx - t,
    iry = ry - t;

  let strings = "";
  const sw = (irx * 2 * 0.94) / mains;
  for (let i = 0; i < mains; i++) {
    const x = cx + (i - (mains - 1) / 2) * sw;
    strings += `<line x1="${x.toFixed(1)}" y1="${cy - iry}" x2="${x.toFixed(1)}" y2="${cy + iry}"/>`;
  }
  const sh = (iry * 2 * 0.95) / crosses;
  for (let i = 0; i < crosses; i++) {
    const y = cy + (i - (crosses - 1) / 2) * sh;
    strings += `<line x1="${cx - irx}" y1="${y.toFixed(1)}" x2="${cx + irx}" y2="${y.toFixed(1)}"/>`;
  }

  const ring = ellipsePath(cx, cy, rx - t / 2, ry - t / 2);
  const mark = esc((s.mark || "").toUpperCase());

  const defs = `
    ${cyl("rk-frame", s.primary, 1.1)}
    ${cyl("rk-arm", s.primary, 1.1)}
    ${cyl("rk-handle", s.secondary === string ? shade(s.primary, -0.35) : s.secondary, 0.9)}
    <clipPath id="rk-bed"><ellipse cx="${cx}" cy="${cy}" rx="${irx - 1}" ry="${iry - 1}"/></clipPath>
    <clipPath id="rk-stencil"><text x="${cx}" y="${cy + 92}" text-anchor="middle" font-size="270" font-weight="800" ${FONT}>${initial(s.mark)}</text></clipPath>
    <pattern id="rk-wrap" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
      <rect width="26" height="26" fill="url(#rk-handle)"/>
      <rect width="26" height="2.2" fill="${shade(s.secondary === string ? s.primary : s.secondary, -0.55)}" opacity=".55"/>
    </pattern>
    <path id="rk-ring" d="${ring}"/>`;

  const body = `
  <g>
    <!-- string bed -->
    <g clip-path="url(#rk-bed)">
      <ellipse cx="${cx}" cy="${cy}" rx="${irx}" ry="${iry}" fill="${shade(string, -0.06)}" opacity=".08"/>
      <g stroke="${shade(string, -0.35)}" stroke-width="2.6" opacity=".35" transform="translate(1.4 1.6)">${strings}</g>
      <g stroke="${string}" stroke-width="2.2">${strings}</g>
      <g clip-path="url(#rk-stencil)"><g stroke="${s.accent}" stroke-width="2.4">${strings}</g></g>
    </g>
    <!-- throat -->
    <path d="M 482 452 Q 446 565 413 660" stroke="url(#rk-arm)" stroke-width="22" fill="none" stroke-linecap="round"/>
    <path d="M 318 452 Q 354 565 387 660" stroke="url(#rk-arm)" stroke-width="22" fill="none" stroke-linecap="round"/>
    <path d="M 474 470 Q 444 560 412 650" stroke="${shade(s.primary, 0.35)}" stroke-width="2" fill="none" opacity=".45"/>
    <rect x="381" y="640" width="38" height="72" rx="8" fill="url(#rk-arm)"/>
    <!-- frame -->
    <path d="${ellipsePath(cx, cy, rx, ry)} ${ellipsePath(cx, cy, irx, iry)}" fill="url(#rk-frame)" fill-rule="evenodd"/>
    <use href="#rk-ring" fill="none" stroke="${s.accent}" stroke-width="${t - 7}" pathLength="100" stroke-dasharray="0 9 9 32 9 50"/>
    <use href="#rk-ring" fill="none" stroke="${shade(s.primary, -0.5)}" stroke-width="${t + 5}" pathLength="100" stroke-dasharray="0 21 8 71" opacity=".9"/>
    <use href="#rk-ring" fill="none" stroke="${shade(s.primary, -0.55)}" stroke-width="3" stroke-linecap="round" pathLength="400" stroke-dasharray="0.01 6.6" opacity=".45"/>
    <path d="${ellipsePath(cx - 3, cy - 3, rx - 3, ry - 3)}" fill="none" stroke="#fffdf6" stroke-width="2.4" opacity=".38" pathLength="100" stroke-dasharray="0 2 22 76"/>
    <text ${FONT} font-size="11.5" font-weight="700" letter-spacing="4" fill="${isLight(s.primary) ? shade(s.primary, -0.7) : "#f7f5ee"}" opacity=".92">
      <textPath href="#rk-ring" startOffset="58%">${mark}</textPath>
    </text>
    <!-- handle -->
    <rect x="379" y="${opts.junior ? 700 : 708}" width="42" height="${opts.junior ? 170 : 200}" rx="9" fill="url(#rk-wrap)"/>
    <rect x="379" y="${opts.junior ? 700 : 708}" width="42" height="${opts.junior ? 170 : 200}" rx="9" fill="none" stroke="${shade(s.secondary, -0.6)}" stroke-opacity=".25"/>
    <rect x="377" y="700" width="46" height="12" rx="4" fill="${s.accent}"/>
    <rect x="374" y="${opts.junior ? 866 : 902}" width="52" height="26" rx="8" fill="url(#rk-arm)"/>
    <rect x="374" y="${opts.junior ? 871 : 907}" width="52" height="4" fill="${s.accent}" opacity=".9"/>
  </g>`;

  return { body, defs, focus: [400, 470], tilt: -28 };
}

function padel(s: RenderSpec): Drawn {
  const shape = s.variant || "teardrop";
  let face: string;
  if (shape === "round") face = ellipsePath(400, 330, 205, 228);
  else if (shape === "diamond")
    face = `M 400 92 C 520 92 600 170 610 250 C 618 330 590 420 540 500 C 500 560 450 600 400 612 C 350 600 300 560 260 500 C 210 420 182 330 190 250 C 200 170 280 92 400 92 Z`;
  else
    face = `M 400 98 C 530 98 610 180 610 290 C 610 400 540 500 470 560 C 440 586 420 600 400 606 C 380 600 360 586 330 560 C 260 500 190 400 190 290 C 190 180 270 98 400 98 Z`;

  let holes = "";
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 8; c++) {
      const x = 400 + (c - 3.5) * 38 + (r % 2 ? 19 : 0);
      const y = 210 + r * 38;
      holes += `<circle cx="${x}" cy="${y}" r="6.2"/>`;
    }
  }
  const defs = `
    <clipPath id="pd-face"><path d="${face}" transform="translate(400 340) scale(.86) translate(-400 -340)"/></clipPath>
    ${soft("pd-surf", s.primary, 120)}
    ${cyl("pd-frame", shade(s.primary, -0.4), 1)}
    ${cyl("pd-grip", s.secondary, 0.9)}
    <pattern id="pd-wrap" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(-28)">
      <rect width="24" height="24" fill="url(#pd-grip)"/><rect width="24" height="2" fill="${shade(s.secondary, -0.5)}" opacity=".5"/>
    </pattern>`;
  const body = `
    <path d="M 372 600 L 428 600 L 418 690 L 382 690 Z" fill="url(#pd-frame)"/>
    <rect x="377" y="684" width="46" height="196" rx="10" fill="url(#pd-wrap)"/>
    <rect x="373" y="874" width="54" height="22" rx="8" fill="url(#pd-frame)"/>
    <path d="M 386 896 C 360 940 440 940 414 896" fill="none" stroke="${s.accent}" stroke-width="7" stroke-linecap="round"/>
    <path d="${face}" fill="url(#pd-frame)"/>
    <path d="${face}" transform="translate(400 340) scale(.955) translate(-400 -340)" fill="url(#pd-surf)"/>
    <g clip-path="url(#pd-face)">
      <path d="M 120 520 L 700 120 L 700 210 L 120 610 Z" fill="${s.accent}" opacity=".95"/>
      <path d="M 120 600 L 700 200 L 700 222 L 120 622 Z" fill="${shade(s.primary, 0.5)}" opacity=".6"/>
      <g fill="${shade(s.primary, -0.55)}" opacity=".85">${holes}</g>
    </g>
    <text x="400" y="178" text-anchor="middle" ${FONT} font-weight="800" font-size="30" letter-spacing="10" fill="${isLight(s.primary) ? shade(s.primary, -0.75) : "#f7f5ee"}">${esc((s.mark || "").toUpperCase())}</text>
    <path d="${face}" transform="translate(400 340) scale(.955) translate(-400 -340)" fill="none" stroke="#fffdf6" stroke-width="3" opacity=".3" pathLength="100" stroke-dasharray="0 62 20 18"/>`;
  return { body, defs, focus: [430, 330], tilt: -24 };
}

// ─── Balls ──────────────────────────────────────────────────────────────────
function ballMarkup(id: string, cx: number, cy: number, r: number, color: string, seam = "#fbfaf3", dot?: string) {
  return {
    defs: `
    <radialGradient id="${id}-g" cx=".36" cy=".32" r=".75">
      <stop offset="0" stop-color="${shade(color, 0.42)}"/>
      <stop offset=".45" stop-color="${color}"/>
      <stop offset="1" stop-color="${shade(color, -0.42)}"/>
    </radialGradient>
    <filter id="${id}-felt" x="0" y="0" width="1" height="1">
      <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="4" result="n"/>
      <feColorMatrix in="n" type="saturate" values="0" result="g"/>
      <feComponentTransfer in="g" result="a"><feFuncA type="table" tableValues="0 .22"/></feComponentTransfer>
      <feComposite in="a" in2="SourceGraphic" operator="in"/>
    </filter>
    <clipPath id="${id}-c"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`,
    body: `
    <g>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${id}-g)"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" filter="url(#${id}-felt)"/>
      <g clip-path="url(#${id}-c)" fill="none" stroke-linecap="round">
        <path d="M ${cx - r * 0.62} ${cy - r * 0.95} C ${cx - r * 0.08} ${cy - r * 0.45}, ${cx - r * 0.08} ${cy + r * 0.45}, ${cx - r * 0.62} ${cy + r * 0.95}" stroke="${shade(seam, -0.25)}" stroke-width="${r * 0.13}" opacity=".35" transform="translate(${r * 0.02} ${r * 0.03})"/>
        <path d="M ${cx - r * 0.62} ${cy - r * 0.95} C ${cx - r * 0.08} ${cy - r * 0.45}, ${cx - r * 0.08} ${cy + r * 0.45}, ${cx - r * 0.62} ${cy + r * 0.95}" stroke="${seam}" stroke-width="${r * 0.085}"/>
        <path d="M ${cx + r * 0.62} ${cy - r * 0.95} C ${cx + r * 0.08} ${cy - r * 0.45}, ${cx + r * 0.08} ${cy + r * 0.45}, ${cx + r * 0.62} ${cy + r * 0.95}" stroke="${seam}" stroke-width="${r * 0.085}" opacity=".9"/>
        ${dot ? `<circle cx="${cx + r * 0.5}" cy="${cy - r * 0.05}" r="${r * 0.2}" fill="${dot}" stroke="none"/>` : ""}
      </g>
      <ellipse cx="${cx - r * 0.35}" cy="${cy - r * 0.42}" rx="${r * 0.32}" ry="${r * 0.18}" fill="#fff" opacity=".18" transform="rotate(-30 ${cx - r * 0.35} ${cy - r * 0.42})"/>
    </g>`,
  };
}

function ballTube(s: RenderSpec, count = 4): Drawn {
  const ballColor = s.variant === "stage2" ? "#f28a2e" : s.variant === "stage3" ? "#e5543b" : "#c9d94b";
  const dot = s.variant === "stage2" ? "#e3ee4f" : undefined;
  const x0 = 268,
    x1 = 488,
    top = 150,
    bot = 860;
  const ball = ballMarkup("tb", 590, 790, 92, ballColor, "#fbfaf3", dot);
  const labelText = isLight(s.primary) ? shade(s.primary, -0.8) : "#f7f5ee";
  const defs = `${cyl("tb-can", s.primary, 1.15)}${cyl("tb-lid", "#e9eef0", 0.6)}${ball.defs}
    <linearGradient id="tb-glass" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".05"/><stop offset=".3" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/></linearGradient>`;
  const body = `
    <path d="M ${x0} ${top + 20} L ${x0} ${bot} Q ${(x0 + x1) / 2} ${bot + 34} ${x1} ${bot} L ${x1} ${top + 20} Z" fill="url(#tb-can)"/>
    <rect x="${x0}" y="${top + 100}" width="${x1 - x0}" height="14" fill="${s.accent}"/>
    <rect x="${x0}" y="${bot - 120}" width="${x1 - x0}" height="8" fill="${s.secondary}"/>
    <text transform="translate(${(x0 + x1) / 2 + 26} ${(top + bot) / 2 + 40}) rotate(-90)" text-anchor="middle" ${FONT} font-weight="800" font-size="64" letter-spacing="6" fill="${labelText}">${esc((s.mark || "").toUpperCase())}</text>
    <text transform="translate(${(x0 + x1) / 2 - 44} ${(top + bot) / 2 + 40}) rotate(-90)" text-anchor="middle" ${FONT} font-weight="500" font-size="20" letter-spacing="8" fill="${labelText}" opacity=".75">${count} BALLS · CHAMPIONSHIP</text>
    <rect x="${x0 - 6}" y="${top}" width="${x1 - x0 + 12}" height="40" rx="10" fill="url(#tb-lid)"/>
    <ellipse cx="${(x0 + x1) / 2}" cy="${top}" rx="${(x1 - x0) / 2 + 6}" ry="16" fill="${shade("#e9eef0", 0.3)}"/>
    <rect x="${x0}" y="${top + 20}" width="${x1 - x0}" height="${bot - top - 20}" fill="url(#tb-glass)" opacity=".5"/>
    ${ball.body}`;
  return { body, defs, focus: [560, 760], tilt: -10 };
}

function ballBucket(s: RenderSpec): Drawn {
  const balls = [
    [330, 300, 70],
    [470, 300, 70],
    [400, 250, 70],
    [260, 340, 62],
    [540, 345, 62],
  ];
  let defs = `${cyl("bk-body", s.primary, 1)}`;
  let ballsSvg = "";
  balls.forEach(([x, y, r], i) => {
    const b = ballMarkup(`bk${i}`, x, y, r, "#c9d94b");
    defs += b.defs;
    ballsSvg += b.body;
  });
  const body = `
    ${ballsSvg}
    <path d="M 210 360 L 590 360 L 550 850 Q 400 880 250 850 Z" fill="url(#bk-body)"/>
    <ellipse cx="400" cy="360" rx="190" ry="26" fill="${shade(s.primary, -0.35)}"/>
    <ellipse cx="400" cy="360" rx="190" ry="26" fill="none" stroke="${shade(s.primary, 0.3)}" stroke-width="6"/>
    <rect x="236" y="470" width="328" height="12" fill="${s.accent}"/>
    <text x="400" y="610" text-anchor="middle" ${FONT} font-weight="800" font-size="58" letter-spacing="6" fill="${isLight(s.primary) ? shade(s.primary, -0.8) : "#f7f5ee"}">${esc((s.mark || "").toUpperCase())}</text>
    <text x="400" y="660" text-anchor="middle" ${FONT} font-weight="500" font-size="20" letter-spacing="8" fill="${isLight(s.primary) ? shade(s.primary, -0.6) : "#f7f5ee"}" opacity=".8">PRESSURELESS · 72</text>
    <path d="M 214 362 C 200 200 600 200 586 362" fill="none" stroke="${shade(s.secondary, -0.2)}" stroke-width="10" stroke-linecap="round"/>`;
  return { body, defs, focus: [400, 320], tilt: -8 };
}

// ─── Footwear ───────────────────────────────────────────────────────────────
function shoe(s: RenderSpec): Drawn {
  const upper = s.primary;
  const mid = s.secondary;
  const out = s.variant === "clay" ? "#b5532f" : shade(s.primary, -0.55);
  const defs = `
    <linearGradient id="sh-up" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(upper, 0.22)}"/><stop offset=".55" stop-color="${upper}"/><stop offset="1" stop-color="${shade(upper, -0.25)}"/>
    </linearGradient>
    <linearGradient id="sh-mid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${shade(mid, 0.3)}"/><stop offset="1" stop-color="${shade(mid, -0.18)}"/>
    </linearGradient>
    <pattern id="sh-tread" width="18" height="22" patternUnits="userSpaceOnUse">
      <rect width="18" height="22" fill="${out}"/>
      <path d="M0 22 L9 11 L18 22 M0 11 L9 0 L18 11" stroke="${shade(out, -0.35)}" stroke-width="3" fill="none"/>
    </pattern>
    <clipPath id="sh-upclip"><path id="sh-uppath" d="M 150 690 C 128 630 132 540 162 488 C 186 474 214 490 240 512 C 262 530 282 520 300 492 C 312 462 330 430 352 424 C 374 418 392 428 396 446 C 440 520 530 580 610 612 C 672 634 712 664 710 700 L 704 712 L 156 712 Z"/></clipPath>`;
  let eyelets = "";
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const x = 402 + t * 158;
    const y = 466 + t * 118;
    eyelets += `<circle cx="${x}" cy="${y}" r="5" fill="${shade(upper, -0.5)}"/>`;
    if (i < 5)
      eyelets += `<path d="M ${x - 4} ${y - 18} L ${x + 26} ${y + 6}" stroke="${mid}" stroke-width="7" stroke-linecap="round"/>`;
  }
  let perf = "";
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 6; c++) perf += `<circle cx="${592 + c * 15 + r * 6}" cy="${652 + r * 13}" r="2.4"/>`;

  const body = `
    <!-- outsole -->
    <path d="M 132 742 C 128 760 150 772 176 772 L 676 768 C 712 766 724 748 716 728 L 140 728 Z" fill="url(#sh-tread)"/>
    <!-- midsole -->
    <path d="M 140 664 C 300 690 520 700 712 700 C 722 712 722 726 712 734 C 520 744 300 748 150 748 C 130 744 126 700 140 664 Z" fill="url(#sh-mid)"/>
    <path d="M 160 724 C 320 730 520 726 700 718" stroke="${shade(mid, -0.3)}" stroke-width="2" fill="none" opacity=".5"/>
    <path d="M 186 690 C 230 676 280 680 330 700" stroke="${s.accent}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <!-- upper -->
    <use href="#sh-uppath" fill="url(#sh-up)"/>
    <g clip-path="url(#sh-upclip)">
      <path d="M 560 600 C 640 610 720 650 720 720 L 520 720 C 540 680 545 640 560 600 Z" fill="${shade(upper, -0.18)}"/>
      <g fill="${shade(upper, -0.5)}" opacity=".7">${perf}</g>
      <path d="M 120 520 C 180 540 210 620 220 720 L 120 720 Z" fill="${shade(upper, -0.22)}"/>
      <path d="M 300 712 L 410 560 L 452 560 L 360 712 Z" fill="${s.accent}"/>
      <path d="M 372 712 L 470 586 L 500 594 L 412 712 Z" fill="${s.accent}" opacity=".6"/>
      <path d="M 166 500 C 200 540 236 560 262 528" stroke="${shade(upper, 0.45)}" stroke-width="3" fill="none" opacity=".6"/>
    </g>
    <!-- tongue & laces -->
    <path d="M 300 494 C 316 440 362 404 398 446 L 386 474 C 360 450 330 466 312 500 Z" fill="${shade(upper, 0.12)}"/>
    ${eyelets}
    <!-- heel tab -->
    <path d="M 161 492 C 146 540 144 600 152 652 L 170 650 C 164 604 166 550 178 500 Z" fill="${s.accent}"/>
    <text x="190" y="672" ${FONT} font-weight="800" font-size="18" letter-spacing="4" fill="${isLight(upper) ? shade(upper, -0.7) : "#f7f5ee"}" opacity=".9">${esc((s.mark || "").toUpperCase())}</text>`;
  return { body, defs, focus: [620, 700], tilt: -12, place: { cx: 424, cy: 598, s: 1.12, ty: 10 } };
}

// ─── Apparel (flat-lay) ─────────────────────────────────────────────────────
function garmentDefs(s: RenderSpec) {
  return `
    <linearGradient id="ga-fab" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${shade(s.primary, 0.14)}"/><stop offset=".5" stop-color="${s.primary}"/><stop offset="1" stop-color="${shade(s.primary, -0.14)}"/>
    </linearGradient>`;
}
function folds(color: string) {
  return `<g fill="none" stroke="${shade(color, -0.35)}" stroke-width="3" opacity=".22" stroke-linecap="round">
    <path d="M 300 420 C 320 560 300 700 320 820"/><path d="M 500 440 C 480 560 505 700 488 820"/><path d="M 380 600 C 420 620 450 640 470 700"/>
  </g>`;
}
function chestMark(s: RenderSpec, x = 468, y = 330) {
  return `<g transform="translate(${x} ${y})"><circle r="15" fill="${s.accent}"/><text y="6" text-anchor="middle" ${FONT} font-weight="800" font-size="17" fill="${isLight(s.accent) ? "#0a3129" : "#f7f5ee"}">${initial(s.mark)}</text></g>`;
}

function tee(s: RenderSpec, polo = false): Drawn {
  const path = `M 332 170 Q 400 ${polo ? 200 : 222} 468 170 L 566 196 L 706 300 L 648 400 L 588 356 L 594 858 Q 400 878 206 858 L 212 356 L 152 400 L 94 300 L 234 196 Z`;
  const collar = polo
    ? `<path d="M 332 170 L 400 250 L 360 290 L 300 196 Z" fill="${shade(s.primary, 0.1)}" stroke="${shade(s.primary, -0.25)}" stroke-width="2"/>
       <path d="M 468 170 L 400 250 L 440 290 L 500 196 Z" fill="${shade(s.primary, 0.06)}" stroke="${shade(s.primary, -0.25)}" stroke-width="2"/>
       <rect x="388" y="246" width="24" height="120" rx="3" fill="${shade(s.primary, -0.06)}" stroke="${shade(s.primary, -0.25)}" stroke-width="1.5"/>
       <circle cx="400" cy="282" r="5" fill="${s.secondary}"/><circle cx="400" cy="330" r="5" fill="${s.secondary}"/>
       <path d="M 332 172 L 300 196 M 468 172 L 500 196" stroke="${s.accent}" stroke-width="6"/>`
    : `<path d="M 332 170 Q 400 222 468 170" fill="none" stroke="${s.secondary}" stroke-width="12"/>`;
  const body = `
    <path d="${path}" fill="url(#ga-fab)"/>
    <path d="M 152 400 L 94 300" stroke="${s.accent}" stroke-width="10" transform="translate(6 -4)" opacity=".95"/>
    <path d="M 648 400 L 706 300" stroke="${s.accent}" stroke-width="10" transform="translate(-6 -4)" opacity=".95"/>
    ${folds(s.primary)}
    ${collar}
    <path d="M 210 830 Q 400 852 590 830" stroke="${shade(s.primary, -0.3)}" stroke-width="2" fill="none" opacity=".4" stroke-dasharray="6 6"/>
    ${chestMark(s)}`;
  return { body, defs: garmentDefs(s), focus: [430, 290] };
}

function halfzip(s: RenderSpec): Drawn {
  const path = `M 340 168 L 460 168 L 572 200 C 636 236 676 380 698 600 L 634 614 C 618 500 604 430 588 384 L 592 800 Q 400 818 208 800 L 212 384 C 196 430 182 500 166 614 L 102 600 C 124 380 164 236 228 200 Z`;
  const body = `
    <path d="${path}" fill="url(#ga-fab)"/>
    <path d="M 340 168 L 340 120 L 460 120 L 460 168 Z" fill="${shade(s.primary, -0.08)}"/>
    <path d="M 400 120 L 400 420" stroke="${s.secondary}" stroke-width="7"/>
    <rect x="392" y="400" width="16" height="34" rx="4" fill="${s.accent}"/>
    <path d="M 634 614 L 698 600 M 166 614 L 102 600" stroke="${s.accent}" stroke-width="12"/>
    ${folds(s.primary)}
    ${chestMark(s, 490, 290)}`;
  return { body, defs: garmentDefs(s), focus: [420, 250], place: { cx: 400, cy: 470, s: 1.02 } };
}

function skirt(s: RenderSpec): Drawn {
  let pleats = "";
  for (let i = 0; i < 9; i++) {
    const xt = 280 + i * 30;
    const xb = 170 + i * 57.5;
    pleats += `<path d="M ${xt} 300 L ${xb} 790" stroke="${shade(s.primary, -0.3)}" stroke-width="2.4" opacity=".55"/>`;
  }
  const body = `
    <path d="M 270 300 L 530 300 L 650 790 Q 400 830 150 790 Z" fill="url(#ga-fab)"/>
    ${pleats}
    <rect x="262" y="250" width="276" height="56" rx="6" fill="${shade(s.primary, -0.06)}"/>
    <rect x="262" y="290" width="276" height="6" fill="${s.accent}"/>
    <path d="M 150 790 Q 400 830 650 790" stroke="${s.accent}" stroke-width="8" fill="none"/>
    ${chestMark(s, 490, 360)}`;
  return { body, defs: garmentDefs(s), focus: [430, 330] };
}

function dress(s: RenderSpec): Drawn {
  const body = `
    <path d="M 316 150 C 330 230 360 250 400 250 C 440 250 470 230 484 150 L 520 160 C 516 260 548 340 560 420 L 690 830 Q 400 880 110 830 L 240 420 C 252 340 284 260 280 160 Z" fill="url(#ga-fab)"/>
    <path d="M 240 420 C 330 440 470 440 560 420" stroke="${s.accent}" stroke-width="8" fill="none"/>
    <path d="M 316 150 C 330 230 360 250 400 250 C 440 250 470 230 484 150" stroke="${s.secondary}" stroke-width="8" fill="none"/>
    <path d="M 280 160 C 284 260 252 340 240 420 M 520 160 C 516 260 548 340 560 420" stroke="${s.secondary}" stroke-width="5" fill="none" opacity=".8"/>
    ${folds(s.primary)}
    ${chestMark(s, 450, 330)}`;
  return { body, defs: garmentDefs(s), focus: [420, 360] };
}

function shorts(s: RenderSpec): Drawn {
  const body = `
    <path d="M 230 280 L 570 280 L 640 700 L 440 720 L 400 470 L 360 720 L 160 700 Z" fill="url(#ga-fab)"/>
    <rect x="224" y="236" width="352" height="54" rx="6" fill="${shade(s.primary, -0.07)}"/>
    <path d="M 380 290 L 380 360 M 420 290 L 420 360" stroke="${s.secondary}" stroke-width="5" stroke-linecap="round"/>
    <path d="M 160 700 L 360 720 M 440 720 L 640 700" stroke="${s.accent}" stroke-width="9"/>
    <path d="M 250 330 C 280 420 300 520 310 600 M 550 330 C 520 420 500 520 490 600" stroke="${shade(s.primary, -0.3)}" stroke-width="3" fill="none" opacity=".3"/>
    ${chestMark(s, 540, 640)}`;
  return { body, defs: garmentDefs(s), focus: [480, 600] };
}

function socks(s: RenderSpec): Drawn {
  const one = (dx: number, c: string) => `
    <g transform="translate(${dx} 0)">
      <path d="M 300 160 L 420 160 L 420 600 C 420 640 440 660 480 680 L 560 718 C 610 742 600 820 540 820 L 420 820 C 350 820 300 780 300 700 Z" fill="${c}"/>
      <rect x="300" y="160" width="120" height="70" fill="${shade(c, -0.08)}"/>
      <rect x="300" y="250" width="120" height="12" fill="${s.accent}"/>
      <rect x="300" y="272" width="120" height="6" fill="${s.accent}" opacity=".6"/>
      <path d="M 420 690 C 500 700 560 740 560 820" stroke="${shade(c, -0.25)}" stroke-width="2" fill="none" opacity=".5"/>
    </g>`;
  const body = `<g transform="rotate(-6 360 500)">${one(-150, shade(s.primary, -0.06))}</g><g transform="rotate(4 460 500)">${one(60, s.primary)}</g>`;
  return { body, focus: [470, 700], place: { cx: 400, cy: 490, s: 0.96 } };
}

// ─── Bags ───────────────────────────────────────────────────────────────────
function bag(s: RenderSpec): Drawn {
  const capacity = s.variant || "12";
  const defs = `${soft("bg-body", s.primary, 90)}${soft("bg-side", s.secondary, 90)}`;
  const body = `
    <path d="M 210 330 C 260 330 300 312 400 312 C 500 312 540 330 590 330 C 690 330 720 420 720 520 C 720 620 690 690 590 690 L 210 690 C 110 690 80 620 80 520 C 80 420 110 330 210 330 Z" fill="url(#bg-body)"/>
    <path d="M 210 330 C 110 330 80 420 80 520 C 80 620 110 690 210 690 C 236 600 236 420 210 330 Z" fill="url(#bg-side)"/>
    <path d="M 590 330 C 690 330 720 420 720 520 C 720 620 690 690 590 690 C 564 600 564 420 590 330 Z" fill="url(#bg-side)"/>
    <path d="M 214 346 C 300 330 500 330 586 346" stroke="${shade(s.primary, -0.4)}" stroke-width="4" fill="none" stroke-dasharray="2 5"/>
    <path d="M 226 512 L 574 512" stroke="${shade(s.primary, -0.4)}" stroke-width="3" stroke-dasharray="2 6"/>
    <rect x="232" y="560" width="336" height="18" rx="3" fill="${s.accent}"/>
    <text x="400" y="470" text-anchor="middle" ${FONT} font-weight="800" font-size="54" letter-spacing="10" fill="${isLight(s.primary) ? shade(s.primary, -0.78) : "#f7f5ee"}">${esc((s.mark || "").toUpperCase())}</text>
    <text x="400" y="640" text-anchor="middle" ${FONT} font-weight="600" font-size="18" letter-spacing="8" fill="${isLight(s.primary) ? shade(s.primary, -0.6) : "#f7f5ee"}" opacity=".75">TOUR · ${esc(capacity)}R</text>
    <path d="M 330 318 C 330 230 470 230 470 318" stroke="${shade(s.secondary, -0.25)}" stroke-width="16" fill="none" stroke-linecap="round"/>
    <rect x="352" y="300" width="96" height="26" rx="8" fill="${shade(s.secondary, -0.1)}"/>
    <circle cx="598" cy="352" r="7" fill="${s.accent}"/><circle cx="202" cy="352" r="7" fill="${s.accent}"/>`;
  return { body, defs, focus: [420, 480], tilt: -6 };
}

function backpack(s: RenderSpec): Drawn {
  const defs = `${soft("bp-body", s.primary, 90)}${cyl("bp-grip", shade(s.accent, -0.1), 0.8)}`;
  const body = `
    <rect x="378" y="110" width="44" height="120" rx="9" fill="url(#bp-grip)"/>
    <rect x="372" y="104" width="56" height="20" rx="7" fill="${shade(s.secondary, -0.2)}"/>
    <path d="M 340 236 C 340 170 460 170 460 236" stroke="${shade(s.secondary, -0.3)}" stroke-width="14" fill="none" stroke-linecap="round"/>
    <path d="M 250 300 C 250 236 300 214 400 214 C 500 214 550 236 550 300 L 560 820 C 560 860 530 880 490 880 L 310 880 C 270 880 240 860 240 820 Z" fill="url(#bp-body)"/>
    <path d="M 290 560 L 510 560 L 520 800 C 520 830 500 840 470 840 L 330 840 C 300 840 280 830 280 800 Z" fill="${shade(s.primary, -0.12)}"/>
    <path d="M 292 590 L 508 590" stroke="${s.accent}" stroke-width="6"/>
    <path d="M 270 300 C 300 250 500 250 530 300" stroke="${shade(s.primary, -0.4)}" stroke-width="3" fill="none" stroke-dasharray="2 6"/>
    <text x="400" y="440" text-anchor="middle" ${FONT} font-weight="800" font-size="40" letter-spacing="8" fill="${isLight(s.primary) ? shade(s.primary, -0.78) : "#f7f5ee"}">${esc((s.mark || "").toUpperCase())}</text>
    <rect x="370" y="470" width="60" height="4" fill="${s.accent}"/>
    <circle cx="500" cy="600" r="6" fill="${s.secondary}"/>`;
  return { body, defs, focus: [400, 420], tilt: -8 };
}

// ─── Strings & grips ────────────────────────────────────────────────────────
function stringReel(s: RenderSpec): Drawn {
  let rings = "";
  for (let r = 128; r < 262; r += 6) {
    rings += `<circle cx="400" cy="470" r="${r}" stroke="${r % 12 === 2 ? shade(s.secondary, -0.25) : s.secondary}" stroke-width="5" fill="none" opacity="${0.75 + ((r * 7) % 25) / 100}"/>`;
  }
  const defs = `
    <radialGradient id="sr-fl" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="${shade(s.primary, 0.25)}"/><stop offset="1" stop-color="${shade(s.primary, -0.3)}"/></radialGradient>`;
  const body = `
    <circle cx="400" cy="470" r="300" fill="url(#sr-fl)"/>
    <circle cx="400" cy="470" r="268" fill="${shade(s.primary, -0.35)}"/>
    ${rings}
    <circle cx="400" cy="470" r="122" fill="url(#sr-fl)"/>
    <circle cx="400" cy="470" r="38" fill="${shade(s.primary, -0.45)}"/>
    <text x="400" y="408" text-anchor="middle" ${FONT} font-weight="800" font-size="26" letter-spacing="6" fill="${isLight(s.primary) ? shade(s.primary, -0.8) : "#f7f5ee"}">${esc((s.mark || "").toUpperCase())}</text>
    <text x="400" y="560" text-anchor="middle" ${FONT} font-weight="600" font-size="18" letter-spacing="5" fill="${s.accent}">${esc(s.variant || "1.25")}</text>
    <path d="M 640 600 C 700 680 660 760 600 790 C 560 810 560 860 620 880" stroke="${s.secondary}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <circle cx="400" cy="470" r="300" fill="none" stroke="#fff" stroke-width="3" opacity=".25" pathLength="100" stroke-dasharray="0 55 18 27"/>`;
  return { body, defs, focus: [520, 420], tilt: -14 };
}

function stringSet(s: RenderSpec): Drawn {
  let coil = "";
  for (let i = 0; i < 9; i++)
    coil += `<ellipse cx="${400 + Math.sin(i) * 4}" cy="${520 + Math.cos(i * 1.3) * 3}" rx="${140 - i * 3}" ry="${140 - i * 3}" stroke="${s.secondary}" stroke-width="4" fill="none" opacity=".9"/>`;
  const defs = `${soft("ss-pack", s.primary, 100)}`;
  const body = `
    <rect x="170" y="180" width="460" height="660" rx="16" fill="url(#ss-pack)"/>
    <rect x="170" y="180" width="460" height="96" rx="16" fill="${shade(s.primary, -0.2)}"/>
    <text x="400" y="242" text-anchor="middle" ${FONT} font-weight="800" font-size="40" letter-spacing="10" fill="${isLight(s.primary) ? shade(s.primary, -0.8) : "#f7f5ee"}">${esc((s.mark || "").toUpperCase())}</text>
    <circle cx="400" cy="520" r="170" fill="${shade(s.primary, -0.35)}"/>
    <circle cx="400" cy="520" r="160" fill="${shade(s.primary, 0.55)}" opacity=".25"/>
    ${coil}
    <rect x="210" y="740" width="380" height="8" fill="${s.accent}"/>
    <text x="400" y="800" text-anchor="middle" ${FONT} font-weight="600" font-size="20" letter-spacing="6" fill="${isLight(s.primary) ? shade(s.primary, -0.7) : "#f7f5ee"}">${esc(s.variant || "1.25")} · 12 M SET</text>`;
  return { body, defs, focus: [400, 520], tilt: -8 };
}

function overgrip(s: RenderSpec): Drawn {
  const roll = (x: number, c: string) => `
    <g transform="translate(${x} 0)">
      <rect x="-50" y="260" width="100" height="520" rx="46" fill="${c}"/>
      <g stroke="${shade(c, -0.25)}" stroke-width="3" opacity=".6">${Array.from({ length: 12 }, (_, i) => `<path d="M -48 ${300 + i * 40} L 48 ${276 + i * 40}"/>`).join("")}</g>
      <rect x="-50" y="260" width="100" height="520" rx="46" fill="url(#og-shine)"/>
      <rect x="-50" y="470" width="100" height="70" fill="${s.secondary}"/>
      <text x="0" y="514" text-anchor="middle" ${FONT} font-weight="800" font-size="19" letter-spacing="2" fill="${isLight(s.secondary) ? "#0a3129" : "#f7f5ee"}">${esc((s.mark || "").toUpperCase())}</text>
    </g>`;
  const defs = `<linearGradient id="og-shine" x1="0" x2="1"><stop offset="0" stop-color="#05201a" stop-opacity=".25"/><stop offset=".35" stop-color="#fff" stop-opacity=".32"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#05201a" stop-opacity=".3"/></linearGradient>`;
  const count = Number(s.variant || 3);
  const xs = count >= 3 ? [270, 400, 530] : [340, 460];
  const body = xs.map((x, i) => roll(x, i === 1 ? s.primary : i === 0 ? shade(s.primary, 0.08) : shade(s.primary, -0.06))).join("");
  return { body, defs, focus: [400, 500], tilt: -10 };
}

function replacementGrip(s: RenderSpec): Drawn {
  let perf = "";
  for (let r = 0; r < 14; r++)
    for (let c = 0; c < 3; c++) perf += `<circle cx="${370 + c * 30}" cy="${310 + r * 30}" r="3.5"/>`;
  const defs = `<linearGradient id="rg-shine" x1="0" x2="1"><stop offset="0" stop-color="#05201a" stop-opacity=".3"/><stop offset=".35" stop-color="#fff" stop-opacity=".3"/><stop offset=".65" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#05201a" stop-opacity=".32"/></linearGradient>`;
  const body = `
    <rect x="320" y="240" width="160" height="560" rx="72" fill="${s.primary}"/>
    <g fill="${shade(s.primary, -0.45)}" opacity=".55">${perf}</g>
    <g stroke="${shade(s.primary, -0.3)}" stroke-width="3" opacity=".5">${Array.from({ length: 12 }, (_, i) => `<path d="M 322 ${290 + i * 42} L 478 ${258 + i * 42}"/>`).join("")}</g>
    <rect x="320" y="240" width="160" height="560" rx="72" fill="url(#rg-shine)"/>
    <rect x="320" y="470" width="160" height="90" fill="${s.secondary}"/>
    <rect x="320" y="470" width="160" height="6" fill="${s.accent}"/>
    <text x="400" y="526" text-anchor="middle" ${FONT} font-weight="800" font-size="24" letter-spacing="3" fill="${isLight(s.secondary) ? "#0a3129" : "#f7f5ee"}">${esc((s.mark || "").toUpperCase())}</text>`;
  return { body, defs, focus: [400, 470], tilt: -16 };
}

// ─── Accessories ────────────────────────────────────────────────────────────
function cap(s: RenderSpec): Drawn {
  const defs = `<radialGradient id="cp-crown" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="${shade(s.primary, 0.25)}"/><stop offset=".6" stop-color="${s.primary}"/><stop offset="1" stop-color="${shade(s.primary, -0.3)}"/></radialGradient>`;
  const body = `
    <path d="M 470 600 C 560 600 690 620 720 650 C 730 668 700 680 660 680 L 470 668 Z" fill="${shade(s.primary, -0.18)}"/>
    <path d="M 170 640 C 160 470 260 330 420 330 C 560 330 620 450 600 640 C 470 660 300 660 170 640 Z" fill="url(#cp-crown)"/>
    <path d="M 420 332 C 400 420 400 560 410 650" stroke="${shade(s.primary, -0.3)}" stroke-width="3" fill="none" opacity=".5"/>
    <path d="M 300 360 C 260 440 250 560 262 648" stroke="${shade(s.primary, -0.3)}" stroke-width="3" fill="none" opacity=".4"/>
    <circle cx="420" cy="334" r="12" fill="${shade(s.primary, -0.1)}"/>
    <path d="M 170 640 C 300 660 470 660 600 640" stroke="${s.accent}" stroke-width="10" fill="none"/>
    <g transform="translate(330 500)"><circle r="34" fill="${s.secondary}"/><text y="12" text-anchor="middle" ${FONT} font-weight="800" font-size="34" fill="${isLight(s.secondary) ? "#0a3129" : "#f7f5ee"}">${initial(s.mark)}</text></g>`;
  return { body, defs, focus: [330, 500], tilt: -10 };
}

function band(s: RenderSpec, wide = false): Drawn {
  const rx = wide ? 230 : 170;
  const ry = wide ? 92 : 78;
  const h = wide ? 70 : 140;
  const defs = `${cyl("wb-b", s.primary, 0.9)}
    <linearGradient id="wb-in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(s.primary, -0.5)}"/><stop offset="1" stop-color="${shade(s.primary, -0.2)}"/></linearGradient>`;
  const one = (cx: number, cy: number, fill: string) => `
    <g>
      <path d="M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy} L ${cx + rx} ${cy + h} A ${rx} ${ry} 0 0 1 ${cx - rx} ${cy + h} Z" fill="${fill}"/>
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${shade(s.primary, 0.12)}"/>
      <ellipse cx="${cx}" cy="${cy + 2}" rx="${rx - 18}" ry="${ry - 14}" fill="url(#wb-in)"/>
      <path d="M ${cx - rx + 18} ${cy + 2} A ${rx - 18} ${ry - 14} 0 0 0 ${cx + rx - 18} ${cy + 2}" fill="${shade(s.primary, 0.05)}" opacity=".0"/>
      <path d="M ${cx - rx} ${cy + h * 0.5} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cy + h * 0.5}" stroke="${s.accent}" stroke-width="${wide ? 8 : 12}" fill="none"/>
      <text x="${cx}" y="${cy + ry + h * 0.5 + 10}" text-anchor="middle" ${FONT} font-weight="800" font-size="${wide ? 22 : 26}" letter-spacing="6" fill="${isLight(s.primary) ? shade(s.primary, -0.75) : "#f7f5ee"}">${esc((s.mark || "").toUpperCase())}</text>
    </g>`;
  const body = wide ? one(400, 420, "url(#wb-b)") : one(330, 300, shade(s.primary, -0.08)) + one(450, 540, "url(#wb-b)");
  return { body, defs, focus: [430, 600], tilt: -12 };
}

function dampener(s: RenderSpec): Drawn {
  const body = `
    <g transform="translate(400 480)">
      <path d="M -170 -60 C -170 -140 -90 -170 0 -170 C 90 -170 170 -140 170 -60 L 170 60 C 170 140 90 170 0 170 C -90 170 -170 140 -170 60 Z" fill="${s.primary}"/>
      <path d="M -150 -50 C -150 -120 -80 -150 0 -150 C 80 -150 150 -120 150 -50 L 150 50 C 150 120 80 150 0 150 C -80 150 -150 120 -150 50 Z" fill="${shade(s.primary, 0.15)}"/>
      <rect x="-210" y="-18" width="420" height="36" rx="18" fill="${shade(s.primary, -0.25)}"/>
      <text y="30" text-anchor="middle" ${FONT} font-weight="800" font-size="110" fill="${s.accent}">${initial(s.mark)}</text>
    </g>
    <g transform="translate(560 760) scale(.45)">
      <path d="M -170 -60 C -170 -140 -90 -170 0 -170 C 90 -170 170 -140 170 -60 L 170 60 C 170 140 90 170 0 170 C -90 170 -170 140 -170 60 Z" fill="${s.secondary}"/>
      <rect x="-210" y="-18" width="420" height="36" rx="18" fill="${shade(s.secondary, -0.25)}"/>
    </g>`;
  return { body, focus: [400, 480], tilt: -14 };
}

// ─── Registry ───────────────────────────────────────────────────────────────
const drawers: Record<RenderKind, (s: RenderSpec) => Drawn> = {
  racket: (s) => racket(s),
  "junior-racket": (s) => racket(s, { junior: true }),
  padel,
  "ball-tube": (s) => ballTube(s, 4),
  "padel-balls": (s) => ballTube(s, 3),
  "ball-bucket": ballBucket,
  shoe,
  polo: (s) => tee(s, true),
  tee: (s) => tee(s, false),
  halfzip,
  skirt,
  dress,
  shorts,
  socks,
  bag,
  backpack,
  "string-reel": stringReel,
  "string-set": stringSet,
  overgrip,
  "replacement-grip": replacementGrip,
  cap,
  wristband: (s) => band(s, false),
  headband: (s) => band(s, true),
  dampener,
};

/** Backdrops per view, kept within the store palette. */
function backdrop(view: RenderView, spec: RenderSpec) {
  const base = spec.backdrop || "#ebe6da";
  switch (view) {
    case 2:
      return {
        defs: `<radialGradient id="bd" cx=".5" cy=".42" r=".75"><stop offset="0" stop-color="#2e4f3d"/><stop offset=".65" stop-color="#1a3125"/><stop offset="1" stop-color="#11231a"/></radialGradient>
               <radialGradient id="bd-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#c2d14b" stop-opacity=".3"/><stop offset="1" stop-color="#c2d14b" stop-opacity="0"/></radialGradient>`,
        body: `<rect width="${W}" height="${H}" fill="url(#bd)"/><circle cx="560" cy="300" r="380" fill="url(#bd-glow)"/>
               <path d="M 0 860 L 800 860" stroke="#f4f1ea" stroke-opacity=".14" stroke-width="2"/><path d="M 120 0 L 120 1000" stroke="#f4f1ea" stroke-opacity=".08" stroke-width="2"/>`,
        shadow: "#0a1610",
      };
    case 5:
      // Transparent cut-out for compositing over the dark hero.
      return { defs: "", body: "", shadow: "#08130d" };
    case 4:
      return {
        defs: `<linearGradient id="bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8673f"/><stop offset="1" stop-color="#b4552f"/></linearGradient>
               <filter id="clay" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="7"/><feColorMatrix type="matrix" values="0 0 0 0 .35  0 0 0 0 .14  0 0 0 0 .06  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>`,
        body: `<rect width="${W}" height="${H}" fill="url(#bd)"/><rect width="${W}" height="${H}" fill="#fff" filter="url(#clay)"/>
               <path d="M 0 140 L 800 140" stroke="#f6efe4" stroke-width="22" opacity=".92"/><path d="M 640 0 L 640 1000" stroke="#f6efe4" stroke-width="16" opacity=".9"/>`,
        shadow: "#3a1408",
      };
    default:
      return {
        defs: `<linearGradient id="bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(base, 0.38)}"/><stop offset="1" stop-color="${base}"/></linearGradient>
               <radialGradient id="bd-v" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="${base}" stop-opacity="0"/><stop offset="1" stop-color="${shade(base, -0.18)}" stop-opacity=".55"/></radialGradient>`,
        body: `<rect width="${W}" height="${H}" fill="url(#bd)"/><rect width="${W}" height="${H}" fill="url(#bd-v)"/>`,
        shadow: mix(base, "#16291f", 0.85),
      };
  }
}

/** Render a full product image for the given view (1 = studio, 2 = dark alt, 3 = detail, 4 = on court, 5 = transparent cut-out). */
export function renderProduct(spec: RenderSpec, view: RenderView = 1): string {
  const draw = drawers[spec.kind] ?? drawers.racket;
  const d = draw(spec);
  const bd = backdrop(view, spec);
  const p = d.place;
  const placeT = p ? `translate(${400 + (p.tx ?? 0)} ${500 + (p.ty ?? 0)}) scale(${p.s}) translate(${-p.cx} ${-p.cy})` : "";
  const [fx, fy] = p
    ? [400 + (p.tx ?? 0) + p.s * (d.focus[0] - p.cx), 500 + (p.ty ?? 0) + p.s * (d.focus[1] - p.cy)]
    : d.focus;
  let transform = "";
  if (view === 2 || view === 5) transform = `rotate(${d.tilt ?? -10} 400 500) translate(0 10)`;
  if (view === 3) transform = `translate(400 500) scale(2.3) translate(${-fx} ${-fy})`;
  if (view === 4) transform = `translate(400 520) rotate(${(d.tilt ?? -10) * -0.8}) scale(.86) translate(-400 -500)`;
  const shadowOpacity = view === 5 ? 0.6 : view === 2 ? 0.55 : view === 4 ? 0.45 : 0.2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">
<defs>
  ${bd.defs}
  ${d.defs ?? ""}
  <filter id="drop" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="${view === 4 ? 22 : 10}" dy="${view === 4 ? 26 : 22}" stdDeviation="${view === 4 ? 10 : 16}" flood-color="${bd.shadow}" flood-opacity="${shadowOpacity}"/></filter>
</defs>
${bd.body}
<g transform="${transform}"><g filter="url(#drop)"><g transform="${placeT}">${d.body}</g></g></g>
</svg>`;
}
