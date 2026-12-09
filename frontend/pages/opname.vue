<template>
  <div class="space-y-6">
    <div class="flex justify-between items-center">
      <div>
        <h1 class="text-2xl font-bold text-slate-900">Stock Opname</h1>
        <p class="text-sm text-slate-500">Rekonsiliasi stok sistem dengan stok fisik gudang.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <input
          v-model="newOpnameDate"
          type="date"
          class="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
          title="Tanggal Opname"
        />
        <button
          @click="createOpname"
          :disabled="creating"
          class="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700 disabled:bg-slate-400 transition"
        >
          {{ creating ? 'Membuat...' : '+ Buat Sesi Opname Baru' }}
        </button>
      </div>
    </div>

    <div v-if="!opnames?.length" class="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
      Belum ada sesi Stock Opname. Klik tombol di atas untuk memulai.
    </div>

    <div v-for="op in opnames" :key="op.id" class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap justify-between items-center gap-3">
        <div>
          <span class="font-bold text-slate-900">{{ op.opnameNumber }}</span>
          <span
            :class="[
              'ml-2 text-xs font-semibold px-2.5 py-0.5 rounded-full',
              op.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700',
            ]"
          >
            {{ op.status }}
          </span>
          <div class="text-xs text-slate-500 mt-1">
            Tanggal Opname: {{ new Date(op.opnameDate || op.createdAt).toLocaleDateString('id-ID', { dateStyle: 'medium' }) }}
          </div>
        </div>

        <div v-if="op.status === 'DRAFT'" class="flex flex-wrap items-center gap-2">
          <input
            type="date"
            :value="(op.opnameDate || op.createdAt).slice(0, 10)"
            @change="(e: any) => updateOpnameDate(op.id, e.target.value)"
            class="px-2 py-1 bg-white border border-slate-300 rounded-lg text-xs"
            title="Ubah Tanggal Opname"
          />
          <button
            @click="deleteOpname(op.id)"
            class="px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-lg hover:bg-rose-100"
          >
            Hapus
          </button>
          <button
            @click="saveDraft(op)"
            class="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Simpan Draft
          </button>
          <button
            @click="finalizeOpname(op)"
            class="px-3 py-1.5 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
          >
            Finalize & Sesuaikan Stok
          </button>
        </div>
      </div>

      <table class="w-full text-left text-sm">
        <thead class="border-b border-slate-200 text-slate-600 bg-white">
          <tr>
            <th class="px-4 py-2.5 font-semibold">Produk & Varian (SKU)</th>
            <th class="px-4 py-2.5 font-semibold">Stok Sistem</th>
            <th class="px-4 py-2.5 font-semibold">Stok Fisik</th>
            <th class="px-4 py-2.5 font-semibold">Selisih</th>
            <th class="px-4 py-2.5 font-semibold">Catatan</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-for="item in op.items" :key="item.id">
            <td class="px-4 py-2.5">
              <p class="font-medium text-slate-900">{{ item.variant?.product?.name }}</p>
              <p class="text-xs text-slate-500">{{ item.variant?.name }} ({{ item.variant?.sku }})</p>
            </td>
            <td class="px-4 py-2.5 font-medium">{{ item.systemStock }}</td>
            <td class="px-4 py-2.5">
              <input
                v-if="op.status === 'DRAFT'"
                v-model.number="item.physicalStock"
                type="number"
                min="0"
                class="w-24 px-2 py-1 border border-slate-300 rounded text-sm"
              />
              <span v-else class="font-semibold">{{ item.physicalStock }}</span>
            </td>
            <td class="px-4 py-2.5 font-bold">
              <span
                :class="[
                  item.physicalStock - item.systemStock > 0
                    ? 'text-emerald-600'
                    : item.physicalStock - item.systemStock < 0
                      ? 'text-rose-600'
                      : 'text-slate-400',
                ]"
              >
                {{ item.physicalStock - item.systemStock > 0 ? '+' : '' }}{{ item.physicalStock - item.systemStock }}
              </span>
            </td>
            <td class="px-4 py-2.5">
              <input
                v-if="op.status === 'DRAFT'"
                v-model="item.notes"
                type="text"
                placeholder="Alasan selisih..."
                class="w-full px-2 py-1 border border-slate-300 rounded text-xs"
              />
              <span v-else class="text-xs text-slate-500">{{ item.notes || '-' }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
const config = useRuntimeConfig();
const tokenCookie = useCookie<string | null>('auth_token');
const { showConfirm, showAlert } = useDialog();
const authHeaders = computed(() => (tokenCookie.value ? { Authorization: `Bearer ${tokenCookie.value}` } : {}));
const creating = ref(false);
const newOpnameDate = ref(new Date().toISOString().slice(0, 10));

const { data: opnames, refresh } = await useFetch<any[]>(() => `${config.public.apiBase}/api/stock-opnames`, {
  headers: authHeaders,
  deep: true,
});

const createOpname = async () => {
  creating.value = true;
  try {
    await $fetch(`${config.public.apiBase}/api/stock-opnames`, {
      method: 'POST',
      headers: authHeaders.value,
      body: { opnameDate: newOpnameDate.value },
    });
    await refresh();
  } catch (err: any) {
    await showAlert(err?.data?.message || 'Gagal membuat sesi opname', 'Error');
  } finally {
    creating.value = false;
  }
};

const updateOpnameDate = async (id: string, opnameDate: string) => {
  try {
    await $fetch(`${config.public.apiBase}/api/stock-opnames/${id}`, {
      method: 'PUT',
      headers: authHeaders.value,
      body: { opnameDate },
    });
    await refresh();
  } catch (err: any) {
    await showAlert(err?.data?.message || 'Gagal mengubah tanggal opname', 'Error');
  }
};

const deleteOpname = async (id: string) => {
  if (!(await showConfirm('Yakin ingin menghapus sesi opname DRAFT ini?', 'Hapus Stock Opname'))) return;
  try {
    await $fetch(`${config.public.apiBase}/api/stock-opnames/${id}`, {
      method: 'DELETE',
      headers: authHeaders.value,
    });
    await refresh();
  } catch (err: any) {
    await showAlert(err?.data?.message || 'Gagal menghapus sesi opname', 'Error');
  }
};

const saveDraft = async (op: any) => {
  await $fetch(`${config.public.apiBase}/api/stock-opnames/${op.id}/items`, {
    method: 'PUT',
    headers: authHeaders.value,
    body: {
      items: op.items.map((i: any) => ({
        variantId: i.variantId,
        physicalStock: Math.max(0, Math.trunc(Number(i.physicalStock) || 0)),
        notes: i.notes,
      })),
    },
  });
  await showAlert('Draft Stock Opname tersimpan!', 'Berhasil');
  await refresh();
};

const finalizeOpname = async (op: any) => {
  if (!(await showConfirm('Yakin finalize? Stok sistem akan langsung disesuaikan dengan stok fisik.', 'Finalize Stock Opname'))) return;
  await $fetch(`${config.public.apiBase}/api/stock-opnames/${op.id}/items`, {
    method: 'PUT',
    headers: authHeaders.value,
    body: {
      items: op.items.map((i: any) => ({
        variantId: i.variantId,
        physicalStock: Math.max(0, Math.trunc(Number(i.physicalStock) || 0)),
        notes: i.notes,
      })),
    },
  });
  await $fetch(`${config.public.apiBase}/api/stock-opnames/${op.id}/finalize`, { method: 'POST', headers: authHeaders.value });
  await showAlert('Stock Opname selesai! Stok sistem telah diperbarui.', 'Berhasil');
  await refresh();
};
</script>
