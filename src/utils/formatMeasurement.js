/**
 * Formatting utilities for measurements and ages.
 * Import these everywhere measurements or ages are displayed.
 */

/**
 * Format a numeric measurement to 1 decimal place with unit.
 * @param {number|string} value - The measurement value
 * @param {string} unit - The unit (e.g. 'kg', 'cm', 'mm')
 * @returns {string} Formatted string like "12.5 kg", or "—" if invalid
 */
export const formatMeasurement = (value, unit = '') => {
  if (value === null || value === undefined || value === '') return '—';
  const num = parseFloat(value);
  if (isNaN(num)) return '—';
  return `${num.toFixed(1)}${unit ? ' ' + unit : ''}`;
};

/**
 * Calculate and format age from a date of birth string.
 * @param {string} dob - ISO date string or parseable date
 * @returns {string} "14 months" or "3y 2m" or "—"
 */
export const formatAge = (dob) => {
  if (!dob) return '—';
  const birthDate = new Date(dob);
  if (isNaN(birthDate.getTime())) return '—';

  const today = new Date();
  const totalMonths =
    (today.getFullYear() - birthDate.getFullYear()) * 12 +
    today.getMonth() - birthDate.getMonth();
  
  if (totalMonths < 0) return '—';

  if (totalMonths < 24) {
    return `${totalMonths} month${totalMonths !== 1 ? 's' : ''}`;
  }

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  return months > 0
    ? `${years}y ${months}m`
    : `${years} year${years !== 1 ? 's' : ''}`;
};

/**
 * Calculate age in months from a date of birth string.
 * @param {string} dob - ISO date string
 * @returns {number|null}
 */
export const getAgeInMonths = (dob) => {
  if (!dob) return null;
  const birthDate = new Date(dob);
  if (isNaN(birthDate.getTime())) return null;
  const today = new Date();
  return (today.getFullYear() - birthDate.getFullYear()) * 12 +
    today.getMonth() - birthDate.getMonth();
};
