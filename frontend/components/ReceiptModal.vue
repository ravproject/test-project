<template>
  <Teleport to="body">
    <div
      v-if="order"
      id="pos-receipt-overlay"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:static print:bg-white print:p-0"
    >
      <div
        id="pos-receipt"
        class="bg-white rounded-xl shadow-xl w-full max-w-[300px] p-5 font-mono text-[11px] leading-tight text-slate-900 print:shadow-none print:rounded-none print:w-[58mm] print:max-w-none print:p-2"
      >
        <div class="text-center space-y-0.5 pb-2 border-b border-dashed border-slate-400">
          <div class="text-sm font-bold tracking-wide uppercase">MINIPOS STORE</div>
          <div>Jl. Contoh Raya No. 123</div>
          <div>Telp: (021) 555-0199</div>
        </div>

        <div class="py-2 space-y-0.5 border-b border-dashed border-slate-400">
          <div class="flex justify-between">
            <span>No:</span>
            <span class="font-semibold">{{ order.orderNumber }}</span>
          </div>
          <div class="flex justify-between">
            <span>Tgl:</span>
            <span>{{ new Date(order.createdAt || Date.now()).toLocaleString('id-ID') }}</span>
          </div>
          <div class="flex justify-between">
            <span>Kasir:</span>
            <span>{{ cashierName || 'Kasir' }}</span>
          </div>
        </div>

        <div class="py-2 space-y-1.5 border-b border-dashed border-slate-400">
          <div v-for="(item, idx) in normalizedItems" :key="idx">
            <div class="font-semibold">{{ item.name }}</div>
            <div class="flex justify-between pl-1">
              <span>{{ item.quantity }} x {{ formatRp(item.unitPrice) }}</span>
              <span>{{ formatRp(item.subtotal) }}</span>
            </div>
          </div>
        </div>

        <div class="py-2 space-y-1 border-b border-dashed border-slate-400">
          <div class="flex justify-between text-xs font-bold">
            <span>TOTAL</span>
            <span>Rp {{ formatRp(Number(order.totalAmount || 0)) }}</span>
          </div>
          <div class="flex justify-between">
            <span>BAYAR</span>
            <span>{{ order.paymentMethod || 'CASH' }}</span>
          </div>
          <div class="flex justify-between">
            <span>STATUS</span>
            <span>LUNAS</span>
          </div>
        </div>

        <div class="text-center pt-2 space-y-0.5 text-[10px] text-slate-600">
          <div>TERIMA KASIH</div>
          <div>Barang yang sudah dibeli tidak dapat ditukar/dikembalikan</div>
        </div>

        <div class="mt-4 flex gap-2 print:hidden">
          <button
            @click="printReceipt"
            class="flex-1 py-2 bg-indigo-600 text-white font-sans text-xs font-semibold rounded-lg hover:bg-indigo-700"
          >
            Cetak Struk
          </button>
          <button
            @click="$emit('close')"
            class="flex-1 py-2 bg-slate-100 text-slate-700 font-sans text-xs font-semibold rounded-lg hover:bg-slate-200"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { formatRp } from '~/utils/pricing';

const props = defineProps<{
  order: any | null;
  cashierName?: string;
}>();

defineEmits(['close']);

const normalizedItems = computed(() => {
  if (!props.order?.items) return [];
  return props.order.items.map((item: any) => {
    const name = item.productName
      ? `${item.productName} (${item.variantName || 'Default'})`
      : `${item.variant?.product?.name || 'Produk'} (${item.variant?.name || 'Default'})`;
    const unitPrice = Number(item.unitPrice || 0);
    const quantity = Number(item.quantity || 0);
    const subtotal = item.subtotal !== undefined ? Number(item.subtotal) : unitPrice * quantity;
    return { name, quantity, unitPrice, subtotal };
  });
});

const printReceipt = () => {
  window.print();
};
</script>

<style>
@media print {
  body * {
    visibility: hidden !important;
  }
  #pos-receipt-overlay,
  #pos-receipt-overlay * {
    visibility: visible !important;
  }
  #pos-receipt-overlay {
    position: fixed !important;
    inset: 0 !important;
    display: flex !important;
    align-items: flex-start !important;
    justify-content: flex-start !important;
    background: #fff !important;
  }
}
</style>
