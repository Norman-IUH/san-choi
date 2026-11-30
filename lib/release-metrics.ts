export const releaseDiagnostics = process.env.NEXT_PUBLIC_RELEASE_DIAGNOSTICS === "1";

export function recordReleaseMetric(name: "LCP" | "INP" | "CLS" | "api-error-count" | "api-recovery-ms" | "socket-disconnect-count" | "socket-reconnect-ms", value: number) {
  if (!releaseDiagnostics || !Number.isFinite(value)) return;
  const key = "sanchoi:" + name;
  const previous = name.endsWith("-count") ? (performance.getEntriesByName(key, "mark").at(-1) as PerformanceMark | undefined)?.detail ?? 0 : 0;
  performance.clearMarks(key);
  performance.mark(key, { detail: value + previous });
}
