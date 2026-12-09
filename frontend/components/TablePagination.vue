<template>
  <div v-if="totalPages > 1 || total > 0" class="px-4 py-3 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
    <div class="flex flex-wrap items-center gap-3">
      <span>
        Halaman <span class="font-semibold text-slate-900">{{ page }}</span> dari
        <span class="font-semibold text-slate-900">{{ Math.max(totalPages, 1) }}</span>
        ({{ total }} data)
      </span>
      <div v-if="limit !== undefined" class="flex items-center gap-1.5">
        <span>Tampilkan:</span>
        <select
          :value="limit"
          @change="(e: any) => $emit('change-limit', Number(e.target.value))"
          class="px-2 py-1 border border-slate-300 rounded-lg bg-white text-xs font-medium text-slate-700"
        >
          <option v-for="opt in [10, 20, 50, 100]" :key="opt" :value="opt">{{ opt }}</option>
        </select>
      </div>
    </div>
    <div v-if="totalPages > 1" class="flex items-center gap-1.5">
      <button
        @click="$emit('change', page - 1)"
        :disabled="page <= 1"
        class="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition"
      >
        Sebelumnya
      </button>
      <button
        @click="$emit('change', page + 1)"
        :disabled="page >= totalPages"
        class="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition"
      >
        Berikutnya
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  page: number;
  totalPages: number;
  total: number;
  limit?: number;
}>();

defineEmits(['change', 'change-limit']);
</script>
