// Sweet Spot Moorhuhn: Nachschub treffbarer Ziele über alle Bahnen = supplyFactor × höchste Feuerleistung EINES Spielers
export const SPAWNER_DELAY = 0.5, KILL_DELAY = 0.05;
// Grundwerte plus Abweichungen der Variante
export const variant = (P, v) => ({ ...P.variants[v], weapon: { ...P.weapon, ...P.variants[v].weapon }, spawning: { ...P.spawning, ...P.variants[v].spawning } });
export function balance(P, C) {
  const w = C.weapon, S = C.spawning, pool = P.targets.flatMap(t => Array(Math.max(1, Math.round(t.weight / 4))).fill(t)); // so zieht der Spawner
  const capacity = w.shotsPerMagazine / ((w.shotsPerMagazine - 1) * w.cooldownSeconds + w.reloadSeconds); // Schüsse/s auf Dauer
  const share = pool.filter(t => t.points > 0).length / pool.length, up = pool.reduce((a, t) => a + t.upSeconds, 0) / pool.length;
  const visible = S.riseSeconds + up + S.sinkSeconds + KILL_DELAY, slots = P.round.lanes * S.targetsPerLane; let interval = S.intervalSeconds;
  if (S.supplyFactor) { // Pause unten so wählen, dass der Nachschub stimmt
    const mean = slots * share / (S.supplyFactor * capacity) - visible, min = interval.min; if (mean < min) throw new Error(`Zu wenige Plätze: targetsPerLane erhöhen (Pause wäre ${mean.toFixed(2)} s)`);
    interval = { min, max: +(2 * mean - min).toFixed(2) };
  }
  return { pool, capacity, share, interval, good: slots * share / ((interval.min + interval.max) / 2 + visible) };
}
