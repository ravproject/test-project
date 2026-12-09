export interface CartItem {
  variantId: string;
  productName: string;
  variantName: string;
  unitPrice: number;
  quantity: number;
  maxStock: number;
}

export function addItemToCart(
  cart: CartItem[],
  productName: string,
  variant: { id: string; name: string; finalPrice: number; stock: number },
): CartItem[] {
  if (!variant || variant.stock <= 0) return cart;
  const next = cart.map((i) => ({ ...i }));
  const existing = next.find((i) => i.variantId === variant.id);
  if (existing) {
    if (existing.quantity < variant.stock) {
      existing.quantity += 1;
    }
  } else {
    next.push({
      variantId: variant.id,
      productName,
      variantName: variant.name,
      unitPrice: variant.finalPrice,
      quantity: 1,
      maxStock: variant.stock,
    });
  }
  return next;
}

export function updateCartQty(cart: CartItem[], variantId: string, delta: number): CartItem[] {
  const next = cart.map((i) => ({ ...i }));
  const idx = next.findIndex((i) => i.variantId === variantId);
  if (idx === -1) return next;
  const newQty = next[idx].quantity + delta;
  if (newQty <= 0) {
    next.splice(idx, 1);
  } else if (newQty <= next[idx].maxStock) {
    next[idx].quantity = newQty;
  }
  return next;
}

export function calculateCartTotal(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}
