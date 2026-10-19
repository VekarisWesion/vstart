# 扉页 · 起始页

一个安静、克制的浏览器起始页，使用原生 HTML、CSS 与 JavaScript 编写，不依赖框架或构建工具。

## 功能

- 大号时钟、问候语、日期与农历，按本地时间自动切换背景场景
- 多引擎搜索（必应、Google、百度、DuckDuckGo），支持网址直达
- 每日金句：从今日诗词接口随机获取，常态只显示底部一行小字；鼠标悬停时浮出无边框毛玻璃卡片，点击后用默认搜索引擎搜索句子本身
- 常用路径：默认不预置任何链接，只显示「常用路径」展开标签；桌面端悬停按钮或点击展开，捷径与添加卡片直接散放在下方，不额外套容器；面板最多显示两行，超出部分在面板内滚动且隐藏滚动条
- 捷径图标自动读取网站 `favicon.ico`，读取失败时回退为首字图标，也可在编辑窗口手动指定图片
- 捷径支持添加、编辑、删除，删除后可撤销
- 便笺：输入后自动保存在本机
- 设置：昵称、默认搜索引擎、背景场景、自定义图片、农历与每日金句开关
- 搜索引擎使用主题风格的自定义下拉框，并支持新增自定义项，搜索地址使用 `{query}` 占位符
- 键盘操作：`/` 或 `Ctrl/Cmd + K` 聚焦搜索，`Esc` 关闭面板

## 外部请求与数据

- 每日金句只请求一次 `https://v1.jinrishici.com/all.json`，并按本地日期缓存；接口不可用时会显示一份从同一接口抓取、保留篇名与作者的离线兜底快照
- 捷径图标从各网站根目录的 `favicon.ico` 或手动指定的图片地址加载
- 其余数据只写入浏览器 `localStorage`，键名前缀为 `feiye:v1:`

站点图标保留了旧的圆形与圆角长条图案，在图案周围加入向外扩散的青柠到青绿径向渐变。

## 本地预览

页面使用原生 ES 模块，需要通过静态服务器打开，不能直接双击 HTML 文件。

```bash
cd /path/to/project
python3 -m http.server 8080
```

然后访问 <http://localhost:8080>。

## 部署与设为新标签页

把整个目录上传到任意静态托管服务（GitHub Pages、Netlify、Vercel、自己的服务器等），或者在本机长期运行一个静态服务器。

- 浏览器主页：在浏览器设置中填写部署后的地址
- 新标签页替代：可使用「New Tab Override」等扩展指向该地址，或部署为浏览器扩展

## 自定义

| 内容 | 位置 |
| --- | --- |
| 内置搜索引擎、金句接口、默认设置 | `assets/js/data/defaults.js` |
| 颜色、字阶、间距、场景 | `assets/css/settings/tokens.css` |
| 页面结构 | `index.html` |
| 状态与持久化 | `assets/js/store.js` |
| 每日金句与搜索行为 | `assets/js/modules/quote.js` |
| 金句离线快照 | `assets/js/data/quote-fallback.js` |

浏览器中修改过的数据保存在 `localStorage`。清除站点数据即可恢复初始状态；想立即更换今日金句，可清除 `feiye:v1:quote` 后刷新。

## 目录

```text
.
├── index.html
├── favicon.svg
├── favicon.ico
├── apple-touch-icon.png
├── robots.txt
└── assets
    ├── css
    │   ├── main.css
    │   ├── settings
    │   ├── base
    │   ├── layout
    │   ├── components
    │   ├── utilities
    │   └── overrides
    └── js
        ├── main.js
        ├── store.js
        ├── data
        ├── modules
        └── utils
```
