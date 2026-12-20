<script setup lang="ts">
import { ref } from 'vue';
import type { Action } from '../domain/scenarios';
import { sendAnswer, type AnswerResult } from '../domain/store';
import InvoiceButton from './InvoiceButton.vue';

const props = defineProps<{ action: Action }>();

const answer = ref<string | null>(null);
const result = ref<AnswerResult | null>(null);
const sending = ref(false);

async function choose(option: string): Promise<void> {
  if (sending.value || props.action.itemId === undefined) return;
  sending.value = true;
  answer.value = option;
  result.value = await sendAnswer(props.action.itemId, option);
  sending.value = false;
}

function reset(): void {
  answer.value = null;
  result.value = null;
}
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
      <div v-if="!result" class="action__buttons">
        <button
          v-for="opt in action.options"
          :key="opt"
          type="button"
          class="btn btn--secondary"
          :disabled="sending"
          @click="choose(opt)"
        >
          {{ opt }}
        </button>
      </div>
      <div v-else-if="result.saved || result.reason === 'demo'" class="action__done" role="status">
        <strong>Ответ записан: «{{ answer }}».</strong> Менеджер получит его и продолжит подбор.
        <span v-if="result.saved" class="action__hint"> Ответ сохранён в базе.</span>
        <span v-else class="action__hint"> В статическом демо ответ никуда не отправляется.</span>
        <button type="button" class="link-btn" @click="reset">Изменить ответ</button>
      </div>
      <div v-else class="action__error" role="alert">
        <strong>Не удалось отправить ответ.</strong> Проверьте соединение и попробуйте ещё раз.
        <button type="button" class="link-btn" @click="reset">Попробовать снова</button>
      </div>
    </template>
  </section>
</template>
