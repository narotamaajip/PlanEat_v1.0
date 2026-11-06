/**
 * Date and Time utilities for PlanEat
 * Handles timezone-safe local date strings and meal time calculations.
 */

export function getLocalDateStr(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseMealTimeToMinutes(timeStr?: string): number | null {
  if (!timeStr) return null;
  const clean = timeStr.trim();
  
  // Format 1: "07:30 AM", "7:30 PM", "12:00 PM"
  const ampmMatch = clean.match(/^(\d{1,2}):(\d{2})(?:\s*([aApP][mM]))$/);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = parseInt(ampmMatch[2], 10);
    const meridiem = ampmMatch[3]?.toUpperCase();

    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;

    return hours * 60 + minutes;
  }

  // Format 2: 24-hour format "14:30" or "08:00"
  const h24Match = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (h24Match) {
    const hours = parseInt(h24Match[1], 10);
    const minutes = parseInt(h24Match[2], 10);
    return hours * 60 + minutes;
  }

  return null;
}

export function isMealOverdue(timeStr?: string, targetDateStr?: string): boolean {
  if (!timeStr) return false;
  const todayStr = getLocalDateStr();
  
  // If target date is strictly in the past
  if (targetDateStr && targetDateStr < todayStr) {
    return true;
  }

  // If target date is in the future, it cannot be overdue yet
  if (targetDateStr && targetDateStr > todayStr) {
    return false;
  }

  // Target date is today: compare current time to scheduled meal time
  const mealMinutes = parseMealTimeToMinutes(timeStr);
  if (mealMinutes === null) return false;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  return currentMinutes > mealMinutes;
}

export function formatTimeDiff(timeStr?: string): string {
  const mealMinutes = parseMealTimeToMinutes(timeStr);
  if (mealMinutes === null) return '';
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const diff = currentMinutes - mealMinutes;

  if (diff <= 0) return 'upcoming';
  if (diff < 60) return `${diff} min ago`;
  const hrs = Math.floor(diff / 60);
  const remMins = diff % 60;
  return remMins > 0 ? `${hrs}h ${remMins}m ago` : `${hrs}h ago`;
}
