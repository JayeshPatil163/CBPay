/**
 * Mock Oracle: INR → ALGO conversion utility.
 * In production, this would call a real price feed oracle or API.
 */

// Mock exchange rate: 1 ALGO = ₹15
const ALGO_TO_INR_RATE = 15

// Platform/TDS fee percentage
const PLATFORM_FEE_PERCENT = 1

export interface PaymentBreakdown {
  baseAmountINR: number
  feeINR: number
  totalINR: number
  algoRate: number
  baseAlgo: number
  feeAlgo: number
  totalAlgo: number
}

/**
 * Convert a fiat INR amount into an ALGO payment breakdown
 * including platform/TDS fee.
 */
export function calculatePayment(fiatAmountINR: number): PaymentBreakdown {
  const feeINR = Math.round(fiatAmountINR * PLATFORM_FEE_PERCENT) / 100
  const totalINR = fiatAmountINR + feeINR

  const baseAlgo = parseFloat((fiatAmountINR / ALGO_TO_INR_RATE).toFixed(2))
  const feeAlgo = parseFloat((feeINR / ALGO_TO_INR_RATE).toFixed(2))
  const totalAlgo = parseFloat((totalINR / ALGO_TO_INR_RATE).toFixed(2))

  return {
    baseAmountINR: fiatAmountINR,
    feeINR,
    totalINR,
    algoRate: ALGO_TO_INR_RATE,
    baseAlgo,
    feeAlgo,
    totalAlgo,
  }
}

/**
 * Convert ALGO amount to microAlgos (for transaction amounts).
 * 1 ALGO = 1,000,000 microAlgos
 */
export function algoToMicroAlgo(algo: number): number {
  return Math.round(algo * 1_000_000)
}

/**
 * Format an ALGO amount for display.
 */
export function formatAlgo(amount: number): string {
  return amount.toFixed(2)
}

/**
 * Format an INR amount for display.
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}
