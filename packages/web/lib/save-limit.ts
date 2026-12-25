/** Lets one person save a few times in a while. It lives in memory: there is one website, and a restart may forget. */
export function createSaveLimit(allowed: number, windowMs: number, now: () => number = Date.now) {
  const saves = new Map<string, number[]>()
  return function maySave(personId: string): boolean {
    const since = now() - windowMs
    for (const [id, times] of saves) if ((times.at(-1) ?? 0) <= since) saves.delete(id)
    const recent = (saves.get(personId) ?? []).filter((time) => time > since)
    if (recent.length >= allowed) return false
    saves.set(personId, [...recent, now()])
    return true
  }
}
