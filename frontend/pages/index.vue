<template>
  <div class="flex flex-col lg:flex-row gap-6 items-start pb-20 lg:pb-0">
    <!-- Area Kiri (70%): Katalog Produk & Filter -->
    <div class="w-full lg:w-[70%] space-y-4">
      <div class="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div class="flex flex-col sm:flex-row gap-3 justify-between items-start sm:items-center">
          <div>
            <h1 class="text-xl font-bold text-slate-900">Katalog & Kasir</h1>
            <p class="text-xs text-slate-500">Scan barcode atau pilih produk untuk ditambahkan ke keranjang.</p>
          </div>
          <div class="flex items-center bg-slate-100 border border-slate-200 rounded-lg p-0.5 self-end sm:self-auto">
            <button
              @click="viewMode = 'grid'"
              :class="[
                'p-1.5 rounded-md transition',
                viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700',
              ]"
              title="Tampilan Kartu"
            >
              <LayoutGrid class="w-4 h-4" />
            </button>
            <button
              @click="viewMode = 'list'"
              :class="[
                'p-1.5 rounded-md transition',
                viewMode === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700',
              ]"
              title="Tampilan Daftar"
            >
              <List class="w-4 h-4" />
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div class="relative">
            <Barcode class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="barcodeInput"
              @keydown.enter.prevent="handleBarcodeScan"
              type="text"
              placeholder="Scan barcode / SKU + Enter"
              class="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div class="relative">
            <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              v-model="search"
              type="text"
              placeholder="Cari nama produk atau SKU..."
              class="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div class="flex flex-wrap gap-1.5 pt-1">
          <button
            v-for="f in stockFilters"
            :key="f.value"
            @click="stockFilter = f.value"
            :class="[
              'px-3 py-1 rounded-full text-xs font-medium transition',
              stockFilter === f.value
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70',
            ]"
          >
            {{ f.label }}
          </button>
        </div>
      </div>

      <div v-if="pending" class="text-center py-12 text-sm text-slate-500 bg-white rounded-xl border border-slate-200">
        Memuat katalog produk...
      </div>
      <div v-else-if="!filteredProducts.length" class="text-center py-12 bg-white rounded-xl border border-slate-200 text-sm text-slate-500">
        Tidak ada produk yang sesuai filter.
      </div>

      <!-- List View -->
      <div v-else-if="viewMode === 'list'" class="bg-white rounded-xl border border-slate-200 overflow-x-auto shadow-sm">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs uppercase tracking-wider">
            <tr>
              <th class="px-4 py-3 font-semibold">Produk</th>
              <th class="px-4 py-3 font-semibold">Varian / SKU</th>
              <th class="px-4 py-3 font-semibold">Harga</th>
              <th class="px-4 py-3 font-semibold">Stok</th>
              <th class="px-4 py-3 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="product in filteredProducts" :key="product.id" class="hover:bg-slate-50/70 transition">
              <td class="px-4 py-2.5 flex items-center gap-3">
                <img
                  :src="resolveImageUrl(product.images?.[0]?.url)"
                  :alt="product.name"
                  class="w-10 h-10 rounded-lg object-cover bg-slate-100 border border-slate-200 shrink-0"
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
                <span v-else class="text-xs text-slate-500 font-mono">
                  {{ product.variants[0]?.sku }}
                  <span v-if="product.variants[0]?.barcode" class="text-slate-400">· {{ product.variants[0]?.barcode }}</span>
                </span>
              </td>
              <td class="px-4 py-2.5 font-semibold text-slate-900">
                Rp {{ formatRp(Number(selectedVariant(product)?.finalPrice || 0)) }}
              </td>
              <td class="px-4 py-2.5 text-xs">
                <span
                  :class="[
                    'px-2 py-0.5 rounded-full font-semibold',
                    (selectedVariant(product)?.stock || 0) === 0
                      ? 'bg-rose-50 text-rose-700'
                      : (selectedVariant(product)?.stock || 0) <= 5
                        ? 'bg-amber-50 text-amber-700'
                        : 'bg-emerald-50 text-emerald-700',
                  ]"
                >
                  {{ selectedVariant(product)?.stock || 0 }} pcs
                </span>
              </td>
              <td class="px-4 py-2.5 text-right">
                <button
                  @click="onAddToCart(product, selectedVariant(product))"
                  :disabled="!selectedVariant(product) || selectedVariant(product).stock <= 0"
                  class="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 transition"
                >
                  + Tambah
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Compact Grid View -->
      <div v-else class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
        <div
          v-for="product in filteredProducts"
          :key="product.id"
          class="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col h-full"
        >
          <div class="aspect-[4/3] bg-slate-100 relative overflow-hidden border-b border-slate-100">
            <img
              :src="resolveImageUrl(product.images?.[0]?.url)"
              :alt="product.name"
              class="w-full h-full object-cover"
            />
            <span
              v-if="selectedVariant(product)?.discountType !== 'NONE' && Number(selectedVariant(product)?.discountValue) > 0"
              class="absolute top-2 left-2 px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-600 text-white shadow-sm"
            >
              {{
                selectedVariant(product).discountType === 'PERCENTAGE'
                  ? `-${selectedVariant(product).discountValue}%`
                  : `-Rp ${formatRp(Number(selectedVariant(product).discountValue))}`
              }}
            </span>
            <span
              :class="[
                'absolute top-2 right-2 px-2 py-0.5 text-[10px] font-semibold rounded-full shadow-sm',
                (selectedVariant(product)?.stock || 0) === 0
                  ? 'bg-rose-100 text-rose-700'
                  : (selectedVariant(product)?.stock || 0) <= 5
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-emerald-100 text-emerald-800',
              ]"
            >
              {{
                (selectedVariant(product)?.stock || 0) === 0
                  ? 'Habis'
                  : `Stok ${selectedVariant(product)?.stock}`
              }}
            </span>
          </div>

          <div class="p-3 flex flex-col flex-1 justify-between gap-2.5">
            <div class="space-y-1.5">
              <div>
                <h3 class="text-sm font-semibold text-slate-900 line-clamp-1" :title="product.name">
                  {{ product.name }}
                </h3>
                <p class="text-[11px] font-mono text-slate-400 truncate">
                  {{ selectedVariant(product)?.sku }}
                </p>
              </div>

              <div v-if="product.variants?.length > 1" class="flex flex-wrap gap-1">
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
            </div>

            <div class="space-y-2 pt-1">
              <div class="flex items-baseline gap-1.5">
                <span class="text-sm font-bold text-indigo-600">
                  Rp {{ formatRp(Number(selectedVariant(product)?.finalPrice || 0)) }}
                </span>
                <span
                  v-if="Number(selectedVariant(product)?.finalPrice) < Number(selectedVariant(product)?.price)"
                  class="text-[11px] text-slate-400 line-through"
                >
                  Rp {{ formatRp(Number(selectedVariant(product)?.price || 0)) }}
                </span>
              </div>

              <button
                @click="onAddToCart(product, selectedVariant(product))"
                :disabled="!selectedVariant(product) || selectedVariant(product).stock <= 0"
                class="w-full py-2 px-3 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 transition"
              >
                {{ (selectedVariant(product)?.stock || 0) <= 0 ? 'Stok Habis' : '+ Tambah ke Keranjang' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Area Kanan (30%): Sticky Shopping Cart (Desktop) -->
    <div class="hidden lg:block lg:w-[30%] lg:sticky lg:top-20">
      <CartPanel
        :cart="cart"
        :total="cartTotal"
        :is-submitting="isSubmitting"
        :message="message"
        :is-error="isError"
        @update-qty="onUpdateQty"
        @open-checkout="showCheckoutModal = true"
      />
    </div>

    <!-- Mobile Floating Cart Bar -->
    <div
      v-if="cart.length"
      class="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-4 py-3 shadow-lg flex items-center justify-between"
    >
      <div>
        <p class="text-xs text-slate-500">{{ totalCartQty }} item di keranjang</p>
        <p class="text-sm font-bold text-indigo-600">Rp {{ formatRp(cartTotal) }}</p>
      </div>
      <button
        @click="showMobileCart = true"
        class="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm"
      >
        Lihat Keranjang
      </button>
    </div>

    <!-- Mobile Cart Drawer -->
    <Teleport to="body">
      <div
        v-if="showMobileCart"
        class="lg:hidden fixed inset-0 z-50 bg-black/50 flex justify-end"
        @click.self="showMobileCart = false"
      >
        <div class="bg-slate-50 w-full max-w-sm h-full p-4 overflow-y-auto space-y-3">
          <div class="flex justify-between items-center">
            <h3 class="text-sm font-bold text-slate-900">Keranjang</h3>
            <button @click="showMobileCart = false" class="text-slate-500 font-bold">✕</button>
          </div>
          <CartPanel
            :cart="cart"
            :total="cartTotal"
            :is-submitting="isSubmitting"
            :message="message"
            :is-error="isError"
            @update-qty="onUpdateQty"
            @open-checkout="() => { showMobileCart = false; showCheckoutModal = true; }"
          />
        </div>
      </div>
    </Teleport>

    <!-- Checkout Modal -->
    <CheckoutModal
      :show="showCheckoutModal"
      :total="cartTotal"
      :item-count="totalCartQty"
      :is-submitting="isSubmitting"
      @close="showCheckoutModal = false"
      @confirm="checkout"
    />

    <!-- Modal Struk Pembelian (POS Thermal 58mm) -->
    <ReceiptModal :order="lastOrder" :cashier-name="userCookie?.username" @close="lastOrder = null" />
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
const showCheckoutModal = ref(false);
const showMobileCart = ref(false);

const resolveImageUrl = (url?: string) => {
  if (!url) return 'https://placehold.co/600x450/f1f5f9/64748b?text=No+Image';
  return url.startsWith('http') ? url : `${config.public.apiBase}${url}`;
};

const { data, pending, refresh } = await useFetch<any>(() => `${config.public.apiBase}/api/products`, {
  headers: authHeaders,
  query: { search },
  watch: [search],
});

const products = computed(() => data.value?.data || []);

const filteredProducts = computed(() => {
  return products.value.filter((p: any) => {
    const stock = selectedVariant(p)?.stock || 0;
    if (stockFilter.value === 'AVAILABLE') return stock > 0;
    if (stockFilter.value === 'LOW') return stock > 0 && stock <= 5;
    if (stockFilter.value === 'OUT') return stock === 0;
    return true;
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

const cartTotal = computed(() => calculateCartTotal(cart.value));
const totalCartQty = computed(() => cart.value.reduce((sum, i) => sum + i.quantity, 0));

const checkout = async (paymentMethod = 'CASH') => {
  if (!cart.value.length || isSubmitting.value) return;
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
    showCheckoutModal.value = false;
    lastOrder.value = {
      orderNumber: res.orderNumber,
      createdAt: res.createdAt,
      paymentMethod: res.paymentMethod || paymentMethod,
      totalAmount: res.totalAmount ?? snapshotTotal,
      items: snapshotItems,
    };
    message.value = `Transaksi berhasil! Order #${res.orderNumber}`;
    await refresh();
  } catch (err: any) {
    isError.value = true;
    message.value = err?.data?.message || 'Gagal memproses transaksi.';
  } finally {
    isSubmitting.value = false;
  }
};
</script>
