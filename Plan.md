# Plan

## 2026-12-08：兼容交付提交与发行包对应

本记录所在兼容交付提交固定e1a23a4加912d1d7搜索增量，提交范围仅13个相关文件。本次提交前只更新交付文档，运行源码及已验收发行包不变，沿用12月8日00:02正常构建与已通过专项/原生页面检查，不重建或重跑测试。后续仅使用compatible-miniapp-mp-weixin.zip；提交SHA/远端核验与包的映射记录在证据目录compatible-commit-record.json。原工作区保留，不合并/部署/上传，反爬后端及012不混入搜索部署。

## 2026-12-08：待发布兼容版加搜索已构建并完成针对性检查

已补查独立工作树，发现623acf4/2.0.7上传成功但最后未发布的回执；最新未上传兼容基线为e1a23a4。新codex/home-search-compatible-20261207只叠加搜索，首页两处生命周期冲突同时保留邀请及请求失效。搜索/首页专项、正常HBuilderX发行、实际新包首页/ar、ar-基础详情及返回、Mine/权益页邀请入口通过；70/72既有客户端文件与基线一致，其余仅首页/repository，另加排序。当前正式版和真机状态不据此代填；旧服务截20仍缺ar-，不算全链路通过。原d205包禁用，新包compatible-miniapp-mp-weixin，未暂存/提交或上传。详情见artifacts/home-search-release-20261207/CLIENT_COMPATIBILITY_20261208.md。

## 2026-11-24：权益卡片布局，独立复审通过

- 完成mine权益四项明确两行两列、普通/会员和弹窗开关测量及新沙箱包，保留已审邀请及会话P2。独立复审通过，按复审报告记录安卓普通用户截图两行两列且无明显裁切/横向溢出，截图未带构建标识；会员真机、窄屏、字体放大及实际触摸仍待补证。授权局部本地提交，不重复测试或构建，不清理账号、不部署。详情见docs/ENTITLEMENT_LAYOUT_FIX_20261124.md。

## 2026-11-24：邀请第三阶段受邀提示，待独立复审

- 最终状态补记：本轮独立复审通过、会话隔离P2关闭，用户授权本地提交；后续仍需新版安卓/iPhone真机复验。下文“下一步独立复审”为当时计划。

- 完成居中引导、仅关闭界面而保留邀请、跨页去重及注册后短反馈；本轮限受邀方，不重设计原页面或邀请人卡片。已有B邀请A真机首次发奖证据成立。
- 定向测试、编译和真实编译模拟器截图完成，详情见docs/INVITATION_NOTICE_PHASE3_20261124.md。下一步独立复审及新版真机授权/手指/小屏复验；不清理历史账号，不上传发布或部署。保持未暂存、未提交。

## 2026-11-22：邀请小程序第二阶段完成本地接入

- 已完成共享邀请组件、两个入口、分享与注册衔接、本人统计及错误/待发/满额展示；接口和真机步骤见docs/INVITATION_MINIAPP_PHASE2.md。
- HBuilderX 5.07 mp-weixin编译通过；本地uni行为模拟、相关回归和微信开发者工具的真实编译组件自动化检查通过。
- 后续仍需安卓/iPhone真实分享、微信code交换与手机号授权验收；本地通过不代表平台审核、上线或生产验收通过。


## 2026-11-19：邀请第一阶段

- 本地服务器闭环已实现，使用现有011约束，无新增迁移；相关隔离MySQL和回归验收见Documentation.md。
- 下一阶段：小程序分享、候选回执、双wx.login code流程、手机号注册结果、统计/余额刷新及开发者工具和真机验收。
- 线上版本、011执行、两个邀请HMAC和平台审核仍待核实；本地完成不代表上线。


## 2026-10-30：会员名称P2修复与MySQL补验完成

- 已将“我的”页面`monthly`展示由“月会员”改为“会员”，到期时间、购买页和订单商品名称不变；直接页面测试覆盖年卡、月卡和购书赠送后的展示。
- 已在现有五个MySQL集成脚本补齐新套餐用例，无新测试框架、依赖或数据库迁移；五个脚本均在本机MySQL 8.0.46的随机隔离库真实通过。
- 覆盖1200／9800分订单写入与读取、30／365天权益写入、有效会员及实际购书兑换后的顺延、补偿与重复／并发通知幂等、年卡发货重试，以及既有旧30元历史链路。
- 定向页面测试、五个脚本语法及差异空白检查通过；未重跑此前25个定向脚本全套。随机测试库无残留，复用容器已恢复停止状态。
- 微信开发者工具交互、真机与微信平台支付验收仍待完成；本轮未重新编译小程序，不将前轮编译记录充作本轮验收。

## 2026-10-30：会员套餐本地调整

- 新购固定SKU：`membership_30d_v2` 为12元／30天，`membership_365d` 为98元／365天；权益相同，一次性购买、非自动续费，年卡为常规售价。
- 旧`membership_30d`停止新建订单，原商品ID与30元／30天规则保留用于历史订单恢复、查单和补发；不改写历史数据，不新增数据库字段。
- 使用同一商品定义确定价格和时长，复用会员grant事务顺延，购书赠送、注册、邀请和当前推荐词免费规则保持原样。
- 新增沙箱／生产的MONTHLY_PRODUCT_ID、YEARLY_PRODUCT_ID配置；缺失时拒绝对应新购并提示，既有旧商品配置继续用于历史订单。
- 本轮仅本地修改及测试，不暂存、提交、推送或操作生产；微信开发者工具、真机与平台商品发布另待验收。
- 验证：25个直接相关测试脚本通过（含本机HTTP路由、旧订单、新套餐、混合顺延和购书兑换），变更JS语法及git diff --check通过；本机HBuilderX编译器mp-weixin构建通过，产物输出独立临时目录。未执行真实MySQL支付集成、微信开发者工具交互或真机/平台支付验收。

## 2026-10-30：首页API上线完成，本轮仅本地Git收尾

- 上线完成，服务端与真机业务验收通过：推荐与详情一致、当前推荐完整文字免费且不扣额度、普通词原权限规则均由用户确认。
- 发布采用四文件原地更新，保留原PM2记录；不是完整256文件部署。五项支付变量验收时均缺失，未执行pm2 save，bootRecoveryVerified=false；备份、收据和冻结材料保留。
- 本地仅追加追溯/状态文档、精确忽略已有27项测试生成物，并移植R7的内容接口异常处理与限频加固；保留邀请、注册赠额和已有未提交改动。当前分支是适配代码，不代表线上整文件完全一致，冻结摘要见Documentation.md本日记录。
- 本轮直接相关专项与三个代码文件语法检查通过（退出0），git diff --check通过；后续只对本轮新增差异做独立复核；不暂存、不提交、不推送、不连接生产。后续仅审查本轮增量，不重新全面审查R7或已关闭问题。
- 旧JSON路线及7项字段补证为“本次发布不再采用”，不再作为本次上线待办；不是“问题已解决”。D批巴小塔脚本及其历史待复审记录独立保留，未随本次验收关闭。

## 2026-10-15：D批P2修复及反例通过，待再次独立复审

- 用真实webpack模块注册入口及实际组件options替代createComponent关键词检查；校验首页挂载、WXML事件属性/方法、底栏结构与导航数据，隔离调用真实编译处理方法。
- 分包声明之外检查游戏JS/WXML/JSON存在、非空及语法/基本结构；图片文件和模板src都检查。
- 真实成功产物及其副本退出0；基于同一真实产物修改的34个反例全部退出1，专项测试退出0。保留测试证据，不修改真实产物，不重新编译，不暂存/提交；仍需独立复审，不能宣布完整游戏验收。

## 2026-10-15：P1本地修复与回归完成，等待独立审查

- startServer在production及其他环境默认复用进程内限频器，显式适配器优先；createApiHandler缺适配器时的免费文字503保留。
- 仅信任socket对端127.0.0.1（含IPv4映射等价形式）覆盖的X-Real-IP；不信任其他私网/回环地址或XFF，非法/缺失头回退对端，未知来源共用unknown-peer；统一IPv6表示以避免计数键变体。
- 新增真实startServer production专项，默认策略、免费用户矩阵、零流水、显式注入、IP隔离及异常头回退通过。六项现有文字/安全/普通权益/会话/首页/词库接口回归均退出0。
- 未连接数据库/生产/支付/VOD，未重编译；不部署。单进程重启重置、多实例不共享、本机进程信任与公网直连边界见Documentation.md本批记录。

## 2026-10-14：首页入口构建问题已定位，待新二维码真机验收

- 旧20:10开发包的浮窗和底栏脚本仅Component({})，模拟器首页children=0、bounds=0；源码和模板存在不足以证明组件已注册。
- 撤去此前构建包装器手动重设babel-loader options的代码，同源码重新development编译成功；模拟器children=2、浮窗visible/positionReady=true，底栏和浮窗截图正常。
- check-baxiaota-entry-build.mjs对旧产物退出1、新产物退出0；原生命周期/测量/手势/导航测试映射到全角目录后退出0。模拟器点击自动化未完成可靠验收、焦点恢复结果不一致，不修改业务逻辑，交由新预览真机验证。

## 2026-10-14：当前推荐词文字免费已实施，待独立代码审查

- 实现word-store单次读取详情上下文，共用原查找与上海轮换算法；收紧手动池约束，历史无效配置稳定回退到池内日轮换/空结果。
- 详情认证/限频/用户存在及请求ID校验后，在consumeQuota之前返回FEATURED_WORD_FREE文字投影；匿名适用fullIp，免费分支缺少限频器时503，普通分支不变。
- 新专项覆盖零消费、跨免费状态同ID、快照竞争、视频别名隔离及实际后台/客户端方法；原安全、会员、缓存/会话、首页及后台接口回归通过。完整实际命令、失败与边界见docs/development/FEATURED_TEXT_FREE_20261014.md。
- 没有进行本轮HBuilderX编译、微信开发者工具或真机验收，没有实际MySQL/VOD/生产验证。停止等待独立代码审查，后续视频鉴权仍是另一批。

