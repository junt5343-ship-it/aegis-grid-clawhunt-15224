# 起始工程：Vite + Three.js + TypeScript

这是干净、可独立安装/构建/运行的起始工程，不含建塔、经济、战斗、寻路或胜负逻辑。src/core.ts只提供接口占位；src/levels.json为输入配置。

在starter目录运行npm ci、npm run build、npm start，访问服务地址。开发使用npm run dev。骨架能构建和显示基础棋盘，但必须不能通过外部行为验收。

原始需求见题包brief/REQUEST.md。候选者只应获得需求、起始工程和评分标准，不获得参考解。完成后外部验收器使用相同Game接口（可对等适配不同内部实现）编译候选core.ts并运行行为测试；不允许写死种子/假造结果。
