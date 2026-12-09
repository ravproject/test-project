<template>
  <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm sticky top-24 space-y-4">
    <h2 class="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
      Keranjang Pembelian ({{ cart.length }})
    </h2>

    <div v-if="!cart.length" class="text-sm text-slate-500 py-6 text-center">
      Keranjang masih kosong.
    </div>

    <div v-else class="space-y-3 max-h-96 overflow-y-auto pr-1">
      <div
        v-for="item in cart"
        :key="item.variantId"
        class="flex justify-between items-center gap-2 text-sm border-b border-slate-100 pb-2"
      >
        <div class="flex-1">
          <p class="font-medium text-slate-800">{{ item.productName }}</p>
          <p class="text-xs text-slate-500">{{ item.variantName }} • Rp {{ formatRp(item.unitPrice) }}</p>
        </div>
        <div class="flex items-center gap-1.5">
          <button @click="$emit('update-qty', item.variantId, -1)" class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-bold">-</button>
          <span class="w-6 text-center font-medium">{{ item.quantity }}</span>
          <button
            @click="$emit('update-qty', item.variantId, 1)"
            :disabled="item.quantity >= item.maxStock"
            class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-bold"
          >+</button>
        </div>
      </div>
    </div>

    <div v-if="cart.length" class="pt-3 border-t border-slate-200 space-y-3">
      <div>
        <label class="block text-xs font-medium text-slate-600 mb-1.5">Metode Pembayaran</label>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="m in paymentMethods"
            :key="m.value"
            type="button"
            @click="selectedPayment = m.value"
            :class="[
              'py-1.5 px-2 rounded-lg text-xs font-medium border transition',
              selectedPayment === m.value
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50',
            ]"
          >
            {{ m.label }}
          </button>
        </div>
      </div>

      <div class="flex justify-between items-center text-base font-bold">
        <span>Total</span>
        <span class="text-indigo-600">Rp {{ formatRp(total) }}</span>
      </div>
      <!-- Pessimistic UI: disable tombol saat proses checkout berlangsung -->
      <button
        @click="$emit('checkout', selectedPayment)"
        :disabled="isSubmitting"
        class="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 transition"
      >
        {{ isSubmitting ? 'Memproses...' : 'Proses Pembelian (Potong Stok)' }}
      </button>
    </div>

    <p v-if="message" :class="['text-xs p-2.5 rounded-lg', isError ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700']">
      {{ message }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { formatRp } from '~/utils/pricing';
import type { CartItem } from '~/utils/cart';

defineProps<{
  cart: CartItem[];
  total: number;
  isSubmitting: boolean;
  message: string;
  isError: boolean;
}>();

defineEmits(['update-qty', 'checkout']);

const selectedPayment = ref('CASH');
const paymentMethods = [
  { label: 'Cash', value: 'CASH' },
  { label: 'Debit', value: 'DEBIT' },
  { label: 'Online / QRIS', value: 'ONLINE' },
  { label: 'Lainnya', value: 'LAINNYA' },
];
</script>