## 2026-10-14：UI 集成 P2/P3 最小修复完成，待第二轮独立复审

- 实现首页可见期间单定时器、请求合并及生命周期失效；5分钟低频刷新，上海午夜优先；跨日迟到响应拒绝并立即重试。
- parts 仅输出 text/meaning，兼容 content-schema 的 label→text、title→meaning；原 basic 信封及共享缓存继续复用既有投影。
- 专项测试、内容安全/会话隔离/后台接口/浮窗回归、小程序检查及内容校验最终均退出0。未执行本轮 HBuilderX 编译或微信开发者工具/真机验收；第一轮构建证据不代表本轮代码。
- 详细结果见 docs/development/UI_INTEGRATION_20261014.md 的第二轮修复记录；保持未暂存、未提交。

## 2026-10-13：安全批次①开发阶段

- 基线9ab54e25，feature/content-api-security，仅本地修改、测试与独立审查；未进行生产操作。
- 已实施公开投影、公共缓存basic化、会话隔离、开发mock隔离、详情no-store及本地限频适配器；按原验收表回归最后额度、幂等、429与迟到响应，并检查新发行产物。
- 生产限频的全局计数/可信代理、教学图原件/派生图/旧地址访问权限待脱敏补证；不假定生产单实例。下一步是审查及必要修复、微信手动验收、补证，①合入后才开发②视频与③录屏水印。

## 2026-10-03：后台跨电脑刷新已发布完整词条

- 管理员手动刷新通过受保护的`GET /api/admin/words`一次读取全部已发布完整词条，不受公开列表20条限制，不扩展为全状态同步。
- 刷新采用服务器已发布内容更新无草稿冲突的同ID记录并加入服务器新增记录；保留真实本地草稿、`pendingWords`和服务器未返回的本地记录。默认示例不阻塞服务器版本。
- 复用现有本地存储和规范化方法检测当前表单/内存未保存编辑；历史`published`缓存差异使用一次确认。拆解节点双字段、颜色、媒体元数据和后台不可编辑顶层字段必须经“读取后再次发布”验证不丢失。
- 不增加实时推送、锁、版本历史、自动文本合并、数据库迁移或小程序改动。完成离线门禁和独立复审前保持未暂存、未提交、未推送、未部署。

## 2026-09-29：v14当前工作区真实MySQL完整门禁通过（待最终独立复审）

- 使用MySQL 8.0.46与Docker Client/Server 29.6.2，在全新容器`pictographic-invitation-mysql-20260929-v14`中仅绑定`127.0.0.1:3309`，配合匿名数据卷、随机root测试密码和`local-docker-invitation-only` destructive gate。`npm.cmd run test:invitation-mysql-integration`只执行一次、没有重跑，输出`invitation isolated MySQL integration tests passed`，退出码0。
- 当前最新版证据覆盖随机数据库与migration/runtime随机用户、最小权限/runtime DDL拒绝、001～011真实迁移、正式HTTP到service/共享事务/三个真实Store/MySQL，以及JWT/receipt降级、A/B冲突回滚、邀请人手机号资格重检、missing-inviter、默认`REPEATABLE READ`确定性cross barrier与locking/current read、phone race、same-openid、direct Store replay、邀请人100槽位/rollback/上限、208/210互邀、幂等、约束、并发和清理门禁。
- v7～v13历史失败及修复证据继续保留，v13总退出码仍为1；只有v14是当前工作区最新版完整成功证据。脚本内部数据库、两个临时用户及健康检查已正常清理，容器和匿名卷已删除，3309监听为0，测试变量已清除。
- Git仍为22个已跟踪修改、22个未跟踪文件，暂存区为空，`miniapp-uni`无修改。尚未提交、推送或创建PR；011未执行到生产数据库，未连接生产数据库、未部署。小程序邀请页面/分享入口及`SHARE_REWARD`实际发放尚未实现，当前仅预留`REWARD_PENDING`，不是production-ready；下一步是最终独立复审，复审完成前不得暂存。

## 2026-09-29：v13旧直连邀请人资格fixture收口（仅离线，v14待复审）

- v13已通过正式HTTP全链、missing-inviter、确定性cross、phone race和same-openid，随后旧并发重放得到1条FINAL但0个distinct奖励槽并退出1。原因是邀请人110没有active手机号fixture；审计同时发现后续正向邀请人100、208、210也缺少资格。
- 在正式HTTP、missing-inviter、cross、phone-race、same-openid及前置资格不足/约束场景完成后，旧直连正向奖励测试开始前，以单个局部helper只为100/110/208/210各插入一条独立active手机号绑定，逐条严格验证affectedRows，并用一次精确查询确认每人恰好一条。较早的`finalB`仍在fixture之前，501/502/508及其他用户不由helper写入。
- 保留并发重放槽位1、前五槽、rollback、奖励上限及208/210双方pending断言；不改正式邀请/事务逻辑、迁移或产品语义。v13资源已清理，当前仅离线验证；必须先独立复审，之后才可创建全新v14。未暂存、未迁移、未部署、非production-ready。

## 2026-09-29：cross资格current-read并发收口（仅离线，v13待复审）

- v12正式HTTP全链与missing-inviter已通过，但整体仍在后续cross fixture退出1。进一步审计确认默认`REPEATABLE READ`下普通资格读可能保留锁前旧快照，所以旧的`1 pending + 1 phone-required`预期不是已证明的并发保证。
- 将邀请人active手机号复核收紧为用户锁后的`LIMIT 2 FOR UPDATE` current read；资格不足终态、新人+30、邀请关系和槽位规则不变。cross测试在锁前读取完成处使用显式启用、默认关闭的有界双事务barrier，强制两边先建立读视图再竞争同一升序用户锁。
- 锁序审计未发现正式手机号写入的反向路径：共享Identity Store在统一用户锁后写绑定，凭证→关系→资格→槽位顺序保持不变。本轮不改011、隔离级别、HTTP契约或其他产品语义。修复后只运行离线门禁；必须先独立复审，不能直接创建v13。未暂存、未迁移、未部署、非production-ready。

## 2026-09-29：v12后续旧直连fixture一次性收口（仅离线，待独立复审）

- v12已通过正式HTTP全链和v11 missing-inviter修复，随后停在缺少连续性字段的旧cross fixture；审计确认cross、phone-race、same-openid三组需要一起适配当前候选连续性与邀请人手机号资格规则。v12整体退出码1，不能作为通过证据。
- cross补齐501/502真实微信主体连续性并以顺序无关终态验证`2 FINAL + 1 pending slot + 1 phone-required no-reward`；phone-race使用已有手机号资格的501/502邀请503/504，补齐连续性并保留一成功、一`IDENTITY_CONFLICT`；same-openid不再伪造邀请候选，仅保留全新openid/手机号并发收敛及唯一注册奖励，邀请终态和槽位均为0。
- 只修改旧MySQL测试fixture及历史状态文档，不改正式业务模块或迁移。v12全部临时资源已清理；修复后不运行MySQL，须先独立复审，再使用全新v13单次运行。当前未暂存、未迁移、未部署、非production-ready。

## 2026-09-29：v11旧直连缺失邀请人fixture连续性修复（仅离线，待独立复审）

- v11已通过测试用户、精确host与权限、runtime DDL拒绝和001～011，并确认正式HTTP到三个真实Store及MySQL的调用完整返回；其后旧直连fixture缺少`candidateSessionUserId`和`candidateOpenid`，邀请按当前安全规则降级，导致旧`FINAL`断言失败。v11退出码1，不是通过证据。
- 仅在该fixture中动态创建用户和同openid微信绑定，使用严格数据库整数解析保留自增ID的十进制字符串，再补齐两项服务端连续性事实并断言最终身份就是该动态用户。业务模块、迁移、权限和正式配置均不改。
- v11临时资源已全部清理；当前只运行离线门禁，不重新运行MySQL。独立复审通过后下一次使用全新v12，当前保持未暂存、未迁移、未部署、非production-ready。

## 2026-09-28：v10过期分享凭证fixture七天约束修复（仅离线，待全新v11）

- v10已通过用户创建、最小权限、runtime DDL拒绝与001～011，并实际进入正式HTTP/service/三个真实Store/MySQL场景；在测试直接把凭证`expires_at`改为过去而未同步`created_at`时，被`chk_invitation_share_expiry`拒绝。正式业务路径没有违反约束，后续场景未全部完成。
- 两处过期fixture统一使用数据库`UTC_TIMESTAMP(3)`，在同一参数化UPDATE中原子设置“当前前1秒”的expires_at和其前严格7天的created_at，保持精确id及affectedRows=1；随后回读验证已过期和严格七天。没有新增时钟框架或放宽CHECK。
- v10资源已经全部清理。当前修复仅有离线证据，尚未重新运行MySQL；下一次必须使用全新v11，未暂存、未迁移、未部署、非production-ready。

## 2026-09-28：v9 Docker NAT账号host修复（仅离线，待全新v10）

- v9已成功创建并核验migration/runtime用户，随后migration user连接因MySQL服务端观察来源为`172.17.0.1`、账号仅有`@127.0.0.1`而以1045失败。001～011、正式HTTP和业务断言均未开始；全部临时资源已清理。
- 在root连接上先解析`USER()`的host，仅允许规范IPv4 loopback或RFC1918地址；同一值写入两个用户资源并贯穿CREATE、GRANT、SHOW、残留检查与DROP。拒绝通配符、hostname、公网IP、异常row/accessor/Proxy及查询泄漏，不做网络探测、`@%`或多账号回退。
- 外部连接门禁仍为`127.0.0.1:3309`与原destructive确认，权限集合和迁移内容不变。当前只有离线证据，修复后尚未运行MySQL；下一次必须为全新v10，未暂存、未部署、非production-ready。

