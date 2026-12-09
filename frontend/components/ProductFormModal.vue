<template>
  <Teleport to="body">
    <div v-if="show" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
    <div class="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
      <div class="flex justify-between items-center border-b border-slate-100 pb-3">
        <h2 class="text-lg font-bold">{{ editingId ? 'Edit Produk' : 'Tambah Produk Baru' }}</h2>
        <button @click="$emit('close')" class="text-slate-400 hover:text-slate-600 font-bold">✕</button>
      </div>

      <div class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Produk *</label>
          <input v-model="form.name" type="text" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Deskripsi</label>
          <textarea v-model="form.description" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Upload Gambar Produk</label>
          <div class="flex items-center gap-3">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              @change="handleFileUpload"
              class="block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
            />
            <span v-if="uploading" class="text-xs text-indigo-600 whitespace-nowrap">Mengunggah...</span>
          </div>
          <div v-if="form.imageUrl" class="mt-2 flex items-center gap-2">
            <img :src="resolveImageUrl(form.imageUrl)" alt="Preview" class="h-14 w-14 object-cover rounded-lg border border-slate-200" />
            <button type="button" @click="form.imageUrl = ''" class="text-xs text-rose-600 hover:underline">Hapus Gambar</button>
          </div>
        </div>

        <div class="pt-2">
          <div class="flex justify-between items-center mb-2">
            <label class="text-xs font-semibold text-slate-700">Varian, Harga & Diskon</label>
            <button @click="$emit('add-variant')" type="button" class="text-xs text-indigo-600 font-semibold hover:underline">
              + Tambah Varian
            </button>
          </div>

          <div v-for="(v, idx) in form.variants" :key="idx" class="p-3 bg-slate-50 rounded-lg border border-slate-200 mb-2 space-y-2">
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div>
                <label class="text-[11px] text-slate-500">SKU *</label>
                <input v-model="v.sku" type="text" class="w-full px-2 py-1.5 border border-slate-300 rounded text-xs" />
              </div>
              <div>
                <label class="text-[11px] text-slate-500">Barcode</label>
                <input v-model="v.barcode" type="text" placeholder="Scan / ketik kode" class="w-full px-2 py-1.5 border border-slate-300 rounded text-xs" />
              </div>
              <div>
                <label class="text-[11px] text-slate-500">Nama Varian</label>
                <input v-model="v.name" type="text" placeholder="Default / Merah - L" class="w-full px-2 py-1.5 border border-slate-300 rounded text-xs" />
              </div>
              <div>
                <label class="text-[11px] text-slate-500">Stok</label>
                <input v-model.number="v.stock" type="number" min="0" class="w-full px-2 py-1.5 border border-slate-300 rounded text-xs" />
              </div>
              <div>
                <label class="text-[11px] text-slate-500">Harga (Rp)</label>
                <div class="relative">
                  <span class="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">Rp</span>
                  <input
                    :value="formatRupiahInput(v.price)"
                    @input="(e: any) => (v.price = parseRupiahInput(e.target.value))"
                    type="text"
                    inputmode="numeric"
                    class="w-full pl-7 pr-2 py-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
              </div>
              <div>
                <label class="text-[11px] text-slate-500">Tipe Diskon</label>
                <select v-model="v.discountType" class="w-full px-2 py-1.5 border border-slate-300 rounded text-xs bg-white">
                  <option value="NONE">Tidak Ada</option>
                  <option value="PERCENTAGE">Persentase (%)</option>
                  <option value="FIXED">Nominal (Rp)</option>
                </select>
              </div>
              <div>
                <label class="text-[11px] text-slate-500">
                  {{ v.discountType === 'PERCENTAGE' ? 'Nilai Diskon (%)' : 'Nilai Diskon (Rp)' }}
                </label>
                <div v-if="v.discountType !== 'PERCENTAGE'" class="relative">
                  <span class="absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">Rp</span>
                  <input
                    :value="formatRupiahInput(v.discountValue)"
                    @input="(e: any) => (v.discountValue = parseRupiahInput(e.target.value))"
                    type="text"
                    inputmode="numeric"
                    class="w-full pl-7 pr-2 py-1.5 border border-slate-300 rounded text-xs"
                  />
                </div>
                <input
                  v-else
                  v-model.number="v.discountValue"
                  type="number"
                  min="0"
                  max="100"
                  class="w-full px-2 py-1.5 border border-slate-300 rounded text-xs"
                />
              </div>
            </div>
            <button v-if="form.variants.length > 1" @click="form.variants.splice(idx, 1)" class="text-xs text-rose-600 hover:underline">
              Hapus Varian
            </button>
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
        <button @click="$emit('close')" class="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg">Batal</button>
        <button @click="$emit('save')" :disabled="saving || uploading" class="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:bg-slate-400">
          {{ saving ? 'Menyimpan...' : 'Simpan Produk' }}
        </button>
      </div>
    </div>
  </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  show: boolean;
  editingId: string | null;
  saving: boolean;
  form: any;
}>();

defineEmits(['close', 'save', 'add-variant']);

const config = useRuntimeConfig();
const tokenCookie = useCookie<string | null>('auth_token');
const { showAlert } = useDialog();
const uploading = ref(false);

const resolveImageUrl = (url: string) => {
  if (!url) return '';
  return url.startsWith('http') ? url : `${config.public.apiBase}${url}`;
};

const formatRupiahInput = (val: number | string) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('id-ID').format(num);
};

const parseRupiahInput = (val: string) => {
  const digits = val.replace(/\D/g, '');
  return digits ? Number(digits) : 0;
};

const handleFileUpload = async (e: Event) => {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  uploading.value = true;
  try {
    const formData = new FormData();
    formData.append('file', file);
    const res: any = await $fetch(`${config.public.apiBase}/api/products/upload`, {
      method: 'POST',
      headers: tokenCookie.value ? { Authorization: `Bearer ${tokenCookie.value}` } : {},
      body: formData,
    });
    props.form.imageUrl = res.url;
  } catch (err: any) {
    await showAlert(err?.data?.message || 'Gagal mengunggah gambar', 'Error');
  } finally {
    uploading.value = false;
    target.value = '';
  }
};
</script>
