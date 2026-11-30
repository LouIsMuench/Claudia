/** A short tick when a gesture commits. No-op where vibration is missing (iOS, desktop). */
export function tick() {
  navigator.vibrate?.(12)
}