## 2026-09-28：v8后row shape与异常脱敏复审修复（仅离线，仍待全新v9）

- `SHOW GRANTS` row列名必须逐字等于`Grants for user@host`，不再接受fixture列、错误账号/host、大小写偏差或空列名。每行只允许一个own字符串key和一个own data-property非空字符串值；descriptor读取替代`row[key]`，accessor不执行且直接拒绝。
- rows检查、Proxy反射、descriptor、字符串、grant语法和权限集合共用一个异常边界。内部违规使用模块私有WeakMap品牌；未品牌异常即使伪造相同code/category也只会变成固定安全分类，原错误和cause均不保留。
- v8失败历史继续保留；本轮修复尚未运行MySQL，下一次仍为全新v9。复审通过前不创建容器、不暂存；不迁移、不部署、非production-ready。

## 2026-09-28：v8 SHOW GRANTS解析定向修复（仅离线，待全新v9）

- v8隔离MySQL 8.0.46成功创建migration/runtime用户，确认v7 text-protocol `CREATE USER`修复有效；随后在权限断言阶段失败。旧逻辑只匹配查询使用的单引号account literal，无法识别MySQL真实的反引号user/host输出。迁移、正式HTTP场景和业务断言均未开始。
- 将`SHOW GRANTS`行改为锚定语法解析：只允许一条精确全局USAGE和一条精确目标schema授权；反引号转义后完整比较database/user/固定host，权限拆分、规范化并用集合全等比较。额外权限/范围、重复、附加子句、角色/代理/动态权限和异常结构全部fail closed，错误不携带原grant或账号。
- v8的非系统数据库、用户、容器、匿名卷、端口和环境变量已清理。当前修复只跑离线门禁；下一次必须使用全新v9环境，不能把v8标记为通过。未运行修复后的MySQL、未部署、非production-ready。

## 2026-09-28：v7 CREATE USER失败定向修复（历史：已由v8确认关闭）

- v7隔离MySQL 8.0.46首次实跑在创建migration user时以`ER_PARSE_ERROR / 1064 / 42000`停止；mysql2 `execute()`的服务端prepared statement不能在该`CREATE USER ... IDENTIFIED BY ?`位置使用参数标记。尚未执行迁移、正式HTTP场景或业务断言，v7不是通过证据。
- migration/runtime用户统一通过`query(sql, [password])`创建，账号仍使用受控随机名称与固定host，密码只在values中交给mysql2 text protocol客户端转义。创建失败对外只保留白名单错误码、严格errno、合法sqlState和稳定内部码，不传播可能含密码的原SQL、sqlMessage、message或cause；四态生命周期和uncertain精确清理保持不变。
- v7的数据库、用户、容器、匿名卷、端口和环境变量已清理；后续全新v8已确认migration/runtime用户创建成功。v7本身仍是失败运行，不能标记为通过；v8后续状态见文档顶部。

## 2026-09-28：补齐正式HTTP→真实MySQL门禁结构（v7运行前结构快照）

- 保持方案A业务代码不变，新增由现有`test:invitation-mysql-integration`调用的正式HTTP场景模块。调用链必须经过`createApiHandler`、正式JWT和邀请路由、正式service、共享事务组合、三个真实Store及真实MySQL；只替换微信外部换码。
- 正式闭环结构覆盖正常邀请与重放、A/B冲突回滚、JWT/receipt降级、邀请人手机号资格丢失、自邀、过期凭证、邀请人缺失、非新人及第六位，并对真实数据库幂等、FINAL/槽位、零SHARE_REWARD及脱敏响应作断言。原有真实并发、回滚、retry和barrier场景不删除、不跳过。
- 门禁继续固定`127.0.0.1:3309`及显式破坏性确认。随机空库先创建无迁移来源的最小`users`/`wechat_user_bindings` bootstrap，再按顺序各执行一次仓库`001～011`；migration/runtime随机用户分离，前者仅具目标库迁移所需权限，后者仅DML且供正式handler使用，`SHOW GRANTS`严格拒绝全局/ALL/PROCESS/额外库/runtime DDL。
- HTTP测试适配器对请求超时、handler同步/异步异常、响应完成/重复结束和keep-alive socket做有界监督；数据库资源按未尝试/不确定/已创建/碰撞四态清理，全部清理错误聚合、后续阶段继续且root连接只结束一次。COUNT/SUM/affectedRows/insertId/健康检查使用严格整数解析。
- handler Promise本身也必须有监督截止时间，关闭不得等待原始pending Promise；迁移目录与冻结001～011 manifest必须全等；runtime DDL负向门禁必须严格匹配`ER_TABLEACCESS_DENIED_ERROR/1142/42000`并确认随机测试表不存在，才可进入正式HTTP场景。三类资源的模糊创建成功使用`ECONNRESET`离线模拟并完整验证uncertain清理顺序。
- HTTP竞态测试以deferred同步handler进入，“未结束响应”和客户端timeout分开验证，并在单次专项中连续6轮覆盖未结束响应与主动destroy。迁移目录每一个Dirent都必须是匹配严格小写命名规则的普通文件，非法项在任何SQL前失败。正式MySQL HTTP场景显式使用request=3000ms、response=3000ms、handler=5000ms、close=3000ms，并由注入adapter的离线测试捕获配置。
- 本节记录v7运行前的代码结构；v7随后在创建migration user阶段失败，未进入迁移和正式HTTP场景。严禁写成MySQL已通过；当前修复后仍待全新v8隔离环境实跑和独立复审，未部署、非production-ready。

## 2026-09-27：正式接入保守收口（离线完成，待复审/MySQL）

- 手机号登录把邀请JWT和receipt改为纯可选资格：缺失、过期、坏签名、非法sub、主体不连续及无效receipt全部降级邀请，不阻断手机号身份或新人+30；越权请求字段仍严格拒绝。
- 当前不支持A→B自动空壳合并。真实Identity Store预定位并按BIGINT升序锁定A/B后，只要`A !== B`即稳定返回`IDENTITY_CONFLICT`并回滚整个共享事务；不移动微信绑定、不删除A、不搬运权益，也不写奖励事实。账户退役冻结协议拆为后续独立`user account retirement/write-guard protocol`批次，尚未创建012或相关schema。
- 邀请人手机号资格在共享事务、用户锁之后和槽位扫描之前重检；失去资格写`FINAL + NO_REWARD / INVITER_PHONE_REGISTRATION_REQUIRED`且不查槽。当前正式写路径遵守同一用户锁，仓库无正式解绑路由，并发解绑离线模型按该锁串行化。
- 冻结单AppID数据契约；版本化长度分隔主体只使用服务端配置appId和服务端openid，并按UTF-8字节执行1..128边界。数据库表没有appId列，appId只做prepared/config一致性断言，不是数据库行条件。正式HTTP→service→事务→三个真实Store的脚本化connection全链测试覆盖A/B冲突完整回滚。
- 011两份文件逐字节一致，当前规范LF SHA-256为`9ce82a0c87d2bdad877c326aa6ef52d34983af648a78a49968447e2bd1d0eb1b`；历史`b4bc751f1f21a6ea1b472b9ff3d7db883bd94545d737681d62d2afcb9f283f87`保留。后续v7只到创建migration user即失败，修复后仍待全新v8和下一轮独立复审；未暂存、未迁移、未部署。

## 2026-09-26：v6隔离MySQL门禁通过（历史：已由PR #46合并）

- 本节是`2026-09-26 / v6`历史快照，不覆盖`2026-09-28`正式HTTP→service→MySQL链，不能作为当前版本的MySQL通过证据。

- 在`pictographic-invitation-mysql-20260926-v6`中验证READY缺失成员复用P2修复后的当前代码：MySQL 8.0.46、Docker Client/Server 29.6.2、仅`127.0.0.1:3309`、随机root测试密码、匿名MySQL卷及显式破坏性门禁；未连接默认、远程或生产数据库。初始化前5次宿主机认证未就绪，第6次成功，不计为测试失败。
- `2026-09-26 v6基础层快照`的完整集成脚本单次预检以`V6_MYSQL_INTEGRATION_TEST_EXIT=0`、`V6_SINGLE_GATE_PASSED=True`通过；随后连续5次压力复跑退出码均为0，`V6_MYSQL_TEST_PASS_COUNT=5`、失败轮次和失败退出码均为0、`V6_ALL_FIVE_TESTS_PASSED=True`、`V6_MYSQL_STRESS_GATE_PASSED=True`。两阶段临时数据库和临时用户残留均为0，测试后MySQL 8.0.46健康；共完整运行该v6脚本6次。该结果不覆盖2026-09-28正式HTTP→service→真实Store链。
- 缺失邀请人真实三Store场景在每次完整运行中均执行：先建立邀请人、分享凭证和候选，注册前删除邀请人users行；其ID保留在首次`existingUserScope`但不进入`lockedUserIds`，后续复用不再误判扩展。新人身份与唯一`REGISTER_BONUS +30`成功，关系为`FINAL + NO_REWARD / INVITER_NOT_FOUND`、`reward_slot=NULL`、邀请人奖励流水为0、`registrationAllowed=true`并正常commit；该场景在v6隔离MySQL中通过6次。
- 完整脚本还覆盖身份双参与方竞争、受控新用户、严格幂等、交叉邀请、身份收敛、第5/6位槽竞争、rollback、自邀/非新人、7天/严格一年、迁移约束及best-effort清理。barrier timeout、abort和错误保留仅由离线单元测试验证，不宣称在MySQL中故意触发。
- v6清理确认目标有效、容器和匿名卷删除、3309监听数为0且端口释放，全部`INVITATION_TEST_*`变量及`TestPassword`清除；项目文件未因清理改变，暂存区为空。
- v2/v3/v4及历史失败继续保留，v5明确为allowMissing修复前的历史证据，v6仅为`2026-09-26`当时版本的真实MySQL证据。当前等待新的独立复审，复审通过前不得暂存。
- 本批仍只实现数据与服务端基础层，不接正式手机号登录、邀请HTTP API或小程序邀请界面，不执行生产迁移、生产奖励、生产连接或部署；不代表production-ready，也不允许部署。

