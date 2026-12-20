<script setup lang="ts">
import { invoiceLink } from '../domain/store';

// Настоящая ссылка на файл: с атрибутом download браузер сохраняет PDF сам, без скриптов.
withDefaults(defineProps<{ variant?: 'primary' | 'secondary' }>(), { variant: 'primary' });
</script>

<template>
  <a v-if="invoiceLink" :class="['btn', `btn--${variant}`]" :href="invoiceLink.href" :download="invoiceLink.downloadName">
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M12 3v12m0 0-5-5m5 5 5-5M4 19h16" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    Скачать счёт, PDF
  </a>
</template>
