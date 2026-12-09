<template>
  <Teleport to="body">
    <div v-if="show" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
    <div class="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-xl flex flex-col">
      <div class="overflow-y-auto p-6 space-y-4">
      <div class="flex justify-between items-center border-b border-slate-100 pb-3">
        <h2 class="text-lg font-bold">{{ editingId ? 'Edit Produk' : 'Tambah Produk Baru' }}</h2>
        <button @click="$emit('close')" class="text-slate-400 hover:text-slate-600 font-bold">✕</button>
      </div>

      <div class="space-y-3">
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Nama Produk *</label>
          <input
            v-model="form.name"
            type="text"
            :class="['w-full px-3 py-2 border rounded-lg text-sm', errors?.name ? 'border-rose-500 focus:ring-rose-500' : 'border-slate-300']"
          />
          <p v-if="errors?.name" class="text-xs text-rose-600 mt-1">{{ errors.name }}</p>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Deskripsi</label>
          <textarea v-model="form.description" rows="2" class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Upload Gambar Produk</label>
          <div
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleDrop"
            @click="fileInputRef?.click()"
            :class="[
              'border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition',
              isDragging
                ? 'border-indigo-500 bg-indigo-50/70'
                : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50',
            ]"
          >
            <input
              ref="fileInputRef"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              @change="handleFileUpload"
              class="hidden"
            />
            <div v-if="uploading" class="text-xs font-medium text-indigo-600 py-2">Mengunggah gambar...</div>
            <div v-else-if="form.imageUrl" class="flex items-center justify-center gap-3">
              <img :src="resolveImageUrl(form.imageUrl)" alt="Preview" class="h-14 w-14 object-cover rounded-lg border border-slate-200" />
              <div class="text-left">
                <p class="text-xs font-medium text-slate-700">Gambar siap digunakan</p>
                <button
                  type="button"
                  @click.stop="form.imageUrl = ''"
                  class="text-xs text-rose-600 hover:underline mt-0.5"
                >
                  Hapus Gambar
                </button>
              </div>
            </div>
            <div v-else class="space-y-1 py-1">
              <UploadCloud class="w-6 h-6 text-slate-400 mx-auto" />
              <p class="text-xs text-slate-600">
                <span class="font-semibold text-indigo-600">Klik untuk pilih</span> atau drag &amp; drop gambar di sini
              </p>
              <p class="text-[11px] text-slate-400">JPG, PNG, WEBP, GIF (maks. 5MB)</p>
            </div>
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
                <input
                  v-model="v.sku"
                  type="text"
                  :class="['w-full px-2 py-1.5 border rounded text-xs', errors?.variants?.[idx]?.sku ? 'border-rose-500 focus:ring-rose-500' : 'border-slate-300']"
                />
                <p v-if="errors?.variants?.[idx]?.sku" class="text-[11px] text-rose-600 mt-0.5">
                  {{ errors.variants[idx].sku }}
                </p>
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
                <input v-model.number="v.stock" type="number" class="w-full px-2 py-1.5 border border-slate-300 rounded text-xs" />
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
  </div>
  </Teleport>
</template>

<script setup lang="ts">
import { UploadCloud } from 'lucide-vue-next';

const props = defineProps<{
  show: boolean;
  editingId: string | null;
  saving: boolean;
  form: any;
  errors?: { name?: string; variants?: Record<number, { sku?: string }> };
}>();

defineEmits(['close', 'save', 'add-variant']);

const config = useRuntimeConfig();
const tokenCookie = useCookie<string | null>('auth_token');
const { showAlert } = useDialog();
const uploading = ref(false);
const isDragging = ref(false);
const fileInputRef = ref<HTMLInputElement | null>(null);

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

const uploadFile = async (file: File) => {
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
  }
};

const handleFileUpload = async (e: Event) => {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;
  await uploadFile(file);
  target.value = '';
};

const handleDrop = async (e: DragEvent) => {
  isDragging.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  await uploadFile(file);
};
</script>
