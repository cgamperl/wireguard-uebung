<script setup lang="ts">
import { nextTick, onMounted, reactive, watch } from 'vue'
import { useRoute } from 'vitepress'
import { applyOctets, loadOctets, normalize, saveOctets, type Octets } from './octets'

// `text` is what the fields show while typing, `octets` the values used in
// the page (empty while a field holds no valid octet 1..254).
const text = reactive<Octets>({ x: '', y: '' })
const octets = reactive<Octets>({ x: '', y: '' })
const route = useRoute()

function apply() {
  const root = document.documentElement
  root.classList.toggle('has-octets', octets.x !== '' && octets.y !== '')
  const content = document.querySelector('.VPContent')
  if (content) applyOctets(content, octets)
}

function onInput(key: keyof Octets, event: Event) {
  const input = event.target as HTMLInputElement
  text[key] = input.value.replace(/\D/g, '').slice(0, 3)
  input.value = text[key]
  octets[key] = normalize(text[key])
  saveOctets({ ...octets })
  apply()
}

onMounted(() => {
  const loaded = loadOctets()
  Object.assign(octets, loaded)
  Object.assign(text, loaded)
  saveOctets(loaded) // keeps values from ?x=…&y=… for the next pages
  apply()
})

// The page content is rendered anew on every navigation.
watch(() => route.path, () => nextTick(apply))
</script>

<template>
  <div class="octets" title="Letztes Oktett der Router-VMs im Kursnetzwerk; ersetzt X und Y in allen Adressen">
    <label>
      <span class="label">A<span class="prefix">: 172.20.1.</span></span>
      <input :value="text.x" inputmode="numeric" maxlength="3" placeholder="X"
        aria-label="Letztes Oktett der Router-VM von Arbeitsplatz A" @input="onInput('x', $event)" />
    </label>
    <label>
      <span class="label">B<span class="prefix">: 172.20.1.</span></span>
      <input :value="text.y" inputmode="numeric" maxlength="3" placeholder="Y"
        aria-label="Letztes Oktett der Router-VM von Arbeitsplatz B" @input="onInput('y', $event)" />
    </label>
  </div>
</template>

<style scoped>
.octets {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-right: 12px;
  font-size: 13px;
  color: var(--vp-c-text-2);
  white-space: nowrap;
}
.label {
  font-family: var(--vp-font-family-mono);
}
input {
  width: 3.4em;
  padding: 2px 6px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg-alt);
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-mono);
  text-align: center;
}
input:placeholder-shown {
  border-color: var(--vp-c-warning-1);
}
/* Narrow screens: only the letters A and B in front of the fields. */
@media (max-width: 640px) {
  .octets {
    gap: 8px;
    margin-right: 4px;
  }
  .prefix {
    display: none;
  }
}
input:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
}
</style>
