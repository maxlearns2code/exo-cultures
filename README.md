# 👾 LOST SIGNAL — Intergalactic Worlds Expo 2026

> **Interactive Arcade Exhibition & Web Platform for 32" Philips PFL TV + 14" CRT + 8BitDo Arcade Stick**  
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
| **Aisah** | *Cutting Exchange* | All **LOST SIGNAL** game assets, mycelium consciousness, viral spore clouds, chasm virus, and alien anatomy |
| **Mana** | *NewLife // Anti-Digital Society* | Detective evidence board behind the screens, physical clues on the table, and tactile anti-digital direction |
| **Martin** | *Ørgäæ* | TouchDesigner virus creation & retro-projected visuals (14" CRT), audio files & fonts, 3D Three.js LiDAR engine, cave map, and healing flowers |
| **Maxime** | *Chromatic Symbiosis* | Full hardware installation & configuration, coding & website, 8BitDo engine, and unified launcher |

---

## 🎮 Two Playable Chapters

### 1. LOST SIGNAL — *Chapter 1: Landing* (Main Feature)
- **Surface Arrival (2D):** Your spaceship glides in diagonally onto Planet Ørgäæ; step out onto two-layer foreground grass, cross the chasm where the virus rises, and open pyramid log boxes.
- **Inside the Tower (2D Monochrome Stealth):** Map pitch-black rooms with your handheld **LiDAR scanner** and **360° sonar pulse**, collect all **6 audio recordings**, hide in dark alcoves, solve the lever sequence, and step through the folded light portal.

### 2. EXPEDITION — *v1.0 Archive* (Accessible via `THE CONCEPT` Dossier or `/game`)
A 3-stage playable archive of our first prototype, driven by `intro2dContent.json` and `lidar3dContent.json`:
1. **Stage 1 — 2D Surface:** Land on Planet Ørgäæ and trek east past the **containment warning board** toward the mountain cave entrance—or return to your spaceship early to abandon the planet (`"YOU SURVIVED. THE PLANET DIDN'T."`).
2. **Stage 2 — 3D Dark Cave:** Tap to spray persistent white LiDAR dots onto pitch-black walls and burn/dissolve infected aliens with white photonic light, lock the heavy main door to trap the virus, open the locker to recover the cure alongside three pressed leaves and a warning letter from twin sons **Kai & Leo** (*"The signal from the other side isn't us"*), and reach the **exit door** before the **3:00** virus timer blurs your vision and runs out.
3. **Stage 3 — Return & Liftoff:** Escape back to the surface, run west to your spaceship to cure yourself, and read the boys' final letter before liftoff.

---

## 🕹️ Controls (8BitDo Arcade Stick & Keyboard / Mouse)

### Main Menu & Concept Modal
| Action | 8BitDo Arcade Stick | Keyboard |
| :--- | :--- | :--- |
| **Navigate / Switch Tabs** | Joystick | `Arrow Keys` / `Tab` |
| **Select / Activate** | `A` | `Enter` / `Space` |
| **Open Concept Dossier** | `Y` | `Y` |
| **Close Concept Dossier** | `B` / `Start` / `Select` | `Esc` |
| **Exit Active Game** | `Select + Start` (instant) | `Esc` |
| **Toggle Fullscreen** | `LT` (hidden shortcut) | Browser fullscreen |

### In-Game Controls
- **LOST SIGNAL:** `Stick` move • `A` jump • `Hold X / RT` scan • `Y` pulse • `B` use / hide • `LB / RB` respawn • `Select + Start` exit *(Keyboard: `A/D`, `W/Space`, `Hold F / Mouse`, `Q`, `E`, `R`, `Esc`)*.
- **EXPEDITION (3D Cave):** `Stick` move / turn • `Tap A` paint LiDAR & burn aliens • `B` use / lock • `B + Stick` look up / down • `Select + Start` exit *(Keyboard/Mouse: `WASD / Arrows`, `Tap Click / Space`, `E`, `M` map, `Shift` sprint, `Esc`)*.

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
- **Physical Scenography (Mana):** A detective evidence board behind the screens (star charts, `MISSING` posters, `TOP SECRET` clippings, red yarn) and a warm wooden investigation desk under a study lamp with physical clues, field maps, headphones, a magnifying glass, and a `"PLAY ME"` QR card.
- **Dual Displays & Visuals:** An old **32" Philips PFL TV** runs the playable game (**LOST SIGNAL** & **EXPEDITION**) paired with an **8BitDo Arcade Stick**, while a small **14" CRT** displays **Martin**'s **TouchDesigner virus creation** alongside **retro-projected visuals**.
- **Hardware, Code & Offline Reliability (Maxime):** Full hardware installation & configuration, website/hub coding, pre-decoded local Web Audio `AudioBuffer` SFX/ambience, and procedural Three.js point clouds for zero-latency offline gallery operation.

---

## ♿ Accessibility
- **Landmarks & Headings:** `<main>` safe-zone container, `<nav aria-label="Main menu">`, and screen-reader-only `<h1>` headings on the main hub, **LOST SIGNAL**, and **EXPEDITION** (`/game`).
- **Keyboard & Focus Management:** `Tab` / `Shift+Tab` navigation with `focus-visible` rings on buttons, tabs, and the **LOST SIGNAL** canvas; `Tab` stays synced with menu selection and is trapped inside the **Concept Dossier** modal while open, restoring focus to `"THE CONCEPT"` on close.
- **ARIA & Canvas Labels:** `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, and `role="tablist"` / `role="tab"` / `role="tabpanel"` on the Concept Dossier; dialog ARIA on **EXPEDITION** win/lose/abandon/milestone modals; descriptive `aria-label`s on all game `<canvas>` elements.
- **Motion Sensitivity:** Respects `prefers-reduced-motion: reduce` by disabling the periodic idle flash overlay on the main hub.
- **Creator Profiles:** External LinkedIn profile links for all four creators in the Concept Dossier's **Creators** tab.
