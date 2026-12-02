// Each fixed slot can be updated independently. Image paths are relative to public/.
// Leave an image or paragraph empty while editing. The card keeps its place and title.
export interface StoryChapter {
  title: string;
  text?: string;
  image?: string;
  alt?: string;
}

export const story: [StoryChapter, StoryChapter, StoryChapter, StoryChapter] = [
  {
    title: '长春智慧城市后台',
    text: '我最早做智慧城市后台。地图和表格总在不同模块里出现，我开始把重复的操作整理成组件，让一套交互能用在多个页面上。',
    image: '/assets/legacy/backend-cover.webp',
    alt: '长春智慧城市后台作品，界面包含地图与业务管理面板',
  },
  {
    title: '有赞美业预约',
    text: '从在线学习转到商家工具，我看流程的方式变了。顾客选的是一个空闲时段，门店要考虑谁能接待。我开始把同一件事放到两边的工作里看。',
    image: '/assets/legacy/you-zan-wang-dian-yu-yue-xi-tong-6-1.webp',
    alt: '有赞网店预约系统历史作品中的设计页面',
  },
  {
    title: 'WeC Bot 论坛分析',
    text: '做 WeC Bot 时，我开始为模型写分类规则。界面之外，还要决定什么算求助、什么算购买意向，以及同事遇到拿不准的结果时去哪里核对。',
    image: '/assets/wec/forum-design.webp',
    alt: 'WeC Bot 论坛分析的脱敏设计稿',
  },
  {
    title: 'WESION AI 中台',
    text: '现在我借助 Codex 把产品想法做成能操作的界面。在 WESION 中台，我也会沿着自己设计的路径点回原始记录，看它能否支撑页面上的结论。',
    image: '/assets/wesion/bug-topics.webp',
    alt: 'WESION AI 中台的 Bug 主题分析脱敏界面',
  },
];
