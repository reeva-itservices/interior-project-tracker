"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  FolderKanban,
  LayoutDashboard,
  DollarSign,
  FileText,
  Users,
  AlertTriangle,
  Settings,
  Bell,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

/** Top-level nav items (no project context) */
export const TOP_NAV: NavItem[] = [
  { label: "Projects", href: "/", icon: Home },
  { label: "Notifications", href: "/notifications", icon: Bell },
];

/** Project-level nav items (requires [projectId] in path) */
export function getProjectNav(projectId: string): NavItem[] {
  const base = `/projects/${projectId}`;
  return [
    { label: "Overview", href: base, icon: LayoutDashboard },
    { label: "Rooms", href: `${base}/rooms`, icon: Home },
    { label: "Tasks", href: `${base}/tasks`, icon: FolderKanban },
    { label: "Budget", href: `${base}/budget`, icon: DollarSign },
    { label: "Documents", href: `${base}/documents`, icon: FileText },
    { label: "Agencies", href: `${base}/agencies`, icon: Users },
    { label: "Snags", href: `${base}/snags`, icon: AlertTriangle },
    { label: "Settings", href: `${base}/settings`, icon: Settings },
  ];
}

interface SidebarProps {
  projectId?: string;
}

export function Sidebar({ projectId }: SidebarProps) {
  const pathname = usePathname();

  const navItems = projectId ? getProjectNav(projectId) : TOP_NAV;

  return (
    <aside
      className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar lg:block"
      aria-label="Main navigation"
    >
      <div className="flex h-full flex-col">
        {/* Logo / Brand */}
        <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Home className="h-4 w-4" />
          </div>
          <span className="font-heading text-sm font-semibold text-sidebar-foreground">
            Interior Tracker
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-4">
          {projectId && (
            <Link
              href="/"
              className="mb-4 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            >
              ← All Projects
            </Link>
          )}
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
