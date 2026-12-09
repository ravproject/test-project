<template>
  <div class="space-y-6">
    <PageHeader title="Kelola Produk" subtitle="Tambah, ubah, dan kelola varian serta stok produk.">
      <template #actions>
        <button
          @click="openCreateModal"
          class="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 transition"
        >
          + Tambah Produk
        </button>
      </template>
    </PageHeader>

    <div class="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
      <input
        v-model="filters.search"
        type="text"
        placeholder="Cari nama produk, SKU, atau barcode..."
        class="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm"
      />
      <BaseSelect
        v-model="filters.inStockOnly"
        :options="[
          { label: 'Semua Status Stok', value: 'false' },
          { label: 'Hanya Stok Tersedia', value: 'true' },
        ]"
        class="sm:w-48"
      />
      <BaseSelect
        v-model="filters.limit"
        :options="[10, 20, 50, 100].map((n) => ({ label: `${n} / hal`, value: n }))"
        @change="filters.page = 1"
        class="sm:w-32"
      />
    </div>

    <div class="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
          <tr>
            <th class="px-4 py-3 font-semibold">Produk</th>
            <th class="px-4 py-3 font-semibold">Varian & SKU</th>
            <th class="px-4 py-3 font-semibold">Harga & Diskon</th>
            <th class="px-4 py-3 font-semibold">Total Stok</th>
            <th class="px-4 py-3 font-semibold text-right">Aksi</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="p in products" :key="p.id" class="hover:bg-slate-50">
            <td class="px-4 py-3 flex items-center gap-3">
              <img
                :src="p.images?.[0]?.url || 'https://placehold.co/100x100?text=No+Img'"
                class="w-12 h-12 rounded-lg object-cover border border-slate-200"
              />
              <div>
                <p class="font-semibold text-slate-900">{{ p.name }}</p>
                <p class="text-xs text-slate-500 line-clamp-1">{{ p.description }}</p>
              </div>
            </td>
            <td class="px-4 py-3">
              <div v-for="v in p.variants" :key="v.id" class="text-xs mb-1">
                <span class="font-medium">{{ v.name }}</span>
                <span class="text-slate-400"> ({{ v.sku }})</span>
              </div>
            </td>
            <td class="px-4 py-3">
              <div v-for="v in p.variants" :key="v.id" class="text-xs mb-1">
                <span class="font-semibold text-indigo-600">Rp {{ formatRp(v.finalPrice) }}</span>
                <span v-if="v.discountType !== 'NONE' && v.discountValue > 0" class="text-rose-500 ml-1">
                  ({{ v.discountType === 'PERCENTAGE' ? `-${v.discountValue}%` : `-Rp ${formatRp(v.discountValue)}` }})
                </span>
              </div>
            </td>
            <td class="px-4 py-3">
              <div v-for="v in p.variants" :key="v.id" class="text-xs mb-1">{{ v.stock }} pcs</div>
            </td>
            <td class="px-4 py-3 text-right space-x-2">
              <button
                @click="openEditModal(p)"
                title="Edit Produk"
                class="inline-flex items-center justify-center p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition"
              >
                <Pencil class="w-4 h-4" />
              </button>
              <button
                @click="deleteProduct(p.id)"
                title="Hapus Produk"
                class="inline-flex items-center justify-center p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </td>
          </tr>
          <tr v-if="!products.length">
            <td colspan="5" class="px-4 py-8 text-center text-slate-500">Belum ada data produk.</td>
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

    <ProductFormModal
      :show="showModal"
      :editing-id="editingId"
      :saving="saving"
      :form="form"
      :errors="formErrors"
      @close="showModal = false"
      @save="saveProduct"
      @add-variant="addVariant"
    />
  </div>
</template>

<script setup lang="ts">
import { Pencil, Trash2 } from 'lucide-vue-next';
import { formatRp } from '~/utils/pricing';

const config = useRuntimeConfig();
const tokenCookie = useCookie<string | null>('auth_token');
const { showConfirm, showAlert } = useDialog();
const authHeaders = computed(() => (tokenCookie.value ? { Authorization: `Bearer ${tokenCookie.value}` } : {}));
const filters = ref({
  search: '',
  inStockOnly: 'false',
  page: 1,
  limit: 10,
});

