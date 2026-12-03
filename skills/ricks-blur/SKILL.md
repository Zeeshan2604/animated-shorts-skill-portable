---
name: ricks-blur
description: Apply Rick's Clips measured depth-of-field (thin-lens background blur, near-foreground bleed) and motion/transition blur rules to Three.js / AnimatedShortsKit videos. Use when configuring camera DOF, foreground framing blur, whip-pan directional blur, or auditing shot focus.
---

# Rick's Clips Blur & Depth-of-Field Skill

Measured from 20 reference shorts (539 sampled frames, ESF edge-spread fits) and verified against the 6 shorts in `reference_shorts/shorts/`.

## 1. Core Rule: Blur Is Deliberate, Never Always-On
- **Screen-time budget**: Background DOF is **ON in ~25–35% of screen time**, and **OFF (`cInf = 0`)** in establishing shots, wide shots (`WS`/`EWS`), and most full shots (`FS`).
- **Sharp baseline**: Crisp reference lines sit at `σ_720 = 0.30–0.37 px`. When DOF is OFF, the entire frame stays razor-sharp.
- **No mid-shot focus pulls**: Never rack focus back and forth inside a static shot. Switch DOF at cuts, or smoothly ramp `cInf` across a camera dolly/arc move.

## 2. Measured Blur Numbers (`@1080×1920` output)

Convert measured 720p Gaussian `σ_720` to thin-lens circle-of-confusion radius at infinity (`cInf`, in 1080p px):
`R_1080 ≈ 3 × σ_720` (since a uniform disc has `σ = R / 2` and `1080 / 720 = 1.5`).

| Shot Type | Share w/ DOF ON | Measured `σ_720` | Recommended `cInf` (`@1080p`) | Notes |
|---|---|---|---|---|
| **ECU / Hero Insert** | ~46% | `2.8 – 5.3 px` | **`12 – 16 px`** | Strong subject isolation on props, cans, signs, tools |
| **CU** | ~42% | `4.2 px` (IQR `2.8–4.4`) | **`12 – 14 px`** | Focus locked to character eyes |
| **MS** | ~21–29% | `4.0 px` (IQR `1.9–4.9`) | **`10 – 13 px`** | Intimate dialogue / reaction beats |
| **FS (chosen beats)** | ~18% | `2.7 px` (IQR `2.0–3.4`) | **`0 px` default (`8 px` if on)** | Off by default; enable (`dof: 8`) only when framing past a foreground prop or isolating a hero |
| **WS / EWS / Establishing** | rare | `1.9 px` | **`0 px`** | Keep world, sky, mountains, and camp/street sharp |

## 3. Thin-Lens Formula & Near-Foreground Framing Blur

```glsl
float coc = cInf * (1.0 - focus / max(depth, 1e-3));
if (coc < 0.0) coc *= nearScale; // nearScale = 1.35
coc = clamp(coc, -maxCoC, maxCoC); // maxCoC = 24.0 px @1080p
```

- **Focus plane (`focus`)**: View-axis distance (metres, NOT Euclidean) to the subject's eyes or hero prop.
- **Distance saturation**: Background blur approaches `cInf` by `~3 × focus`. A near wall 1 m behind a character blurs subtly; distant trees/mountains/sky hit full `cInf`.
- **Foreground framing (~20% of frames, 38% of CU/MS)**:
  - Place a framing prop (cat, crate edge, fence post, bush, lantern, character shoulder) at **`0.3 – 0.5 × focus`**, covering **10–25% of a frame edge**.
  - Measured foreground blur: `σ_720 = 3.7 – 7.8 px` -> **`15 – 24 px` radius @ 1080p** (`nearScale = 1.35`, `maxCoC = 24`).
  - **Two-pass gather requirement**:
    1. **Pass 1 (far/subject gather)**: Clamp background sample radius (`if (ds > d0) rs = min(rs, r0)`) so blurry backgrounds **never bleed over** a sharp foreground character's crisp ink outline.
    2. **Pass 2 (near-foreground bleed)**: Gather samples closer than `d0 * 0.97` so blurred near-foreground objects **softly feather over** the sharper ground/subject edge behind them (matching Rick's Clips foreground depth).

## 4. Motion & Transition Blurs
- **Whip-pan directional blur**: Used on fast whip pans (`7–25 f` duration, `45–93 px/f`), peaking at `blur = 9–16 px @1080p` (`sin²(πu)` envelope) along the pan vector. Never apply motion blur during normal holds or slow dollies.
- **Snap-zoom / transition blur**: Rare `0.3–1.0 s` whole-frame soft/radial blur (`σ_720 = 3.6–5.0 px`) directly leading into or out of a dramatic cut.

## 5. How to Use in `AnimatedShortsKit` (`takes.ts`)
- By default (`camera.ts`), `ECU: 15`, `CU: 13`, `MCU: 12`, `MS: 10`, `FS: 0`, `WS: 0`, `EWS: 0` (scaled automatically by `size.height / 1920` so `540×960` Preview matches `1080×1920` Video).
- Override per keyframe in `takes.ts` via `{dof: 0}` (force all-sharp) or `{dof: 14}` (strong background isolation on a prop/character beat) or `{dof: 8}` on a foreground-framed `FS`.
- `RcPost` in `studio/src/engine/look/rc.tsx` automatically renders the depth pre-pass, 2-pass thin-lens DOF gather (in linear HDR before bloom & grade), and directional whip motion blur from `camAt(rt)`.

