"use client";

import React, { useEffect, useRef, useState } from "react";
import { ArcadeButton } from "@/components/atoms/Button";
import { ArcadeAudio } from "@/utils/audio";
import { readNormalizedGamepad } from "@/utils/gamepad";

interface ExpoDossierModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchGame?: (gameId: string) => void;
}

type DossierTab = "vision" | "story" | "prototype" | "tech" | "team";
const DOSSIER_TABS: DossierTab[] = ["vision", "story", "prototype", "tech", "team"];

type FocusZone = "header" | "tabs" | "prototype-cta";

export function ExpoDossierModal({
  isOpen,
  onClose,
  onLaunchGame,
}: ExpoDossierModalProps) {
  const [activeTab, setActiveTab] = useState<DossierTab>("vision");
  const [focusZone, setFocusZone] = useState<FocusZone>("tabs");
  const [headerIndex, setHeaderIndex] = useState<number>(0);

  const contentRef = useRef<HTMLDivElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  const stateRef = useRef({ activeTab, focusZone, headerIndex, onClose, onLaunchGame });
  stateRef.current = { activeTab, focusZone, headerIndex, onClose, onLaunchGame };

  useEffect(() => {
    if (!isOpen) {
      setFocusZone("tabs");
      setHeaderIndex(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (focusZone === "prototype-cta" && ctaRef.current) {
      ctaRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [focusZone]);

  useEffect(() => {
    if (!isOpen) return;

    const moveLeft = () => {
      const { focusZone: zone, onLaunchGame: launch } = stateRef.current;
      ArcadeAudio.playButtonPress();
      if (zone === "header") {
        const headerCount = launch ? 2 : 1;
        setHeaderIndex((prev) => (prev - 1 + headerCount) % headerCount);
      } else if (zone === "tabs") {
        setActiveTab((prev) => {
          const idx = DOSSIER_TABS.indexOf(prev);
          return DOSSIER_TABS[(idx - 1 + DOSSIER_TABS.length) % DOSSIER_TABS.length];
        });
      }
    };

    const moveRight = () => {
      const { focusZone: zone, onLaunchGame: launch } = stateRef.current;
      ArcadeAudio.playButtonPress();
      if (zone === "header") {
        const headerCount = launch ? 2 : 1;
        setHeaderIndex((prev) => (prev + 1) % headerCount);
      } else if (zone === "tabs") {
        setActiveTab((prev) => {
          const idx = DOSSIER_TABS.indexOf(prev);
          return DOSSIER_TABS[(idx + 1) % DOSSIER_TABS.length];
        });
      }
    };

    const moveUp = () => {
      const { focusZone: zone } = stateRef.current;
      if (zone === "prototype-cta") {
        ArcadeAudio.playButtonPress();
        setFocusZone("tabs");
      } else if (zone === "tabs") {
        ArcadeAudio.playButtonPress();
        setFocusZone("header");
      }
    };

    const moveDown = () => {
      const { focusZone: zone, activeTab: tab, onLaunchGame: launch } = stateRef.current;
      if (zone === "header") {
        ArcadeAudio.playButtonPress();
        setFocusZone("tabs");
      } else if (zone === "tabs") {
        if (tab === "prototype" && launch) {
          ArcadeAudio.playButtonPress();
          setFocusZone("prototype-cta");
        } else if (contentRef.current) {
          contentRef.current.scrollBy({ top: 120, behavior: "smooth" });
        }
      } else if (zone === "prototype-cta" && contentRef.current) {
        contentRef.current.scrollBy({ top: 120, behavior: "smooth" });
      }
    };

    const activate = () => {
      const { focusZone: zone, headerIndex: hIdx, onClose: close, onLaunchGame: launch } = stateRef.current;
      if (zone === "header") {
        if (launch && hIdx === 0) {
          launch("expedition");
        } else {
          ArcadeAudio.playButtonPress();
          close();
        }
      } else if (zone === "prototype-cta" && launch) {
        launch("expedition");
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft") {
        e.preventDefault();
        moveLeft();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        moveRight();
      } else if (e.code === "ArrowUp") {
        e.preventDefault();
        moveUp();
      } else if (e.code === "ArrowDown") {
        e.preventDefault();
        moveDown();
      } else if (!e.repeat && (e.code === "Enter" || e.code === "Space")) {
        if (stateRef.current.focusZone !== "tabs") {
          e.preventDefault();
          activate();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    let rafId = 0;
    let prevPad = { left: false, right: false, up: false, down: false, a: false };
    const pollPad = () => {
      const pad = readNormalizedGamepad();
      if (pad.connected) {
        if (pad.left && !prevPad.left) moveLeft();
        else if (pad.right && !prevPad.right) moveRight();
        if (pad.up && !prevPad.up) moveUp();
        else if (pad.down && !prevPad.down) moveDown();
        if (pad.a && !prevPad.a) activate();
        prevPad = { left: pad.left, right: pad.right, up: pad.up, down: pad.down, a: pad.a };
      } else {
        prevPad = { left: false, right: false, up: false, down: false, a: false };
      }
      rafId = requestAnimationFrame(pollPad);
    };
    rafId = requestAnimationFrame(pollPad);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[250] bg-black/95 flex items-center justify-center pt-10 px-0 pb-0 md:absolute md:inset-0 md:bg-black/92 md:pt-12 md:pb-7 md:px-8 font-mono text-[#e9ecea] select-none backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full h-full bg-[#050606] border-0 md:border-2 border-[#e9ecea]/80 md:shadow-[0_0_36px_rgba(233,236,234,0.14)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="relative z-10 p-3 md:p-4 border-b-2 border-[#e9ecea]/35 bg-[#0a0c0c] flex items-start justify-between gap-3">
          <div>
            <h2 className="arcade-text text-[#e9ecea] text-[11px] md:text-xs font-bold uppercase tracking-wider leading-relaxed">
              EXPO DOSSIER • HYPER ISLAND WEEK 51, 2026
            </h2>
            <p className="text-[10px] text-[#b9bfbc]/80 mt-1">
              The Intergalactic Worlds Expo — Unified Group Pavilion &amp; Collaborative Game
            </p>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            {onLaunchGame && (
              <button
                type="button"
                onClick={() => onLaunchGame("expedition")}
                title="v1.0 Archive: EXPEDITION"
                aria-label="Launch v1.0 Archive: EXPEDITION"
                className={`w-10 h-10 flex items-center justify-center rounded border border-[#e9ecea]/30 bg-[#050606] hover:border-[#e9ecea]/85 hover:bg-[#151818] transition-colors cursor-pointer opacity-80 hover:opacity-100 ${
                  focusZone === "header" && headerIndex === 0
                    ? "ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#0a0c0c] opacity-100"
                    : ""
                }`}
              >
                <img
                  src="/assets/egg.png"
                  alt=""
                  draggable={false}
                  className="w-7 h-7 object-contain"
                  style={{ imageRendering: "pixelated" }}
                />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Close"
              aria-label="Close"
              className={`px-3 h-10 flex items-center justify-center rounded border border-[#e9ecea]/30 bg-[#050606] hover:border-[#e9ecea]/85 hover:bg-[#151818] text-[#e9ecea] arcade-text text-[10px] font-bold transition-colors cursor-pointer opacity-80 hover:opacity-100 whitespace-nowrap ${
                focusZone === "header" && headerIndex === (onLaunchGame ? 1 : 0)
                  ? "ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#0a0c0c] opacity-100"
                  : ""
              }`}
            >
              X CLOSE
            </button>
          </div>
        </div>

        {/* Tab Navigation: 5 Distinct Focused Tabs */}
        <div className="relative z-10 flex flex-wrap text-[10px] md:text-xs border-b-2 border-[#e9ecea]/25 bg-[#050606]">
          {[
            { id: "vision", label: "01. EXPO & VISION" },
            { id: "story", label: "02. COMBINED STORY" },
            { id: "prototype", label: "03. OUR PROTOTYPE" },
            { id: "tech", label: "04. HARDWARE & SCENOGRAPHY" },
            { id: "team", label: "05. TEAM ROLES" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                ArcadeAudio.playButtonPress();
                setFocusZone("tabs");
                setActiveTab(tab.id as DossierTab);
              }}
              className={`flex-auto text-center whitespace-nowrap px-3 py-2 font-bold uppercase transition-colors cursor-pointer border-r border-[#e9ecea]/15 last:border-r-0 ${
                activeTab === tab.id
                  ? focusZone === "tabs"
                    ? "bg-[#e9ecea] text-[#050606] font-bold shadow-[0_0_12px_rgba(233,236,234,0.25)]"
                    : "bg-[#e9ecea]/55 text-[#050606] font-bold"
                  : "text-[#b9bfbc]/75 hover:text-[#e9ecea] hover:bg-[#111414]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content Body (Scrollable, hidden scrollbar) */}
        <div
          ref={contentRef}
          className="relative z-10 flex-1 min-h-0 overflow-y-auto no-scrollbar p-4 md:p-6 space-y-6 text-xs md:text-sm leading-relaxed text-[#d4d8d6]"
        >
          {/* TAB 1: EXPO & SPECULATIVE VISION */}
          {activeTab === "vision" && (
            <div className="space-y-4">
              <div className="border-l-4 border-[#e9ecea] pl-3">
                <h3 className="text-base font-bold text-[#e9ecea] uppercase tracking-wider">
                  The Intergalactic Worlds Expo — Earth Pavilion
                </h3>
                <p className="text-xs text-[#b9bfbc]/75">
                  Location: Hyper Island Campus • Timing: Week 51, December 2026
                </p>
              </div>

              <div className="p-4 bg-[#0a0c0c] border border-[#e9ecea]/25">
                <h4 className="text-xs font-bold text-[#e9ecea] uppercase mb-2">
                  [OFFICIAL BRIEFING CONTEXT]
                </h4>
                <p className="italic text-[#d4d8d6]/85 text-xs">
                  &ldquo;The Intergalactic Worlds Expo is taking place on Earth, Hyper Island campus, Week 51, 2026.
                  Due to the limited space, neighbouring worlds will join together to present in group pavilions;
                  however, each culture should advertise themselves and the expo ahead of time.&rdquo;
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-[#e9ecea] uppercase text-xs">Our Unified Group Pavilion Strategy</h4>
                <p>
                  Rather than fragmenting the pavilion into disconnected, isolated mini-demos, our team (Aisah, Mana, Martin, and Maxime Dewynter) decided to
                  <strong className="text-white"> combine our speculative fiction into one common collaborative game</strong>.
                </p>
                <p>
                  We built a <strong className="text-white">hybrid physical and digital arcade installation</strong> centered on an authentic
                  14&quot; CRT retro-futuristic arcade cabinet powered by a Raspberry Pi 400 and custom 8BitDo arcade stick,
                  enveloped by tactile alien scenography. Visitors step up to the physical controls to navigate an alien subterranean abyss
                  using real-time 3D photonic LiDAR echolocation.
                </p>
              </div>

              <div className="border-t border-[#e9ecea]/20 pt-4 space-y-3">
                <div className="border-l-2 border-[#e9ecea] pl-2">
                  <h4 className="text-xs font-bold text-[#e9ecea] uppercase">
                    Speculative Vision: With Unlimited Time &amp; Resources, What Would We Have Built?
                  </h4>
                  <p className="text-[11px] text-[#b9bfbc]/75">
                    The unconstrained blueprint of our collaborative installation
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25 space-y-1">
                    <h5 className="font-bold text-[#e9ecea] text-xs uppercase">
                      [1] Full-Scale Subterranean Immersion Pod
                    </h5>
                    <p className="text-xs text-[#d4d8d6]/85">
                      A physical zero-lux climate chamber with atmospheric mist, where visitors wear photonic haptic suits translating raycasted LiDAR points into gentle tactile vibrations across their skin.
                    </p>
                  </div>

                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25 space-y-1">
                    <h5 className="font-bold text-[#e9ecea] text-xs uppercase">
                      [2] Physical Resonant Floral Beacons
                    </h5>
                    <p className="text-xs text-[#d4d8d6]/85">
                      Kinetic mechanical sculptures surrounding the cabinet that physically bloom in real time when charged by the focused beam, emitting ultrasonic acoustic pulses and warm amber light.
                    </p>
                  </div>

                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25 space-y-1">
                    <h5 className="font-bold text-[#e9ecea] text-xs uppercase">
                      [3] Volumetric 3D Laser Echolocation Tank
                    </h5>
                    <p className="text-xs text-[#d4d8d6]/85">
                      A 360-degree holographic glass sphere projecting 220,000 real-time LiDAR particles floating in mid-air, allowing onlookers to watch the cavern illuminate from every angle.
                    </p>
                  </div>

                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25 space-y-1">
                    <h5 className="font-bold text-[#e9ecea] text-xs uppercase">
                      [4] Bioluminescent Spore Defense Grid
                    </h5>
                    <p className="text-xs text-[#d4d8d6]/85">
                      Chilled nitrogen tubes venting aerosol vapors when viral spores approach, challenging players to defend the resonant ecosystem across physical and digital space.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: THE COMBINED STORY */}
          {activeTab === "story" && (
            <div className="space-y-4">
              <div className="border-l-4 border-[#e9ecea] pl-3">
                <h3 className="text-base font-bold text-[#e9ecea] uppercase tracking-wider">
                  The Combined Story: Four Worlds, One Journey
                </h3>
                <p className="text-xs text-[#b9bfbc]/75">
                  Narrative Fusion of Aisah, Mana, Martin &amp; Maxime
                </p>
              </div>

              <div className="space-y-3 bg-[#0a0c0c] p-4 border border-[#e9ecea]/25 text-xs">
                <div className="font-bold text-[#e9ecea] uppercase border-b border-[#e9ecea]/20 pb-1">
                  How We Merged Our Four Real Concepts &amp; Letters of Intent
                </div>
                <p className="text-[#d4d8d6]/85">
                  <strong className="text-white">1. The Mycelium Forest &amp; The Silent Hill (Aisah &mdash; &ldquo;Cutting Exchange&rdquo;):</strong>{" "}
                  A vast moss forest operating as one interconnected consciousness like fungal mycelium. An invasive virus weakens the network, severing senses (&ldquo;We used to hear the hill from here&rdquo;). Survival depends on passing rare virus-eating root cuttings hand-to-hand at the communal gathering.
                </p>
                <p className="text-[#d4d8d6]/85">
                  <strong className="text-white">2. The Non-Digital Society (Mana &mdash; &ldquo;Wanna Go To A Better Planet? // NewLife&rdquo;):</strong>{" "}
                  A provocative satire questioning digital overload, artificial intelligence, and capitalist power. It envisions an organic existence stripped of screens, mirrors, and technology, proving that tactile, physical community and love prevail over darkness.
                </p>
                <p className="text-[#d4d8d6]/85">
                  <strong className="text-white">3. 3D LiDAR, Astronomy &amp; Floral Mate-Summoning (Martin &mdash; &ldquo;Ørgäæ&rdquo;):</strong>{" "}
                  Orbiting a binary star system in the Andromeda Galaxy with 4D spatial perception. To reproduce and communicate across the void, beings interact with rare resonant flowers that pulse, sing, and dance, mapped through 3D photonic LiDAR echolocation scans.
                </p>
                <p className="text-[#d4d8d6]/85">
                  <strong className="text-white">4. Life Beneath the Ice &amp; Light Wave Communication (Maxime &mdash; &ldquo;Chromatic Symbiosis&rdquo;):</strong>{" "}
                  Set on a rocky moon of Saturn where zero sunlight penetrates the thick frozen crust. Beings communicate and navigate by projecting colored light waves and heat energy. A father guides his twin sons to discover living warm forms that unlock a swirling portal to our collaborative world.
                </p>
              </div>

              <div className="space-y-3 bg-[#0a0c0c] p-4 border-2 border-[#e9ecea]/50 text-xs">
                <div className="font-bold text-[#e9ecea] uppercase border-b border-[#e9ecea]/20 pb-1">
                  The Shared Narrative Arc Across SIGNAL &amp; EXPEDITION
                </div>
                <p className="text-[#d4d8d6]/85">
                  <strong className="text-white">Day 409 &mdash; The Distress Transmission:</strong>{" "}
                  A father receives a fading radio signal from his twin sons, <strong className="text-white">Kai and Leo</strong>, who ventured into a pulsing alien tower inside a breathing mycelium forest on <strong className="text-white">Planet Ørgäæ</strong>.
                </p>
                <p className="text-[#d4d8d6]/85">
                  <strong className="text-white">The Virus &amp; The Dark:</strong>{" "}
                  An invasive viral spore cloud poisons the subterranean air, gradually clouding the explorer&apos;s vision and driving the tall native beings to hunt any sound or scanner beam in the dark.
                </p>
                <p className="text-[#d4d8d6]/85">
                  <strong className="text-white">Two Playable Perspectives:</strong>{" "}
                  In <strong className="text-white">SIGNAL</strong>, you retrace the twins&apos; 6 audio recordings through the pitch-black tower, hide in alcoves, solve the lever sequence, and awaken the three nodes to step through the folded light portal where Kai and Leo are waiting. In <strong className="text-white">EXPEDITION</strong>, you land on Ørgäæ&apos;s surface and descend into the 3D cave with a photonic LiDAR light-painting gun to seal the virus source, recover the cure, and bring the letter home.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: OUR PROTOTYPE */}
          {activeTab === "prototype" && (
            <div className="space-y-4">
                <div className="border-l-4 border-[#e9ecea] pl-3">
                  <h3 className="text-base font-bold text-[#e9ecea] uppercase tracking-wider">
                    Question 2: What Did We Build? (Our Working Prototype)
                  </h3>
                  <p className="text-xs text-[#b9bfbc]/75">
                    The Physical Kiosk + 2D Surface Intro &amp; First-Person 3D Helmet Light-Painting Engine
                  </p>
                </div>

              <div className="space-y-3">
                <p>
                  To bring this vision to life within exhibition constraints, we engineered an authentic <strong className="text-white">retro-futuristic arcade installation</strong>:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25">
                    <div className="font-bold text-[#e9ecea] mb-1 uppercase">1. Physical Scenography</div>
                    <p className="text-[#d4d8d6]/80">
                      A physical booth surrounding the CRT monitor decorated with alien bedrock soil, preserved moss, cold UV lighting, and umbilical cable conduits.
                    </p>
                  </div>
                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25">
                    <div className="font-bold text-[#e9ecea] mb-1 uppercase">2. Hardware Engine</div>
                    <p className="text-[#d4d8d6]/80">
                      Raspberry Pi 400 + Recalbox RGB Dual feeding native 15kHz analog RGB via SCART to a 14&quot; CRT TV, controlled with an 8BitDo Arcade Stick.
                    </p>
                  </div>
                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25">
                    <div className="font-bold text-[#e9ecea] mb-1 uppercase">3. Digital Game Software</div>
                    <p className="text-[#d4d8d6]/80">
                      Custom Next.js 15, HTML5 Canvas 2D, and Three.js 3D WebGL experiences running at 60 FPS with LiDAR point-cloud rendering and a local Web Audio <code className="text-white">AudioBuffer</code> engine.
                    </p>
                  </div>
                </div>

                <div className="p-4 bg-[#0a0c0c] border-2 border-[#e9ecea]/60 space-y-2">
                  <h4 className="font-bold text-[#e9ecea] text-xs uppercase">Final Version: SIGNAL (2D Monochrome LiDAR &amp; Stealth Horror)</h4>
                  <p className="text-xs text-[#d4d8d6]/85">
                    <strong className="text-white">Across the Forest &amp; Into the Tower:</strong> Following a distress transmission from his twin sons Kai and Leo, a father crosses a misty alien forest into a pitch-black subterranean tower. Using a handheld LiDAR scanner (<code className="text-white">[F]</code> / Mouse) and 360° sonar pulse (<code className="text-white">[Q]</code>), he maps walls, hazards, and patrolling entities in real time.
                  </p>
                  <p className="text-xs text-[#d4d8d6]/85">
                    <strong className="text-white">Stealth, Healing Flowers &amp; The Portal:</strong> Eat glowing alien flowers to save and cleanse the poisoned air, collect all 6 audio logs, hide in dark alcoves (<code className="text-white">[E]</code>) when the tall ones hear your scanner, solve the sequence levers, and awaken the three nodes to fold open the light portal.
                  </p>
                </div>

                <div className="p-4 bg-[#0a0c0c] border border-[#e9ecea]/35 space-y-2">
                  <h4 className="font-bold text-[#e9ecea] text-xs uppercase">
                    First Version (v1.0 Archive): EXPEDITION (4:3 CRT • 2D Surface → 3D Dark Cave)
                  </h4>
                  <p className="text-xs text-[#d4d8d6]/85">
                    <strong className="text-white">Part 1 — Across the Planet Surface (2D Pixel Art):</strong> Our first collaborative prototype where a father lands his spaceship on planet Ørgäæ under a starry sky and walks east toward the mountain cave entrance—or returns to his ship to abandon the planet.
                  </p>
                  <p className="text-xs text-[#d4d8d6]/85">
                    <strong className="text-white">Part 2 — Inside the Dark Cave (First-Person 3D):</strong> Viewed from inside his space helmet, he uses a light-painting gun that sprays persistent white dots onto pitch-black walls, follows the visor cave map, avoids patrolling infected aliens, locks the main door at the virus source, and opens the locker for the cure and letter.
                  </p>
                  {onLaunchGame && (
                    <div ref={ctaRef} className="mt-2">
                      <ArcadeButton
                        variant="mono-primary"
                        size="lg"
                        onClick={() => onLaunchGame("expedition")}
                        className={`w-full py-3 text-[10px] sm:text-xs ${
                          focusZone === "prototype-cta"
                            ? "ring-2 ring-[#e9ecea] ring-offset-2 ring-offset-[#0a0c0c]"
                            : ""
                        }`}
                      >
                        EXPEDITION — Step back into our first prototype and try it here →
                      </ArcadeButton>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: HARDWARE & SCENOGRAPHY */}
          {activeTab === "tech" && (
            <div className="space-y-4">
              <div className="border-l-4 border-[#e9ecea] pl-3">
                <h3 className="text-base font-bold text-[#e9ecea] uppercase tracking-wider">
                  Hardware Choices, Technical Architecture &amp; Scenography
                </h3>
                <p className="text-xs text-[#b9bfbc]/75">
                  Engineering the 15kHz CRT Machine &amp; Gallery Booth Installation
                </p>
              </div>

              {/* Technical Rationale */}
              <div className="space-y-3">
                <div className="p-3 bg-[#0a0c0c] border-l-2 border-[#e9ecea]">
                  <div className="font-bold text-[#e9ecea] text-xs uppercase mb-1">Why 14&quot; Analog RGB CRT TV (15kHz SCART)?</div>
                  <p className="text-xs text-[#d4d8d6]/85">
                    True CRT phosphors emit light organically with zero digital latency and authentic natural scanlines.
                    It provides physical weight, warmth, and retro-futuristic realism to ground our speculative alien universe.
                  </p>
                </div>

                <div className="p-3 bg-[#0a0c0c] border-l-2 border-[#e9ecea]">
                  <div className="font-bold text-[#e9ecea] text-xs uppercase mb-1">Why Raspberry Pi 400 &amp; 8BitDo Arcade Stick?</div>
                  <p className="text-xs text-[#d4d8d6]/85">
                    An exhibition cabinet must be an uncrashable standalone appliance. The Pi 400 auto-boots directly into fullscreen kiosk mode.
                    The heavy arcade stick with sanwa-style switches gives visitors immediate, tactile, intuitive play without needing instructions.
                  </p>
                </div>

                <div className="p-3 bg-[#0a0c0c] border-l-2 border-[#e9ecea]">
                  <div className="font-bold text-[#e9ecea] text-xs uppercase mb-1">Why Next.js, Three.js 3D &amp; Local Web Audio?</div>
                  <p className="text-xs text-[#d4d8d6]/85">
                    Universal portability: the same codebase powers the physical arcade machine offline AND the public web exhibition on Vercel.
                    Three.js provides high-performance 220,000-point dynamic buffer geometries, while pre-decoded local Web Audio <code className="text-white">AudioBuffer</code> loops and Foley SFX guarantee 100% offline playback with zero latency.
                  </p>
                </div>
              </div>

              {/* Physical Scenography */}
              <div className="border-t border-[#e9ecea]/20 pt-4 space-y-3">
                <div className="border-l-2 border-[#e9ecea] pl-2">
                  <h4 className="text-xs font-bold text-[#e9ecea] uppercase">
                    Physical Scenography: Building the Scene Around the CRT
                  </h4>
                  <p className="text-[11px] text-[#b9bfbc]/75">
                    Bridging the physical gallery space and the digital void
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25">
                    <div className="font-bold text-[#e9ecea] mb-1 uppercase">1. Black Bedrock &amp; Preserved Moss Base</div>
                    <p className="text-[#d4d8d6]/80">
                      The podium supporting the 14&quot; CRT monitor is wrapped in textured matte black fabric, covered with volcanic rock fragments and preserved moss echoing the subterranean layer.
                    </p>
                  </div>

                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25">
                    <div className="font-bold text-[#e9ecea] mb-1 uppercase">2. Alien Umbilical Conduits</div>
                    <p className="text-[#d4d8d6]/80">
                      Power and SCART cables are encased in ribbed industrial conduit tubing, dressed like organic bio-technological umbilicals linking the arcade cabinet to the planet&apos;s mantle.
                    </p>
                  </div>

                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25">
                    <div className="font-bold text-[#e9ecea] mb-1 uppercase">3. Cold UV vs Warm Thermal Lighting</div>
                    <p className="text-[#d4d8d6]/80">
                      A hidden cold ultraviolet backlight casts an abyssal glow behind the CRT monitor, while a warm amber downlight focuses on the 8BitDo Arcade Stick, physically embodying the thermal guidance theme.
                    </p>
                  </div>

                  <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25">
                    <div className="font-bold text-[#e9ecea] mb-1 uppercase">4. Gallery Wall Poster Hangings</div>
                    <p className="text-[#d4d8d6]/80">
                      The official collaborative exhibition poster is printed and mounted directly beside the cabinet, acting as the speculative beacon for the shared world.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: TEAM ROLES */}
          {activeTab === "team" && (
            <div className="space-y-4">
              <div className="border-l-4 border-[#e9ecea] pl-3">
                <h3 className="text-base font-bold text-[#e9ecea] uppercase tracking-wider">
                  Team Members &amp; Collaborative Contributions
                </h3>
                <p className="text-xs text-[#b9bfbc]/75">
                  Hyper Island Group Collaboration • Week 51, 2026
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/35">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-[#e9ecea] uppercase">Aisah</span>
                    <span className="px-1.5 py-0.5 bg-[#151818] text-[#d4d8d6] border border-[#e9ecea]/40 text-[9px] font-bold">MYCELIUM &amp; THREAT</span>
                  </div>
                  <p className="text-[#b9bfbc]/75 mb-1">Concept: <strong className="text-white">We used to hear the hill from here</strong></p>
                  <p className="text-[#d4d8d6]/85 text-[11px]">
                    Moss forest collective mycelium consciousness, invasive viral disruption, and communal cutting exchanges. Co-constructed alien skeletal anatomy and inspired the in-game viral spore hazard.
                  </p>
                </div>

                <div className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/35">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-[#e9ecea] uppercase">Mana</span>
                    <span className="px-1.5 py-0.5 bg-[#151818] text-[#d4d8d6] border border-[#e9ecea]/40 text-[9px] font-bold">SPECULATIVE SATIRE</span>
                  </div>
                  <p className="text-[#b9bfbc]/75 mb-1">Concept: <strong className="text-white">NewLife // Anti-Digital Society</strong></p>
                  <p className="text-[#d4d8d6]/85 text-[11px]">
                    Satirical critique of digital alienation, AI marketing, and cosmetic pressure vs pure organic existence. Established the physical, hands-on arcade philosophy of our installation.
                  </p>
                </div>

                <div className="p-3 bg-[#0a0c0c] border-2 border-[#e9ecea]/70">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-[#e9ecea] uppercase">Martin</span>
                    <span className="px-1.5 py-0.5 bg-[#e9ecea] text-[#050606] text-[9px] font-bold">3D ENGINE &amp; BOTANY</span>
                  </div>
                  <p className="text-[#b9bfbc]/75 mb-1">Concept: <strong className="text-white">Ørgäæ</strong></p>
                  <p className="text-[#d4d8d6]/85 text-[11px]">
                    Binary star astronomy, 4D perception, and pulsing floral mate-summoning mechanics. Designed the 3D Three.js LiDAR raycasting engine (220,000 point-cloud reflections) and flower blooming physics.
                  </p>
                </div>

                <div className="p-3 bg-[#0a0c0c] border-2 border-[#e9ecea]/70">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-[#e9ecea] uppercase">Maxime Dewynter</span>
                    <span className="px-1.5 py-0.5 bg-[#e9ecea] text-[#050606] text-[9px] font-bold">ARCADE &amp; NARRATIVE</span>
                  </div>
                  <p className="text-[#b9bfbc]/75 mb-1">Concept: <strong className="text-white">Chromatic Symbiosis</strong></p>
                  <p className="text-[#d4d8d6]/85 text-[11px]">
                    Sub-ice moon ecology, light-wave &amp; heat sensory communication, father-and-twins portal journey. Engineered the CRT arcade cabinet architecture, 8BitDo gamepad input engine, and unified exhibition launcher.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="relative z-10 p-3 flex items-center justify-between text-[10px] border-t-2 border-[#e9ecea]/25 bg-[#050606] text-[#b9bfbc]/75">
          <span>THE INTERGALACTIC WORLDS EXPO • WEEK 51, 2026</span>
          <span className="opacity-80">EARTH PAVILION // HYPER ISLAND</span>
        </div>
      </div>
    </div>
  );
}
