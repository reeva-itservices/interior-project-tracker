"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  FolderKanban,
  DollarSign,
  FileText,
  MoreHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileNavProps {
  projectId?: string;
}

export function MobileNav({ projectId }: MobileNavProps) {
  const pathname = usePathname();

  const items = projectId
    ? [
        { label: "Overview", href: `/projects/${projectId}`, icon: Home },
        { label: "Rooms", href: `/projects/${projectId}/rooms`, icon: Home },
        { label: "Tasks", href: `/projects/${projectId}/tasks`, icon: FolderKanban },
        { label: "Budget", href: `/projects/${projectId}/budget`, icon: DollarSign },
        { label: "More", href: `/projects/${projectId}/documents`, icon: MoreHorizontal },
      ]
    : [
        { label: "Home", href: "/", icon: Home },
        { label: "Docs", href: "#", icon: FileText },
        { label: "Budget", href: "#", icon: DollarSign },
        { label: "More", href: "#", icon: MoreHorizontal },
      ];

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card lg:hidden"
      aria-label="Mobile navigation"
    >
      <div className="flex items-center justify-around py-2">
        {items.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "flex min-w-[44px] flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 text-xs transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
              aria-current={isActive ? "page" : undefined}
            >
              <item.icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
