# Documentation

## 重复词条合并与多图兼容

多张示意图按顺序保存在 `illustrationImages`，首图同步到 `illustrationImage` 兼容已有单图读取。每张沿用原图字段和访问权限，不依赖拆解节点序号。片段在合并前解析各自视频地址，按来源和起止时间去重。两段文字之间写入实际换行，小程序按行首及原有分号规则识别词性。

本地跨端验收采用兼容小程序 `7460aba` 加本次三文件补丁，`WORD_APP_DIR` 指向独立副本。未改动线上数据。旧后台只编辑单图，启用多图后应避免用旧后台回写多图词条。

微信模拟器曾在切换来源后收到原视频第 5.38 秒的进度，误判新片段已经结束。等待新来源起播期间忽略旧进度及结束事件后，三个地址的五段本地视频依次播放通过。四张图使用包内占位图验证渲染，未验证真机 HTTPS 加载。

## 无视频词条 · 第四阶段修复记录

后台加入草稿后沿用按原始 ID 选中的合并结果。仅在待上传编辑时通过现有导入元数据记录主动清除，合并时清理旧来源并采用当前片段，发布载荷剔除导入元数据。导入在表单转换前校验原始时间。兼容树仅同步主树片段时间归一化，标准 0 优先于旧时间。

主树运行 test-admin-word-refresh.mjs 和 test-featured-text-access.mjs，WORD_APP_DIR 指向兼容树的 miniapp-uni/word-app1。13 组导入发布重读、非法时间校验及 6 组跨端时间用例通过。微信模拟器使用本机合成数据，普通词标准 0–10、标准 0–0、仅旧字段及非法开始秒依次显示 0–10、隐藏、5–10、隐藏。推荐词登录提示、切段、结束和完整播放回归通过。记录见 artifacts/video-visibility-phase4，后台验收包在 outputs/video-visibility-phase4-final/h5。未连接生产或执行真机验收。

## 无视频词条自动隐藏视频区域 · 本地验证

服务端和后台基于主工作区 2e5e97b，客户端基于兼容工作树 56f6610。推荐词先筛选有效片段再隐藏地址，匿名受限响应的 access.hasIllustrationImage 与片段元数据共同决定提示。旧接口只有合并标记时使用通用登录说明。时间归一化保留非法值的无效状态，防止非数字开始秒在再次读取时被当成 0。后台清除视频资产和移除末段都清除旧关联。

跨端测试在主工作区执行，WORD_APP_DIR 指向兼容工作树的 miniapp-uni/word-app1。后台发布、重新读取及页面片段数依次为 0、1、2、1、0、1、0、1。模拟器使用本机合成数据，验证无视频、登录提示与跳转、切换片段、结束提示和完整播放。原生暂停事件允许半秒内的回调报时差，播放器边界未改。记录在 artifacts/video-visibility-phase2/simulator/results.json。真机包在同级 device/mp-weixin，未上传或发布。需配套新服务端验证完整匿名文案。

## 2026-12-07：首页搜索最终交付与 PR 范围

用户已手动确认 ar 搜索排序符合预期。最终搜索优先级为名称完全匹配、对应词根/词缀、名称开头、名称包含、其他原有摘要字段，同级按小写名称及原始ID稳定排序。服务端先排全部已发布候选再取20条，本地/远程/缓存使用同一规则；显示与跳转保留原始名称和ID。首页统一联想/按钮/键盘，只有完全匹配自动进入，旧请求不能覆盖结果或导航。

沿用已通过自动测试与复审，不扩大人工/真机结论。此前挂载异常来自 artifacts 内临时构建配置的 Babel options 串用，已用最小构建对照定位并修正；临时配置、产物、诊断和本地API不纳入提交。正式源码/配置未混入127.0.0.1:3337或该Babel配置。上线需要同时处理服务端与小程序，此轮不合并、不部署或上传发布。

当前 master 基线7978f11与分支ac6d47b存在4处冲突：Documentation.md、Plan.md、Prompt.md、miniapp-uni/word-app1/pages/learning-benefits/index.vue，当前分支另含7个先前提交。用户已授权保留原分支和工作区，另从最新master建立codex/home-search-ranking-master-20261207，只迁入独立搜索提交后普通推送和创建PR，避免引入7个先前提交。完整验证边界与冲突记录见 docs/development/HOME_SEARCH_20261207.md。

## 2026-11-24：我的页权益两列局部修复，独立复审通过

- 用户安卓截图四项半宽靠左堆叠。已核对源码和旧包WXSS：wrap+calc半宽+gap为零余量自动换行，当前模拟器未复现手机堆叠，不宣称CSS特性不兼容或已证实手机引擎舍入原因。
- 仅mine权益模板/样式改为明确两行、每行flex等分和16rpx间距，文字自然换行，上方摘要及页面业务script保持原样。普通/会员及弹窗开关实际编译测量通过，10项相关P2回归通过；19:20最终沙箱构建及19:24截图见docs/ENTITLEMENT_LAYOUT_FIX_20261124.md。
- 独立复审通过。据复审报告，所附安卓普通用户截图显示两行两列，无明显裁切或横向溢出；截图未带构建标识。会员真机、窄屏、字体放大及实际触摸效果未补充证据，不标为全部通过。此前B→A真实发奖成功记录保留；本次授权局部暂存和本地提交，保留部署文档与competition，不推送、上传或部署，不重复测试或构建。

## 2026-11-24：受邀提示局部优化，待独立复审

- 最终状态补记：用户已确认本轮弹窗优化独立复审通过、会话隔离P2关闭，授权一次本地暂存和提交；新版安卓/iPhone真机仍待验。下文待复审及未提交为开发时状态，不推送、上传或部署。

- 本项独立复审P2已做最小修复：mine结果绑定登录成功后的现有会话快照；退出/切换订阅立即清理提示与计时器，卸载/销毁解除订阅。新增用例修复前7失败/1通过，修复后8/8，连同既有定向测试15/15和手机号回归通过。最新14:14:38构建及14:18:05—14:18:15实际模拟器正常/延迟退出验证通过，证据位于artifacts/invitation-notice-p2-20261124及交付文档末尾；新版真机仍待验，未暂存/提交/上传/部署。

- 用户本轮真机截图确认B（19558330953／沙箱账号11）邀请A（19106858322）注册成功：A注册30次，B余额30→60、进度1/5、邀请到账30次；旧版主流程已跑通，不清理或重造新人。
- 受邀顶部占位改为可关闭居中弹窗，关闭只影响界面、跨页不重弹；主操作复用现有手机号入口。注册结果改为8秒可关闭底部轻提示，区分本人注册权益与好友奖励状态；网络失败可重试。两项P2修复保留。
- 定向源码测试、手机号回归、HBuilderX开发编译及最终产物模拟器流程通过；实际截图及证据见docs/INVITATION_NOTICE_PHASE3_20261124.md。独立QA包连接127.0.0.1:3019，不用于上传。新版系统授权衔接、小屏/安全区与安卓/iPhone手指触摸仍待真机复验。
- 未改服务器、数据库、奖励、接口、AppID或正式API；原文档修改保留，docs/competition/未读未改；未暂存、未提交、未上传或部署。

## 2026-11-22 第二阶段独立复审 P2 定向修复

- P2-1：common/invitation-state.js将既有epoch与会话快照组合成isOperationCurrent并传入候选API；common/invitation-api-client.js在wx.login返回后、候选HTTP发送前检查，失效则直接结束。保留完成后检查，finally仅由当前task清理和通知，旧A不发送、不重试、不改写B的状态。
- P2-2：pages/mine/index.vue在实际手机号登录成功、会话保存后等待$nextTick，再显式调用现有InvitationCard.refresh；同账号hasPhoneBinding变化即刷新注册状态和统计。InvitationCard及saveAuthSession通知规则未改。
- 新增scripts/test-miniapp-invitation-p2.mjs：修复前两项均复现失败；修复后，与既有test-miniapp-invitations.mjs一起运行，3/3测试通过。A的wx.login人为延迟，在B保存成功/进行中/失败三种状态再释放A，断言候选HTTP只有B且B回执、进行中、错误不变；P2-2走父页面handlePhoneLogin真实成功链，$nextTick后ref才可用，同user ID通知数0、统计请求1、组件registered=true且可准备邀请。
- 定向命令：node --test scripts/test-miniapp-invitation-p2.mjs scripts/test-miniapp-invitations.mjs。两客户端/状态模块、mine SFC、两定向脚本语法及git diff --check通过；未跑服务器或数据库回归，原资格/事务/发奖/expiresAt结论保持。
- 最终HBuilderX 5.07 Vue2/mp-weixin开发版构建：北京时间2026-11-22 19:43:31开始，19:43:39.761完成；产物miniapp-uni/word-app1/unpackage/dist/invitation-p2-final-20261122-1943/mp-weixin。build-evidence.json与build.log位于其父目录。首次启动被Webpack Windows路径格式检查拒绝，改用本机原生绝对路径后成功；没有改应用源码或依赖来绕过编译。仅既有Browserslist数据过期提示。
- 新增scripts/verify-miniapp-invitation-p2-simulator.mjs，使用该最终产物、DevTools自动化9421及127.0.0.1:3019模拟接口；北京时间19:45:53.990开始、19:46:00.916检查通过。同一页面Vue uid、userId=101，模拟手机号登录实际handlePhoneLogin返回后卡片registered从false变true，恰好1次统计查询，可准备邀请；另检查次数用尽按钮经实际openInvitation到共享权益卡。
- 最新截图和result.json：miniapp-uni/word-app1/unpackage/invitation-p2-qa-20261122-1943。same-account-before-phone.png（19:45:55.975）、mine-instant-after-phone.png（19:45:57.386）、quota-invitation-entry.png（19:45:59.156）、quota-benefits-invitation-card.png（19:46:00.916）；均晚于最终构建，已人工查看。此前invitation-qa-20261122截图仅保留历史记录，不作为本次最终入口验收依据。
- 模拟器运行命令：node scripts/verify-miniapp-invitation-p2-simulator.mjs [编译目录] [截图目录]；测试会话及wx.login mock在结束恢复。没有执行真实分享、真实手机号授权、安卓/iPhone真机或生产验收，仍待验。
- 本轮应用只改上述3个文件，另增2个定向脚本并更新本交付说明和Documentation.md。原第二阶段改动、docs/competition/均保留，未读取competition；未暂存、提交、推送、上传发布、部署或连接生产。


## 2026-11-22：邀请小程序第二阶段

- 基线分支codex/membership-monthly-yearly、HEAD e5a6ab0296b41a2fb87c6ed3f511eb9ddc6e5b56，与origin一致；开始时暂存区为空，仅原有docs/competition/未跟踪。保留并未读取该目录。
- “我的”学习权益下使用InvitationCard，次数用尽提示跳转现有权益页的同一组件；保留会员购买、普通分享、视频组件和底部导航。统计从summary读取，余额仍从entitlements读取，不做客户端加额和常驻轮询。
- App onLaunch/onShow及分享落地页接收invitationToken；候选串行保存，保留最后有效回执，手机号请求等待候选完成后独立取新的wx.login code。网络失败保留重试状态、阻止悄悄丢失候选的注册；服务器判无效/老用户不阻断正常注册。
- 仅有微信身份、尚未手机号注册的已登录账号，在“我的”顶部仍提供手机号快捷注册按钮，不把身份识别当正式注册。
- 登出或切换账号清理凭证/回执，迟到响应不会恢复旧账号状态。分享仅在准备好有效服务器凭证后开放；失效回调降为普通卡片并提示，不把点击/取消当奖励到账。
- 必要服务器补充：候选Store及API响应添加expiresAt，直接使用原share.expires_at；既有业务规则、事务、数据库迁移不变，两个相关测试补断言，供独立复审。
- 通过：test-miniapp-invitations（实际SFC方法/生命周期+uni模拟）、test-miniapp-auth-phone-login、test-miniapp-learning-benefits、test-miniapp-virtual-payment-client、test-miniapp-virtual-payment-purchase；服务器仅跑test-invitation-registration-api及test-invitation-store，未重复整套服务器回归。
- HBuilderX本机已安装的5.07编译器，Vue2/mp-weixin本地production及development编译通过，仅既有Browserslist过期提示。开发版明确使用http://127.0.0.1:3019，未连接生产API；产物为miniapp-uni/word-app1/unpackage/dist/invitation-local-20261122/mp-weixin及invitation-dev-local-20261122/mp-weixin。
- 微信开发者工具自动化9420+本地模拟接口3019检查通过：编译组件实际请求统计/凭证、2/5含1笔待发但已到账30次、5/5满额、两个页面共用组件及分享路径。检查并修正跨自定义组件滚动锚点，截图人工检查通过；截图和result.json在miniapp-uni/word-app1/unpackage/invitation-qa-20261122。首次自动化等待IDE启动超时、后续组件识别/渲染等待问题均已修正，最终通过。
- 未验证：真实发送/取消分享卡片、微信code2Session、手机号授权、安卓/iPhone真机与平台审核。模拟器使用人工账号/统计fixture，不证明生产或真实微信发奖；真机步骤及改动文件清单见docs/INVITATION_MINIAPP_PHASE2.md。
- 本轮保持未暂存、未提交；未推送、创建PR、合并、上传发布、部署或连接生产。线上版本、011执行、两个HMAC及审核状态继续待核实。


## 2026-11-19：邀请服务器第一阶段

- 分支 codex/membership-monthly-yearly，基线HEAD 7ebffedbb976b25a19add89b8aaf9c8e82bcb050；开始时暂存区为空，已有未跟踪 docs/competition/ 保留且未读取。
- 新增实际发奖与恢复服务、本人summary；候选支持服务器核验wx.login后匿名保存，不提前建号；注册按最终账号/手机号历史判首次，纠正老账号换新号的误判。
- 身份/注册30次/最终归属/奖励占位同事务；提交后独立事务原子增加邀请人30次、写SHARE_REWARD和已发标记。失败保持待发并退避重试；同一稳定幂等键复用到账时间和日历年期限。
- 011已可支持无账号候选及所需唯一约束，无新迁移、依赖或生产配置修改。完整接口与前端code使用方式见 [邀请服务器第一阶段](docs/INVITATION_SERVER_PHASE1.md)。
- 本轮验证：隔离Docker MySQL 8.0.46 / 127.0.0.1:3309，随机库、迁移/运行分权用户及001—011迁移，test-invitation-mysql-integration.mjs最终通过；包含新增匿名HTTP、原子失败、重启恢复、即时/恢复竞争、丢响应回放、名额竞争、同微信两号码并发、精确到期及2024-02-29至2025-02-28日历年、消费/过期统计。
- 17个相关回归脚本全部通过：invitation-registration-api、registration-service、registration-transaction、store、registration-full-chain、reward-service、shared-identity-entitlement-transaction、identity-store、wechat-phone-login-api、user-auth-api、membership-entitlement-mvp、membership-grant-transaction-core、content-quota-core、featured-text-access、book-benefit-phone-identity-binding、invitation-migration、database-transaction-context。运行方式为node --test --test-concurrency=1加对应scripts/test-*.mjs；首次16/17通过，购书SQL替身适配新增历史读后单独补跑通过，未重复全量。
- 真实并发补测中，原两方插入屏障把事务死锁重试当成第三方到达而失败；仅调整测试钩子使首次两方同步、已完成屏障不阻挡重试，保留屏障本身的异常检查；隔离MySQL完整补跑通过。mock测试不作为真实事务证据。
- 沙箱拒绝本地端口连接后经授权在沙箱外执行上述本机测试；未使用任何生产连接。本轮无需微信开发者工具编译，因为没有修改小程序；微信API真实code交换和真机授权流程未验证。
- 小程序接入、开发者工具/真机未验证；线上运行版本、迁移011执行情况、两个邀请HMAC配置、平台审核继续待核实。本轮不提交或部署。


## 2026-11-17：视频结束提示遮挡底部导航的局部修复

- 详情页将嵌套在 video 内的原生 cover-view 提示改为同容器内的普通 view 兄弟节点；视频容器使用局部 z-index: 0 和既有 overflow: hidden，底部导航样式不变。提示条件、事件绑定、播放和权限脚本不变。
- `npm.cmd run check:miniapp`、页面脚本语法和模拟视频上下文检查通过（片段结束、完整视频启动、切换片段）；HBuilderX 5.07 本地 production/mp-weixin 编译通过，无编译错误或警告，保留既有 Browserslist 过期提示。产物：`miniapp-uni/word-app1/unpackage/dist/video-prompt-local-20261117/mp-weixin`。
- 用户已确认 Android / iPhone 真机验收全部通过：遮罩不遮挡底部导航，导航和完整视频按钮可点击，切换片段及完整视频播放正常。本次仅本地提交，未推送、上传或部署，未改动参赛文档。

## 2026-10-30：会员名称P2修复与真实MySQL补验

- 修复`miniapp-uni/word-app1/pages/mine/index.vue`：`membershipType=monthly`展示“会员”；不新增类型、迁移或按剩余天数猜测套餐，继续展示到期日期。`node scripts/test-miniapp-learning-benefits.mjs`退出0，执行页面实际computed验证年卡、月卡、购书赠送会员均显示“会员”及各自到期日期，购买页与订单的价格／天数仍准确。
- 环境：复用既有`pictographic-vp-delivery-mysql-test`容器（`mysql:8.0.46`），仅连接`127.0.0.1:3308`。运行前确认版本8.0.46，各脚本自建随机隔离库并沿用已有清理流程。未连接生产、真实支付沙箱数据库或微信接口；未新增基础设施或测试框架。
- 五个真实集成脚本均以退出码0通过，命令均为`node scripts/test-virtual-payment-<名称>-mysql-integration.mjs`：
  - `order`：12元月卡、98元年卡实际INSERT、SQL原始读取及Store重读，保留旧单／恢复分页用例。
  - `reconciliation`：年卡9800分查单证据落库、证据重读及重复查单事件唯一，保留旧30元查单用例。
  - `entitlement`：新月卡30天、年卡365天的grant和快照实际写入，接在同账号已有有效会员及实际购书兑换之后逐笔顺延；补偿重放复用同一grant且数量不变，次数余额仍为5；既有旧30元发放、并发及回滚用例继续通过。
  - `delivery`：年卡配置商品ID及365天权益完整性校验、发货完成后重试不再通知或新增权益；既有旧商品恢复及发货并发／回滚用例继续通过。
  - `message`：年卡9800分／365天实际落库，两条真实连接并发同一通知及随后再次通知，仅一个grant和一笔会员流水；既有旧商品通知及补偿竞争用例继续通过。
- 五个脚本语法检查及`git diff --check`通过，未全量重跑此前25个定向脚本。执行前匹配测试库0个，执行后新增测试库残留0个；本轮启动的容器已恢复停止状态。
- 未重新编译小程序、执行微信开发者工具交互、真机或平台真实支付验收；这些待验收项未标为通过。未暂存、提交、推送、修改服务端业务代码或数据库DDL；未访问`docs/competition/`。

## 2026-10-30：会员套餐本地调整

- 新购固定SKU：`membership_30d_v2` 为12元／30天，`membership_365d` 为98元／365天；权益相同，一次性购买、非自动续费，年卡为常规售价。
- 旧`membership_30d`停止新建订单，原商品ID与30元／30天规则保留用于历史订单恢复、查单和补发；不改写历史数据，不新增数据库字段。
- 使用同一商品定义确定价格和时长，复用会员grant事务顺延，购书赠送、注册、邀请和当前推荐词免费规则保持原样。
- 新增沙箱／生产的MONTHLY_PRODUCT_ID、YEARLY_PRODUCT_ID配置；缺失时拒绝对应新购并提示，既有旧商品配置继续用于历史订单。
- 本轮仅本地修改及测试，不暂存、提交、推送或操作生产；微信开发者工具、真机与平台商品发布另待验收。
- 验证：25个直接相关测试脚本通过（含本机HTTP路由、旧订单、新套餐、混合顺延和购书兑换），变更JS语法及git diff --check通过；本机HBuilderX编译器mp-weixin构建通过，产物输出独立临时目录。未执行真实MySQL支付集成、微信开发者工具交互或真机/平台支付验收。

## 2026-10-30：首页API上线完成与本地Git收尾

- 状态：上线完成，服务端与真机业务验收通过。用户确认：首页推荐词正常且与详情一致；当前推荐词完整文字免费查看、不扣额度；普通词仍遵守原权限规则。真机结论来自用户反馈，本次整理没有追加生产请求。
- 实际采用四文件原地更新，保留原PM2记录及运行环境，不是完整256文件发行包部署。三个现场原件备份、第四项原缺失收据、控制收据、冻结R7和旧审查资料保留；前台会话正常退出，fd 9已关闭，内存环境基线已丢弃。
- 服务端验收时五项支付变量保持缺失；未执行pm2 save，bootRecoveryVerified=false。这里只确认已完成的运行态及真机验收，不宣称主机或daemon丢失后的恢复已验证。
- 旧JSON重构路线与7项字段补证为“本次发布不再采用”，不是“问题已解决”，不再作为本次上线待办。后续同类更新优先采用已验证的最小增量发布流程，仍须依据当次状态及授权核验。

### 已上线四文件追溯

冻结R7来源：C:/Users/Lenovo/.codex/visualizations/2026/10/19/01a15331-7f27-7941-8496-6cb3d09079ee/r7-homepage-release-candidate-20261021-r1。
实际发布载荷：C:/Users/Lenovo/.codex/visualizations/2026/10/29/01a1868b-f8b9-7ee3-9937-dfb026e5ecc6/four-file-inplace-20261029/payload。
执行记录：C:/Users/Lenovo/.codex/visualizations/2026/10/29/01a1868b-f8b9-7ee3-9937-dfb026e5ecc6/FOUR_FILE_INPLACE_EXECUTION_2026-10-30.md。

| 线上文件 | 冻结SHA-256（实际发布原字节） |
| --- | --- |
| server/index.mjs | df6c318d2258a1285e57ebb1d6ce57cdcdb881b96b0af4120f8f2a23adb588ff |
| server/word-store.mjs | 5b8d80f3139b0b4fc6144e2362023f464115e8290e105d78a6cf9717d447bf08 |
| server/word-access-policy.mjs | 17e61abb9453bfd9869f1467abcd5e4fc54a38c2bda7522ad93f339630b9212f |
| server/content-rate-limit.mjs | 99d3e5fd5ba9e943fb32bddd4c6e3d59f2ff0875aeb6fa74e46608dae86dd902 |

当前分支为适配后的代码，不与线上整文件完全一致。基线为codex/ui-integration-20261014 / a4de80c5fed67189ac69107a65f549fa100e4989；word-store及word-access-policy已在该提交中对应上线内容（工作区有CRLF表示差异）。本次只移植index的内容接口异常脱敏/no-store及限频器加固，保留当前分支邀请、注册赠额及其他逻辑，未整文件覆盖index；不得把该适配提交当作线上四文件原样快照。

### 本轮本地整理范围与其他任务

- 保留三个UI_INTEGRATION_*_20261014.json及其中初始失败记录，作为10月14日历史证据，不改写为本次发布测试结果。
- .gitignore仅新增/server/local-data/content-release-verifier-abJUb2/；27项测试生成物保留，不删除、不扩大忽略范围。
- 两个巴小塔检查/测试脚本属于独立D批任务，原样保留，不因本次服务端上线而关闭其复审或完整游戏验收；manifest.json、冻结R7及其他工作区不改。
- 下文10月14/15日“待审查/待部署”是对应批次的历史状态；本次服务端上线状态以上述10月30日结论为准，不改写历史证据，也不将其他任务一并判定完成。
- 本轮针对性本地验证：Node v24.17.0运行node scripts/test-production-content-rate-limit.mjs退出0；分组容量/溢出键更换与恢复、时间回退、IPv6 /64与映射IPv4、六项内容接口异常脱敏/no-store通过，既有启动/默认策略/代理头/零消费断言保持通过。仅127.0.0.1临时HTTP和内存数据，mysql2驱动桩拒绝数据库调用且访问次数为0，无文件测试产物；三个改动代码文件node --check均退出0，git diff --check退出0。未重跑R7业务套件或真机验收。本轮不暂存、不提交、不推送；后续只复核新增整理和移植差异。

## 2026-10-15：D批构建产物检查三项P2修复

### 历史误通过及本次边界

- 本节补充10月14日历史构建检查记录：原脚本虽能拒绝纯Component({})，但以createComponent/openGame字符串判断注册和事件，未确认首页实际挂载、底栏模板及游戏页面三个文件，存在本轮独立审查确认的三项P2误通过。此前脚本成功不能作为这些检查已经完成的证据；用户此前入口显示验收结论不扩展为完整游戏流程验收。
- P2-1：读取真实common/vendor.js与组件webpack4模块，捕获并执行实际组件注册入口；uni适配器替换成无网络/文件能力的测试API。使用产物中的真实normalizer和依赖模块，要求得到正确命名、已编译render、data及methods的组件。原生占位Component直接拒绝，只有注释/字符串、未执行注册或错误模块路径不能通过。
- P2-2：有限WXML标签/属性结构读取排除注释、template定义和可直接识别的恒假分支；首页必须挂载浮窗和底栏且JSON映射正确，保留Vue绑定桥及显示props/当前路由。浮窗movable-view必须有__e点击绑定、literal事件表及实际方法；在就绪状态调用编译方法，观察隔离navigateTo确实指向游戏。底栏必须有根节点、navItems循环、item.label实际插值和事件绑定，读取真实导航数据并观察编译处理方法调用reLaunch。
- P2-3：保留app.json分包声明检查，同时逐个读取游戏JS/WXML/JSON，要求非空；JS可编译、WXML有元素、JSON为对象。保留入口图片非空并新增模板src核对。游戏JS只检查文件/语法，未执行完整游戏页面或其异步分包依赖。
- 检查器有限支持已经核实的uni-app webpack4格式（含当前uni模块编号2），其他编译格式或事件表达式失败关闭，不降级为关键词搜索。VM仅用于受信任本地编译产物的隔离探针，不是执行恶意JS的安全沙箱。它不能证明CSS层级、动态显示条件的全部分支、真实触摸/键盘/拖动、微信事件桥、分包下载或教程/总结/完整游戏运行正确。

### 本轮执行与反例

- 实际正常产物：miniapp-uni/word-app1/unpackage/dist/dev/mp-weixin-entry-check-1791988397072，来自此前修正构建包装器后的真实成功编译；本轮没有重新编译、修改产物或覆盖Babel loader options。
- node scripts/check-baxiaota-entry-build.mjs <上述真实产物>：退出0。
- 同脚本读取旧真实mp-weixin-competition-1791979706409产物：退出1，REGISTER拒绝BaxiaotaEntry的原生Component占位输出，符合预期。
- node scripts/test-baxiaota-entry-build.mjs <上述真实产物>：退出0。真实产物和仅复制必要文件的正例分别退出0；以下34个反例均退出1且匹配相应失败原因。
- 注册5项：浮窗占位加关键词注释、底栏占位加注释、关键词字符串、注册调用注释化、注册模块不存在。
- 浮窗事件5项：方法名仅普通文本、无tap绑定、无事件表、无处理方法、只有路由文本却不导航。
- 首页挂载8项：无浮窗、无底栏、浮窗只在注释、恒假分支、错误usingComponents映射、显示props缺失、Vue绑定桥缺失、底栏当前路由缺失。
- 底栏7项：模板缺失、模板只有关键词、循环缺失、标签缺失、标签插值改为普通文本、tap绑定缺失、处理方法缺失。
- 图片/分包3项：图片为空、图片绑定缺失、分包声明缺失。
- 游戏文件6项：JS/WXML/JSON分别缺失、分别为空；各测试仍保留app.json声明，避免只验证配置。
- 最终34例证据保留于miniapp-uni/word-app1/unpackage/d-entry-check-tests-jIPx71/results.json；补充显示绑定反例前的首轮30例记录位于d-entry-check-tests-AcixjP/results.json，均保留。专项仅在新建忽略目录里逐项修改并恢复副本，对14个真实输入文件逐字节验证未改变；没有清理任何原有文件或27个安全夹具、3个历史JSON。
- 本批修改范围：检查脚本、新增D专项测试及Prompt/Plan/本文的D章节。未改首页/游戏/服务端权益/限频/支付/VOD，未访问生产。完成后停止等待独立复审，不暂存、提交、推送、合并或部署。

## 2026-10-15：P1生产限频兼容本地修复

### 实现与边界