## 2026-09-26：READY缺失成员复用P2修复（已由v6验证）

- 修复READY状态错误只用`lockedUserIds`判定范围扩展的问题。`existingUserScope`保留首次统一查询封闭的全部既有用户候选，包含`allowMissing:true`下没有查到的ID；`lockedUserIds`只表达真实锁定结果；`createdUserIds`只表达本事务受控创建结果。READY允许集合固定为`existingUserScope ∪ createdUserIds`，实际返回集合固定为请求与`lockedUserIds`的交集。
- 范围内缺失成员在`allowMissing:true`时不报扩展、不重新查询且不伪装成已锁；`allowMissing:false`返回稳定`DATABASE_TRANSACTION_USER_NOT_FOUND`。范围外成员继续返回`DATABASE_TRANSACTION_USER_LOCK_EXPANSION_FORBIDDEN`，四态状态机、一次性锁范围及新建用户后禁止增加既有用户范围保持不变。
- 离线直接测试覆盖首次`[10,20]`只锁到20、READY重复/子集、严格缺失、范围外、受控创建、INITIALIZING/FAILED/失效context和零额外锁查询。真实invitation Store组合覆盖缺失邀请人时新人身份和`REGISTER_BONUS`成功、关系`FINAL + NO_REWARD / INVITER_NOT_FOUND`、无奖励槽且允许注册。
- MySQL集成脚本加入“先创建有效分享与候选、注册前删除无其他依赖的邀请人users行、执行真实三Store完整组合”的v6场景，并断言手机号绑定、唯一新人奖励、FINAL不奖励状态、空reward slot及零邀请人奖励；该场景随后已由v6隔离MySQL单次及连续5次运行验证。
- v2/v3/v4/v5均按原证据保留；v5明确为后续P2修复前的历史成功证据，`2026-09-26 / v6`结论见对应历史节，且不覆盖`2026-09-28`正式HTTP链。
- 本批仍只实现数据与服务端基础层，不接正式手机号登录、邀请HTTP API或小程序邀请界面，不执行生产迁移、生产奖励、生产连接或部署；不代表production-ready，也不允许部署。

## 2026-09-26：v5隔离MySQL门禁通过（历史：本轮P2修复前）

- 本节是`2026-09-26 / v5`历史快照，不覆盖`2026-09-28`正式HTTP链。

- 在`pictographic-invitation-mysql-20260926-v5`中验证当时两个P2修复后的代码：MySQL 8.0.46、Docker Client/Server 29.6.2、仅`127.0.0.1:3309`、随机root测试密码、匿名卷及显式破坏性门禁，未连接默认、远程或生产数据库。初始化前5次认证未就绪，第6次成功；不计为测试失败。
- 当日`v5`完整集成脚本单次预检以`V5_MYSQL_INTEGRATION_TEST_EXIT=0`、`V5_SINGLE_GATE_PASSED=True`通过；随后连续5次压力复跑退出码均为0，`V5_MYSQL_TEST_PASS_COUNT=5`、失败轮次和失败退出码均为0、`V5_ALL_FIVE_TESTS_PASSED=True`、`V5_MYSQL_STRESS_GATE_PASSED=True`。两阶段临时数据库和临时用户残留均为0，测试后MySQL 8.0.46健康。
- 共6次完整运行均覆盖真实迁移、三Store组合、并发、幂等、约束和清理；phone/wechat正常双参与方屏障继续走真实MySQL路径。单方超时、主动abort、错误cause和多错误保留属于离线单元测试覆盖，没有宣称真实MySQL运行故意触发超时。
- v5清理确认目标有效、容器和匿名卷删除、3309监听数为0且端口释放，全部`INVITATION_TEST_*`变量及`TestPassword`清除；项目文件未因清理改变，暂存区为空。
- v2/v3保留为更早历史，v4保留为当时两个P2修复前的历史成功证据；v5证明那两个P2修复后的当时版本通过MySQL门禁。后续复审发现READY复用缺失成员的新P2，因此当前状态改由文档顶部记录。
- 本批仍只实现数据与服务端基础层，不接正式手机号登录、邀请HTTP API或小程序邀请界面，不执行生产迁移、生产奖励、生产连接或部署；不代表production-ready，也不允许部署。

## 2026-09-26：v4后续两个P2修复（已由v5验证）

- 修复受控用户INSERT可绕过统一锁范围初始化的问题：事务私有状态显式区分未初始化、已初始化空范围和非空范围；锁范围首次调用后封闭，空范围也必须显式建立，不能在创建新用户后追加既有用户。
- `insertDatabaseUserInTransaction()`在任何INSERT前强制检查范围初始化，未初始化固定`DATABASE_USER_LOCK_SCOPE_REQUIRED`且不执行INSERT或`LAST_INSERT_ID()`；受控创建成功后才把数据库生成的新ID登记为已锁。完整注册入口继续先预定位身份与邀请人，再统一按BIGINT升序锁定；零既有参与者也调用空范围初始化。
- 将MySQL脚本的双参与方屏障抽为独立测试辅助模块，加入有界timeout、abort/cause、统一拒绝、状态、clearTimeout和超额抵达门禁。phone/wechat分支提前失败时主动abort，finally无条件取消未完成屏障并清空active hook，意外多错误以`AggregateError`保留，保证最外层数据库清理可达。
- 离线测试覆盖空/非空锁范围、identity绕过、失败与context失效，以及屏障正常完成、单方超时、主动abort、重复abort、原始错误保留、定时器清理、第三方抵达和active hook finally清理；屏障与测试hook不进入正式默认路径。
- v4单次及连续5次通过保留为本轮两个P2修复前的历史证据。两个P2修复后的当时代码随后已由v5单次预检及连续5次压力复跑验证；更晚的READY复用P2及当前状态见文档顶部。
- 本批仍只实现数据与服务端基础层，不接正式登录编排、邀请HTTP API或小程序邀请界面，不执行生产迁移、生产奖励、生产连接或部署；不代表production-ready。

## 2026-09-26：v4隔离MySQL门禁通过（历史：本轮两个P2修复前）

- 本节是`2026-09-26 / v4`历史快照，不覆盖`2026-09-28`正式HTTP链。

- v4验证当时已完成独立复审4个P2与3个P3修复的代码。环境为`pictographic-invitation-mysql-20260926-v4`、`mysql:8.0.46`、仅`127.0.0.1:3309`、随机root测试密码、匿名数据卷及显式破坏性门禁；未连接默认、远程或生产数据库。
- `npm.cmd run test:invitation-mysql-integration`单次预检以`V4_MYSQL_INTEGRATION_TEST_EXIT=0`、`V4_SINGLE_GATE_PASSED=True`通过；随后连续5次压力复跑退出码全部为0，汇总为`V4_MYSQL_TEST_PASS_COUNT=5`、失败轮次和失败退出码均为0、`V4_ALL_FIVE_TESTS_PASSED=True`及`V4_MYSQL_STRESS_GATE_PASSED=True`。两阶段测试后的临时数据库和临时用户残留均为0，MySQL 8.0.46保持健康。
- 内置`twoPartyBarrier`在每次完整运行中强制两个连接同时抵达目标INSERT。同手机号竞争的arrivals严格为2，一个请求成功、一个脱敏为`IDENTITY_CONFLICT`且不返回`ER_DUP_ENTRY`，最终只有一条手机号绑定、一份`REGISTER_BONUS`、一条`FINAL`和一个奖励槽；相同新openid竞争的arrivals严格为2，两请求成功收敛到同一user ID，最终只有一条微信绑定、一条手机号绑定、一份`REGISTER_BONUS`、一条`FINAL`和一个奖励槽。单次预检加5次压力复跑使两类强制竞争各真实执行并通过6次，不是普通串行收敛。
- 精确清理已确认：目标有效、容器停止并删除、匿名卷删除、3309监听数为0且端口已释放；`V4_CLEANUP_CONFIRMED=True`，全部`INVITATION_TEST_*`变量和`TestPassword`已清除。
- v2/v3继续保留为更早历史证据，其中v2覆盖范围较旧，v3发生在4个P2与3个P3修复之前；`2026-09-26 v4基础层快照`在当时通过。后续复审发现锁范围初始化和无界barrier两个P2，该阶段待v5状态已由后续记录取代。该结果不覆盖2026-09-28正式HTTP→service→真实Store链。
- 本批仍只实现数据与服务端基础层，不接正式手机号登录或邀请HTTP API，不修改小程序分享卡片、分享按钮或邀请落地页，不执行生产迁移、生产奖励、生产连接或部署；不代表production-ready，也不允许部署。

## 2026-09-26：最新4个P2与3个P3修复（已由v4验证）

- 删除公开任意用户ID锁登记，改为共享模块执行受控真实`users` INSERT，并以严格affectedRows、数据库insertId和同连接`LAST_INSERT_ID()`锁定回读后自动登记；外部不能修改锁集合，失败/rollback/失效context不留状态。
- REGISTER_BONUS回放对原始amount、余额、ID、快照、SUM和COUNT使用严格BigInt解析，异常统一`IDEMPOTENCY_KEY_CONFLICT`。时间遵循005现有秒级DATETIME，以同连接`UTC_TIMESTAMP()`和`DATE_ADD`实现严格一年，边界为±1秒。
- 手机号与微信唯一键竞争分别分类、整事务有界重试并在耗尽时归一化为安全`IDENTITY_CONFLICT`；未知重复键不重试。MySQL脚本增加默认关闭的测试同步屏障，用于证明两个连接实际到达目标INSERT竞争点。
- 011移除既有权益表ALTER，只新增邀请基础表；用户ID严格限制在BIGINT UNSIGNED范围。release失败立即quarantine、destroy且禁止复用或二次release，错误字段保持分离。
- v3单次及连续5次通过保留为该轮修改前的真实历史证据。4个P2与3个P3修复代码随后由v4单次预检及连续5次压力复跑验证；更晚发现的两个P2及该阶段待v5状态已由文档顶部的v5结果取代。
- 本批仍只实现数据与服务端基础层，不接正式登录、邀请HTTP API、小程序分享或落地页，不执行生产迁移、生产奖励、生产连接或部署。

