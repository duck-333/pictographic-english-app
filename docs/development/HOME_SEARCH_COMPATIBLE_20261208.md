# 待发布客户端与搜索兼容整合（2026-12-08）

## 本次固定交付提交

本记录所在Git提交固定上述已验收运行源码，父基线e1a23a4111040a881fafcdb3859a88a0cbbfc96f、搜索修改块来源912d1d70624b597c5209783c091e555ba161ff5a。本次固定前只补正文档，运行代码、正常发行产物及ZIP未修改，因此沿用已通过专项和页面验收，不重构建/重跑。具体提交SHA与远端分支核验写入证据目录compatible-commit-record.json。后续使用compatible-miniapp-mp-weixin.zip（84文件、1,855,886 bytes）；旧master的miniapp-mp-weixin.zip继续不可上传。仅普通推送兼容分支，不合并master，不部署/上传/发布；反爬后端及迁移012继续独立。

以下“尚未提交/未提交”描述是构建及验收时的历史状态，不改变本次提交与已验收包的对应关系。

证据与包目录：D:/english-app/pictographic-english-app/artifacts/home-search-release-20261207。下文“本目录”均指该目录。

本轮目标是保留先前准备发布的功能，再加入搜索。原分支和未提交修改保留；未部署、重启、迁移、上传、扫码预览传输、提审或发布。当前正式线上版本仍不能以本地分支或服务端目录推定。

## 版本区分与确切证据

| 类别 | 源码/记录 | 邀请与发布状态 |
| --- | --- | --- |
| 当前正式线上 | 当前平台版本/SHA映射未取得。11月24日构建记录提到当时线上2.0.5，只是历史信息。 | 当前正式版是否已包含邀请不能确认，不能称本次删除线上功能。 |
| 历史已上传候选2.0.7 | 623acf4777ff92ce86d5e3ef7d5b2b31c9a9ec84；独立invitation-production-release工作树中的build-evidence/release-status/upload-info。已复制到final-review/historical-2.0.7。 | 包含邀请。11月24日14:29:36Z上传成功，最后记录为未提审/未发布、体验版待用户设置。此后是否发布无证据。编译记录upload=false与后续实际上传不是同一动作。 |
| 较早未上传待发布版 | 11月26日content-read-ui快照：分支membership-monthly-yearly、当时HEAD6051775及未提交反爬改动；71个客户端文件与后续ac6d47b完全对应。 | 包含邀请及反爬UI，本地开发/隔离环境验收；不是正式线上凭据。 |
| 最新未上传兼容待发布版（本次整合基线） | e1a23a4111040a881fafcdb3859a88a0cbbfc96f，codex/content-read-limits-production-compat；docs/CONTENT_READ_PRODUCTION_COMPAT_LOCAL_REVIEW.md记录兼容到623acf4，未上传。 | 保留2.0.7邀请/权益/支付，局部加入待发布反爬，修复了较早分支未保留支付兼容实现的问题。不能称已经线上启用。 |
| 搜索master旧候选 | d205db8c75d6f9bb8d140fe419a94aa046d9fb27 / PR #64。 | 邀请客户端缺少，明确不可上传；miniapp-mp-weixin及其ZIP只留作历史证据。 |
| 本轮新兼容候选 | codex/home-search-compatible-20261207，基于e1a23a4，只叠加912d1d7搜索增量，尚未提交。 | 保留待发布功能并含搜索，正常本地发行构建及针对性模拟器检查已完成；仍未上传。 |

补查独立工作树后发现2.0.7真实上传回执，纠正此前仅检查原仓库材料时“未找到上传记录”的不完整结论。上传成功不等于正式发布。

邀请引入提交为de23f21471670e920decea69b5c186035eb25bd5，新增common/invitation-state.js、invitation-api-client.js、components/InvitationCard.vue等；eab9b18再加入InvitationNotice及反馈。origin/master的InvitationCard完整文件历史为空，de23f21不是d205db8祖先；搜索PR之前7978f11已没有这些模块。PR #64客户端差异仅word-repository.js、word-search.js、首页index.vue，没有删除App/邀请/我的页模块。因此是未合入邀请历史的基线差异，不是搜索PR删除邀请的提交。

## 整合方法与文件清单

独立工作树：C:/Users/Lenovo/.codex/worktrees/home-search-compatible-20261207/pictographic-english-app。

没有合并全部7个历史提交，没有回退PR #64。以已找到的最新兼容待发布源码为基线，按文件应用搜索修改块。首页仅两处生命周期冲突：onHide/onUnload同时保留invitationNoticeActive=false与搜索请求失效/清理，不整份用master覆盖首页。

本轮代码/测试文件：

- miniapp-uni/word-app1/common/word-repository.js
- miniapp-uni/word-app1/common/word-search.js（新增）
- miniapp-uni/word-app1/pages/index/index.vue
- server/index.mjs、server/word-store.mjs
- package.json（仅搜索测试命令）
- scripts/test-word-search.mjs（新增）、test-homepage-featured-display.mjs、test-server-word-api-link.mjs

另外更新Prompt.md、Plan.md、Documentation.md及docs/development/HOME_SEARCH_COMPATIBLE_20261208.md。临时包、日志、截图、模拟数据和依赖桥均在工作树提交范围外。

