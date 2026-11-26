
type HeroPerformanceSample = {
  operation: string;
  durationMs: number;
  startedAtMs: number;
};

const PROFILE_PARAM = "heroPerf";
const MEASURE_PREFIX = "PortfolioHero:";

export function createHeroProfiler() {
  const enabled =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get(
      PROFILE_PARAM,
    ) === "1";

  const origin = performance.now();
  const samples: HeroPerformanceSample[] = [];

  function record(
    operation: string,
    start: number,
    end: number,
  ): void {
    if (!enabled) return;

    const durationMs = end - start;

    samples.push({
      operation,
      durationMs,
      startedAtMs: start - origin,
    });

    performance.measure(
      `${MEASURE_PREFIX}${operation}`,
      { start, end },
    );

    console.info(
      `[HeroPerf] ${operation}: ${durationMs.toFixed(2)} ms`,
    );
  }

  function time<T>(
    operation: string,
    task: () => T,
  ): T {
    if (!enabled) return task();

    const start = performance.now();

    try {
      return task();
    } finally {
      record(operation, start, performance.now());
    }
  }

  async function timeAsync<T>(
    operation: string,
    task: () => Promise<T>,
  ): Promise<T> {
    if (!enabled) return task();

    const start = performance.now();

    try {
      return await task();
    } finally {
      record(operation, start, performance.now());
    }
  }

  function report(): void {
    if (!enabled) return;

    console.table(
      [...samples].sort(
        (a, b) => b.durationMs - a.durationMs,
      ),
    );
  }

  return {
    enabled,
    time,
    timeAsync,
    report,
  };
}