## 2026-09-26：v3隔离MySQL门禁通过（历史：本轮修改前）

- 本节是`2026-09-26 / v3`历史快照，不覆盖`2026-09-28`正式HTTP链。

- 在4个P2与1个非阻塞P3修复完成后，新建`pictographic-invitation-mysql-20260926-v3`隔离容器（MySQL 8.0.46、仅`127.0.0.1:3309`、随机密码、匿名卷、显式破坏性门禁）。宿主机认证在第4次初始化等待尝试成功；此前3次连接失败不是集成测试失败。
- 当时版本的真实完整组合脚本先单次预检通过，再连续5次压力复跑通过，全部退出码为0；临时数据库和临时用户残留均为0，测试后MySQL健康。该证据后来被更新复审限定为本轮修改前的历史结果，当前状态见上一节。
- v3覆盖真实三Store、共享事务组合、A↔B交叉邀请、同手机号并发收敛、严格注册奖励幂等、数据库严格一年、原第5/6位竞争、回滚、候选与约束场景。v2五次通过仍保留为真实历史，但仅代表当时未覆盖完整三Store组合的脚本范围。
- 清理最终确认容器和匿名卷不存在、3309无TCP条目或监听器、全部测试环境变量不存在。第一次停止后的`V3_PORT_3309_RELEASED=False`只是瞬时TCP检查结果，不是遗留故障。
- 当前仍只是数据与服务端基础层；不接正式登录、邀请HTTP API、小程序邀请卡片、微信分享或落地页，不执行生产011、生产奖励、生产连接或部署，也不宣称production-ready。

## 2026-09-25：完整组合并发与REGISTER_BONUS严格事实修复（历史：当时等待真实MySQL复跑）

- 修复身份阶段先持有单用户导致的交叉邀请反向锁：每次尝试先非锁定定位全部已知身份用户与邀请人，再由共享context按BigInt升序一次锁定；锁后重读身份事实，邀请reserve复用同一不可扩张锁集合。
- 仅将明确命中手机号哈希唯一约束的重复键分类为专用并发冲突；顶层完整组合与死锁/锁等待共享最多3次整事务尝试，每次从参与者定位开始重跑。普通重复键不重试。
- 当时REGISTER_BONUS改用同一connection数据库时间并由011提升既有流水列为DATETIME(3)；本轮因缺少生产DDL证据撤销该ALTER，改为005既有秒级DATETIME，当前状态见最新节。
- release失败改用独立`releaseError`，不再伪装成rollback失败；rollback隔离行为保持不变。
- 隔离MySQL脚本新增真实三Store交叉邀请与同手机号竞争完整组合，并保留原并发、回滚和清理门禁。2026-09-24 v2五次通过仅为旧脚本历史证据；该阶段修复后的真实MySQL完整组合测试尚未运行，后续`2026-09-26 v3基础层快照`实跑结果见对应记录。该结果不覆盖2026-09-28正式HTTP→service→真实Store链。
- 当前只允许离线验证并保持未暂存。未接正式登录、HTTP API、小程序、微信分享或生产奖励，未迁移、部署。

## 2026-09-24：首轮复审修复（等待再次独立复审）

- 当时记录为已处理 P1-01、P2-01 至 P2-05、P3-01 至 P3-02；2026-09-25后续复审确认完整组合用户锁序、手机号竞争和注册奖励严格事实仍需修复，当前状态以上一节为准。
- 迁移当时新增当前候选生成列唯一键、候选历史状态与更严格CHECK；共享context已建立，但当时用户锁顺序只覆盖邀请reserve内部，尚未覆盖identity预先持锁，现已补齐。
- 首次真实 MySQL 运行确认8.0.46不支持 `@@session.in_transaction`；`performance_schema.events_transactions_current` 需要额外全局读取权限，`information_schema.innodb_trx` 需要 `PROCESS` 权限，两种替代方案均因最小权限原则被否决，未给生产业务账号扩权。
- 第二次真实 MySQL 运行在第5/6位并发竞争中发现1213死锁，InnoDB报告确认关系记录与分享凭证的反向锁链。修复采用受控不可伪造事务上下文、用户主键数值升序锁定、分享凭证主键优先于注册关系主键，以及仅覆盖死锁/锁等待超时的最多3次整事务尝试。
- 最终复审前的第三轮曾在仅绑定 `127.0.0.1:3309` 的 MySQL 8.0.46临时容器中连续5次通过邀请集成测试，随机测试数据库及临时测试用户残留均为0；该结果保留为上一版历史证据。
- 最终复审后改用身份、权益、邀请共享的事务context，增加connection排他/quarantine、事务内手机号身份与REGISTER_BONUS接口、组合故障重放以及MySQL清理汇总；邀请密钥新增 `WECHAT_SECRET` 隔离和周期重复拒绝。完成这些5个P2与1个P3修复后，曾在全新容器 `pictographic-invitation-mysql-20260924-v2`（MySQL 8.0.46、仅 `127.0.0.1:3309`、随机密码、匿名卷、显式破坏性门禁）对`2026-09-24 / v2`代码快照连续复跑5次，5次退出码均为0；数据库和临时用户残留均为0，测试后MySQL版本与健康检查通过。该快照不覆盖`2026-09-28`正式HTTP链。
- v2隔离容器、匿名卷、3309端口及全部测试环境变量已经清理；五次通过只代表当时脚本范围，不覆盖后来新增的真实三Store完整组合。该缺口后来曾由`2026-09-26 v3基础层快照`门禁验证。该结果不覆盖2026-09-28正式HTTP→service→真实Store链。本批仍仅为数据与服务端基础层，不代表production-ready或允许部署。

## 2026-09-23：邀请奖励批次1基础层（等待独立复审）

已完成范围：

- 新增 `011_create_invitation_reward_foundation.sql`，在 canonical 与 server 迁移目录保持逐字节一致。
- 新增邀请 token / `candidateReceipt` 独立 HMAC 安全模块及受控事务上下文的事务型 store。
- 实现 7 天凭证、最后一次有效候选、永久关系锁、自邀/过期/撤销/非新人/达到上限的审计终态、`REWARD_PENDING` 和 1..5 奖励槽。
- 新增迁移静态测试、凭证/store 单元测试和强门禁隔离 MySQL 集成脚本。

本批边界：

- 未接入 `/api/auth/wechat-phone-login` 或任何新路由，未调用权益发放，未修改小程序。
- MySQL 集成只允许 `127.0.0.1:3309`、随机测试库和显式确认值；没有 Docker 时不得连接其他数据库替代。
- 完成专项回归、敏感信息搜索和 Git 检查后停止，保留全部改动为未暂存状态。

## 2026-09-23：邀请规则文档修订（等待独立复审）

目标：

- 以 `docs/CONTENT_ACCESS_POLICY.md` F 节作为“邀请新用户注册成功得30次”的权威产品规则。
- 将新人资格从“本次新建 `users`”修订为“同一用户首次完成手机号快捷注册”；微信用户与既有手机号用户不同则保守冲突，不自动合并。
- 统一 30 次、一年有效、每位邀请人最多 5 次、原余额增加而非重置、第 6 位新人仍正常注册和领取新人权益等规则。
- 将会员购买及本机购买记录标记为已经实现，将邀请卡片、邀请进度、邀请落地页和活动规则页标记为尚未实现。
- 在 ADR 中保留历史语境，通过 2026-09-23 后续决策明确取代旧新人定义，并将“+5”“10 次、三个月有效”标为历史示例。
- 固化“两张表 + 两阶段幂等状态机”、bearer credential 高熵生成与摘要存储、独立密钥、事务连接复用核对等开发前约束。

本阶段边界：

- 只允许修改开发文档；以指定的七个核心 Markdown 文档为主，并可为检索到的早期 Phase 2.3 示例补充明确的历史说明。
- 不创建 011，不修改 `server/**`、`database/**`、`miniapp-uni/**`、`scripts/**`、测试或 `package.json`。
- 完成文本搜索、`git diff --check` 和修改范围检查后停止，不暂存、不提交、不推送、不迁移、不部署，等待独立复审。

## 2026-09-04：批次9完成代码与隔离验收

- 已实现JWT用户订单发现、20条稳定游标分页、客户端强制true合并、页面首入发现/手动加载更多，复用原锁与epoch。
- 现有009字段与user_created索引足够，不新增migration；仅订单表只读，恢复仍需用户主动查询。
- Store/Service/Route和小程序离线回归、真实MySQL8.0.46订单套件与EXPLAIN通过，测试数据库/容器/volume及3308监听已清理。详细结果见Documentation。
- 等待独立审查；HBuilderX完整编译、微信开发者工具及真机sandbox仍待授权联调。禁止提交、推送、合并、部署及真实微信调用。

## 2026-06-23：一级域名 API 切换

- 小程序生产 API 基地址切换为 `https://baxiaota.com`。
- 首页推荐、搜索和详情继续复用原有公开 API 路径。
- 后台 H5 生产环境保持同源相对 `/api/...` 请求。
- 完成生产检查、服务端联调测试和全量检查后重新发行小程序。

## 当前小块：最小后台方案落地

目标：
- 先不买服务器、不接真实云数据库。
- 建立后台录入数据的标准模板。
- 建立内容校验脚本，防止几千个单词录入后出现 ID 重复、拆解卡片断链、视频时间点错误。
- 明确后台不放进用户小程序，后续新建独立后台项目，并用管理员权限保护。