watch(
  () => [filters.value.search, filters.value.inStockOnly],
  () => {
    filters.value.page = 1;
  },
);

const { data, refresh } = await useFetch<any>(() => `${config.public.apiBase}/api/products`, {
  headers: authHeaders,
  query: filters,
  watch: [filters],
});
const products = computed(() => data.value?.data || []);
const meta = computed(() => data.value?.meta || { page: 1, totalPages: 1, total: 0 });

const showModal = ref(false);
const editingId = ref<string | null>(null);
const saving = ref(false);
const formErrors = ref<{ name?: string; variants?: Record<number, { sku?: string }> }>({});

const form = ref({
  name: '',
  description: '',
  imageUrl: '',
  variants: [{ sku: '', barcode: '', name: 'Default', price: 0, discountType: 'NONE', discountValue: 0, stock: 0 }],
});

const openCreateModal = () => {
  editingId.value = null;
  formErrors.value = {};
  form.value = {
    name: '',
    description: '',
    imageUrl: '',
    variants: [{ sku: `SKU-${Date.now().toString().slice(-4)}`, barcode: '', name: 'Default', price: 10000, discountType: 'NONE', discountValue: 0, stock: 10 }],
  };
  showModal.value = true;
};

const openEditModal = (p: any) => {
  editingId.value = p.id;
  formErrors.value = {};
  form.value = {
    name: p.name,
    description: p.description || '',
    imageUrl: p.images?.[0]?.url || '',
    variants: p.variants.map((v: any) => ({
      sku: v.sku,
      barcode: v.barcode || '',
      name: v.name,
      price: Number(v.price),
      discountType: v.discountType,
      discountValue: Number(v.discountValue),
      stock: v.stock,
    })),
  };
  showModal.value = true;
};

const addVariant = () => {
  form.value.variants.push({
    sku: `SKU-${Date.now().toString().slice(-4)}`,
    barcode: '',
    name: '',
    price: 0,
    discountType: 'NONE',
    discountValue: 0,
    stock: 0,
  });
};

const saveProduct = async () => {
  const nextErrors: { name?: string; variants?: Record<number, { sku?: string }> } = {};
  if (!form.value.name.trim()) {
    nextErrors.name = 'Nama Produk wajib diisi.';
  }
  const variantErrors: Record<number, { sku?: string }> = {};
  form.value.variants.forEach((v: any, idx: number) => {
    if (!v.sku?.trim()) {
      variantErrors[idx] = { sku: 'SKU wajib diisi.' };
    }
  });
  if (Object.keys(variantErrors).length > 0) {
    nextErrors.variants = variantErrors;
  }
  formErrors.value = nextErrors;
  if (nextErrors.name || nextErrors.variants) return;

  saving.value = true;
  try {
    const payload = {
      name: form.value.name,
      description: form.value.description,
      images: form.value.imageUrl ? [{ url: form.value.imageUrl, isPrimary: true }] : [],
      variants: form.value.variants.map((v: any) => ({
        ...v,
        price: Number(v.price) || 0,
        discountValue: Number(v.discountValue) || 0,
        stock: Math.max(0, Math.trunc(Number(v.stock) || 0)),
      })),
    };
    if (editingId.value) {
      await $fetch(`${config.public.apiBase}/api/products/${editingId.value}`, { method: 'PUT', headers: authHeaders.value, body: payload });
    } else {
      await $fetch(`${config.public.apiBase}/api/products`, { method: 'POST', headers: authHeaders.value, body: payload });
    }
    showModal.value = false;
    await refresh();
  } catch (err: any) {
    await showAlert(err?.data?.message || 'Gagal menyimpan produk', 'Error');
  } finally {
    saving.value = false;
  }
};

const deleteProduct = async (id: string) => {
  if (!(await showConfirm('Yakin ingin menghapus produk ini?', 'Hapus Produk'))) return;
  await $fetch(`${config.public.apiBase}/api/products/${id}`, { method: 'DELETE', headers: authHeaders.value });
  await refresh();
};
</script>
