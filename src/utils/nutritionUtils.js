/**
 * Simplified WHO Weight-for-Age Z-score (WAZ) approximation 
 * for children 0-60 months. 
 * 
 * Note: In a production app, we would use more precise WHO tables, 
 * but for this implementation we use a reasonable approximation 
 * as requested.
 */

// Theme colors are now passed dynamically to support reactive switching.

// Approximate Median Weight (kg) for boys by month (0, 3, 6, 9, 12, 18, 24, 30, 36, 42, 48, 54, 60)
const medianTable = {
  0: 3.3,
  3: 6.4,
  6: 7.9,
  9: 8.9,
  12: 9.6,
  18: 10.9,
  24: 12.2,
  36: 14.3,
  48: 16.3,
  60: 18.3,
};

export const calculateNutritionStatus = (weight, dob) => {
  if (!weight || !dob) return 'NORMAL';
  
  const birthDate = new Date(dob);
  const today = new Date();
  const months = (today.getFullYear() - birthDate.getFullYear()) * 12 + today.getMonth() - birthDate.getMonth();
  
  if (months > 60) return 'NORMAL'; // Logic applies to 0-5y children primarily

  // Find closest median month
  const medianMonths = Object.keys(medianTable).map(Number);
  const closestMonth = medianMonths.reduce((prev, curr) => 
    Math.abs(curr - months) < Math.abs(prev - months) ? curr : prev
  );
  
  const medianWeight = medianTable[closestMonth];
  
  // Standard Deviation approximation (approx 10-15% of median weight)
  const sd = medianWeight * 0.12; 
  
  const zScore = (weight - medianWeight) / sd;

  if (zScore < -3) return 'SAM';
  if (zScore < -2) return 'MAM';
  return 'NORMAL';
};

export const getStatusConfig = (statusStr, colors) => {
  if (!colors) return { label: 'Normal', color: '#4ADE80', bg: '#14532D' }; // Fallback safeguard
  switch (statusStr?.toUpperCase()) {
    case 'SAM': return { 
      label: 'SAM', 
      color: colors.status.sam.fg, 
      bg: colors.status.sam.bg 
    };
    case 'MAM': return { 
      label: 'MAM', 
      color: colors.status.mam.fg, 
      bg: colors.status.mam.bg 
    };
    default: return { 
      label: 'Normal', 
      color: colors.status.normal.fg, 
      bg: colors.status.normal.bg 
    };
  }
};