验收：
- `content-seed/words.example.json` 能表达 `study -> s/tud/y -> t/u/d`。
- `content-seed/word-entry-template.json` 能作为新增单词模板。
- `npm.cmd run validate:content` 能通过。
- 不影响 `miniapp-uni/word-app1` 当前小程序预览。
- `miniapp-uni/word-app1` 不注册内容管理、词条编辑、资料管理等后台页面。
- `admin-portal` 记录独立后台项目骨架、权限边界和数据流。

## 长任务执行方式

这个项目适合按“主代理统一管理 + 3-5 个子代理分工 + 审查代理把关”的方式推进。每次开长任务前，先确认本文件的阶段和验收条件，再分配具体文件边界。

## 建议团队分工

- 主代理 / 架构负责人：维护 `Prompt.md`、`Plan.md`、`Documentation.md`，拆任务，合并结果，最终验收。
- UI 前端子代理：负责页面还原、组件、视觉层级、移动端适配。主要目录：`miniapp-uni/word-app1/pages`、`miniapp-uni/word-app1/components`、`miniapp-uni/word-app1/uni.scss`。
- 功能开发子代理：负责搜索、详情跳转、底部导航、学习记录、收藏、mock 数据读写。主要目录：`miniapp-uni/word-app1/common` 和相关页面脚本。
- 内容/数据子代理：负责单词数据结构、示例词、视频字段、富文本/讲解字段的 MVP 数据模型。主要目录：`miniapp-uni/word-app1/common/content-schema.js`、`miniapp-uni/word-app1/common/word-repository.js`、`miniapp-uni/word-app1/common/mock-data.js` 和产品文档。
- 测试子代理：负责手动验收清单、控制台错误、路由检查、构建检查。默认不改业务代码。
- 审查子代理：负责代码审查、安全风险、依赖风险、目录误改、完成标准确认。默认只读。

## 阶段 0：开发环境稳定

目标：
- HBuilderX 能打开 `miniapp-uni/word-app1`。
- 微信开发者工具能由 HBuilderX 拉起。
- AppID 已写入 `manifest.json`。
- 明确不要手动导入源码目录。

验收：
- HBuilderX 底部日志显示 `word-app1 编译成功`。
- 微信开发者工具可看到首页。
- 控制台没有阻塞启动的红色错误。

状态：
- 基本完成，但仍要警惕运行错外层 `miniapp-uni` 或导入错目录。

## 阶段 1：本地查词 MVP

目标：
- 首页能搜索单词。
- 热门词能点击。
- 搜索结果能进入详情页。
- 详情页能显示单词、音标、释义、构词讲解、例句/相关词。
- 底部导航先只保留“查词”和“我的”，能在这两个入口之间切换。
- 关系网、单词库、课堂不进入首版底部导航，后续迭代再加。

验收：
- 搜索 `study`、`student`、`transport` 至少三个词都能出结果。
- 点击结果进入详情页有内容，不是空白。
- 返回首页后搜索状态正常。
- 底部导航只有“查词”和“我的”两个入口。
- 微信开发者工具控制台无阻塞性错误。
- `node --check miniapp-uni/word-app1/common/mock-data.js` 通过。

状态：
- 进行中。

## 阶段 2：我的页面和本地学习记录

目标：
- 本地保存最近查看。
- 本地保存收藏或学习状态。
- 我的页面展示最近查看、收藏、学习统计雏形。
- 明确提示数据暂存在本设备，后续账号同步。

验收：
- 打开详情页后，最近查看自动更新。
- 收藏按钮点击后状态可保存。
- 清楚标注本地数据风险。
- 不依赖云服务也能运行。

状态：
- 进行中。

## 阶段 3：内容结构和视频字段

目标：
- 定义单词内容数据结构。
- 先采用 `rich_text` 或简化结构，避免前端过早变成复杂富文本引擎。
- 为视频片段预留字段：`video_url`、`start_sec`、`end_sec`、`segment_title`。
- 为单词发音预留字段：`pronunciationAudio.url` / `audioUrl`，用于详情页音标旁的小喇叭。
- 详情页预留“重放本词”和“同视频词列表”的交互位置。

验收：
- mock 数据能表达文字讲解、图片占位、视频片段信息。
- 后台上传发音音频后，详情页才显示小喇叭；没有音频时不显示，避免用户误点。
- 前端不需要为过多内容块写复杂渲染逻辑。
- 后续接后台时数据结构可迁移。

状态：
- 进行中：已新增内容数据契约和前台仓库接口，下一步接后台/云数据库。

## 阶段 4：后台和账号方案设计

目标：
- 设计最小管理后台：内容录入、词条管理、视频打点、资料管理。
- 设计用户账号体系：openid 匿名用户 -> 登录用户。
- 设计云端存储：历史、收藏、掌握单词、反馈。

验收：
- 有数据库表草案。
- 有管理后台页面清单。
- 有视频打点工具流程。
- 有云成本预估和分阶段启用方案。

状态：
- 进行中：已新增 `BackendDataModel.md` 数据库草案和 `admin-portal` 独立后台骨架；后台录入不放进用户小程序。
- 进行中：已把两个 Codex 工作树的改动分别保存到救援分支，并在 `codex/merge-rescued-worktrees-20260512` 整合后台字母折叠目录、未上传队列、JSON 容错导入和 C 课内容样例。

## 阶段 5：云服务接入和上线准备

目标：
- 决定 uniCloud / 微信云开发 / 自建服务的阶段性方案。
- 接入真实内容接口。
- 完成微信小程序审核所需的隐私、权限、内容安全说明。

验收：
- 小程序真机预览可用。
- 线上数据读写可用。
- 关键页面加载速度可接受。
- 有回滚方案。

状态：
- 待开始。

## 2026-06-20：第一版体验版 P0 收口

目标：
- 第一版仅保留查词、已发布词条详情、本机收藏、最近查看和基础学习记录。
- 正式包使用内置已发布词库，不请求远程词条 API。
- 隐藏视频、登录、头像昵称、收费权益、缺词反馈和未完成页面。

验收：
- `npm.cmd run audit`
- `npm.cmd run validate:content`
- `npm.cmd run check:miniapp`
- `npm.cmd run check:production`
- `npm.cmd run check`
- HBuilderX 编译后在微信开发者工具和真机体验版完成手动验收。

状态：
- 代码和自动检查已完成，等待 HBuilderX/微信开发者工具真机验收。

## 2026-06-22：第二版前后台文字词条动态跑通

目标：
- 后台通过受 Admin Token 保护的 `POST /api/admin/words` 发布或撤下词条。
- 小程序生产环境通过 `GET /api/words?q=...` 搜索，并通过 `GET /api/words/:id` 获取详情。
- 公开 API 与小程序仓储层均只允许 `published`；远程正常返回空结果时不使用本地旧内容。
- 网络请求 7 秒超时，失败后恢复 loading，并明确提示远程失败或本地备用状态。
- 第二版继续关闭视频模块，不新增登录、会员、收费、兑换码或未完成页面入口。

验收：
- `npm.cmd run audit`
- `npm.cmd run validate:content`
- `npm.cmd run check:miniapp`
- `npm.cmd run check:production`
- `npm.cmd run check:server`
- `npm.cmd run check`
- HBuilderX 编译并在微信开发者工具、真机体验版验证搜索、详情、未收录、下架和断网状态。

状态：
- 代码和自动检查已完成；等待 HBuilderX、微信开发者工具和真机体验版手动验收。

## 2026-06-23：首页每日象形词推荐管理

目标：
- 后台维护已发布词条推荐池、自动每日轮播模式和手动指定模式。
- 后端公开接口只返回当天有效的 published 推荐词；推荐池为空时返回空状态。
- 小程序首页通过公开 API 加载推荐，不再使用静态 `study / word-study`。
- 推荐接口失败或返回空时隐藏模块，搜索功能继续可用。

验收：
- 单词池单项、双项跨日轮播、手动指定、推荐词下架回退、空池。
- Admin API 鉴权和未发布词条配置拒绝。
- `npm.cmd run validate:content`
- `npm.cmd run check:miniapp`
- `npm.cmd run check:production`
- `npm.cmd run check:server`
- `npm.cmd run check`

状态：
- 代码和自动检查完成后，等待 server/admin 部署以及 HBuilderX 真机体验版验收。

## 2026-06-23：单词示意图媒体字段

目标：
- 后台为词条填写、预览和删除结构化示意图信息。
- 服务端保存并通过现有 published 公开 API 返回示意图。
- 小程序详情页仅在有效 HTTPS 图片存在时显示“示意图”，支持点击预览和加载失败提示。
- 不新增上传服务、媒体 SDK、视频、登录、会员或收费能力。

验收：
- 无图完全隐藏、有图显示并可预览、清空后隐藏、非法地址拒绝。
- 搜索、详情、首页推荐、发布/撤下及 published 过滤不受影响。
- 运行完整项目检查与生产安全扫描。

## 2026-09-02：虚拟支付批次7发货确认

目标：
- 在可信paid订单和已验证会员权益之后，通过可靠三阶段流程通知微信发货。
- 用010 attempt与query-operation持久化租约模型处理并发、进程中断、迟到响应和网络不确定。
- 空白2xx之外的notify结果默认不确定；当前明确拒绝白名单为空，任何不确定结果都不得自动重发，只能由序列化查单确认delivered或进入有限确认/manual review。
- dispatch提交前必须在同一事务连接上重新验证完整paid证据、会员grant/流水/快照/账本和attempt/query历史；HTTP只能发生在事务及connection释放后。

