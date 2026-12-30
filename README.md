# AEGIS GRID · 立体哨塔

ClawHunt #15224 / B2 Three.js·塔防·专家·#06212。Vite + Three.js + TypeScript，5个JSON战区×3波、4类差异化防御塔、升级售卖经济、A*改道与防堵路、HUD、倍速/暂停/重开。无音频或在线资产。

## 四件套与双验收
|材料|路径|
|---|---|
|原始需求、操作与数值、胜负规则|brief/REQUEST.md（无解法源码）|
|独立可构建的干净起始工程、JSON输入|starter/（Vite+Three.js+TypeScript，无解题逻辑）|
|可复现环境与离线说明|ENVIRONMENT.md、两个package-lock.json|
|完整可玩参考成品|src/、index.html、dist/|
|自动验收、骨架拒绝和错误实现控制|tests/、evidence/|
|Agent状态/操作接口、试玩、逐项是/否Rubric|src/agent.ts、rubric/|
|来源与训练/评测/改写授权、依赖SPDX清单|SOURCES.md、LICENSE、licenses/|

## 运行与验收
~~~sh
npm ci
npm run build
npm test
npm run test:starter
npm run test:negative
npm run test:balance
npm run test:browser
npm start
~~~
访问http://127.0.0.1:4173。开发模式npm run dev。浏览器准备与完全离线玩dist见ENVIRONMENT.md。

参考解必须通过13项核心/Agent行为测试、三种错误变体拒绝、真实软件WebGL浏览器操作、五关正常经济可赢序列。同一个12项核心行为套件对起始骨架编译后运行，必须返回非零；它能构建，但不应通过游戏行为验收。evidence/starter-rejection-raw.txt是真实失败输出，不是伪造示例。

起始工程可独立进入starter目录执行npm ci、npm run build、npm start。正式评测时只给候选者brief、starter、rubric及外部测试契约；参考答案src/和通关证据仅给评测者。

## 操作
选择炮塔后点战场空格或坐标部署；点击已有塔管理升级/售卖。空格启动波次、P暂停、R重开。鼠标悬停预览是否合法；通关后“下一战区”。五关正常经济的实际可赢动作序列见evidence/balance-witnesses.json，首关真实UI三波通关截图见evidence/victory.png。

window.aegis.snapshot()返回状态副本；window.aegis.command(...)使用同样的合法操作和资源校验，不能注入金钱、伤害、时间或直接胜利。接口契约见rubric/AGENT_API.md。

## 证据与限制
干净目录的实际命令、环境与原始输出在evidence/clean-verification.txt；浏览器结果与PNG同目录。自动测试证明所列行为，不把自动测试当成完整审美证明。单人单机，无联机后端、付费素材或存档系统。暂停冻结模拟；后台标签页不追赶全部现实时间。
