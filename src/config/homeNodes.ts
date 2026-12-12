// 首页只展示这组固定入口，不依赖全量节点目录。
export const homeCategories = [
  { name: 'tech', title: '技术', nodes: [
    { name: 'programmer', title: '程序员' },
    { name: 'python', title: 'Python' },
    { name: 'linux', title: 'Linux' },
  ] },
  { name: 'creative', title: '创意', nodes: [
    { name: 'create', title: '分享创造' },
    { name: 'share', title: '分享发现' },
  ] },
  { name: 'play', title: '好玩', nodes: [
    { name: 'share', title: '分享发现' },
    { name: 'games', title: '游戏' },
    { name: 'movie', title: '电影' },
    { name: 'music', title: '音乐' },
  ] },
  { name: 'apple', title: 'Apple', nodes: [
    { name: 'apple', title: 'Apple' },
    { name: 'macos', title: 'macOS' },
    { name: 'iphone', title: 'iPhone' },
  ] },
  { name: 'jobs', title: '酷工作', nodes: [
    { name: 'jobs', title: '酷工作' },
    { name: 'career', title: '职场话题' },
  ] },
  { name: 'deals', title: '交易', nodes: [
    { name: 'all4all', title: '二手交易' },
  ] },
  { name: 'city', title: '城市', nodes: [
    { name: 'beijing', title: '北京' },
    { name: 'shanghai', title: '上海' },
    { name: 'shenzhen', title: '深圳' },
    { name: 'guangzhou', title: '广州' },
    { name: 'hangzhou', title: '杭州' },
    { name: 'chengdu', title: '成都' },
  ] },
  { name: 'qna', title: '问与答', nodes: [
    { name: 'qna', title: '问与答' },
  ] },
] as const

export type HomeCategory = (typeof homeCategories)[number]['name']
export type HomeFeed = 'latest' | 'hot' | HomeCategory
