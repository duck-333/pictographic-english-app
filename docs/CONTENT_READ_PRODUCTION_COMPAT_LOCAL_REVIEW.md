# 文字反爬生产版本兼容：本地交付待复审

日期：2026-11-27。本轮仅兼容移植、相关本地测试与交付记录。

## 工作树与基线

- 工作树：C:/Users/Lenovo/.codex/worktrees/content-read-production-compat/pictographic-english-app。
- 分支：codex/content-read-limits-production-compat。
- HEAD/完整生产基线：623acf4777ff92ce86d5e3ef7d5b2b31c9a9ec84。
- 反爬来源：557d1c4b9894aa6210a549c266db437844bebd17（PR #63）。
- 原工作区、原反爬工作树及已有未提交资料均保留；未在这些工作区切分支、整理、写入或暂存。

## 改动与复用

来源补丁的13个代码/迁移/测试文件按修改块应用到生产基线，无冲突；测试在复用基础上作下述必要补充。未复制来源提交的历史阶段文档；本文件及三份项目文档只记录本轮兼容结果。

- server/content-read-guard.mjs：直接复用统计、去重、临时冷却、账号内及分批过期清理逻辑。
- server/index.mjs：在既有全文请求中传入protectContentRead并返回独立429冷却提示，既有推荐免费分支保留。
- server/user-entitlement-store.mjs：只增加策略导入/初始化与consumeQuota内的事务接入；沿用生产已有权益模块。
- miniapp-uni/word-app1/common/word-repository.js及pages/word-detail/index.vue：传递Retry-After并显示临时冷却，不显示次数不足或付费引导。
- database/migrations/012_create_content_read_guard.sql及server/migrations同名文件：直接复用两张最小表及索引；更新既有迁移清单与清单测试。
- scripts/cleanup-content-reads.mjs：直接复用来源版本。scripts/test-content-read-mysql.mjs复用来源测试，并增加冷却中复习逐次耗尽余额、余额归零后已读词仍不得全文的真实MySQL回归。
- scripts/test-content-read-restart-probe.mjs：断言不变，仅将输出说明改为“新进程读取持久化状态”，避免本轮没有重启数据库却声称完成容器重启验证。
- scripts/test-content-session-isolation.mjs：直接复用冷却文案及会话断言和组件占位补充。

没有重写反爬算法；业务适配仅为既有生产结构上的修改块接入。与master的其他差异没有移入。

## 生产行为保留依据

相对623acf4，现有server/index.mjs仅增加全文保护参数和冷却响应；权益模块仅增加反爬接入。

逐文件比对确认server/virtual-payment-client.mjs、server/virtual-payment-service.mjs、server/identity-store.mjs、server/invitation-registration-service.mjs、server/invitation-reward-service.mjs、前端virtual-payment-purchase.js及user-entitlements-api-client.js与生产基线一致。

权益模块中的membershipDatesFromAudit、membership_time_audit查询、grantInvitationRewardInTransaction均保留；没有整份覆盖模块。邀请注册/发奖服务、现有支付发货JSON请求及响应处理、会员时间审计兼容逻辑均未删除。没有修改支付价格、会员有效期、注册赠30次、邀请规则或视频逻辑。

## 实际验证

新工作树没有安装依赖。用系统临时目录content-read-production-compat-deps.mjs仅把缺失的mysql2解析到原仓库已有依赖；相对导入仍执行新兼容工作树代码。未新增依赖或改node_modules。执行命令采用：

    node --import file:///C:/Users/Lenovo/AppData/Local/Temp/content-read-production-compat-deps.mjs scripts/<测试文件>

