export default function calcSpeed(words: number, start: number, end: number) {
  if (!start || !end || end <= start) return 0

  const minutes = (end - start) / 60000
  return Math.round(words / minutes)
}
