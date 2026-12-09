import React, { useState } from "react";
import { ArcadeButton } from "@/components/atoms/Button";
import dossierData from "@/data/expoDossierData.json";

export type DossierTab = "signal" | "worlds" | "chapters" | "cabinet" | "creators";
export type DossierFocusZone = "header" | "tabs" | "prototype-cta";

export const DOSSIER_TAB_ITEMS = dossierData.tabs as { id: DossierTab; label: string }[];
export const DOSSIER_TABS: DossierTab[] = DOSSIER_TAB_ITEMS.map((t) => t.id);

interface TextSegment {
  text: string;
  strong?: boolean;
  code?: boolean;
}

const {
  signal: SIGNAL_DATA,
  worlds: WORLDS_DATA,
  chapters: CHAPTERS_DATA,
  cabinet: CABINET_DATA,
  creators: CREATORS_DATA,
} = dossierData;

interface DossierTabContentProps {
  activeTab: DossierTab;
  focusZone: DossierFocusZone;
  ctaRef: React.RefObject<HTMLDivElement | null>;
  onLaunchGame?: (gameId: string) => void;
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="border-l-4 border-[#e9ecea] pl-3">
      <h3 className="text-base font-bold text-[#e9ecea] uppercase tracking-wider">{title}</h3>
      <p className="text-xs text-[#b9bfbc]/75">{subtitle}</p>
    </div>
  );
}

function RichSegments({ segments }: { segments: TextSegment[] }) {
  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.strong) {
          return (
            <strong key={idx} className="text-white">
              {seg.text}
            </strong>
          );
        }
        if (seg.code) {
          return (
            <code key={idx} className="text-white">
              {seg.text}
            </code>
          );
        }
        return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
      })}
    </>
  );
}

