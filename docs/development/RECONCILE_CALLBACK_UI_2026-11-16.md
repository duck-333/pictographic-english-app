# 已完成订单购买页未确认：本地修复｜2026-11-16

用户确认11月16日购买时实际线上仍为2.0.5。已定位历史实际上传产物membership-diagnostic-view-p2-ea4a77e/mp-weixin（项目外保留，未修改）。使用其runtime/vendor、真实编译页面/WXML __e事件和uni.request模拟回调完成时序，未调用真实网络/支付。

## 实际发布版行为及复现

首次GET返回pending/not_ready/not_ready；回调完成后reconcile返回HTTP409、PAYMENT_ORDER_NOT_RECONCILABLE。API层将非成功响应转为带业务code的Error，controller没有恢复分支，直接抛到页面。模拟实际调用序列为discover、entitlements、confirm、login、create、native、get、login、reconcile；仅一次get，无最终读单或会员刷新。真实编译页显示“暂时无法确认购买结果，请稍后查询或联系客服”，记录hint=unknown。

复现脚本与结果位于本窗口reproduce-published-409.cjs、native-path-callback-409-result.json。用户提供的生产本单回调processed/delivered与reconcile409属于定位线索；生产409响应业务码未留存，本地复现使用服务端已完成状态会触发的PAYMENT_ORDER_NOT_RECONCILABLE，不冒充已从生产读取该码。

## 最小修复

只改miniapp-uni/word-app1/common/virtual-payment-purchase.js的reconcile边界：通过原HTTP观察回调记录本次状态，只有HTTP409且业务码PAYMENT_ORDER_NOT_RECONCILABLE才重新GET一次同一orderNo。复用会话/生命周期检查、validateSummary同单/状态验证；仅新读取的paid/granted/delivered三状态同时满足时继续成功路径。其他409、非409、错单、无效响应、仍pending或仅granted、读失败均不当成功，不循环重试。

成功后沿用既有refresh/onEntitlement更新会员到期，publish delivered更新记录；实际Vue页面run/finally会清空旧message并reloadRecords，pendingRecord为空、记录显示会员已到账、查询按钮按isFinished收起。没有新增entitlement或delivery调用，没有改服务端、路由、支付参数、会员发放或重试规则。

## 本地验证

- node scripts/test-miniapp-virtual-payment-purchase.mjs通过：原端点响应契约/持久化/会话/重入测试及新增8种回调竞争场景。
- 实际Vue页面script方法与computed配合真实controller测试通过：两次get、delivered提示、旧待确认message清空、pendingRecord为空、expiryText=2027-01-10、无再次授予/发货调用。
- node scripts/test-miniapp-learning-benefits.mjs通过：既有页面方法、生命周期和Vue脚本语法；不是完整uni-app构建。
- 初次新增负例测试因没有捕获预期抛错失败，修正测试错误捕获后通过；未以忽略错误替代断言。
- 无真实支付、微信查单、生产恢复/发货或数据库修改；未重新构建、上传或部署小程序。用户要求本地测试验收，本轮未做手机验收。

## 文件与边界

业务源码1份、测试1份：common/virtual-payment-purchase.js和scripts/test-miniapp-virtual-payment-purchase.mjs；同步Prompt.md、Plan.md、Documentation.md及本报告。原上传产物只读。写入前检查文件快照，不回滚其他窗口修改，不暂存/提交/推送/部署。

发布该客户端修复仍需后续编译与上传授权；目前线上2.0.5不会因本地修改自动变化。无需再次真实购买来测试。旧单发货/平台规则排查与本次页面修复分开处理。