验收：
- 客户端按字节有界流式读取，超限立即停止；HTTP、读取、解析及未知响应均进入uncertain。
- 同订单同一时刻最多一个持久化query claim；租约接管后旧operation/version结果不得落库，query count只能由当前有效结果增加一次。
- attempt号、状态组合、retry/query计数、归属和provider event均从完整历史重新验证，不能靠篡改计数或摘要恢复预算。
- Client、状态机、migration、Store、Service和Route离线测试。
- 批次1～7虚拟支付回归、身份登录、会员赠送和购书福利回归。
- 隔离MySQL 8.0.46覆盖并发、唯一attempt、lease、回滚、affectedRows、commit/rollback/release、迟到响应、查单补偿和会员数据零变化。
- 不调用真实微信，不运行生产migration，不暂存、提交、推送、合并或部署。

状态：
- 代码和自动化验收完成，等待独立攻击性复审。
- 2026-09-04第三轮定向修复：终态关闭query、成功来源/时间、204清理、canonical逐字段校验、010精确结构及第二表失败恢复已实现并经隔离MySQL验收。批次7专项门禁通过；全局门禁保留既有失败，详见Documentation。等待第三次独立攻击性复审，不暂存/提交/推送/合并/部署。
- 2026-09-04第四轮最小修复：只补引号感知generated expression比较和直接Node入口schema门禁；使用正式fixture、三种真实子进程入口及隔离MySQL验证。不扩大范围，完成后等待下一次独立复审。

## 每次长任务的标准流程

### 2026-09-04 批次8实施与验收状态

- 第二轮聚焦修复：补create支付参数早期校验、entitlement时间/boolean、delivery boolean与状态对应关系；表驱动非法响应全部停止，已通过的记录归并和生命周期保持原实现。等待下一次聚焦独立复审，不提交。

- 第一次审查定向修复：完成记录全集归并/双向唯一映射、端点响应状态校验、Controller和页面生命周期代次隔离。原true+false重付、GET缺deliveryStatus、pause/resume/卸载迟到结果与共享锁fixture通过。只等待聚焦独立复审，不扩大服务端或安全设计。

- 已实现：学习权益页面及两处入口、sandbox支付Client、单操作购买编排、多订单本地恢复、明确另购确认、原支付参数透传和granted优先刷新。
- 每次操作只执行有限的GET及必要reconcile/entitlement/delivery，不设置后台无限轮询；离页后停止后续请求，回来手动查询。已标记可能拉起支付的订单只查询。
- 三份新增离线测试接入test:miniapp:purchase及check:miniapp，覆盖方法/鉴权/正文、保存失败、取消/未知/明确另购、多单及用户环境隔离、幂等恢复、平台限制及页面生命周期。
- check:miniapp、check:server:delivery、会员MVP和购书福利兑换/UI回归通过。全局check:server与三个既有失败的具体结果记录在Documentation，不修无关问题。
- 本轮仅完成JS/MJS和Vue脚本语法验证，未执行HBuilderX完整编译或微信开发者工具预览；后续必须按正确源码目录编译并验证页面与sandbox真机行为，不把离线测试描述为真机验收。
- 批次9上线前必须补跨设备/清空storage的服务端订单找回能力。当前等待独立代码审查，未暂存、提交、推送或部署。

1. 主代理读取 `AGENTS.md`、`Prompt.md`、`Plan.md`、`Documentation.md`。
2. 主代理确认本次只做哪个阶段、哪些文件可以改。
3. 如需并行，主代理分配 3-5 个子代理，并写清每个子代理的文件边界。
4. 子代理完成后，主代理整合，不直接相信结果。
5. 测试子代理或主代理运行检查。
6. 审查子代理做代码审查。
7. 主代理更新 `Documentation.md`。
8. 最终回复用户：改了什么、怎么验证、哪些还没做。

## 小块开发节奏

- 每次只做一个小功能块或一个小修复块，不把多个方向混在一起。
- 每块开始前说明本块目标、允许修改的文件、不会触碰的目录。
- 每块改完后，立即启动一个审查子代理并行审查本块改动。
- 审查子代理默认只读，重点看 bug、目录误改、依赖风险、完成标准和缺失测试。
- 主代理在审查同时运行轻量验证，审查回来后再决定是否补修。
- 冗余代码可以删除，但必须遵守 `AGENTS.md` 的删除安全规则：不批量删除，不碰自动生成目录，不删除不确定来源的用户改动。
- 删除文件时一次只删除一个明确路径文件；如果需要批量删除，停止操作并让用户手动确认。
- 每完成一块，都要向用户说明改动、验证结果、审查结论和下一块建议。
- 适当时候更新项目记忆：目标变更写 `Prompt.md`，计划/验收变更写 `Plan.md`，状态/决策/风险写 `Documentation.md`。

## 2026-09-10 sandbox 双商品兼容验收

- 验证默认及生产路径仍固定30元商品，sandbox测试开关默认关闭。
- 验证独立sandbox开启后新订单固定为1元、CNY、30天且使用独立productId；客户端请求不能传入金额或productId。
- 验证100分的签名、query_order金额、权益幂等发放和delivery查询均按同一订单快照校验，3000分既有路径不回归。
- 验证客户端只有development＋精确sandbox域名＋显式开关才显示¥1.00；生产或其他域名无可用1元入口。
- 自动测试通过后保持未提交，进入独立复审；未经复审不部署、不创建真实订单。
- 当聊天上下文变长、工具输出过多、或连续完成 3-5 个功能块后，主代理要提醒用户压缩上下文或重新开一个窗口，并确保 `Documentation.md` 已记录当前状态。

## 2026-09-11：退役 `admin.baxiaota.com`

目标：
- 正式后台只由 `https://baxiaota.com/admin/` 提供，正式 API 只由 `https://baxiaota.com/api/...` 提供。
- 移除微信 request 合法域名、DNS 和 Nginx 中仅用于旧地址跳转的 admin 子域名资源。
- 主域名、sandbox、支付代码、支付配置、订单和数据库保持不变。

已完成：
- 合并后全仓复查 `admin.baxiaota.com` 为 0 命中；生产后台静态目录、API 发布目录及 PM2 环境同样为 0 命中。
- 微信 request 合法域名已移除旧 admin 域名，保留 `https://baxiaota.com` 和 `https://sandbox-api.baxiaota.com`；登录和会员权益读取回归正常。
- DNSPod 的 `admin` A 记录已删除；Cloudflare、Google、阿里公共 DNS 均返回名称不存在，主域名和 sandbox A 记录保持正常。
- `/etc/nginx/sites-enabled/pictographic-admin` 单一软链接已停用；`nginx -t` 成功后平滑 reload，Nginx 状态 active，生效配置无 admin vhost。
- 公网回归：主站、`/admin/`、正式 `/api/health`、sandbox `/api/health` 均为 200 且 TLS 正常。

剩余收尾：
- 评估并单独清理只服务旧证书验证的 `_dnsauth.admin` TXT，禁止误删 `_dnsauth`、`@` 或 `sandbox-api`。
- 保留 `/etc/nginx/sites-available/pictographic-admin` 和旧证书文件，直到回退窗口结束；之后再分别取得授权清理。
- 主域名免费证书已独立重新申请并部署：覆盖 `baxiaota.com`、`www.baxiaota.com`，北京时间 2026-12-10 11:59:59 到期；公网证书、首页、`/admin/` 和 `/api/health` 已验证正常。该免费证书不自动续期，后续必须在到期前再次人工申请并部署。
- 新旧主域名证书的回滚备份和上传暂存副本目前保留；确认回退窗口结束后，再分别取得授权清理，不与旧 admin 证书材料混合操作。

## 2026-09-14：`xpay_goods_deliver_notify` 开发与验收

- 路由层：公开入口与 `/api/user/virtual-payment/*` 明确隔离；严格配置、查询参数、恒定时间签名、Content-Type、UTF-8 和 16 KiB 原始正文门禁，所有响应 `no-store`。
- 事实层：独立规范化 `GoodsInfo` 和可选 `WeChatPayInfo`；`Attach` 必须等于锁定订单号并进入 canonical fact/hash，可选 `TeamInfo` 的四个已知字段按官方类型验证。事件键只由事件类型和已验证订单号语义生成，摘要由可从订单与事件列重建的可信事实生成，不混入 nonce 或原始正文。
- Store 层：entitlement、message callback、delivery claim/recovery 及共享 helper 全部统一按订单行 → 会员调度/会员记录 → delivery attempt/query → payment event 的顺序加锁；活动 attempt 直接冲突回滚。无活动 attempt 时，同事务校验 Attach 和重复事实、插入或递增事件、补齐 paid、按 orderNo 发放一次会员并写 delivered，提交前不返回成功。
- 主备仲裁：消息功能有效启用时，`/delivery` 首次只写 `pending + next_retry_at=now+60s`，窗口内不建 attempt、不调用微信；到期后才创建既有主动发货 attempt。消息先完成则兜底只读 delivered，兜底先取得 attempt 则消息失败。
- 测试：validation、Store transaction、route 三套离线测试覆盖 Attach/TeamInfo、官方最小/嵌套消息、扩展字段、MchOrderNo、重复/冲突/并发、活动 attempt、OPTIONS、正文中断与敏感信息；隔离 MySQL 8.0.46 脚本对 settled rejection 逐层检查数据库错误和显式业务码，使用两个真实连接验证 entitlement/message、message/到期 fallback 及同用户1元+30元两订单真并发，验证连续60天会员区间、生产 Service 形成 uncertain、四种活动 attempt 不覆盖以及会员写入后注入失败的完整回滚，并断言相关表均为 InnoDB、无死锁或锁等待超时。
- 限制：不运行生产迁移、不访问服务器或微信真实接口；真实 MySQL 门禁只允许在无共享卷、随机测试库的本地临时容器中执行并清理。生产启用及 AES 安全模式必须后续单独实现和复审。

## 2026-09-15：消息回调 AES 安全模式

