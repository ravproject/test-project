import { describe, it, expect } from 'vitest';
import { calculateFinalPrice } from './pricing.util';

describe('calculateFinalPrice', () => {
  it('returns original price when discountType is NONE', () => {
    expect(calculateFinalPrice(10000, 'NONE', 500)).toBe(10000);
    expect(calculateFinalPrice(10000)).toBe(10000);
  });

  it('calculates PERCENTAGE discount correctly', () => {
    expect(calculateFinalPrice(100000, 'PERCENTAGE', 25)).toBe(75000);
  });

  it('clamps PERCENTAGE discount between 0 and 100', () => {
    expect(calculateFinalPrice(100000, 'PERCENTAGE', 150)).toBe(0);
    expect(calculateFinalPrice(100000, 'PERCENTAGE', -10)).toBe(100000);
  });

  it('calculates FIXED discount correctly and never goes below 0', () => {
    expect(calculateFinalPrice(50000, 'FIXED', 15000)).toBe(35000);
    expect(calculateFinalPrice(10000, 'FIXED', 25000)).toBe(0);
    expect(calculateFinalPrice(10000, 'FIXED', -5000)).toBe(10000);
  });
});
