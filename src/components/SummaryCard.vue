<script setup lang="ts">
import { computed } from 'vue';
import { formatKopecks, pluralize } from '../domain/money';
import { pricedCount, pricedTotalKopecks } from '../domain/order';
import { orderState } from '../domain/store';
import type { Scenario } from '../domain/scenarios';
import InvoiceButton from './InvoiceButton.vue';

const props = defineProps<{ scenario: Scenario }>();

const items = computed(() => orderState.value.items);
const invoice = computed(() => orderState.value.invoice);
const queued = computed(() => props.scenario.items === 'queued');
const priced = computed(() => (queued.value ? 0 : pricedCount(items.value)));
const total = computed(() => (queued.value ? 0 : pricedTotalKopecks(items.value)));
const unpriced = computed(() => (queued.value ? items.value : items.value.filter((i) => i.status !== 'matched')));
const percent = computed(() => Math.round((priced.value / items.value.length) * 100));

const label = computed(() =>
  queued.value ? 'Сумма заявки' : props.scenario.invoiceReady ? 'Сумма по счёту' : 'Предварительная сумма',
);
const unpricedNames = computed(() => unpriced.value.map((i) => `${i.clientName}, ${i.quantity} ${i.unit}`).join('; '));
</script>

<template>
  <section class="card summary" aria-labelledby="summary-title">
    <h2 id="summary-title" class="summary__label">{{ label }}</h2>

    <p v-if="queued" class="summary__empty">Появится после подбора товаров</p>
    <p v-else class="summary__total">{{ formatKopecks(total) }}</p>

    <div class="progress" aria-hidden="true">
      <span class="progress__bar" :style="{ width: `${percent}%` }" />
    </div>
    <p class="summary__count">
      Оценено {{ priced }} из {{ items.length }} {{ pluralize(items.length, ['позиции', 'позиций', 'позиций']) }}
    </p>

    <div v-if="!queued && unpriced.length > 0" class="note note--info">
      <strong>{{ scenario.invoiceReady ? 'Сумма заявки ещё может вырасти.' : 'Итог может измениться.' }}</strong>
      {{ unpricedNames }} ещё
      {{ unpriced.length === 1 ? 'не оценён и не входит' : 'не оценены и не входят' }} в сумму.
      {{
        scenario.invoiceReady
          ? 'Когда подберём, пришлём отдельное предложение. Уже выставленный счёт не изменится.'
          : 'Когда подберём, сумма заявки вырастет на его стоимость.'
      }}
    </div>

    <div class="summary__invoice">
      <template v-if="scenario.invoiceReady && invoice">
        <div class="file">
          <span class="file__icon" aria-hidden="true">PDF</span>
          <span>
            <span class="file__name">Счёт {{ invoice.number }}</span>
            <span class="file__meta">
              {{ priced }} {{ pluralize(priced, ['позиция', 'позиции', 'позиций']) }} на {{ formatKopecks(total) }}
            </span>
          </span>
        </div>
        <InvoiceButton :variant="scenario.action?.kind === 'pay' ? 'secondary' : 'primary'" />
      </template>
      <p v-else class="summary__muted">Счёт появится здесь, когда менеджер проверит подобранные товары.</p>
    </div>

    <p class="summary__fine">Учебная сумма, НДС отдельно не начисляется.</p>
  </section>
</template>
