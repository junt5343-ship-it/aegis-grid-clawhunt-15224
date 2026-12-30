# 可复现环境与离线运行

验证环境：Windows x64、Node.js v26.15.1。实际npm、系统版本、Edge版本和完整命令输出见evidence/clean-verification.txt及browser-results.json。依赖精确版本在package.json、package-lock.json；起始骨架也具有自己的Vite+TypeScript配置与锁文件。

## 离线玩参考成品（无需npm安装）
包内dist已经包含Vite打包的Three.js、CSS和页面。断开外网后，在题包根目录执行node tools/server.mjs，再访问终端显示的127.0.0.1地址。服务只读本地静态文件；它是本地复现方式，不是平台交付链接。公开仓库及固定commit才是交付入口。也可由任意静态HTTP服务器服务dist。不使用file://运行ES模块。

## 从源码构建
先执行npm ci，再npm run build；会依次严格TypeScript检查、Vite打包、编译无渲染模拟与Agent接口。首装需要npm可访问或本机已具备锁定依赖缓存。最终验收同时实际执行npm ci --offline，证明在本次准备好的缓存上可离线重装；包内不谎称携带跨平台的全部npm缓存或浏览器安装包。不要用npm update代替npm ci。

## 无GPU软件WebGL验证
npm run test:browser通过Playwright启动headless Edge（若未安装Edge，使用npx playwright install chromium准备浏览器；首次下载需网络），带--enable-webgl --use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader参数。它检查真实UNMASKED_RENDERER包含SwiftShader/llvmpipe/Software，而不是仅根据启动参数声称成功。实际浏览器结果为SwiftShader，并保留截图、交互和首关三波胜利结果。未在本机测试的操作系统不声称已验证。

自动化浏览器未访问任何外部域名；本地JS/CSS不引用CDN、在线图片、字体或贴图。软件渲染速度随设备变化，不承诺所有设备固定帧率。
