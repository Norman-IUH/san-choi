"use client";

import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { recordReleaseMetric } from "@/lib/release-metrics";

let roomClient: ReturnType<typeof createClient> | undefined;

export function useRoomRefresh(topic: string | undefined, load: (isCurrent: () => boolean) => Promise<void>, intervalMs: number) {
  const [connection, setConnection] = useState("Đang kết nối");
  useEffect(() => {
    if (!topic) return;
    let disposed = false;
    let running = false;
    let queued = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let subscribed = false;
    let disconnectedAt: number | undefined;
    let failedRefreshAt: number | undefined;
    const refresh = () => {
      if (disposed || timer) return;
      if (running) {
        queued = true;
        return;
      }
      timer = setTimeout(async () => {
        timer = undefined;
        if (disposed) return;
        running = true;
        try {
          await load(() => !disposed);
          if (!disposed && failedRefreshAt !== undefined) {
            recordReleaseMetric("api-recovery-ms", performance.now() - failedRefreshAt);
            failedRefreshAt = undefined;
            setConnection(subscribed ? "Đã kết nối trực tiếp" : "Đang đồng bộ định kỳ");
          }
        } catch {
          if (!disposed) {
            recordReleaseMetric("api-error-count", 1);
            failedRefreshAt ??= performance.now();
            setConnection("Đang thử kết nối lại");
          }
        }
        finally {
          running = false;
          if (queued) {
            queued = false;
            refresh();
          }
        }
      }, 250);
    };
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (url && key && !roomClient) roomClient = createClient(url, key, { auth: {
      storageKey: "sanch-room-realtime", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false,
    } });
    const db = roomClient;
    const channel = db?.channel(topic).on("broadcast", { event: "refresh" }, () => {
      if (!disposed) setConnection("Đã nhận cập nhật trực tiếp");
      refresh();
    }).subscribe(status => {
      if (disposed) return;
      if (status === "SUBSCRIBED") {
        if (disconnectedAt !== undefined) recordReleaseMetric("socket-reconnect-ms", performance.now() - disconnectedAt);
        disconnectedAt = undefined;
        subscribed = true;
        setConnection("Đã kết nối trực tiếp");
        refresh();
      } else {
        if (subscribed) {
          disconnectedAt = performance.now();
          recordReleaseMetric("socket-disconnect-count", 1);
        }
        subscribed = false;
        setConnection("Đang đồng bộ định kỳ");
      }
    });
    const interval = setInterval(refresh, intervalMs);
    window.addEventListener("online", refresh);
    return () => {
      disposed = true;
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener("online", refresh);
      if (channel) void db?.removeChannel(channel);
    };
  }, [topic, load, intervalMs]);
  return connection;
}
