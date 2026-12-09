export function calculateFinalPrice(
  price: number,
  discountType: string = 'NONE',
  discountValue: number = 0,
): number {
  if (discountType === 'PERCENTAGE') {
    const discount = (price * Math.min(Math.max(discountValue, 0), 100)) / 100;
    return Math.max(0, Math.round((price - discount) * 100) / 100);
  }
  if (discountType === 'FIXED') {
    return Math.max(0, Math.round((price - Math.max(discountValue, 0)) * 100) / 100);
  }
  return price;
}

export function formatRp(val: number = 0): string {
  return new Intl.NumberFormat('id-ID').format(val);
}
