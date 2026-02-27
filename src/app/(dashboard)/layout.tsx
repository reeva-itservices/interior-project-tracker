import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { DashboardShell } from "./dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Fetch profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // Fetch unread notification count
  const { count: notificationCount } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("is_read", false);

  const userData = {
    email: user.email ?? "",
    full_name: profile?.full_name ?? user.user_metadata?.full_name ?? "",
    avatar_url: profile?.avatar_url ?? user.user_metadata?.avatar_url ?? "",
  };

  return (
    <DashboardShell user={userData} notificationCount={notificationCount ?? 0}>
      {children}
    </DashboardShell>
  );
}
