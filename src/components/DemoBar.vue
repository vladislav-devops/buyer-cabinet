<script setup lang="ts">
import { SCENARIOS, type ScenarioId } from '../domain/scenarios';

// Панель только для демонстрации прототипа: в настоящем кабинете статус приходит с сервера.
const current = defineModel<ScenarioId>({ required: true });
</script>

<template>
  <div class="demobar" role="region" aria-label="Переключатель состояний прототипа">
    <div class="demobar__inner">
      <span class="demobar__label">Демо: состояние заявки</span>
      <div class="demobar__options" role="radiogroup" aria-label="Состояние заявки">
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
    </div>
  </div>
</template>
