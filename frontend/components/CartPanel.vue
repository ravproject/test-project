<template>
  <div class="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
    <!-- Header -->
    <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
      <div class="flex items-center gap-2">
        <ShoppingCart class="w-4 h-4 text-indigo-600" />
        <h2 class="text-sm font-bold text-slate-900">Keranjang Pembelian</h2>
      </div>
      <span class="px-2 py-0.5 text-xs font-semibold rounded-full bg-indigo-50 text-indigo-700">
        {{ totalQty }} item
      </span>
    </div>

    <!-- Empty State -->
    <div v-if="!cart.length" class="px-5 py-10 text-center space-y-2">
      <div class="w-10 h-10 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
        <ShoppingBag class="w-5 h-5" />
      </div>
      <p class="text-sm font-medium text-slate-700">Keranjang masih kosong</p>
      <p class="text-xs text-slate-400">Pilih produk atau scan barcode untuk memulai transaksi.</p>
    </div>

    <!-- Item List -->
    <div v-else class="divide-y divide-slate-100 max-h-[380px] overflow-y-auto px-5">
      <div v-for="item in cart" :key="item.variantId" class="py-3 space-y-2">
        <div class="flex justify-between items-start gap-2">
          <div class="min-w-0 flex-1">
            <p class="text-sm font-semibold text-slate-900 truncate">{{ item.productName }}</p>
            <p class="text-xs text-slate-500">
              {{ item.variantName }} · Rp {{ formatRp(item.unitPrice) }}
            </p>
          </div>
          <button
            @click="$emit('update-qty', item.variantId, -item.quantity)"
            title="Hapus item"
            class="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
          >
            <Trash2 class="w-3.5 h-3.5" />
          </button>
        </div>

        <div class="flex items-center justify-between">
          <div class="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50">
            <button
              @click="$emit('update-qty', item.variantId, -1)"
              class="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-200/60 rounded-l-lg transition"
            >
              <Minus class="w-3 h-3" />
            </button>
            <span class="w-8 text-center text-xs font-semibold text-slate-900">{{ item.quantity }}</span>
            <button
              @click="$emit('update-qty', item.variantId, 1)"
              :disabled="item.quantity >= item.maxStock"
              class="w-7 h-7 flex items-center justify-center text-slate-600 hover:bg-slate-200/60 disabled:opacity-40 rounded-r-lg transition"
            >
              <Plus class="w-3 h-3" />
            </button>
          </div>
          <span class="text-sm font-semibold text-slate-900">
            Rp {{ formatRp(item.unitPrice * item.quantity) }}
          </span>
        </div>
      </div>
    </div>

    <!-- Summary & Checkout -->
    <div v-if="cart.length" class="p-5 border-t border-slate-200 bg-slate-50/50 space-y-3">
      <div class="space-y-1.5 text-sm">
        <div class="flex justify-between text-slate-500">
          <span>Subtotal</span>
          <span>Rp {{ formatRp(total) }}</span>
        </div>
        <div class="flex justify-between items-center text-base font-bold text-slate-900 pt-1 border-t border-slate-200">
          <span>Total Bayar</span>
          <span class="text-indigo-600">Rp {{ formatRp(total) }}</span>
        </div>
      </div>

      <button
        @click="$emit('open-checkout')"
        :disabled="isSubmitting"
        class="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 shadow-sm transition flex items-center justify-center gap-2"
      >
        <CreditCard class="w-4 h-4" />
        <span>{{ isSubmitting ? 'Memproses...' : 'Checkout Sekarang' }}</span>
      </button>
    </div>

    <div v-if="message" class="px-5 pb-4">
      <p :class="['text-xs p-2.5 rounded-lg font-medium', isError ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700']">
        {{ message }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ShoppingCart, ShoppingBag, Trash2, Plus, Minus, CreditCard } from 'lucide-vue-next';
import { formatRp } from '~/utils/pricing';
import type { CartItem } from '~/utils/cart';

const props = defineProps<{
  cart: CartItem[];
  total: number;
  isSubmitting: boolean;
  message: string;
  isError: boolean;
}>();

defineEmits(['update-qty', 'open-checkout']);

const totalQty = computed(() => props.cart.reduce((sum, i) => sum + i.quantity, 0));
</script>
