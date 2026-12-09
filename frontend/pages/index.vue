<template>
  <div class="grid grid-cols-1 lg:grid-cols-4 gap-5">
    <!-- Katalog Produk -->
    <div class="lg:col-span-3 space-y-4">
      <div class="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
        <h1 class="text-2xl font-bold text-slate-900">Katalog Produk</h1>
        <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div class="relative flex-1 sm:w-56">
            <Barcode class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="barcodeInput"
              @keydown.enter.prevent="handleBarcodeScan"
              type="text"
              placeholder="Scan barcode / SKU + Enter"
              class="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <div class="relative flex-1 sm:w-56">
            <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="search"
              type="text"
              placeholder="Cari nama produk / SKU..."
              class="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>
          <div class="flex items-center bg-white border border-slate-300 rounded-lg p-0.5">
            <button
              @click="viewMode = 'grid'"
              :class="['p-1.5 rounded-md transition', viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-700']"
              title="Tampilan Kartu"
            >
              <LayoutGrid class="w-4 h-4" />
            </button>
            <button
              @click="viewMode = 'list'"
              :class="['p-1.5 rounded-md transition', viewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-700']"
              title="Tampilan Daftar"
            >
              <List class="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          v-for="f in stockFilters"
          :key="f.value"
          @click="stockFilter = f.value"
          :class="[
            'px-3 py-1.5 rounded-full text-xs font-medium transition',
            stockFilter === f.value
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50',
          ]"
        >
          {{ f.label }}
        </button>
      </div>

      <div v-if="pending" class="text-center py-12 text-slate-500">Memuat produk...</div>
      <div v-else-if="!filteredProducts.length" class="text-center py-12 bg-white rounded-xl border border-slate-200 text-slate-500">
        Tidak ada produk yang sesuai filter.
      </div>

      <div v-else-if="viewMode === 'list'" class="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th class="px-4 py-2.5 font-semibold">Produk</th>
              <th class="px-4 py-2.5 font-semibold">Varian / SKU</th>
              <th class="px-4 py-2.5 font-semibold">Harga</th>
              <th class="px-4 py-2.5 font-semibold">Stok</th>
              <th class="px-4 py-2.5 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="product in filteredProducts" :key="product.id" class="hover:bg-slate-50">
              <td class="px-4 py-2.5 flex items-center gap-3">
                <img
                  :src="resolveImageUrl(product.images?.[0]?.url)"
                  :alt="product.name"
                  class="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0"
                />
                <span class="font-medium text-slate-900">{{ product.name }}</span>
              </td>
              <td class="px-4 py-2.5">
                <div v-if="product.variants.length > 1" class="flex flex-wrap gap-1">
                  <button
                    v-for="v in product.variants"
                    :key="v.id"
                    @click="selectedVariants[product.id] = v.id"
                    :class="[
                      'px-2 py-0.5 text-[11px] rounded border transition',
                      selectedVariant(product)?.id === v.id
                        ? 'bg-indigo-50 border-indigo-500 text-indigo-700 font-semibold'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50',
                    ]"
                  >
                    {{ v.name }}
                  </button>
                </div>
                <span v-else class="text-xs text-slate-500">
                  {{ product.variants[0]?.sku }}
                  <span v-if="product.variants[0]?.barcode" class="text-slate-400">· {{ product.variants[0]?.barcode }}</span>
                </span>
              </td>
              <td class="px-4 py-2.5 font-semibold text-slate-900">
                {{ formatRp(selectedVariant(product)?.finalPrice || 0) }}
              </td>
              <td class="px-4 py-2.5 text-xs">
                <span :class="(selectedVariant(product)?.stock || 0) > 0 ? 'text-emerald-600 font-medium' : 'text-rose-600 font-medium'">
                  {{ selectedVariant(product)?.stock || 0 }}
                </span>
              </td>
              <td class="px-4 py-2.5 text-right">
                <button
                  @click="onAddToCart(product, selectedVariant(product))"
                  :disabled="!selectedVariant(product) || selectedVariant(product).stock <= 0"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400"
                >
                  + Keranjang
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        <div
          v-for="product in filteredProducts"
          :key="product.id"
          class="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col"
        >
          <div class="aspect-[4/3] bg-slate-100 relative overflow-hidden">
            <img
              :src="resolveImageUrl(product.images?.[0]?.url)"
              :alt="product.name"
              class="w-full h-full object-cover"
            />
            <span
              v-if="selectedVariant(product)?.discountType !== 'NONE' && selectedVariant(product)?.discountValue > 0"
              class="absolute top-2 right-2 bg-rose-600 text-white text-xs font-bold px-2 py-1 rounded-full"
            >
              {{
                selectedVariant(product).discountType === 'PERCENTAGE'
                  ? `-${selectedVariant(product).discountValue}%`
                  : `-Rp ${formatRp(selectedVariant(product).discountValue)}`
              }}
            </span>
          </div>

          <div class="p-3 flex-1 flex flex-col justify-between space-y-2">
            <div>
              <h2 class="font-semibold text-sm text-slate-900 line-clamp-1">{{ product.name }}</h2>
              <p class="text-xs text-slate-500 line-clamp-1 mt-0.5">{{ product.description || 'Tidak ada deskripsi' }}</p>

              <div v-if="product.variants?.length > 1" class="mt-3">
                <label class="text-xs font-medium text-slate-600 block mb-1">Pilih Varian:</label>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    v-for="v in product.variants"
                    :key="v.id"
                    @click="selectedVariants[product.id] = v.id"
                    :class="[
                      'px-2.5 py-1 text-xs rounded-md border transition',
                      selectedVariant(product)?.id === v.id
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50',
                    ]"
                  >
                    {{ v.name }}
                  </button>
                </div>
              </div>
            </div>

            <div class="pt-2 border-t border-slate-100">
              <div class="flex items-center justify-between mb-2">
                <div>
                  <span
                    v-if="selectedVariant(product)?.finalPrice < selectedVariant(product)?.price"
                    class="text-xs text-slate-400 line-through block"
                  >
                    Rp {{ formatRp(selectedVariant(product)?.price) }}
                  </span>
                  <span class="text-lg font-bold text-indigo-600">
                    Rp {{ formatRp(selectedVariant(product)?.finalPrice) }}
                  </span>
                </div>
                <span
                  :class="[
                    'text-xs font-semibold px-2 py-1 rounded-full',
                    (selectedVariant(product)?.stock || 0) === 0
                      ? 'bg-rose-100 text-rose-700'
                      : (selectedVariant(product)?.stock || 0) <= 5
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-emerald-100 text-emerald-700',
                  ]"
                >
                  Stok: {{ selectedVariant(product)?.stock ?? 0 }}
                </span>
              </div>

              <button
                @click="onAddToCart(product, selectedVariant(product))"
                :disabled="!selectedVariant(product) || selectedVariant(product).stock <= 0"
                class="w-full py-2 px-3 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition"
              >
                {{ (selectedVariant(product)?.stock || 0) <= 0 ? 'Stok Habis' : '+ Tambah ke Keranjang' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Keranjang / Kasir -->
    <div class="lg:col-span-1">
      <CartPanel
        :cart="cart"
        :total="cartTotal"
        :is-submitting="isSubmitting"
        :message="message"
        :is-error="isError"
        @update-qty="onUpdateQty"
        @checkout="checkout"
      />
    </div>

    <!-- Modal Struk Pembelian (POS Thermal 58mm) -->
    <Teleport to="body">
    <div
      v-if="lastOrder"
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
            <span class="font-semibold">{{ lastOrder.orderNumber }}</span>
          </div>
          <div class="flex justify-between">
            <span>Tgl:</span>
            <span>{{ new Date(lastOrder.createdAt || Date.now()).toLocaleString('id-ID') }}</span>
          </div>
          <div class="flex justify-between">
            <span>Kasir:</span>
            <span>{{ userCookie?.username || 'Kasir' }}</span>
          </div>
        </div>

        <div class="py-2 space-y-1.5 border-b border-dashed border-slate-400">
          <div v-for="item in lastOrder.items" :key="item.variantId">
            <div class="font-semibold">{{ item.productName }} ({{ item.variantName }})</div>
            <div class="flex justify-between pl-1">
              <span>{{ item.quantity }} x {{ formatRp(item.unitPrice) }}</span>
              <span>{{ formatRp(item.unitPrice * item.quantity) }}</span>
            </div>
          </div>
        </div>

        <div class="py-2 space-y-1 border-b border-dashed border-slate-400">
          <div class="flex justify-between text-xs font-bold">
            <span>TOTAL</span>
            <span>Rp {{ formatRp(lastOrder.totalAmount) }}</span>
          </div>
          <div class="flex justify-between">
            <span>BAYAR</span>
            <span>{{ lastOrder.paymentMethod || 'CASH' }}</span>
          </div>
          <div class="flex justify-between">
            <span>STATUS</span>
            <span>LUNAS</span>
          </div>
        </div>

        <div class="text-center pt-2 space-y-0.5 text-[10px] text-slate-600">
          <div>TERIMA KASIH</div>
          <div>BARANG YANG SUDAH DIBELI</div>
          <div>TIDAK DAPAT DITUKAR/DIKEMBALIKAN</div>
        </div>

        <div class="flex gap-2 pt-4 font-sans print:hidden">
          <button
            @click="printReceipt"
            class="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition"
          >
            Cetak Struk
          </button>
          <button
            @click="lastOrder = null"
            class="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { Barcode, LayoutGrid, List, Search } from 'lucide-vue-next';
import { formatRp } from '~/utils/pricing';
import { addItemToCart, updateCartQty, calculateCartTotal, type CartItem } from '~/utils/cart';

const config = useRuntimeConfig();
const tokenCookie = useCookie<string | null>('auth_token');
const authHeaders = computed(() => (tokenCookie.value ? { Authorization: `Bearer ${tokenCookie.value}` } : {}));
const userCookie = useCookie<{ username: string; role: string } | null>('auth_user');
const search = ref('');
const barcodeInput = ref('');
const viewMode = useCookie<'grid' | 'list'>('catalog_view_mode', { default: () => 'grid' });

const resolveImageUrl = (url?: string) => {
  if (!url) return 'https://placehold.co/600x400?text=No+Image';
  return url.startsWith('http') ? url : `${config.public.apiBase}${url}`;
};

const handleBarcodeScan = () => {
  const code = barcodeInput.value.trim().toLowerCase();
  if (!code) return;
  for (const product of products.value) {
    const match = product.variants?.find(
      (v: any) => v.barcode?.toLowerCase() === code || v.sku?.toLowerCase() === code,
    );
    if (match) {
      if (match.stock <= 0) {
        message.value = `Stok ${product.name} (${match.sku}) habis`;
        isError.value = true;
      } else {
        onAddToCart(product, match);
        message.value = `${product.name} ditambahkan ke keranjang`;
        isError.value = false;
      }
      barcodeInput.value = '';
      return;
    }
  }
  message.value = `Barcode / SKU "${barcodeInput.value}" tidak ditemukan`;
  isError.value = true;
  barcodeInput.value = '';
};
const stockFilter = ref<'ALL' | 'AVAILABLE' | 'LOW' | 'OUT'>('ALL');
const stockFilters = [
  { label: 'Semua', value: 'ALL' as const },
  { label: 'Tersedia', value: 'AVAILABLE' as const },
  { label: 'Stok Menipis (≤5)', value: 'LOW' as const },
  { label: 'Habis', value: 'OUT' as const },
];
const selectedVariants = ref<Record<string, string>>({});
const cart = ref<CartItem[]>([]);
const isSubmitting = ref(false);
const message = ref('');
const isError = ref(false);
const lastOrder = ref<any>(null);

const { data, pending, refresh } = await useFetch<any>(() => `${config.public.apiBase}/api/products`, {
  headers: authHeaders,
  query: { search },
  watch: [search],
});

const products = computed(() => data.value?.data || []);

const filteredProducts = computed(() => {
  if (stockFilter.value === 'ALL') return products.value;
  return products.value.filter((p: any) => {
    const stock = selectedVariant(p)?.stock || 0;
    if (stockFilter.value === 'AVAILABLE') return stock > 5;
    if (stockFilter.value === 'LOW') return stock > 0 && stock <= 5;
    return stock === 0;
  });
});

const selectedVariant = (product: any) => {
  const id = selectedVariants.value[product.id];
  return product.variants?.find((v: any) => v.id === id) || product.variants?.[0];
};

const onAddToCart = (product: any, variant: any) => {
  cart.value = addItemToCart(cart.value, product.name, variant);
};

const onUpdateQty = (variantId: string, delta: number) => {
  cart.value = updateCartQty(cart.value, variantId, delta);
};

const cartTotal = computed(() => calculateCartTotal(cart.value));

const checkout = async (paymentMethod = 'CASH') => {
  isSubmitting.value = true;
  message.value = '';
  isError.value = false;
  const snapshotItems = [...cart.value];
  const snapshotTotal = cartTotal.value;
  try {
    const res: any = await $fetch(`${config.public.apiBase}/api/orders`, {
      method: 'POST',
      headers: authHeaders.value,
      body: {
        paymentMethod,
        items: cart.value.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
      },
    });
    cart.value = [];
    lastOrder.value = {
      orderNumber: res.orderNumber,
      createdAt: res.createdAt,
      paymentMethod: res.paymentMethod || paymentMethod,
      totalAmount: res.totalAmount ?? snapshotTotal,
      items: snapshotItems,
    };
    message.value = `Transaksi ${res.orderNumber} berhasil! Stok otomatis berkurang.`;
    await refresh();
  } catch (err: any) {
    isError.value = true;
    message.value = err?.data?.message || 'Gagal memproses transaksi.';
  } finally {
    isSubmitting.value = false;
  }
};

const printReceipt = () => {
  window.print();
};
</script>

<style>
@media print {
  @page {
    size: 58mm auto;
    margin: 0;
  }
  body * {
    visibility: hidden;
  }
  #pos-receipt,
  #pos-receipt * {
    visibility: visible;
  }
  #pos-receipt {
    position: fixed;
    left: 0;
    top: 0;
    width: 58mm;
  }
}
</style>
