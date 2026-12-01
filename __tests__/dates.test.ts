import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getBusinessToday,
  isServingDay,
  getEligibleServingDates,
  isEligibleServingDate,
  getNextMonday,
  getSubscriptionCycleDates,
  getSubscriptionEndDate,
  canModifyMeal,
  addDays,
} from '@/lib/dates';

describe('Date & Scheduling Business Logic (Asia/Kolkata)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rejects Sunday as a serving day and accepts Monday-Saturday', () => {
    // 2026-11-29 is Sunday, 2026-11-30 is Monday, 2026-12-05 is Saturday
    expect(isServingDay('2026-11-29')).toBe(false);
    expect(isServingDay('2026-11-30')).toBe(true);
    expect(isServingDay('2026-12-01')).toBe(true);
    expect(isServingDay('2026-12-02')).toBe(true);
    expect(isServingDay('2026-12-03')).toBe(true);
    expect(isServingDay('2026-12-04')).toBe(true);
    expect(isServingDay('2026-12-05')).toBe(true);
  });

  it('calculates eligible serving dates 2-5 days ahead excluding Sunday', () => {
    // Monday 2026-11-30 10:00 IST -> Wed Dec 2, Thu Dec 3, Fri Dec 4, Sat Dec 5
    vi.setSystemTime(new Date('2026-11-30T10:00:00+05:30'));
    expect(getBusinessToday()).toBe('2026-11-30');
    const eligibleMon = getEligibleServingDates();
    expect(eligibleMon).toEqual(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']);
    expect(isEligibleServingDate('2026-12-01')).toBe(false); // 1 day ahead (too soon)
    expect(isEligibleServingDate('2026-12-06')).toBe(false); // Sunday
    expect(isEligibleServingDate('2026-12-07')).toBe(false); // 7 days ahead (too far)

    // Wednesday 2026-12-02 10:00 IST -> Fri Dec 4, Sat Dec 5, (skip Sun Dec 6), Mon Dec 7
    vi.setSystemTime(new Date('2026-12-02T10:00:00+05:30'));
    const eligibleWed = getEligibleServingDates();
    expect(eligibleWed).toEqual(['2026-12-04', '2026-12-05', '2026-12-07']);

    // Sunday 2026-11-29 10:00 IST -> Tue Dec 1, Wed Dec 2, Thu Dec 3, Fri Dec 4
    vi.setSystemTime(new Date('2026-11-29T10:00:00+05:30'));
    const eligibleSun = getEligibleServingDates();
    expect(eligibleSun).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
  });

  it('calculates next Monday for subscription start date', () => {
    // Sunday 2026-11-29 -> Monday 2026-11-30
    vi.setSystemTime(new Date('2026-11-29T10:00:00+05:30'));
    expect(getNextMonday()).toBe('2026-11-30');

    // Monday 2026-11-30 -> Following Monday 2026-12-07
    vi.setSystemTime(new Date('2026-11-30T10:00:00+05:30'));
    expect(getNextMonday()).toBe('2026-12-07');

    // Wednesday 2026-12-02 -> Monday 2026-12-07
    vi.setSystemTime(new Date('2026-12-02T10:00:00+05:30'));
    expect(getNextMonday()).toBe('2026-12-07');
  });

  it('generates 6 Monday-Saturday dates for a subscription cycle', () => {
    const dates = getSubscriptionCycleDates('2026-11-30');
    expect(dates).toEqual([
      '2026-11-30', // Mon
      '2026-12-01', // Tue
      '2026-12-02', // Wed
      '2026-12-03', // Thu
      '2026-12-04', // Fri
      '2026-12-05', // Sat
    ]);
    expect(getSubscriptionEndDate('2026-11-30')).toBe('2026-12-05');
  });

  it('enforces 2-day advance cutoff for meal modification', () => {
    // Today is Monday 2026-11-30
    vi.setSystemTime(new Date('2026-11-30T10:00:00+05:30'));
    expect(canModifyMeal('2026-11-30')).toBe(false); // Same day
    expect(canModifyMeal('2026-12-01')).toBe(false); // 1 day ahead
    expect(canModifyMeal('2026-12-02')).toBe(true);  // 2 days ahead
    expect(canModifyMeal('2026-12-05')).toBe(true);  // 5 days ahead
  });

  it('adds days accurately across month boundaries', () => {
    expect(addDays('2026-11-29', 2)).toBe('2026-12-01');
  });
});
