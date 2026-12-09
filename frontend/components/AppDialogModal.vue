<template>
  <Teleport to="body">
    <div
      v-if="state.open"
      class="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      @click.self="resolveDialog(false)"
    >
      <div class="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-slate-100 pb-3">
          <h3 class="text-base font-bold text-slate-900">{{ state.title }}</h3>
          <button
            @click="resolveDialog(false)"
            class="text-slate-400 hover:text-slate-600 font-bold"
          >
            ✕
          </button>
        </div>

        <p class="text-sm text-slate-600 leading-relaxed">{{ state.message }}</p>

        <div class="flex justify-end gap-2 pt-2">
          <button
            v-if="state.mode === 'confirm'"
            @click="resolveDialog(false)"
            class="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition"
          >
            Batal
          </button>
          <button
            @click="resolveDialog(true)"
            class="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition"
          >
            {{ state.mode === 'confirm' ? 'Ya, Lanjutkan' : 'OK' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const { state, resolveDialog } = useDialog();
</script>
