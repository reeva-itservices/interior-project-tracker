"use client";

import { useParams } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";

interface DashboardShellProps {
  children: React.ReactNode;
  user: {
    email: string;
    full_name?: string;
    avatar_url?: string;
  };
  notificationCount: number;
}

export function DashboardShell({ children, user, notificationCount }: DashboardShellProps) {
  const params = useParams();
  const projectId = params?.projectId as string | undefined;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar projectId={projectId} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header user={user} notificationCount={notificationCount} />
        <main
          id="main-content"
          className="flex-1 overflow-y-auto pb-20 lg:pb-6"
        >
          <div className="mx-auto max-w-7xl p-4 lg:p-6">{children}</div>
        </main>
      </div>
      <MobileNav projectId={projectId} />
    </div>
  );
}
