export interface V2exMember {
  id: number
  username: string
  avatar_mini?: string
  avatar_normal?: string
  avatar_large?: string
  url?: string
}

export interface V2exNode {
  id: number
  name: string
  title: string
  title_alternative?: string | null
  url?: string
  topics?: number | null
  stars?: number | null
  header?: string | null
  footer?: string | null
  avatar_normal?: string | null
}

export interface V2exTopic {
  id: number
  title: string
  url?: string
  content?: string
  content_rendered?: string
  replies: number
  member: V2exMember
  node: V2exNode
  created: number
  last_modified?: number
  last_touched?: number
}

export interface V2exReply {
  id: number
  content?: string
  content_rendered?: string
  member: V2exMember
  created: number
  last_modified?: number
  thanks?: number
}
