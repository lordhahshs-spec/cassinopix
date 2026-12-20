<template>
  <div
    v-if="total > 0"
    class="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#2b2f3a] px-4 py-3 text-[11px] text-gray-400"
  >
    <p>
      Mostrando <strong class="text-gray-200">{{ rangeStart }}–{{ rangeEnd }}</strong> de
      <strong class="text-gray-200">{{ total }}</strong> registro(s)
    </p>

    <div class="flex items-center gap-1.5 flex-wrap justify-center">
      <button
        type="button"
        :disabled="page <= 1"
        @click="$emit('update:page', 1)"
        class="px-2.5 py-1.5 rounded-lg bg-[#121317] border border-[#2b2f3a] font-bold text-gray-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition"
      >
        « Primeira
      </button>
      <button
        type="button"
        :disabled="page <= 1"
        @click="$emit('update:page', page - 1)"
        class="px-2.5 py-1.5 rounded-lg bg-[#121317] border border-[#2b2f3a] font-bold text-gray-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition"
      >
        ‹ Anterior
      </button>

      <span class="px-2 font-bold text-gray-300">
        Página {{ page }} de {{ totalPages || 1 }}
      </span>

      <button
        type="button"
        :disabled="page >= totalPages"
        @click="$emit('update:page', page + 1)"
        class="px-2.5 py-1.5 rounded-lg bg-[#121317] border border-[#2b2f3a] font-bold text-gray-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition"
      >
        Próxima ›
      </button>
      <button
        type="button"
        :disabled="page >= totalPages"
        @click="$emit('update:page', totalPages)"
        class="px-2.5 py-1.5 rounded-lg bg-[#121317] border border-[#2b2f3a] font-bold text-gray-300 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed transition"
      >
        Última »
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  page: { type: Number, default: 1 },
  pageSize: { type: Number, default: 20 },
  total: { type: Number, default: 0 },
  totalPages: { type: Number, default: 0 },
});

defineEmits(['update:page']);

const rangeStart = computed(() => (props.page - 1) * props.pageSize + 1);
const rangeEnd = computed(() => Math.min(props.page * props.pageSize, props.total));
</script>
