<template>
  <div class="space-y-6">
    <PageHeader title="Log Perubahan Stok" subtitle="Rekam jejak penambahan, penjualan, edit transaksi, dan penyesuaian opname.">
      <template #actions>
        <button
          @click="refresh()"
          class="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
        >
          <RefreshCw class="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </template>
    </PageHeader>

    <div class="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3">
      <input
        v-model="filters.search"
        type="text"
        placeholder="Cari produk, SKU, atau catatan..."
        class="px-3 py-2 border border-slate-300 rounded-lg text-sm"
      />
      <select v-model="filters.type" class="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
        <option value="">Semua Tipe</option>
        <option value="IN">IN (Masuk / Retur)</option>
        <option value="OUT">OUT (Penjualan)</option>
        <option value="OPNAME_ADJUSTMENT">OPNAME_ADJUSTMENT</option>
      </select>
      <input v-model="filters.startDate" type="date" class="px-3 py-2 border border-slate-300 rounded-lg text-sm" title="Dari Tanggal" />
      <input v-model="filters.endDate" type="date" class="px-3 py-2 border border-slate-300 rounded-lg text-sm" title="Sampai Tanggal" />
      <select
        v-model.number="filters.limit"
        @change="filters.page = 1"
        class="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        title="Jumlah data per halaman"
      >
        <option v-for="opt in [10, 20, 50, 100]" :key="opt" :value="opt">{{ opt }} / hal</option>
      </select>
    </div>

    <div v-if="pending" class="text-center py-12 text-slate-500">Memuat log perubahan stok...</div>
    <div v-else-if="!logs.length" class="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
      Belum ada log perubahan stok.
    </div>

    <div v-else class="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
          <tr>
            <th class="px-4 py-3 font-semibold">Waktu</th>
            <th class="px-4 py-3 font-semibold">Produk / Varian</th>
            <th class="px-4 py-3 font-semibold">Tipe</th>
            <th class="px-4 py-3 font-semibold text-right">Perubahan</th>
            <th class="px-4 py-3 font-semibold text-right">Stok Akhir</th>
            <th class="px-4 py-3 font-semibold">Oleh</th>
            <th class="px-4 py-3 font-semibold">Catatan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="log in logs" :key="log.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
              {{ new Date(log.createdAt).toLocaleString('id-ID') }}
            </td>
            <td class="px-4 py-3">
              <div class="font-medium text-slate-900">{{ log.variant?.product?.name || '-' }}</div>
              <div class="text-xs text-slate-500">{{ log.variant?.name }} ({{ log.variant?.sku }})</div>
            </td>
            <td class="px-4 py-3">
              <span
                :class="[
                  'px-2 py-0.5 text-[11px] font-semibold rounded-full',
                  log.type === 'IN'
                    ? 'bg-emerald-100 text-emerald-700'
                    : log.type === 'OUT'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-amber-100 text-amber-700',
                ]"
              >
                {{ log.type }}
              </span>
            </td>
            <td
              :class="[
                'px-4 py-3 text-right font-semibold',
                log.quantityChange > 0 ? 'text-emerald-600' : 'text-rose-600',
              ]"
            >
              {{ log.quantityChange > 0 ? `+${log.quantityChange}` : log.quantityChange }}
            </td>
            <td class="px-4 py-3 text-right font-medium text-slate-900">
              {{ log.stockAfter }}
            </td>
            <td class="px-4 py-3 text-xs font-medium text-slate-700">
              {{ log.createdBy || 'System' }}
            </td>
            <td class="px-4 py-3 text-xs text-slate-600">
              {{ log.notes || '-' }}
            </td>
          </tr>
        </tbody>
      </table>
      <TablePagination
        :page="meta.page"
        :total-pages="meta.totalPages"
        :total="meta.total"
        @change="(p: number) => (filters.page = p)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next';

const config = useRuntimeConfig();
const tokenCookie = useCookie<string | null>('auth_token');
const authHeaders = computed(() => (tokenCookie.value ? { Authorization: `Bearer ${tokenCookie.value}` } : {}));

const filters = ref({
  search: '',
  type: '',
  startDate: '',
  endDate: '',
  page: 1,
  limit: 20,
});

watch(
  () => [filters.value.search, filters.value.type, filters.value.startDate, filters.value.endDate],
  () => {
    filters.value.page = 1;
  },
);

const { data, pending, refresh } = await useFetch<any>(() => `${config.public.apiBase}/api/stock-movements`, {
  headers: authHeaders,
  query: filters,
  watch: [filters],
});

const logs = computed(() => data.value?.data || []);
const meta = computed(() => data.value?.meta || { page: 1, totalPages: 1, total: 0 });
</script>
