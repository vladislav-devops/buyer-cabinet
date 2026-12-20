<script setup lang="ts">
import { computed } from 'vue';
import { formatKopecks, pluralize } from '../domain/money';
import { formatEta, pricedCount, pricedTotalKopecks } from '../domain/order';
import { orderState } from '../domain/store';
import type { Scenario } from '../domain/scenarios';
import type { OrderItem } from '../domain/types';

const props = defineProps<{ scenario: Scenario }>();

type RowState = 'matched' | 'searching' | 'question' | 'queued';

const PENDING_TEXT: Record<Exclude<RowState, 'matched'>, { badge: string; text: string }> = {
  queued: { badge: 'В очереди на подбор', text: 'Менеджер ещё не начал подбор по этой позиции.' },
  searching: { badge: 'Ищем у поставщиков', text: 'Цену и срок покажем после подбора. В сумму позиция пока не входит.' },
  question: { badge: 'Нужен ваш ответ', text: 'Ответьте на вопрос менеджера выше, чтобы мы закончили подбор.' },
};

function rowState(item: OrderItem): RowState {
  const s = props.scenario;
  if (s.items === 'queued') return 'queued';
  if (item.status === 'matched') return 'matched';
  if (s.action?.kind === 'answer' && s.action.itemId === item.id) return 'question';
  return 'searching';
}

const items = computed(() => orderState.value.items);
const queued = computed(() => props.scenario.items === 'queued');
const priced = computed(() => (queued.value ? 0 : pricedCount(items.value)));
const unpriced = computed(() => items.value.length - priced.value);
const rows = computed(() => items.value.map((item) => ({ item, state: rowState(item) })));
</script>

<template>
  <section class="card items" aria-labelledby="items-title">
    <div class="items__head">
      <h2 id="items-title" class="card__title">Товары в заявке</h2>
      <span class="items__legend">
        <span class="legend legend--client">в вашей заявке</span>
        <span class="legend legend--supplier">что предлагаем</span>
      </span>
    </div>

    <div class="items__table" role="table" aria-label="Позиции заявки">
      <div class="row row--header" role="row">
        <span role="columnheader">№</span>
        <span role="columnheader">Позиция заявки и подобранный товар</span>
        <span role="columnheader" class="num">Кол-во</span>
        <span role="columnheader" class="num">Цена</span>
        <span role="columnheader" class="num">Сумма</span>
      </div>

      <template v-for="{ item, state } in rows" :key="item.id">
        <!-- подобранная позиция -->
        <div v-if="state === 'matched'" class="row" role="row">
          <span class="row__num" role="cell">{{ item.id }}</span>
          <div class="row__names" role="cell">
            <p class="name name--client">
              <span class="name__tag">В заявке</span>
              {{ item.clientName }}
            </p>
            <p class="name name--supplier">
              <span class="name__tag">Предлагаем</span>
              {{ item.supplierName }}
              <span v-if="item.supplierSku" class="sku">арт. {{ item.supplierSku }}</span>
            </p>
          </div>
          <span class="row__cell num" role="cell" data-label="Кол-во">{{ item.quantity }} {{ item.unit }}</span>
          <span class="row__cell num" role="cell" data-label="Цена">{{ formatKopecks(item.unitPriceKopecks!) }}</span>
          <span class="row__cell num row__sum" role="cell" data-label="Сумма">{{ formatKopecks(item.lineTotalKopecks!) }}</span>
          <span class="row__cell row__eta" role="cell" data-label="Отгрузка">
            <template v-if="item.shippingEta">{{ formatEta(item.shippingEta) }}</template>
            <span v-else class="muted">Срок уточняется</span>
          </span>
        </div>

        <!-- позиция без предложения: не ноль и не ошибка, а «ещё в работе» -->
        <div v-else :class="['row', 'row--pending', `row--${state}`]" role="row">
          <span class="row__num" role="cell">{{ item.id }}</span>
          <div class="row__names" role="cell">
            <p class="name name--client">
              <span class="name__tag">В заявке</span>
              {{ item.clientName }}
            </p>
            <p class="pending">
              <span :class="['pill', state === 'question' ? 'pill--warning' : 'pill--neutral']">
                {{ PENDING_TEXT[state].badge }}
              </span>
              <span class="pending__text">{{ PENDING_TEXT[state].text }}</span>
            </p>
          </div>
          <span class="row__cell num" role="cell" data-label="Кол-во">{{ item.quantity }} {{ item.unit }}</span>
          <span class="row__cell row__nopr" role="cell" data-label="Цена и сумма">не оценена</span>
          <span class="row__cell row__eta" role="cell" data-label="Отгрузка">
            <span class="muted">после подбора</span>
          </span>
        </div>
      </template>
    </div>

    <div class="items__footer">
      <span v-if="queued">Цены появятся после подбора.</span>
      <template v-else>
        <span>
          Итого по {{ priced }}
          {{ pluralize(priced, ['подобранной позиции', 'подобранным позициям', 'подобранным позициям']) }}
          <span v-if="unpriced > 0" class="items__footer-note">
            без учёта {{ unpriced }} {{ pluralize(unpriced, ['позиции', 'позиций', 'позиций']) }} в подборе
          </span>
        </span>
        <strong class="items__footer-total">{{ formatKopecks(pricedTotalKopecks(items)) }}</strong>
      </template>
    </div>
  </section>
</template>
