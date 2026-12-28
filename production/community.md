# Shared photos · 校园共享相册

[All places](https://qianyiliu-lab.github.io/stony-brook-3d/?lang=en&v=album5#photos-all) · [国际学生中心](https://qianyiliu-lab.github.io/stony-brook-3d/?lang=zh&v=album5#photos-isc) · [审核入口](https://sbu-campus-memories.toastycheetah2048.chatgpt.site)

## Campus archive · 校园旧影

The shared gallery includes [24 sourced photographs](../docs/tour/heritage/CREDITS.md) from 1994 to 2019. Click a year-stamped card for the full frame, photographer, date, licence and original record. A view connected with two locations appears once under **All locations**. The [gallery index](../docs/tour/heritage/index.json) identifies the primary stop and any additional stops. Visitor entries are still subject to approval.

共享相册也收录项目整理的校园旧影。点开带年份的照片可以查看原始出处和许可，放大后可切换到原尺寸浏览。照片按拍摄时间排序，同一张照片可能关联多个地点，在「全部地点」只显示一次。校园旧影随网页发布，访客投稿仍由审核后台管理。

## For visitors

1. Open **Shared photos** at a campus view, a bus stop or a seat. Each Trail stop has its own photo icon. Choose **All locations** to see published contributions from across campus. Copy the link to an album or an individual photo to share it.
2. Select **Contribute** and check the location. Choose a picture or start with a postcard or an HD snapshot. Add a year, short story or public name if you wish. The preview stays in the dialog. Closing it discards the draft. The tour no longer opens or updates the old personal photo database.
3. Check the photo for faces, badges, addresses and other sensitive details. Confirm you have the rights to publish it and the permission of everyone pictured. **Send for review** sends one resized JPEG, the location, the optional fields and the consent record to the [project photo desk](https://sbu-campus-memories.toastycheetah2048.chatgpt.site). You don't need an account to submit. Only the curator can approve publication. A pending submission expires after 30 days.
4. **Download receipt** on the confirmation screen. Your private JSON receipt contains a submission ID, location and withdrawal key. Anyone with this file can check or withdraw that submission. Keep it to yourself. To check from a different browser, open **Check or withdraw a submission** and select the file. No photos are stored in the receipt.
5. Withdrawing removes the entry from the gallery and requests deletion of the photo and thumbnail. It cannot recall copies others have already saved. If the network fails before the site confirms delivery, save the receipt first and use **Check status**. Retrying in the same dialog reuses the submission ID.

## 访客使用

1. 打开「共享相册」，选择所在地点或「全部地点」。相册和单张照片都可以复制公开链接。点击打卡路线中某站旁的照片图标，也可以打开该站的相册。
2. 点「投稿」，选照片或使用漫游明信片、高清画面，核对地点。年份、故事和公开署名都可以留空。关闭预览会丢弃草稿。旧浏览器相册中的照片不会被读取或上传。
3. 检查照片里的证件、地址和人脸。确认可以分享并获得出镜者同意后，勾选授权并点「确认投稿」。只有此时才会发送照片副本、地点、文字和授权记录。项目作者审核通过后才会公开。未审核的投稿 30 天后过期。
4. 请下载并妥善保管投稿凭证。凭证不含照片，持有者可以在任意浏览器里通过「凭证查询与撤回」查看状态或撤回投稿。不要转发凭证。撤回后相册不再提供该照片，其他人已保存的副本无法追回。

## 项目作者审核

使用项目所有者的 ChatGPT 账号登录[审核页](https://sbu-campus-memories.toastycheetah2048.chatgpt.site)。在「待审核」里点开大图，查看地点、年份、署名和故事，确认照片来源、许可、隐私和地点后再选择「通过并公开」。审核通过的照片会自动显示在各自地点及「全部地点」。可在「已公开」里搜索、查看或下架。不要公开原始投稿包、凭证或个人联系方式。

## Hosting and verification

The public tour connects to the review service only from the official GitHub Pages project. The review service is maintained separately. It uses hosted identity for curator access, D1 for submission records and private R2 storage for images. The public gallery and image endpoints check publication status. The reviewer creates a thumbnail from the reviewed photograph. The service checks JPEG structure and size, strips metadata, limits submission volume and cleans up expired items during subsequent review or submission activity.

The photo collection is part of the public site and works independently of the review service. To correct or remove an archive item, update its record and files under `docs/tour/heritage/` and the accompanying credits. Preserve stable IDs for corrections. Only licensed images belong here. Keep all submissions, credentials and receipts out of this directory.

Local and forked builds use the bundled publication index in `docs/tour/community/`. Their contribution form prepares a single file for private delivery to the local curator. That offline path uses [photo-desk.html](photo-desk.html) to inspect the file and approve or remove an entry locally. Only the approved index and JPEGs belong in a public build. Never commit incoming submissions.

* `node production/heritage-test.cjs verify/heritage` verifies dates and credits, place filters, full frames and direct links, including the interaction with a simulated moderated feed.
* `node production/community-test.cjs verify/community` tests the offline path with generated files and disposable browser storage, including preservation of the old personal database.
* `node production/online-community-test.cjs verify/online-community` requires a disposable local review service on 127.0.0.1 port 8842 with a test owner. It checks the submitter, reviewer and reader in separate browser profiles. It blocks non-local requests.