| 命令中的测试文件 | 结果与范围 |
| --- | --- |
| test-content-read-mysql.mjs | 通过。真实MySQL 8.0.46，复用本机baxiaota-content-read-local，127.0.0.1:3312；创建隔离库content_read_local_aaf251bc03ae，执行004/005/006/012及012重复执行。默认360/6h、低于短时限速的连续读取、同词去重、账号隔离、并发/重试、扣次幂等、冷却拒绝不扣次、到期恢复、清理及写入故障回滚通过。会员、按次、匿名预览、推荐免费、HTTP别名/会话亦通过；补充用例证明冷却期间复习仍逐次扣次，耗尽余额后旧词不能免费全文。词库/用户资料为合成夹具，权益/冷却事务用真实SQL。时间受测试时钟控制，未等待真实6小时。 |
| test-content-read-restart-probe.mjs content_read_local_aaf251bc03ae 1795673952000 | 通过。另一个新Node进程连接同一隔离库，冷却仍拒绝新词、已读词仍可复习；本轮没有重启MySQL容器，不声称验证了数据库服务器重启。 |
| test-invitation-mysql-migrations.mjs | 通过。012纳入现有迁移清单及异常文件检查；非邀请全量数据库回归。 |
| test-invitation-registration-api.mjs | 通过，本地HTTP/服务夹具；预期错误路径日志不作为失败。 |
| test-invitation-reward-service.mjs | 通过，邀请恢复轮询、启动及登录隔离夹具。 |
| test-virtual-payment-client.mjs | 通过，发货请求/响应及清理回归，本地模拟网络，无真实支付。 |
| test-payment-closeout.mjs | 通过，UTC驱动/API/本地日期、支付等待/恢复/重试、生命周期取消、无重复发权益；使用真实mysql2日期编码与SQL夹具，非真实支付或生产DB。 |
| test-membership-grant-store-datetime.mjs | 通过，会员DATETIME SQL夹具回归，非真实MySQL集成。 |
| test-content-session-isolation.mjs | 通过，实际Vue脚本/API客户端/repository的冷却文案、等待时间、退出/换号/重新登录及缓存隔离，原生UI被模拟。 |
| test-miniapp-invitation-result-session.mjs | 8项通过，邀请结果在异步返回/退出/换号/隐藏后的隔离。 |

首次test-payment-closeout.mjs因临时依赖桥仅处理ESM错误、未处理CommonJS的MODULE_NOT_FOUND而中断；只修正临时桥后重跑该失败项并通过，没有改支付业务或已有回归测试。没有重复已通过的其他测试。

最终diff空白检查及范围比对通过，来源算法及迁移文件一致；数据库测试只增加上述权益耗尽的复习回归。未运行邀请/支付全量MySQL历史测试。本轮按阶段要求不做HBuilderX编译、微信页面或真机验收；留待兼容代码独立复审后安排。

## 参数、迁移及启动配套（仅说明）

正式默认值仍为360个不同普通词/6小时、冷却6小时，无额外按小时速度检测。复习不刷新首次记录；推荐词免费例外、原短时限频和原权益规则保留。

已确认当前普通词仅51个：默认阈值无法在单账号首次读完整库之前触发。兼容开发完成不等于该参数已经适合上线；参数调整另行安排。

012只新增content_read_words、content_read_cooldowns及对应主键/时间索引。后续应在启用新版后端前安排迁移、确认运行账号必要DML权限；本轮仅执行隔离库迁移。请求内清理本账号过期记录，批次脚本负责休眠账号积累，可后续由现有运维调度使用显式DB环境变量运行。没有引入Redis、验证码或后台风控页面。

生产既有runtime-server-entry.mjs为部署侧薄入口，不属于本基线受跟踪文件；后续继续保留其导入server/index.mjs/startServer的现有方式。本轮不创建替代入口、不改PM2架构或配置。新增模块通过既有服务入口及权益store加载。

## 交付状态

HEAD仍为623acf4；所有改动保持未暂存、未提交。未SSH、未生产核查、未连生产库、未调整服务器或权限、未推送/合并/部署/提审。只交付本轮兼容结果，等待独立复审。
