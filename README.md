# Ashbury House

An original browser survival-horror prototype inspired by the core MVP loop described in the prompt: stealth, exploration, sound-based AI, one-item inventory, puzzle locks, hiding spots, five-day fail state, and a front-door escape route.

This project intentionally does not include the original *Granny* name, assets, characters, audio, or branding. Treat it as a greybox MVP you can reskin into your own game.

## Play In Browser

The fastest way to play is the browser MVP:

```bash
npm install
npm run dev
```

Then open `http://127.0.0.1:5173/`.

This version uses Three.js and runs as a normal web game. No Unity install is required.

Current browser build includes the polished `Ashbury House` pass: story intro, objective tracker, case journal, collectible notes, procedural materials, fog, bloom, film grain, flashlight, flickering lights, dust, procedural audio cues, Warden AI, and mobile-safe HUD layout.

## Open In Unity

1. Install Unity 6 or newer through Unity Hub.
2. Add this folder as a Unity project: `/Users/anamay/Desktop/Projects/granny`.
3. Open the project and let packages restore.
4. In the Unity menu, run `Tools > Survival House MVP > Build Greybox Scene`.
5. Press Play.

## Controls

- `WASD`: move
- `Mouse`: look
- `Left Shift`: run
- `Left Ctrl` or `C`: crouch
- `E`: interact
- `Q`: drop held item
- `F`: flashlight
- `P`: toggle Practice Mode
- `J`: case journal
- `Esc`: pause/unlock cursor

## Production Assets

See [docs/ASSET_SOURCES.md](/Users/anamay/Desktop/Projects/granny/docs/ASSET_SOURCES.md) for researched CC0-friendly texture, model, and audio sources.

## MVP Systems Included

- First-person player controller with walking, running, crouching, interaction, and flashlight.
- Single-slot inventory.
- Noise system for running, dropped items, creaky boards, and puzzle actions.
- Granny-style antagonist AI with patrol, investigate, chase, search, catch, and practice-mode disabled states.
- Sight detection using angle, distance, and line of sight.
- Hiding spots with enter/exit behavior and catch risk if the antagonist sees the player enter.
- Five-day/life loop, reset-on-caught, and game-over state.
- Front-door route requiring padlock key, hammer, and pliers before escape.
- Randomized item spawns for key tools.
- Basic HUD prompts and status text.

## Current Prototype Shape

The scene builder creates a multi-room greybox house with bedroom, hallway, kitchen, basement, attic, hidden passage, locked front door obstacles, item spawns, hiding spots, creaky boards, player, UI, and an AI agent.

The geometry is intentionally plain so the mechanics are easy to test before art, audio, and level-design polish.
