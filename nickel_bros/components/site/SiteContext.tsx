"use client";

import React from "react";

/**
 * Whether these sections are being drawn as the live site.
 *
 * The same components draw the editor's preview, and a few of them need
 * to know which: a row that loops forever is printed twice so the loop
 * has no seam, but in the editor there is no loop, and a second copy of
 * every logo would only be clipped off the edge and confuse the person
 * trying to click the first one.
 *
 * False by default, so the editor gets the plain reading without having
 * to say anything. Only the site says otherwise.
 */
const OnSite = React.createContext(false);

export const useOnSite = () => React.useContext(OnSite);

export function SiteScope({ children }: { children: React.ReactNode }) {
  return <OnSite.Provider value={true}>{children}</OnSite.Provider>;
}
