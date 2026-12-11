import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router'
import { VueQueryPlugin } from '@tanstack/vue-query'
import { initializeQueryPersistence, queryClient } from './api/queries'
import './styles/base.css'

async function start() {
  await initializeQueryPersistence()
  const app = createApp(App)
  app.use(VueQueryPlugin, { queryClient })
  app.use(router)
  await router.isReady()
  app.mount('#app')
}
void start()
