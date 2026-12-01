# Survive.io

A fast-paced top-down survival roguelite inspired by **Survivor.io**.

Survive timed stages, collect XP, level up, unlock **Active Skills** + **Passive Skills**, and **evolve** them using real combinations from the original game!

## Features (v0.3)

- **Main Menu** + Stage Select
- **7 Stages** (8-min and 15-min rounds)
- **Pause** (ESC)
- **Active Skills** (weapons) + **Passive Skills**
- Real **EVO recipes** (need specific Passive + maxed Active)
- Auto-attack combat
- Enemy variety (normal / fast / tank / spitter)
- Level-up choice system
- Weapon + Passive slots HUD

### Active Skills & Evolutions

| Active Skill       | Required Passive     | Evolution              |
|--------------------|----------------------|------------------------|
| Kunai              | -                    | Spirit Shuriken        |
| Pistol             | -                    | Dual SMGs              |
| Boomerang          | Hi-Power Magnet      | Magnetic Rebounder     |
| Lightning Emitter  | Energy Cube          | Supercell              |
| Guardian           | Exo-Bracer           | Defender               |
| Forcefield         | Energy Drink         | Force Barrier          |
| Molotov            | Oil Bond             | Fuel Barrel            |
| RPG                | HE Fuel              | Sharkmaw Gun           |
| Soccer Ball        | Sports Shoes         | Quantum Ball           |
| Laser Launcher     | Energy Cube          | Death Ray              |

**Important:** Some Evolutions only appear after you pick the matching Passive and fully level the Active to 5.

### Passive Skills
- Hi-Power Magnet
- Energy Cube
- Exo-Bracer
- Energy Drink
- Oil Bond
- HE Fuel
- Sports Shoes
- Ammo Thruster
- Fitness Guide
- Range Booster

## How to Play
1. Open `index.html`
2. Pick a stage (or hit Play)
3. Move with **WASD / Arrows**
4. Weapons auto-fire
5. Collect XP orbs → Level up → Choose Active or Passive
6. Max an Active (Lv.5) + get its required Passive → **EVO** appears
7. Survive until the timer ends!

## Controls
| Key | Action |
|-----|--------|
| WASD / Arrows | Move |
| ESC | Pause |

## Tech
Pure HTML5 Canvas + Vanilla JS (no dependencies)

## Roadmap
- [x] Active / Passive system
- [x] Real EVO recipes
- [x] Stages + Pause + Menus
- [ ] Pre-battle equipment screen
- [ ] Bosses
- [ ] Sound & music
- [ ] Mobile controls
- [ ] More polish & characters

## Play
```bash
npx serve .
```
or just open `index.html`.

---
Inspired by Survivor.io
