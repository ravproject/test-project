<template>
  <div class="space-y-6">
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
      <div>
        <h1 class="text-2xl font-bold text-slate-900">Riwayat Transaksi</h1>
        <p class="text-sm text-slate-500">Daftar transaksi penjualan yang telah selesai.</p>
      </div>
      <button
        @click="refresh()"
        class="px-3 py-2 bg-white border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
      >
        Refresh
      </button>
    </div>

    <!-- Filter Pendukung -->
    <div class="bg-white rounded-xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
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
          <tr v-for="order in orders" :key="order.id" class="hover:bg-slate-50">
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
            <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
              <button @click="receiptOrder = order" class="text-xs font-semibold text-indigo-600 hover:underline">
                Cetak Struk
              </button>
              <button @click="openEditOrder(order)" class="text-xs font-semibold text-amber-600 hover:underline">
                Edit
              </button>
              <button @click="deleteOrder(order.id)" class="text-xs font-semibold text-rose-600 hover:underline">
                Hapus
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal Struk Thermal 58mm -->
    <Teleport to="body">
      <div
        v-if="receiptOrder"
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
              <span class="font-semibold">{{ receiptOrder.orderNumber }}</span>
            </div>
            <div class="flex justify-between">
              <span>Tgl:</span>
              <span>{{ new Date(receiptOrder.createdAt).toLocaleString('id-ID') }}</span>
            </div>
            <div class="flex justify-between">
              <span>Kasir:</span>
              <span>{{ userCookie?.username || 'Kasir' }}</span>
            </div>
          </div>

          <div class="py-2 space-y-1.5 border-b border-dashed border-slate-400">
            <div v-for="item in receiptOrder.items" :key="item.id">
              <div class="font-semibold">
                {{ item.variant?.product?.name || 'Produk' }} ({{ item.variant?.name }})
              </div>
              <div class="flex justify-between pl-1">
                <span>{{ item.quantity }} x {{ formatRp(Number(item.unitPrice)) }}</span>
                <span>{{ formatRp(Number(item.subtotal)) }}</span>
              </div>
            </div>
          </div>

          <div class="py-2 space-y-1 border-b border-dashed border-slate-400">
            <div class="flex justify-between text-xs font-bold">
              <span>TOTAL</span>
              <span>Rp {{ formatRp(Number(receiptOrder.totalAmount)) }}</span>
            </div>
            <div class="flex justify-between">
              <span>BAYAR</span>
              <span>{{ receiptOrder.paymentMethod || 'CASH' }}</span>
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
              @click="receiptOrder = null"
              class="flex-1 py-2 bg-slate-100 text-slate-700 font-sans text-xs font-semibold rounded-lg hover:bg-slate-200"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </Teleport>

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
