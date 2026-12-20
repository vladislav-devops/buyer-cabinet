<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue';
import { SCENARIOS, type ScenarioId } from '../domain/scenarios';
import type { DataSource } from '../domain/store';

// Панель только для демонстрации прототипа: в настоящем кабинете статус приходит с сервера.
const current = defineModel<ScenarioId>({ required: true });
defineProps<{ source: DataSource }>();

// На телефоне кнопки прокручиваются вбок: активную держим в видимой части полосы.
const options = ref<HTMLElement | null>(null);
async function revealActive(): Promise<void> {
  await nextTick();
  const box = options.value;
  const btn = box?.querySelector<HTMLElement>('.is-active');
  if (!box || !btn || box.scrollWidth <= box.clientWidth) return;
  box.scrollTo({ left: btn.offsetLeft - box.offsetLeft - 12, behavior: 'smooth' });
}
onMounted(revealActive);
watch(current, revealActive);

const SOURCE_TEXT: Record<DataSource, string> = {
  snapshot: 'Данные: снимок из сборки',
  api: 'Данные: API и PostgreSQL',
  'api-error': 'API недоступен, показан снимок',
};
</script>

<template>
  <div class="demobar" role="region" aria-label="Переключатель состояний прототипа">
    <div class="demobar__inner">
      <span class="demobar__label">Демо: состояние заявки</span>
      <div ref="options" class="demobar__options" role="radiogroup" aria-label="Состояние заявки">
        <button
          v-for="(s, i) in SCENARIOS"
          :key="s.id"
          type="button"
          role="radio"
          :aria-checked="s.id === current"
          :class="['demobar__btn', { 'is-active': s.id === current }]"
          @click="current = s.id"
        >
          <span class="demobar__num">{{ i + 1 }}</span>
          {{ s.demoLabel }}
        </button>
      </div>
      <span :class="['demobar__source', `demobar__source--${source}`]" data-testid="data-source">{{ SOURCE_TEXT[source] }}</span>
    </div>
  </div>
</template>
