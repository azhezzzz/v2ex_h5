import { shallowRef } from 'vue'
import { f7 } from 'framework7-vue'
import type { Router } from 'framework7/types'
import RootPage from '../pages/root.vue'
import HomePage from '../pages/index.vue'
import NodesPage from '../pages/nodes.vue'
import LibraryPage from '../pages/library.vue'
import TopicPage from '../pages/t.[id].vue'
import NodePage from '../pages/go.[name].vue'

export const currentPath = shallowRef(window.location.pathname)
export const routes: Router.RouteParameters[] = [
  {
    path: '/', component: RootPage, keepAlive: true,
    tabs: [
      { path: '/', id: 'home-tab', component: HomePage },
      { path: '/nodes', id: 'nodes-tab', component: NodesPage },
      { path: '/library', id: 'library-tab', component: LibraryPage },
    ],
  },
  { path: '/t/:id', component: TopicPage },
  { path: '/go/:name', component: NodePage },
  { path: '(.*)', redirect: '/' },
]

export function updateRoute(route: Router.Route) { currentPath.value = route.path }
export function navigate(path: string) { f7.views.main.router.navigate(path) }
export function goBack() {
  const router = f7.views.main.router
  if (router.history.length > 1) router.back()
  else router.navigate(currentPath.value.startsWith('/go/') ? '/nodes' : '/', { reloadCurrent: true })
}
