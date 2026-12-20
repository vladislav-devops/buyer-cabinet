<script setup lang="ts">
import { ref } from 'vue';
import type { Action } from '../domain/scenarios';
import InvoiceButton from './InvoiceButton.vue';

defineProps<{ action: Action }>();

const answer = ref<string | null>(null);
</script>

<template>
  <section class="card action" aria-labelledby="action-title">
    <p class="eyebrow eyebrow--warning">Нужно ваше действие</p>
    <h2 id="action-title" class="action__title">{{ action.title }}</h2>
    <p class="action__text">{{ action.text }}</p>

    <div v-if="action.kind === 'pay'" class="action__buttons">
      <InvoiceButton />
      <span class="action__hint">Счёт учебный, оплачивать его не нужно.</span>
    </div>

    <template v-if="action.kind === 'answer'">
      <div v-if="!answer" class="action__buttons">
        <button v-for="opt in action.options" :key="opt" type="button" class="btn btn--secondary" @click="answer = opt">
          {{ opt }}
        </button>
      </div>
      <div v-else class="action__done" role="status">
        <strong>Ответ записан: «{{ answer }}».</strong> Менеджер получит его и продолжит подбор.
        <span class="action__hint"> В прототипе ответ никуда не отправляется.</span>
        <button type="button" class="link-btn" @click="answer = null">Изменить ответ</button>
      </div>
    </template>
  </section>
</template>
