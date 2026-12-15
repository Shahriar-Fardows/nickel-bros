"use client";

import React from "react";

/**
 * Whether the motion layer is running around these sections.
 *
 * Most of the choreography attaches from outside, by `data-nb` marks, and
 * the sections never need to know. One thing does: a row that loops
 * forever is printed twice so the loop has no seam, and those second
 * copies are meaningless — worse than meaningless, they are duplicate
 * logos to click — when nothing is moving.
 *
 * False by default, so a section drawn on its own gets the plain reading.
 */
const MotionRunning = React.createContext(false);

export const useMotionRunning = () => React.useContext(MotionRunning);

export function MotionScope({
  running,
  children,
}: {
  running: boolean;
  children: React.ReactNode;
}) {
  return (
    <MotionRunning.Provider value={running}>{children}</MotionRunning.Provider>
  );
}
