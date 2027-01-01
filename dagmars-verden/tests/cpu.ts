/** What fn costs this process in ms, best of `times`: not the clock on the wall, so that other work on the machine does not decide. */
export function cost(fn: () => void, times = 3): number {
  let best = Infinity;
  for (let i = 0; i < times; i++) { const from = process.cpuUsage(); fn(); const { user, system } = process.cpuUsage(from); best = Math.min(best, (user + system) / 1000); }
  return best;
}
