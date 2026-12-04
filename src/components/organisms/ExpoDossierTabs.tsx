import React from "react";
import { ArcadeButton } from "@/components/atoms/Button";
import dossierData from "@/data/expoDossierData.json";

export type DossierTab = "vision" | "story" | "prototype" | "tech" | "team";
export type DossierFocusZone = "header" | "tabs" | "prototype-cta";

export const DOSSIER_TAB_ITEMS = dossierData.tabs as { id: DossierTab; label: string }[];
export const DOSSIER_TABS: DossierTab[] = DOSSIER_TAB_ITEMS.map((t) => t.id);

interface TextSegment {
  text: string;
  strong?: boolean;
  code?: boolean;
}

const {
  vision: VISION_DATA,
  story: STORY_DATA,
  prototype: PROTOTYPE_DATA,
  tech: TECH_DATA,
  team: TEAM_DATA,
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

export function DossierTabContent({
  activeTab,
  focusZone,
  ctaRef,
  onLaunchGame,
}: DossierTabContentProps) {
  return (
    <>
      {activeTab === "vision" && (
        <div className="space-y-4">
          <SectionHeader title={VISION_DATA.title} subtitle={VISION_DATA.subtitle} />

          <div className="p-4 bg-[#0a0c0c] border border-[#e9ecea]/25">
            <h4 className="text-xs font-bold text-[#e9ecea] uppercase mb-2">{VISION_DATA.briefingHeading}</h4>
            <p className="italic text-[#d4d8d6]/85 text-xs">{VISION_DATA.briefingQuote}</p>
          </div>

          <div className="space-y-2">
            <h4 className="font-bold text-[#e9ecea] uppercase text-xs">{VISION_DATA.strategyHeading}</h4>
            {VISION_DATA.strategyParagraphs.map((segs, idx) => (
              <p key={idx}>
                <RichSegments segments={segs} />
              </p>
            ))}
          </div>

          <div className="border-t border-[#e9ecea]/20 pt-4 space-y-3">
            <div className="border-l-2 border-[#e9ecea] pl-2">
              <h4 className="text-xs font-bold text-[#e9ecea] uppercase">{VISION_DATA.speculativeHeading}</h4>
              <p className="text-[11px] text-[#b9bfbc]/75">{VISION_DATA.speculativeSubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {VISION_DATA.speculativeCards.map((card) => (
                <div key={card.title} className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25 space-y-1">
                  <h5 className="font-bold text-[#e9ecea] text-xs uppercase">{card.title}</h5>
                  <p className="text-xs text-[#d4d8d6]/85">{card.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "story" && (
        <div className="space-y-4">
          <SectionHeader title={STORY_DATA.title} subtitle={STORY_DATA.subtitle} />

          <div className="space-y-3 bg-[#0a0c0c] p-4 border border-[#e9ecea]/25 text-xs">
            <div className="font-bold text-[#e9ecea] uppercase border-b border-[#e9ecea]/20 pb-1">
              {STORY_DATA.mergedHeading}
            </div>
            {STORY_DATA.mergedConcepts.map((item) => (
              <p key={item.lead} className="text-[#d4d8d6]/85">
                <strong className="text-white">{item.lead}</strong> {item.body}
              </p>
            ))}
          </div>

          <div className="space-y-3 bg-[#0a0c0c] p-4 border-2 border-[#e9ecea]/50 text-xs">
            <div className="font-bold text-[#e9ecea] uppercase border-b border-[#e9ecea]/20 pb-1">
              {STORY_DATA.arcHeading}
            </div>
            {STORY_DATA.arcParagraphs.map((segs, idx) => (
              <p key={idx} className="text-[#d4d8d6]/85">
                <RichSegments segments={segs} />
              </p>
            ))}
          </div>
        </div>
      )}

      {activeTab === "prototype" && (
        <div className="space-y-4">
          <SectionHeader title={PROTOTYPE_DATA.title} subtitle={PROTOTYPE_DATA.subtitle} />

          <div className="space-y-3">
            <p>
              <RichSegments segments={PROTOTYPE_DATA.intro} />
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {PROTOTYPE_DATA.pillars.map((pillar) => (
                <div key={pillar.title} className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25">
                  <div className="font-bold text-[#e9ecea] mb-1 uppercase">{pillar.title}</div>
                  <p className="text-[#d4d8d6]/80">{pillar.body}</p>
                </div>
              ))}
            </div>

            <div className="p-4 bg-[#0a0c0c] border-2 border-[#e9ecea]/60 space-y-2">
              <h4 className="font-bold text-[#e9ecea] text-xs uppercase">{PROTOTYPE_DATA.signalTitle}</h4>
              {PROTOTYPE_DATA.signalParagraphs.map((segs, idx) => (
                <p key={idx} className="text-xs text-[#d4d8d6]/85">
                  <RichSegments segments={segs} />
                </p>
              ))}
            </div>

            <div className="p-4 bg-[#0a0c0c] border border-[#e9ecea]/35 space-y-2">
              <h4 className="font-bold text-[#e9ecea] text-xs uppercase">{PROTOTYPE_DATA.expeditionTitle}</h4>
              {PROTOTYPE_DATA.expeditionParagraphs.map((segs, idx) => (
                <p key={idx} className="text-xs text-[#d4d8d6]/85">
                  <RichSegments segments={segs} />
                </p>
              ))}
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
                    {PROTOTYPE_DATA.expeditionCta}
                  </ArcadeButton>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "tech" && (
        <div className="space-y-4">
          <SectionHeader title={TECH_DATA.title} subtitle={TECH_DATA.subtitle} />

          <div className="space-y-3">
            {TECH_DATA.rationale.map((item) => (
              <div key={item.title} className="p-3 bg-[#0a0c0c] border-l-2 border-[#e9ecea]">
                <div className="font-bold text-[#e9ecea] text-xs uppercase mb-1">{item.title}</div>
                <p className="text-xs text-[#d4d8d6]/85">{item.body}</p>
              </div>
            ))}
          </div>

          <div className="border-t border-[#e9ecea]/20 pt-4 space-y-3">
            <div className="border-l-2 border-[#e9ecea] pl-2">
              <h4 className="text-xs font-bold text-[#e9ecea] uppercase">{TECH_DATA.scenographyHeading}</h4>
              <p className="text-[11px] text-[#b9bfbc]/75">{TECH_DATA.scenographySubtitle}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {TECH_DATA.scenographyCards.map((card) => (
                <div key={card.title} className="p-3 bg-[#0a0c0c] border border-[#e9ecea]/25">
                  <div className="font-bold text-[#e9ecea] mb-1 uppercase">{card.title}</div>
                  <p className="text-[#d4d8d6]/80">{card.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === "team" && (
        <div className="space-y-4">
          <SectionHeader title={TEAM_DATA.title} subtitle={TEAM_DATA.subtitle} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {TEAM_DATA.members.map((member) => (
              <div
                key={member.name}
                className={`p-3 bg-[#0a0c0c] ${
                  member.highlight ? "border-2 border-[#e9ecea]/70" : "border border-[#e9ecea]/35"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[#e9ecea] uppercase">{member.name}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[9px] font-bold ${
                      member.highlight
                        ? "bg-[#e9ecea] text-[#050606]"
                        : "bg-[#151818] text-[#d4d8d6] border border-[#e9ecea]/40"
                    }`}
                  >
                    {member.badge}
                  </span>
                </div>
                <p className="text-[#b9bfbc]/75 mb-1">
                  Concept: <strong className="text-white">{member.concept}</strong>
                </p>
                <p className="text-[#d4d8d6]/85 text-[11px]">{member.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
