<template>
  <div v-if="totalPages > 1 || total > 0" class="px-4 py-3 border-t border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
    <div>
      Menampilkan halaman <span class="font-semibold text-slate-900">{{ page }}</span> dari
      <span class="font-semibold text-slate-900">{{ Math.max(totalPages, 1) }}</span>
      ({{ total }} data)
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
}>();

defineEmits(['change']);
</script>
