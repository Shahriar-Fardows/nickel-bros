"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Home,
  Building2,
  FileText,
  Settings,
  Tag,
  ChevronDown,
  LogOut,
  Landmark,
  MapPin,
  Image as ImageIcon,
  UserCheck,
  Users,
  Printer,
  X,
} from "lucide-react";
import Swal from "sweetalert2";
import { useAuth } from "@/lib/auth";
import { fileUrl } from "@/lib/api";

interface SidebarProps {
  /** Below `lg` the sidebar is an off-canvas drawer the shell opens. */
  open?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ open = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  // State to track expanded sections
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    RESIDENTIAL: true,
    "RESIDENTIAL WEB PAGES": true,
    INDUSTRIAL: true,
    "INDUSTRIAL WEB PAGES": true,
    MANAGEMENT: true,
    ADMIN: true,
  });

  const toggleSection = (sectionKey: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionKey]: !prev[sectionKey],
    }));
  };

  const handleLogout = () => {
    Swal.fire({
      title: "Logout?",
      text: "Are you sure you want to log out?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#fca311",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Yes, Logout",
    }).then(async (result) => {
      if (result.isConfirmed) {
        await logout();
        router.replace("/login");
      }
    });
  };

  // Initials come from the name, so the same person always shows the same
  // fallback (doc 15 §10).
  const initials =
    (user?.name ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "NB";

  interface NavSection {
    key: string;
    title: string;
    /** Small note beside the group heading, e.g. "(due next phase)". */
    subtitle?: string;
    items: {
      name: string;
      href: string;
      icon: React.ComponentType<{ className?: string }>;
    }[];
  }

  const navSections: NavSection[] = [
    {
      key: "RESIDENTIAL",
      title: "RESIDENTIAL",
      items: [
        { name: "Residential Listing", href: "/dashboard/residential-listing", icon: Home },
        { name: "Map Points", href: "/dashboard/map-points", icon: MapPin },
        { name: "Region Management", href: "/dashboard/region-management", icon: Settings },
        { name: "Print Sheet", href: "/dashboard/print-sheet", icon: Printer },
        { name: "Banner Tags", href: "/dashboard/banner-tags", icon: Tag },
      ],
    },
    {
      key: "RESIDENTIAL WEB PAGES",
      title: "RESIDENTIAL WEB PAGES",
      items: [
        { name: "All Pages", href: "/dashboard/website-pages", icon: FileText },
      ],
    },
    {
      key: "INDUSTRIAL",
      title: "INDUSTRIAL",
      items: [
        { name: "Industrial Portfolio", href: "/dashboard/industrial-portfolio", icon: Building2 },
        { name: "Download Portfolio", href: "/dashboard/download-portfolio", icon: FileText },
      ],
    },
    {
      key: "INDUSTRIAL WEB PAGES",
      title: "INDUSTRIAL WEB PAGES",
      items: [
        { name: "All Pages", href: "/dashboard/website-pages", icon: FileText },
      ],
    },
    {
      key: "MANAGEMENT",
      title: "MANAGEMENT",
      items: [
        { name: "Blog Management", href: "/dashboard/blog-management", icon: FileText },
        { name: "Move Museum", href: "/dashboard/move-museum", icon: Landmark },
        { name: "Media Gallery", href: "/dashboard/media-gallery", icon: ImageIcon },
      ],
    },
    {
      key: "ADMIN",
      title: "ADMIN",
      items: [
        { name: "Staff Training", href: "/dashboard/staff-training", icon: UserCheck },
        { name: "User Management", href: "/dashboard/user-management", icon: Users },
      ],
    },
  ];

  return (
    <aside
      id="dashboard-nav"
      aria-label="Dashboard"
      className={`w-64 text-gray-200 select-none shadow-xl border-r border-slate-800/50 bg-cover bg-center bg-no-repeat overflow-hidden bg-[#141b2d] flex flex-col justify-between
        fixed inset-y-0 left-0 z-50 transition-transform duration-200 ease-out
        ${open ? "translate-x-0" : "-translate-x-full"}
        lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 lg:transition-none`}
      style={{
        backgroundImage: "url('/deshbord_img/sidebar_bg_img.png')",
      }}
    >
      <div className="flex flex-col relative z-10 overflow-hidden h-full">
        {/* Top Logo Container */}
        <div className="p-4 shrink-0 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="absolute right-5 top-5 z-10 flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fca311] focus-visible:ring-offset-2 cursor-pointer lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="bg-white rounded-xl py-3.5 px-4 flex justify-center items-center shadow-md">
            <Image
              src="/login_Page_assisest/logo.png"
              alt="Nickel Bros Logo"
              width={220}
              height={65}
              className="h-11 w-auto object-contain"
              priority
            />
          </div>
        </div>

        {/* Scrollable Navigation Menu */}
        <nav className="flex-1 px-3 py-2 space-y-3.5 overflow-y-auto custom-scrollbar">
          {/* Top Home item */}
          <Link
            href="/dashboard"
            className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[16px] font-semibold transition-all duration-200 ease-out overflow-hidden ${
              pathname === "/dashboard"
                ? "bg-[#283248] text-white font-bold shadow-md"
                : "text-gray-200 hover:text-white hover:bg-white/10 hover:translate-x-0.5"
            }`}
          >
            {pathname === "/dashboard" && (
              <span className="absolute left-0 top-0 bottom-0 w-1 bg-[#fca311] rounded-r-md"></span>
            )}
            <LayoutGrid className="w-5 h-5 text-gray-200 shrink-0" />
            <span>Home</span>
          </Link>

          {/* Collapsible Category Sections */}
          {navSections.map((section) => {
            const isExpanded = expandedSections[section.key] ?? true;
            return (
              <div key={section.key} className="space-y-1">
                {/* Section Header with Chevron Toggle */}
                <button
                  onClick={() => toggleSection(section.key)}
                  className="w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-bold text-gray-300 tracking-wider uppercase hover:text-white transition-colors duration-200 cursor-pointer group"
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="group-hover:text-white transition-colors">
                      {section.title}
                    </span>
                    {section.subtitle && (
                      <span className="text-[10px] text-gray-400 font-normal lowercase tracking-normal">
                        {section.subtitle}
                      </span>
                    )}
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 text-gray-300 shrink-0 transition-transform duration-300 ease-in-out ${
                      isExpanded ? "rotate-0 text-white" : "-rotate-90"
                    }`}
                  />
                </button>

                {/* Smooth Grid Accordion Animation Container */}
                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    isExpanded
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0 pointer-events-none"
                  }`}
                >
                  <div className="overflow-hidden space-y-1 pl-1">
                    {section.items.map((item, itemIdx) => {
                      const Icon = item.icon;
                      const isActive =
                        pathname === item.href ||
                        (item.href !== "/dashboard" && pathname.startsWith(item.href));

                      return (
                        <Link
                          key={itemIdx}
                          href={item.href}
                          className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[16px] font-medium transition-all duration-200 ease-out overflow-hidden ${
                            isActive
                              ? "bg-[#283248] text-white font-bold shadow-md"
                              : "text-gray-200 hover:text-white hover:bg-white/10 hover:translate-x-0.5"
                          }`}
                        >
                          {isActive && (
                            <span className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#fca311] rounded-r-md"></span>
                          )}
                          <Icon
                            className={`w-5 h-5 shrink-0 transition-colors duration-150 ${
                              isActive ? "text-white" : "text-gray-300 group-hover:text-white"
                            }`}
                          />
                          <span className="truncate">{item.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
      </div>

      {/* User Profile Footer */}
      <div className="p-4 border-t border-slate-800/80 flex items-center justify-between bg-[#0f1523]/90 relative z-10 shrink-0">
        <div className="flex items-center gap-3 overflow-hidden">
          {user?.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fileUrl(user.avatar)}
              alt=""
              className="h-9 w-9 shrink-0 rounded-full object-cover shadow-sm"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-slate-900 shadow-sm">
              {initials}
            </div>
          )}
          <div className="flex flex-col truncate">
            <span className="truncate text-xs font-bold text-white">
              {user?.name ?? "—"}
            </span>
            <span className="truncate text-[11px] text-gray-300">
              {user?.email ?? ""}
            </span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="text-gray-300 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          title="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}
