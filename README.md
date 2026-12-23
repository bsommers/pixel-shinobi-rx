# Pixel Shinobi Rx

> **Part of the Game Factory ecosystem** — see the [Game Factory Handbook](https://github.com/bsommers/game-factory-handbook) ([this repo's page](https://github.com/bsommers/game-factory-handbook/blob/HEAD/handbook/02-repos/pixel-shinobi-rx.md)) for how this repo fits with the others.

A 2D side-scrolling pixel-art ninja stealth/action platformer. Neo slips through **Level 1-2: Stone Ruins**: mossy terraces,
stairs, spike pits, a flooded crypt crossed on ledges, a drifting spirit wisp and three shadow-ninja guards, then **the barrel tower**:
four storeys of stone, climbed by the stairs in a chimney at alternate ends, while **the Cask Brute** on the top tier rolls iron-banded
sake casks down at you. Casks zig-zag down the tower; hop them (+100) or grab the **mallet** at the tower foot and smash them (+200)
for 10 seconds. Torchlight and a retro HUD (portrait, segmented health, energy, red/blue vials, mallet time, combo, minimap). Clear it and the banner offers **Level 2-1: Japanese Castle**
(Enter or tap): a night-time outdoor stage of mossy ishigaki ramparts, a curved red bridge over a spiked moat, walkable kawara
roofs, torii and paper lanterns under a starry sky with a moonlit keep. After it comes **Level 3-1: Bamboo Forest**: moonlit
bamboo groves, mossy stone terraces, rope walkways over pits of sharpened bamboo, small shrines whose roofs you can stand on, torii and
stone lanterns. Then **Level 4-1: Misty Swamp**: dark water with lily pads, boardwalks on pilings, stepping stones,
sunken ruins, braziers, cattails and weeping willows. The final stage is **Level 5-1: Moonlit Keep**: past two guards to the keep roof,
where **the Iron Oni**, a horned, armoured warlord, locks you into a duel. He telegraphs every move (a red aura and a `!`): a wide cut,
a low dash you jump over (he staggers when he hits the wall, and that's your opening for double damage), a leaping slam whose
shockwaves you jump or dodge on a roof, and a spin if you hit him three times running. At a third of his health two wisps join in. Beat him
and the gate opens on the ending. `?level=level02` through `?level=level05` jumps straight to a stage. Each biome has its own chiptune
theme, and the duel has its own (audio-kit, rendered in the browser; no audio files). Web Canvas2D, no dependencies; `npm run build` makes a single ~290 KB HTML file.

| Keys | Action |
|---|---|
| A D / Arrows | Run |
| Space / W / Up / K | Jump (hold for height) |
| J / X | Katana slash (costs energy); with the mallet, a heavy swing that smashes casks (free) |
| S / Down | Drop through ledges |
| Q / E | Red vial (+2 hp) / blue vial (full energy) |
| R, Esc / P | Restart, pause |
| Enter / tap (after a win) | Next stage |

Stealth: a guard's amber cone is what it sees. Slash an unaware guard from behind for a silent takedown; once alerted it
telegraphs each strike with a `!`. Touch: left half = move stick, hold the right half to slash, JUMP / SLASH / HP / EN buttons.
Design and module contract: `ARCHITECTURE.md`.

## Tooling

Scaffolded by `game-factory new --web`. `npm start` serves the game (port 4781), `npm test` runs the suites.
`npm run plan` then `npm run tracker` opens the swarm tracker (port 4780).

- Kits: art,character. Catalogue and API: `docs/KITS.md`. Reuse a kit before writing a new system.
- Not sure what exists? `../../game-factory/bin/factory guide route "<goal>" --json` ranks skills, capabilities, kits and assets. `AGENTS.md` has the full loop.

## Third-party assets

- HUD font "Shinobi Pixel" is a modified (ASCII subset, renamed) version of [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P), Copyright 2012 The Press Start 2P Project Authors, licensed under the SIL Open Font License 1.1: see `assets/fonts/OFL.txt`. The OFL covers the font only; the rest of the game is Apache-2.0.
