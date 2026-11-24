# 发货请求契约最小修复｜2026-11-12

## 范围与依据

支付工作树C:/Users/Lenovo/.codex/worktrees/ios-virtual-payment/pictographic-english-app，分支codex/ios-virtual-payment，基线13ed20673f862174c585a383a702cd2a81d1b9af。本批只做本地修复、测试和独立复审，不暂存、提交、部署，不查询或重发生产订单，不修改数据库或小程序。

微信官方notify_provide_goods文档：https://developers.weixin.qq.com/miniprogram/dev/server/API/VirtualPayment/api_notify_provide_goods.html 。已实际下载正文；Request Payload定义order_id/wx_order_id二选一及number env，access_token为查询参数；返回体写“无”，错误使用通用错误码。文档副本在本窗口notify-provide-goods-official.txt。未获得该接口支持errcode=0 JSON成功封套的官方证据，因此此类响应保持uncertain。

旧客户端把order_id/env放进URL，POST没有JSON正文；旧测试反向断言这种错误行为。此前正式发货尝试返回非空正文，被统一归为UNEXPECTED_RESPONSE，实际正文未留存，不能据此还原微信错误码或断言未受理。

## 修改

- server/virtual-payment-client.mjs：仅修notify请求为JSON.stringify({order_id,env:number})，沿用application/json; charset=utf-8、access_token、超时/大小/UTF-8/重定向限制；query_order及其签名保持原样。
- 发货响应：完整读取成功的空/空白正文视为文档规定的无返回体成功；非零整数errcode为明确API业务错误，保留安全数值错误码，不保留errmsg原文；非JSON为解析错误；errcode=0 JSON、其他不识别的JSON或错误类型均为未知结果，不作业务失败或发货成功结论。HTTP错误、超时、网络与读取错误沿用原处理。
- 明确API业务错误不等于“明确未受理”；Service仍将所有非成功结果记uncertain，不扩充可重发白名单，不绕过查询仲裁。
- scripts/test-virtual-payment-client.mjs：按官方字段位置和数字env修正错误断言，覆盖sandbox/production、Content-Type、各类响应及错误信息脱敏。
- scripts/test-virtual-payment-delivery.mjs：实际客户端与Service联测业务错误/解析错误/未知JSON后的uncertain与下一次查单；已存在confirming订单的查询路径；增加会员发放方法陷阱，确保恢复不调用发放。

## 本地验证

- node scripts/test-virtual-payment-client.mjs：通过（含原204、超时、流清理、大小、UTF-8等相关边界）。
- node scripts/test-virtual-payment-delivery.mjs：通过（含原Apple/商品/环境事实校验及新uncertain联测）。
- git diff --check：通过，仅提示既有Git换行策略LF/CRLF信息。
- 首次在项目外候选快照运行Delivery测试因无mysql2依赖失败，后使用原支付工作树既有依赖验证通过，没有安装依赖。
- 本轮未运行MySQL集成或手机测试。Store/Service状态机代码未改变；既有数据库幂等及事务证据复用，不把本地mock方法调用断言扩展为新一轮真实MySQL验收。

## 已confirming/uncertain订单的恢复边界

本单历史现场状态paid/granted/confirming，attempt1=confirming/uncertain，10:30:16发货响应异常；会员grant/流水各1条，正确结束北京时间2026-12-11 15:07:11。微信后台截图目标单在未发货筛选内，不能用它直接修改数据库最终态。

现有Store规定60秒退避、最多3次确认查询、15分钟确认窗口，均保留。claimDeliveryWork先检查窗口与次数，已经耗尽时直接manual_review，不再发起查单。未耗尽时先查询微信并校验订单/环境/金额/交易引用/时间事实：status4且发货时间有效可由查询确认delivered；status2/3不能证明此前请求不会迟到，保持confirming或达到上限转manual_review，不能重发。明确失败可重发白名单仍为空，不新增notify attempt。terminal manual_review也不会因本修复自动开放重试。

因此本修复解决请求构造和响应分类，也适用于窗口内旧单的查询确认路径，但不承诺本单自动收尾：本单10:30尝试的15分钟窗口过后，普通恢复可能直接进入人工复核。若要在超窗后读取微信状态并受控收尾，需要另批设计和授权；不得为恢复而重置attempt、改最终状态或连续点击。也不能把“部署修复后再点一次即可完成”作为操作承诺。

本轮后续：完成独立针对性复审并保存结论。生产部署须另授权，先核对线上兼容源码差异；不把开发目录整文件覆盖线上兼容版。本单生产查询/重发仍需明确授权与独立执行方案，不随修复或复审自动执行。

## 独立审查修正

独立只读审查发现初稿将通用errcode0封套直接视为成功，缺少此接口primary依据，可能误记delivered（P1）。已撤回该成功分支，增加实际Client/Service联测：errcode0 JSON仍记uncertain，下一步只查单不重发、不发会员。最终复核结论另行保存。测试中的Store替身用于验证服务调用顺序，不将status3场景的替身manual_review结果冒充真实Store立即转人工；真实Store仍按次数/时间限制决定confirming或manual_review。
