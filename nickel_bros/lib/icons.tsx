"use client";

import React from "react";
import {
  Anchor,
  ArrowUpFromLine,
  Award,
  BadgeCheck,
  Boxes,
  Building2,
  Calendar,
  CircleCheckBig,
  ClipboardCheck,
  Clock,
  Compass,
  Construction,
  Container,
  Droplet,
  FileCheck2,
  Forklift,
  Gauge,
  Hammer,
  HardHat,
  House,
  Layers,
  Leaf,
  Lightbulb,
  Map,
  MapPin,
  Milestone,
  MoveHorizontal,
  Package,
  Phone,
  Recycle,
  Route,
  Ruler,
  Scale,
  ShieldCheck,
  Ship,
  TreePine,
  TrendingUp,
  TriangleAlert,
  Truck,
  Users,
  Warehouse,
  Waves,
  Weight,
  Wrench,
} from "lucide-react";
import { FileRef } from "./types";

/**
 * The icon library offered in the page editor.
 *
 * One family throughout (Lucide, the same set the admin shell uses) so icons
 * never read as a collage — a mixed-family grid is the fastest way to make a
 * page look assembled rather than designed. Grouped because a flat wall of
 * forty icons is harder to search than five short shelves.
 */

export type IconValue = string | FileRef | null | undefined;

type IconComponent = React.ComponentType<{ className?: string }>;

export const ICON_GROUPS: { name: string; icons: Record<string, IconComponent> }[] = [
  {
    name: "Moving & lifting",
    icons: {
      truck: Truck,
      forklift: Forklift,
      crane: Construction,
      lift: ArrowUpFromLine,
      shift: MoveHorizontal,
      weight: Weight,
      container: Container,
      package: Package,
      boxes: Boxes,
    },
  },
  {
    name: "Buildings",
    icons: {
      house: House,
      building: Building2,
      warehouse: Warehouse,
      layers: Layers,
      foundation: Milestone,
    },
  },
  {
    name: "Site & crew",
    icons: {
      hardhat: HardHat,
      wrench: Wrench,
      hammer: Hammer,
      ruler: Ruler,
      gauge: Gauge,
      crew: Users,
    },
  },
  {
    name: "Route & place",
    icons: {
      route: Route,
      map: Map,
      pin: MapPin,
      compass: Compass,
      barge: Ship,
      anchor: Anchor,
      water: Waves,
    },
  },
  {
    name: "Process & proof",
    icons: {
      checklist: ClipboardCheck,
      permit: FileCheck2,
      shield: ShieldCheck,
      certified: BadgeCheck,
      award: Award,
      tick: CircleCheckBig,
      caution: TriangleAlert,
      scale: Scale,
      calendar: Calendar,
      clock: Clock,
      phone: Phone,
      growth: TrendingUp,
      idea: Lightbulb,
      recycle: Recycle,
      leaf: Leaf,
      tree: TreePine,
      water_drop: Droplet,
    },
  },
];

/** Flat lookup for rendering a stored icon name. */
export const ICONS: Record<string, IconComponent> = Object.assign(
  {},
  ...ICON_GROUPS.map((group) => group.icons)
);

export const ICON_NAMES = Object.keys(ICONS);

/** An uploaded SVG is stored as a file; a library pick is stored as a name. */
export const isUploadedIcon = (value: IconValue): value is FileRef =>
  !!value && typeof value === "object" && "url" in value;