- 新增独立 crypto 传输模块，配置必须显式选择 plaintext 或 aes；aes要求合法43字符EncodingAESKey和小程序AppID，继续受 development+sandbox+Env=1 门禁约束。
- 路由在AES模式完成外层查询/密文验签、解密和可选openid绑定后，复用现有身份、订单、消息规范化和Store流程；业务成功JSON按同一AppID封装规则加密返回。明文路径保持原响应。
- 专项测试覆盖独立硬编码成功向量、签名、Base64、padding、32字节总长度、AppID、UTF-8/JSON、重复参数、必填外层ToUserName、路由Store单次调用及测试端独立成功响应验签/解密；不重做Store并发架构，不访问数据库或真实微信。

## 2026-09-15：EncodingAESKey 兼容修复

- EncodingAESKey继续要求字符串、43位标准Base64字符且补`=`后严格得到32字节，但允许最后字符的未使用低位非零，不再以规范重编码文本相等作为有效性条件。
- 增加全假值非规范Key的独立解码、配置接入及加解密回归；其余AES传输与支付链路不变。

## 2026-09-15：虚拟支付 production / Env=0 开发验收

- 参数化权威环境映射及服务器签名、session、微信Client、Service、Store、对账、发货和AES消息链路；production订单固定为production/0/¥30，sandbox保持sandbox/1及双商品能力。
- 小程序production仅允许release包、正式API域名、Env=0和¥30，恢复记录按环境隔离；sandbox继续允许development下develop/trial及Env=1。
- 扩展production preflight，在支付启用时检查production三项支付配置、禁用¥1开关及JSON AES消息必需配置，不输出秘密，也不接入普通健康检查。
- 使用全假值离线测试覆盖Env映射、错环境拒绝、生产AES固定向量及响应独立验签解密；Store变更需在可用的隔离MySQL环境执行集成门禁。全部修改保持未暂存、未提交并等待独立复审。


## 2026-10-11：巴小塔第一批进入待独立审查阶段

- 已在 codex/baxiaota-entry-container 完成 Vue2 浮窗、普通 game-baxiaota 分包及双路径返回；原 manifest 配置保留，增量开启分包优化。
- HBuilderX 开发与本地发行编译通过；分包资源归属、原生页面栈、拖动吸边、位置恢复、搜索隐藏与词卡点击已验证。
- 离线专项测试和内容/语法检查通过；真实手指页面滚动、真机键盘及不同屏幕安全区仍需补验，尚不标记完整验收通过。
- 下一步为独立审查及补验，本批停在未暂存、未提交状态；完整记录见 docs/development/BAXIAOTA_ENTRY_BATCH1_2026-10-11.md。

### 2026-10-11：巴小塔第一批源码复审及真机验收通过，待版本提交

- 已修复 BottomNav 异步测量乱序：入口捕获请求序号，延迟步骤及结果回调仅允许最新有效首页写边界，隐藏/卸载使旧任务失效。
- 实际页面方法的可控异步回归、实际 watcher/生命周期和多触点方法序列测试通过；开发与本地发行重新编译通过。
- 用户已在23:02:03编译的 P2 最终预览版本上确认 iPhone 12 拖动吸边、防误开、浮窗外滑动、搜索与键盘显隐、进入返回、双指触摸及切后台恢复均无问题。其他设备、不同安全区与单独冷启动定位尚无明确证据。
- 用户最终确认页面正常滚动、浮窗保持屏幕位置、不误打开游戏及其他本轮真机项目通过，并确认第一批状态为“源码复审及真机验收通过，待版本提交”。设备 iPhone 12，预览版本为北京时间2026-10-11 23:02:03最终编译；iOS/微信版本未提供。
- 按本轮授权仅以明确文件路径暂存已审查的12个代码、资源、测试及文档文件，manifest仅纳入分包优化配置增量。暂存后停止，不提交/推送/正式上传/审核/发布/部署，不进入下一批迁移。详见开发记录最终验收章节。

## 2026-10-12：巴小塔第二批待独立审查

- 第一批已合入master。本轮功能分支 codex/baxiaota-game-migration 从65694dbacd8763c2ff71f72f9d9270ec788f2721开始，HEAD不变。
- 完整手动/演示流程、暂停继续、详情/总结/重玩/离页清理、Canvas请求序号及图片失效控制已实现；教学和九张资源限定在原普通分包。
- 实际方法的可控异步专项回归、第一批回归、check:miniapp、内容与语法检查通过；开发及upload=false本地发行编译成功，真实编译页面完整流程和截图/GIF证据已记录。
- 当前阶段：实施及本地验证完成，待独立审查；第二批真机验收与内容审校待完成。不暂存、不提交、不推送、不正式上传发布。完整记录见 docs/development/BAXIAOTA_GAME_BATCH2_2026-10-12.md。

## 2026-10-12：第二批审查修复及布局，待针对性复审

- 三个P2及关联滚动重建处理完成；游戏页布局收紧，设计坐标/图形等比/第二次上拉/阈值保留。
- 实际方法异步专项、既有入口回归和项目检查通过；开发14:13:23、本地发行14:14:31成功，未上传。最终版完整手动、总结滚动回看/直接重玩、三次滚动重入、四阶段暂停接口及连续演示重新验证。
- 用户确认14:01:42同布局版初始入口完整可见、连续演示无遮挡；最终版窗口停帧图片仍受采集工具失效限制，第二批手机与内容审校待验。当前状态为待针对性复审，不等同真机验收完成。
- 详情、修复文件、证据及包体积见 docs/development/BAXIAOTA_GAME_BATCH2_REVIEW_FIX_2026-10-12.md。保持原分支/HEAD和空暂存区，不提交/推送/正式上传发布。


## 2026-10-12：第二批真机反馈修复完成，待针对性复审

- 五项反馈已处理；专项/第一批回归、静态/内容检查、开发/本地发行编译及模拟器完整手动/自动流程通过。
- 四张PNG原生加载与重试通过，长词真实测宽单行，固定白底底栏各阶段和滚动位置一致；Canvas比例/滚动触摸映射正确。
- 开发编译16:25:34.984，本地发行16:39:40.188（不上传），开发预览二维码16:41:46。等待本轮iPhone12实测；真机旧WebP失败确切原因未确定，不把兼容处理标成手机已验收。
- 保持codex/baxiaota-game-migration及既有HEAD，所有改动未暂存、未提交；记录见docs/development/BAXIAOTA_GAME_BATCH2_DEVICE_FEEDBACK_2026-10-12.md。


## 2026-10-12：第二批双端适配，待针对性复审／真机复验

- 首页实际导航高度／活动区原点限制完整浮窗；游戏去掉重复安全区占位及底栏分界，保留系统手势区。
- 新增可控异步尺寸回归、比例／非整数DPR测试；专项、check:miniapp、内容检查、开发／本地发行编译通过。iPhone12及用户切换的Pixel9模拟器完整手动／自动、教程／长词／固定底栏／滚动映射通过，截图及尺寸JSON已保存。
- 最终开发17:36:14.965、本地发行17:40:45.190，预览二维码17:44:17；手机新版本验收仍待完成，不用模拟器结果替代Redmi／iPhone12。
- 保持原分支、HEAD及空暂存区，不提交／推送／正式上传发布。记录见docs/development/BAXIAOTA_GAME_BATCH2_DUAL_ADAPTATION_2026-10-12.md。


## 2026-10-12：教程图片重试P2，待针对性复审

- 节点绑定序号及真实编译派发回归完成；新成功后旧错误／旧成功、连续重试和当前失败后再次重试通过。
- 开发20:04:18.265、本地发行20:06:37.797（upload=false）编译完成，两份产物包含修复；专项、check:miniapp、validate:content通过。
- 保留原分支／HEAD及空暂存区，不提交／推送／正式发布；本轮不生成新预览二维码，17:36旧预览仍属原已反馈布局版。详情见docs/development/BAXIAOTA_GAME_BATCH2_TUTORIAL_RETRY_P2_2026-10-12.md。


### 2026-10-12：第二批最终验收状态与提交前整理

最终状态（2026-10-12，用户已确认）：17:36:14.965 开发预览版用户真机验收通过；20:04:18.265 开发版／20:06:37.797 本地发行版的最新修复源码针对性复审通过，教程图片重试 P2 已关闭，实际编译事件派发回归通过。

版本边界：最新 P2 异常分支的证据为源码复审及编译派发回归，不扩大为新版本异常分支全部经真机验收。旧二维码对应17:36版，不包含最新修复，本轮未生成新二维码。

历史记录与各版本证据保留；下文“待复审／待真机复验”等表述为当时状态，以本段最终状态为准。本批已进入待本地提交阶段，仅按已核对清单暂存，不提交、推送、合并或正式发布。


## 2026-10-14：首页UI安全集成第一轮，待独立审查

首页卡片UI逐块迁移完成；服务端当前推荐展示投影、客户端专用投影及basic缓存兼容完成。首页专项本地HTTP／实际页面方法、已有安全／会话／会员／接口／浮窗测试通过；小程序静态检查、内容校验、HBuilderX本地发行及真实编译图安全扫描通过。没有启动生产预览，真实后台和真机仍未验收。原UI／主仓库／备份不改，所有增量未暂存；详见docs/development/UI_INTEGRATION_20261014.md及结果JSON，停止待独立审查。


## 2026-11-24 邀请生产发布

邀请正式上线进入生产备份、既有支付兼容集成及部署阶段，平台发布尚未完成。 详见docs/INVITATION_PRODUCTION_RELEASE_20261124.md。

## 2026-11-27 生产基线反爬兼容本地完成待复审
独立工作树content-read-production-compat已移入最小反爬补丁，真实隔离MySQL及邀请/支付/会员时间/前端会话相关回归通过，保持未暂存未提交。下一步独立复审，之后另行安排编译与页面验收；参数、上线候选及部署不在本轮执行。见docs/CONTENT_READ_PRODUCTION_COMPAT_LOCAL_REVIEW.md。
