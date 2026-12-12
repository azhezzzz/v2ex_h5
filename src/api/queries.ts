import { QueryClient, useQuery, type Query } from '@tanstack/vue-query'
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import { persistQueryClientRestore, persistQueryClientSubscribe } from '@tanstack/query-persist-client-core'
import { del, get, set } from 'idb-keyval'
import { computed, toValue, watch, type MaybeRefOrGetter } from 'vue'
import { usePreferences } from '../composables/usePreferences'
import type { V2exTopic } from './types'
import { homeCategories, type HomeFeed } from '../config/homeNodes'
import { mergeNodeTopics } from './mergeNodeTopics'
import { fetchHotTopics, fetchLatestTopics, fetchTopic, fetchTopicReplies, fetchNode, fetchNodeTopics, fetchNodes } from './v2ex'

const day = 24 * 60 * 60 * 1000
const storageKey = 'v2ex-anonymous-query-v1'
const allowed = new Set(['hot', 'latest', 'topic', 'replies', 'node', 'nodeTopics', 'nodes', 'categoryNodeTopics'])
export const queryClient = new QueryClient({ defaultOptions: { queries: {
  staleTime: 2 * 60 * 1000, gcTime: day, retry: 1,
  refetchOnWindowFocus: true, refetchOnReconnect: true,
} } })

// Serialize IDB operations so an old in-flight write cannot resurrect a cleared snapshot.
let writes: Promise<unknown> = Promise.resolve()
function enqueue(action: () => Promise<unknown>) {
  const next = writes.then(action, action)
  writes = next.catch(() => undefined)
  return next
}
let unsubscribe: (() => void) | undefined
let generation = 0
function persistenceOptions() {
  const source = usePreferences().resolvedApiBase.value
  const ownGeneration = generation
  const persister = createAsyncStoragePersister({
    key: storageKey, throttleTime: 1000,
    storage: {
      async getItem(key) {
        await writes
        const stored = await get<{ source: string; snapshot: string }>(key)
        if (stored?.source === source) return stored.snapshot
        if (stored) await enqueue(() => del(key))
        return null
      },
      async setItem(key, snapshot) {
        await enqueue(async () => {
          if (ownGeneration === generation) await set(key, { source, snapshot })
        })
      },
      async removeItem(key) { await enqueue(() => del(key)) },
    },
  })
  return {
    queryClient, persister, maxAge: day, buster: 'v1',
    dehydrateOptions: {
      shouldDehydrateMutation: () => false,
      shouldDehydrateQuery: (query: Query) => {
        const key = query.queryKey
        return query.state.status === 'success' && key[0] === 'v1' && key[1] === source &&
          typeof key[2] === 'string' && allowed.has(key[2]) &&
          key.length === (['hot', 'latest', 'nodes'].includes(key[2]) ? 3 : 4)
      },
    },
  }
}

export async function initializeQueryPersistence() {
  const options = persistenceOptions()
  try { await persistQueryClientRestore(options) }
  catch { /* IDB is optional: private mode must still start the app. */ }
  unsubscribe = persistQueryClientSubscribe(options)
  watch(usePreferences().resolvedApiBase, () => {
    generation += 1
    unsubscribe?.()
    queryClient.clear()
    void enqueue(() => del(storageKey)).catch(() => undefined)
    unsubscribe = persistQueryClientSubscribe(persistenceOptions())
  }, { flush: 'sync' })
}

const queryKey = (kind: string, parameter?: string) => {
  const base = ['v1', usePreferences().resolvedApiBase.value, kind]
  return parameter === undefined ? base : [...base, parameter]
}

export function useTopicListQuery(mode: MaybeRefOrGetter<HomeFeed>, nodeName?: MaybeRefOrGetter<string>) {
  const query = useQuery({
    queryKey: computed(() => toValue(nodeName) ? queryKey('nodeTopics', toValue(nodeName))
      : ['hot', 'latest'].includes(toValue(mode)) ? queryKey(toValue(mode)) : queryKey('categoryNodeTopics', toValue(mode))),
    queryFn: ({ signal }) => {
      const name = toValue(nodeName)
      if (name) return fetchNodeTopics(name, signal)
      const feed = toValue(mode)
      if (feed === 'hot') return fetchHotTopics(signal)
      if (feed === 'latest') return fetchLatestTopics(signal)
      const category = homeCategories.find(item => item.name === feed)!
      return mergeNodeTopics(category.nodes.map(node => node.name), name => queryClient.fetchQuery({
        queryKey: queryKey('nodeTopics', name),
        queryFn: ({ signal: nodeSignal }) => fetchNodeTopics(name, nodeSignal),
      }), signal)
    },
  })
  async function refetch(...args: Parameters<typeof query.refetch>) {
    const category = !toValue(nodeName) && homeCategories.find(item => item.name === toValue(mode))
    if (category) {
      // Explicit refresh bypasses fresh node snapshots; normal category entry reuses them.
      await Promise.all(category.nodes.map(node => queryClient.invalidateQueries({
        queryKey: queryKey('nodeTopics', node.name), exact: true, refetchType: 'none',
      })))
    }
    return query.refetch(...args)
  }
  return { ...query, refetch }
}
export function useTopicDetailQuery(id: MaybeRefOrGetter<string | number>) {
  return useQuery({ queryKey: computed(() => queryKey('topic', String(toValue(id)))),
    queryFn: ({ signal }) => fetchTopic(toValue(id), signal),
    placeholderData: () => {
      const source = usePreferences().resolvedApiBase.value
      const lists = queryClient.getQueriesData<V2exTopic[]>({ predicate: query =>
        query.queryKey[0] === 'v1' && query.queryKey[1] === source &&
        ['hot', 'latest', 'nodeTopics', 'categoryNodeTopics'].includes(String(query.queryKey[2])) })
      return lists.flatMap(([, topics]) => topics ?? []).find(topic => String(topic.id) === String(toValue(id)))
    },
  })
}
export function useTopicRepliesQuery(id: MaybeRefOrGetter<string | number>) {
  return useQuery({ queryKey: computed(() => queryKey('replies', String(toValue(id)))),
    queryFn: ({ signal }) => fetchTopicReplies(toValue(id), signal) })
}
export function useNodeQuery(name: MaybeRefOrGetter<string>) {
  return useQuery({ queryKey: computed(() => queryKey('node', toValue(name))),
    queryFn: ({ signal }) => fetchNode(toValue(name), signal) })
}
export function useNodeTopicsQuery(name: MaybeRefOrGetter<string>) {
  return useQuery({ queryKey: computed(() => queryKey('nodeTopics', toValue(name))),
    queryFn: ({ signal }) => fetchNodeTopics(toValue(name), signal) })
}

export function useNodesQuery() {
  return useQuery({ queryKey: computed(() => queryKey('nodes')),
    queryFn: ({ signal }) => fetchNodes(signal), staleTime: day })
}
