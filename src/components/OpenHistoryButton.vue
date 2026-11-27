<template>
  <button
    class="open-history-fab"
    :class="{ 'is-active': active }"
    type="button"
    :aria-label="active ? '退出最近打开' : '最近打开'"
    :aria-pressed="active"
    v-tooltip="active ? '退出最近打开' : '最近打开的书签'"
    @click="emit('toggle')"
  >
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="20" height="20">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" stroke-linecap="round" />
    </svg>
  </button>
</template>

<script setup>
defineProps({
  active: { type: Boolean, default: false }
})
const emit = defineEmits(['toggle'])
</script>

<style scoped>
.open-history-fab {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 150;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--nav-primary) 22%, transparent);
  background: var(--nav-glass);
  backdrop-filter: blur(20px) saturate(1.4);
  -webkit-backdrop-filter: blur(20px) saturate(1.4);
  color: var(--nav-text-secondary);
  cursor: pointer;
  box-shadow: 0 8px 24px var(--shadow-lg);
  transition: transform 0.2s ease, color 0.2s ease, border-color 0.2s ease, background 0.2s ease;
}

.open-history-fab:hover {
  color: var(--nav-primary);
  border-color: color-mix(in srgb, var(--nav-primary) 45%, transparent);
  transform: translateY(-2px);
}

.open-history-fab:active {
  transform: translateY(0);
}

.open-history-fab.is-active {
  color: #fff;
  background: var(--nav-primary);
  border-color: var(--nav-primary);
  box-shadow: 0 8px 24px color-mix(in srgb, var(--nav-primary) 45%, transparent);
}

.open-history-fab.is-active:hover {
  color: #fff;
  background: color-mix(in srgb, var(--nav-primary) 88%, #0b2545);
}
</style>