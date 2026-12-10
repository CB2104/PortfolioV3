/** Pure geometry: odd dimensions center the marker; overscan covers every edge. */
export function getPreloaderGrid(width: number, height: number) {
  const desktop = width > 1024;
  const tileSize = Math.min(desktop ? 80 : 40, width / (desktop ? 9 : 5));
  const odd = (n: number) => n % 2 === 0 ? n + 1 : n;
  return {
    columns: odd(Math.max(5, Math.ceil(width / tileSize))) + 2,
    rows: odd(Math.max(5, Math.ceil(height / tileSize))) + 2,
    tileSize,
  };
}
