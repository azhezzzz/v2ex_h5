import { createApp } from 'vue'
import App from './App.vue'
import Framework7 from 'framework7/lite'
import Framework7Vue from 'framework7-vue'
import Tabs from 'framework7/components/tabs'

Framework7.use([Framework7Vue, Tabs])
import { VueQueryPlugin } from '@tanstack/vue-query'
import { initializeQueryPersistence, queryClient } from './api/queries'
import './styles/base.css'

async function start() {
  await initializeQueryPersistence()
  const app = createApp(App)
  app.use(VueQueryPlugin, { queryClient })
  app.mount('#app')
}
void start()
