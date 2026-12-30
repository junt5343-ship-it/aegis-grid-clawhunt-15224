# Agent状态与操作接口

页面完成初始化后读取window.aegis.version。snapshot()给出关号、资源、耐久、波次、phase、暂停、击破、时间、塔和敌人状态以及当前路径，返回副本。renderer()提供Three.js版本、三角形数、绘制调用及网格的屏幕坐标，用于只读渲染/点击验收。

command接受如下对象，返回{ok,error?,state}。未列出的操作或无效参数必须被拒绝；没有加钱、杀敌、直接获胜、任意跳关、修改时间的接口。
~~~js
{type:'build',x:3,y:3,tower:'pulse'} // pulse|cannon|frost|rail
{type:'upgrade',id:1}
{type:'sell',id:1}
{type:'startWave'}
{type:'pause',value:true}
{type:'speed',value:2} // 仅1或2
{type:'reset'} // 仅重开当前关
{type:'nextLevel'} // 仅当前已胜利且非最终关
~~~
用真实按钮、坐标控件或该接口都执行同一游戏规则；可采用其一验收，但浏览器自动化还必须实际检查按钮与鼠标Raycaster。允许正确实现更换内部数据结构/美术，须保持行为契约或提交适配器，不能绕过资源和阶段约束。
