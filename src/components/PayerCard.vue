<script setup lang="ts">
import { computed } from 'vue';
import { orderState } from '../domain/store';

const p = computed(() => orderState.value.payer);
</script>

<template>
  <section class="card payer" aria-labelledby="payer-title">
    <h2 id="payer-title" class="card__title">Плательщик</h2>
    <dl class="payer__list">
      <div>
        <dt>Организация</dt>
        <dd>{{ p.name }}</dd>
      </div>
      <div>
        <dt>ИНН / КПП</dt>
        <dd class="mono">{{ p.inn }}<template v-if="p.kpp"> / {{ p.kpp }}</template></dd>
      </div>
      <div>
        <dt>Адрес</dt>
        <dd>{{ p.address }}</dd>
      </div>
      <div>
        <dt>Почта для документов</dt>
        <dd>{{ p.email }}</dd>
      </div>
    </dl>
    <p v-if="p.isFictional" class="payer__note">{{ p.note }}</p>
  </section>
</template>
