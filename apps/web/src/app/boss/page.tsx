// The boss playtest, open to anyone with the link: a hub to walk, its bosses chosen at four standing stones. /boss?fight=warlord goes
// straight to one.

import type { Metadata } from "next";

import { trialOf } from "../../game/trials";
import { BossTrial } from "./BossTrial";

export const metadata: Metadata = {
  title: "Greyfall: Boss Playtest",
  description: "Ten bosses at four standing stones. Choose one and fight it.",
};

export default async function BossPage({ searchParams }: { searchParams: Promise<{ fight?: string | string[] }> }) {
  const { fight } = await searchParams;
  return <BossTrial fight={trialOf(String(fight))?.kind ?? "hub"} />;
}
