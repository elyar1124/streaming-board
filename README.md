# 流媒体片单

2026 年 10 月 – 2027 年 2 月的流媒体首映、数字版（购买/租赁）与蓝光发行片单。
共 214 部，覆盖 Netflix、Prime Video、Disney+、Hulu、HBO Max、Apple TV+、Paramount+、Peacock 等平台。

在线看板功能：按月份切换、按类型筛选（流媒体 / 数字版 / 蓝光）、搜索、收藏（存在浏览器本地）。

## 在别的电脑上部署

### 方法一：GitHub Pages（推荐，免费）

1. 把这个仓库推到 GitHub。
2. 打开仓库 **Settings → Pages**，Source 选 **Deploy from a branch**，Branch 选 `main`，文件夹选 `/ (root)`，保存。
3. 等一两分钟，打开 Pages 给出的地址即可访问，任何电脑都能看。

### 方法二：本地打开

```bash
cd streaming-board
python3 -m http.server 8000
# 浏览器打开 http://localhost:8000
```

> 注意：直接双击 `index.html` 打开会因为浏览器安全限制读不到 `releases.json`，请用上面任意一种方式。

## 更新片单

- 数据在 `releases.json`，每条包含片名、原名、类型（`streaming` / `digital` / `bluray`）、平台、上线日期、主创、简介、来源名称和来源链接。
- 手动更新：直接编辑这个 JSON 文件，提交后页面自动更新。
- 批量更新：从原看板重新导出最新数据，替换该文件即可。

## 数据来源

上线日期来自公开报道与发行日历核对，包括 When To Stream、Movie Insider、TV Guide、TheWrap、JoBlo、HD Report、Metacritic 等，每条都附了来源链接。日期为北美上线时间，不同地区可能有差异，仅供参考。

## 与原看板的区别

原看板跑在 Muse 托管服务上，有每天自动刷新和 AI 研究；这个仓库是静态导出版，数据是 2026-12-01 的快照，不会自动更新。需要新片单时按上面「更新片单」的方法手动同步一次。
