# 零成本发布：GitHub Pages

这条路线完全免费，不需要 Render、服务器、数据库或银行卡。发布后朋友可以通过 HTTPS 链接安装“校园睡”，每个人拥有自己的睡眠记录、提醒、私密日记和本机树洞演示。

> 静态版没有共享后端，所以朋友之间不会真实看到彼此的树洞帖子。页面会自动回退到单机演示模式，这是正常现象。

## 第一步：把最新文件推送到 GitHub

1. 打开 GitHub Desktop，选择 `campus-sleep` 仓库。
2. 左侧 Changes 应包含最新项目文件；确认列表里**没有** `.env`、`data` 或数据库文件。
3. Summary 可以写 `Switch to free static deployment`，点击 `Commit`，再点击 `Push origin`。

如果使用的是命令行，也可以在项目目录执行：

```powershell
git add .
git commit -m "Switch to free static deployment"
git push
```

## 第二步：开启 GitHub Pages

1. 在浏览器打开 GitHub，进入你的 `campus-sleep` 仓库。
2. 点击 `Settings`，在左侧找到 `Pages`。
3. `Build and deployment` 的 Source 选择 `Deploy from a branch`。
4. Branch 选择 `master` 或 `main`（选仓库实际使用的那个），目录选择 `/ (root)`，点击 `Save`。
5. 等待 1–3 分钟，刷新 Pages 页面，会看到类似地址：

   `https://你的GitHub用户名.github.io/campus-sleep/`

6. 用手机流量或无痕窗口打开这个地址。因为 GitHub Pages 是 HTTPS，页面右上角会出现“安装到桌面”。

如果免费账户的私有仓库没有 Pages 入口，可以在仓库 `Settings → General → Danger Zone` 把仓库改为 Public。项目代码不含真实邀请码或管理员令牌；`.env` 和 `data` 已被 `.gitignore` 排除。改公开前仍请检查仓库文件列表，确认没有误提交秘密文件。

## 第三步：发给朋友

直接发送 `https://你的GitHub用户名.github.io/campus-sleep/`。

- iPhone：用 Safari 打开，点“分享 → 添加到主屏幕”。
- Android：用 Chrome 或 Edge 打开，点菜单里的“安装应用 / 添加到主屏幕”。
- 电脑：用 Edge 或 Chrome 打开，点击地址栏的安装图标。

每个人第一次进入时是空白或演示状态，数据只存在自己的浏览器。清除浏览器站点数据会丢失该设备上的记录和私密日记。

## 更新应用

以后用 GitHub Desktop 提交并 `Push origin`，GitHub Pages 会自动重新发布，通常几分钟内生效。

## 常见问题

- **打开是 404**：确认 Pages 的 Branch 和目录正确，等待构建完成；仓库首页应直接看到 `index.html`。
- **树洞仍是模拟内容**：静态版没有共享服务器，这是预期行为。真实共享需要后端，可能产生服务费用。
- **安装按钮或通知不可用**：必须使用 GitHub Pages 提供的 HTTPS 地址，不要双击本地 `index.html`。
- **唤醒较慢**：GitHub Pages 是静态托管，没有后端休眠问题；若打开慢通常是本地网络访问 GitHub 较慢。
- **以后想恢复真实共享树洞**：需要重新选择带持久化存储的后端方案，并先确认费用。
