# 👾 LOST SIGNAL — Intergalactic Worlds Expo 2026

> **Interactive Arcade Cabinet & Web Platform for Raspberry Pi 400 + 8BitDo Arcade Stick + 14" CRT TV**  
> **Exhibition Context:** Earth Pavilion — Hyper Island Campus, Week 51, December 2026  
> **Team Creators:** Maxime Dewynter, Martin, Aisah, Mana  
> **Framework:** Next.js 15 (App Router, React 19, TypeScript, Three.js, Tailwind CSS)  
> **GitHub Repository:** [https://github.com/maxlearns2code/exo-cultures](https://github.com/maxlearns2code/exo-cultures.git)  
> **Live Exhibition URL:** [https://play-lost-signal.vercel.app](https://play-lost-signal.vercel.app)  

---

## 🌌 The Story & Concept

Instead of fragmenting our group pavilion into four disconnected mini-demos, our team **merged four speculative worlds into one unified rescue story**:

- **Day 409 — The Transmission:** A father receives a fading radio signal from his twin sons, **Kai and Leo**, who ventured into a pulsing subterranean tower on **Planet Ørgäæ**.
- **The Infected Dark:** An invasive viral spore cloud poisons the air beneath the surface and drives native beings to hunt any sound or scanner beam.
- **See Only What You Scan:** Armed with a photonic LiDAR scanner, he must map the pitch-black abyss, recover his sons' recordings and the cure, and escape.

### Four Worlds Merged Into One Game

| Creator | Original Concept | Contribution in Game |
| :--- | :--- | :--- |
| **Aisah** | *Cutting Exchange* | Mycelium consciousness, viral spore clouds, chasm virus, and alien anatomy |
| **Mana** | *NewLife // Anti-Digital Society* | Tactile, hands-on 14" CRT arcade philosophy over digital screens |
| **Martin** | *Ørgäæ* | Real-time 220,000-point Three.js LiDAR engine, cave map, and healing flowers |
| **Maxime Dewynter** | *Chromatic Symbiosis* | Father-and-twins rescue narrative, light-wave portal, 8BitDo engine & CRT launcher |

---

## 🎮 Two Playable Chapters

### 1. LOST SIGNAL — *Chapter 1: Landing* (Main Feature)
- **Surface Arrival (2D):** Your spaceship glides in diagonally onto Planet Ørgäæ; step out onto two-layer foreground grass, cross the chasm where the virus rises, and open pyramid log boxes.
- **Inside the Tower (2D Monochrome Stealth):** Map pitch-black rooms with your handheld **LiDAR scanner** and **360° sonar pulse**, collect all **6 audio recordings**, hide in dark alcoves, solve the lever sequence, and step through the folded light portal.

### 2. EXPEDITION — *v1.0 Archive* (Accessible via `THE CONCEPT` Dossier)
A 3-stage playable archive of our first prototype:
1. **Stage 1 — 2D Surface:** Land on Ørgäæ and trek east to the mountain cave (or board your ship early).
2. **Stage 2 — 3D Dark Cave:** Spray persistent white LiDAR dots onto pitch-black walls, eliminate patrolling aliens with your photonic beam, lock the heavy main door, recover the cure from the locker, and reach the glowing **exit bulkhead door** before the **5:00** infection timer runs out.
3. **Stage 3 — Return & Liftoff:** Escape back to the surface, run west to your spaceship, and launch off the planet.

---

## 🕹️ Controls (8BitDo Arcade Stick & Keyboard / Mouse)

### Main Menu & Concept Modal
| Action | 8BitDo Arcade Stick | Keyboard |
| :--- | :--- | :--- |
| **Navigate / Switch Tabs** | Joystick | `Arrow Keys` |
| **Select / Activate** | `A` | `Enter` / `Space` |
| **Open Concept Dossier** | `Y` | `Y` |
| **Close Concept Dossier** | `B` / `Start` / `Select` | `Esc` |
| **Exit Active Game** | `Select + Start` (instant) | `Esc` |
| **Toggle Fullscreen** | `LT` (hidden shortcut) | Browser fullscreen |

### In-Game Controls
- **LOST SIGNAL:** `Stick` move • `A` jump • `Hold X / RT` scan • `Y` pulse • `B` use / hide • `LB / RB` respawn • `Select + Start` exit *(Keyboard: `A/D`, `W/Space`, `Hold F / Mouse`, `Q`, `E`, `R`, `Esc`)*.
- **EXPEDITION (3D Cave):** `Stick` move / turn • `A` paint scan • `B` use / lock • `B + Stick` look up / down • `Select + Start` exit *(Keyboard/Mouse: `WASD / Arrows`, `Click / Space`, `E`, `Shift` sprint, `Esc`)*.

---

## 🚀 Getting Started

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Build for production / exhibition kiosk
pnpm build
pnpm start
```

### 📺 Exhibition Mode (Raspberry Pi 400 + Recalbox RGB Dual)
- **Display Output:** Native 15kHz analog RGB via SCART to a 14" CRT TV in 4:3 framing.
- **Physical Scenography:** Black bedrock and preserved moss podium, ribbed conduit umbilicals, cold UV monitor backlight, warm amber stick downlight, and an idle broken-glass attract flash.
- **Offline Reliability:** Pre-decoded local Web Audio `AudioBuffer` SFX/ambience and procedural Three.js point clouds for zero-latency offline gallery operation.
