/**
 * Date utility functions for Divya's Kitchen
 * All dates are calculated in Asia/Kolkata timezone
 */

const TIMEZONE = 'Asia/Kolkata';

/** Days of the week: 0=Sunday ... 6=Saturday */
const SUNDAY = 0;
const MONDAY = 1;
const SATURDAY = 6;

/**
 * Get the current date/time in Asia/Kolkata timezone
 */
export function getBusinessNow(): Date {
  const now = new Date();
  // Create a date that represents "now" in IST
  const istString = now.toLocaleString('en-US', { timeZone: TIMEZONE });
  return new Date(istString);
}

/**
 * Get today's date as YYYY-MM-DD in IST
 */
export function getBusinessToday(): string {
  const now = new Date();
  return now.toLocaleDateString('en-CA', { timeZone: TIMEZONE }); // en-CA gives YYYY-MM-DD format
}

/**
 * Get a Date object representing the start of a day in IST
 */
export function toISTDate(dateStr: string): Date {
  // Parse YYYY-MM-DD and create a date at midnight IST
  const [year, month, day] = dateStr.split('-').map(Number);
  // IST is UTC+5:30, so midnight IST = previous day 18:30 UTC
  const utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
  utcDate.setMinutes(utcDate.getMinutes() - 330); // Subtract IST offset to get UTC
  // Actually, we want the date at midnight IST stored as UTC
  return new Date(Date.UTC(year, month - 1, day, -5, -30, 0));
}

/**
 * Format a Date to YYYY-MM-DD in IST
 */
export function formatDateIST(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: TIMEZONE });
}

/**
 * Format a date for display (e.g., "Monday, 2 December 2026")
 */
export function formatDateDisplay(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-IN', {
    timeZone: TIMEZONE,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Format a date short (e.g., "Mon, 2 Dec")
 */
export function formatDateShort(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-IN', {
    timeZone: TIMEZONE,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Get the day of week (0-6) for a date string in IST
 */
export function getDayOfWeek(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.getDay();
}

/**
 * Check if a date falls on a serving day (Monday-Saturday)
 */
export function isServingDay(dateStr: string): boolean {
  const dow = getDayOfWeek(dateStr);
  return dow !== SUNDAY;
}

/**
 * Add days to a date string, returning YYYY-MM-DD
 */
export function addDays(dateStr: string, days: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

/**
 * Get eligible serving dates for single orders.
 * Earliest = today + 2 calendar days
 * Latest = today + 5 calendar days
 * Only Monday–Saturday
 */
export function getEligibleServingDates(): string[] {
  const today = getBusinessToday();
  const dates: string[] = [];

  for (let i = 2; i <= 5; i++) {
    const dateStr = addDays(today, i);
    if (isServingDay(dateStr)) {
      dates.push(dateStr);
    }
  }

  return dates;
}

/**
 * Check if a given date is an eligible serving date
 */
export function isEligibleServingDate(dateStr: string): boolean {
  const eligible = getEligibleServingDates();
  return eligible.includes(dateStr);
}

/**
 * Get the next Monday for subscription start.
 * If today is Monday and before the cutoff, this Monday is returned.
 * If today is Monday after cutoff or any other day, the following Monday.
 * 
 * For simplicity, subscriptions always start on the NEXT upcoming Monday
 * (never today even if today is Monday, to allow payment verification time).
 */
export function getNextMonday(): string {
  const today = getBusinessToday();
  const dow = getDayOfWeek(today);
  
  let daysUntilMonday: number;
  if (dow === MONDAY) {
    // If today is Monday, next Monday is 7 days away
    daysUntilMonday = 7;
  } else if (dow === SUNDAY) {
    // Sunday → next day is Monday
    daysUntilMonday = 1;
  } else {
    // Tuesday(2)→6, Wed(3)→5, Thu(4)→4, Fri(5)→3, Sat(6)→2
    daysUntilMonday = (8 - dow) % 7;
    if (daysUntilMonday === 0) daysUntilMonday = 7;
  }

  return addDays(today, daysUntilMonday);
}

/**
 * Get the subscription cycle dates (Mon-Sat) for a given start Monday
 */
export function getSubscriptionCycleDates(startMonday: string): string[] {
  const dates: string[] = [];
  for (let i = 0; i < 6; i++) {
    dates.push(addDays(startMonday, i));
  }
  return dates;
}

/**
 * Get the end date (Saturday) for a subscription cycle starting on a Monday
 */
export function getSubscriptionEndDate(startMonday: string): string {
  return addDays(startMonday, 5); // Saturday
}

/**
 * Check if a meal's serving date can still be modified
 * Uses the same 2-day advance rule as single orders
 */
export function canModifyMeal(servingDateStr: string): boolean {
  const today = getBusinessToday();
  const todayParts = today.split('-').map(Number);
  const servingParts = servingDateStr.split('-').map(Number);
  
  const todayDate = new Date(todayParts[0], todayParts[1] - 1, todayParts[2]);
  const servingDate = new Date(servingParts[0], servingParts[1] - 1, servingParts[2]);
  
  const diffTime = servingDate.getTime() - todayDate.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays >= 2;
}

/**
 * Get the next serving day(s) to prepare for.
 * Kitchen prep shows today and next operating day.
 */
export function getKitchenPrepDates(): string[] {
  const today = getBusinessToday();
  const dates: string[] = [];
  
  // Today if it's a serving day
  if (isServingDay(today)) {
    dates.push(today);
  }
  
  // Find next operating day(s)
  for (let i = 1; i <= 3; i++) {
    const nextDate = addDays(today, i);
    if (isServingDay(nextDate)) {
      dates.push(nextDate);
      break;
    }
  }
  
  // On Saturday or Sunday, also show the day after the next operating day
  const dow = getDayOfWeek(today);
  if (dow === SATURDAY || dow === SUNDAY) {
    // Show Monday and Tuesday
    for (let i = 1; i <= 3; i++) {
      const nextDate = addDays(today, i);
      if (isServingDay(nextDate) && !dates.includes(nextDate)) {
        dates.push(nextDate);
        break;
      }
    }
  }
  
  return dates;
}

/**
 * Get a human-friendly day name
 */
export function getDayName(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  return d.toLocaleDateString('en-IN', { weekday: 'long' });
}
