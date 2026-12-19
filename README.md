# NingHua Studio 官网（w2321.top）

一个科技简约风格的单页式个人/工作室主页，使用 **Vite 6 + 原生 HTML/CSS/JS** 构建的纯静态多页面网站，无后端依赖，可直接部署到任意静态托管或 Nginx 服务器。

## 页面结构

| 文件 | 页面 | 说明 |
| --- | --- | --- |
| `index.html` | 首页 | 首屏品牌标识（Logo + 艺术字 + STUDIO + 标语），下方 4 个整屏 part（我们是什么 / 我们的构成 / 我们的作品及平台 / 我们的记忆），一次滑动切换一屏；Part 04 含照片墙/名言墙入口和底部网站信息栏 |
| `photowall.html` | 照片墙 | 暖色木纹墙面背景 + 棕色木质相框，展示照片 |
| `mingyan.html` | 名言墙 | 暖色木纹墙面背景 + 黄色便利贴 |

## 目录说明

```
.
├── index.html            首页
├── photowall.html        照片墙
├── mingyan.html          名言墙
├── vite.config.js        多页面构建配置（入口：index / photowall / mingyan）
├── package.json
├── src/
│   ├── main.js           首页交互：整屏滑动、入场动效、光晕/光泽/3D 跟随、文字解码动效、验证与编辑模式
│   ├── style.css         首页样式
│   ├── edit-mode.js      编辑模式状态（登录信任设备、退出等）
│   ├── edit-texts.js     全站文本的本地保存与在线编辑
│   ├── edit.css          编辑模式公共样式
│   ├── page.css          子页面公共样式
│   ├── photowall.js / photowall.css / photowall-data.js   照片墙逻辑、样式、默认照片数据
│   └── mingyan.js / mingyan.css / mingyan-data.js         名言墙逻辑、样式、默认便利贴数据
├── public/
│   ├── favicon.svg
│   └── images/
│       ├── warm-wall.png      暖色木纹墙面背景
│       └── photos/photo-1.png 默认相框照片
└── dist/                 已构建好的静态文件（可直接上传部署，无需再构建）
```

## 本地运行

环境要求：Node.js 18 及以上（推荐 20/22），npm。

```bash
npm install       # 安装依赖
npm run dev       # 本地开发预览（默认 http://localhost:5173）
npm run build     # 重新构建，产物输出到 dist/
npm run preview   # 本地预览构建产物（默认 http://localhost:4173）
```

## 部署到 w2321.top

`dist/` 目录中已是完整的静态站点产物（`index.html`、`photowall.html`、`mingyan.html`、`assets/`、`images/`、`favicon.svg`），把 **`dist/` 里的全部文件**上传到网站根目录即可，无需 Node 运行环境。

### 方式一：上传 dist 到服务器（宝塔 / 面板 / scp 均可）

1. 将 `dist/` 内所有文件上传到站点根目录（例如 `/www/wwwroot/w2321.top/`）。
2. Web 服务器根目录指向该目录，默认文档设为 `index.html`。
3. 确保域名 `w2321.top`（及 `www.w2321.top`，如需要）已解析到服务器并开启 HTTPS 证书。
4. 三个 HTML 入口都是独立静态页面，**不需要**配置 URL 重写/伪静态；也不要开启会改写路由的规则。

### 方式二：Nginx 配置示例

```nginx
server {
    listen 80;
    listen 443 ssl http2;          # 证书路径按实际修改
    server_name w2321.top www.w2321.top;

    root /www/wwwroot/w2321.top;   # 指向 dist 内容所在目录
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    # 静态资源长缓存（文件名带 hash，可放心缓存）
    location /assets/ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

> 如果部署在**子路径**（例如 `w2321.top/site/`），需要在 `vite.config.js` 中设置 `base: '/site/'` 后重新 `npm run build`；部署在根域名 `w2321.top` 则无需任何改动。

### 验证清单

- 打开 `https://w2321.top/`：首页 Logo/艺术字入场动效、鼠标光晕跟随、下滑 4 屏正常。
- 打开 `https://w2321.top/photowall.html`：能看到木纹墙与默认相框照片。
- 打开 `https://w2321.top/mingyan.html`：能看到暖色木墙与 4 张默认便利贴。

## 关于"编辑模式"与内容保存（重要）

网站内置一个隐藏的管理员编辑模式：

- **进入**：在首页连续点击扇形 Logo **7 次**（每次点击间隔不超过 1.5 秒），输入账号密码验证后进入编辑模式。首次验证通过后该设备会被记住，之后连点 7 次可直接进入。
- **编辑内容**：编辑模式下可点击修改全站文字（Part 标题/英文/正文/底部信息栏/子页面标题等），在照片墙导入/删除照片并拖动、缩放相框，在名言墙添加/删除/拖动/缩放便利贴。
- **退出**：编辑模式下连续点击 Logo **3 次** 并确认，或点击右下角「编辑模式 · 退出」。

⚠️ **数据保存范围**：编辑模式下的修改只保存在**当前访问者自己的浏览器本地**（`localStorage` / `IndexedDB`），**不会写回服务器文件**，其他访客看不到你的本地修改。因此：

- 若要让所有访客都看到新的文字、照片或便利贴，请修改源码中的默认内容后重新构建并部署：
  - 首页文字：`index.html` 中带 `data-edit-key` 的元素（首个 part 的正文、Part 04 底部信息栏默认文案等）
  - 照片墙默认照片：`src/photowall-data.js` + `public/images/photos/`
  - 名言墙默认便利贴：`src/mingyan-data.js`
  - 然后执行 `npm run build`，用新的 `dist/` 覆盖部署。
- 本次打包已把当前首页文字、4 张便利贴和默认相框照片写入源码默认值，任何新访客打开网站都能看到这些内容。

> 安全提示：管理员账号密码直接写在开源前端代码（`src/main.js`）里，属于简单的访问控制，无法防止懂技术的人查看源码；编辑模式只影响访问者自己的浏览器，不会破坏线上公共内容。

## 技术备注

- 图像/文案均无第三方外链资源（背景图、照片均随站点打包）。
- 整页滑动使用 CSS Scroll Snap + 滚轮/键盘一次一屏控制；文字框高度按可用空间自适应，溢出时出现内部滚动条。
- 兼容现代浏览器（Chrome / Edge / Safari / Firefox 近两年版本）。
