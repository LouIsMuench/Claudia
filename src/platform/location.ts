import type { LocationSource } from './types'

// Geolocation needs a secure context: works on localhost (adb reverse) and HTTPS, not on http://<LAN-IP>.
export const locationSource: LocationSource = {
  current: () =>
    new Promise((resolve, reject) => {
      if (!window.isSecureContext || !navigator.geolocation)
        return reject(new Error('Dein Standort ist hier nicht verfügbar. Such deine Stadt einfach oben im Feld.'))
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ lat: Math.round(p.coords.latitude * 100) / 100, lon: Math.round(p.coords.longitude * 100) / 100 }),
        (e) =>
          reject(
            new Error(
              e.code === e.PERMISSION_DENIED
                ? 'Du hast den Standort nicht freigegeben. Such deine Stadt einfach oben im Feld.'
                : 'Ich konnte deinen Standort nicht bestimmen. Such deine Stadt einfach oben im Feld.',
            ),
          ),
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 3_600_000 },
      )
    }),
}
