# Rick's Clips Blur & Depth-of-Field Reference (`AnimatedShortsKit`)

See also the global skill at `C:\Users\SHAIKH\.gemini\config\skills\ricks-blur\SKILL.md`.

## Measured Reference Values (`@1080×1920`)
- **Establishing / Wide (`WS`, `EWS`, most `FS`)**: `dof = 0` (everything crisp).
- **Medium Shot (`MS`)**: `cInf = 10–13 px` (`σ_720 ≈ 4.0 px`).
- **Medium Close-Up (`MCU`)**: `cInf = 12–14 px`.
- **Close-Up (`CU`) & Hero Prop Inserts**: `cInf = 12–16 px` (`σ_720 ≈ 4.2–5.3 px`).
- **Foreground Framing Props** (`0.3–0.5 × focus` distance, 10–25% of edge): `nearScale = 1.35`, `maxCoC = 24 px` (`σ_720 ≈ 3.7–7.8 px`) with near-foreground bleed over sharper ground/legs behind.
- **Whip-pan directional blur**: `9–16 px` along pan direction during `move: 'whip'`.

## Usage in `takes.ts`
- `camera.ts` sets `DOF = {ECU: 15, CU: 13, MCU: 12, MS: 10, FS: 0, WS: 0, EWS: 0}`.
- Pass `{dof: 0}` on a `MS`/`CU` key to keep the background sharp, or `{dof: 8}` on an `FS` key to softly blur distant scenery/mountains behind a foreground-framed subject.

