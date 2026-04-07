import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'xterm/css/xterm.css'
import App from './App.vue'
import router from './router'
import { useAppearanceStore } from './stores/appearance'
import { useAuthStore } from './stores/auth'
import './style.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)

const authStore = useAuthStore(pinia)
authStore.hydrate()
const appearanceStore = useAppearanceStore(pinia)
appearanceStore.hydrate()

app.use(router)
app.mount('#app')
