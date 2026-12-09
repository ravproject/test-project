<template>
  <div class="space-y-6">
    <PageHeader title="Riwayat Transaksi" subtitle="Daftar transaksi penjualan yang telah selesai.">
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

    <!-- Filter Pendukung -->
    <div class="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-5 gap-3">
      <input
        v-model="filters.search"
        type="text"
        placeholder="Cari No. Order..."
        class="px-3 py-2 border border-slate-300 rounded-lg text-sm"
      />
      <select v-model="filters.paymentMethod" class="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
        <option value="">Semua Pembayaran</option>
        <option value="CASH">CASH</option>
        <option value="DEBIT">DEBIT</option>
        <option value="ONLINE">ONLINE</option>
        <option value="LAINNYA">LAINNYA</option>
      </select>
      <input v-model="filters.startDate" type="date" class="px-3 py-2 border border-slate-300 rounded-lg text-sm" title="Dari Tanggal" />
      <input v-model="filters.endDate" type="date" class="px-3 py-2 border border-slate-300 rounded-lg text-sm" title="Sampai Tanggal" />
      <select
        v-model.number="orderLimit"
        @change="orderPage = 1"
        class="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
        title="Jumlah data per halaman"
      >
        <option v-for="opt in [10, 20, 50, 100]" :key="opt" :value="opt">{{ opt }} / hal</option>
      </select>
    </div>

    <div v-if="pending" class="text-center py-12 text-slate-500">Memuat riwayat transaksi...</div>
    <div v-else-if="!orders.length" class="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
      Belum ada transaksi yang sesuai filter.
    </div>

    <div v-else class="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
          <tr>
            <th class="px-4 py-3 font-semibold">No. Order</th>
            <th class="px-4 py-3 font-semibold">Tanggal</th>
            <th class="px-4 py-3 font-semibold">Pembayaran</th>
            <th class="px-4 py-3 font-semibold">Item</th>
            <th class="px-4 py-3 font-semibold text-right">Total</th>
            <th class="px-4 py-3 font-semibold text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="order in paginatedOrders" :key="order.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
              {{ order.orderNumber }}
            </td>
            <td class="px-4 py-3 text-xs text-slate-500">
              {{ new Date(order.createdAt).toLocaleString('id-ID') }}
            </td>
            <td class="px-4 py-3">
              <span class="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-50 text-indigo-700">
                {{ order.paymentMethod || 'CASH' }}
              </span>
            </td>
            <td class="px-4 py-3 text-xs text-slate-600">
              <div v-for="item in order.items" :key="item.id">
                {{ item.variant?.product?.name || 'Produk' }}
                <span class="text-slate-400">({{ item.variant?.name }})</span>
                × {{ item.quantity }}
              </div>
            </td>
            <td class="px-4 py-3 text-right font-semibold text-slate-900">
              {{ formatRp(Number(order.totalAmount)) }}
            </td>
            <td class="px-4 py-3 text-right whitespace-nowrap space-x-1">
              <button
                @click="receiptOrder = order"
                title="Cetak Struk"
                class="inline-flex items-center justify-center p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition"
              >
                <Printer class="w-4 h-4" />
              </button>
              <button
                @click="openEditOrder(order)"
                title="Edit Transaksi"
                class="inline-flex items-center justify-center p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 transition"
              >
                <Pencil class="w-4 h-4" />
              </button>
              <button
                @click="deleteOrder(order.id)"
                title="Hapus Transaksi"
                class="inline-flex items-center justify-center p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <TablePagination
        :page="orderPage"
        :total-pages="orderTotalPages"
        :total="orders.length"
        @change="(p: number) => (orderPage = p)"
      />
    </div>

    <ReceiptModal :order="receiptOrder" :cashier-name="userCookie?.username" @close="receiptOrder = null" />

    <!-- Modal Edit Transaksi -->
    <Teleport to="body">
      <div v-if="editingOrder" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div class="bg-white rounded-xl max-w-lg w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <h2 class="text-lg font-bold">Edit Transaksi {{ editingOrder.orderNumber }}</h2>
            <button @click="editingOrder = null" class="text-slate-400 hover:text-slate-600 font-bold">✕</button>
          </div>

          <div class="space-y-3">
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Metode Pembayaran</label>
              <select v-model="editForm.paymentMethod" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white">
                <option value="CASH">CASH</option>
                <option value="DEBIT">DEBIT</option>
                <option value="ONLINE">ONLINE</option>
                <option value="LAINNYA">LAINNYA</option>
              </select>
            </div>

            <div class="space-y-2">
              <label class="block text-xs font-semibold text-slate-700">Item & Jumlah (Stok akan disinkronkan)</label>
              <div
                v-for="(item, idx) in editForm.items"
                :key="item.variantId"
                class="flex items-center justify-between gap-3 p-2.5 bg-slate-50 rounded-lg border border-slate-200"
              >
                <div class="text-xs">
                  <div class="font-semibold text-slate-900">{{ item.label }}</div>
                </div>
                <div class="flex items-center gap-2">
                  <input
                    v-model.number="item.quantity"
                    type="number"
                    min="1"
                    class="w-20 px-2 py-1 border border-slate-300 rounded text-xs text-center"
                  />
                  <button
                    v-if="editForm.items.length > 1"
                    @click="editForm.items.splice(idx, 1)"
                    class="text-xs text-rose-600 hover:underline"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button @click="editingOrder = null" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">
              Batal
            </button>
            <button
              @click="saveEditOrder"
              :disabled="savingEdit"
              class="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
            >
              {{ savingEdit ? 'Menyimpan...' : 'Simpan Perubahan' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { RefreshCw, Printer, Pencil, Trash2 } from 'lucide-vue-next';
import { formatRp } from '~/utils/pricing';

const config = useRuntimeConfig();
const tokenCookie = useCookie<string | null>('auth_token');
const userCookie = useCookie<{ username: string; role: string } | null>('auth_user');
const { showConfirm, showAlert } = useDialog();
const authHeaders = computed(() => (tokenCookie.value ? { Authorization: `Bearer ${tokenCookie.value}` } : {}));

const filters = ref({
  search: '',
  paymentMethod: '',
  startDate: '',
  endDate: '',
});

const { data, pending, refresh } = await useFetch<any[]>(() => `${config.public.apiBase}/api/orders`, {
  headers: authHeaders,
  query: filters,
  watch: [filters],
});

const orders = computed(() => data.value || []);
const orderPage = ref(1);
const orderLimit = ref(10);
const orderTotalPages = computed(() => Math.max(1, Math.ceil(orders.value.length / orderLimit.value)));
const paginatedOrders = computed(() => {
  const start = (orderPage.value - 1) * orderLimit.value;
  return orders.value.slice(start, start + orderLimit.value);
});
watch(filters, () => {
  orderPage.value = 1;
}, { deep: true });
const receiptOrder = ref<any>(null);
const editingOrder = ref<any>(null);
const savingEdit = ref(false);
const editForm = ref<{ paymentMethod: string; items: { variantId: string; label: string; quantity: number }[] }>({
  paymentMethod: 'CASH',
  items: [],
});

const printReceipt = () => {
  window.print();
};

const openEditOrder = (order: any) => {
  editingOrder.value = order;
  editForm.value = {
    paymentMethod: order.paymentMethod || 'CASH',
    items: order.items.map((i: any) => ({
      variantId: i.variantId,
      label: `${i.variant?.product?.name || 'Produk'} (${i.variant?.name || ''})`,
      quantity: i.quantity,
    })),
  };
};

const saveEditOrder = async () => {
  if (!editingOrder.value) return;
  savingEdit.value = true;
  try {
    await $fetch(`${config.public.apiBase}/api/orders/${editingOrder.value.id}`, {
      method: 'PUT',
      headers: authHeaders.value,
      body: {
        paymentMethod: editForm.value.paymentMethod,
        items: editForm.value.items.map((i) => ({
          variantId: i.variantId,
          quantity: Math.max(1, Math.trunc(Number(i.quantity) || 1)),
        })),
      },
    });
    editingOrder.value = null;
    await refresh();
  } catch (err: any) {
    await showAlert(err?.data?.message || 'Gagal mengupdate transaksi', 'Error');
  } finally {
    savingEdit.value = false;
  }
};

const deleteOrder = async (id: string) => {
  if (!(await showConfirm('Yakin ingin menghapus transaksi ini? Stok produk akan dikembalikan.', 'Hapus Transaksi'))) return;
  try {
    await $fetch(`${config.public.apiBase}/api/orders/${id}`, {
      method: 'DELETE',
      headers: authHeaders.value,
    });
    await refresh();
  } catch (err: any) {
    await showAlert(err?.data?.message || 'Gagal menghapus transaksi', 'Error');
  }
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
