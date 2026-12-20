<script setup lang="ts">
import { computed } from 'vue';
import { PAYMENT, STAGES, stageIndex, type Scenario } from '../domain/scenarios';

const props = defineProps<{ scenario: Scenario }>();

const current = computed(() => stageIndex(props.scenario.stage));
const payment = computed(() => PAYMENT[props.scenario.payment]);
const needsAction = computed(() => Boolean(props.scenario.action));

const STATE_LABEL = { done: 'пройден', current: 'текущий этап', todo: 'впереди' } as const;

function stepState(i: number): keyof typeof STATE_LABEL {
  return i < current.value ? 'done' : i === current.value ? 'current' : 'todo';
}
</script>

<template>
  <section class="card status" aria-labelledby="status-title">
    <div class="status__top">
      <div>
        <p class="eyebrow">Сейчас</p>
        <h2 id="status-title" class="status__headline">{{ scenario.headline }}</h2>
        <p class="status__text">{{ scenario.text }}</p>
      </div>
      <span :class="['pill', needsAction ? 'pill--warning' : 'pill--neutral']">
        {{ needsAction ? 'Нужно ваше действие' : 'От вас ничего не требуется' }}
      </span>
    </div>

    <ol class="stepper" aria-label="Этапы обработки заявки">
      <li
        v-for="(stage, i) in STAGES"
        :key="stage.id"
        :class="['step', `step--${stepState(i)}`]"
        :aria-current="stepState(i) === 'current' ? 'step' : undefined"
      >
        <span class="step__dot" aria-hidden="true">{{ stepState(i) === 'done' ? '✓' : i + 1 }}</span>
        <span class="step__body">
          <span class="step__title">{{ stage.title }}</span>
          <span class="step__hint">
            <span class="visually-hidden">{{ STATE_LABEL[stepState(i)] }}: </span>
            {{ stepState(i) === 'done' ? 'Готово' : stage.hint }}
          </span>
        </span>
      </li>
    </ol>

    <div class="status__bottom">
      <div class="status__payment">
        <span class="status__label">Оплата</span>
        <span :class="['pill', `pill--${payment.tone}`]">{{ payment.title }}</span>
        <span class="status__muted">{{ payment.text }}</span>
      </div>
      <div class="status__next">
        <span class="status__label">Что дальше</span>
        <span>{{ scenario.next }}</span>
      </div>
    </div>
  </section>
</template>