- 本批仅改server/index.mjs的限频导入、两处IP键解析及startServer默认创建；server/content-rate-limit.mjs复用原令牌桶，保留basicIp 1200/min容量200、fullIp 600/min容量100、account 30/min容量10和10000桶上限，无新依赖。显式适配器优先，handler直接缺少适配器时的503失败关闭仍保留。
- 用户提供的线上只读证据为一个online fork应用，Node监听0.0.0.0:3002，Nginx通过127.0.0.1:3002转发，并以$remote_addr覆盖X-Real-IP。仅socket对端规范化为127.0.0.1时采用单个合法X-Real-IP；::1、127.0.0.2、任意私网和外部直连都不可信；XFF始终忽略。
- 缺失、非法、数组、逗号多值、带端口或带zone的来源头回退socket对端；socket本身无效则共用unknown-peer。IPv6大小写/压缩及IPv4映射形式统一成同一个计数键，避免同一来源以等价字符串绕过计数。
- 本机代理信任依赖本机进程可信，不能仅凭socket区分Nginx与其他本机程序；本轮不新增进程身份系统。计数仅单进程，重启恢复突发容量，多实例不共享；目前不支持据此宣称全局限频。
- production启用后普通词和会员也受原有阈值准入，可能返回429；没有改变JWT、会员判定、消费事务、幂等、会话、缓存规则或视频免费边界。不调整生产端口/防火墙/Nginx，不改UI、游戏、Babel loader options或词库。

### 本轮实际验证

新增scripts/test-production-content-rate-limit.mjs直接调用startServer，设置实际NODE_ENV=production而不传nodeEnv或默认适配器，绑定127.0.0.1随机端口。数据库模块通过Node24 registerHooks映射为抛错桩，任何createPool/createConnection都会失败；实际数据库尝试数为0。默认令牌桶的时钟在测试期间固定，避免HTTP耗时补充令牌令阈值断言不确定，结束恢复。没有连接生产或调用支付/VOD。

| 测试 | 实际退出码 | 覆盖 |
| --- | --- | --- |
| node scripts/test-production-content-rate-limit.mjs | 0 | 真实production startServer默认初始化；匿名/普通/会员/零额度免费且consumeQuota调用0、流水0；非法Token/缺请求ID；显式适配器优先；默认容量及补充；同IP/不同IP/429/Retry-After/no-store；可信代理/直连/伪造XFF/异常来源；IPv6与映射等价键；无效头HTTP回退；独立实例不共享桶。 |
| scripts/test-featured-text-access.mjs | 0 | 免费矩阵、零消费、上海轮换/手动切换/下架/移出池/新入池、同请求ID状态切换、单快照、503失败关闭、视频字段隔离。 |
| scripts/test-content-api-security.mjs | 0 | 白名单、鉴权、最后额度、幂等重放、限频先于扣次、会员、no-store。 |
| scripts/test-membership-entitlement-mvp.mjs | 0 | 原有普通会员与额度及授权视频行为（测试适配器）。 |
| scripts/test-content-session-isolation.mjs | 0 | 退出/换号/重登/续期/过期/401、旧响应与公共缓存。 |
| scripts/test-homepage-featured-display.mjs | 0 | 首页投影、轮换/刷新/等待/失败/迟到响应及会话缓存。 |
| scripts/test-server-word-api-link.mjs | 0 | 后台词库、推荐配置、上下架、普通查询链路。 |

六项既有测试使用node --input-type=module -e启动器：仅将mysql2及mysql2/promise通过registerHooks解析到导出createPool/createConnection抛出DATABASE_ACCESS_FORBIDDEN的内存data模块，随后import对应测试脚本；未安装或修改依赖。全部本机HTTP使用执行许可。专项首次沙箱内退出1，原因为fetch连接127.0.0.1被EACCES拒绝；获准后通过。补充异常头真实HTTP断言后专项重跑退出0。测试不代表真实MySQL事务、原生UI或生产链路验收。

### 交付与部署前置

- 修改前13个已跟踪修改/36个未跟踪、暂存区空。新增改动限于上述两个服务端文件、一个专项测试及Prompt/Plan/本文；所有既有成果和27个夹具保留。新专项只使用内存适配器、无持久测试数据；既有回归临时JSON由其原finally逐文件清理，不清理原有文件。
- 部署前仍须授权只读核实生产run入口及其startServer调用/注入、运行提交版本、所有主机/进程实例数、Nginx生效覆盖头配置及可能的上游CDN/LB、公网直连防护。当前0.0.0.0监听不证明公网可达，也不证明已隔离。
- 本轮未暂存、提交、推送、合并、部署，未启动生产服务或修改其他Worktree。等待独立代码审查，不能宣布生产部署条件全部满足。

## 2026-10-14：首页浮窗缺失为开发构建包装器问题

- 根因证据：旧预览包BaxiaotaEntry.js、BottomNav.js都是Component({})占位，虽有wxml和绑定但无createComponent注册；实际模拟器搜索/统计正常、底栏/浮窗缺失、Vue children=0，浮窗bounds初值0。不是安全第一批删除游戏或目录括号问题。
- 本地A/B构建只移除包装器手动遍历loader并重新赋值babel-loader options/删除cache-loader的段落，其余源码和development/watch=false/minimize=true/clean=false不变；保留uni-app自身缓存/动态组件配置、UNI_USING_CACHE未设置。新组件脚本含createComponent，浮窗15557字节、底栏11626字节；编译退出0，2026-10-14 22:33:31.107北京时间完成。
- 新模拟器实际children=2、bounds.width=412/bottom≈796.33、visible=true、positionReady=true；浮窗80×110，bottom≈780.30，在底栏上方。截图和修正命令位于word-app1（2）/unpackage/entry-diagnostic-目录，新产物为dist/dev/mp-weixin-entry-check-1791988397072。
- 新增scripts/check-baxiaota-entry-build.mjs验证实际注册/组件引用/事件/图片/分包，旧产物退出1、新产物退出0；原浮窗测试仅在内存映射改名路径后退出0，不改已有测试文件。实际API仍sandbox.invalid，26项私有样例文本未进入包；不处理推荐数据缺失。
- 初始显示恢复已由模拟器确认；实际点击事件自动化超时，页面重载阶段出现子组件未就绪，焦点关闭后的模拟器恢复也未获得一致结果，不算这些真机场景通过。新preview命令退出0，主包707.6KB/总2.2MB；真机点击、返回、键盘/焦点及拖动吸边待用户验收。游戏和业务源码未改，未暂存/提交或连接生产。

## 2026-10-14：当前推荐词完整文字免费批次

- 前置：首页UI第二轮独立复审已由用户确认通过，P2/P3关闭。本批仅在Integration、codex/ui-integration-20261014、HEAD d8a7137b043c8d48e23db8d61c774a0c631ffb0c上继续开发，前述未提交变更完整保留。
- 当前资格按findWordDetailContext一次JSON读取和服务端日期判定；同份数据内目标published词的canonical ID必须等于当前推荐ID。原查找及轮换算法抽为共享内部函数，不创建免费池/名单/缓存；无效历史手动词回退到池内每日轮换，空池不免费。
- 免费分支不调用consumeQuota，access为canAccessFull=true、reason=FEATURED_WORD_FREE、charged=false、chargeAmount=0，额度null、会员false表示不使用账号权益，不查询/伪造余额。有效Token仍校验真实用户，无效/过期Token保留401/403，完整请求ID仍必需。
- 匿名免费先通过原basicIp，再通过fullIp；带Token先fullIp再account。免费分支缺少限频器返回503，不把已有生产限频待验证边界当作已完成。普通非当前分支的权益/会员/幂等及视频保持原样。
- toFeaturedTextWord为同模块内明确文字投影：复用basic及full access构造，提供当前详情消费的完整释义、说明、意象、拆解、例句和同族ID，视频仅页面标题/说明/时间点。原始地址、fileId/assetId/storagePath/凭证及未使用原始HTML/教学图片不放行；普通toFullWord不改，客户端不新增免费声明。
- 专项及回归最终结果、实际初始测试桩修正、文件清单、测试残留分类见开发记录。仅本地JSON/内存测试，无新增依赖或DB表，不宣称真实数据库流水/视频源站/真机验收完成。停在待独立代码审查。

## 2026-10-14：UI 集成第一轮审查不通过后的 P2/P3 修复

- P2 根因为仅 onShow 请求、持续停留无刷新、请求期间保留旧卡片。现在可见期间每5分钟刷新（约每小时12次），上海午夜优先，首次/重新进入立即获取；重复 onShow 的在途请求合并。每次刷新先清空卡片，失败/空结果继续隐藏，按下个周期重试，不读取旧拆解/意象缓存。
- 隐藏/销毁清定时器并递增已有请求序号；迟到回复不得更新或重新调度。跨上海日界的回复拒绝并在1ms后重新请求。客户端仅按日期调度，当前词始终由服务端决定，不授予免费完整详情/视频权益。
- P3 专用新增字段只有 parts 与 explanation；parts 严格仅 text/meaning。label/title 仅作为既有后台格式输入别名并归一，targetId/color/bgColor/borderColor 不再输出。复用原basic信封是既有 cacheRemoteWords、最近历史及普通查词缓存的消费者需要，不复制/改变普通白名单。
- 新测试使用独立显式字段预期；并补断言后台 fixture 保存成功，避免原测试保存失败却仍比较同记录的假通过。实际结果及沙箱失败均记录于集成文档。
- 原未跟踪 content-release-verifier-abJUb2 目录只读保留：18个JSON、6个JS、3个模拟PNG，与发行扫描测试生成的正常/错误清单和公开/私有模拟资源对应；脚本使用mkdtemp且没有清理，之前TEMP指向local-data，来源据此判断，未重跑该残留测试。本轮测试临时JSON逐个由脚本finally清理，无新增持久测试残留。
- 本轮本地测试最终通过，未编译/预览当前版本，也未扩大为真机或生产验收。停在待第二轮独立复审，未暂存/提交/推送/部署。

## 2026-10-14：最终提交补审P2最小修正

- 基线d5085c42a2c00709f804629fb5ffc21ee9293be3，feature/content-api-security。仅修改发行核验脚本、增加scripts/test-content-security-release-verifier.mjs并更新核验用法/状态文档；不改业务、不读取docs/competition/、不暂存/提交/推送或生产操作。
- 依赖清单改为必需输入，读取/JSON/非空模块结构校验失败均非零退出；产物扫描及实际依赖图检查均通过后才输出完整成功。沿用现有模块清单字段和禁止开发依赖规则，没有新增hash或SHA门禁。
- 21组本机子进程退出码/结论专项通过；测试覆盖缺参、不存在/读取失败、格式错误、禁止模块、合法干净清单、明文及转义私有样例残留。真实旧产物与清单可作辅助扫描，不证明对应目标SHA。使用说明见docs/CONTENT_API_SECURITY_BATCH1.md末节。
- 独立针对性复审结论以本轮项目外报告为准；发行产物提交绑定及生产/线上/真机事项继续待验证。

## 2026-10-13：内容接口安全批次①本地记录

- 分支feature/content-api-security，基线9ab54e25a824b89d532e9953be47a54bc6e1b2e7；保留未跟踪docs/competition/且不读取其内容；没有暂存、提交、推送、部署或生产DB/服务器/云端操作。
- 实现范围与补证清单见docs/CONTENT_API_SECURITY_BATCH1.md。现有会员事务未改；basic删除教学图/图注/intro，基础封面和释义保留；归一化及共享缓存不能补回full。
- 已通过本机HTTP内容安全专项、真实consumeQuota+内存SQL专项、实际Vue脚本会话专项、原词条API回归、check:miniapp、validate:content、check:production。上述测试均未连接生产DB；HTTP及SQL测试中使用明确假数据。
- 使用本机HBuilderX 5.07发行编译器在项目外生成mp-weixin产物；首轮完成但缓存清理被沙箱拒绝，禁用缓存后重新编译正常退出。初轮产物18个JS，26条私有开发tip/pictograph不残留，公开教程及小游戏素材保留；最终源代码变更后需重编译复核。
- 独立只读审查已通过本地代码（无阻塞问题）；审查指出的福利迟到401/403清新会话问题已修正，兑换/会员事务未改。实际mine与book客户端新增换号401、续期403、重登401、换号迟到成功四例通过；管理员POST200/400/500和首页GET/POST成功/拒绝的no-store回归通过。
- 最终HBuilderX发行编译正常退出；新产物18个JS、26条私有教学样例串不残留；实际webpack依赖清单148项中无开发预览与完整fixture模块；公开教程/小游戏素材保留。收藏、最近查看及会员权益既有本机回归也通过。产物与编译清单均在项目外。
- 微信开发者工具/真机、真实MySQL并发、生产全局限频和可信代理、图片原件/派生图/旧地址、正式内容基础释义/封面语义及CDN缓存仍未验证，不能宣称可上线。保持未暂存、未提交、未推送。

## 2026-10-03：后台词条刷新生产部署与验收

