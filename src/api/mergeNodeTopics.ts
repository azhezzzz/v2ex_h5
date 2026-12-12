import type { V2exTopic } from './types'

// A category is a fixed collection of node feeds, not the website's category ranking.
export async function mergeNodeTopics(
  names: readonly string[],
  load: (name: string) => Promise<V2exTopic[]>,
  signal: AbortSignal,
): Promise<V2exTopic[]> {
  signal.throwIfAborted()
  // Reject the whole update if any node fails, preserving the previous complete snapshot.
  const lists = await Promise.all(names.map(load))
  signal.throwIfAborted()
  const topics = new Map<number, V2exTopic>()
  const touched = (topic: V2exTopic) => topic.last_touched ?? topic.created
  for (const topic of lists.flat()) {
    const previous = topics.get(topic.id)
    if (!previous || touched(topic) > touched(previous)) topics.set(topic.id, topic)
  }
  return [...topics.values()].sort((a, b) => touched(b) - touched(a) || b.id - a.id)
}
