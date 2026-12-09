<template>
  <div class="space-y-4">
    <div class="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
      <div>
        <h1 class="text-2xl font-bold text-slate-900">Riwayat Transaksi</h1>
        <p class="text-sm text-slate-500">Daftar seluruh transaksi pembelian yang telah diproses</p>
      </div>
      <button
        @click="refresh()"
        class="px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg text-sm font-medium text-slate-700 transition"
      >
        Muat Ulang
      </button>
    </div>

    <div v-if="pending" class="text-center py-12 text-slate-500">Memuat riwayat transaksi...</div>
    <div v-else-if="!orders.length" class="text-center py-12 bg-white rounded-xl border border-slate-200 text-slate-500">
      Belum ada transaksi pembelian.
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="order in orders"
        :key="order.id"
        class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm"
      >
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div class="flex items-center gap-3">
            <span class="font-semibold text-slate-900">{{ order.orderNumber }}</span>
            <span
              :class="[
                'text-xs font-semibold px-2.5 py-0.5 rounded-full',
                order.status === 'COMPLETED'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700',
              ]"
            >
              {{ order.status }}
            </span>
            <span class="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              {{ order.paymentMethod || 'CASH' }}
            </span>
          </div>
          <div class="text-xs text-slate-500">
            {{ new Date(order.createdAt).toLocaleString('id-ID') }}
          </div>
        </div>

        <div class="mt-3 space-y-1.5">
          <div
            v-for="item in order.items"
            :key="item.id"
            class="flex items-center justify-between text-sm text-slate-700"
          >
            <div>
              <span class="font-medium">{{ item.variant?.product?.name || 'Produk' }}</span>
              <span class="text-slate-400"> · {{ item.variant?.name }} ({{ item.variant?.sku }})</span>
              <span class="text-slate-500 ml-1">× {{ item.quantity }}</span>
            </div>
            <span class="font-medium text-slate-900">Rp {{ formatRp(item.subtotal) }}</span>
          </div>
        </div>

        <div class="mt-3 pt-3 border-t border-slate-100 flex justify-between items-center">
          <span class="text-sm text-slate-500">Total Pembayaran</span>
          <span class="text-base font-bold text-indigo-600">Rp {{ formatRp(order.totalAmount) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatRp } from '~/utils/pricing';

const config = useRuntimeConfig();
const tokenCookie = useCookie<string | null>('auth_token');
const authHeaders = computed(() => (tokenCookie.value ? { Authorization: `Bearer ${tokenCookie.value}` } : {}));
const { data, pending, refresh } = await useFetch<any[]>(() => `${config.public.apiBase}/api/orders`, {
  headers: authHeaders,
});

const orders = computed(() => data.value || []);
</script>
