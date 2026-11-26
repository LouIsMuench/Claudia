import { afterEach, expect, test, vi } from 'vitest'
import { fetchTripWeather, forecastChanged, parseDaily } from './tripWeather'

afterEach(() => vi.unstubAllGlobals())

const daily = (time: string[], max: number[], min: number[], sum: number[], prob?: number[]) => ({
  daily: { time, apparent_temperature_max: max, apparent_temperature_min: min, precipitation_sum: sum, ...(prob ? { precipitation_probability_max: prob } : {}) },
})

test('daily values: felt temperature is the mean of max and min, rain from probability or 1 mm', () => {
  expect(parseDaily(daily(['2026-12-01', '2026-12-02'], [12, 8], [4, 2], [0, 3], [20, 10]))).toEqual([
    { date: '2026-12-01', feelsLike: 8, rain: false },
    { date: '2026-12-02', feelsLike: 5, rain: true },
  ])
  expect(parseDaily(daily(['2026-12-01'], [10], [0], [0], [60]))[0]!.rain).toBe(true)
  expect(() => parseDaily(daily(['2026-12-01'], [10], [0], []))).toThrow('bad weather data')
})

test('near trips use the forecast, far trips last year shifted onto the trip dates, a trip across the limit both', async () => {
  const fetchMock = vi.fn<(url: string) => Promise<Response>>(async (url) => {
    const u = new URL(url)
    const from = u.searchParams.get('start_date')!
    return new Response(JSON.stringify(daily([from], [10], [6], [0], u.host === 'api.open-meteo.com' ? [0] : undefined)))
  })
  vi.stubGlobal('fetch', fetchMock)
  const place = { lat: 38.7, lon: -9.1 }

  const near = await fetchTripWeather(place, '2026-11-30', '2026-11-30', '2026-11-26')
  expect(near).toEqual([{ date: '2026-11-30', feelsLike: 8, rain: false, source: 'forecast' }])
  expect(String(fetchMock.mock.calls[0]![0])).toMatch(/^https:\/\/api\.open-meteo\.com\/v1\/forecast\?.*start_date=2026-11-30&end_date=2026-11-30/)

  fetchMock.mockClear()
  const far = await fetchTripWeather(place, '2027-03-01', '2027-03-01', '2026-11-26')
  expect(far).toEqual([{ date: '2027-03-01', feelsLike: 8, rain: false, source: 'lastYear' }])
  expect(String(fetchMock.mock.calls[0]![0])).toMatch(/^https:\/\/archive-api\.open-meteo\.com\/v1\/archive\?.*start_date=2026-03-01&end_date=2026-03-01/)

  fetchMock.mockClear()
  await fetchTripWeather(place, '2026-12-10', '2026-12-14', '2026-11-26')
  const urls = fetchMock.mock.calls.map((c) => String(c[0]))
  expect(urls[0]).toContain('start_date=2026-12-10&end_date=2026-12-11')
  expect(urls[1]).toContain('archive-api')
  expect(urls[1]).toContain('start_date=2025-12-12&end_date=2025-12-14')
})

test('a forecast that now differs clearly from last year asks her to check the outfits', () => {
  const stored = [{ date: '2026-12-10', feelsLike: 8, rain: false, source: 'lastYear' as const }]
  expect(forecastChanged(stored, [{ date: '2026-12-10', feelsLike: 10, rain: false, source: 'forecast' }])).toBe(false)
  expect(forecastChanged(stored, [{ date: '2026-12-10', feelsLike: 2, rain: false, source: 'forecast' }])).toBe(true)
  expect(forecastChanged(stored, [{ date: '2026-12-10', feelsLike: 8, rain: true, source: 'forecast' }])).toBe(true)
  // last year against last year is no news
  expect(forecastChanged(stored, [{ date: '2026-12-10', feelsLike: 0, rain: true, source: 'lastYear' }])).toBe(false)
})
