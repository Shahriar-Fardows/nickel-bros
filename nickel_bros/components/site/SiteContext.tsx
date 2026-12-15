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

/**
 * Whether these sections are being drawn inside the page editor.
 *
 * A visitor and an editor want opposite things from a section the
 * renderer does not recognise. The editor has to say so — an invisible
 * section cannot be selected, moved or deleted. A visitor must never
 * be told; to them it is not a missing renderer, it is a hole in the
 * page with developer text in it.
 */
const InEditor = React.createContext(false);

export const useInEditor = () => React.useContext(InEditor);

export function EditorScope({ children }: { children: React.ReactNode }) {
  return <InEditor.Provider value={true}>{children}</InEditor.Provider>;
}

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
