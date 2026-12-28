# Campus memories · 回忆相册

[Open the ISC album](https://qianyiliu-lab.github.io/stony-brook-3d/?lang=en&v=loop3#photos-isc) · [国际学生中心相册](https://qianyiliu-lab.github.io/stony-brook-3d/?lang=zh&v=loop3#photos-isc)

## For visitors

Open **Photos** from a view, a seat, a bus stop or a Trail stop. Choose a place, add a photo and optionally supply a year and a story. You can also choose **Add to album** on a postcard or **Add this view to my album** in the HD Trail panel. Review the preview and choose **Save privately**. The browser saves a resized copy. You can reopen, edit, download or delete it here.

* **My photos** uses IndexedDB in your current browser profile. It does not sign you in, sync between devices or protect the album with a password. People sharing this browser profile can access these copies. Clearing site data removes them. Please keep your originals. Use your own browser profile for private images.
* The browser creates a JPEG of up to 1920 pixels on the long edge and a thumbnail of up to 512 pixels. Re-encoding discards the original file's location tags and filename. Review visible faces, text, ID cards, addresses and background details before sharing.
* **Preview contribution** shows what one submission will include. Check the permission box only if you have the right to publish the photograph and consent from people shown. Select **Create submission file** and **Save submission file**. The JSON file contains one picture, its location, the optional year, story and byline, a submission ID and the publication consent. Creating the file does not send it.
* If you choose to contribute, send that file privately to the curator, Qianyi Liu. Use a private channel you already have. Don’t attach it to a public issue, repository or comment. The **Choose recipient** option on supported devices opens the system share sheet. Check the recipient before sending.
* Only approved entries appear in **Community** at the selected location. Public photos and captions are published in this site's public GitHub repository. You can contact the curator to withdraw an entry. Copies, caches and repository history may remain. Deleting your own local copy does not withdraw an already delivered contribution.

## 访客使用

1. 点击「回忆相册」，或在五站打卡面板点击某站旁的照片图标。图书馆里的国际学生中心盖章后也有入口。站台与休息点各有自己的相册。也可以在明信片预览中点「存到回忆相册」，或在高清步行的打卡面板点「把当前画面存到相册」，预览后再决定是否保存。
2. 选择地点，添加照片，按需要填写拍摄年份和故事。点击「仅保存到本机」。原图不会离开设备。照片副本存于本浏览器资料，其他使用同一资料的人也能看到。请保留原件。
3. 如愿意投稿，在照片详情中点击「预览投稿」，核对照片、地点、年份、故事和署名。确认有分享权利且获得出镜者同意，再生成和下载单张投稿文件。这个 JSON 文件含照片，请通过已有的私密渠道交给项目作者 Qianyi Liu。避免发到公开的议题、评论或仓库。系统分享入口需要你自己选择接收人。
4. 相册不自动上传。只有通过审核的照片才会公开。请在投稿前考虑仓库历史和他人保存的副本。需要下架时请联系作者。删除本机副本不会撤回已经交出的投稿。

## 项目维护者审核

1. 将投稿文件保存在公开仓库之外。先同步本机仓库，关闭其他正在审核的窗口。用电脑版 Chrome 或 Edge 在本地打开 [photo-desk.html](photo-desk.html)，选择本项目的 `docs/tour` 目录。审核工具只在本机运行，无需配置服务、上传密钥或登录访客账号。
2. 选取一个投稿文件。只有格式、授权声明、地点、年份、照片和文字通过检查，才会出现完整预览。核对现场、来源、肖像及其他权利。程序无法代替人工核实。选择「略过这张」不会写入文件。
3. 核对无误后勾选确认，点击「审核通过并写入相册」，确认公开地点。工具会重新编码照片，生成缩略图，更新 `docs/tour/community/index.json`，并把两个 JPEG 写到该目录。操作完成前请勿关闭窗口。原投稿包、文件名和本机相册不会被复制。
4. 复核变更，只提交审核通过的图片及目录清单。推送到项目公开仓库并等 GitHub Pages 更新。收到下架请求时，用「下架」移除清单记录和图像，复核并同步三处变更。Git 历史及第三方保存的副本可能保留。
5. 无法获得授权或不适合公开的投稿，请按与投稿人的约定处理。不要将原始投稿包置于公开目录。

## Verification

Run `node production/community-test.cjs verify/community` from the project root using the existing Playwright setup. The test uses generated images and a disposable browser file system. It checks private persistence, an empty public album before approval, manual approval, public display only at the correct place, duplicate and malformed entries, removal, and the absence of automatic uploads. No test photo goes to the repository.