compatible-source-preservation.json确认：基线72个客户端文件中70个内容一致（忽略Git换行），现有文件只改repository及首页，另新增排序模块。App.vue、邀请相关common模块和组件、mine、learning-benefits、支付、权益日期、word-detail反爬与内容访问均沿用e1a23a4；既有邀请生命周期已核对保留。

## 构建与新包

正常HBuilderX 5.07 publish mp-weixin，原AppID wxf9a29e671fac34d2、正式API https://baxiaota.com、upload=false、sourceMap=false。2026-12-08北京时间00:02:20编译成功、00:02:21导出。仅补回基线提交中的project.config.json作导入元数据，不编辑生成运行时，不使用临时Babel配置。

- 正常原始导出：独立工作树miniapp-uni/word-app1/unpackage/dist/build/mp-weixin。
- 当前实际候选：本目录compatible-miniapp-mp-weixin；打包compatible-miniapp-mp-weixin.zip。
- 源码身份：e1a23a4基线+未提交的912d1d7搜索修改块，不冒称HEAD e1a23a4本身已包含搜索。源码versionName仍1.0.0，后续平台上传版本另定，不复用历史2.0.7作为新上传结论。
- 84文件、2,193,013 bytes，主包478,795、游戏分包1,714,218，均本地目录口径。原13条公开basic回退摘要保留，无完整开发词库、本轮合成数据、本地API或临时诊断导入。

## 验证与限制

沿用此前回归，不重跑整套：只运行新兼容树搜索专项与首页展示专项，均通过。测试仅给既有InvitationNotice增加VM占位，没有改邀请业务。正常产物中两个邀请组件非空，共享排序实际编译模块检查通过。

实际新包通过9431原生模拟器检查：首页Asia显示；ar的当前20个候选内按开头/包含及字母排序；ar-字面搜索第一，节点点击进入原ID ar-基础详情、未登录/未扣次，再点返回；Mine与learning-benefits邀请卡片均实际显示。截图和JSON见final-review/compatible-native。

Element.input在该工具返回unimplemented；输入使用实际编译focus/input绑定经原生$scope.__e派发，列表/返回/权益入口使用Element.tap。邀请初次检查在异步reLaunch完成前取节点失败，仅补等待原生路由/render后完成剩余检查，未重跑已通过搜索。不是手机键盘/手势验收，也没有测试微信注册、邀请分享发奖或支付。

生产搜索补丁尚未部署，ar远程候选先被旧服务截到20条，ar-未在这一集合中；显式ar-可找到。这是已确认的后端候选截断限制，不是前端排序丢词，也不记为新全链路通过。正式生产版本及真机未因本轮检查改记为通过。

## 最短真机安排

本轮禁止上传，因此不生成扫码预览或调试二维码，它们也涉及代码包传输。现有正式版/既有体验版只能核对自身版本的功能，不能据此验收这个未上传新包。

后续单独允许临时预览传输或提供与新包对应的已有测试版本后，用同一手机约90秒：打开首页看推荐→输入ar看分组/同组字母顺序→若旧后端漏ar-单独记录后端阻塞→输入ar-、点对应详情再返回→我的及学习权益看邀请入口。全程不注册、分享或支付。若后端未更新，前端步骤通过与全链路未通过分列；新包真机当前仍未验证。

## 生产过程、安装与回滚

后续用户只读白名单回执已确认3002/PID1990267=PM2 id0 pictographic-english-api-book-benefit，fork；cwd为/home/ubuntu/pictographic-english-app-invitation-623acf4777ff，入口runtime-server-entry.mjs→./server/index.mjs→startServer，Node v20.20.2，type=module。watch=null、ignore_watch=null、watchOptions={}，入口无watch引用；当前没有启用PM2 watch，安装两文件不会触发其自动重载，需另行授权后显式restart一次。

Node20实机仅在内存导入包内真实共享模块，依赖实际content-schema，AR/空格/ar-/Asia/20上限通过；没有上传文件、读取词库或连接数据库。新依赖图完整：store→ranker→现有schema，其余为Node内置模块，无新npm依赖。

搜索服务端安装范围仍只有server/word-store.mjs及miniapp-uni/word-app1/common/word-search.js。schema、index、package、邀请/支付/权益其他模块不由这份最小补丁覆盖。server-compatible-payload/README.md及两个脚本提供实际路径、先cmp比对、逐文件新鲜备份、helper→store安装、单一PM2重启和恢复步骤。helper原先不存在，回滚恢复store后新helper可留置不用，不删除；数据库/.env不动。

下一步命令仅供后续明确授权部署使用，在独立解压目录执行：bash deploy-after-approval.sh 0；回滚：bash rollback-after-approval.sh '<本次实际备份目录>' 0。本轮没有执行。执行前重做进程/文件核对；新客户端真机及发布版本另定。

e1a23a4的文字反爬服务端及012属于之前待发布方案，本轮保留其源码但不部署/迁移。当前搜索两文件包不等于已启用该反爬方案；若后续要一起上线，应按既有兼容交付另行安排012与配套后端，不能用master整包覆盖或把未部署功能记为已启用。
