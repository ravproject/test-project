<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      @click.self="$emit('close')"
    >
      <div class="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden">
        <div class="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/60">
          <h2 class="text-base font-bold text-slate-900">Konfirmasi Pembayaran</h2>
          <button @click="$emit('close')" class="text-slate-400 hover:text-slate-600 font-bold">✕</button>
        </div>

        <div class="p-6 space-y-5">
          <!-- Ringkasan -->
          <div class="p-4 rounded-xl bg-indigo-50/70 border border-indigo-100 flex justify-between items-center">
            <div>
              <p class="text-xs font-medium text-indigo-700">Total Tagihan ({{ itemCount }} item)</p>
              <p class="text-2xl font-bold text-indigo-900 mt-0.5">Rp {{ formatRp(total) }}</p>
            </div>
          </div>

          <!-- Metode Pembayaran -->
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-2">Metode Pembayaran</label>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="m in paymentMethods"
                :key="m.value"
                type="button"
                @click="selectedPayment = m.value"
                :class="[
                  'py-2.5 px-3 rounded-xl text-xs font-semibold border transition text-left flex items-center justify-between',
                  selectedPayment === m.value
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50',
                ]"
              >
                <span>{{ m.label }}</span>
              </button>
            </div>
          </div>

          <!-- Nominal Pembayaran Tunai & Kembalian -->
          <div v-if="selectedPayment === 'CASH'" class="space-y-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1.5">Nominal Tunai Diterima</label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">Rp</span>
                <input
                  :value="formatRupiahInput(cashReceived)"
                  @input="(e: any) => (cashReceived = parseRupiahInput(e.target.value))"
                  type="text"
                  inputmode="numeric"
                  class="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900"
                />
              </div>
              <div class="flex flex-wrap gap-1.5 mt-2">
                <button
                  type="button"
                  @click="cashReceived = total"
                  class="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  Uang Pas
                </button>
                <button
                  v-for="preset in [50000, 100000, 200000]"
                  :key="preset"
                  type="button"
                  @click="cashReceived = preset"
                  class="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                >
                  Rp {{ formatRp(preset) }}
                </button>
              </div>
            </div>

            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between items-center text-sm">
              <span class="text-slate-600 font-medium">Kembalian</span>
              <span :class="['font-bold', changeAmount < 0 ? 'text-rose-600' : 'text-emerald-600']">
                {{ changeAmount < 0 ? `Kurang Rp ${formatRp(Math.abs(changeAmount))}` : `Rp ${formatRp(changeAmount)}` }}
              </span>
            </div>
          </div>
        </div>

        <div class="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2">
          <button
            @click="$emit('close')"
            class="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-200/60 rounded-xl transition"
          >
            Batal
          </button>
          <button
            @click="$emit('confirm', selectedPayment)"
            :disabled="isSubmitting || (selectedPayment === 'CASH' && changeAmount < 0)"
            class="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 rounded-xl shadow-sm transition"
          >
            {{ isSubmitting ? 'Memproses...' : 'Bayar & Selesaikan' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { formatRp } from '~/utils/pricing';

const props = defineProps<{
  show: boolean;
  total: number;
  itemCount: number;
  isSubmitting: boolean;
}>();

defineEmits(['close', 'confirm']);

const selectedPayment = ref('CASH');
const cashReceived = ref(0);

watch(
  () => props.show,
  (open) => {
    if (open) {
      cashReceived.value = props.total;
    }
  },
);

const changeAmount = computed(() => cashReceived.value - props.total);

const paymentMethods = [
  { label: 'Tunai (Cash)', value: 'CASH' },
  { label: 'Transfer / Debit', value: 'DEBIT' },
  { label: 'QRIS / Online', value: 'ONLINE' },
  { label: 'Lainnya', value: 'LAINNYA' },
];

const formatRupiahInput = (val: number) => new Intl.NumberFormat('id-ID').format(Number(val) || 0);
const parseRupiahInput = (val: string) => {
  const digits = val.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
};
</script>
