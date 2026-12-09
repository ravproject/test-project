import { describe, it, expect } from 'vitest';
import { calculateFinalPrice, formatRp } from './pricing';

describe('Frontend Pricing Utils', () => {
  it('returns original price when discountType is NONE', () => {
    expect(calculateFinalPrice(25000, 'NONE', 1000)).toBe(25000);
    expect(calculateFinalPrice(25000)).toBe(25000);
  });

  it('calculates PERCENTAGE discount and clamps out-of-range values', () => {
    expect(calculateFinalPrice(100000, 'PERCENTAGE', 20)).toBe(80000);
    expect(calculateFinalPrice(100000, 'PERCENTAGE', 150)).toBe(0);
    expect(calculateFinalPrice(100000, 'PERCENTAGE', -5)).toBe(100000);
  });

  it('calculates FIXED discount and prevents negative price', () => {
    expect(calculateFinalPrice(50000, 'FIXED', 10000)).toBe(40000);
    expect(calculateFinalPrice(10000, 'FIXED', 50000)).toBe(0);
    expect(calculateFinalPrice(10000, 'FIXED', -1000)).toBe(10000);
  });

  it('formats number to Indonesian Rupiah string', () => {
    expect(formatRp(15000)).toBe('15.000');
    expect(formatRp()).toBe('0');
  });
});
