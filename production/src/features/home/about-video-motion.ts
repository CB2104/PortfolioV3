const anchors = [[0, 0], [.16, .625], [.30, 29 / 24], [.38, 80 / 24], [.50, 4], [.62, 111 / 24], [.70, 162 / 24], [.85, 7.375], [1, 191 / 24]] as const;

export function aboutVideoTime(progress: number): number {
  const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  for (let i = 1; i < anchors.length; i++) {
    const [end, endTime] = anchors[i];
    const [start, startTime] = anchors[i - 1];
    if (p <= end) return startTime + (endTime - startTime) * (p - start) / (end - start);
  }
  return anchors[anchors.length - 1][1];
}

/** Inverse of aboutVideoTime; both share the same strictly increasing anchors. */
export function aboutVideoProgress(time: number): number {
  const last = anchors[anchors.length - 1];
  const t = Number.isFinite(time) ? Math.max(0, Math.min(last[1], time)) : 0;
  for (let i = 1; i < anchors.length; i++) {
    const [end, endTime] = anchors[i];
    const [start, startTime] = anchors[i - 1];
    if (t <= endTime) return start + (end - start) * (t - startTime) / (endTime - startTime);
  }
  return last[0];
}
