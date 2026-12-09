import { describe, expect, it } from 'vitest'
import {
  businessLocalToUtcIso,
  formatDate,
  formatDuration,
  formatMoney,
  toYyyyMmDd,
} from './date'

describe('date and currency utilities', () => {
  it('formats cents into formatted currency strings', () => {
    expect(formatMoney(9500, 'USD')).toBe('$95.00')
    expect(formatMoney(0, 'USD')).toBe('$0.00')
    expect(formatMoney(1250, 'USD')).toBe('$12.50')
  })

  it('formats minutes into readable duration labels', () => {
    expect(formatDuration(30)).toBe('30 min')
    expect(formatDuration(60)).toBe('1 hr')
    expect(formatDuration(90)).toBe('1 hr 30 min')
  })

  it('formats date objects to YYYY-MM-DD in specific timezones', () => {
    const d = new Date('2026-12-10T02:00:00Z')
    // In America/New_York (UTC-5), this is 2026-12-09
    expect(toYyyyMmDd(d, 'America/New_York')).toBe('2026-12-09')
    // In UTC, this is 2026-12-10
    expect(toYyyyMmDd(d, 'UTC')).toBe('2026-12-10')
  })

  it('formats readable dates correctly', () => {
    const formatted = formatDate('2026-12-10T15:00:00Z', 'UTC')
    expect(formatted).toContain('Dec')
    expect(formatted).toContain('10')
    expect(formatted).toContain('2026')
  })

  it('converts local wall-clock time in timezone to UTC ISO', () => {
    const isoUtc = businessLocalToUtcIso('2026-06-15T10:00', 'UTC')
    expect(new Date(isoUtc).toISOString()).toBe('2026-06-15T10:00:00.000Z')
  })
})