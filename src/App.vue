<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { dataSource, loadOrderFromApi, orderState as order } from './domain/store';
import { DEFAULT_SCENARIO, findScenario, type ScenarioId } from './domain/scenarios';
import DemoBar from './components/DemoBar.vue';
import StatusPanel from './components/StatusPanel.vue';
import ActionCard from './components/ActionCard.vue';
import SummaryCard from './components/SummaryCard.vue';
import ItemsList from './components/ItemsList.vue';
import PayerCard from './components/PayerCard.vue';

// При сборке страница рендерится в HTML с состоянием по умолчанию.
// Состояние из адреса (?state=...) читаем уже в браузере, после гидратации,
// иначе серверная и клиентская разметка разойдутся.
const scenarioId = ref<ScenarioId>(DEFAULT_SCENARIO);
const scenario = computed(() => findScenario(scenarioId.value));

onMounted(() => {
  void loadOrderFromApi();
  scenarioId.value = findScenario(new URLSearchParams(window.location.search).get('state')).id;

  // Состояние пишем в адрес, чтобы можно было дать ссылку на конкретный экран.
  watch(
    scenarioId,
    (id) => {
      const url = new URL(window.location.href);
      url.searchParams.set('state', id);
      window.history.replaceState(null, '', url);
    },
    { immediate: true },
  );
});
</script>

<template>
  <DemoBar v-model="scenarioId" :source="dataSource" />

  <header class="topbar">
    <div class="topbar__inner">
      <div class="brand">
        <span class="brand__mark" aria-hidden="true">УП</span>
        <span>
          <span class="brand__name">Учебный поставщик</span>
          <span class="brand__sub">Кабинет покупателя</span>
        </span>
      </div>
      <div class="topbar__user">{{ order.payer.name }}</div>
    </div>
  </header>

  <main class="page">
    <div class="order-head">
      <p class="eyebrow">Ваша заявка</p>
      <h1>Заявка № {{ order.number }}</h1>
      <p class="order-head__meta">
        {{ order.totalCount }} позиций · канализационные трубы и фитинги
        <span class="training-chip">Учебные данные</span>
      </p>
    </div>

    <StatusPanel :scenario="scenario" />

    <div class="layout">
      <div v-if="scenario.action" class="layout__action">
        <!-- key сбрасывает выбранный ответ при смене сценария -->
        <ActionCard :key="scenario.id" :action="scenario.action" />
      </div>
      <div class="layout__summary">
        <SummaryCard :scenario="scenario" />
      </div>
      <div class="layout__items">
        <ItemsList :scenario="scenario" />
      </div>
      <div class="layout__payer">
        <PayerCard />
      </div>
    </div>

    <footer class="page-footer">
      Прототип. Реквизиты, суммы и счёт учебные, счёт не предназначен для оплаты.
    </footer>
  </main>
</template>
