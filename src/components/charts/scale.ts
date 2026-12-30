/** Divide un rango en pasos redondos (1, 2 o 5 × 10ⁿ). */
export function niceTicks(min: number, max: number, target = 4) {
  const span = max - min || 1
  const rough = span / target
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((factor) => factor * power).find((candidate) => candidate >= rough)!
  const start = Math.floor(min / step) * step
  const ticks: number[] = []
  for (let value = start; value < max + step; value += step) ticks.push(+value.toFixed(6))
  return ticks
}