function CreatorPoster({ src, name }: { src: string; name: string }) {
  const [missing, setMissing] = useState(false);

  if (missing) {
    return (
      <div className="w-full aspect-[3/4] bg-[#050606] border border-dashed border-[#e9ecea]/25 flex flex-col items-center justify-center p-3 text-center gap-1">
        <span className="text-[10px] font-bold text-[#b9bfbc]/70 uppercase tracking-wider">
          {name} POSTER
        </span>
        <span className="text-[9px] text-[#9ca3a0] break-all">{src}</span>
      </div>
    );
  }

  return (
    <div className="w-full aspect-[3/4] bg-[#050606] border border-[#e9ecea]/25 overflow-hidden">
      <img
        src={src}
        alt={`${name} concept poster`}
        draggable={false}
        onError={() => setMissing(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}

export function DossierTabContent({
  activeTab,
  focusZone,
  ctaRef,
  onLaunchGame,
}: DossierTabContentProps) {
  return (
    <>
      {activeTab === "signal" && (
        <div className="space-y-4">
          <SectionHeader title={SIGNAL_DATA.title} subtitle={SIGNAL_DATA.subtitle} />

          <div className="space-y-3">
            {SIGNAL_DATA.beats.map((beat) => (
              <div key={beat.step} className="p-3.5 bg-[#0a0c0c] border border-[#e9ecea]/25 space-y-1">
                <div className="text-[10px] font-bold text-[#b9bfbc]/75 tracking-widest uppercase">
                  {beat.step}
                </div>
                <h4 className="font-bold text-[#e9ecea] text-xs uppercase">{beat.title}</h4>
                <p className="text-xs text-[#d4d8d6]/90">
                  <RichSegments segments={beat.segments} />
                </p>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#b9bfbc]/80 border-t border-[#e9ecea]/20 pt-3 italic">
            {SIGNAL_DATA.expoNote}
          </p>
        </div>
      )}

      {activeTab === "worlds" && (
        <div className="space-y-4">
          <SectionHeader title={WORLDS_DATA.title} subtitle={WORLDS_DATA.subtitle} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {WORLDS_DATA.cards.map((card) => (
              <div key={card.creator} className="p-3.5 bg-[#0a0c0c] border border-[#e9ecea]/30 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#e9ecea] uppercase">{card.creator}</span>
                  <span className="px-1.5 py-0.5 bg-[#151818] text-[#b9bfbc] border border-[#e9ecea]/30 text-[9px] font-bold">
                    {card.tag}
                  </span>
                </div>
                <div className="font-bold text-white text-xs">{card.world}</div>
                <p className="text-[#d4d8d6]/85 text-[11px]">{card.idea}</p>
                <p className="text-[#e9ecea]/90 text-[11px] border-t border-[#e9ecea]/15 pt-1.5">
                  {card.inGame}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "chapters" && (
        <div className="space-y-4">
          <SectionHeader title={CHAPTERS_DATA.title} subtitle={CHAPTERS_DATA.subtitle} />

          <div className="p-4 bg-[#0a0c0c] border-2 border-[#e9ecea]/60 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold text-[#e9ecea] text-xs uppercase">{CHAPTERS_DATA.lostSignal.title}</h4>
              <span className="px-1.5 py-0.5 bg-[#e9ecea] text-[#050606] text-[9px] font-bold shrink-0">
                {CHAPTERS_DATA.lostSignal.badge}
              </span>
            </div>
            {CHAPTERS_DATA.lostSignal.points.map((segs, idx) => (
              <p key={idx} className="text-xs text-[#d4d8d6]/85">
                <RichSegments segments={segs} />
              </p>
            ))}
          </div>

          <div className="p-4 bg-[#0a0c0c] border border-[#e9ecea]/35 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-bold text-[#e9ecea] text-xs uppercase">{CHAPTERS_DATA.expedition.title}</h4>
              <span className="px-1.5 py-0.5 bg-[#151818] text-[#d4d8d6] border border-[#e9ecea]/40 text-[9px] font-bold shrink-0">
                {CHAPTERS_DATA.expedition.badge}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              {CHAPTERS_DATA.expedition.stages.map((st) => (
                <div key={st.label} className="p-2.5 bg-[#050606] border border-[#e9ecea]/20 space-y-1">
                  <div className="font-bold text-[#e9ecea] text-[10px] uppercase">{st.label}</div>
                  <p className="text-[11px] text-[#d4d8d6]/80">{st.text}</p>
                </div>
              ))}
            </div>

            {onLaunchGame && (
              <div ref={ctaRef} className="pt-1">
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
                  {CHAPTERS_DATA.expedition.cta}
                </ArcadeButton>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "cabinet" && (
        <div className="space-y-4">
          <SectionHeader title={CABINET_DATA.title} subtitle={CABINET_DATA.subtitle} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {CABINET_DATA.specs.map((spec) => (
              <div key={spec.title} className="p-3 bg-[#0a0c0c] border-l-2 border-[#e9ecea] space-y-1">
                <div className="font-bold text-[#e9ecea] uppercase">{spec.title}</div>
                <p className="text-[11px] text-[#d4d8d6]/85">{spec.body}</p>
              </div>
            ))}
          </div>

          <div className="p-3.5 bg-[#0a0c0c] border border-[#e9ecea]/25 space-y-1">
            <div className="font-bold text-[#e9ecea] text-xs uppercase">{CABINET_DATA.speculativeHeading}</div>
            <p className="text-xs text-[#d4d8d6]/80">{CABINET_DATA.speculativeText}</p>
          </div>
        </div>
      )}

      {activeTab === "creators" && (
        <div className="space-y-4">
          <SectionHeader title={CREATORS_DATA.title} subtitle={CREATORS_DATA.subtitle} />

          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-xs">
            {CREATORS_DATA.members.map((member) => (
              <div
                key={member.name}
                className={`p-2.5 bg-[#0a0c0c] flex flex-col gap-2 ${
                  member.highlight ? "border-2 border-[#e9ecea]/70" : "border border-[#e9ecea]/35"
                }`}
              >
                <span className="font-bold text-[#e9ecea] uppercase text-[11px] truncate">{member.name}</span>
                <CreatorPoster src={member.poster} name={member.name} />
                <div>
                  <p className="text-[#b9bfbc]/75 mb-1 text-[10px]">
                    <strong className="text-white">{member.concept}</strong>
                  </p>
                  <p className="text-[#d4d8d6]/85 text-[10px] leading-snug">{member.body}</p>
                </div>
                {member.linkedin && (
                  <div className="mt-auto pt-1.5 border-t border-[#e9ecea]/15">
                    <a
                      href={member.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${member.name} on LinkedIn (opens in a new tab)`}
                      className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#e9ecea] hover:text-white underline decoration-[#e9ecea]/40 hover:decoration-white underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e9ecea] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0c0c]"
                    >
                      <span>LINKEDIN</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
