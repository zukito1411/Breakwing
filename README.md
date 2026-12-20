# Breakwing

[Play in your browser](https://zukito1411.github.io/Breakwing/) · [Download for Android](https://zukiaoki.itch.io/breakwing)

Breakwing is a 3D space shooter. Fly a fighter or a mech in **The Pelagic Front**, survive Endless Mode, or take on the Boss Rush. Co-op supports Same Wi-Fi play, Online Co-op, and a shared screen.

Open the Command Deck for your profile, achievements, missions, hangar, Codex, and Almanac. Leaderboards are available directly from the title screen.

Enemy wings bank across the screen and set up timed crossfire. The lead fighter glows gold as it prepares the volley. Destroy it to break the attack.

## Signed Android APK releases

Game updates pushed to `main` publish a production-signed Android APK and preserve previously published releases. Changes limited to documentation or review captures skip the APK release and Pages deployment. Both workflows can also be run manually. See [Android release setup](docs/android-release-setup.md) for signing and update requirements.

## Getting Started

### Prerequisites
- Node.js 22 with npm

### Installation

```bash
npm ci
```

### Development

```bash
npm run dev
```

Opens the game at `http://localhost:5173`

### Build for Production

```bash
npm run build
```

Output goes to the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

## Flight guide

Third Person is the default for new players. Choose Portrait, Landscape (side view) or Third Person on the launch screen. Your camera choice is remembered on this device. If your browser blocks automatic rotation, turn the phone to landscape for Third Person.

- Flight School runs before Stage 1. Skipping dismisses the first-run prompt permanently. Start Tutorial in Flight Setup replays the full course.
- **Test flight** starts a 45-second practice run with the ship or model on display and the selected camera. You can preview locked units in the Hangar without equipping them. Trials give no rewards and return to the screen where you started.
- Use **Change ship** to choose your loadout before starting. The opening carrier briefing keeps that choice. At a later carrier stop you can refit an unlocked Gundam.
- Epyon, Strike Freedom and Infinite Justice have a second action. Hold Special for three seconds to trigger it. Use a short press for the primary action.
- Clear the campaign to open Endless and Boss Rush. Existing unlocks carry over. Accumulate 5 million Endless points to open God Gundam, then earn 1 million shared Gundam points for Spiegel and 5 million for the remaining models.
- Boss Practice in Flight Setup lets you replay a cleared boss without ranks or rewards. After campaign victory, Select Stage includes Stage 1 and replaces the separate restart shortcut.
- Controls & comfort has separate switches for hit and charged skill vibration on supported devices. Hits are enabled by default. Turn either switch on to preview its pulse. Stick sensitivity also adjusts third-person drag steering.
- Track a mission in Missions to see the goal in the pause menu. The size slider changes the visual model. Damage and pickup reach stay the same.
- In Shared Screen select either pilot card to change ships. If a network guest disconnects during a game, updated relays reserve the seat for 20 seconds. The host can continue alone.

## Offline play

In a supported browser, open Settings and select **Save for offline play**. Leave the tab open until **Offline ready** appears. Recheck this after an update. Quota limits and clearing browser storage can remove files. The Android build checks available space and offers a Wi-Fi-only option before downloading missing packs.

## Controls

- **Keyboard** — Arrow keys or WASD to fly, Space by default for your special, and Esc to pause. In Shared Screen, Pilot 1 uses WASD and the configured special key. Pilot 2 uses the arrow keys and Shift.
- **Touch or mouse** — Drag or point to steer. Use the HUD buttons for your special and pause.
- **Controller** — Use the left stick or D-pad to fly and navigate menus, A / Cross to confirm, B / Circle to go back, Menu / Options to pause or resume, and RB / R1 or RT / R2 for your special. Shared Screen supports two controllers, one per pilot.

## License

MIT

## Author

nbernardo1411
