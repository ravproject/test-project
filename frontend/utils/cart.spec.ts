import { describe, it, expect } from 'vitest';
import { addItemToCart, updateCartQty, calculateCartTotal, type CartItem } from './cart';

describe('Frontend Cart Utils', () => {
  it('adds item to cart when stock > 0', () => {
    const res = addItemToCart([], 'Kaos', { id: 'v1', name: 'M', finalPrice: 50000, stock: 2 });
    expect(res).toHaveLength(1);
    expect(res[0].quantity).toBe(1);
  });

  it('does not add item when stock is 0 (negative case)', () => {
    const res = addItemToCart([], 'Kaos', { id: 'v1', name: 'M', finalPrice: 50000, stock: 0 });
    expect(res).toHaveLength(0);
  });

  it('does not exceed maxStock when adding same item multiple times', () => {
    let cart: CartItem[] = [];
    const variant = { id: 'v1', name: 'M', finalPrice: 50000, stock: 2 };
    cart = addItemToCart(cart, 'Kaos', variant);
    cart = addItemToCart(cart, 'Kaos', variant);
    cart = addItemToCart(cart, 'Kaos', variant); // 3rd time should be ignored
    expect(cart[0].quantity).toBe(2);
  });

  it('updates quantity and removes item when quantity reaches 0', () => {
    let cart: CartItem[] = [
      { variantId: 'v1', productName: 'Kaos', variantName: 'M', unitPrice: 50000, quantity: 1, maxStock: 3 },
    ];
    cart = updateCartQty(cart, 'v1', 1);
    expect(cart[0].quantity).toBe(2);

    cart = updateCartQty(cart, 'missing', 1);
    expect(cart[0].quantity).toBe(2);

    cart = updateCartQty(cart, 'v1', -2);
    expect(cart).toHaveLength(0);
  });

  it('calculates cart total accurately', () => {
    const cart: CartItem[] = [
      { variantId: 'v1', productName: 'A', variantName: 'M', unitPrice: 25000, quantity: 2, maxStock: 5 },
      { variantId: 'v2', productName: 'B', variantName: 'L', unitPrice: 10000, quantity: 3, maxStock: 5 },
    ];
    expect(calculateCartTotal(cart)).toBe(80000);
  });
});
