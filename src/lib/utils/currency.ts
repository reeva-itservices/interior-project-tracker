/**
 * Currency and financial utility functions.
 * Configured for INR by default — change CURRENCY_CONFIG for other locales.
 */

export const CURRENCY_CONFIG = {
  locale: "en-IN",
  currency: "INR",
  gstRate: 0.18, // 18% GST — change as needed
} as const;

/**
 * Format a number as a currency string (e.g., ₹1,23,456.00)
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat(CURRENCY_CONFIG.locale, {
    style: "currency",
    currency: CURRENCY_CONFIG.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Format a number as a compact currency string (e.g., ₹1.23L)
 */
export function formatCurrencyCompact(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)}Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)}L`;
  }
  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(1)}K`;
  }
  return formatCurrency(amount);
}

/**
 * Calculate GST amount for a given base amount.
 */
export function calculateGST(baseAmount: number, rate?: number): number {
  return baseAmount * (rate ?? CURRENCY_CONFIG.gstRate);
}

/**
 * Calculate total including GST.
 */
export function amountWithGST(baseAmount: number, rate?: number): number {
  return baseAmount + calculateGST(baseAmount, rate);
}

/**
 * Calculate percentage spent of a budget.
 */
export function budgetPercentage(spent: number, budget: number): number {
  if (budget <= 0) return 0;
  return Math.min(Math.round((spent / budget) * 100), 100);
}

/**
 * Get a budget health color class based on percentage spent.
 */
export function budgetHealthColor(percentage: number): string {
  if (percentage <= 60) return "text-primary"; // Sage green — healthy
  if (percentage <= 85) return "text-secondary-foreground"; // Warm — caution
  return "text-destructive"; // Terracotta — over budget
}
