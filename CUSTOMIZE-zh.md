# BehaviorVLA 项目主页修改指南

当前目录已经被改成 BehaviorVLA 的学术静态项目主页雏形。

## 已完成

- 页面标题：`From Abstraction to Instantiation: Learning Behavioral Representation for Vision-Language-Action Model`
- 论文 PDF：`static/pdfs/BehaviorVLA.pdf`
- 首页 teaser：由论文第一页生成，位于 `static/images/behaviorvla-page-01.png`
- 页面模块：标题、作者、ICML 2026 Spotlight 状态、摘要

## 还需要你确认或补充

1. 作者和单位
   - 当前页面作者为：Bing Hu, Zaijing Li, Rui Shao*, Junda Chen, April Hua Liu, Wei-Shi Zheng, Liqiang Nie。
   - 如需添加单位，在 `index.html` 的作者块下方新增一行即可。

2. 会议状态
   - 当前写的是 `Accepted as a Spotlight at ICML 2026`。

3. 代码链接
   - 当前按钮为 `Code Coming Soon`。
   - 有仓库后，把 `href="#"` 替换为 GitHub 地址，并去掉 `aria-disabled="true"`。

4. arXiv 链接
   - 当前没有 arXiv ID。
   - 有 arXiv 后可以增加一个 arXiv 按钮，或把 Paper 按钮改成 arXiv PDF。

5. Demo 视频
   - 把视频放到 `static/videos/`，推荐命名为 `demo.mp4`。
   - 然后在 `index.html` 的 Abstract section 后、`</main>` 前加入：

```html
<section class="section">
  <div class="container is-max-desktop">
    <h2 class="title is-3 has-text-centered">Demo</h2>
    <video controls muted loop playsinline preload="metadata" width="100%">
      <source src="static/videos/demo.mp4" type="video/mp4">
    </video>
  </div>
</section>
```

   - 如果视频很大，建议上传到 YouTube/Bilibili，再用 iframe 嵌入，避免 GitHub Pages 加载慢。

6. BibTeX
   - 当前是匿名占位 BibTeX。
   - 公开后请替换作者、venue、URL 和 arXiv 信息。

## 本地预览

可以直接打开：

`/data7/Users/hb/academic-project-page/index.html`

如果需要通过本地 HTTP 服务预览，在项目目录运行：

```bash
python3 -m http.server 8000
```

然后访问：

`http://localhost:8000/`

## 独立发布

这个目录不是 `hubing.github.io` 的子目录。要独立发布，可以把它单独初始化成 Git 仓库并推送到 GitHub：

```bash
cd /data7/Users/hb/academic-project-page
git init
git add .
git commit -m "Add BehaviorVLA project page"
git branch -M main
git remote add origin https://github.com/YOUR_NAME/YOUR_REPO.git
git push -u origin main
```

之后在 GitHub 仓库 `Settings -> Pages` 中选择从 `main` 分支部署。
