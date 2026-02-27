"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import type { RealtimeChannel } from "@supabase/supabase-js";

/**
 * Subscribe to Supabase Realtime changes on a table.
 * Automatically refreshes the router (Server Components) on INSERT/UPDATE/DELETE.
 *
 * @param table   - The Postgres table name to subscribe to
 * @param filter  - Optional Postgres filter, e.g. "project_id=eq.abc-123"
 * @param enabled - Toggle subscription on/off (default: true)
 */
export function useRealtime(
  table: string,
  filter?: string,
  enabled = true
) {
  const router = useRouter();
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const channelName = filter ? `${table}:${filter}` : table;

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table,
          ...(filter ? { filter } : {}),
        },
        () => {
          // Refresh Server Components to pick up the change
          router.refresh();
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [table, filter, enabled, router]);

  return channelRef;
}
