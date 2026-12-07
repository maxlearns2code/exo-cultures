# 👾 LOST SIGNAL — Intergalactic Worlds Expo 2026

> **Interactive Arcade Cabinet & Web Platform for Raspberry Pi 400 + 8BitDo Arcade Stick + 14" CRT TV**  
> **Exhibition Context:** Earth Pavilion — Hyper Island Campus, Week 51, December 2026  
> **Team Creators:** Maxime, Martin, Aisah, Mana  
> **Framework:** Next.js 15 (App Router, React 19, TypeScript, Three.js, Tailwind CSS)  
> **GitHub Repository:** [https://github.com/maxlearns2code/exo-cultures](https://github.com/maxlearns2code/exo-cultures.git)  
> **Live Exhibition URL:** [https://play-lost-signal.vercel.app](https://play-lost-signal.vercel.app)  

---

## 🌌 The Story & Concept

Instead of fragmenting our group pavilion into four disconnected mini-demos, our team **merged four speculative worlds into one unified rescue story**:

- **Day 3 → Day 61:** Twin explorers **Kai and Leo** venture into a pulsing tower inside a breathing mycelium forest. By Day 57, the walls whisper their names—and on **Day 61**, their vital signs vanish.
- **Day 409 — The Signal:** 348 days later, a fading transmission calls out to their father (*"...dad? please, come and get us—"*).
- **Into the Dark:** He lands on **Planet Ørgäæ** with a photonic LiDAR scanner to trace their 6 recordings through toxic green air, tall stalkers, and folded light—uncovering whether the signal was ever truly theirs.

### Four Worlds Merged Into One Game

| Creator | Original Concept | Contribution in Game |
| :--- | :--- | :--- |
| **Aisah** | *Cutting Exchange* | Mycelium consciousness, viral spore clouds, chasm virus, and alien anatomy |
| **Mana** | *NewLife // Anti-Digital Society* | Tactile, hands-on 14" CRT arcade philosophy over digital screens |
| **Martin** | *Ørgäæ* | Real-time 220,000-point Three.js LiDAR engine, cave map, and healing flowers |
| **Maxime** | *Chromatic Symbiosis* | Father-and-twins rescue narrative, light-wave portal, 8BitDo engine & CRT launcher |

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

### 📺 Exhibition Setup (The Investigation Desk)
- **Physical Scenography:** A warm wooden investigation desk under a study lamp, surrounded by an evidence wall of star charts, `MISSING` posters, `TOP SECRET` clippings, red yarn, field maps, headphones, a magnifying glass, and a `"PLAY ME"` QR card.
- **Controls & Display:** Exhibition monitor paired with an **8BitDo Arcade Stick** and an idle broken-glass attract flash to draw in passersby.
- **Offline Reliability:** Pre-decoded local Web Audio `AudioBuffer` SFX/ambience and procedural Three.js point clouds for zero-latency offline gallery operation.
