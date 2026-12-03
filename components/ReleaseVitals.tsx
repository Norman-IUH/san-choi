"use client";

import { useReportWebVitals } from "next/web-vitals";
import { recordReleaseMetric } from "@/lib/release-metrics";

function report({ name, value }: { name: string; value: number }) {
  if (name === "LCP" || name === "INP" || name === "CLS") recordReleaseMetric(name, value);
}

export function ReleaseVitals() {
  useReportWebVitals(report);
  return null;
}
