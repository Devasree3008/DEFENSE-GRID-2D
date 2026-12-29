# DEFENSE GRID

A browser-based 2D sci-fi strategy & tower-defense game built with HTML5 Canvas, CSS3, and vanilla JavaScript.

## Running Locally

Start any static HTTP server in the project directory, for example:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## How to Play

1. **Select & Link Nodes**: Click a defense node around the central reactor, then click another node to form an energy beam (`40` energy). Connected nodes automatically fire at nearby enemies and form protective perimeter zones.
2. **Manage Energy**: Disconnecting a node refunds `50%` (`20` energy). Energy regenerates over time based on the selected difficulty.
3. **Environmental Switches**: Click `SW-01` or `SW-02` (or press `1` / `2`) to project a temporary 8-second energy barrier arc that damages incoming enemies.
4. **Survive Waves**: Defend the central reactor until the survival timer completes (`60s` in Sector 01, `75s` in Sector 02). Every 3rd wave spawns an armored Boss.

## Controls & Shortcuts

- **Left-Click Node**: Select / Connect to another node
- **Right-Click Node** (or `X`): Disconnect all links on the node (refunds energy)
- **`E`**: Toggle power on the selected node
- **`1` / `2`**: Activate environmental barrier switch `SW-01` / `SW-02`
- **`P`**: Pause / Resume mission
- **`Esc`**: Deselect current node
- **`R`**: Quick restart after Victory or Defeat
