<template>
  <div ref="rootRef" class="relative">
    <button
      type="button"
      @click="open = !open"
      class="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-700 flex items-center justify-between gap-2 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
    >
      <span class="truncate">{{ selectedLabel }}</span>
      <ChevronDown :class="['w-4 h-4 text-slate-400 shrink-0 transition-transform', open ? 'rotate-180' : '']" />
    </button>

    <div
      v-if="open"
      class="absolute z-40 mt-1.5 w-full min-w-[140px] bg-white border border-slate-200 rounded-xl shadow-lg py-1 max-h-60 overflow-y-auto"
    >
      <button
        v-for="opt in options"
        :key="String(opt.value)"
        type="button"
        @click="selectOption(opt.value)"
        :class="[
          'w-full px-3 py-2 text-left text-sm flex items-center justify-between transition',
          opt.value === modelValue
            ? 'bg-indigo-50 text-indigo-700 font-semibold'
            : 'text-slate-700 hover:bg-slate-50',
        ]"
      >
        <span class="truncate">{{ opt.label }}</span>
        <Check v-if="opt.value === modelValue" class="w-3.5 h-3.5 text-indigo-600 shrink-0" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronDown, Check } from 'lucide-vue-next';

const props = defineProps<{
  modelValue: string | number;
  options: { label: string; value: string | number }[];
}>();

const emit = defineEmits(['update:modelValue', 'change']);

const open = ref(false);
const rootRef = ref<HTMLElement | null>(null);

const selectedLabel = computed(() => {
  const found = props.options.find((o) => o.value === props.modelValue);
  return found ? found.label : '';
});

const selectOption = (val: string | number) => {
  emit('update:modelValue', val);
  emit('change', val);
  open.value = false;
};

const onClickOutside = (e: MouseEvent) => {
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
    open.value = false;
  }
};

onMounted(() => document.addEventListener('click', onClickOutside));
onUnmounted(() => document.removeEventListener('click', onClickOutside));
</script>
