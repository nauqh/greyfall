"use client";

import { useState } from "react";

import { readyTrial, trialOf, type Trial } from "../../game/trials";
import { AreaView } from "../atlas/views";

export function BossTrial({ fight }: { fight: Trial }) {
  // Before the view's first render, which already reads the save.
  useState(() => typeof window !== "undefined" && readyTrial(fight));
  return <AreaView area={trialOf(fight)?.area ?? "ingle"} trial={fight} />;
}
