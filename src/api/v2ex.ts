import { usePreferences } from '../composables/usePreferences'
import type { V2exMember, V2exNode, V2exReply, V2exTopic } from './types'

export type V2exApiErrorKind = 'cors_or_network' | 'timeout' | 'http' | 'not_found' | 'invalid_payload'
export class V2exApiError extends Error {
  constructor(public readonly kind: V2exApiErrorKind, message: string, public readonly status?: number) {
    super(message)
    this.name = 'V2exApiError'
  }
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object'
}
function member(value: unknown): value is V2exMember {
  return object(value) && typeof value.id === 'number' && typeof value.username === 'string'
}
function node(value: unknown): value is V2exNode {
  return object(value) && typeof value.id === 'number' && typeof value.name === 'string' && typeof value.title === 'string'
}
function directoryNode(value: unknown): value is V2exNode {
  return node(value) &&
    (value.title_alternative == null || typeof value.title_alternative === 'string') &&
    (value.avatar_normal == null || typeof value.avatar_normal === 'string') &&
    (value.topics == null || (typeof value.topics === 'number' && Number.isFinite(value.topics))) &&
    (value.stars == null || (typeof value.stars === 'number' && Number.isFinite(value.stars)))
}
function topic(value: unknown): value is V2exTopic {
  return object(value) && typeof value.id === 'number' && typeof value.title === 'string' &&
    typeof value.replies === 'number' && typeof value.created === 'number' && member(value.member) && node(value.node) &&
    (value.content === undefined || typeof value.content === 'string') &&
    (value.content_rendered === undefined || typeof value.content_rendered === 'string')
}
function reply(value: unknown): value is V2exReply {
  return object(value) && typeof value.id === 'number' && typeof value.created === 'number' && member(value.member) &&
    (value.content === undefined || typeof value.content === 'string') &&
    (value.content_rendered === undefined || typeof value.content_rendered === 'string')
}
function list<T>(value: unknown, guard: (item: unknown) => item is T): T[] {
  if (!Array.isArray(value) || !value.every(guard)) {
    throw new V2exApiError('invalid_payload', '接口返回的数据格式异常')
  }
  return value
}

async function request(path: string, signal?: AbortSignal): Promise<unknown> {
  const timeout = AbortSignal.timeout(12_000)
  try {
    const response = await fetch(usePreferences().buildV2exApiUrl(path), {
      credentials: 'omit', cache: 'no-store',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    if (!response.ok) throw new V2exApiError('http', `请求失败（HTTP ${response.status}）`, response.status)
    try { return await response.json() }
    catch (error) {
      if (timeout.aborted || signal?.aborted) throw error
      throw new V2exApiError('invalid_payload', '接口未返回有效 JSON')
    }
  } catch (error) {
    if (error instanceof V2exApiError) throw error
    if (timeout.aborted) throw new V2exApiError('timeout', '请求超时，请稍后重试')
    if (signal?.aborted) throw error
    throw new V2exApiError('cors_or_network', '无法连接 V2EX，请检查网络或配置支持 CORS 的代理')
  }
}

export async function fetchHotTopics(signal?: AbortSignal) {
  return list(await request('/topics/hot.json', signal), topic)
}
export async function fetchLatestTopics(signal?: AbortSignal) {
  return list(await request('/topics/latest.json', signal), topic)
}
export async function fetchTopic(id: string | number, signal?: AbortSignal) {
  const topics = list(await request(`/topics/show.json?id=${encodeURIComponent(id)}`, signal), topic)
  const first = topics[0]
  if (!first) throw new V2exApiError('not_found', '这个主题不存在或已被移除')
  return first
}
export async function fetchTopicReplies(topicId: string | number, signal?: AbortSignal) {
  return list(await request(`/replies/show.json?topic_id=${encodeURIComponent(topicId)}`, signal), reply)
}
export async function fetchNode(name: string, signal?: AbortSignal) {
  const value = await request(`/nodes/show.json?name=${encodeURIComponent(name)}`, signal)
  if (!node(value)) throw new V2exApiError('invalid_payload', '节点数据格式异常')
  return value
}
export async function fetchNodeTopics(name: string, signal?: AbortSignal) {
  return list(await request(`/topics/show.json?node_name=${encodeURIComponent(name)}`, signal), topic)
}

export async function fetchNodes(signal?: AbortSignal) {
  return list(await request('/nodes/all.json', signal), directoryNode)
}
