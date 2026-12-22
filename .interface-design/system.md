# RUSTDROID landing — design system

Substrate: **dark tactical telemetry** (one committed substrate, no light mode).
Style references: `industrial-brutalism` + `RUSTDROID` HUD art already shipped in the app.

## Type

- Display + text: **Space Grotesk Variable** (local woff2, OFL 1.1). Weights 300–700.
- Telemetry / labels / code: **JetBrains Mono Variable** (local woff2, OFL 1.1).
- Scale (fluid, clamp): 11 / 12 / 13 mono micro, 14 body-s, 16 body, 20 lead,
  32 h3, clamp(40, 5vw, 64) h2, clamp(56, 9vw, 132) hero.
- Uppercase structural headings, tracking -0.03em, line-height 0.9–1.0.
- Mono metadata: uppercase, tracking 0.08em, line-height 1.4.

## Color (semantic tokens)

| token | value | use |
|---|---|---|
| surface-0 | #08090C | page canvas |
| surface-1 | #0E1116 | raised band / header |
| surface-2 | #14171F | inset panel / tab idle |
| hairline | #262A33 | 1px rules, frames |
| hairline-strong | #343946 | emphasis rules, focus-adjacent |
| text | #F3F1EA | primary |
| muted | #9AA0AA | secondary, labels |
| accent | #FF5B1F | signal, CTA, active |
| accent-2 | #FF7A45 | hover, glow |
| on-accent | #0B0603 | text on orange |
| focus | #FFD166 | focus-visible ring |

Contrast checked: text/graphite ≈ 16:1, muted/graphite ≈ 6.7:1, accent/graphite ≈ 5.6:1,
on-accent/accent ≈ 7:1. Status is always text + shape, never color alone.

## Grid & density

- 4/8 base: inner steps 4px, section rhythm 8px (section padding 96/128 desktop, 56/64 mobile).
- Max width 1440, content rail 1240, 24px gutters mobile / 40px desktop.
- Density profile: **regular** (data-dense HUD but readable marketing rhythm).
- Geometry: `border-radius: 0`. Corners 90° or a 45° `clip-path` cut on accent / frame elements.
- Structure: hairline rules and registration crosses instead of cards and shadows.
- Textures: scanlines + film grain at opacity 0.03, `pointer-events: none`, never over copy.

## Motion

- Springs/expressive easings: `cubic-bezier(.22,1,.36,1)` for reveals, 180–520ms.
- Only `transform` / `opacity` / `clip-path` animate. No `transition: all`, no `ease-in`.
- Hero WebGL2 scene: DPR ≤ 1.5, paused when hidden or offscreen, pointer parallax.
- `prefers-reduced-motion: reduce`: no marquee, no infinite loops, WebGL scene renders one
  static frame, reveals become instant, magnetic buttons disabled.
