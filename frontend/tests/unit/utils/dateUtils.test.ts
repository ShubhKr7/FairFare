// Unit test for dateUtils utility functions
import { describe, it, expect } from 'vitest'
import { formatDateForPicker, MONTH_NAMES } from '../../../src/utils/dateUtils'

describe('dateUtils', () => {
  it('returns empty string for nullish input', () => {
    expect(formatDateForPicker(null)).toBe('')
    expect(formatDateForPicker(undefined)).toBe('')
  })

  it('returns empty string for invalid date', () => {
    expect(formatDateForPicker('not-a-date')).toBe('')
  })

  it('formats a valid ISO date to YYYY-MM-DD', () => {
    expect(formatDateForPicker('2024-06-15T10:30:00Z')).toBe('2024-06-15')
  })

  it('formats a Date object to YYYY-MM-DD', () => {
    const d = new Date('2025-01-01')
    expect(formatDateForPicker(d)).toBe('2025-01-01')
  })

  it('MONTH_NAMES contains all 12 month names', () => {
    expect(MONTH_NAMES).toEqual([
      'January', 'February', 'March', 'April',
      'May', 'June', 'July', 'August',
      'September', 'October', 'November', 'December',
    ])
  })
})