- 证据来源：本节生产环境、部署操作及线上结果来自用户实际执行输出，两台电脑验收来自用户反馈；本次文档收尾未重新 SSH、调用生产接口、构建、测试或部署。
- Git 合并版本：功能已通过独立复审，功能提交为 `a156f3b4544cfa46b43e03bd6e47be855f349c64`，已提交、推送并经 [PR #49](https://github.com/duck-333/pictographic-english-app/pull/49) 合入 `master`，合并提交为 `1f0e113be51d2e15bb30b92f9b4195a081974920`。此 SHA 标识 Git 合并版本，不表示服务器完整部署了该版本。
- 实际生产最小补丁：生产文件与目录名对应的历史 Git 提交不完全一致，因此使用导出的真实生产文件及 SHA-256 确认基线，仅向生产 `server/index.mjs` 新增22行 `GET /api/admin/words` 路由，复用原有 `requireAdminAuth`、`sendNoStoreJson` 及 `listWords`。本次没有部署整份 `master`，没有修改 `word-store`、支付、邀请、配置或启动逻辑。
- 实际运行环境：PM2 id 为 `0`，进程名为 `pictographic-english-api-book-benefit`，Node 为 `20.20.2`，fork 模式，API 端口为 `3002`。工作目录为 `/home/ubuntu/pictographic-english-app-release-5e50fe073bdf`，入口为该目录的 `runtime-server-entry.mjs`，导入 `./server/index.mjs`；`WORD_DATA_PATH` 为 `/home/ubuntu/pictographic-english-data/words.json`，位于代码发布目录外。正式后台为 [https://baxiaota.com/admin/#/](https://baxiaota.com/admin/#/)，静态目录为 `/var/www/pictographic-admin/`，Nginx `/api/` 转发至 `127.0.0.1:3002`。
- 后端 SHA-256：原始生产 `server/index.mjs` 为 `60883b15e7be2060f51c6b0f316f97e14cbe6b1886b23fa5cd89f80588c70920`；部署后为 `b7c9144d6b357957438a2767f7bc9539342b034a7d35a04841b896eb867de00e`。未修改的生产 `server/word-store.mjs` 导出哈希为 `e40a32a911918a55a640a9d34f71c2f09ef75f5638ae4aeffea7d7985cf0d123`。
- 后台生产包：用户通过 HBuilderX 独立后台项目发行，日志显示“编译成功、导出web成功”，实际输出为 `admin-portal/pictographic-admin/unpackage/dist/build/web`。本地发布目录为 `D:\english-app\release-artifacts\admin-word-refresh-1f0e113`，ZIP 为 `admin-word-refresh-h5.zip`，SHA-256 为 `0864d60f810f4d1566a285bce1e3d3579ccde8f53399fd8573af253aa6b1b9e4`。后台包共10个文件，ZIP 根目录直接包含 `index.html`、`assets/`、`static/`；资源路径适配 `/admin/`，使用 hash 路由和同源 API；无源码映射文件，未发现实际嵌入凭据。
- 已完成后端部署：用户明确授权本次功能生产部署后，先备份后端和完整旧后台包；上传文件哈希匹配，在生产 Node `20.20.2` 下执行候选 `node --check` 并通过。仅替换生产 `server/index.mjs`，保留原权限和所有者；仅重启既有 PM2 进程 `0`，未改环境变量。健康检查返回 HTTP 200；`GET /api/admin/words` 未携带令牌返回 HTTP 401。
- 已完成后台部署：后端检查通过后部署后台静态包，保留旧资源，最后替换 `index.html`；部署的10个文件逐一核对一致。公网后台首页返回 HTTP 200，内容与新发布文件一致；未重启或重载 Nginx。
- 备份与回滚方案：备份目录为 `/home/ubuntu/admin-word-refresh-backup-20261003-2151`，后端备份为 `index-before.mjs`，完整旧后台备份为 `admin-before.tar.gz`（474926字节）。需要回滚时，恢复旧后台文件；将后端备份恢复至 `/home/ubuntu/pictographic-english-app-release-5e50fe073bdf/server/index.mjs` 并重启原 PM2 进程 `0`。回滚不覆盖词库数据或环境配置。备份目前保留，未执行回滚。
- 线上验收及边界：用户在两台电脑加载新后台并点击“从服务器刷新”，核对此前更新的 `study`，反馈内容一致，跨电脑拉取已发布内容验收通过。本轮没有执行新的“修改 → 发布 → 另一台刷新”生产写入测试，不能据此宣称该完整链路已线上实测。成功鉴权响应的完整字段、超过20条读取及 `Cache-Control: no-store` 已在此前隔离测试中验证，本次线上终端没有重新读取成功鉴权响应；线上401、首页200与用户两台电脑反馈是独立的生产证据。
- 使用方式：编辑前刷新，修改后发布，另一台电脑再刷新；真正的本地草稿和待导入内容仍各自保留，两台电脑总数量可能因本地草稿不同而不同。既有 JSON 并发写风险未改造，发布操作暂时错开。
- 范围确认：本次未连接生产数据库、执行迁移、修改支付或邀请配置、发布小程序。用户原有 `miniapp-uni/word-app1/manifest.json` 未进入本次功能提交或部署，文档收尾同样保留该修改。

## 2026-10-03：管理员已发布词条完整回读与本地草稿保护

- 新增Admin Token保护的`GET /api/admin/words`。接口调用现有word store的`listWords({ publishedOnly: true, query: '' })`，无20条上限，返回全部已发布完整规范记录；公开`GET /api/words`的20条基础投影和内容访问策略不变。
- 后台工作台“同步服务器状态”改为“从服务器刷新”。刷新只读服务器：不上传本机内容，不同步服务器非发布状态，不删除服务器未返回的本地记录，也不触发发布、撤下或归档。
- 刷新前比较当前表单、内存词库和localStorage，当前会话未保存编辑会被阻止并提示先保存为草稿。真实本地草稿同ID时覆盖服务器版本留在本机并显示提示；默认seed不算真实草稿。历史非草稿缓存与服务器不同且无法判断来源时，使用一次“采用服务器版本/取消并先保存草稿”确认。
- 后台服务器回读时以拆解节点`text/meaning`和视频片段`videoUrl/segmentTitle`为规范字段；表单编辑和发布时按`label/title`、`url/title`字段是否存在取值，使主动清空不会被旧别名恢复。发布前，主视频表单只同步到首片段，片段编辑只同步到其目标索引；保留已测试的节点颜色/扩展字段、视频顺序/时间点/关联字段、图片、音频及明确列入用例的顶层扩展字段，发布时删除本机`localPreviewUrl`。这不代表所有未来或未知字段均已逐项验证。
- 离线测试覆盖管理员读取鉴权、`Cache-Control: no-store`、超过20条、只返回published、seed替换、真实草稿保留、会话未保存编辑阻断、历史缓存确认、服务器新增/更新、服务器缺失本地记录保留、pending与archived处理、失败/取消/持久化失败回滚，以及节点和视频实际表单入口经`publishCurrent`形成POST payload。字段往返结论仅限测试中明确断言的拆解节点、颜色、图片、音频、视频片段及既有扩展字段；未连接生产数据，未处理JSON文件并发写风险。

## 2026-09-29：v14当前工作区完整真实MySQL门禁通过（一次运行，已清理）

- 2026-09-29在MySQL 8.0.46、Docker Client/Server 29.6.2中创建全新的`pictographic-invitation-mysql-20260929-v14`容器，仅绑定`127.0.0.1:3309`，使用匿名MySQL数据卷、随机root测试密码及destructive gate `local-docker-invitation-only`。只执行一次`npm.cmd run test:invitation-mysql-integration`，没有重跑；输出为`invitation isolated MySQL integration tests passed`，退出码为0。
- v14是当前工作区最新版完整成功证据：覆盖随机临时数据库、migration/runtime随机临时用户、最小权限和runtime DDL拒绝、仓库001～011真实迁移链，以及正式`HTTP → service → 共享事务 → Identity/Entitlement/Invitation Store → MySQL`。业务场景覆盖JWT/receipt安全降级、A/B身份冲突整体回滚、邀请人手机号资格重检、missing-inviter、默认`REPEATABLE READ`下的确定性cross barrier与手机号资格locking/current read、phone race、same-openid、direct Store replay、邀请人100前五槽/rollback/第五与第六位竞争及奖励上限、208/210互邀，以及幂等、约束、并发和清理门禁。
- v7～v13继续作为历史失败及逐步修复记录保留；尤其v13总退出码仍为1，不能改写成成功。v14才是上述当前工作区代码的成功证据。
- 集成脚本随退出码0完成内部临时数据库、migration/runtime用户清理及健康检查；随后v14容器和匿名卷已删除，3309监听数量为0，测试环境变量已清除。Git仍为22个已跟踪修改、22个未跟踪文件，暂存区为空，`miniapp-uni`无修改。
- 尚未暂存、提交、推送或创建PR；011未执行到生产数据库，未连接生产数据库且未部署。小程序邀请页面/分享入口尚未接入，`SHARE_REWARD`实际发放仍未实现，本批只预留`REWARD_PENDING`。当前不是production-ready，必须完成最终独立复审后才能暂存。

## 2026-09-29：v13后续旧直连邀请人资格fixture一次性补齐（已清理，修复仅离线）

- v13隔离MySQL 8.0.46已实际通过正式HTTP全链、动态missing-inviter、确定性cross、phone race和same-openid场景，确认此前current/locking read与barrier修复在这些路径生效。随后旧直连并发重放断言在脚本第635行失败：FINAL数量为1，但`COUNT(DISTINCT reward_slot)`实际为0、预期为1；v13总退出码仍为1，不能写成整体通过或重跑后通过。
- 根因是该重放使用的邀请人110没有active手机号测试资格。一次性只读审计同时确认后续正向fixture还使用邀请人100执行前五槽、rollback和奖励上限，使用208/210执行双方`REWARD_PENDING`互邀；它们同样没有资格fixture。501/502已由前序正式注册真实获得手机号，508是故意删除的缺失邀请人，均不得重复或补写。
- 本轮只在正式HTTP、missing-inviter、cross、phone-race、same-openid及前置资格不足/约束场景完成后，旧直连正向奖励测试开始前，通过一个局部helper为100/110/208/210各插入一条独立active手机号绑定；每条使用唯一64位十六进制hash、合法masked值及严格affectedRows=1。随后单次分组查询严格确认四个用户各恰好一条active绑定。fixture不影响较早的`finalB`资格不足场景，不调用正式注册、不发`REGISTER_BONUS`、不创建邀请关系，也不放宽原重放、槽位、rollback或互邀断言。
- v13临时数据库、用户、容器、匿名卷、3309端口和测试变量均已清理。当前修复只有离线证据，未运行真实MySQL；下一次只能在独立复审放行后使用全新v14，不能把v13改写为通过。工作区未暂存、未迁移、未部署、非production-ready。

## 2026-09-29：cross邀请人手机号资格改为current read（仅离线，v13待独立复审）

- v12已通过正式HTTP全链和v11 missing-inviter修复，之后仍在旧cross fixture阶段退出1。后续并发审计发现：即使cross fixture补齐候选连续性，MySQL默认`REPEATABLE READ`下普通手机号资格SELECT仍可能沿用两笔事务在统一用户锁前建立的旧快照，使两边都得到`NO_REWARD/INVITER_PHONE_REGISTRATION_REQUIRED`；因此此前“一条pending、一条phone-required”的fixture断言尚未被真实MySQL证明。
- 正式Invitation Store现在只在已经持有邀请人统一`users`行锁、锁定邀请凭证和关系之后，以限定邀请人、`status='active'`、`LIMIT 2 FOR UPDATE`的current/locking read复核手机号资格，再决定是否扫描槽位。0条或多条仍写`FINAL + NO_REWARD/INVITER_PHONE_REGISTRATION_REQUIRED`且不扫槽；恰好一条才继续既有槽位规则。没有改变隔离级别、产品资格、奖励或迁移。
- cross真实MySQL fixture新增默认关闭且只能由显式测试依赖启用的锁前hook。两笔事务完成所有锁前普通读取后在同一个有界双向barrier会合，再同时竞争按BIGINT升序的统一用户锁；先完成者提交手机号后，等待者取得用户锁并通过locking read读取当前已提交资格。异常会abort barrier，原清理结构保持可达。
- 正式手机号绑定写入审计确认当前只有共享Identity Store注册路径，写入前要求统一用户锁；没有正式解绑/迁移写路由，也没有手机号绑定锁→用户锁的反向路径。本轮没有第二连接、跨邀请表locking join或011变化。当前只有离线证据，修复后的真实MySQL尚未运行；必须先独立复审，不能直接创建v13。工作区未暂存、未迁移、未部署、非production-ready。

## 2026-09-29：v12正式HTTP全链与missing-inviter已通过，后续旧并发fixture待一次性适配（已清理，修复仅离线）

- v12隔离MySQL 8.0.46已确认正式`HTTP → service → shared transaction → Identity/Entitlement/Invitation三个真实Store → MySQL`全链通过，v11的动态missing-inviter fixture修复也已通过。随后旧cross fixture因没有提供当前候选会话连续性字段而失败；完整只读审计同时发现phone-race缺少连续性且邀请人505/506没有手机号资格，same-openid则是全新openid创建竞争，天然没有可验证的既有候选会话用户。
- 本轮一次性只修测试fixture：cross为501/502补齐各自真实微信绑定的session user/openid，并按执行顺序无关规则断言两条FINAL中恰好一条`REWARD_PENDING`带槽、一条`NO_REWARD/INVITER_PHONE_REGISTRATION_REQUIRED`无槽；phone-race改用已完成手机号注册的501/502作为邀请人，为503/504补齐真实连续性并保留一成一败的身份竞争；same-openid移除全部邀请候选，只验证两次成功收敛到唯一微信、手机号与注册奖励，FINAL和槽均为0。
- 这三组均是旧直连fixture滞后，不是正式业务逻辑缺陷。本轮没有修改正式HTTP/service/事务、三个Store、迁移、权限或业务语义，也没有删除原有并发、回滚、幂等、约束和清理覆盖。v12整体退出码仍为1，不能作为通过证据。
- v12临时数据库、用户、容器、匿名卷、3309端口和测试环境变量均已清理。当前修复尚未运行MySQL，只具备离线证据；必须先通过独立复审，之后使用全新v13环境单次运行。工作区保持未暂存，未执行生产迁移、未部署、非production-ready。

## 2026-09-29：v11正式HTTP全链返回后旧直连fixture缺少连续性事实（已清理，修复仅离线）

- v11隔离MySQL 8.0.46已完成临时用户创建、Docker NAT精确host、严格`SHOW GRANTS`、runtime DDL拒绝及仓库001～011迁移；正式`HTTP → createApiHandler → JWT → invitation API → phone login → registration service → shared transaction → Identity/Entitlement/Invitation三个真实Store → MySQL`调用已经完整返回。
- 随后旧“三Store直连缺失邀请人”fixture只传`candidateReceipt`和`trustedCandidateSubject`，没有传当前共享事务要求的`candidateSessionUserId`与`candidateOpenid`，因此候选连续性按设计失败并安全降级，旧断言得到`null !== FINAL`。这是过期测试fixture，不是已证明的业务缺陷；v11退出码为1，不能记为通过。
- fixture现在动态插入一个真实用户及其同openid微信绑定，严格解析`affectedRows`与数据库`insertId`，再把该服务端事实作为候选会话连续性输入；不硬编码预期自增ID，不使用`Number()`，并保留缺失邀请人时`REGISTER_BONUS + FINAL + NO_REWARD/INVITER_NOT_FOUND`及零分享奖励的全部原断言。
- v11临时数据库、用户、容器、匿名卷、端口和测试环境变量均已清理。当前修复只运行离线门禁，尚未重新运行MySQL；独立复审通过后下一次必须使用全新v12。工作区保持未暂存，未执行生产迁移、未部署、非production-ready。

## 2026-09-28：v10正式HTTP→MySQL运行进入业务场景后因过期fixture违反七天CHECK停止（已清理，待全新v11）

- v10隔离MySQL 8.0.46已成功完成测试用户创建、最小权限核验、runtime DDL拒绝及仓库001～011迁移；正式`HTTP → service → Identity/Entitlement/Invitation三个真实Store → MySQL`调用链已经实际启动并执行多个场景，确认此前账号host修复有效。
- v10在构造过期分享凭证fixture时直接只修改`expires_at`，没有同步调整`created_at`，因此违反011的`chk_invitation_share_expiry`严格七天关系并停止。这是测试直接修改数据不完整，不是正式Invitation Store或业务路径写出了非法凭证；后续场景没有全部执行完成，v10不能记为通过。
- 两处过期凭证fixture现在共用同一条参数化UPDATE：以数据库`UTC_TIMESTAMP(3)`得到当前时间前1秒的`expires_at`，并在同一语句中把`created_at`设置为该值前严格7天；WHERE仍只按目标凭证id，affectedRows仍严格为1。mutation后查询确认凭证已过期且`expires_at = DATE_ADD(created_at, INTERVAL 7 DAY)`。
- v10临时数据库、用户、容器、匿名卷、端口和测试环境变量均已清理。修复后尚未重新运行MySQL，下一次必须使用全新v11；未改011、Store、业务语义、权限或正式配置，未部署、非production-ready。

## 2026-09-28：v9 Docker NAT账号host不匹配（已清理，修复后待全新v10）

- v9隔离MySQL 8.0.46已通过`CREATE USER`和严格`SHOW GRANTS`；migration/runtime两个用户均成功创建、授权并核验，确认v7与v8问题已关闭。migration user随后从宿主机经Docker NAT连接时，MySQL把来源识别为`172.17.0.1`，但v9只创建了`@127.0.0.1`账号，因此以`ER_ACCESS_DENIED_ERROR / 1045`失败。
- v9尚未开始执行001～011迁移，正式HTTP场景和业务断言也未运行。临时数据库、用户、容器、匿名卷、端口和测试环境变量均已清理；v9不能记为通过或复用。
- 当前测试基础设施在创建用户前通过现有root连接执行固定只读查询`SELECT SUBSTRING_INDEX(USER(), '@', -1) AS clientHost`，严格读取唯一row、唯一own data-property字符串，并用`node:net isIP()`及规范文本检查限制为IPv4 loopback或RFC1918地址。解析出的同一个精确host贯穿migration/runtime的CREATE、GRANT、SHOW GRANTS动态列、`mysql.user`残留检查和DROP；不创建`@%`或多个host版本。
- 数据库连接目标仍严格固定`127.0.0.1:3309`，destructive gate不变；它与MySQL服务端观察到的Docker NAT账号来源是两个独立概念。修复后尚未重新运行MySQL，下一次必须使用全新v10。未修改迁移或正式服务器配置，未部署、非production-ready。

## 2026-09-28：v8后首次独立复审——SHOW GRANTS row shape与异常边界收口（仅离线）

- v8后的首次独立复审发现两项测试门禁缺口：row只检查“恰好一个值”而没有核验mysql2实际动态列名`Grants for user@host`；直接读取`row[key]`还可能执行恶意getter，并让Proxy trap或accessor异常携带grant、账号、数据库、SQL或测试密码越过脱敏边界。
- 当前每行必须是非null对象且恰好一个own字符串key，逐字等于由已验证resource构造的`Grants for ${resource.name}@${resource.host}`；只通过`Object.getOwnPropertyDescriptor()`读取own data property，拒绝accessor、Symbol、额外/零字段、继承字段和异常值，不执行getter。
- 从rows结构、`Reflect.ownKeys()`、descriptor读取、字符串提取、grant解析到权限集合检查全部位于一个统一边界内。模块私有WeakMap品牌只识别内部白名单违规信号；任何未品牌异常或伪造同名code都会重建为无cause、无原始Error/message/stack/SQL/grant/账号/数据库的`INVITATION_MYSQL_GRANTS_INVALID / UNEXPECTED_VERIFICATION_FAILURE`。
- 修复后仍只有离线证据，尚未重新运行MySQL；下一次仍必须使用全新v9。独立复审通过前不得创建容器或暂存；未执行生产011、未部署、非production-ready。

## 2026-09-28：v8权限解析失败（已清理，修复后待全新v9）

- v8隔离MySQL 8.0.46已成功创建migration/runtime用户，确认v7将`CREATE USER`切换到mysql2 text protocol的修复有效。随后在`assertExactDatabaseGrants()`权限断言阶段以目标授权行计数`Expected 1, actual 0`失败；原因是旧解析器把查询用单引号account literal误当成`SHOW GRANTS`返回格式，而MySQL 8.0.46实际返回反引号账号，例如`GRANT USAGE ON *.* TO \`username\`@\`127.0.0.1\``。
- v8尚未执行001～011迁移、正式HTTP场景或业务断言；非系统数据库和测试用户残留均为0，容器、匿名卷、端口和测试环境变量已经清理。v8是失败证据，不能写成通过。
- 当前解析器严格接受一条反引号账号的`USAGE ON *.*`和一条精确目标schema的``ON `database`.*``授权，解码成对反引号后核验完整database/user/host。权限按逗号解析并大写为集合，拒绝空项、重复项、集合不全等、额外范围、全局/表级/列级实际权限、`ALL PRIVILEGES`、`PROCESS`、`WITH GRANT OPTION`、角色、代理、动态权限、未知子句、重复行及异常row shape；不依赖权限排列顺序。
- 错误只暴露稳定内部码、分类和安全计数，不回显完整grant、随机账号或查询。修复后的代码目前只完成离线验证，**尚未重新运行MySQL**；下一次必须使用全新的v9隔离环境。仍未执行生产011、未部署、非production-ready。

## 2026-09-28：v7首次正式HTTP→真实MySQL门禁失败（已清理，修复后由v8确认CREATE USER已关闭）

- v7在隔离MySQL 8.0.46中首次执行当前正式HTTP门禁时，停在创建migration user阶段：mysql2的`execute()`使用服务端prepared statement，而`CREATE USER ... IDENTIFIED BY ?`在该语法位置以`ER_PARSE_ERROR / 1064 / 42000`拒绝参数标记。此时尚未执行001～011迁移、正式HTTP场景或任何业务断言，v7不得记录为通过。
- v7失败后的临时数据库、测试用户、容器、匿名卷、端口和测试环境变量均已清理。当前代码把migration/runtime两类用户统一改为mysql2 text protocol的`query(sql, [password])`：账号字面量仍由固定前缀、随机十六进制后缀、严格校验和固定`127.0.0.1`受控构造，密码只通过values交给mysql2客户端转义，不拼入源码SQL。
- text query失败可能在驱动错误对象的`sql`或`sqlMessage`中携带格式化密码，因此`createUserResource()`只在内部使用原错误进行明确碰撞复核，对外重建仅含安全`code`、严格整数`errno`、合法`sqlState`和稳定内部码的错误；不保留原message、SQL、cause或格式化查询。`uncertain → created/collision`生命周期和不确定结果的精确清理语义不变。
- v7修复随后由全新v8确认migration/runtime用户均可成功创建，因此`CREATE USER` 1064已关闭；v8后续权限解析失败及当前状态见文档顶部。v7仍不得写成通过。

## 2026-09-28：正式HTTP→真实MySQL门禁结构补齐（v7运行前结构快照）

- 第三次独立复审确认方案A保守收口通过；其后定向复审发现的4个P2与2个P3仅位于正式HTTP→MySQL测试基础设施。本轮只扩充测试结构和文档，不改变已经通过复审的业务语义。
- `npm.cmd run test:invitation-mysql-integration`现会先执行脚本化的正式闭环：`createApiHandler → 正式JWT/session与两个邀请API → invitation registration service → 共享事务组合 → 真实Identity/Entitlement/Invitation Store → MySQL 8.0`。只替换微信`code2Session`和手机号换码外部HTTP；openid、手机号等事实由测试服务端code映射返回，请求体不能提供可信身份事实。
- 新结构覆盖正常新人邀请、同一用户重放、A/B身份冲突整事务回滚、JWT各类失败降级、receipt异常/主体不匹配、邀请人注册前失去手机号、自邀、过期凭证、邀请人缺失、非新人和第六位，并通过真实表断言手机号绑定、`REGISTER_BONUS`幂等键、FINAL/NO_REWARD/槽位及零`SHARE_REWARD`。原同手机号/同微信/第5与第6位竞争、回滚释放槽位、重试和有界barrier覆盖继续保留。
- 隔离门禁仍固定`127.0.0.1:3309`和`local-docker-invitation-only`。每轮随机数据库并拆分随机migration/runtime用户：migration用户仅有目标随机库的`SELECT/INSERT/UPDATE/DELETE/CREATE/ALTER/INDEX/REFERENCES`，runtime用户仅有`SELECT/INSERT/UPDATE/DELETE`且正式handler只能使用该用户；`SHOW GRANTS`拒绝全局权限、`ALL`、`PROCESS`、额外数据库和runtime DDL。
- 随机空库只为仓库没有迁移来源的`users`、`wechat_user_bindings`建立明确最小bootstrap，随后按顺序各执行一次仓库实际`001～011`；已删除复制007结构的手写ALTER。资源用`not_attempted/uncertain/created/collision`四态跟踪；不确定结果只清理预检确认原本不存在的精确随机名称，碰撞对象不删。pool、数据库、两个用户和root逐阶段best-effort清理，所有错误聚合且`root.end()`恰好一次。
- 正式HTTP适配器监督同步异常和Promise rejection，检测请求超时、未结束/重复结束响应，跟踪keep-alive socket并有界关闭。数据库COUNT/SUM/affectedRows/insertId/健康结果统一经过严格整数解析，拒绝null、布尔、空白、小数、指数、NaN、Infinity及不安全整数。
- 后续离线复审收口又加入handler Promise自身的有界截止时间，最终清理只等待有界监督包装而不等待原始pending Promise；监听器、socket和timer在关闭后清理。迁移目录实际清单必须与冻结001～011 manifest全等后才允许bootstrap或执行SQL。未来MySQL实跑会先用runtime用户尝试随机测试表DDL，只接受`ER_TABLEACCESS_DENIED_ERROR / 1142 / 42000`并由root确认表不存在，之后才进入正式HTTP正向场景。数据库、migration user、runtime user的CREATE已生效但返回`ECONNRESET`均有完整uncertain→精确检查1→DROP→检查0→健康检查→root.end离线闭环。
- 第三次复审最终收口将“handler已返回但未结束响应”和客户端timeout拆成独立测试：前者以deferred确认handler真实进入，再稳定断言`INVITATION_HTTP_RESPONSE_NOT_COMPLETED`；客户端timeout也先等待同一进入屏障。专项内连续执行6轮未结束响应和6轮主动`res.destroy()`。迁移枚举使用Dirent，目录中每一项必须是普通文件且匹配`^\d{3}_[a-z0-9_]+\.sql$`，任何README、系统文件、子目录或备份均在bootstrap前拒绝。正式MySQL场景显式冻结request/response/handler/close timeout为`3000/3000/5000/3000ms`，没有继承适配器默认值。
- 两份011仍逐字节一致，脚本执行前校验规范LF SHA-256 `9ce82a0c87d2bdad877c326aa6ef52d34983af648a78a49968447e2bd1d0eb1b`，并验证`INVITER_PHONE_REGISTRATION_REQUIRED`合法FINAL/NO_REWARD组合可写、带槽位的非法组合受CHECK拒绝；没有012或账户退役表。
- 本节只表示v7运行前的门禁结构已经补齐；随后v7在创建migration user阶段失败，详情以上一节为准。2026-09-26历史MySQL结果没有经过当前正式HTTP/service链，不能证明本版通过；未部署、未执行生产011、非production-ready。

## 2026-09-27：邀请注册正式服务端接入保守收口（离线完成，等待下一轮复审与当前工作区MySQL复跑）

- 关闭P2-1：`POST /api/auth/wechat-phone-login`仍只依赖本次有效`loginCode + phoneCode`完成手机号认证。`candidateReceipt`和Authorization只影响邀请资格；JWT缺失、过期、签名错误、非法sub或无法证明与本次微信主体连续，以及receipt格式错误、不存在、过期、撤销或主体不匹配，均降级为不可用邀请并继续同一手机号注册事务，不返回邀请导致的401/403。禁止字段仍由严格请求白名单直接拒绝。
- 空壳自动合并P2当前明确未关闭并已撤回正式路径：若本次微信绑定属于A而手机号属于B且`A !== B`，真实Identity Store稳定返回脱敏`IDENTITY_CONFLICT`，整个共享事务回滚；不移动微信绑定、不删除A、不搬运权益、不发`REGISTER_BONUS`、不写邀请FINAL或奖励槽。这是当前保守安全停点，不代表“新微信自动合并旧手机号”已经交付。
- 关闭P2-3：邀请Store在已经持有邀请人`users`行锁、完成凭证/关系锁后重查当前是否恰好一条active手机号绑定，再决定是否扫描槽位。无资格时新人身份与`REGISTER_BONUS`照常提交，关系写`FINAL + NO_REWARD`，`reward_slot=NULL`，原因为`INVITER_PHONE_REGISTRATION_REQUIRED`，不会扫描或占槽。仓库尚无正式解绑路由，测试用锁模型证明未来遵守同一用户锁纪律的解绑会与资格判定串行化。
- 关闭P3-1：当前冻结为单AppID数据契约，`wechat_user_bindings`并未保存或查询appId。AppID只来自服务端唯一配置并在prepared/config边界断言一致，绝不是数据库行级条件；openid只来自服务端绑定或本次`code2Session`。候选主体为`wechat-miniapp-v1:{appId UTF-8字节长度}:{appId}:{openid UTF-8字节长度}:{openid}`，两者均按1..128 UTF-8字节校验；0条、多条、空白或非法openid均拒绝，不接受客户端openid。
- 关闭P3-2：新增脚本化connection正式全链测试，实际经过`createApiHandler → createInvitationRegistrationService → completeInvitedPhoneRegistrationInTransaction → 真实identity/user-entitlement/invitation Store`。覆盖新人+30+FINAL+槽、A/B冲突整事务回滚且绑定不迁移、邀请人失去手机号、并发解绑串行化、JWT/receipt全部降级、自邀/邀请人缺失/非新人/第六位、回滚、脱敏和默认test hook关闭；没有替换上述正式模块。
- 两份未执行011同步新增`INVITER_PHONE_REGISTRATION_REQUIRED`并保持逐字节一致。当前规范LF SHA-256为`9ce82a0c87d2bdad877c326aa6ef52d34983af648a78a49968447e2bd1d0eb1b`；上一批历史规范LF哈希`b4bc751f1f21a6ea1b472b9ff3d7db883bd94545d737681d62d2afcb9f283f87`继续保留为PR #46基础层证据，不能证明当前语义。
- 该2026-09-27收口在当时仅有离线证据；后续v7隔离MySQL尝试停在创建migration user阶段，未执行001～011或业务场景，当前修复状态见文档顶部。011尚未执行，仍需全新v8和下一轮独立复审。后续独立批次建议命名为`user account retirement/write-guard protocol`；本批没有创建012、账户退役表或写门禁。未修改小程序、未部署；全部修改保持未暂存，不代表production-ready。

## 2026-09-26：邀请基础层v6隔离MySQL门禁通过（历史：已由PR #46合并）

- 本节是`2026-09-26 / v6`代码与脚本的历史快照，不覆盖`2026-09-28`新增的正式HTTP→service→MySQL调用链，不能作为当前版本的MySQL通过证据。

- v6验证对象是READY复用封闭用户范围P2修复后的`2026-09-26 / v6`版本快照：允许范围为`existingUserScope ∪ createdUserIds`，`lockedUserIds`只表达数据库实际锁定或本事务受控创建并锁定的用户。隔离环境为`pictographic-invitation-mysql-20260926-v6`，镜像和MySQL版本均为8.0.46，Docker Client/Server均为29.6.2，仅绑定`127.0.0.1:3309`，使用随机root测试密码、匿名MySQL卷及显式破坏性门禁`INVITATION_TEST_ALLOW_DESTRUCTIVE=local-docker-invitation-only`；未连接默认、远程或生产数据库。初始化期间前5次宿主机认证未就绪，第6次成功，不计为集成测试失败。
- 单次执行当日`v6`完整集成脚本通过：`V6_MYSQL_INTEGRATION_TEST_EXIT=0`、`V6_SINGLE_GATE_PASSED=True`；临时数据库及临时测试用户残留均为0，`POST_TEST_MYSQL_VERSION=8.0.46`、`POST_TEST_HEALTH_EXIT=0`。
- 随后连续执行5次压力复跑，`V6_ITERATION_1_EXIT`至`V6_ITERATION_5_EXIT`均为0；汇总为`V6_MYSQL_TEST_PASS_COUNT=5`、`V6_MYSQL_TEST_FAILURE_ITERATION=0`、`V6_MYSQL_TEST_FAILURE_EXIT=0`、`V6_ALL_FIVE_TESTS_PASSED=True`及`V6_MYSQL_STRESS_GATE_PASSED=True`。压力复跑后临时数据库及临时用户残留仍均为0，`POST_STRESS_MYSQL_VERSION=8.0.46`、`POST_STRESS_HEALTH_EXIT=0`。单次加连续5次共完整运行当日`v6`脚本6次。
- 每次完整脚本均执行真实identity/user-entitlement/invitation三Store缺失邀请人场景：先创建邀请人、分享凭证和候选关系，注册事务开始前删除邀请人users行；邀请人ID仍属于首次`existingUserScope`，首次`allowMissing`锁查询未把它加入`lockedUserIds`，后续invitation Store复用同一封闭范围不再误判扩展。新人手机号身份写入成功且`REGISTER_BONUS +30`恰好一份，关系形成`FINAL`，`reward_status=NO_REWARD`、`no_reward_reason=INVITER_NOT_FOUND`、`reward_slot=NULL`、邀请人奖励流水为0、`registrationAllowed=true`，整体事务正常commit。该隔离MySQL场景随完整脚本真实执行并通过6次，不是生产验证。
- 完整脚本继续覆盖phone/wechat强制双参与方竞争、事务锁范围及受控新用户创建、`REGISTER_BONUS`严格幂等、A↔B交叉邀请、同手机号和相同openid收敛、第5/6位奖励槽竞争、rollback释放槽位、自邀与非新人、7天与严格一年、迁移CHECK/唯一约束及best-effort数据库清理。barrier单方超时、主动abort和错误保留仍属于离线单元测试证据，没有声称在真实MySQL运行中故意触发timeout。
- v6隔离环境完成精确清理：`V6_CLEANUP_TARGET_VALID=True`、`V6_CONTAINER_STOP_EXIT=0`、`V6_CONTAINER_REMOVED=True`、`V6_ANONYMOUS_VOLUME_REMOVED=True`、`V6_PORT_3309_LISTENER_COUNT=0`、`V6_PORT_3309_RELEASED=True`、`V6_CLEANUP_CONFIRMED=True`；全部`INVITATION_TEST_*`变量及`TestPassword`已清除，清理操作未修改项目文件，暂存区保持为空。
- 事务探针不兼容、最小权限替代方案否决、真实1213反向锁序死锁及v2/v3/v4/v5证据均完整保留。v2/v3/v4是更早历史，v5是allowMissing范围复用修复前的历史成功证据，v6仅是`2026-09-26`当时版本的真实隔离MySQL证据。本轮已验证缺失邀请人不能阻止新人注册及其`REGISTER_BONUS`；当前等待新的独立复审，复审通过前不得暂存。
- 当前仍只是数据与服务端基础层：未接正式手机号登录路由，未新增正式邀请HTTP API，未修改小程序分享按钮、卡片或邀请落地页，未在生产真实发放`REGISTER_BONUS`或`SHARE_REWARD`，未执行生产迁移、连接生产数据库或部署；本次通过不代表production-ready，也不允许据此部署。

## 2026-09-26：邀请基础层READY缺失成员复用修复（已由v6验证）

- v5后的独立复审发现1个P2：首次统一用户锁使用`allowMissing:true`时，`existingUserScope`已经封闭了全部既有用户ID候选范围，但READY复用错误地只检查`lockedUserIds`，导致“候选关系预定位到邀请人、邀请人users行已不存在”的合法缺失成员被误报为`DATABASE_TRANSACTION_USER_LOCK_EXPANSION_FORBIDDEN`，从而可能回滚普通新人注册及其`REGISTER_BONUS`。
- 共享事务现在明确区分三个私有集合：`existingUserScope`记录首次调用封闭的全部既有用户候选（包括允许缺失但查询未找到者），`lockedUserIds`只记录真实查询锁定或本事务受控创建并锁定的用户，`createdUserIds`只记录本事务受控INSERT成功创建的新用户。READY复用是否扩大范围按`existingUserScope ∪ createdUserIds`判断，返回值仍只取`lockedUserIds`中的实际锁定子集。
- 范围内缺失ID在`allowMissing:true`时返回空或实际已锁子集，不会伪装成已锁，也不会追加`SELECT ... FOR UPDATE`；在`allowMissing:false`时稳定返回`DATABASE_TRANSACTION_USER_NOT_FOUND`而不是扩展错误。范围外ID仍固定返回`DATABASE_TRANSACTION_USER_LOCK_EXPANSION_FORBIDDEN`；UNINITIALIZED、INITIALIZING、FAILED和context失效的fail-closed行为保持不变，新用户创建后仍不能扩大既有用户范围。
- 离线测试新增直接状态机覆盖，并使用真实invitation Store组合验证：邀请人属于首次封闭范围但实际不存在时，新人受控创建、手机号身份写入和`REGISTER_BONUS +30`继续成功，邀请关系形成`FINAL + NO_REWARD`，`noRewardReason=INVITER_NOT_FOUND`、`reward_slot`不占用、`registrationAllowed=true`，事务正常提交。相同真实三Store场景随后已由v6单次及连续5次隔离MySQL运行验证。
- v2/v3/v4历史及此前失败记录全部保留；v5单次和连续5次通过仍是当时代码与脚本覆盖范围内的真实证据，但发生在后续P2修复之前，不能证明当前版本。`2026-09-26 / v6`验证结论见上一历史节，且不覆盖`2026-09-28`正式HTTP链。
- 当前仍只是数据与服务端基础层：未接正式手机号登录路由、邀请HTTP API、小程序分享按钮/卡片/落地页或生产奖励，未执行生产迁移、连接生产数据库或部署；不代表production-ready，也不允许据此部署。

## 2026-09-26：邀请基础层v5隔离MySQL门禁通过（历史：本轮P2修复前）

- 本节只记录`2026-09-26 / v5`快照，不覆盖`2026-09-28`正式HTTP链。

- v5验证对象是v4后续独立复审发现的两个P2完成修复后的当时代码：受控`users` INSERT必须在统一用户锁范围显式初始化并完成后执行；测试专用`twoPartyBarrier`具有有界超时、主动abort和异常释放能力。
- 隔离环境为`pictographic-invitation-mysql-20260926-v5`，镜像`mysql:8.0.46`，Docker Client/Server均为29.6.2，仅绑定`127.0.0.1:3309`，使用随机root测试密码、匿名MySQL数据卷及显式破坏性门禁`INVITATION_TEST_ALLOW_DESTRUCTIVE=local-docker-invitation-only`；未连接默认、远程或生产数据库。MySQL初始化期间前5次宿主机认证尚未就绪，第6次认证成功并确认`MYSQL_VERSION=8.0.46`；这些初始化等待不属于集成测试失败。
- 单次执行当日`v5`完整集成脚本通过：`V5_MYSQL_INTEGRATION_TEST_EXIT=0`、`V5_SINGLE_GATE_PASSED=True`；临时数据库及临时用户残留均为0，`POST_TEST_MYSQL_VERSION=8.0.46`、`POST_TEST_HEALTH_EXIT=0`。
- 随后对同一`2026-09-26 v5基础层快照`连续执行5次压力复跑，`V5_ITERATION_1_EXIT`至`V5_ITERATION_5_EXIT`均为0；汇总为`V5_MYSQL_TEST_PASS_COUNT=5`、`V5_MYSQL_TEST_FAILURE_ITERATION=0`、`V5_MYSQL_TEST_FAILURE_EXIT=0`、`V5_ALL_FIVE_TESTS_PASSED=True`及`V5_MYSQL_STRESS_GATE_PASSED=True`。复跑后临时数据库及临时用户残留仍均为0，`POST_STRESS_MYSQL_VERSION=8.0.46`、`POST_STRESS_HEALTH_EXIT=0`。该结果不覆盖2026-09-28正式HTTP→service→真实Store链。
- 单次预检加5次压力复跑共完整运行当前脚本6次；每次均覆盖真实迁移、identity/user-entitlement/invitation三Store组合、并发、幂等、数据库约束及best-effort清理。phone和wechat正常双参与方唯一键竞争屏障继续在真实MySQL路径执行。barrier单方超时、主动abort、cause及多错误保留等异常释放路径由离线单元测试验证，本轮没有声称在真实MySQL中故意触发barrier超时。
- 隔离环境最终完成精确清理：`V5_CLEANUP_TARGET_VALID=True`、`V5_CONTAINER_STOP_EXIT=0`、`V5_CONTAINER_REMOVED=True`、`V5_ANONYMOUS_VOLUME_REMOVED=True`、`V5_PORT_3309_LISTENER_COUNT=0`、`V5_PORT_3309_RELEASED=True`、`V5_CLEANUP_CONFIRMED=True`；全部`INVITATION_TEST_*`环境变量及`TestPassword`已清除，清理操作未修改项目文件，暂存区保持为空。
- v2/v3继续作为更早覆盖历史，v4继续作为当时两个P2修复前的历史成功证据；v5证明那两个P2修复后的当时版本通过隔离MySQL门禁。后续独立复审又发现READY复用缺失范围成员的新P2，因此v5现为本轮修复前的历史证据，当前状态见文档顶部。
- 当前仍只是数据与服务端基础层：尚未接入正式手机号登录路由或新增正式邀请HTTP API，尚未修改小程序分享按钮、分享卡片或邀请落地页，未在生产真实发放`REGISTER_BONUS`/`SHARE_REWARD`，未执行生产迁移、连接生产数据库或部署；本次通过不代表production-ready，也不允许据此部署。

## 2026-09-26：邀请基础层v4后续两个P2修复（已由v5验证）

- 最新独立复审没有P1，新增两个P2：受控`users` INSERT可以在统一用户锁范围尚未初始化时执行，破坏“预定位全部既有参与者→一次性按BIGINT升序锁定→再创建新用户”的顺序；MySQL集成脚本原`twoPartyBarrier`只有两方均抵达才释放，一方在hook前失败时会使另一方永久等待并阻断最终数据库清理。
- 共享事务私有状态现显式区分“锁范围从未初始化”“已初始化为空范围”“已初始化为非空范围”，并分别记录封闭的既有用户范围、实际已锁用户及事务内受控新建用户。`lockDatabaseUsersInTransaction()`首次调用即封闭范围；重复调用只能核验已经实际锁定的用户，不能追加新发现的既有用户。`requireDatabaseUsersLocked()`即使收到空列表也会拒绝未初始化状态。
- `insertDatabaseUserInTransaction()`在任何INSERT或`LAST_INSERT_ID()`查询前要求锁范围已初始化，否则稳定返回`DATABASE_USER_LOCK_SCOPE_REQUIRED`且不产生SQL或私有状态。显式`lockDatabaseUsersInTransaction(context, [])`后可创建全新用户；非空路径仍先按canonical BIGINT UNSIGNED升序锁定全部预定位既有参与者，随后受控INSERT、严格affectedRows/database insertId/同连接`LAST_INSERT_ID()`回读，成功后才把新用户加入已锁集合。失败、rollback及失效context均不保留状态。
- 测试屏障抽为独立`invitation-test-barrier.mjs`，只用于测试脚本，不进入生产请求路径。屏障具有短且有界的超时、主动abort、统一等待者拒绝、settled/aborted状态、定时器清理、第三方超额抵达拒绝，以及`INVITATION_TEST_BARRIER_TIMEOUT`/`INVITATION_TEST_BARRIER_ABORTED`稳定错误码；abort保留原始分支错误为cause和`originalError`。
- phone与wechat竞争的每个分支均在提前失败时主动abort对端，外层finally无条件abort未完成屏障并清除active hook；意外并发错误以`AggregateError`保留全部分支原因，既有最外层best-effort数据库清理仍可达。测试hook继续只有`enableTestHooks: true`时启用，正式默认路径不启用。
- 已增加离线测试覆盖未初始化空范围拒绝、INSERT/LAST_INSERT_ID零执行、显式空范围后创建、非空范围后创建、identity Store不可绕过、创建后禁止扩展、context失效，以及屏障正常释放、超时、abort/cause、重复abort、定时器清理、超额抵达、finally清理和原始/屏障双错误保留。
- v4单次预检及连续5次压力复跑仍是真实成功证据，但发生在本轮两个P2修复之前，现仅作为历史保留，不能证明修复后代码。两个P2修复版本随后已由v5单次预检及连续5次压力复跑验证，当前结论见文档顶部；仍须等待新的独立复审，复审通过前不得暂存。
- 当前仍只是数据与服务端基础层：尚未接入正式手机号登录编排或邀请HTTP API，尚未修改小程序邀请卡片、分享按钮或邀请落地页，未在生产发放`REGISTER_BONUS`/`SHARE_REWARD`，未执行生产迁移、连接生产数据库或部署；不代表production-ready，也不允许据此部署。

## 2026-09-26：邀请基础层v4隔离MySQL门禁通过（历史：本轮两个P2修复前）

- 本节只记录`2026-09-26 / v4`快照，不覆盖`2026-09-28`正式HTTP链。

- v4验证对象是当时已完成独立复审4个P2与3个P3修复的代码。隔离环境为`pictographic-invitation-mysql-20260926-v4`，镜像`mysql:8.0.46`，仅绑定`127.0.0.1:3309`，使用随机root测试密码、匿名MySQL数据卷及显式破坏性门禁`INVITATION_TEST_ALLOW_DESTRUCTIVE=local-docker-invitation-only`；未连接默认、远程或生产数据库。
- 单次执行`npm.cmd run test:invitation-mysql-integration`预检通过：`V4_MYSQL_INTEGRATION_TEST_EXIT=0`、`V4_SINGLE_GATE_PASSED=True`；临时数据库和临时用户残留均为0，测试后MySQL版本为8.0.46，健康检查退出码为0。
- 随后对同一当时版本连续执行5次压力复跑，`V4_ITERATION_1_EXIT`至`V4_ITERATION_5_EXIT`均为0；汇总为`V4_MYSQL_TEST_PASS_COUNT=5`、`V4_MYSQL_TEST_FAILURE_ITERATION=0`、`V4_MYSQL_TEST_FAILURE_EXIT=0`、`V4_ALL_FIVE_TESTS_PASSED=True`及`V4_MYSQL_STRESS_GATE_PASSED=True`。压力复跑后临时数据库和临时用户残留仍均为0，MySQL 8.0.46保持健康。
- 集成脚本内置、不依赖外部环境变量开关的`twoPartyBarrier`真实强制两类身份唯一键竞争。同手机号场景设置`activePhoneInsertBarrier = phoneInsertBarrier`，两个连接均在phone binding INSERT前抵达屏障，`phoneInsertBarrier.arrivals === 2`；一个请求成功，另一个稳定返回`IDENTITY_CONFLICT`且不泄漏`ER_DUP_ENTRY`，最终精确保留一条手机号绑定、一份`REGISTER_BONUS`、一条`FINAL`和一个奖励槽。相同新openid场景设置`activeWechatInsertBarrier = wechatInsertBarrier`，两个连接均在wechat binding INSERT前抵达屏障，`wechatInsertBarrier.arrivals === 2`；两请求均成功并收敛到同一user ID，最终精确保留一条微信绑定、一条手机号绑定、一份`REGISTER_BONUS`、一条`FINAL`和一个奖励槽。单次预检加连续5次完整运行使两类强制竞争场景各真实执行并通过6次，不能解释为普通串行收敛。
- 隔离环境最终完成精确清理：`V4_CLEANUP_TARGET_VALID=True`、`V4_CONTAINER_STOP_EXIT=0`、`V4_CONTAINER_REMOVED=True`、`V4_ANONYMOUS_VOLUME_REMOVED=True`、`V4_PORT_3309_LISTENER_COUNT=0`、`V4_PORT_3309_RELEASED=True`、`V4_CLEANUP_CONFIRMED=True`；所有`INVITATION_TEST_*`环境变量和`TestPassword`均已清除。
- v2连续5次通过与v3单次及连续5次通过继续作为更早版本和覆盖范围内的历史证据；v3发生在4个P2与3个P3修复之前。`2026-09-26 v4基础层快照`在当时通过真实MySQL，但后续复审发现本节未覆盖的锁范围初始化和无界barrier问题，因此当前状态已由文档顶部的新节取代。该结果不覆盖2026-09-28正式HTTP→service→真实Store链。
- 当前仍只是数据与服务端基础层：尚未接入正式手机号登录路由或新增正式邀请HTTP API，尚未修改小程序分享卡片、分享按钮或邀请落地页，未在生产发放`REGISTER_BONUS`/`SHARE_REWARD`，未执行生产迁移、连接生产数据库或部署；本次通过不代表production-ready，也不允许据此部署。

## 2026-09-26：邀请基础层最新复审4个P2与3个P3修复（已由v4验证）

- 当时的独立复审发现4个P2与3个P3：公开导出的新用户锁登记函数可伪造锁状态；`REGISTER_BONUS`严格回读仍使用归零型宽松整数转换；手机号/微信身份唯一键竞争耗尽时可能泄漏内部错误；011无生产DDL证据却修改既有权益流水时间列；用户ID缺少`BIGINT UNSIGNED`上界；release失败后连接所有权不明确；011的MODIFY还可能丢失005列属性。本节取代此前“锁状态完全不可伪造、异常历史已完全严格、当时MySQL门禁已覆盖当时代码”的结论。
- 删除任意ID登记接口。共享事务模块现在只提供受控`users` INSERT：列白名单禁止显式`id`，实际INSERT必须严格`affectedRows === 1`，用户ID只取数据库`insertId`，并由同一连接以`LAST_INSERT_ID()`锁定回读一致后才登记到私有锁集合。INSERT失败、伪造结果、任意既存ID、失效context或rollback后均不能登记；普通callback及其他Store无法直接修改锁集合。
- `REGISTER_BONUS`回放改为读取原始数据库事实并使用专用严格整数解析。NULL、空字符串、布尔、小数、非数字、指数文本、异常空白、负的非负字段、非安全number及越界值均以`IDEMPOTENCY_KEY_CONFLICT`失败；当前奖励、前序/最新余额、流水ID、快照余额/累计量、SUM与COUNT均严格校验，不修正或覆盖损坏历史。
- 手机号与微信openid已知唯一键竞争使用独立内部重试码，只在rollback完成后与死锁/锁等待共用最多3次总尝试；耗尽后由最外层转换为不含SQL、表名、约束名或`sqlMessage`的稳定`IDENTITY_CONFLICT`。未知或邀请/权益重复键不被身份逻辑误分类，也不自动重试。真实MySQL脚本新增默认关闭、仅显式测试启用的双参与方INSERT屏障，分别强制两个连接抵达手机号和微信绑定真实INSERT竞争点。
- 两份011已删除对既有`entitlement_transactions`的ALTER，保持为新增邀请基础表，不再触碰或丢失005的列COMMENT、NULL、DEFAULT等属性。`REGISTER_BONUS`继续使用005现有秒级`DATETIME`：同一事务connection取得`UTC_TIMESTAMP()`与MySQL严格一年，测试边界调整为少/多1秒；邀请新表自身继续使用`DATETIME(3)`，两种精度不作错误的跨精度相等比较。
- 所有本批用户ID入口按规范十进制及BigInt比较限制为1至`18446744073709551615`，拒绝0、负数、超上界、小数、指数、空白和非规范输入。release失败会立即quarantine并尽力destroy，绝不二次release或复用；`originalError`、`rollbackError`、`releaseError`与`destroyError`继续分离。
- 2026-09-26 v3单次预检和连续5次压力复跑全部通过仍是真实历史证据，但发生在本轮代码修改前；它不能证明删除ALTER、受控用户INSERT、严格数值回读、身份同步屏障和release隔离版本。上述4个P2与3个P3修复版本随后由v4单次预检及连续5次压力复跑验证；更晚发现的两个P2及该阶段待v5状态已由文档顶部的v5结果取代。
- 当前仍只是数据与服务端基础层：未接正式手机号登录路由或邀请HTTP API，未完成小程序邀请卡片、微信分享或邀请落地页，未执行生产011、生产奖励、生产连接或部署，不代表production-ready。

## 2026-09-26：邀请基础层v3隔离MySQL门禁通过（历史：本轮修改前）

- 本节只记录`2026-09-26 / v3`快照，不覆盖`2026-09-28`正式HTTP链。

- 在完成2026-09-25独立复审发现的4个P2与1个非阻塞P3修复后，用户重新创建全新的隔离容器`pictographic-invitation-mysql-20260926-v3`：镜像为MySQL 8.0.46，仅绑定`127.0.0.1:3309`，使用随机测试密码、匿名MySQL数据卷及显式破坏性门禁`INVITATION_TEST_ALLOW_DESTRUCTIVE=local-docker-invitation-only`。宿主机TCP认证在第4次等待尝试成功，确认`MYSQL_VERSION=8.0.46`、`HOST_AUTH_READY=True`、`HOST_AUTH_EXIT=0`；前三次连接失败仅发生在新容器初始化等待期，不属于集成测试失败。
- 当日`v3`先单次执行`npm.cmd run test:invitation-mysql-integration`预检并通过，`V3_MYSQL_INTEGRATION_TEST_EXIT=0`、`V3_SINGLE_GATE_PASSED=True`。随后对同一代码连续执行5次压力复跑，`V3_ITERATION_1_EXIT`至`V3_ITERATION_5_EXIT`均为0，汇总为`V3_MYSQL_TEST_PASS_COUNT=5`、`V3_MYSQL_TEST_FAILURE_ITERATION=0`、`V3_MYSQL_TEST_FAILURE_EXIT=0`、`V3_ALL_FIVE_TESTS_PASSED=True`及`V3_MYSQL_STRESS_GATE_PASSED=True`。
- 当时v3脚本使用真实identity Store、user-entitlement Store、invitation Store和共享事务组合编排，覆盖A↔B双连接交叉邀请完整注册、同手机号双连接并发收敛、注册奖励回放、数据库时间及一年、普通日期/闰年/当时时间边界、第5/6位竞争、rollback释放奖励槽、候选替换、数据库约束与best-effort清理。单次预检和5次压力复跑后，临时数据库及临时用户残留均为0，MySQL 8.0.46健康检查退出码均为0，暂存区为空；这是本轮修改前代码的历史通过证据，当前状态以上一节为准。
- 清理阶段第一次停止容器后，瞬时TCP检查曾得到`V3_PORT_3309_RELEASED=False`，但没有发现容器或卷残留。随后只读复核确认容器和匿名卷均不存在、3309端口TCP条目和监听器数量均为0、无监听状态为真，最终`V3_CLEANUP_CONFIRMED=True`；测试host、port、user、password及破坏性门禁环境变量也全部不存在。该瞬时结果不是遗留故障，容器、卷、端口和环境变量最终均已清理。
- v2连续5次通过继续作为当时脚本覆盖范围内的真实历史证据保留；后续独立复审确认其未覆盖真实identity＋entitlement＋invitation完整组合。该缺口及当时4个P2/1个P3修复曾由v3单次预检和连续5次压力复跑验证；本轮更晚的复审又发现新问题，因此当前结论以上一节为准。
- 当前批次仍仅为数据与服务端基础层：未接正式手机号登录路由或邀请HTTP API，未完成小程序邀请卡片、微信分享或邀请落地页，未在生产发放`REGISTER_BONUS`/`SHARE_REWARD`，未执行生产011、连接生产数据库或部署；本次通过不表示production-ready或允许部署。

## 2026-09-25：邀请基础层完整组合并发与注册奖励严格事实修复（历史：当时等待真实MySQL复跑）

- 最新独立复审确认4个P2与1个非阻塞P3：完整组合在identity阶段先持有单个用户、同手机号唯一键竞争未能整事务收敛、`REGISTER_BONUS`回放事实过宽、注册奖励使用应用时间且闰年一年语义错误，以及release失败误用`rollbackError`字段。2026-09-24“5个P2已全部修复”“REGISTER_BONUS严格幂等”“完整共享锁序已统一”等结论因此撤回，由本节取代。
- 组合事务现在先以非锁定查询定位微信绑定用户、手机号绑定用户和邀请人，再由共享context一次性按BIGINT数值升序锁定全部已知用户；context私有记录锁集合并禁止后续扩张。身份写入前重新读取绑定事实并核验参与者仍在锁集合内，新增用户由身份Store在同一不可伪造context中登记；邀请Store复用该锁集合，不再在身份写入后重新构造另一套用户锁序。
- 手机号绑定仅在错误明确命中`user_phone_bindings.uk_user_phone_bindings_phone_hash`时转换为`IDENTITY_PHONE_BINDING_CONCURRENT_CONFLICT`。测试用顶层组合入口只在整个事务rollback后重放，从参与者非锁定预解析开始重新读取；它与死锁/锁等待共用最多3次总尝试。其他`ER_DUP_ENTRY`不分类、不重试、不吞掉；每次失败context永久失效。
- `REGISTER_BONUS`改为先锁定权益快照，再严格核验用户、类型、30次、source/sourceId、operator、幂等键、历史自身的一年有效期、前序流水余额、最新流水与快照链接及余额，并核对快照累计发放量与全部额度发放流水之和。任一事实不一致固定返回`IDEMPOTENCY_KEY_CONFLICT`，不返回幂等成功，也不追加或覆盖奖励。
- 当时方案让注册奖励由同一事务connection执行`UTC_TIMESTAMP(3)` / `DATE_ADD(..., INTERVAL 1 YEAR)`并由011把既有流水列提升为`DATETIME(3)`；本轮复审确认该ALTER缺少生产DDL证据，已撤销并改为遵循005秒级DATETIME，现行规则见2026-09-26最新节。
- release失败现使用独立`releaseError`字段；`originalError`、`rollbackError`、`releaseError`与`destroyError`保持可区分，既有rollback失败destroy/quarantine行为不变。
- 当时隔离MySQL脚本新增两类真实三Store完整组合：已有微信空壳A↔B交叉邀请并发注册，以及两个微信身份并发首次绑定同一手机号，并覆盖当时采用的毫秒边界；本轮已按005实际schema改为秒级边界，并新增可证明真实唯一键竞争的测试同步屏障。
- 2026-09-24 v2连续5次通过仍是真实历史证据，但当时脚本没有覆盖真实identity＋entitlement＋invitation完整组合，不能作为2026-09-25修复的验证证据。当时隔离容器已清理且只完成离线测试，因此该阶段记录为等待复跑；后续`2026-09-26 v3基础层快照`实跑结果见对应记录。该结果不覆盖2026-09-28正式HTTP→service→真实Store链。
- 本批仍只是数据与服务端基础层：未接正式手机号登录路由、邀请HTTP API、小程序邀请卡片、微信分享能力或落地页，未在生产发放`REGISTER_BONUS`/`SHARE_REWARD`，未执行生产011、连接生产数据库或部署。

## 2026-09-24：邀请基础层首轮复审定向修复（等待再次独立复审）

- 最终独立复审新增5个P2和1个P3：原邀请私有事务品牌无法组合身份与权益、同connection可重入、rollback失败会掩盖原错且未隔离连接、密钥隔离与周期重复检测不足、文档锁顺序陈旧，以及MySQL finally清理非逐层best-effort。当时按该范围记录为已修复；2026-09-25后续复审发现完整组合锁序和注册奖励事实仍不充分，当前结论以上一节为准。
- 新增共享 `database-transaction-context`：身份、权益、邀请共同接受同一不可伪造且按尝试失效的context；同connection嵌套/并发在begin前分别以稳定busy错误拒绝，rollback失败保留originalError与rollbackError、优先destroy并永久quarantine。仅死锁和锁等待超时最多3次整事务重放，pool所有权入口不会release被隔离连接。
- 身份侧当时新增事务内手机号身份解析/绑定，权益侧新增事务内`REGISTER_BONUS`入口和集合mock组合测试；后续复审证明这尚不足以构成严格幂等或真实三Store完整锁序，已由2026-09-25修复补齐。本批始终未接入正式HTTP路由。
- 首轮复审结论不通过，共 1 个 P1、5 个 P2、2 个 P3。修复增加服务端可信候选主体摘要、`SUPERSEDED` 历史候选和当前候选生成列唯一键；当时曾按A→B设想设计旧A receipt的`CANDIDATE_SUPERSEDED`语义，但自动合并现已撤回，当前A/B不同时直接`IDENTITY_CONFLICT`并整事务回滚。
- 新建候选不接受调用方receipt；恢复必须命中同一可信主体的已存在receipt。最终预留先非锁定定位参与者，再按BIGINT数值升序一次锁定新人和邀请人用户行，使不同receipt的串行或并发重放收敛到同一invitation id，重复键仅作回读兜底。
- 第一次在用户隔离 Docker 的 MySQL 8.0.46（仅 `127.0.0.1:3309`）实跑时，`@@session.in_transaction` 因该版本不支持而以 `ER_UNKNOWN_SYSTEM_VARIABLE` 失败。继续验证发现，`performance_schema.events_transactions_current` 需要额外全局读取权限，`information_schema.innodb_trx` 需要 `PROCESS` 权限，因此两种替代方案均被否决，没有给生产业务账号增加这些权限。
- 事务入口现统一为共享 `withDatabaseTransaction(connection, callback)`：入口负责 begin/commit/rollback、排他、隔离和有界重试，共享模块私有品牌绑定活动context与唯一底层连接，callback每次尝试结束后永久失效；身份、权益和邀请一致性函数只接受该context。业务时间仍由同一连接执行 `SELECT UTC_TIMESTAMP(3) AS database_now` 获取。
- 第二次真实 MySQL 运行已进入第5/6位双连接竞争场景，并以 `ER_LOCK_DEADLOCK` / 1213失败。InnoDB死锁报告确认一条事务持有候选关系主键锁后等待分享凭证，另一条事务持有分享凭证锁后在奖励槽扫描中等待候选关系，根因为reserve的跨表锁定JOIN形成“关系→凭证”，与capture/reward路径的“凭证→关系”反向。
- 已移除reserve的锁定JOIN：先非锁定定位稳定主键，再用BigInt语义按升序一次锁定新人和邀请人用户行，随后按“分享凭证主键→注册关系主键”锁定并重新核验receipt、主体、凭证、邀请人、关系状态、撤销和期限事实，最后扫描槽位。事务入口仅对死锁和锁等待超时做最多3次完整重放，每次rollback后销毁旧上下文并创建新上下文；callback契约限定为可回滚数据库操作。
- 两类邀请密钥新增拒绝复用sandbox/production虚拟支付AppKey；凭证执行32字节解码和逐字canonical重编码校验。迁移强制奖励到期日恰为发放日加一年，并按状态约束当前补偿调度字段。
- 上一版第三轮真实验证曾由用户在 Windows Docker Desktop 的临时容器 `pictographic-invitation-mysql-20260924` 中完成：MySQL 8.0.46仅绑定 `127.0.0.1:3309`，连续5次执行 `npm.cmd run test:invitation-mysql-integration` 均以退出码0通过，随机测试数据库和临时测试用户残留均为0。该结果作为最终P2/P3修复前的历史证据保留。
- 完成共享事务组合、connection重入拒绝、rollback失败隔离、密钥检查和best-effort清理等最终5个P2与1个P3修复后，用户重新创建全新的隔离容器 `pictographic-invitation-mysql-20260924-v2`（`mysql:8.0.46`、仅绑定 `127.0.0.1:3309`、随机测试密码、匿名数据卷，并设置 `INVITATION_TEST_ALLOW_DESTRUCTIVE=local-docker-invitation-only`）。容器初始化期间 `mysqladmin` 曾短暂返回ready，但首次宿主机TCP验证遇到 `PROTOCOL_CONNECTION_LOST`；等待初始化完成后第一次重试即成功，确认 `MYSQL_VERSION=8.0.46` 且回环绑定与端口检查通过。
- 当时代码随后连续5次执行 `npm.cmd run test:invitation-mysql-integration`，`ITERATION_1_EXIT` 至 `ITERATION_5_EXIT` 均为0；汇总为 `MYSQL_TEST_PASS_COUNT=5`、`MYSQL_TEST_FAILURE_ITERATION=0`、`MYSQL_TEST_FAILURE_EXIT=0`、`ALL_FIVE_MYSQL_TESTS_PASSED=True`、`MYSQL_STRESS_GATE_PASSED=True`。测试后数据库和用户残留均为0且MySQL健康；但后续复审确认当时脚本未覆盖真实三Store完整组合，因此只保留为当时覆盖范围内的历史通过证据。
- 隔离环境已按精确目标清理：`CLEANUP_TARGET_VALID=True`、`CONTAINER_STOP_EXIT=0`、`CONTAINER_REMOVED=True`、`ANONYMOUS_VOLUME_REMOVED=True`、`PORT_3309_RELEASED=True`；测试host、port、user、password及破坏性门禁环境变量均确认不存在，暂存区为空。未连接生产数据库，也未执行生产迁移。该证据仅覆盖“数据与服务端基础层”，不表示production-ready、允许部署或保证未来绝不出现其他死锁。

## 2026-09-23：邀请奖励批次1——数据与服务端基础层（等待独立复审）

- 开发基线为 `a52ab14cf65ef538ae40f2326f2d2754cbf22ef4`，分支为 `feature/invitation-data-foundation`；开始时 HEAD、`master`、`origin/master` 三者一致且工作区干净。
- 新增双目录逐字节一致的 011 迁移。`invitation_share_credentials` 保存邀请人、稳定 credential id、token HMAC 摘要/密钥版本、7 天到期和撤销审计；`invitation_registration_relations` 保存稳定 invitation id、candidateReceipt HMAC 摘要/密钥版本、候选/最终关系、新人唯一约束、资格与奖励状态、1..5 奖励槽、补偿字段和权益流水引用。
- bearer credential 使用 `ivt1.` / `icr1.` 加 32 字节密码学安全随机数的 base64url 编码。`INVITATION_TOKEN_HMAC_SECRET` 与 `INVITATION_CANDIDATE_HMAC_SECRET` 分别计算带命名空间的 HMAC-SHA-256；两者至少 32 字节、彼此不同，并拒绝复用 JWT、手机号、活动手机号、管理员、兑换码、购书订单或微信密钥。明文只在创建时返回一次，数据库、公共查询结果和日志均不保存。
- store 的所有一致性写入函数都要求调用者传入共享事务模块创建的受控context；context只代理同一底层connection的 `execute`/受控 `query`，业务store不二次取连接，也不执行HTTP。有效token行与候选关系均使用 `FOR UPDATE`；无效、篡改、过期或撤销token在候选写入前失败，因此不会覆盖已有有效候选。
- 最终预留的真实顺序为：非锁定关系定位；新人和邀请人 `users` 行按BIGINT数值升序一次性 `FOR UPDATE`；用户锁保护下快速回读已有FINAL（此时尚未锁关系行）；分享凭证主键 `FOR UPDATE`；当前邀请关系主键 `FOR UPDATE`；锁后复核全部安全事实；再次锁定回读FINAL；扫描奖励槽；最后写 `FINAL + REWARD_PENDING` 或 `FINAL + NO_REWARD`。不存在“先候选关系、后邀请人用户行”的旧顺序，不使用跨表 `JOIN ... FOR UPDATE`。
- 新增迁移静态测试、凭证与 store 纯单元测试，以及只允许 `127.0.0.1:3309`、随机 `invitation_test_*` 数据库、显式破坏性确认且保证清理的 MySQL 集成脚本。实际测试结果在本批最终报告记录。
- `npm.cmd run test:invitation-foundation` 与完整 `npm.cmd run check:server` 均以退出码 0 通过。在2026-09-23初始开发阶段，当时的 Codex Windows 环境找不到 `docker` 命令，因此该阶段隔离 MySQL 脚本仅完成语法检查；后续真实运行、两次失败证据及最终五次通过结果见上方2026-09-24记录。
- 未修改正式手机号登录路由，未接入正式权益发放流程，也未修改小程序、虚拟支付或生产补偿任务；未连接生产数据库、服务器或微信，未执行迁移、真实支付或部署。
- v2五次真实MySQL通过及完整清理仍作为当时脚本的历史证据；它不覆盖2026-09-25新增的真实三Store完整组合和严格注册奖励校验。该缺口曾由`2026-09-26 / v3`快照验证，但同样不覆盖`2026-09-28`正式HTTP链；本批仍只实现数据与服务端基础层，后续功能边界不变。

## 2026-09-23：邀请新用户注册成功得30次——规则文档修订（等待独立复审）

- 当前分支为 `feature/invitation-share-reward`，修订前 HEAD 为 `5e50fe073bdf20010681b6803381623de1221151`，工作区干净。本阶段只修订产品、架构和状态文档。
- 权威新人定义改为“手机号首次完成手机号快捷注册”。普通微信登录和手机号快捷注册是不同业务事实；已经存在但只有微信绑定、从未完成手机号注册的同一用户仍可能是邀请新人。若微信绑定用户与既有手机号用户不是同一用户，当前保守返回`IDENTITY_CONFLICT`，不执行自动合并。
- 功能名称统一为“邀请新用户注册成功得30次”。有效新人继续获得一年有效 `REGISTER_BONUS +30`，邀请人获得在原余额上增加的一年有效 `SHARE_REWARD +30`；最多成功奖励 5 次、累计 150 次。第 6 位及之后的新用户仍可正常注册并领取自己的新人权益。
- 最后一次有效邀请在注册前生效；无效、撤销或过期邀请不覆盖仍有效候选。拒绝手机号授权不锁定最终关系；手机号注册成功后永久锁定，不得补录、更换或覆盖。自邀不奖励邀请人，但不阻止正常登录或符合条件的普通新人权益。
- 推荐技术边界保持为“邀请分享凭证表 + 邀请注册关系表”两张表，以及“关系和上限预留 → 待发奖励 → 原子权益发放 → 失败补偿”的两阶段幂等状态机。邀请 token 和 `candidateReceipt` 都按 bearer credential 处理，必须高熵生成、摘要存储并使用不与其他业务复用的独立密钥。
- 页面状态修正为：会员购买和本机购买记录已经实现；邀请卡片、邀请进度、邀请落地页和活动规则页仍未实现。正式页面顺序和文案已写入 `docs/CONTENT_ACCESS_POLICY.md`。
- 2026-07-21/2026-08-28 ADR原始正文和旧示例保留历史语境；新增 2026-09-23 决策记录明确覆盖旧新人定义。“奖励 +5”和“分享奖励 10 次、三个月有效”均不得作为当前实现规则。
- 第一批开发前仍须核对身份 store、权益 store 的连接池与事务连接复用方式；本轮未执行该开发，也未连接数据库、服务器或微信接口。
- 本轮明确禁止并未执行：创建 011、修改业务代码/小程序/测试/`package.json`、暂存、提交、推送、PR、迁移或部署。

## 2026-09-04：批次9订单发现与跨设备恢复（等待独立审查）

- 基线a08363ebf1a2e8f3cc379fcac55c9c98dc945494；分支feature/virtual-payment-order-recovery。只增加发现入口，不改变批次1～8支付/对账/权益/发货状态语义，不增加依赖或migration。
- GET /api/user/virtual-payment/orders/recovery，唯一可选query为cursor=orderNo；拒绝未知参数、重复/空/非法cursor。JWT用户取鉴权结果，沿用支付启用和sandbox测试用户门禁，仅查询sandbox/wechat_env=1。成功和错误均no-store/no-cache。
- 正式Store只SELECT订单表的id/user_id/environment/wechat_env及7个摘要字段；归属、时间和三维状态关系逐行校验。无FOR UPDATE、不读事件或attempt/query、不调用微信或任何写操作。返回白名单：orderNo/clientRequestId/paymentStatus/entitlementStatus/deliveryStatus/createdAt/updatedAt；顶层orders/nextCursor，由Route增加ok:true。
- 筛选payment不为closed/failed且delivery不为delivered，合法状态下覆盖initializing/pending/confirming、paid未granted（包括entitlement failed）、granted发货未完成及manual_review。发现只是提示和恢复索引，实际恢复仍从单笔GET开始；无法自动推进的状态只显示安全处理中提示。
- 每页20条，SQL最多21条，created_at DESC/id DESC；下一页cursor为第20条orderNo，锚点按用户和sandbox读取且不受恢复状态筛选影响。完成后的锚点仍可翻页，不返回数据库内部ID。
- Client严格校验完整字段集合、每页数量、ID格式与唯一性、三维状态关系、规范ISO时间/顺序、nextCursor类型及页尾关系；拒绝额外字段。发现记录强制mayHaveInvoked=true，当前用户/环境/后端决定storage归属。复用原全集归并算法，完整规范集合一次写回并读回确认；读回失败尝试恢复原记录，不继续操作。持续物理存储故障不能由应用保证写入成功，始终安全报错。
- 页面首次进入仅发现第一页，与购买/查询共享原操作锁和epoch；不自动启动单笔GET、reconcile、entitlement或delivery。更多页由用户点击加载更多；失败保留本地记录并提供重试，失败或分页未完成时另购继续显示双单风险警告。退出、换账号/后端、旧epoch及旧finally不能写回或释放新操作锁。
- 离线证据：Store/Service/Route专项、三份小程序专项、check:miniapp、check:server:delivery通过；原批次8重复记录/响应契约/生命周期回归通过。空storage发现pending、paid未granted、granted待发货、manual_review后两次恢复查询，旧订单支付调用均为0；明确另购只调用新订单支付。覆盖保存/读回失败、双向冲突、空页、分页、身份变化和迟到结果。
- 真实MySQL 8.0.46/127.0.0.1:3308：正式Store订单集成及新增发现验收两次通过。40笔可恢复记录两页无重复/遗漏，同created_at以id稳定排序，游标变delivered后继续分页；用户/环境/状态隔离通过。EXPLAIN：type=ref，key=idx_virtual_payment_orders_user_created，rows=45，Extra=Using where; Backward index scan。没有为优化器新增索引或migration。
- 清理：随机virtual_payment_order_test数据库已由套件验证删除；本轮容器及volume codex-vp9-recovery-b891已移除，3308无监听。两个旧容器保持原退出状态，未操作。只创建、清理隔离测试资源，未连接生产数据库。
- 三个既有问题单独复跑仍失败且未修：会员525行LF/CRLF、Word API466行Object.keys(undefined/null)、购书福利preflight120行CRLF。JS/MJS、Vue script和package解析、git diff --check通过。
- 未执行HBuilderX完整构建、微信开发者工具预览或真机sandbox；这些仍是上线前验收项，不用离线测试替代。未调用真实微信、部署、生产migration、暂存、提交、推送或合并；等待独立审查。

### 2026-07-21: Phase 2.3 entitlement business rules planning

Decision:
- Phase 2.3 user entitlement business rules are now documented before implementation.
- Entitlement types are defined as registration bonus quota, monthly membership, and operational grants such as Taobao book purchase membership, share rewards, and admin grants.
- Registration bonus defaults to 30 complete-content accesses, with configurable expiry and no permanent unlock.
- Monthly membership allows unlimited complete-content access during the active period, does not consume ordinary quota, and does not create permanent unlocks.
- Complete-content access continues to use the Learning Object Access Model: active root Learning Object entries require entitlement checks, internal `decompose` expansion does not repeat deduction, and `related` / `recommend` navigation to a new Learning Object requires a new check.
- Quota deduction must be completed by the server; the mini program must not calculate remaining quota or membership validity locally.
- Insufficient quota should lead to a locked-content state with membership and free-quota acquisition entries.
- Taobao book purchase membership is planned as a manual customer-service and admin-grant flow with operation records.
- Backend entitlement management requirements now include querying current entitlements, viewing entitlement transactions, granting membership, granting quota, and recording operation notes.

Touched files:
- `docs/adr/0021-user-entitlement-business-rules.md`
- `docs/modules/user-data/phase-2.3-entitlement-business-plan.md`
- `Documentation.md`

### 2026-07-21: Phase 2.3 entitlement learning object access model

Decision:
- User entitlement checks are based on the user's active root Learning Object, not on simple page visits or visible page hierarchy.
- A Learning Object is any independently searchable and enterable learning unit, such as a word, root, letter decomposition, or future teaching content.
- Entering a root Learning Object through search or an equivalent active entry consumes entitlement quota for non-member users.
- Expanding decomposition content inside the current root Learning Object does not consume additional quota.
- Clicking related or recommended content enters a new Learning Object and must trigger a new server-side entitlement check.
- The entitlement model does not use permanent unlock records such as `user_unlocked_words` or `word_unlock_records`.
- Active membership allows complete-content access without quota deduction, but does not permanently unlock previously viewed Learning Objects.
- Future implementation should use Learning Object + Relation concepts, not hardcoded `word_id` rules, special cases such as `apple/pl/p`, or page-path checks.

Touched files:
- `docs/adr/0019-user-entitlement-architecture.md`
- `docs/modules/user-data/phase-2.3-user-entitlement-plan.md`
- `Documentation.md`

### 2026-07-21: production JWT_SECRET fail-closed guard

Decision:
- User session JWT signing now fails closed in production when `JWT_SECRET` is missing or empty.
- `NODE_ENV=production` requires a private, stable `JWT_SECRET` before the API starts listening.
- Development can still omit `JWT_SECRET`; the server uses a process-local temporary secret for local testing, so development tokens are intentionally invalid after process restart.
- `startServer()` validates user auth configuration during startup, before opening the HTTP port.
- `check:production` now includes a user JWT auth guard check in addition to the existing Admin API Token guard.
- PM2 deployment must pass `NODE_ENV=production` and `JWT_SECRET` through the process environment. `pm2 describe <process-name>` should be used to confirm the effective environment after restart.

Touched files:
- `server/auth.mjs`
- `server/index.mjs`
- `scripts/check-production-ready.mjs`
- `.env.example`
- `server/README.md`
- `security/SECURITY_HARDENING_LOG_2026-07-08.md`
- `Documentation.md`

### 2026-07-21: Phase 2.3 learning data architecture planning

Decision:
- Phase 2.3 is defined as learning data foundation work, not a user-facing report or dashboard feature.
- Future account-level learning data should use a layered model: behavior events -> statistical aggregation -> user state.
- `user_recent_words` remains a recent-list table only and must not be reused for learning counts, mastery, reports, quota, entitlement, or video progress.
- `user_favorites` remains a favorites asset table only and must not represent learning completion or mastery.
- Local `pictographic:userState.searchCount` and `pictographic:userState.streakDays` remain device-local lightweight state and must not be directly promoted to trusted account statistics.
- Future video learning progress should use a dedicated user progress model; word content `videoSegment` / `videoClips` remains content configuration.
- Phase 2.3 planning currently excludes Mine page statistics, learning reports, streak display, rankings, membership entitlement statistics, AI recommendations, and complex BI.

Touched files:
- `docs/adr/0018-learning-data-architecture.md`
- `docs/modules/user-data/phase-2.3-learning-data-plan.md`
- `Documentation.md`

### 2026-07-20: Phase 2.2 user recent words cloud integration

Decision:
- Logged-in users now record recent learning through `POST /api/user/recent-words` with `Authorization: Bearer <user token>`.
- Logged-in recent learning is displayed from `GET /api/user/recent-words`.
- Unauthenticated users continue to use local `pictographic:userState.recentWordIds`.
- Guest recent words are not imported, merged, or associated with a login account.
- Logged-in recent words are not written back to local `recentWordIds`, avoiding account history leakage after logout.
- `user_recent_words` stores recent-list state only: one row per `user_id + word_id`, with `viewed_at` updated on repeated views.
- `user_recent_words` is not a behavior event log, learning report table, or quota/entitlement source.

Touched files:
- `miniapp-uni/word-app1/common/user-recent-words-api-client.js`
- `miniapp-uni/word-app1/common/user-store.js`
- `miniapp-uni/word-app1/pages/word-detail/index.vue`
- `miniapp-uni/word-app1/pages/index/index.vue`
- `miniapp-uni/word-app1/pages/mine/index.vue`
- `docs/adr/0017-user-recent-words-cloud-storage.md`
- `docs/modules/user-data/user-recent-words-cloud-plan.md`

### 2026-07-20: Phase 2.1 user favorites cloud integration

Decision:
- Mini program favorites are now account-owned learning data.
- Logged-in users read and write favorites through `GET /api/user/favorites`, `POST /api/user/favorites`, and `DELETE /api/user/favorites/:wordId` with `Authorization: Bearer <user token>`.
- Logged-in favorites are stored by the server in `user_favorites` through `users.id`.
- Unauthenticated users do not create new favorite records. Tapping the favorite button shows “收藏功能需要登录学习账号” and sends the user to the existing Mine page login flow.
- Existing local `pictographic:userState.favoriteWordIds` is not imported, merged, or associated with a login account.
- The Mine page shows cloud favorites only for logged-in users; logged-out users do not see old local favorite history.

Touched files:
- `miniapp-uni/word-app1/common/user-favorites-api-client.js`
- `miniapp-uni/word-app1/pages/word-detail/index.vue`
- `miniapp-uni/word-app1/pages/mine/index.vue`
- `docs/adr/0016-user-favorites-cloud-storage.md`
- `docs/modules/user-data/user-favorites-cloud-plan.md`

### 2026-06-23: explicit public illustration projection

Decision:
- Public word responses now pass through `normalizePublicWord()` in `server/word-store.mjs`.
- Search, detail, and homepage featured responses explicitly include a cleaned `illustrationImage` for published words.
- Existing `words.json` records are cleaned at read time: only production HTTPS image URLs survive; HTTP, localhost, loopback, blob, data, and mock URLs become an empty image object.
- Published status filtering and all non-image word fields remain unchanged.

### 2026-06-23: production API moved to apex domain

Decision:
- Change the production mini program API base from the former admin subdomain to `https://baxiaota.com`.
- Keep all public endpoint paths unchanged: `/api/homepage/featured-word`, `/api/words`, and `/api/words/:id`.
- Keep the production admin portal on same-origin relative `/api/...` requests. Development-only API overrides and Admin Token handling remain unchanged.
- Published filtering, homepage featured-word resolution, and request timeout/error handling remain unchanged.

### 2026-06-23: optional word illustration image

Decision:
- Add optional `illustrationImage` to the shared word schema with `url`, `title`, `alt`, `provider`, `assetId`, `uploadStatus`, and `uploadedAt`.
- Treat an empty URL as no illustration. Only public HTTPS URLs are accepted; local, temporary, data, blob, mock, and example-domain addresses are rejected or normalized away.
- Reuse the existing Admin word write and public word read APIs. No upload endpoint, COS SDK, VOD SDK, dependency, or new storage service is introduced.
- The admin editor supports URL/title/alt fields, HTTPS validation, image preview, thumbnail preview, and clearing the image.
- The mini program detail page renders the illustration card between complete imagery and examples only when the normalized URL is valid. It uses `uni.previewImage` and shows a bounded load-error state.
- Published filtering and homepage featured-word resolution remain unchanged; illustration data follows the same published word record.

Future extension:
- Replace the manually entered URL with a COS upload result while retaining `provider`, `assetId`, `uploadStatus`, and `uploadedAt`.

### 2026-06-23: server-managed homepage featured word

Decision:
- Store `homepageFeatured` beside `words` in the existing server JSON payload. Word saves preserve the homepage configuration.
- Configuration fields are `featuredWordIds`, `mode`, `manualWordId`, `updatedAt`, and `updatedBy`.
- Add public `GET /api/homepage/featured-word` and Admin Token-protected `GET/POST /api/admin/homepage-featured`.
- Only published IDs can be saved. Public resolution filters status again so later unpublish/archive operations cannot leak content.
- Daily rotation uses the Asia/Shanghai calendar-day number modulo the ordered published recommendation pool; no cron job or daily write is needed.
- Manual mode uses the published `manualWordId`; if it becomes unavailable, resolution falls back to the published pool rotation.
- An empty valid pool returns `word: null, source: "empty"` rather than selecting arbitrary content.
- The admin dashboard provides published-word search, add/remove, ordering, mode selection, manual selection, saving, and current homepage preview.
- The mini program homepage no longer initializes from `TODAY_WORD_ID` or `word-study`; it hides the recommendation section when the public API returns empty or fails.

Safety:
- The mini program calls only the public homepage endpoint and filters `status === "published"` again.
- Video remains disabled. No login, membership, payment, redemption, or sharing-reward functionality is added.

### 2026-06-22: production published text API enabled

Decision:
- The mini program API base defaults to `https://baxiaota.com` in production, test, and development. Development may still use an explicitly configured local HTTP/HTTPS API for local server testing.
- API address rules:
  - `NODE_ENV=development`: use `VUE_APP_WORD_API_BASE_URL` / `UNI_APP_WORD_API_BASE_URL` / `WORD_API_BASE_URL` when explicitly configured to a valid `http(s)://` URL; otherwise use `https://baxiaota.com`.
  - `NODE_ENV=test`: use `https://baxiaota.com` and ignore local overrides.
  - `NODE_ENV=production` or missing `NODE_ENV`: use `https://baxiaota.com` and ignore local overrides.
- Reuse `GET /api/words?q=...` for search and `GET /api/words/:id` for detail. Public list responses are capped at 20 records.
- Public server reads explicitly request `publishedOnly: true`. Store normalization treats a missing status as `draft`, and strict equality excludes draft, unpublished, archived, review, pending, unknown, and missing statuses.
- The mini program filters remote payloads again with strict `status === "published"` checks.
- A normal remote empty result is authoritative and does not fall back to bundled data. Bundled published content is used only after an explicit request failure and is visibly labeled as local backup content.
- Mini program word requests time out after 7 seconds. Search and detail pages restore loading state and show distinct network-failure, empty, unpublished, and removed states.
- The admin publish/status chain remains: Admin Token check -> `POST /api/admin/words` -> server word store -> public published APIs. Publish, unpublish, and archive actions now synchronize their status to the server. No Admin Token is included in mini program code.
- The second-release text-only build keeps `ENABLE_VIDEO_MODULE = false`; no login, membership, payment, redemption, or sharing-reward work is included.

Verification:
- Server integration tests cover public exclusion of draft, unpublished, archived, review, pending, and missing status records.
- Production checks require the official HTTPS API base and require the detail-page video feature flag to remain disabled.
- WeChat must configure `https://baxiaota.com` as a request legal domain before real-device testing or release.

### 2026-06-08: admin unlock page and publish action hierarchy

Decision:
- Split the admin portal into an admin unlock card and the content workbench.
- The workbench is hidden until `GET /api/admin/auth/check` verifies the saved or entered Admin API Token.
- The admin portal stores the development token in `localStorage` as `pictographic:adminApiToken`; clicking `锁定/退出` clears it and returns to the unlock card.
- Remove the main `保存到服务器测试 API` button wording from the workbench. Server writes now happen through publishing actions.
- `发布当前词条` sets the current word to `published` and writes it to `POST /api/admin/words`.
- `撤下当前词条` sets the current word to `unpublished` and writes it to `POST /api/admin/words`.
- `发布全部本地草稿到服务器` writes each local draft as `published` to `POST /api/admin/words`, then marks local drafts as published after the server writes succeed.
- `保存全部本地草稿` and `保存为草稿` remain local-only actions.
- `归档当前词条` remains a local/admin list action for now; server archive semantics are not expanded in this round.
- This is still not a complete account system, not WeChat login, not role-based access control, and not an audit/session system. It is the minimum management password layer for the current admin API.

Reason:
- The previous token input lived inside the editing form, which made the admin token feel like a content field instead of a gate to management tools.
- The previous `保存到服务器测试 API` button made the flow look like "test first, publish second", which was confusing for production-like use.
- Publishing should be the user-facing server write action. Testing details belong in development docs, not the main admin workflow.

### 2026-06-08: minimum admin API auth guard

Decision:
- Add a minimal Bearer-token guard for `POST /api/admin/words`.
- The server reads `ADMIN_API_TOKEN`; local development can use the explicit fallback token `dev-admin-token`.
- Production fails closed: when `NODE_ENV=production`, missing/empty `ADMIN_API_TOKEN` and the default `dev-admin-token` are rejected.
- `GET /api/health`, `GET /api/words`, and `GET /api/words/:id` remain public read APIs for development mini program lookup.
- The admin frontend can save a local development token in `localStorage` as `pictographic:adminApiToken` and sends it as `Authorization: Bearer <token>` when saving to the server test API.
- This is not a complete admin login system, not WeChat login, and not role-based access control. It is only the smallest safety layer for the current admin write API.

Reason:
- The admin save API writes to `server/local-data/words.json`, so it should not stay as an unauthenticated write endpoint.
- A simple environment-configured token lets development continue without introducing a user table, sessions, OAuth, or cloud identity before the backend shape is stable.
- Production should never depend on a hardcoded default token or an empty token.

### 2026-06-07: server API production guard follow-up

Decision:
- Production word API config now uses `NODE_ENV === 'production'` as the only production switch. The mini program runtime `uni.request` must not bypass production fail-closed behavior.
- `check:production` covers production default API config, configured local HTTP API bases, and simulated mini program `uni.request` runtime.
- PR #7 accidentally removed tracked legacy `dist/assets/index-CINJZRAz.css` and `dist/assets/index-DqCEp0Mw.js` while leaving `dist/index.html` pointing at ignored local build hashes. The fix restores the previously tracked `dist` files instead of committing new build hashes.

Reason:
- Development can still use `http://127.0.0.1:3001`, but production mini program builds must wait for a filed HTTPS domain and WeChat request-domain configuration.
- `dist/` should be handled deliberately in a future cleanup; this fix only restores the repository's existing tracked-asset state and does not delete ignored local build outputs.

### 2026-06-07: minimum server API integration link

Decision:
- Add a minimal Node HTTP API under `server/` for development and server testing before the WeChat mini program has a filed HTTPS domain.
- Keep the existing local preview bridge. It remains the fastest way to sync local video/audio preview data into WeChat Developer Tools.
- Let the admin page save the current word to `POST /api/admin/words` for test publishing into the server-side local store.
- Let the mini program development runtime try the server API for words, then fall back to existing local preview/mock data when the API is unavailable.
- Do not store admin tokens or secrets in frontend code. This is not a production admin auth system.

Minimum API:
- `GET /api/health`: service status and local word count.
- `GET /api/words`: published word list, with optional `?q=keyword` filtering.
- `GET /api/words/:id`: one published word by stable id.
- `POST /api/admin/words`: development-only admin upsert for one word record.

Development flow:
- Start API from the repository root with `npm.cmd run dev:api`.
- Admin HBuilderX project: open `admin-portal/pictographic-admin`, edit a word, then click `保存到服务器测试 API`.
- Mini program HBuilderX project: open `miniapp-uni/word-app1`, run to WeChat Developer Tools, then search a word saved by the admin page.
- API test data is written to `server/local-data/words.json`, which is ignored by Git.

Production boundary:
- Local HTTP API bases such as `http://127.0.0.1:3001`, `http://localhost:3001`, and `http://SERVER_IP:3001` are development-only.
- Production must wait for a filed HTTPS domain and WeChat allowed request domain configuration.
- `npm.cmd run check:production` now also verifies that production or unknown runtime does not enable local HTTP API bases.
- Existing media guards still block `127.0.0.1`, `localhost`, `mock-cloud://`, `blob:`, `data:`, and example URLs in production content paths.

### 2026-05-25: homepage search hero layout
- Move the home search box lower inside the hero so the title area and search action have more breathing room.
- Use a dark search base (`#09314F`) and a warm search button (`#FFAB50`) to make search feel like the primary action.
- Show recent history as a semi-floating overlay attached to the search box instead of pushing the study card and other home content downward.
- Use one shared search overlay with two states:
  - no input -> recent history
  - typed input -> suggested results
- Do not render a separate search-results block in the page body anymore.

### 2026-05-24：首页搜索作为第一主入口

决策：
- 首页首屏强化搜索框，把它设计成用户第一眼能理解的主操作区。
- 热门搜索不再作为首页正文或搜索下拉内容展示，减少首屏干扰。
- 最近查看不再作为正文常驻模块展示，改为用户点击搜索框后出现的搜索下拉内容。
- 最近查看右侧提供“清除历史记录”入口，点击后直接清空最近查看，不弹二次确认，不删除收藏、昵称、反馈等其他本地数据。
- 搜索下拉内容仍复用现有本地最近查看数据，不新增后台结构、不改 preview bridge。

原因：
- 首页默认状态更干净，用户更容易理解“先输入一个英语单词开始查词”。
- 最近查看本质上是搜索辅助信息，放到搜索动作之后出现，比常驻在首页更符合查词路径。
- 第一版 MVP 先稳定“搜索 -> 详情 -> 视频/拆解/我的”的主链路，避免首页堆太多未闭环入口。

### 2026-05-18：本地 mock 视频闭环方案

决策：
- 小程序用户端优先读取词条的 `videoClips` 数组；如果没有 `videoClips`，但存在旧字段 `videoSegment` 或 `video`，则在 `content-schema.js` 中兼容成一个视频片段。
- 当前只在 `miniapp-uni/word-app1/common/mock-data.js` 给 `study` 配置本地 mock 视频片段，用于验证“详情页展示视频片段列表 -> 点击片段 -> 跳到 startSec 播放 -> 到 endSec 暂停”的客户视角闭环。
- mock 数据结构保持和后台导出的 `videoClips` 一致，字段包含 `clipId`、`title`、`segmentTitle`、`focus`、`targetPart`、`note`、`url/videoUrl`、`startSec`、`endSec`、`provider`、`assetId`、`storagePath`。
- mock 视频地址使用外部 HTTPS 测试视频；微信开发者工具本地预览时如果被合法域名限制拦截，需要临时关闭域名校验或替换成已配置合法域名的视频地址。
- 当前不接云服务器、不做真实上传、不改后台页面；后续接云端时优先替换 `word-repository.js` 的数据来源，让页面继续读取统一的 `word.videoClips`。

原因：
- 这样可以先验证用户端学习体验，不被云存储、合法域名、上传鉴权和视频成本拖慢。
- `videoClips` 可以支持同一个视频截多个片段，也可以支持不同视频片段组合到同一个词条。
- 页面层只依赖统一后的 `videoClips`，未来从 `mock-data.js` 迁移到 `content-seed`、uniCloud 或其他数据库时，不需要重写详情页交互。

### 2026-05-07：管理后台必须独立，不放进用户小程序

决策：
- 不在 `miniapp-uni/word-app1` 中注册内容录入、词库管理、资料管理等后台页面。
- 用户小程序只做查词、详情、我的、反馈等学习闭环。
- 后台后续新建独立项目，优先按 HBuilderX + uni-admin / uniCloud 管理后台路线推进。
- 小程序未来只读取已发布内容；新增、编辑、发布内容只能由管理员后台完成。

原因：
- 如果把后台入口放进用户小程序，普通用户可能访问或逆向发现管理入口，存在内容被误改或恶意提交的风险。
- 后台需要管理员登录、角色权限、审计和发布流程，这些不应混在面向用户的小程序里。
- 前后台分离后，后续接云数据库、账号体系和视频资料管理会更清晰。

### 2026-05-08：新增 `admin-portal` 独立后台骨架

决策：
- 新增 `admin-portal/README.md`，说明后台不是用户小程序的一部分，并记录 HBuilderX 新建后台项目步骤。
- 新增 `admin-portal/AdminRoadmap.md`，拆分后台骨架、管理员权限、单词管理、视频片段、缺词反馈五个阶段。
- 新增 `admin-portal/AccessControl.md`，定义 `admin`、`editor`、`reviewer` 三类后台角色。
- 新增 `admin-portal/DataFlow.md`，说明当前本地数据流和未来云数据库数据流。
- 更新 `.gitignore` 和 `AGENTS.md`，避免未来后台项目的 HBuilderX 产物、依赖目录进入版本管理。

原因：
- 用户确认后台不能从小程序进入，因此必须把后台作为独立项目管理。
- 先写清楚权限和数据流，比马上写一个没有真实权限的假后台更安全。
- 后续在 HBuilderX 新建 `pictographic-admin` 时，可以按 `admin-portal` 文档一步步落地。

### 2026-05-07：最小后台方案先落地为“内容种子 + 校验工具”

决策：
- 暂时不直接接真实云数据库，避免在前台查词链路还在快速变化时增加服务器和云配置复杂度。
- 新增 `content-seed/words.example.json` 作为后台录入后的目标数据形态。
- 新增 `content-seed/word-entry-template.json` 作为单词录入模板。
- 新增 `scripts/validate-content.mjs` 和 `npm.cmd run validate:content`，录入内容先通过校验，再进入小程序或未来云数据库。
- 稳定测试命令已同步到 `AGENTS.md`，后续代理不用每次重新问。

原因：
- 后续会有几千个单词，先把数据标准和校验器做好，比马上做漂亮后台页面更稳。
- 这个方案不会产生云费用，也不会影响当前 HBuilderX 预览。
- 未来接 uniCloud 时，可以把 `content-seed` 的结构映射到云数据库集合。

## 当前项目状态

- 仓库根目录：`F:\Word Learning App(Clone)\pictographic-english-app`
- 当前小程序主目录：`miniapp-uni/word-app1`
- 当前运行方式：HBuilderX 打开 `word-app1`，运行到微信开发者工具。
- 当前数据方式：本地 mock 数据。
- 当前后端状态：未接后端，未接正式云服务。
- 当前账号状态：未做正式账号体系。
- 当前视频状态：后台已开始支持本地视频预览打点和 `videoClips` 多片段录入演练；未接真实云上传和用户端多片段连续播放。

## 当前已知事实

- 根目录是 React/Vite demo 和参考资料。
- `miniapp-uni/word-app1` 是目前应该继续开发的小程序项目。
- `miniapp-uni/word-app1/unpackage` 是 HBuilderX 编译产物，不应手写维护。
- 微信开发者工具如果直接打开源码目录，容易出现 `app.json` 找不到或空白页面。
- 微信开发者工具如果记住了旧的编译模式或启动页，可能继续打开已从 MVP 入口移除的页面，例如 `pages/network/index`，导致 `index.wxml/index.wxss` 找不到。
- 杀毒软件实时监控项目目录会拖慢 HBuilderX 编译；只把项目目录加入排除名单通常可以接受，但不要排除整盘或下载目录。

## 重要决策记录

### 2026-05-06：建立项目记忆文档

决策：
- 新增 `AGENTS.md`、`Prompt.md`、`Plan.md`、`Documentation.md`。
- 稳定规则写入 `AGENTS.md`。
- 产品目标写入 `Prompt.md`。
- 阶段拆解和验收写入 `Plan.md`。
- 当前状态和决策写入 `Documentation.md`。

原因：
- 项目已经进入跨会话、跨工具、跨角色协作阶段。
- 只靠聊天记录容易丢上下文。
- 长任务需要让主代理、子代理、测试和审查读取同一套事实。

### 2026-05-06：当前不新增复杂依赖

决策：
- 小程序 MVP 阶段尽量不新增 npm 依赖。
- 不新增 UI 框架、视频 SDK、富文本解析库、状态管理库，除非用户批准。

原因：
- 用户是开发新手，依赖越多越难排错。
- 微信小程序包体积、兼容性和审核都有额外风险。
- 当前需求可以先用 uni-app / 微信小程序内置能力完成。

### 2026-05-06：先本地 mock，再接云

决策：
- 当前查词、详情、学习记录先使用本地 mock 和本地存储。
- 后台、账号、云端收藏、视频资料管理放到后续阶段。

原因：
- 先验证核心学习体验。
- 避免过早购买服务器或引入高成本云架构。
- 后续可按 openid / 登录账号逐步迁移。

### 2026-05-06：采用小块开发和并行审查

决策：
- 后续开发按“小块开发 -> 并行审查 -> 验证 -> 更新记忆”的节奏推进。
- 每完成一个功能块，启动一个审查子代理只读审查本块改动。
- 允许清理冗余代码，但必须遵守 `AGENTS.md` 的删除安全规则。
- 连续完成多个功能块或上下文过长时，提醒用户压缩上下文或重新开窗口。

原因：
- 项目对新手来说已经足够复杂，小步推进更容易定位问题。
- 并行审查能及时发现误改目录、引入依赖、破坏运行路径等风险。
- 及时更新记忆文档，可以让新窗口和后续代理继续接上项目状态。

### 2026-05-06：首版底部导航只保留查词和我的

决策：
- MVP 首版底部导航只保留“查词”和“我的”两个入口。
- 单词详情页作为查词流程的子页面保留，但不作为底部入口。
- 关系网、单词库、课堂只作为隐藏占位页注册，避免微信开发者工具旧启动页缓存导致白屏；不作为用户入口。
- 更多 icon 和复杂导航放到后续迭代版本。

原因：
- 首版目标是先把查词和个人学习记录做好并上线。
- 过早加入多个入口会分散开发和测试精力。
- 小程序审核和用户体验都更适合先做清晰、稳定的核心闭环。

### 2026-05-06：旧页面注册为隐藏占位页以防微信工具白屏

决策：
- `pages/network/index`、`pages/word-list/index`、`pages/classroom/index` 暂时保留在 `pages.json` 中。
- 这些页面不放进 `NAV_ITEMS`，所以底部导航仍然只有“查词”和“我的”。
- 如果微信开发者工具误启动旧页面，占位页会显示“回到查词”，不会因为找不到 `wxml/wxss` 白屏。

原因：
- 微信开发者工具可能缓存旧的启动页，例如 `pages/network/index`。
- 用户当前是开发新手，开发阶段优先保证“不白屏、能回家”，比完全不注册旧页面更稳。

### 2026-05-06：先修 study 拆解点击闭环

决策：
- 本轮先修查词闭环，不做大范围 UI 重绘。
- `study` 详情页的 `s`、`tud`、`y` 拆解卡可以进入下一级卡片。
- `tud` 详情页继续拆成 `t`、`u`、`d`，并且这三个字母卡也可以进入详情。
- 首页继续保留“今日象形词 study”作为示例入口，但搜索框仍然是主入口；后续有更多词后再做轮换。
- 小程序模板里避免 `@tap="openDetail(item.id)"`、`@focus="focused = true"` 这类内联表达式，改用显式事件处理函数和 `data-*` 参数。

原因：
- 用户需要先看到“搜索 -> 单词卡 -> 拆解卡 -> 下一级卡片”的真实学习路径。
- 首页示例卡能帮助新用户理解产品，但不应替代搜索主链路。
- 之前出现过 `e0/e1` 和详情页空白报错，显式事件处理更适合微信小程序编译环境。

### 2026-05-06：主链路暂时不用自定义 Vue 组件

决策：
- `pages/index/index.vue`、`pages/word-detail/index.vue`、`pages/mine/index.vue` 暂时不再引用 `components/EmptyState.vue` 和 `components/BottomNav.vue`。
- 空状态和两项底部导航先写成页面内原生结构。
- 共用样式放到 `miniapp-uni/word-app1/App.vue`。
- `components` 目录保留，不批量删除，等主链路稳定后再决定是否重新组件化。

原因：
- 微信开发者工具出现 `TypeError: Object(...) is not a function at EmptyState.vue`，导致 `pages/index/index` 未注册并白屏。
- 当前优先级是让“首页 -> 搜索 study -> 详情卡 -> 拆解下钻”稳定跑通。
- 对新手开发阶段来说，少一层组件编译风险，比过早抽象更重要。

### 2026-05-06：word-app1 使用 Vue2 版 uni-app 入口

决策：
- `miniapp-uni/word-app1/main.js` 使用 `import Vue from 'vue'`、`App.mpType = 'app'`、`new Vue({ ...App }).$mount()`。
- 不使用 Vue3 的 `createSSRApp` 入口，除非后续明确把整个 `word-app1` 升级为 Vue3 项目。

原因：
- 当前 HBuilderX 编译出的 `mp-weixin/common/vendor.js` 是 Vue2 版 uni-app 运行时。
- Vue3 入口会导致页面实例缺少 `$mp`，微信开发者工具在 `onLoad` 执行 `this.$vm.$mp.query = query` 时会报 `Cannot set property 'query' of undefined`。
- 入口和运行时必须保持一致，否则页面会出现白屏、详情页无法加载等连锁问题。

### 2026-05-07：我的页先做本地数据闭环

决策：
- 我的页第一版使用本地缓存展示头像昵称、查词次数、最近查看、收藏单词、缺词反馈和清除记录。
- 缺词反馈提交后，不只显示数量，也在我的页展示最近反馈记录、页码提示、提交日期和“待补充”状态。
- 缺词反馈单词格式限制为英文单词，长度不超过 45 位。
- 暂不接账号、openid、云数据库和消息通知；后续接云端时复用当前本地数据结构。

原因：
- MVP 阶段先证明用户能查词、收藏、留下反馈，避免一开始被账号和云端复杂度拖慢。
- 用户主动提交缺词后需要看到反馈记录，否则会感觉“点了没反应”。
- 本地闭环跑稳后，再接云同步和管理后台更安全。

### 2026-05-07：先建立后台数据契约和前台仓库接口

决策：
- 新增 `BackendDataModel.md`，记录后台最小数据模型、管理页面清单和视频片段字段。
- 新增 `miniapp-uni/word-app1/common/content-schema.js`，定义内容集合名、发布状态、单词草稿、视频片段和基础校验。
- 新增 `miniapp-uni/word-app1/common/word-repository.js`，让首页、详情页、我的页相关数据先通过统一仓库读取。
- 当前仓库仍读取本地 `mock-data.js`，不接真实云服务，不新增依赖，不影响离线运行。
- 后续接 uniCloud / 云数据库时，优先替换 `word-repository.js` 内部实现，尽量不重写页面。

原因：
- 后续会录入几千个单词，不能长期把内容写死在小程序页面或散落文件里。
- 后台要能编辑大段释义，数据结构必须提前预留 `richTextHtml` / `pictograph` 这类可编辑字段。
- 先建立数据边界，再优化 UI，可以避免漂亮页面做好后又被后台接入推倒重来。

### 2026-05-08：后台词条列表改为字母折叠目录

决策：
- 后台左侧词条列表从 A-Z 方块筛选，调整为 26 个字母纵向折叠目录。
- 每个字母行显示该分类下当前匹配的词条数量，可展开查看词条，可再次点击收起。
- 搜索框保留；搜索时自动展开有匹配词条的字母，避免用户搜到内容但列表折叠看不见。
- 词条行按内容类型做视觉区分：字母、词根、单词分别使用不同标签和颜色。
- 编辑区新增“内容类型”选择，避免后续几千个词条只靠长度和拆解数量自动猜类型。
- 后台校验要求单词 ID 和单词展示名必须以英文字母开头，避免出现统计到了但不在 A-Z 目录里显示的隐藏词条。
- 如果历史本地草稿里已有非 A-Z 开头的异常词条，后台会临时显示“其他”分组，方便先点进去修正；正常录入仍按 A-Z 管理。

原因：
- 后续会录入几千个词条，单纯卡片列表会越来越难找。
- 字母折叠目录比方块筛选更接近用户提供的参考图，也更适合大量内容管理。
- 字母、词根、单词需要在后台一眼分清，避免内容录入时把节点类型混在一起。
- A-Z 目录天然要求英文首字母，录入阶段就限制格式，比后期清理异常数据更省心。

### 2026-05-08：后台加入批量导入和视频元数据

决策：
- 后台新增“批量导入”区域，支持粘贴 `{ "words": [...] }` 或 `[...]` 格式 JSON。
- 批量导入内容默认保存为草稿，不直接发布；已有 ID 更新，新 ID 新增。
- 更新已有词条时采用保守合并：导入里的空字段不会清空旧字段，避免只导入部分字段时误删拆解、音标、视频等内容。
- 词条模型增加 `video` 字段，先记录 `url`、`title`、`startSec`、`endSec`，不在本地后台直接上传视频文件。
- 导入时校验视频时间点：开始秒/结束秒必须为非负数字，结束秒不能小于开始秒。
- 新增 `admin-portal/ImportWorkflow.md`，记录“书本/Markdown/Excel -> AI -> JSON -> 后台导入”的内容生产流程和 AI 提示词模板。

原因：
- 未来会录入几百到几千个词条，不能靠后台一个个手填。
- Word 原稿适合作为内容来源，但不适合直接一键入库；先转成 Markdown/Excel/JSON 更容易校验。
- 视频成本和体积都高，MVP 先存视频地址和时间点，后续再接云存储或对象存储。

### 2026-05-18：后台视频改为“视频资产 + 多片段列表”方向

决策：
- 后台词条保留旧字段 `video` 作为兼容字段，指向第一个可播放片段。
- 新增 `videoClips` 作为真正的多片段列表，一个词条可以关联同一个视频的多段，也可以关联不同视频的多段。
- 当前后台页面里，`form.video` 表示“正在打点/待添加的当前片段草稿”，点击“添加当前片段”后写入 `form.videoClips`。
- 每个片段新增 `focus`、`targetPart`、`note`，用于说明这段具体讲什么、关联哪个拆解节点、用户端应该看到什么提示。
- 后台右侧新增“用户视角连续预览”，用时间轴模拟多个片段按顺序播放时的讲解结构。
- 当前阶段不先做完整可复用视频库，先把单词卡片的多片段录入闭环跑通；未来再把 `videoAsset`、`videoClip`、`clipRefs` 拆成独立集合。

原因：
- 用户经常需要展示一个视频里的开头 10 秒和中间 30 秒，单个 `startSec/endSec` 不够用。
- 一个单词卡片可能需要两个不同视频的片段，一个视频也可能服务多个单词卡片。
- 如果所有片段都叫“cold 的象形讲解”，用户不知道当前在看 c、col 还是 d；片段级标题和焦点能避免讲解路径混乱。
- 先用 `videoClips` 数组落地，后台操作更直观，也不会马上推翻小程序旧读取逻辑。

### 2026-05-18：后台管理员上传视频的用户旅程

目标用户：
- 内容管理员，不一定懂代码，核心任务是把一个词条的文字、拆解节点和讲解视频片段整理成可发布内容。

当前推荐流程：
- 找词：在左侧词条列表搜索或按字母展开，先确认正在编辑的词条。
- 补文字：检查单词、音标、中文释义、一句话讲解和拆解卡片。
- 选视频：选择本地视频文件，在后台预览中定位开始秒和结束秒。
- 标片段：每个片段必须填写片段标题、讲解焦点、关联拆解节点和用户端提示说明。
- 组顺序：把同一词条需要的多个片段按用户观看顺序排列，可来自同一个视频或不同视频。
- 预览：用“用户视角连续预览”检查片段衔接是否清楚，确认用户知道当前讲的是哪一块。
- 发布：先保存草稿，确认预览无误后再发布当前词条。

产品优化方向：
- 左侧词条栏要优先保证单词完整可读，释义最多两行，不再把 `camel`、`cold` 这类词截成 `ca...`。
- 视频片段区应更像“剪辑清单”，而不是一组散落输入框；管理员需要看见每段的标题、焦点、节点、视频来源和时间范围。
- 后台需要持续降低“点错词、覆盖旧片段、忘记保存、片段标题重复”的风险，后续可增加未保存提醒、重复片段提示和发布前检查清单。
- 视频片段保存规则收紧：`videoClips` 必须有可播放来源（`url`、`assetId`、`storagePath` 或运行态 `localPreviewUrl`），不能只靠 `fileName` 当作有效片段。
- “清除视频资产”应同时清空 `video` 和 `videoClips`，避免管理员以为已清除但保存后旧片段又同步回来的误解。

### 2026-05-11：后台批量导入改为“未上传待检查队列”

决策：
- 后台批量导入支持两种入口：选择 `.json` 文件，或复制粘贴 JSON 文本。
- 新增“一键清除”只清空导入输入框，不影响已经保存的词条。
- 批量导入不再直接写入已上传草稿库，而是先进入左侧“未上传”列表。
- 左侧词条列表分为“已上传”和“未上传”：已上传表示当前本地草稿库，未上传表示刚导入、等待人工检查的队列。
- 未上传词条可以逐条点开，在右侧编辑区检查和修改。
- “批量加入草稿”只把未上传队列合并到已上传草稿库，不等于最终发布。
- 顶部“发布全部草稿”仍然是最终发布动作，并且会二次确认。

原因：
- 用户未来可能一次导入几十到几百个词条，直接进草稿库会很难区分哪些已经人工检查。
- “未上传 -> 草稿 -> 发布”三段式更接近真实内容生产流程，能减少 AI 生成内容直接上线的风险。
- 文件上传入口比只靠复制粘贴更适合批量 JSON 文件，但仍保留粘贴入口，方便调试和小批量试跑。

### 2026-05-12：合并两个 Codex 工作树的救援改动

决策：
- 两个工作树的未提交现场先分别保存为救援分支：`codex/rescue-3b4d-20260512` 和 `codex/rescue-4eb4-20260512`。
- 新建整合分支 `codex/merge-rescued-worktrees-20260512`，以 `4eb4` 的后台交互为底，保留左侧字母折叠目录和“未上传 -> 草稿 -> 发布”流程。
- 从 `3b4d` 补回 JSON 导入容错：支持 `{ "words": [...] }`、数组、单个词条对象，并允许单条复制时末尾多一个逗号。
- 从 `3b4d` 补回保守合并规则：导入对象没有提供的字段不会覆盖旧内容，视频时间点支持从 `video.startSec/endSec` 或顶层 `startSec/endSec` 读取。
- 从 `3b4d` 补回 `content-seed/letter-c-import.json`，作为第三课字母 C 的批量导入样例。

原因：
- 后一个工作树包含更符合用户最新想法的后台列表交互，前一个工作树包含更稳的导入解析和 C 课数据，两边都不能丢。
- 先救援提交再整合，可以避免继续手动复制时把某一边改动覆盖掉。

## 风险清单

- 运行目录风险：HBuilderX、微信开发者工具、GitHub Desktop 看起来都打开了项目，但可能不是同一个目录。
- 启动页缓存风险：微信开发者工具可能沿用旧编译模式打开 `pages/network/index` 等未注册页面；应切回“普通编译”或显式启动 `pages/index/index`。
- 编译产物风险：误改 `unpackage` 后，下一次编译会被覆盖。
- 编码风险：PowerShell 可能显示中文乱码，不一定代表文件真实损坏；以 HBuilderX 和微信开发者工具显示为准。
- 依赖风险：随便安装包会增加包体积、构建问题和维护成本。
- 云成本风险：视频资料多时，主要成本来自存储和流量，不是普通数据库。
- 内容生产风险：5000 个词的视频时间点和讲解资料录入工作量很大，需要后台和打点工具。

## 下次继续时先做什么

1. 先打开 `Plan.md`，确认当前阶段。
2. 如果继续小程序页面开发，优先检查 `miniapp-uni/word-app1` 是否能在 HBuilderX 跑起来。
3. 如果页面报错，先看微信开发者工具 Console，再看 HBuilderX 编译日志。
4. 如果要开长任务，先写清本次目标和允许改的文件，再分配子代理。
### 2026-05-15：项目结构交付级整理检查

决策：
- 当前仍采用一个 Git 仓库管理小程序、后台、内容数据和校验脚本。
- 新增 `scripts/audit-project.mjs`，用于检查真实小程序和后台入口、页面路由、本地引用和静态资源引用。
- `scripts/validate-content.mjs` 支持一次校验多个内容文件。
- 根目录 `package.json` 新增 `npm.cmd run check` 作为当前交付前的统一轻量检查入口。
- 修正 `content-seed/letter-c-import.json` 的拆解项字段，使其与 `letter-c-import-paste-ready.json` 一样符合当前内容结构。

原因：
- 项目里仍有早期 React/Vite demo、外层旧 `miniapp-uni` 和已跟踪 `dist`，这些属于历史/参考区域；按照项目安全规则，暂不批量删除。
- 在不批量删除文件的前提下，先把真实交付入口和可重复检查命令固定下来，降低后续误改旧项目或错误目录的风险。
- 后续如需物理清理历史目录，应先列出清单，由用户手动确认后逐项处理。

### 2026-05-15：视频上传先做真实流程演练，不直接购买云服务器

决策：
- 后台 `admin-portal/pictographic-admin` 增加视频上传演练流程：选择本地视频、校验格式和大小、显示上传进度、生成视频资产 ID、未来存储路径和播放地址占位。
- 当前演练使用 `mock-cloud://` 地址和 `local-upload-rehearsal` provider，不会把视频文件真正写入云端。
- 小程序详情页接入真实 `video` 组件：当词条有 `https://` 视频地址时直接播放；当只有上传演练资产信息时显示“待接入”状态。
- 内容结构支持从后台 `video` 字段映射到小程序 `videoSegment` 字段，后续接云存储时不用重做词条结构。

原因：
- 用户希望提前跑通“后台上传视频 -> 保存视频信息 -> 小程序播放”的真实操作链路，先暴露文件格式、大小、字段保存、播放地址、合法域名等卡点。
- 当前阶段不需要云服务器；真正上线更适合使用云存储/对象存储保存视频文件，再把可播放 HTTPS 地址或云文件临时链接写入词条。
- 只有在需要自建上传接口、转码服务、权限服务时，才考虑云服务器。
## 2026-05-19：后台到小程序本地预览桥

- 本地预览里，`mock-cloud://` 只是后台上传演练生成的占位地址，不能被小程序 `video` 组件直接播放。
- 只有后台当前会话还持有 `blob:`/`data:` 本地视频预览地址时，桥接脚本才能把视频文件临时写入 `content-seed/dev-preview-videos`，并替换成 `http://127.0.0.1:8787/videos/...`。
- 为了避免浏览器把大视频转成 base64 时卡死，本地桥当前只临时写入 80MB 以下的视频；超过 80MB 时只同步词条和片段信息，视频仍会显示待同步源。
- 浏览器刷新、重新打开后台或切换机器后，出于浏览器安全限制，后台无法自动重新读取用户本机 MP4；这时词条和时间点仍可同步，但视频本体不会同步。
- 如果小程序显示“待同步源”或仍看到 `mock-cloud://` 占位状态，需要在后台重新点击“选择文件”，选择同一个本地视频，再点击“同步到小程序预览”或“同步全部词条”。
- 正式上线时不能依赖本地桥，也不能下发 `mock-cloud://`；需要把视频上传到云存储/对象存储，并在 `videoClips` 中写入可播放 HTTPS 地址、云文件临时链接或服务端生成的短片段地址。
- 新增本地桥接命令 `npm run dev:preview-bridge`，用于把后台当前词条同步到小程序预览数据，不接云服务器、不真实上传。
- 后台点击“同步到小程序预览”后，会把当前词条和 `videoClips` 发送到 `http://127.0.0.1:8787/sync-word`，桥接脚本写入 `miniapp-uni/word-app1/common/dev-preview-data.js`。
- 小程序 `word-repository.js` 会优先读取 `dev-preview-data.js`，没有同步数据时再回退到 `mock-data.js`。
- 如果视频片段仍保留后台当前会话的 `blob:` 本地预览地址，桥接脚本会把视频临时保存到 `content-seed/dev-preview-videos` 并生成 `http://127.0.0.1:8787/videos/...` 播放地址。
- 本地视频预览仅适合电脑本机的微信开发者工具模拟器调试；真机里 `127.0.0.1` 指向手机自身，正式上线也必须走云存储 HTTPS 地址，并在小程序后台配置合法域名。
- 桥接脚本默认端口固定为 `8787`，后台同步按钮也按这个端口连接；开发阶段不建议改端口，避免 HBuilderX 和后台按钮不一致。
- 小程序用户端当前只做“片段试看”体验：隐藏原生完整视频控制条，只显示自定义片段播放按钮和片段进度；没有有效 `endSec` 的片段不会播放，避免误放完整视频。
- 后台支持“同步当前词条”和“同步全部词条”两种本地预览方式：前者适合调单个视频片段，后者适合批量验证一批单词卡和视频内容在小程序里的展示效果。
- 重要边界：前端用 `startSec/endSec` 控制只能改善体验，不能作为付费防护。正式上线如需“试看片段免费、完整视频付费”，应由云端生成短片段文件或短时效鉴权 URL，不能把完整视频长期直链直接下发给普通用户。
- 后台视频录入流程收口为“选择视频来源 -> 设置开始/结束秒 -> 填写片段说明 -> 保存为片段 -> 管理片段清单 -> 最后同步小程序预览”；同步按钮不再放在片段草稿区中间，避免管理员误点后丢失还没保存的说明文字。
- 一个词条的 `videoClips` 可以包含多个片段；每个片段都保留自己的 `url`、`assetId`、`storagePath`、`fileName` 和本地预览源，因此后续可以支持不同视频来源组合到同一个单词卡片。
- 2026-05-20 调整后台视频区 UI：顶部不再放“小程序同步”入口，同步统一收口到片段清单底部；如果当前草稿或正在编辑的片段还没保存，同步前必须先保存片段或取消同步，避免说明文字被误刷新。
- 2026-05-20 小程序端视频控制使用自定义“片段内播放控件”：支持播放/暂停和在当前 `startSec/endSec` 范围内拖动进度，不打开原生完整视频进度条，避免用户直接拖到完整视频其他部分。

## 2026-05-26：单词发音音频字段与播放入口

- 小程序详情页新增发音播放能力：只有词条存在可播放 `pronunciationAudio.url` / `audioUrl` 时，音标旁才显示小喇叭；没有上传音频时不显示按钮，避免用户误点。
- 发音播放使用 `uni.createInnerAudioContext()`，页面隐藏或卸载时会停止/销毁音频上下文，避免切页后继续播放。
- 后台 `admin-portal/pictographic-admin` 在音标字段后新增“发音音频”上传演练：支持选择 `mp3`、`wav`、`m4a`、`aac`、`ogg`、`webm` 等音频文件，限制 10MB，并写入 `pronunciationAudio` 字段。
- 本地预览桥 `npm run dev:preview-bridge` 支持把后台当前会话的本地音频写入 `content-seed/dev-preview-audios`，并生成 `http://127.0.0.1:8787/audios/...` 供微信开发者工具模拟器调试。
- 正式上线时不能依赖 `127.0.0.1` 或 `mock-cloud://`；发音音频需要上传到云存储/对象存储，并写入可播放 HTTPS 地址或由服务端换取的临时 URL。

## 2026-05-29：生产环境保护与上线前检查

决策：
- `miniapp-uni/word-app1/common/dev-preview-data.js` 保留为空壳文件，Git 仓库中必须保持 `export const DEV_PREVIEW_WORDS = []`。
- 开发环境继续允许后台本地 preview bridge 写入 `dev-preview-data.js`，用于 HBuilderX 和微信开发者工具预览。
- 生产环境强制忽略 `dev-preview-data.js`，即使该文件被本地预览桥写入临时词条，正式包也不能读取这些预览词条。
- 正式环境下音频和视频播放地址只允许 HTTPS 或后续云存储/对象存储合法地址；禁止 `127.0.0.1`、`localhost`、`mock-cloud://`、`example.com` 进入生产播放链路。
- 开发预览能力继续保留：后台上传演练、`mock-cloud://` 占位、本地 preview bridge、`http://127.0.0.1:8787/...` 临时音视频地址都只限本机开发调试。
- 新增上线前检查命令：`npm.cmd run check:production`。正式打包前必须运行，预期输出包含 `Production readiness check passed`；总检查 `npm.cmd run check` 也会自动串联这一步，降低漏跑风险。

验证方法：
- 运行 `npm.cmd run check:production`，确认 `dev-preview-data.js` 为空、生产环境会忽略预览数据、published 词条不含本地/mock/example 地址、生产媒体保护会阻断本地/mock/example 地址。
- 运行 `npm.cmd run check`，确认原有内容校验、小程序静态检查和后台入口检查没有被破坏。
- 在微信开发者工具里验证开发环境仍可通过本地 preview bridge 预览；正式验收时所有音视频请求必须是 HTTPS/云存储合法域名。

原因：
- `dev-preview-data.js` 是本地预览桥的临时中转数据，不是生产词库。删除它会导致小程序静态 import 失败，保留空壳更稳定。
- 生产包必须和开发预览数据隔离，避免把未发布词条、本机视频地址或 mock 占位地址发给真实用户。
- 视频和音频是上线成本与审核风险最高的部分，必须在打包前用命令自动拦截明显不合规的地址。

## 2026-06-20：第一版最小可审核上线版 P0 决策

- 小程序第一版生产运行模式改为离线已发布词库；只有明确 `status === "published"` 的原始词条可进入列表和详情，缺省状态按 `draft` 处理。
- 小程序 API 地址在 production、test、development 默认使用 `https://baxiaota.com`；development 可通过显式配置本地 HTTP/HTTPS API 地址进行本地联调。
- 内置词条移除第三方测试视频和开发 provider 信息；没有正式自有媒体资源时，前台不显示视频模块。
- 注销关系网、单词库、课堂三个未完成页面路由，不删除页面文件。
- “我的”页不采集头像、昵称、手机号、openid 或 unionid，只保留本机学习统计、最近查看、收藏和清除本机记录。
- 移除会员、升级、购买、兑换等权益暗示，以及仅保存在本机却显示“提交”的缺词反馈功能。
- `scripts/check-production-ready.mjs` 与 server API 联调测试同步到第一版生产离线策略。
- `package-lock.json` 的既有未提交改动不属于本轮，保持不动。

## 2026-08-25 手机号登录误报 IDENTITY_CONFLICT 故障

### 现象与日志

- 手机号快捷登录返回 HTTP 409、公开错误码 `IDENTITY_CONFLICT`，小程序因此提示账号绑定冲突。
- 服务端脱敏日志显示 `rawCode=IDENTITY_STORE_ERROR publicCode=IDENTITY_CONFLICT status=409`。
- 故障恢复后确认这不是微信身份与手机号身份真实指向不同用户造成的冲突。

### 根因与误导链路

- 生产运行环境缺少购书活动手机号身份所需的 `CAMPAIGN_PHONE_IDENTITY_HASH_SECRET`。
- `book-benefit-foundation.mjs` 已产生精确的缺失配置错误，但 `identity-store.mjs` 曾将 foundation 异常统一改写为 `IDENTITY_STORE_ERROR`。
- `index.mjs` 又曾以宽泛的 `^IDENTITY_` 规则把所有身份前缀错误映射为公开 409 `IDENTITY_CONFLICT`。因此基础设施/配置故障被误报为用户账号冲突，排查方向被带偏。

### 已排除事项

- 未发现需要修改身份绑定模型、手机号 hash 输入、数据库结构、007/008 migration、购书权益规则或小程序 UI 的证据。
- 本次修复不执行账号合并、身份迁移、数据删除、Token 失效或生产数据修改。

### 修复内容

- 身份存储层仅对白名单内的 campaign secret 缺失、过短、复用错误保留精确内部错误码，同时使用通用安全错误消息，避免敏感配置细节进入公开响应。
- 手机号登录公共映射只允许精确的 `IDENTITY_CONFLICT` 返回 409；通用 `IDENTITY_STORE_ERROR` 返回 500，已知 campaign secret 配置错误返回 503，二者公开错误码均为 `INTERNAL_SERVER_ERROR`。
- 数据库错误继续映射为 503 `USER_DB_ERROR`，微信错误映射规则保持不变。
- 生产必须配置独立且至少 32 字节的 `CAMPAIGN_PHONE_IDENTITY_HASH_SECRET`。建议用 `openssl rand -hex 32` 生成；不得与其他服务密钥复用，生产数据形成后未经迁移审批不得轮换。

### 后续排障原则

- 首先查看服务端脱敏日志中的 `rawCode`，再参考 `publicCode` 和 HTTP 状态；公开错误码是面向客户端的安全归类，不能代替内部根因。
- 只有内部 `rawCode` 精确为 `IDENTITY_CONFLICT` 时，才按真实账号绑定冲突调查。`IDENTITY_STORE_ERROR` 或 campaign secret 配置码应优先检查服务配置与依赖可用性。
- 日志不得记录 secret 原值、手机号、openid、unionid、Token、SQL、完整异常或 stack。

排障必须按以下固定顺序执行：

1. 先查看 `rawCode`。
2. 定位 `rawCode` 的产生位置。
3. 检查 `rawCode` → `publicCode` 的映射逻辑。
4. 检查 `rawCode` 产生前是否存在被 `catch`、`wrap` 或 `normalize` 吞掉的原始异常。
5. 只有在 `rawCode` 本身明确表示业务冲突时，才检查数据库中的业务数据冲突。

机械执行链：

```text
rawCode
→ rawCode 产生位置
→ rawCode 到 publicCode 的映射
→ 是否存在被吞掉的原始异常
→ 最后才检查业务数据冲突
```

本次反例中，公开结果和内部日志分别是：

```text
publicCode=IDENTITY_CONFLICT
rawCode=IDENTITY_STORE_ERROR
```

不能因为 `publicCode` 名称看起来像“账号冲突”，就优先检查用户表、绑定表、Docker、数据库实例或历史账号。应先沿 `rawCode` 追踪：

```text
IDENTITY_STORE_ERROR
→ createIdentityStoreError 默认 code
→ resolveCampaignPhoneIdentity catch
→ book-benefit-foundation
→ CAMPAIGN_PHONE_IDENTITY_HASH_SECRET
```

## 2026-09-02：微信虚拟支付批次7发货确认

- 使用微信官方支付轮询分支：批次5可信 `query_order` paid事实、批次6会员权益完成后，批次7才允许调用服务端 `notify_provide_goods`。
- `notify_provide_goods`固定为官方HTTPS host/path，参数只放Query String：`access_token`、服务端订单号 `order_id`、沙箱 `env=1`；无业务JSON正文，不套用批次3的 `pay_sig`。
- 只有完整读取、未超64 KiB且正文为空或仅空白的2xx响应才是成功。传输、TLS/socket、超时、请求中止、HTTP非2xx、读取失败、截断、超限、HTML、畸形JSON、未知JSON和任何非空2xx正文一律属于 `uncertain`。
- 当前官方资料没有提供能够证明请求在被接受前失败的公共错误码，因此明确拒绝白名单为空；非零 `errcode` 也不能恢复自动notify资格。
- notify响应使用真正的有界流读取：先检查可信Content-Length，再逐块累计字节，越限立即取消reader；不保存或向日志、错误及HTTP响应传播token或正文。
- 010同时保存delivery attempt和持久化query operation。随机operation、每单递增attempt/query sequence、订单version绑定、租约和活动生成列唯一约束分别序列化notify与query；不保存token、URL、请求正文或微信原始响应。
- 发货分为三个短阶段：事务内领取、事务外HTTP、事务内完成/记录不确定。任何数据库连接和行锁都不会跨越微信HTTP。
- 网络不确定进入 `confirming`，用户点击、进程重启、租约到期或查到状态2都不能再次notify。只允许当前持久化query operation落库；租约接管产生更高sequence，旧operation的迟到结果只能作为stale丢弃。
- 状态4且有效 `provide_time`完成delivered；状态2/3继续有界确认并最终进入manual review；退款、关闭、未知或无法安全确认的状态直接进入manual review。明确拒绝白名单为空期间不会创建第二笔notify attempt。
- Store在真正dispatch前的同一短事务内重新锁定订单和完整attempt/query历史，独立重建paid及delivery canonical摘要，并再次调用 `verifyMembershipGrantInTransaction()`验证grant、会员流水、快照与完整账本；事务提交并释放connection后才允许HTTP。
- 010为attempt/order、attempt/event以及query/order、query/attempt、query/event建立RESTRICT外键，并为活动claim、租约、历史扫描和operation/sequence建立索引及唯一约束。
- delivery流程只调用批次6的 `verifyMembershipGrantInTransaction()`，不调用会员发放入口；MySQL测试逐表确认grant、会员流水、快照和quota累计字段不变。
- 本批不实现 `xpay_goods_deliver_notify` webhook，不调用真实微信，不运行生产migration，不部署。

### 2026-09-04：批次7第三轮定向修复与验收

- 终态转换先在订单锁、同一事务/connection中关闭活动query（stale、completed_at、清空lease），再推进订单version。历史query保留原operation/sequence/version；manual_review/delivered不允许活动query。确认窗口耗尽后迟到状态2/4均stale，四张支付表快照不变；并发转换只增加一次version。
- 010增加attempt `completion_source`、`claimed_at`、`finished_at`。direct_notify必须无query事件、query_count=0、success及合法dispatch/response/finish；query_confirmation必须绑定同attempt的applied状态4事件、正provide_time和独立重算的摘要。校验claimed <= dispatch <= finish、query claim <= observation <= completed；完成无活动lease。
- Query持久化并独立重算：user_id、observed_environment、request_env、response_env_type、observed_currency、observed_order_no、observed_provider_order_id、observed_provider_transaction_id、wechat_status、order_type、order_amount_fen、paid_amount_fen、paid_at_seconds、provided_at_seconds、queried_at_seconds、operation_id、query_sequence、claimed_order_version、observation_id；另校验order_id/attempt_id关联。21个独立字段/关联篡改fixture均被拒绝，恢复原值后历史可正常读取。
- Client接受原生204/null body、200空正文/空白正文；非法Content-Length、声明/读取超限、reader失败、非2xx均取消未消费资源；UTF-8错误在完整消费并释放后返回uncertain。cancel抛错不泄漏敏感值；真实ReadableStream超时取消/释放各一次、locked=false。
- 正式只读schema验收为 `npm run check:virtual-payment-delivery-schema`，并通过 `predev:api`接入标准API启动（虚拟支付关闭时不连接DB）。Store发货前也在已有connection检查。直接执行server/index.mjs会绕过npm启动钩子，因此不得作为绕过验收的发布方式；本轮未部署/启动实际API。
- `applyDeliveryMigration(connection)`只创建缺失表，前后执行exact-schema检查；已有错误结构返回固定 `PAYMENT_DELIVERY_SCHEMA_MISMATCH`，要求受控人工恢复，不自动DROP/ALTER。覆盖列顺序/类型/null/default、生成列表达式及STORED、索引唯一性/列顺序/可见性/方向、五个外键和引用/规则、引擎/排序规则。
- MySQL 8.0.46仅127.0.0.1:3308随机数据库实跑：第二表故障后第一表精确残留，修复故障重跑与全新SHOW CREATE TABLE一致；仅第二表场景可续跑；缺字段/错误索引/缺外键/错误生成表达式/两表之一不完整均拒绝，正式启动验收函数亦拒绝。两份010逐字一致、UTF-8有效且无BOM。
- MySQL还覆盖direct/query成功来源混淆、状态2伪成功、finished早于dispatch、跨订单关联、活动query终态关闭的affectedRows/commit/rollback故障（四表无部分推进）、release故障、同单并发、connectionLimit=1及不同用户不全局阻塞。会员权益快照/流水不变。
- 离线：批次1～7、认证/手机号/identity、会员MVP（含管理员赠送）、migration/DATETIME/事务核心、购书福利其余回归通过；`check:server:delivery`、修改/新增MJS语法、package解析及git diff --check通过。
- 既有问题不修复：`check:server`在membership-grant-schedule:525的LF/CRLF断言失败；单独Word API测试在:466 Object.keys(undefined/null)失败；book-benefit-production-preflight:120的LF断言失败。book-benefit-schema-manifest和production-exact-schema本次单独实跑通过，不把历史失败描述成本轮失败。
- 状态：第三轮定向修复完成，等待第三次独立攻击性复审。全局check:server不宣称通过；未运行HBuilderX/微信开发者工具，未调用真实微信。独立复审明确通过前禁止暂存、提交、推送、合并和部署。
- 清理已核验：随机测试数据库无残留；本轮容器及同名volume `codex-vp7-r3-f2c21ac9c386`已移除，3308无监听。两个旧容器保持原退出状态，未启动/停止/修改。分支仍为feature/virtual-payment-delivery-confirmation，HEAD/master/origin/master均为8077e5c91dc355db7ed3cb0ca48dfd39afdbacf1，暂存区为空。

### 2026-09-04：批次7第四轮最小修复

- 仅修改generated expression比较与真实启动入口，不调整状态机、attempt/query/canonical或010，不新增表、状态、011或依赖。
- 表达式按引号感知token比较：字面量、反引号标识符内容（空格/大小写/转义）原样保留；引号外忽略空白并统一关键字大小写。仅兼容MySQL输出的_utf8mb4字面量引导符、转义的字面量定界符、整个表达式/完整WHEN条件的冗余括号，IN列表和其他token保持精确比较。
- 正式assertDeliverySchema离线fixture：原始表达式与外部空白变化通过；claim ed、前后空格、Claimed、另一状态值、CASE条件、返回列、引用标识符内容和转义字面量变化均以固定脱敏schema mismatch拒绝。大小写采用更保守的精确合同比较，不依赖当前case-insensitive collation放宽。
- 覆盖上一轮启动说明：server/index.mjs实际直接启动路径在listen之前await同一个checkVirtualPaymentDeliverySchema，失败固定输出API_STARTUP_CHECK_FAILED并非零退出。遵循既有VIRTUAL_PAYMENT_ENABLED；移除predev:api重复钩子，保留独立只读验收命令和Store同connection检查。未运行migration或自动修表。
- 隔离MySQL8.0.46/127.0.0.1:3308测试：实际ALTER generated expression为claim ed后正式校验器与Store拒绝，notify=0，恢复后通过。npm run dev:api、直接Node、PM2等价直接Node（不是安装PM2）均实跑正确schema监听、缺010表/错误表达式/缺外键/数据库错误不监听且非零退出，输出不含测试凭据、token、SQL或连接串。
- connection清理：离线注入查询错误后唯一connection结束一次；真实启动检查完成后数据库PROCESSLIST不残留启动连接。测试服务使用随机本地端口并在结束后释放；Windows测试需允许终止其专用子进程树。
- 本轮专项离线及原有批次7MySQL套件通过；check:server:delivery、MJS语法、package解析、git diff --check通过。check:server仍在会员525行LF/CRLF断言失败；单独复跑Word466行Object.keys异常、购书福利preflight120行CRLF断言仍失败，未修改。
- 完成后等待下一次独立复审，不暂存、提交、推送、合并、部署；未调用真实微信或连接生产数据库。
- 第四轮最终套件通过（Store明确返回schema mismatch，Service按既有规则映射为PAYMENT_SERVICE_UNAVAILABLE，notify=0）。随机测试数据库已清理；本轮专用容器/volume为codex-vp7-r4-ae8d1047，验收后移除。首轮沙箱禁止taskkill导致的测试子进程已经精确核对父子关系后清理，没有操作其他Node进程。

### 2026-09-04：批次8小程序购买接入（等待独立审查）

#### 第一次审查后的三项最小修复

第二轮端点契约补齐（覆盖上一轮“必要字段”尚不完整的描述）：
- 只补客户端校验与fixture；记录归并、epoch/pause/resume/dispose和页面隔离未重构。create进入编排即复用validatePaymentParams检查mode、signData和两个64位小写hex签名的严格字符串类型及原有payload约束，原生调用前仍复用同一函数；不改字符串、不补默认值。
- entitlement增加membershipStartedAt/membershipExpiresAt严格toISOString字符串格式及start < end，idempotent严格boolean；不要求deliveryStatus、不重新计算30天账本。delivery增加四个严格boolean，confirming/manualReview/retryable分别且仅当状态为confirming/manual_review/retryable_failed时为true，其余状态三者全false。
- 表驱动非法fixture：create 43、GET 18、reconcile 18、entitlement 29、delivery 49项全部拒绝，拒绝响应后新增网络/原生调用全部为0。完整购买测试中的累计invoke/reconcile/entitlement/refresh/delivery分别为0/0/0/0/0、1/0/0/0/0、1/1/0/0/0、1/1/1/0/0、1/1/1/1/1；delivery收到错误前会员已可靠granted并刷新，保留该事实、不写delivered成功。
- 正常四种delivery状态、支付参数原样传递、所有原重复记录/生命周期fixture保持通过。第二轮仅修改两个实现JS、两个测试MJS及项目文档。check:miniapp、check:server:delivery、三份专项、JS/MJS与Vue脚本语法、package解析及git diff --check通过；三个既有门禁问题仍保留，HBuilderX/微信预览仍待sandbox联调前验证。未改服务端/migration、未暂存提交推送部署或真实微信调用。

- 恢复记录先校验整个集合，再按clientRequestId归并并反向检查orderNo唯一归属。同意图允许空orderNo与已知orderNo归并；mayHaveInvoked取OR、创建时间取最早、更新时间取最新，冲突提示重建为unknown。完整校验后才写回规范集合，写回失败停止；冲突/损坏不删除，固定提示“本地购买记录异常，请查询订单或联系客服”。
- 原始true/false攻击fixture两种顺序及三条重复记录均规范为一条true；包括首次支付在内原生调用总数始终为1。两种ID映射冲突、归属/类型损坏、归并写回失败均在创建/支付前拒绝；正常多订单仍通过。
- 按端点拆分编排所需响应校验：create/GET/reconcile要求orderNo及paymentStatus、entitlementStatus、deliveryStatus，校验枚举和跨状态关系；entitlement只要求其正式orderNo、paid/granted，不要求deliveryStatus；delivery要求paid/granted和合法deliveryStatus。支付参数仍在原生调用前按既有规则校验，不补缺省状态。
- GET paid/granted但deliveryStatus缺失、类型错、未知或矛盾时固定安全失败；测试中reconcile、entitlement、权益刷新、delivery和成功展示均为0，本地不写成功。
- Controller使用epoch和每run身份：pause递增代次并取消自有请求/原生回调等待计时器，resume不复活旧代次；dispose永久停用。每个异步返回后检查代次，失效结果安静结束；finally仅能释放自己持有的共享锁。中止客户端等待不意味着取消服务端订单或关闭原生支付弹窗。
- 页面分别记录隐藏/卸载和代次。卸载后旧run的catch/finally不再修改loading、message、records、成功状态或reloadRecords；旧GET在pause/resume后不得reconcile，新run可独立查询且锁不受旧finally影响。新增测试覆盖迟到GET、login code、create、grant、refresh、delivery及原生success/fail回调。
- 本轮check:miniapp、三份专项测试、check:server:delivery、登录API、会员MVP、entitlement service/routes、购书福利兑换/UI回归通过；JS/MJS及Vue脚本语法、package解析和diff空白检查通过。三个既有失败仍为会员525行CRLF、Word466行Object.keys、购书福利preflight120行CRLF，未修改。
- 本轮仅改三个批次8实现文件、三份专项测试及三份项目文档；没有改server/migration/package.json或引入依赖。HBuilderX完整构建/微信开发者工具仍是sandbox联调前置，未宣称完成；未调用真实微信、未部署、未暂存/提交/推送/合并，等待聚焦独立复审。

- 基线51897c4ef2b5e0cc64d794773f8650e8f6722001，分支feature/virtual-payment-miniapp-purchase。服务端及migration未修改，未新增依赖。
- 新增pages/learning-benefits/index.vue，复用现有蓝白样式；我的学习权益区域及详情额度不足以navigateTo进入。详情返回复用原查词请求ID刷新权限。页面展示30天/¥30.00/非自动续费/会员不限次数；有效会员提示顺延30天，无邀请入口。
- virtual-payment-api-client.js使用现有auth session及同一个明确配置的开发后端，缺配置/生产域名回退/release均fail closed；不改变全局回退规则。购买前校验微信运行时、android/harmony/windows和requestVirtualPayment能力；devtools不冒充android。auth-api-client仅导出已有微信login code帮助函数。
- 正式时序：确认弹窗→新login code→保存购买意图→创建/幂等恢复订单→保存orderNo→持久化mayHaveInvoked→原样传递服务端signData及签名→所有回调仅作为查询提示→GET→必要时新login code reconcile→可靠paid后entitlement→granted立即刷新权益→delivery。每次只有一个共享购买Promise，不后台新建或重新支付。
- 每次查询最多一次GET、一次必要reconcile及必要发放/发货请求，无无限轮询。HTTP有超时，原生回调等待有界；离页后不继续推进后续请求，回到页面按本地记录手动恢复。granted后跳过reconcile及entitlement；delivery confirming显示“会员已到账，订单确认中”，manual_review仅显示安全处理提示，仍允许主动另购。实际微信弹窗生命周期及长时间无回调必须后续真机验证。
- 本地key按sandbox、后端URL和项目userId隔离。记录白名单为userId/environment/clientRequestId/orderNo/mayHaveInvoked/createdAt/updatedAt/hint；不存loginCode/paymentParams/signData/签名/openid/sessionKey/密钥/token/provider交易号/原始错误。写入后读回验证，任何调用支付前必要保存失败均不拉起微信；不静默淘汰未确认旧单，本批不自动清理历史记录。
- cancel和未知保留原单，不标failed/closed；默认“查询上次购买结果”。“仍要另购30天会员”显示用户确认的双单可能分别到账并顺延警告，取消弹窗不创建；确认才生成新意图，新旧记录互不覆盖。创建响应中断且未可能调用微信时复用原clientRequestId；可能调用标记一旦写入，即使崩溃发生在真正调用前也只能查旧单。
- 自动测试：test-miniapp-virtual-payment-client.mjs、test-miniapp-virtual-payment-purchase.mjs、test-miniapp-learning-benefits.mjs已接入test:miniapp:purchase和check:miniapp。覆盖请求契约、精确空正文、原签名字符串透传、敏感字段不落盘、三处存储失败、单Promise、防自动重付、取消/明确另购/恢复、数值2/3拒绝、grant响应中断恢复、granted跳过重复操作、用户/环境隔离、平台限制、页面脚本及生命周期。
- check:miniapp（含原手机号登录及音频检查）、check:server:delivery、会员MVP（含管理员）及购书福利兑换/UI测试通过。check:server在既有会员test-membership-grant-schedule.mjs:525 LF/CRLF断言失败；单独Word API:466 Object.keys(undefined/null)、购书福利production-preflight:120 CRLF断言仍失败，均未修复。
- Vue脚本通过node语法检查，但未运行HBuilderX完整uni-app构建、微信开发者工具页面预览或sandbox真机交易。本轮没有调用真实微信、部署、运行migration、操作MySQL或提交/推送。后续需验证页面导航/返回权益刷新、微信弹窗成功/取消/挂起、Android/鸿蒙/Windows能力及iOS/devtools禁用行为。
- 跨设备或清空storage后的订单找回：批次9上线前必需能力，本批不实现；本地恢复不承诺覆盖这些情况。当前仅交付代码与离线验证，等待独立审查。

### 2026-09-10 sandbox 双商品兼容（待独立复审）

- 30天会员的正式商品快照保持3000分、CNY、数量1和2592000秒不变；新增100分测试快照只由独立sandbox的显式开关及独立productId选择。客户端仍不提交价格或productId，服务端创建订单、签名、对账、权益和发货按订单的固定商品快照逐层校验。
- 服务端新增配置名`VIRTUAL_PAYMENT_SANDBOX_TEST_PRODUCT_ENABLED`和`WECHAT_VIRTUAL_PAYMENT_SANDBOX_TEST_PRODUCT_ID`。开关默认关闭；开启时测试productId必填且不得与30元productId相同。生产NODE_ENV下原有sandbox禁用门禁不变。
- 小程序仅在development、API基址精确为`https://sandbox-api.baxiaota.com`且客户端测试开关为true时显示¥1.00并接受100分支付参数；任一条件不成立即使用原¥30.00展示和3000分校验。创建请求仍只有sku，不含金额。
- 测试结束后优先关闭服务端和客户端测试开关并重新编译development包；历史100分订单的查询、对账、发放与发货只按订单已保存快照恢复，不依赖测试productId仍在当前配置中。微信后台可停用测试道具；不得删除订单、grant、权益流水、delivery attempt、query或退款证据。

## 2026-09-11：`admin.baxiaota.com` 退役记录

- 域名工作从 `master`、`origin/master` 和 HEAD 共同提交 `bc4216b1c41c279065cdb9884e532ebc38eadfae` 的干净状态创建 `codex/retire-admin-subdomain`；支付双商品代码已合入该基线但未部署，域名任务未部署支付代码、未运行 migration、未修改 sandbox 支付配置或订单、未创建新支付。
- 本地全仓在排除 `.git`、`node_modules`、`unpackage`、`dist`、build、缓存和临时目录后，对 `admin.baxiaota.com` 大小写不敏感搜索为 0；补查 ignored/untracked 内容仍为 0。生产 API 发布目录、`/var/www/pictographic-admin` 和 PM2 id 7 的脱敏环境检查也均为 0。
- 小程序 production API 固定为 `https://baxiaota.com`；登录、词条、收藏、最近学习、权益、购书福利和虚拟支付客户端共用该基址。后台 production 使用同源 `/api/...`，H5 base 为 `/admin/`。服务端微信登录及虚拟支付只主动访问微信官方 API，未配置旧域名回调。
- 退役前 Nginx 的 admin HTTP/HTTPS server 块均在 server 层固定 302 到 `https://baxiaota.com/admin/`，无 location、root、alias 或 proxy_pass；正式 `/admin/` 由 `/var/www/pictographic-admin/` 提供，正式 `/api/` 实际反代 `127.0.0.1:3002`。
- 两周共享访问日志虽不记录 Host，但固定 154 字节 302 与 admin Nginx 响应一致；脱敏分类未发现 MicroMessenger、WeChat DevTools、servicewechat 来源，也未发现 words、user、virtual-payment 或 admin-api 业务路由。大量 `/other` 与异常 POST 视为扫描流量，不能单独作为业务依赖。
- 微信平台原 request 合法域名包含 admin、主域名和 sandbox；2026-09-11 已只移除 `https://admin.baxiaota.com`，保留另外两项。uploadFile/downloadFile 只使用主域名，socket/UDP/TCP/业务域名为空，消息推送未启用。删除后真机登录、重新登录和会员权益读取正常；`study` 无结果经公开只读 GET 证实为 sandbox `count=0`，不是域名失败。
- 微信虚拟支付基础配置没有回调 URL，消息推送未配置；腾讯云 VOD 回调 URL 未设置，仅有腾讯默认播放域名，Referer 与 Key 防盗链均关闭且无规则。DNSPod 中 admin 与主域名原指向同一 IP；SSL 控制台两张证书均未托管且自动续费关闭。
- admin 证书只覆盖 `admin.baxiaota.com`，北京时间 2026-09-17 07:59:59 到期；主证书只覆盖 `baxiaota.com`、`www.baxiaota.com`，北京时间 2026-09-21 07:59:59 到期。主证书不覆盖 admin。Certbot 只管理 sandbox 证书，服务器 cron/systemd 未发现 admin 续签配置。
- 2026-09-11 已删除 DNSPod 中唯一的 `admin` A 记录；1.1.1.1、8.8.8.8、223.5.5.5 均返回名称不存在，主域名与 sandbox 仍解析到原服务器。`_dnsauth.admin` 暂留，`@`、`_dnsauth`、`sandbox-api` 未修改。
- 原启用项 `/etc/nginx/sites-enabled/pictographic-admin` 已确认是指向 `/etc/nginx/sites-available/pictographic-admin` 的软链接。取得明确授权后仅 unlink 该软链接；`nginx -t` syntax/test 成功后执行平滑 reload。随后 `systemctl is-active nginx` 为 active，`nginx -T` 返回 `NO_ACTIVE_ADMIN_VHOST`。
- 重载后公网只读回归：`https://baxiaota.com/`、`https://baxiaota.com/admin/`、`https://baxiaota.com/api/health`、`https://sandbox-api.baxiaota.com/api/health` 均为 HTTP 200，TLS verify result 0；admin 公共 DNS 仍为不存在。
- 当前技术结论：旧 admin 子域名的业务流量入口和 Nginx vhost 已退役。保留 sites-available 原配置与旧证书作为短期回退材料；回退窗口结束后再单独授权清理 `_dnsauth.admin`、原配置和旧证书。主域名证书必须独立及时续签。

### 2026-09-11：主域名免费证书更换

- 腾讯云重新签发 90 天免费证书，Subject 为 `CN=baxiaota.com`，SAN 为 `baxiaota.com`、`www.baxiaota.com`，签发者为 `TrustAsia DV TLS RSA CA 2024`，北京时间有效期为 2026-09-11 12:00:00 至 2026-12-10 11:59:59。
- Windows 下载包中的 `baxiaota.com_bundle.crt` 已先通过 .NET X509 只读检查；未读取或输出 `baxiaota.com.key` 内容。因公网 22 端口从本机连接超时，改用腾讯云 OrcaTerm 文件管理器上传至权限为 700 的 `/home/ubuntu/ssl-staging-baxiaota-20260911`。
- 上传后的公钥证书再次由 OpenSSL 只读确认 Subject、Issuer、有效期和 SAN；暂存私钥权限设为 600，证书权限设为 644。部署前将原线上证书和私钥逐文件备份到权限为 700 的 `/etc/nginx/ssl/baxiaota.com/backup-20260911-before-renewal`，没有输出私钥内容。
- 使用 `install` 将新证书以 root:root/644、新私钥以 root:root/600 精确替换原 Nginx 引用文件；`nginx -t` 成功后才平滑 reload，`systemctl is-active nginx` 返回 active。
- 公网实际提供的证书已确认是上述新证书；`https://baxiaota.com/`、`https://baxiaota.com/admin/`、`https://baxiaota.com/api/health` 均返回 HTTP 200 且 TLS verify result 为 0。
- 该免费证书不具备本地 Nginx 自动续期能力，必须在 2026-12-10 到期前再次人工申请、下载、备份、替换和验证。旧 `admin.baxiaota.com` 证书无需续期；主证书仍不覆盖已退役的 admin 子域名。
- 当前保留新证书上传暂存副本、旧主证书回滚备份、旧 admin sites-available 配置和旧 admin 证书，均待各自回退窗口结束后另行取得明确授权再清理；本次未部署支付代码、未运行 migration、未修改 sandbox 支付配置或订单。

### 2026-09-14：虚拟支付消息推送接收链路（待独立复审）

- 基线 `2a5469e1b019c960954031f74c5d717e96fe4345`，分支 `feature/virtual-payment-delivery-message-push`。新增独立公开 GET/POST 路由，未削弱现有用户 JWT 路由。
- 环境变量：`VIRTUAL_PAYMENT_WECHAT_MESSAGE_ENABLED`、`WECHAT_VIRTUAL_PAYMENT_MESSAGE_TOKEN`、`WECHAT_VIRTUAL_PAYMENT_MESSAGE_ORIGINAL_ID`、`WECHAT_VIRTUAL_PAYMENT_MESSAGE_FORMAT=json`；同时严格要求原有 `NODE_ENV=development`、`VIRTUAL_PAYMENT_ENABLED=true`、`VIRTUAL_PAYMENT_ENV=sandbox`。
- GET 只接受唯一的 signature/timestamp/nonce/echostr，按 Token+timestamp+nonce 排序计算 SHA-1 并恒定时间比较；POST 只接受唯一 signature/timestamp/nonce，验签早于正文读取与业务字段解析。
- POST 使用独立 16 KiB 原始字节读取器，仅接受 JSON，并对 error/aborted/提前 close 做单次结算和监听器清理；严格校验根语义、`MsgType=event`、`Event=xpay_goods_deliver_notify`、Env=1、原始 ID、身份绑定、订单号、商品 ID 和数量。`GoodsInfo.Attach` 必须是非空安全字符串，parser 先要求它等于已加载订单号，Store 再在事务内要求它等于锁定订单的 `orderNo`。可选 `TeamInfo` 必须是普通对象，ActivityId/TeamId 按 String、TeamType/TeamAction 按 Number 验证，未知扩展字段忽略；不假定 OrigPrice/ActualPrice 存在。可选 `WeChatPayInfo` 校验 MchOrderNo、TransactionId、PaidTime。
- 事件类型为 `xpay_goods_deliver_notify`；event key 是 `wechat_goods_delivery:` 加稳定订单语义摘要，不使用 URL nonce；payload hash 覆盖 userId、订单、Attach、商品、本地不可变价格快照、MchOrderNo、交易号和支付时间等可从订单与事件列重建的可信事实，不保存原始请求。重复消息仍重新校验 Attach 后才能递增 `received_count`；相同 event key 的不同 Attach 事实整体回滚。MchOrderNo 写入事件 `provider_order_id`，与订单中的微信 `wx_order_id` 语义分离，不做错误等值比较。
- entitlement、message callback、delivery claim/recovery 及共享事务 helper 均按订单行 → 会员调度/会员记录 → delivery attempt/query → payment event 的固定顺序加锁，且全部使用同一事务连接。活动 attempt 存在时回调冲突回滚且不修改 attempt；否则校验重复事实、递增 received_count、补齐 paid、复用 `membership_grant:wechat_order:<orderNo>` 发放会员，并将 not_ready/pending/retryable_failed/manual_review 安全收口到 delivered；已经 delivered 的迟到消息只补事件。成功路径不调用 `notify_provide_goods`。
- 消息配置有效启用时，用户 `/delivery` 先建立固定 60 秒消息主路径窗口，期间不创建主动发货 attempt；到期后才恢复既有 notify 兜底。订单锁保证消息与兜底只有一个方向取得执行权。消息配置关闭时原行为不变；原 query_order/entitlement/delivery 对 `providerOrderId` 非空的门禁保持不变。
- 已增加三套离线专项测试及一套隔离 MySQL 集成脚本，覆盖 Attach/TeamInfo、官方最小/嵌套消息、扩展字段、MchOrderNo、签名/配置/格式、首次/重复/冲突/并发、granted/manual_review/delivered、活动 attempt、60 秒仲裁、敏感响应与 notify=0。2026-09-14 第二次复审修复后使用无共享卷的本机 MySQL 8.0.46 临时容器实跑：7张相关表均为 InnoDB；所有 settled rejection 检查自身及有限 cause 链，拒绝死锁、锁等待、1213/1205和包装后的数据库事务失败，只按场景允许显式业务冲突；两个真实连接上的 entitlement/message、message/到期 fallback 及同用户1元+30元两订单并发均通过。双订单形成 `2026-09-14T08:00:00Z → 2026-10-14T08:00:00Z → 2026-11-13T08:00:00Z` 两段连续会员区间，累计5184000秒。生产 `deliverOwnedOrder()` 经一次 fake notify 的 `VIRTUAL_PAYMENT_UNEXPECTED_RESPONSE` 形成 confirming/uncertain，随后消息冲突回滚且不二次 notify；claimed、dispatching、uncertain、confirming 均不被消息覆盖；真实会员写入后注入失败时订单、grant、流水、事件、attempt/query 和 received_count 全部回滚。脚本查询确认随机测试库已删除，随后明确停止并删除容器，`127.0.0.1:3308` 无监听。AES 安全模式仍未实现，是生产上线前限制。
- 本轮不执行 migration、不访问服务器或微信真实接口、不修改当前 ¥1 订单或数据库，不暂存、提交、推送、合并或部署。

### 2026-09-14：微信虚拟支付发货消息沙箱部署与验收

- 代码基线：PR #37 已合并至 `master`，合并提交为 `61b24064d8eb74ceded2454085206d8f8b7c2679`，功能提交为 `4affc29254a99cf94bf2d936803c03f59d77a2ef`。本次部署功能为 `xpay_goods_deliver_notify` 沙箱明文 JSON 消息回调，主回调与 60 秒后的 `query_order` / `notify_provide_goods` 备用链路继续共存。
- 沙箱部署：当前 release 为 `/srv/pictographic-sandbox/releases/61b24064d8eb74ceded2454085206d8f8b7c2679`；`pictographic-sandbox.service` 以 `pictosbx` 用户运行并监听 `127.0.0.1:3101`，公网域名为 `https://sandbox-api.baxiaota.com`，`/api/health` 返回 HTTP 200。本次只操作 `pictographic-sandbox`，生产环境未修改。
- Nginx：沙箱配置只新增精确路径 `/api/wechat/virtual-payment/message`，代理至 `http://127.0.0.1:3101`。GET、POST 进入应用，OPTIONS 由应用返回 405；未放宽管理员接口或其他 API。
- 配置：仅新增/启用环境变量名 `VIRTUAL_PAYMENT_WECHAT_MESSAGE_ENABLED`、`WECHAT_VIRTUAL_PAYMENT_MESSAGE_TOKEN`、`WECHAT_VIRTUAL_PAYMENT_MESSAGE_ORIGINAL_ID`、`WECHAT_VIRTUAL_PAYMENT_MESSAGE_FORMAT`，本文不记录其值。运行边界为 `NODE_ENV=development`、`VIRTUAL_PAYMENT_ENV=sandbox`、`VIRTUAL_PAYMENT_ENABLED=true`、`VIRTUAL_PAYMENT_SANDBOX_TEST_PRODUCT_ENABLED=true`、明文 JSON 和推送 `Env=1`。微信后台 URL 验证成功，服务器记录签名 GET HTTP 200。
- 真实 ¥1 沙箱验收：经用户明确授权，于 2026-09-14 23:32 CST 左右完成一笔新的沙箱测试支付，数据库 UTC 时间约为 2026-09-14 15:32。微信 POST 回调返回 HTTP 200；订单最终为 `payment_status=paid`、`entitlement_status=granted`、`delivery_status=delivered`，`entitlement_granted_at` 与 `delivered_at` 均在回调后约 1 秒内完成。`xpay_goods_deliver_notify` 事件为 `processing_status=processed`、`event_rows=1`、`received_count=1`、`last_error_code=NULL`，事件记录中存在 MchOrderNo 和 provider transaction 事实。delivery attempt 与 delivery query 数量均为 0，该订单未调用 `notify_provide_goods`；会员有效期由 2026-11-05 顺延至 2026-12-05。本文未记录完整订单号或交易号。
- 前端幂等恢复：用户对最新订单点击一次“查询购买结果”后，页面由“支付结果尚未确认”更新为“会员已到账”。该操作只产生订单读取请求；数据库仍为 paid/granted/delivered，attempt 与 query 均为 0，message event 仍为 1 条且 `received_count=1`，没有再次扣款或重复发放会员。
- 双商品共存：¥30 标准商品与 ¥1 沙箱测试商品未发生跨订单冲突，会员权益按订单幂等累加。本轮未关闭或修改 ¥30 标准商品规则；¥1 商品继续受 development+sandbox 配置限制，现有历史订单未删除或人工篡改。
- 回滚与清理：保留受限回滚材料 `/srv/pictographic-sandbox/releases/bc4216b1c41c279065cdb9884e532ebc38eadfae`、`/etc/systemd/system/pictographic-sandbox.service.before-61b24064`、`/etc/nginx/sites-available/pictographic-sandbox.before-vp-message-20260914`、`/etc/pictographic-sandbox/api.env.before-vp-message-20260914`，不在本文记录其内容。部署归档、服务器 `/tmp` 临时文件和本地临时归档均已删除；Windows 剪贴板中的消息 Token 已被覆盖。
- 上线限制：当前仅完成 development + sandbox + `Env=1` + 明文 JSON；AES 安全模式尚未实现，不允许据此启用生产消息推送。本轮未修改生产 API、生产数据库、生产 Nginx、生产 systemd/PM2，未执行生产 migration，migration 与 lockfile 均未修改。生产启用必须作为独立批次开发、审查和部署。

### 2026-09-15：虚拟支付发货消息 AES 传输适配（待独立复审）

- 基线为 `49eb8729661cea2a6d16730d8a82f497e6aad8f2`，分支为 `feature/virtual-payment-message-aes`。新增独立 `virtual-payment-message-crypto.mjs`，只处理AES POST查询、SHA-1 `msg_signature`、AES-256-CBC解密、AppID校验、成功JSON加密和响应签名；未修改Store、订单、会员或发货状态机。
- 配置新增 `WECHAT_VIRTUAL_PAYMENT_MESSAGE_MODE=plaintext|aes` 和 `WECHAT_VIRTUAL_PAYMENT_MESSAGE_ENCODING_AES_KEY`。模式必须显式指定；plaintext不读取AES Key，aes要求43字符EncodingAESKey严格解码为32字节，并要求合法 `WECHAT_MINIAPP_APPID`。原Token、原始ID、JSON格式及 development+sandbox+Env=1 门禁保持不变，production继续fail closed。
- AES POST只接受唯一的 `encrypt_type=aes`、`msg_signature`、timestamp、nonce，并兼容唯一的signature、openid；未知或重复参数拒绝。读取仍受16 KiB上限和严格UTF-8/JSON约束，验签后才解密；外层原始ID及可选query openid均与解密正文绑定。
- 解密严格执行EncodingAESKey补`=`、AES-256-CBC、Key前16字节IV、关闭自动padding、微信32字节PKCS#7、16字节随机前缀、4字节大端消息长度和AppID尾部结构校验。解密正文必须是严格UTF-8普通JSON对象，随后复用原 `normalizeWechatGoodsDeliveryMessage()` 和同一Store事务。
- AES成功响应加密原 `{"ErrCode":0,"ErrMsg":"success"}`，返回Encrypt、MsgSignature、TimeStamp、Nonce；plaintext成功响应保持不变。失败响应仍固定且不记录Token、Key、密文、解密正文、OpenID、完整订单号或交易号。
- crypto、message、Store和route专项测试及 `check:server:delivery`、`check:miniapp` 均通过。本轮未连接数据库、服务器或微信接口，未执行真实支付、migration、部署或微信后台变更；AES尚未经过真实微信沙箱联调，不允许据此启用生产消息推送。
- 独立复审修复：AES外层 `ToUserName` 改为必填字符串并严格匹配原始ID，缺失、null、数字、对象和不匹配均在身份/订单/Store调用前拒绝；PKCS#7移除前要求完整解密缓冲区为32字节整数倍，AES层合法但解密为48字节的报文被拒绝。因当前工作区未提供可可靠转录的官方PDF示例，测试改用一次性独立Node crypto编码器基于全假值生成并硬编码的密文和签名；路由成功请求不调用生产加密器，生产响应由测试端独立计算SHA-1、执行AES-256-CBC解密并校验padding、随机前缀、4字节长度、消息和AppID。
- EncodingAESKey兼容修复：微信后台可能生成43位标准Base64字符、补`=`后解码为32字节但未使用低位非零的文本。Key入口不再要求规范重编码文本完全相等，仍严格要求类型、长度、标准字符集和32字节结果；密文的严格Base64及其余密码学、配置和业务门禁未放宽。回归使用全假值固定非规范Key，独立证明其解码结果、非规范性、配置接入和加解密成功，未读取或记录真实Key。

### 2026-09-15：微信虚拟支付发货消息 AES 沙箱部署与验收

- 代码基线：AES传输适配功能提交为 `4f5cbcc75d9a73a03de824b6c837595d7a376001`，经 PR #39 合并，合并提交为 `428be01541463b16621ec1dd65cc186c7f0d6130`；微信后台真实生成EncodingAESKey的兼容修复提交为 `447fb4acf386c6a41e734fe761f822eea8c76e80`，经 PR #40 合并。PR #40及本次部署基线为 `1a94c54ce6604197ebd31c8a0f5730e7e67e44fa`。
- EncodingAESKey兼容问题：在不记录原值、片段或末字符的前提下，确认微信后台随机生成的Key长度为43、符合标准Base64字符集、补`=`后可解码为32字节，但规范重编码文本与原文本不同。根因是原实现错误要求解码后的重编码文本完全相同；修复后仍要求43位标准Base64字符且补`=`后恰好解码为32字节，不再要求未使用低位规范化。消息 `Encrypt` 密文仍执行严格规范Base64校验，AES、签名、AppID、32字节PKCS#7、UTF-8、JSON及正文边界均未放宽。
- 沙箱部署：当前release为 `/srv/pictographic-sandbox/releases/1a94c54ce6604197ebd31c8a0f5730e7e67e44fa`；`pictographic-sandbox.service` 以 `pictosbx` 用户运行并监听 `127.0.0.1:3101`，公网域名为 `https://sandbox-api.baxiaota.com`，消息入口为 `/api/wechat/virtual-payment/message`。微信后台采用JSON数据格式和安全模式，服务器已配置 `WECHAT_VIRTUAL_PAYMENT_MESSAGE_MODE=aes` 及 `WECHAT_VIRTUAL_PAYMENT_MESSAGE_ENCODING_AES_KEY`，本文仅记录变量名和已配置状态。配置保存验证GET与 `/api/health` 均返回HTTP 200；Nginx未扩大路径或权限，本次未执行migration。
- 真实 ¥1 AES沙箱验收：经用户明确授权，仅完成一笔新的 ¥1 沙箱测试支付，未执行 ¥30 支付或重复购买。支付时间为 2026-09-15 07:10:06 UTC（2026-09-15 15:10:06 CST），微信AES POST于 2026-09-15 15:10:07 CST到达 `/api/wechat/virtual-payment/message` 并返回HTTP 200。订单最终为 `paid / granted / delivered`，并于 `2026-09-15 07:10:08 UTC` 完成会员授予和发货确认；错误码为NULL、版本为4，微信交易号事实存在；`xpay_goods_deliver_notify` 事件状态为 `processed`、`received_count=1`，事件中的MchOrderNo和交易号事实存在。delivery attempt与delivery query数量均为0，未调用主动 `notify_provide_goods` 备用链路；会员有效期由 2026-12-05 顺延至 2027-01-04。小程序本机记录经一次查询后显示“会员已到账”；截至 2026-09-15 07:15:54 UTC仍只有一次回调、无微信重试，systemd journal无错误且服务保持active。本文未记录订单号、商户订单号、交易号或用户身份值。
- 清理与回滚：服务器 `/tmp` 中的部署压缩包、候选文件和健康检查临时文件已清理，Windows本地部署压缩包已删除；Windows当前剪贴板及剪贴板历史已清理，暂存真实AES Key的本地文本已删除或关闭且未保存。服务器生效环境文件权限为 `root:pictosbx 640`，回滚环境备份为 `root:root 600`，systemd回滚备份为 `root:root 644`。旧release及必要回滚材料继续保留，包括 `/etc/pictographic-sandbox/api.env.plaintext-1a94c54`、`/etc/pictographic-sandbox/api.env.keyed-plaintext-1a94c54`、`/etc/systemd/system/pictographic-sandbox.service.before-1a94c54`；本文未读取或记录其内容。
- 上线边界：本次仅完成 `development + sandbox + Env=1` 的真实AES沙箱验收。¥1与¥30仍为沙箱双商品，不代表¥30生产支付上线；production虚拟支付继续fail closed。本次未修改生产服务器、生产数据库或生产Nginx，也未将沙箱验收描述为生产验收；真正的 `production + Env=0` 支持、配置、安全复审和上线仍属于后续独立批次。

### 2026-09-15：虚拟支付 production / Env=0 支持（待独立复审）

- 权威环境模型：`VIRTUAL_PAYMENT_ENV=sandbox` 唯一派生 `environment=sandbox`、请求/消息 `Env=1`、查询响应 `env_type=2`；`production` 唯一派生 `environment=production`、`Env=0`、`env_type=1`。production支付只允许 `NODE_ENV=production`，sandbox仍禁止在production Node环境启用；支付关闭时不读取支付秘密。
- production配置使用独立的 `WECHAT_VIRTUAL_PAYMENT_PRODUCTION_OFFER_ID`、`WECHAT_VIRTUAL_PAYMENT_PRODUCTION_PRODUCT_ID`、`WECHAT_VIRTUAL_PAYMENT_PRODUCTION_APP_KEY`，固定现有¥30、CNY、数量1、30天会员商品，不读取sandbox用户白名单，并拒绝启用¥1测试商品。未使用的sandbox变量存在不影响production选择。
- 服务端同一套签名、session、微信Client、Service、Store、对账、发货和消息链路按权威环境事实运行；订单、canonical fact、event及delivery query均保存或校验对应环境。production消息仅允许JSON AES，继续复用原身份绑定、商品/订单事实、幂等事务、会员grant和发货状态机；AES算法及16 KiB正文边界未修改。
- 小程序production仅允许release包与正式API域名，支付参数必须为Env=0和¥30；sandbox继续保留development、develop/trial、Env=1及¥1/¥30行为。本地恢复记录键包含环境，production不读取sandbox订单记录。
- production readiness在虚拟支付启用时额外校验production/Env=0/¥30、独立Offer/Product/AppKey、禁用¥1以及JSON AES消息配置；错误不输出秘密，检查不加入 `/api/health`。本节仅记录代码和本地测试工作，不代表production已部署、已配置微信后台或已完成真实支付验收。
- 离线验证：虚拟支付config、session、signing、client、Service、Store、reconciliation、delivery、message及小程序购买测试均通过，`check:server:delivery` 与 `check:miniapp` 通过；修改的JS/MJS语法、`package.json`解析和Git空白检查通过。已在本地Docker的MySQL `8.0.46`临时容器中执行隔离测试，容器仅绑定`127.0.0.1:3308`且未配置持久卷；基础schema/约束、Order Store、Reconciliation、Entitlement、Delivery、Message六套MySQL集成测试均真实执行并以退出码0通过，覆盖production/Env=0订单写入、production ¥1拒绝、恢复环境隔离，以及共用Store路径上的真实InnoDB并发与锁、重复事件、事务回滚、会员顺延和消息/备用发货竞争。所有随机测试数据库均已删除，最终`SHOW DATABASES`检查退出码为0且未发现六种命名格式的测试库残留；临时容器已删除，3308端口已释放，临时测试环境变量和随机密码变量已清除。测试未连接真实沙箱数据库、生产数据库、服务器或微信接口。完整`check:server`仍被既有membership revoke缩进敏感断言阻断，`check:production`仍被既有learning-benefits页面文案发布策略门禁阻断；当前不能宣称production-ready，且未进行真实production/Env=0配置、微信后台配置、真实生产回调或真实生产支付验收，不允许据此部署生产。


### 2026-10-11：巴小塔入口与容器（待独立审查）

- 分支 codex/baxiaota-entry-container，HEAD b12509e8695514189df03af4d8caf7222152a336 未变。初始仅 manifest.json 标为修改，保留原内容；本批最终仅增量加入 mp-weixin.optimization.subPackages=true。
- 首页挂载独立 BaxiaotaEntry.vue，以实际 BottomNav 顶部和页面窗口限制80×110px浮窗；保留原 onShow 刷新。活动区动态样式采用 CSS 字符串，原生区域布局完成后再挂载 movable-view，修正首次定位尺寸问题。
- 新增 game-baxiaota 普通分包，navigateTo 进入；返回复用栈内首页，否则 reLaunch 固定首页。没有迁移完整游戏、教学或暂停。
- 原透明图未变，发布副本212×264、32,603 bytes，较928,418 bytes原图减少约96.5%。发行编译分包4,672 bytes（目录文件统计，非上传包大小）。
- 开发/发行编译、专项测试、静态检查、模拟器原生事件和桌面鼠标进入返回通过。原生词卡点击使用仅内存夹具；未更改词库 API。长页面程序化滚动到200px后拖浮窗仍保持200px，真实手指页面滑动与真机键盘/安全区尚待人工补验。
- 未暂存、提交、推送、上传或部署；独立审查未执行。文件清单、配置差异、产物体积和逐项验收见 docs/development/BAXIAOTA_ENTRY_BATCH1_2026-10-11.md。

### 2026-10-11：巴小塔独立审查 P2 最小修复

当前第一批状态更新：**源码复审及真机验收通过，待版本提交**。用户最终确认 iPhone 12 上页面正常滚动、浮窗保持屏幕位置、不误打开游戏及其他本轮真机项目均通过；对应北京时间2026-10-11 23:02:03含P2修复的最终预览版本，iOS/微信版本未提供。以下待复审/未暂存描述保留为此前阶段记录。本轮仅按明确路径暂存已审查的12个文件，manifest文本差异仅为分包优化三行，其余原配置保留；不提交/推送/正式上传/审核/发布/部署，不进入完整游戏迁移。详见开发记录最终验收章节。

- 后续用户真机验收：北京时间23:02:03编译的最终 P2 预览版本，iPhone 12 的拖动吸边、防误开、浮窗外滑动、搜索与键盘显隐、进入返回、双指触摸与切后台恢复均由用户确认无问题。iOS/微信版本未提供，其他设备与单独冷启动定位不据此认定通过；保持待针对性复审、未暂存/提交，未正式上传/审核/发布，仅生成预览包。具体反馈见开发记录。

- 按用户指定审查项修复首页 BottomNav 测量乱序；序号在 nextTick 前捕获，onHide/onUnload 失效，结果只写入最新有效首页。保持实际测量、边界夹持和首页业务方法。
- 专项测试执行实际页面方法，以回调队列控制新旧返回与 nextTick 顺序；实际 visible/active watcher、聚焦/失焦与键盘监听方法、多触点两个事件序列通过。该证据不替代 Vue/native 调度及真机操作。
- AGENTS.md 静态/内容检查通过；开发22:47:48、发行22:48:30重新编译成功，dev/build 产物含修复，原AppID与分包配置保留。未进行新一轮模拟器/真机验收。
- 本轮仅首页代码、专项测试及文档变更，保持当前分支和未暂存/提交/推送/上传/部署。停在待针对性复审，完整证据及未验行为见开发记录 P2 章节。

## 2026-10-12：巴小塔第二批完整游戏

- 在 codex/baxiaota-game-migration 迁移 Canvas 2D 原型路径、单循环任务控制器、原稿教学、三列总结及四张完整教程；复用第一批导航，不改首页入口、其他业务和配置。
- 旋转线性、其他图形tween三次缓出、图形变换smooth；暂停保留from/to/elapsed，旧帧失效，支持拖动阶段才接管，旋转/建筑暂停后继续完成原任务。
- 节点/测量入口在nextTick前捕获请求序号，图片完成/重试/隐藏/重玩/卸载检查有效性；总结回看/重新显示按当前节点尺寸重绘，保持暂停。
- 专项回归及小程序现有检查通过，开发/本地发行与模拟器完整流程通过。操作方式为真实编译Vue方法和Canvas事件形状，不等同手机触摸；演示GIF为实际连续截图，非高帧率视频证据。
- 资源归属、同口径字节、编译时间、关键截图及待真机/内容审校见 docs/development/BAXIAOTA_GAME_BATCH2_2026-10-12.md。状态为待独立审查，未暂存/提交/推送/正式上传发布。

## 2026-10-12：第二批针对性修复及游戏页布局

- 继续仅恢复原任务和模式；总结最大位移超过8px后持续抑制tap，取消/多触点亦抑制；client坐标按测量documentTop减当前滚动映射。保留局部坐标、原缓动/时间/阈值及第二次上拉。
- 删除内容品牌行，收紧游戏页与说明卡间距；初始说明、详情及演示入口位于iPhone12模拟器753px视口内，Canvas仍366×290.916687、设计390×310。
- 实际可见错位已由用户确认，复现于滚动后重入/重建；回看、重玩及开始查词之前恢复本页滚动，并以序号防旧回调。无效固定定位/节点ID/onReady试验已撤回，未改原绘图。旧GIF确切原因不作超出证据的归因。
- 最终开发14:13:23.315、本地发行14:14:31.394，upload=false。专项及项目检查通过；最终版完整流程、三次滚动重入、四阶段接口截图和演示重新采集，旧GIF替换。
- 用户确认14:01:42同布局版初始入口完整可见、完整演示无遮挡；不能改记为最终14:13:23版本观察。窗口采集工具返回错误窗口，最终四阶段窗口停帧图片仍缺；第二批真机及内容审校待完成。
- 状态：待针对性复审，暂存区空、HEAD不变，未提交/推送/正式上传发布。完整记录见 docs/development/BAXIAOTA_GAME_BATCH2_REVIEW_FIX_2026-10-12.md。


### 2026-10-12：第二批真机反馈修复与开发预览

- 本轮仅修改游戏页布局、箭头、总结/教程和相关测试/采证/文档；控制器、Canvas测量映射、首页入口及其他业务逻辑保留。最终提示区查看总结按钮替代右缘点击/左推；三列长词单行；固定底栏白底，safeArea34+8px内边距，正文可滚动。
- WebP文件正确收录，模拟器image均成功，原手机失败errMsg/系统版本未取得，确切原因未确定；采用四张无裁切PNG兼容副本（共1212693 bytes，逐像素一致）保留原图。发现并修复uni-app父key未重建组件导致的假重试：图片节点明确卸载/重载且校验序号。
- 专项回归、第一批回归、JS/脚本语法与内容验证、diff检查、开发/本地发行编译通过；实际模拟器按钮、图加载重试、长词测宽、控制栏/滚动映射、完整手动/自动/回看重玩/查词路径通过。
- 开发16:25:34.984、本地发行16:39:40.188（--upload false）、二维码16:41:46，均2026-10-12北京时间。预览实际游戏包1589925 bytes；同口径发行目录1711676 bytes，主包体积不变。正式审核/发布未执行。
- 停在待针对性复审，当前新版本手机补验待用户反馈。codex/baxiaota-game-migration，HEAD65694dbacd8763c2ff71f72f9d9270ec788f2721保持，未暂存/提交/推送。完整文件、指标、截图、版本与待验事项见docs/development/BAXIAOTA_GAME_BATCH2_DEVICE_FEEDBACK_2026-10-12.md。


### 2026-10-12：第二批安卓／苹果布局适配

- 分支codex/baxiaota-game-migration，HEAD 65694dbacd8763c2ff71f72f9d9270ec788f2721未变。首页仅浮窗边界适配，BottomNav业务不动；测量序号覆盖活动区恢复、隐藏重显／卸载和旧延迟保存。
- 游戏安全区仅固定底栏计一次，正文按实测98px（iPhone12）／64px（Pixel9）占位，三项文字#648399、44px点击范围、无边框阴影。Canvas按可用高度等比，设计坐标和手动第二次上拉不变。
- 最终开发2026-10-12 17:36:14.965，本地发行17:40:45.190（不上传），预览17:44:17；专项／项目检查及两端模拟器完整流程通过。Pixel9初始短卡实际滚动20.667px如实记录；iPhone100px及尺寸重测／非整数DPR映射通过。
- Redmi实测环境由用户提供：HyperOS 2.0.213.0、微信8.0.64，苹果iPhone12。当前版本双端手机复验、具体字体设置及外部针对性复审待完成；窗口采集工具失效，截图来自微信模拟器接口。旧Redmi遮挡准确坐标原因未在手机复现，不宣称手机已验收。
- 开发目录主包1,113,431／分包1,864,618bytes；发行414,240／1,713,192bytes；CLI预览539,483／1,591,445bytes，口径分开记录。资源未变。
- 全部未暂存、未提交、未推送、未正式上传审核或发布，详见docs/development/BAXIAOTA_GAME_BATCH2_DUAL_ADAPTATION_2026-10-12.md。

- 后续用户真机反馈：本轮预览“比之前好多了，没问题”；未逐端确认，不代填双端验收或独立复审结论。今日推荐词缺失已核对为开发产物未配置词库API、既有失败隐藏逻辑；未修改首页推荐或接口配置。


### 2026-10-12：教程图片重试P2事件归属

- GameReview模板旧参数在编译派发时读取当前retryToken，旧事件可能污染新轮。现在每轮创建带稳定src/token/key的节点对象，dataset使用节点token，事件仅传$event；改变prop不改旧节点身份。
- 原生selector取得编译eventOpts及节点dataset，延迟注入旧事件走实际$scope.__e：新图成功后旧error/load、连续0/1/2轮事件、当前失败和第4轮恢复均通过。不是直接给方法传旧序号，也不宣称手机自然发生竞争的异常分支已通过。
- 开发20:04:18.265、发行20:06:37.797（upload=false）；主包1,113,431／414,240bytes不变，游戏分包1,866,788／1,714,214bytes（开发／发行），资源未改。
- 保留此前真机正常反馈及17:36预览记录；停在待针对性复审。原HEAD 65694dbacd8763c2ff71f72f9d9270ec788f2721及空暂存区，不提交、推送或正式发布。详见docs/development/BAXIAOTA_GAME_BATCH2_TUTORIAL_RETRY_P2_2026-10-12.md。


### 2026-10-12：第二批最终验收状态与提交前整理

最终状态（2026-10-12，用户已确认）：17:36:14.965 开发预览版用户真机验收通过；20:04:18.265 开发版／20:06:37.797 本地发行版的最新修复源码针对性复审通过，教程图片重试 P2 已关闭，实际编译事件派发回归通过。

版本边界：最新 P2 异常分支的证据为源码复审及编译派发回归，不扩大为新版本异常分支全部经真机验收。旧二维码对应17:36版，不包含最新修复，本轮未生成新二维码。

历史记录与各版本证据保留；下文“待复审／待真机复验”等表述为当时状态，以本段最终状态为准。本批已进入待本地提交阶段，仅按已核对清单暂存，不提交、推送、合并或正式发布。


### 2026-10-14：首页推荐UI迁移到安全第一批 master

Integration路径D:/english-app/pictographic-english-app-ui-integration，分支codex/ui-integration-20261014，基线d8a7137b043c8d48e23db8d61c774a0c631ffb0c。仅应用备份中的首页Vue补丁；服务端和客户端安全代码均在新基线上局部修改，没有用旧文件覆盖。

当前推荐响应使用basic加parts／explanation专用展示投影，客户端响应原样保留这两项，cacheRemoteWords和普通查询仍只接受basic；专用响应不经普通cloneWord误删字段。补充首页请求的会话快照检查，保留页面请求序号及详情／会员／VOD原逻辑；推荐接口增加no-store，原429不变。不产生推荐词免费权益或第二套词库。

本地接口和安全回归、小程序检查、内容校验及HBuilderX自带Node18发行构建通过；真实编译图安全扫描通过。系统Node24构建不兼容和一次Windows上下文格式错误均已通过调整本地调用解决，未改依赖。新增测试最初有内部对象／投影对象比较错误，修正后通过，失败记录保留。无生产API／数据库／视频连接，真实数据与真机未验收，停在待独立审查，不暂存／提交／推送／合并／部署。详情见docs/development/UI_INTEGRATION_20261014.md。

## 2026-11-26 文字内容反爬本地结果
按服务端稳定账号及实际词条ID记录滚动6小时内首次全文读取，360个后下一个新词触发6小时冷却，初值待校准。复习不重复计数，短时限频保留；免费推荐词不受新增冷却影响。使用MySQL两张最小表，与扣次共用事务及账号锁；清理入口、测试范围及未验证事项详见 docs/CONTENT_READ_GUARD_LOCAL_REVIEW.md。本轮保持未暂存未提交，未操作生产；已有改动和资料全部保留。

## 2026-11-26 文字反爬：本地编译与实际页面验收完成
使用已安装HBuilderX 5.07 Vue2编译器生成独立产物artifacts/content-read-ui-20261126/mp-weixin，成功导入微信开发者工具。实际页面联调127.0.0.1:3322本地API和3312隔离MySQL，3个合成账号、临时3词/3分钟/3分钟冷却；正式参数和业务源码未改。正常全文、扣次、冷却文案/无残留、拦截不扣次、复习、推荐免费/匿名、退出换号/重新登录、实际经过3分钟后重新进入恢复均通过。无可复现业务问题；非真机/线上验收。截图、环境、工具中断记录及汇总见artifacts/content-read-ui-20261126/README.md。未重复已通过数据库专项测试，保持未暂存未提交。
