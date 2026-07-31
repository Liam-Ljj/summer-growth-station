const V2_KEY = 'summer-workbench-v2';
const V1_KEY = 'summer-workbench-v1';
const REWARD_DEFAULTS_VERSION = 2;
const $ = selector => document.querySelector(selector);
const localDay = (date = new Date()) => date.toLocaleDateString('en-CA');
const dateLabel = (date = new Date()) => date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'numeric', day: 'numeric' });
let todayKey = localDay();
let parentActive = false;
let activeTask = null;
let selectedPhoto = null;
let previewUrl = ''; let fullPhotoUrl = '';
let historyRange = 'today';

const DEFAULT_REWARDS = [
  ['🎮', '蛋仔派对加时 10 分钟', 50], ['🕹️', '蛋仔派对加时 30 分钟', 130],
  ['📺', '看电视 20 分钟', 100], ['🍦', '吃一次冰淇淋', 350],
  ['🍿', '买一次零食', 350], ['🔴', '玩弹珠一次', 400],
  ['🎬', '看一场电影', 800], ['🍢', '吃一次烧烤', 1200]
].map(([icon, title, cost], index) => ({ id: `reward-${index}`, icon, title, cost }));
const POEMS = [['《山行》', '朗读 3 遍，背诵并默写 1 遍。'], ['《小池》', '背诵全诗，圈出最喜欢的一句。'], ['《江雪》', '朗读有节奏，背给家人听。'], ['《绝句》', '背诵并说说诗里看到了什么。']];
const SCIENCE = ['观察今天的云，画下它的样子并写一句发现。', '用绿豆做发芽观察，记录今天的变化。', '比较阴凉和阳光下冰块融化的速度。', '观察一天里影子的长短变化。'];

function taskList() {
  const day = new Date().getDay();
  const poem = POEMS[day % POEMS.length];
  const language = day === 0 ? ['语文复习日', '复习本周看图写话或阅读理解，整理一处进步。', 20] : ([1, 3, 5].includes(day) ? ['看图写话', '观察图片的时间、地点、人物和心情，写 200 字左右。', 25] : ['阅读理解', '通读文章，圈画关键词，用完整句回答问题。', 20]);
  const maths = [['数学应用题', '完成 2–3 道应用题，用三色笔标已知、问题和隐藏信息。'], ['数学思维题', '完成 1 道鸡兔同笼、行程或盈亏题，写清解题过程。'], ['生活中的数学', '任选购物找零、测量面积或一周气温统计，留下计算过程。'], ['趣味数学', '完成一轮 24 点、数独或数学谜题，再讲给家长听。']][day % 4];
  return [
    { id: 'poem', icon: '📖', category: '语文', title: `古诗背诵 ${poem[0]}`, detail: poem[1], min: 10 },
    { id: 'writing', icon: '✍️', category: '语文', title: '五上同步练字', detail: '字帖 2–3 页，坐姿端正，书写工整。', min: 20 },
    { id: 'language', icon: '📝', category: '语文', title: language[0], detail: language[1], min: language[2] },
    { id: 'calculation', icon: '➗', category: '数学', title: '计算训练', detail: '口算＋笔算 20 分钟，掐时间完成并订正。', min: 20 },
    { id: 'maths', icon: '✦', category: '数学', title: maths[0], detail: `${maths[1]} 费曼挑战：用自己的话说出为什么这样做。`, min: 25 },
    { id: 'english', icon: 'Aa', category: '英语', title: '每日英语', detail: '背 5–10 个单词，课文跟读，再听力训练 15 分钟。', min: 30 },
    { id: 'sport', icon: '🏃', category: '运动', title: '每日运动', detail: '至少 30 分钟（如跳绳、散步、打球等，可任选或组合）。', min: 30 },
    { id: 'reading', icon: '📚', category: '阅读', title: '深度阅读与绘本', detail: '至少阅读 30 分钟，精读批注、摘抄好词好句；晚间可共读绘本。', min: 30, reading: true },
    { id: 'science', icon: '🔎', category: '科普', title: '每日一科普', detail: SCIENCE[day % SCIENCE.length], min: 10 },
    { id: 'chore', icon: '🧹', category: '家务', title: '今日家务任选一项', detail: '洗碗 / 整理玩具 / 洗衣服 / 拖地，完成后拍照。', min: 10 }
  ];
}

const WORD_TRAIN_BANK = `
花园|种花和休息的地方
朋友|能一起学习和玩耍的人
勇敢|遇到困难也不害怕
认真|做事仔细，不马虎
安静|没有吵闹声音
整齐|摆放得有条有理
明亮|光线充足，看得清楚
温暖|让人感到暖和
凉爽|不冷不热，很舒服
美丽|好看，令人喜欢
帮助|出力让别人更容易完成事
感谢|对别人的帮助说谢谢
保护|不让人或物受到伤害
观察|仔细地看和发现
发现|看到或找到原来不知道的事
练习|反复做来学会本领
坚持|一直做下去，不轻易放弃
进步|比以前做得更好
准备|事先安排好需要的东西
整理|把东西收拾得有条理
讨论|大家一起说想法
回答|对问题作出回应
问题|需要想办法解决的事情
方法|做事的办法
原因|事情发生的缘故
结果|事情最后变成的样子
计划|提前安排要做的事
选择|从几个东西里挑一个
比较|看看谁多、谁少、谁好
合作|大家一起完成一件事
诚实|说真话，不骗人
礼貌|说话做事尊重别人
耐心|不着急，愿意等待
自信|相信自己能做好
责任|应该认真完成的事情
习惯|经常做，慢慢形成的做法
努力|认真用力去做
目标|想要达到的结果
知识|学习得到的内容
想象|在脑海里想出画面
清晨|天刚亮的时候
傍晚|太阳快下山的时候
季节|春夏秋冬不同的时期
春天|天气变暖、花草生长的季节
夏天|天气炎热的季节
秋天|果实成熟、树叶变黄的季节
冬天|天气寒冷的季节
雨伞|下雨时遮雨的工具
书包|装书和文具的包
铅笔|可以书写、削尖使用的笔
橡皮|擦去铅笔字的文具
尺子|量长度、画直线的工具
地图|表示地点和道路的图
医院|医生给病人看病的地方
图书馆|借书、看书的地方
博物馆|收藏和展示物品的地方
动物园|观看各种动物的地方
操场|上体育课和活动的地方
厨房|做饭的地方
卧室|睡觉休息的房间
客厅|家人聊天接待客人的房间
植物|会生长的花草树木
动物|能活动、有生命的生物
太阳|白天给地球光和热的星体
月亮|晚上常常能看见的天体
星星|夜空中发亮的小天体
海洋|非常广阔的咸水区域
河流|流动的水道
山峰|高高的山顶
森林|许多树木生长在一起的地方
田野|种庄稼的开阔地方
空气|我们周围看不见、能呼吸的气体
影子|光被挡住后出现的暗处
声音|耳朵听到的振动
颜色|红黄蓝等外表的不同样子
形状|圆形、方形等外形
数量|东西有多少
长度|一端到另一端有多远
重量|东西有多重
时间|事情经过的长短
温度|冷热的程度
速度|运动快慢的程度
乘法|求几个相同数相加的简便计算
除法|把东西平均分或求包含几份的计算
小数|带有小数点的数
分数|表示整体中一部分的数
单位|量长度、质量、时间等的名称
估算|用接近的数快速算出大概结果
检验|检查答案或事情是否正确
规则|大家都要遵守的约定
安全|没有危险，不会受伤
健康|身体没有疾病、精神有活力
运动|让身体活动起来的锻炼
营养|食物中帮助身体成长的成分
睡眠|睡觉休息的过程
阅读|看书并理解内容
写作|用文字表达想法
背诵|把学过的内容记住并说出来
朗读|大声、有感情地读出来
复习|再学习已经学过的内容
预习|学习前先看看新内容
`.trim().split('\n').map(line => { const [word, hint] = line.split('|'); return { word, hint }; });

const KET_WORDS = `
about|关于
above|在上面
accept|接受
accident|事故
across|穿过
act|行动
activity|活动
address|地址
adult|成年人
afraid|害怕的
after|在以后
afternoon|下午
again|再次
age|年龄
ago|以前
agree|同意
air|空气
airport|机场
alive|活着的
all|全部
almost|几乎
alone|独自
along|沿着
already|已经
also|也
always|总是
amazing|令人惊讶的
angry|生气的
animal|动物
another|另一个
answer|回答
any|任何
anyone|任何人
anything|任何事
apartment|公寓
apple|苹果
April|四月
area|区域
around|周围
arrive|到达
art|艺术
artist|艺术家
as|作为
ask|询问
at|在
August|八月
aunt|姨妈或姑妈
autumn|秋天
away|离开
baby|婴儿
back|后面
bad|坏的
bag|包
ball|球
banana|香蕉
band|乐队
bank|银行
baseball|棒球
basketball|篮球
bath|洗澡
bathroom|浴室
beach|海滩
beautiful|美丽的
because|因为
become|变成
bed|床
bedroom|卧室
before|在以前
begin|开始
behind|在后面
believe|相信
below|在下面
best|最好的
better|更好的
between|在中间
bicycle|自行车
big|大的
bike|自行车
bill|账单
bird|鸟
birthday|生日
black|黑色
blank|空白
blow|吹
blue|蓝色
board|木板
boat|小船
body|身体
book|书
bookshop|书店
boring|无聊的
born|出生的
both|两者都
bottle|瓶子
bottom|底部
box|盒子
boy|男孩
bread|面包
break|休息或打破
breakfast|早餐
bridge|桥
bring|带来
brother|兄弟
brown|棕色
build|建造
building|建筑物
bus|公共汽车
business|生意
busy|忙的
but|但是
butter|黄油
buy|购买
by|在旁边
cafe|咖啡馆
cake|蛋糕
call|打电话
camera|相机
camp|露营
can|能够
capital|首都
car|汽车
card|卡片
careful|小心的
carry|携带
cat|猫
catch|抓住
ceiling|天花板
centre|中心
century|世纪
chair|椅子
change|改变
cheap|便宜的
check|检查
cheese|奶酪
chicken|鸡肉
child|孩子
chocolate|巧克力
choose|选择
cinema|电影院
city|城市
class|班级
classroom|教室
clean|干净的
climb|攀爬
clock|钟
close|关闭
clothes|衣服
cloud|云
club|俱乐部
coat|外套
coffee|咖啡
cold|冷的
college|学院
colour|颜色
come|来
comfortable|舒适的
common|常见的
company|公司
complete|完成
computer|电脑
concert|音乐会
conversation|谈话
cook|烹饪
cool|凉爽的
corner|角落
correct|正确的
cost|花费
could|能够
country|国家
countryside|乡村
course|课程
cousin|堂表兄弟姐妹
cover|覆盖
crazy|疯狂的
cream|奶油
create|创造
cross|穿过
crowded|拥挤的
cry|哭
cup|杯子
culture|文化
customer|顾客
cut|切
cycle|骑自行车
dad|爸爸
dance|跳舞
dangerous|危险的
dark|黑暗的
date|日期
daughter|女儿
day|天
dead|死的
decide|决定
December|十二月
delicious|美味的
dentist|牙医
department|部门
describe|描述
design|设计
desk|书桌
detail|细节
dictionary|字典
die|死亡
difference|不同
different|不同的
difficult|困难的
dinner|晚餐
dirty|脏的
discover|发现
discuss|讨论
dish|盘子
do|做
doctor|医生
dog|狗
dollar|美元
door|门
down|向下
draw|画画
dream|梦想
dress|连衣裙
drink|喝
drive|驾驶
driver|司机
drop|掉下
dry|干燥的
during|在期间
duty|职责
each|每个
early|早的
earth|地球
east|东
 easy|容易的
eat|吃
egg|鸡蛋
eight|八
either|任一
eleven|十一
email|电子邮件
empty|空的
end|结束
enemy|敌人
engine|发动机
enjoy|喜欢
enough|足够
enter|进入
envelope|信封
every|每个
everybody|每个人
everything|每件事
exam|考试
example|例子
excited|兴奋的
exciting|令人兴奋的
excuse|原谅
exercise|锻炼
expensive|昂贵的
explain|解释
eye|眼睛
face|脸
fact|事实
fail|失败
fair|公平的
fall|落下
family|家庭
famous|著名的
fan|粉丝
fantastic|极好的
farm|农场
farmer|农民
fast|快的
fat|胖的
father|父亲
favourite|最喜欢的
February|二月
feel|感觉
festival|节日
few|少数
field|田地
fight|打架
fill|装满
film|电影
final|最后的
find|找到
fine|好的
finger|手指
finish|完成
fire|火
first|第一
fish|鱼
fit|健康的
five|五
flat|公寓
floor|地板
flower|花
fly|飞
follow|跟随
food|食物
foot|脚
football|足球
for|为了
forest|森林
forget|忘记
fork|叉子
form|表格
forty|四十
four|四
free|空闲的
Friday|星期五
friend|朋友
friendly|友好的
from|从
front|前面
fruit|水果
full|满的
fun|乐趣
funny|有趣的
future|未来
game|游戏
garden|花园
gas|汽油
gate|大门
general|一般的
gentle|温和的
get|得到
gift|礼物
girl|女孩
give|给
glad|高兴的
glass|玻璃杯
go|去
good|好的
grandfather|祖父
grandmother|祖母
great|很棒的
green|绿色
grey|灰色
group|小组
grow|成长
guess|猜测
guitar|吉他
habit|习惯
hair|头发
half|一半
hall|大厅
hand|手
happen|发生
happy|开心的
hard|难的
hat|帽子
hate|讨厌
have|有
he|他
head|头
health|健康
hear|听见
heavy|重的
hello|你好
help|帮助
helpful|有帮助的
her|她的
here|这里
hero|英雄
high|高的
hill|小山
history|历史
hobby|爱好
holiday|假期
home|家
hope|希望
horse|马
hospital|医院
hot|热的
hotel|酒店
hour|小时
house|房子
how|怎样
however|然而
hundred|一百
hungry|饥饿的
hurry|匆忙
i|我
ice|冰
icecream|冰淇淋
idea|主意
if|如果
ill|生病的
important|重要的
improve|提高
in|在里面
include|包括
information|信息
inside|在里面
interest|兴趣
interested|感兴趣的
interesting|有趣的
internet|互联网
interview|采访
into|进入
introduce|介绍
invite|邀请
island|岛
it|它
its|它的
jacket|夹克
January|一月
job|工作
join|加入
journey|旅行
juice|果汁
July|七月
June|六月
just|刚刚
keep|保持
key|钥匙
kind|友善的
kitchen|厨房
kite|风筝
know|知道
lake|湖
language|语言
large|大的
last|最后的
late|晚的
later|以后
laugh|笑
learn|学习
leave|离开
left|左边
leg|腿
lesson|课
let|让
letter|信
library|图书馆
lie|躺
life|生命
light|光
like|喜欢
line|线
lion|狮子
list|列表
listen|听
little|小的
live|居住
local|当地的
long|长的
look|看
lose|失去
loud|大声的
love|爱
low|低的
lunch|午餐
machine|机器
magazine|杂志
main|主要的
make|制作
man|男人
many|许多
map|地图
March|三月
market|市场
marry|结婚
match|比赛
May|五月
maybe|也许
meal|一餐
mean|意思是
meaning|意思
meat|肉
meet|遇见
member|成员
menu|菜单
message|消息
metal|金属
middle|中间
milk|牛奶
mind|头脑
minute|分钟
mirror|镜子
miss|错过
mistake|错误
model|模型
modern|现代的
moment|片刻
Monday|星期一
money|钱
month|月份
moon|月亮
more|更多
morning|早晨
most|大多数
mother|母亲
mountain|山
mouth|嘴
move|移动
movie|电影
much|许多
museum|博物馆
music|音乐
must|必须
name|名字
narrow|狭窄的
national|国家的
natural|自然的
near|附近
necessary|必要的
neck|脖子
need|需要
neighbour|邻居
never|从不
new|新的
news|新闻
newspaper|报纸
next|下一个
nice|好的
night|夜晚
nine|九
no|不
noise|噪音
north|北
nose|鼻子
not|不
note|笔记
nothing|没有东西
November|十一月
now|现在
number|数字
nurse|护士
object|物体
October|十月
of|的
off|关掉
offer|提供
office|办公室
often|经常
oil|油
old|旧的
on|在上面
once|一次
one|一
onion|洋葱
online|在线
only|只
open|打开
opinion|观点
opposite|相反的
or|或者
orange|橙子
order|顺序
other|其他
our|我们的
out|出去
outside|外面
over|结束
own|自己的
page|页
paint|绘画
pair|一对
paper|纸
paragraph|段落
parent|父母
park|公园
part|部分
partner|伙伴
party|聚会
pass|通过
past|过去
pay|付款
peaceful|平静的
pen|钢笔
pencil|铅笔
people|人们
perfect|完美的
perhaps|也许
person|人
pet|宠物
phone|电话
photo|照片
piano|钢琴
picnic|野餐
picture|图片
piece|片
place|地方
plan|计划
plane|飞机
plant|植物
plastic|塑料
play|玩
player|运动员
please|请
point|分数或点
police|警察
pool|游泳池
poor|贫穷的
popular|受欢迎的
possible|可能的
post|邮寄
potato|土豆
practice|练习
prefer|更喜欢
prepare|准备
present|礼物
pretty|漂亮的
price|价格
problem|问题
programme|节目
project|项目
proud|自豪的
pull|拉
push|推
put|放
quarter|四分之一
question|问题
quick|快的
quiet|安静的
quite|相当
radio|收音机
rain|雨
rainbow|彩虹
read|阅读
ready|准备好的
real|真实的
really|真正地
reason|原因
receive|收到
record|记录
red|红色
remember|记得
repeat|重复
reply|回复
report|报告
restaurant|餐厅
rest|休息
result|结果
return|返回
rice|米饭
rich|富有的
ride|骑
right|右边
river|河流
road|道路
robot|机器人
room|房间
round|圆的
rule|规则
run|跑
safe|安全的
salad|沙拉
salt|盐
same|相同的
Saturday|星期六
save|保存
say|说
school|学校
science|科学
sea|大海
season|季节
seat|座位
second|第二
secret|秘密
see|看见
sell|卖
send|发送
September|九月
serious|严肃的
seven|七
several|几个
share|分享
she|她
sheep|绵羊
ship|船
shirt|衬衫
shoe|鞋
shop|商店
short|短的
should|应该
show|展示
shower|淋浴
sick|生病的
side|边
sign|标志
silent|安静的
simple|简单的
sing|唱歌
sister|姐妹
sit|坐
six|六
size|大小
skate|滑冰
ski|滑雪
skirt|裙子
sky|天空
sleep|睡觉
slow|慢的
small|小的
smell|气味
smile|微笑
snow|雪
so|所以
soap|肥皂
soccer|足球
some|一些
someone|某人
something|某事
sometimes|有时
son|儿子
song|歌曲
soon|很快
sorry|抱歉
sound|声音
soup|汤
south|南
space|空间
speak|说话
special|特别的
spell|拼写
spend|花费
sport|运动
spring|春天
stand|站立
star|星星
start|开始
station|车站
stay|停留
still|仍然
stop|停止
store|商店
story|故事
straight|直的
strange|奇怪的
street|街道
strong|强壮的
student|学生
study|学习
subject|科目
successful|成功的
sugar|糖
summer|夏天
Sunday|星期日
supermarket|超市
sure|确定的
surprise|惊喜
sweet|甜的
swim|游泳
table|桌子
take|拿走
talk|谈话
tall|高的
taxi|出租车
tea|茶
teach|教
teacher|老师
team|队伍
telephone|电话
tell|告诉
tennis|网球
test|测试
than|比
thank|感谢
that|那个
the|这
then|然后
there|那里
they|他们
thick|厚的
thin|瘦的
thing|东西
think|认为
thirsty|口渴的
thirteen|十三
thirty|三十
this|这个
thousand|一千
three|三
through|穿过
Thursday|星期四
ticket|票
time|时间
tired|疲劳的
title|标题
to|到
today|今天
together|一起
tomorrow|明天
tonight|今晚
too|太
took|拿走了
tool|工具
tooth|牙齿
top|顶部
tour|旅游
town|城镇
toy|玩具
traffic|交通
train|火车
travel|旅行
tree|树
trip|短途旅行
trousers|裤子
true|真实的
try|尝试
Tuesday|星期二
turn|转动
twenty|二十
two|二
type|类型
uncle|叔叔或舅舅
under|在下面
understand|理解
uniform|制服
university|大学
until|直到
up|向上
use|使用
useful|有用的
usually|通常
vacation|假期
vegetable|蔬菜
very|非常
village|村庄
visit|参观
voice|声音
wait|等待
wake|醒来
walk|走路
wall|墙
want|想要
warm|温暖的
wash|洗
watch|观看
water|水
way|道路或方法
we|我们
wear|穿
weather|天气
Wednesday|星期三
week|星期
weekend|周末
welcome|欢迎
well|好地
west|西
what|什么
when|什么时候
where|哪里
which|哪一个
white|白色
who|谁
why|为什么
wide|宽的
wife|妻子
will|将会
win|赢
wind|风
window|窗户
winter|冬天
wish|希望
with|和
without|没有
woman|女人
wonderful|精彩的
word|单词
work|工作
worker|工人
world|世界
worry|担心
write|写
wrong|错误的
year|年
yellow|黄色
yes|是
yesterday|昨天
yet|还
young|年轻的
your|你的
zoo|动物园
`.trim().split('\n').map(line => { const [en, zh] = line.trim().split('|'); return { en, zh }; }).filter(item => item.en && item.zh).slice(0, 500);

function blankGameDaily(day = todayKey) { return { day, word: 0, math: 0, goose: 0, mines: 0, wheelSpins: 0 }; }
function blankState() {
  return { version: 2, points: 0, activeDay: todayKey, streak: 1, daily: {}, dailyBonus: 0, gameDaily: blankGameDaily(), evidenceLog: [], activity: [], claims: [], rewards: DEFAULT_REWARDS, rewardDefaultsVersion: REWARD_DEFAULTS_VERSION, parentCode: '', legacyTasks: [] };
}
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(V2_KEY));
    if (saved?.version === 2) {
      const next = { ...blankState(), ...saved };
      if ((saved.rewardDefaultsVersion || 0) < REWARD_DEFAULTS_VERSION) next.rewards = DEFAULT_REWARDS;
      next.rewardDefaultsVersion = REWARD_DEFAULTS_VERSION;
      return next;
    }
    const old = JSON.parse(localStorage.getItem(V1_KEY));
    if (old) {
      const migrated = blankState();
      migrated.points = Number(old.points) || 0;
      migrated.legacyTasks = old.customTasks || [];
      migrated.claims = (old.history || []).map((item, index) => ({ id: `legacy-${index}`, title: item.title || '旧版兑换', icon: item.icon || '🎁', cost: Number(item.cost) || 0, date: item.date || '旧版记录', status: 'legacy' }));
      migrated.activity.unshift({ type: 'migration', text: '已保留旧版积分、任务与兑换记录', at: Date.now() });
      return migrated;
    }
  } catch { /* 无法读取的旧数据不影响新账本。 */ }
  return blankState();
}
let state = loadState();
function save() { localStorage.setItem(V2_KEY, JSON.stringify(state)); }
function refreshDay() {
  todayKey = localDay(); let changed = false;
  if (state.activeDay !== todayKey) {
    const yesterday = localDay(new Date(Date.now() - 86400000));
    state.streak = state.activeDay === yesterday ? state.streak + 1 : 1;
    state.activeDay = todayKey; state.daily = {}; state.dailyBonus = 0; changed = true;
  }
  if (!state.gameDaily || state.gameDaily.day !== todayKey) { state.gameDaily = blankGameDaily(); changed = true; }
  if (changed) save();
}

let dbPromise;
function evidenceDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open('summer-workbench-evidence', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('evidence', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}
async function saveEvidence(record) {
  const db = await evidenceDB();
  await new Promise((resolve, reject) => { const tx = db.transaction('evidence', 'readwrite'); tx.objectStore('evidence').put(record); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
}
async function getEvidence(id) {
  const db = await evidenceDB();
  return new Promise((resolve, reject) => { const request = db.transaction('evidence').objectStore('evidence').get(id); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
}
async function deleteEvidence(id) {
  const db = await evidenceDB();
  await new Promise((resolve, reject) => { const tx = db.transaction('evidence', 'readwrite'); tx.objectStore('evidence').delete(id); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
}

function validToday() { return Object.values(state.daily).filter(item => item.status !== 'violation'); }
function bonusFor(count) { if (count === 10) return 30; if (count === 9) return 20; if (count === 8) return 10; if (count === 7) return 5; return 0; }
function syncBonus() {
  const next = bonusFor(validToday().length); const difference = next - state.dailyBonus;
  if (!difference) return;
  state.points += difference; state.dailyBonus = next;
  state.activity.unshift({ type: 'bonus', text: difference > 0 ? `今日达成档位奖励 +${difference}` : `完成率变动，档位奖励 ${difference}`, at: Date.now() });
}
function recordDay(item) { return item.day || localDay(new Date(item.at)); }
function statusText(item) { return item.status === 'violation' ? '已标违规' : item.status === 'checked' ? '家长已查看' : '待抽查'; }
function formatDate() { $('#dateText').textContent = new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }); }

function renderTasks() {
  const root = $('#taskGrid'); root.textContent = '';
  taskList().forEach(task => {
    const submission = state.daily[task.id];
    const card = document.createElement('article'); card.className = `task-card${submission ? ' done' : ''}${submission?.status === 'violation' ? ' violation' : ''}`;
    const label = submission ? (parentActive && submission.status === 'violation' ? '查看凭证' : '已提交') : '拍照打卡';
    card.innerHTML = `<span class="task-icon">${task.icon}</span><div class="task-copy"><div class="task-meta"><span>${task.category}</span><span>至少 ${task.min} 分钟</span></div><h3>${task.title}</h3><p>${task.detail}</p></div><button class="task-action">${label}</button>`;
    card.querySelector('.task-action').addEventListener('click', () => submission ? document.getElementById('evidence').scrollIntoView({ behavior: 'smooth' }) : openSubmit(task));
    root.append(card);
  });
}
function renderStats() {
  const done = validToday(); const minutes = done.reduce((sum, item) => sum + item.minutes, 0); const rate = done.length * 10;
  $('#pointsValue').textContent = state.points; $('#walletValue').textContent = state.points;
  $('#doneCount').textContent = `${done.length}/10`; $('#minutesCount').textContent = minutes; $('#rateCount').textContent = `${rate}%`;
  $('#progressText').textContent = done.length ? `今天已点亮 ${done.length} 张成长卡，继续保持！` : '拍下真实凭证，点亮第一张成长卡吧。';
  $('#pointsProgress').style.width = `${rate}%`;
  $('#pointsHint').textContent = rate < 60 ? `再完成 ${6 - done.length} 项，达成 60% 基础目标` : `今日完成率 ${rate}%${state.dailyBonus ? `，已得档位奖励 +${state.dailyBonus}` : '，再多完成一项有额外奖励'}`;
  const tier = rate < 60 ? '完成 6 项（60%）即可达成今日基础目标。' : `已达 ${rate}%：${state.dailyBonus ? `档位奖励 +${state.dailyBonus} 分已计入。` : '继续挑战 70% 档位奖励！'}`;
  $('#tierBanner').textContent = `今日完成率 ${rate}% · ${tier} 70% +5｜80% +10｜90% +20｜100% +30`;
}
function renderEvidenceCards(root, items, withAudit) {
  root.textContent = '';
  if (!items.length) { root.innerHTML = '<div class="parent-hint">这个时间范围还没有打卡凭证。</div>'; return; }
  items.forEach(item => {
    const node = document.createElement('article'); node.className = 'evidence-item'; node.dataset.evidenceId = item.id;
    const pages = item.reading ? ` · 第 ${item.pageStart}–${item.pageEnd} 页` : '';
    node.innerHTML = `<button class="evidence-photo" type="button" aria-label="放大查看 ${item.title} 的凭证照片"><img alt="${item.title} 凭证"/></button><div class="evidence-copy"><span class="status ${item.status === 'violation' ? 'violation' : ''}">${statusText(item)}</span><h3>${item.title}</h3><p>${dateLabel(new Date(item.at))} · ${item.minutes} 分钟${pages}</p><p>${new Date(item.at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</p></div>`;
    node.querySelector('.evidence-photo').addEventListener('click', () => openPhoto(item));
    if (withAudit) {
      const actions = document.createElement('div'); actions.className = 'audit-actions';
      const reset = recordDay(item) === todayKey ? '<button class="bad" data-audit="reset">重置本次打卡</button>' : '';
      actions.innerHTML = (item.status === 'violation' ? '<button data-audit="undo">撤销处罚 +30</button>' : '<button data-audit="check">标记已查看</button><button class="bad" data-audit="violation">虚假凭证 -30</button>') + reset;
      actions.addEventListener('click', event => { const action = event.target.dataset.audit; if (action) audit(item.id, action); });
      node.querySelector('.evidence-copy').append(actions);
    }
    root.append(node);
    getEvidence(item.id).then(record => { const image = node.querySelector('img'); if (record?.blob) image.src = URL.createObjectURL(record.blob); else image.alt = '本机照片已丢失'; }).catch(() => { node.querySelector('img').alt = '无法读取本机照片'; });
  });
}
function filteredHistory() {
  const all = [...state.evidenceLog].sort((a, b) => b.at - a.at);
  if (historyRange === 'all') return all;
  const selected = $('#historyDate').value || todayKey;
  if (historyRange === 'custom') return all.filter(item => recordDay(item) === selected);
  const days = historyRange === 'week' ? 7 : historyRange === 'fortnight' ? 14 : 1;
  const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - days + 1);
  return all.filter(item => new Date(item.at) >= start);
}
function renderParentHistory() {
  const panel = $('#historyPanel'); panel.hidden = !parentActive;
  if (!parentActive) { $('#historyList').textContent = ''; return; }
  document.querySelectorAll('[data-history-range]').forEach(button => button.classList.toggle('active', button.dataset.historyRange === historyRange));
  const items = filteredHistory(); const valid = items.filter(item => item.status !== 'violation').length;
  const label = historyRange === 'all' ? '全部历史' : historyRange === 'week' ? '近 7 天' : historyRange === 'fortnight' ? '近 14 天' : historyRange === 'custom' ? $('#historyDate').value : '今天';
  $('#historySummary').textContent = `${label}：${items.length} 条提交，${valid} 条有效，可逐条查看照片并抽查。`;
  renderEvidenceCards($('#historyList'), items, true);
}
async function openPhoto(item) {
  $('#fullPhotoTitle').textContent = `${item.title} · 凭证照片`;
  $('#fullPhotoHint').textContent = '正在读取本机照片…'; $('#fullPhoto').removeAttribute('src'); $('#photoDialog').showModal();
  try {
    const record = await getEvidence(item.id);
    if (!record?.blob) { $('#fullPhotoHint').textContent = '本机照片已丢失，无法放大查看。'; return; }
    if (fullPhotoUrl) URL.revokeObjectURL(fullPhotoUrl);
    fullPhotoUrl = URL.createObjectURL(record.blob); $('#fullPhoto').src = fullPhotoUrl;
    $('#fullPhotoHint').textContent = `${dateLabel(new Date(item.at))} · ${item.minutes} 分钟${item.reading ? ` · 第 ${item.pageStart}–${item.pageEnd} 页` : ''}`;
  } catch { $('#fullPhotoHint').textContent = '无法读取这张本机照片。'; }
}
function renderEvidence() {
  const todayCount = validToday().length;
  $('#parentHint').classList.toggle('parent-active', parentActive);
  $('#parentHint').textContent = parentActive ? '家长模式已开启：可按时间查询、查看照片、抽查或重置今天的打卡。' : `今天已提交 ${todayCount}/10 项。照片和历史记录仅在家长抽查后显示。`;
  $('#evidenceParentBtn').textContent = parentActive ? '退出家长模式' : '家长抽查';
  renderParentHistory();
}
function audit(id, action) {
  const item = state.evidenceLog.find(record => record.id === id); if (!item) return;
  if (action === 'violation' && confirm(`确认“${item.title}”是虚假凭证吗？将额外扣 30 分。`)) {
    item.status = 'violation'; if (recordDay(item) === todayKey && state.daily[item.taskId]) state.daily[item.taskId].status = 'violation'; state.points -= 30;
    state.activity.unshift({ type: 'penalty', text: `${item.title} 虚假凭证 -30`, at: Date.now() }); syncBonus(); save(); render();
  }
  if (action === 'undo' && confirm(`撤销“${item.title}”的处罚并返还 30 分吗？`)) {
    item.status = 'checked'; if (recordDay(item) === todayKey && state.daily[item.taskId]) state.daily[item.taskId].status = 'checked'; state.points += 30;
    state.activity.unshift({ type: 'undo', text: `${item.title} 撤销处罚 +30`, at: Date.now() }); syncBonus(); save(); render();
  }
  if (action === 'check') { item.status = 'checked'; if (recordDay(item) === todayKey && state.daily[item.taskId]) state.daily[item.taskId].status = 'checked'; save(); render(); }
  if (action === 'reset') resetTodayEvidence(item);
}
async function resetTodayEvidence(item) {
  if (!parentActive || recordDay(item) !== todayKey || !state.daily[item.taskId]) return;
  if (!confirm(`重置“${item.title}”吗？这会删除本机照片，撤销本次 +10 分，并重新计算今天的完成率奖励。`)) return;
  try {
    await deleteEvidence(item.id);
    if (item.status === 'violation') state.points += 30;
    state.points -= 10; delete state.daily[item.taskId]; state.evidenceLog = state.evidenceLog.filter(record => record.id !== item.id);
    syncBonus(); state.activity.unshift({ type: 'reset', text: `家长重置当天打卡：${item.title}${item.status === 'violation' ? '（已撤销处罚 +30）' : ''}`, at: Date.now() });
    save(); render();
  } catch { alert('本机照片没有删除成功，打卡没有重置。请检查手机存储空间后重试。'); }
}

function renderRewards() {
  const root = $('#rewardList'); root.textContent = '';
  state.rewards.forEach(reward => {
    const node = document.createElement('article'); node.className = 'reward-card';
    node.innerHTML = `<span class="reward-icon">${reward.icon || '🎁'}</span><h3>${reward.title}</h3><p>${reward.cost} 成长积分</p><button class="redeem-btn" ${state.points < reward.cost ? 'disabled' : ''}>申请兑换</button>`;
    node.querySelector('button').addEventListener('click', () => claimReward(reward)); root.append(node);
  });
  const history = $('#rewardHistory'); history.textContent = '';
  if (!state.claims.length) history.innerHTML = '<li>积分会一直累计，攒够后就可以申请喜欢的奖励。</li>';
  else state.claims.slice(0, 8).forEach(claim => {
    const li = document.createElement('li');
    li.textContent = `${claim.date} · ${claim.icon} ${claim.title}（-${claim.cost}）· ${claim.status === 'pending' ? '待家长兑现' : claim.status === 'fulfilled' ? '已兑现' : claim.status === 'revoked' ? '已撤销返分' : '旧版记录'}`;
    if (parentActive && claim.status === 'pending') {
      const fulfill = document.createElement('button'); fulfill.className = 'text-btn'; fulfill.textContent = '标已兑现'; fulfill.onclick = () => updateClaim(claim.id, 'fulfilled');
      const revoke = document.createElement('button'); revoke.className = 'text-btn'; revoke.textContent = '撤销返分'; revoke.onclick = () => updateClaim(claim.id, 'revoked'); li.append(' ', fulfill, revoke);
    }
    history.append(li);
  });
}
function claimReward(reward) {
  if (state.points < reward.cost || !confirm(`用 ${reward.cost} 积分申请“${reward.title}”吗？`)) return;
  state.points -= reward.cost;
  state.claims.unshift({ id: `claim-${Date.now()}`, icon: reward.icon, title: reward.title, cost: reward.cost, date: dateLabel(), status: 'pending' });
  state.activity.unshift({ type: 'claim', text: `申请兑换 ${reward.title} -${reward.cost}`, at: Date.now() }); save(); render();
}
function updateClaim(id, next) {
  const claim = state.claims.find(item => item.id === id); if (!claim) return;
  if (next === 'revoked') state.points += claim.cost;
  claim.status = next; state.activity.unshift({ type: 'claim', text: `${next === 'fulfilled' ? '已兑现' : '撤销返分'}：${claim.title}`, at: Date.now() }); save(); render();
}
function render() { refreshDay(); renderTasks(); renderStats(); renderEvidence(); renderRewards(); }

function openSubmit(task) {
  activeTask = task; const isReading = Boolean(task.reading);
  $('#submitTitle').textContent = `提交：${task.title}`; $('#submitDetail').textContent = `${task.detail}（至少 ${task.min} 分钟）`;
  $('#actualMinutes').value = task.min; $('#actualMinutes').min = task.min;
  $('#readingFields').hidden = !isReading;
  ['pageStart', 'pageEnd'].forEach(id => { $( `#${id}` ).required = isReading; $( `#${id}` ).disabled = !isReading; if (!isReading) $( `#${id}` ).value = ''; });
  selectedPhoto = null; $('#cameraPhoto').value = ''; $('#albumPhoto').value = ''; $('#photoChoiceHint').textContent = '请选择一种方式上传真实照片。'; $('#photoPreview').hidden = true; $('#submitError').textContent = ''; $('#submitDialog').showModal();
}
function choosePhoto(file, sourceLabel) {
  if (!file) return;
  selectedPhoto = file; if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file); $('#photoPreview').src = previewUrl; $('#photoPreview').hidden = false; $('#photoChoiceHint').textContent = `已选择${sourceLabel}：${file.name || '图片'}。`;
}
$('#cameraPhoto').addEventListener('change', () => choosePhoto($('#cameraPhoto').files[0], '当场拍摄的照片'));
$('#albumPhoto').addEventListener('change', () => choosePhoto($('#albumPhoto').files[0], '相册照片'));
$('#submitForm').addEventListener('submit', async event => {
  event.preventDefault(); const error = $('#submitError'); const minutes = Number($('#actualMinutes').value); const file = selectedPhoto;
  if (!activeTask || state.daily[activeTask.id]) { error.textContent = '这张成长卡已经提交过了。'; return; }
  if (!file) { error.textContent = '请先拍照或选择一张真实凭证。'; return; }
  if (!file.type.startsWith('image/')) { error.textContent = '只能上传图片格式的凭证。'; return; }
  if (minutes < activeTask.min) { error.textContent = `实际时长不足，请至少填写 ${activeTask.min} 分钟。`; return; }
  const start = Number($('#pageStart').value), end = Number($('#pageEnd').value);
  if (activeTask.reading && (!start || !end || end < start)) { error.textContent = '请填写正确的起止页码。'; return; }
  const id = `evidence-${Date.now()}`; const submit = event.submitter; submit.disabled = true; submit.textContent = '正在保存照片…';
  try {
    await saveEvidence({ id, blob: file, name: file.name, type: file.type, at: Date.now() });
    const record = { id, taskId: activeTask.id, title: activeTask.title, minutes, reading: Boolean(activeTask.reading), pageStart: activeTask.reading ? start : null, pageEnd: activeTask.reading ? end : null, day: todayKey, dateLabel: dateLabel(), at: Date.now(), status: 'pending' };
    state.daily[activeTask.id] = record; state.evidenceLog.unshift(record); state.points += 10;
    state.activity.unshift({ type: 'submit', text: `${activeTask.title} 提交凭证 +10`, at: record.at }); syncBonus(); save(); $('#submitDialog').close(); render();
  } catch { error.textContent = '照片没有保存成功，暂时不能得分。请检查手机存储空间后重试。'; }
  submit.disabled = false; submit.textContent = '提交并得分';
});

function exitParentMode() { parentActive = false; render(); }
function openParent() { if (parentActive) { exitParentMode(); return; } $('#parentCodeInput').value = ''; $('#parentError').textContent = ''; $('#parentDialog').showModal(); }
function enterParentMode() { parentActive = true; historyRange = 'today'; render(); requestAnimationFrame(() => $('#evidence').scrollIntoView({ behavior: 'smooth', block: 'start' })); }
$('#parentBtn').addEventListener('click', openParent); $('#evidenceParentBtn').addEventListener('click', openParent); $('#exitParentBtn').addEventListener('click', exitParentMode);
$('#parentSetupForm').addEventListener('submit', event => {
  event.preventDefault(); const code = $('#newParentCode').value;
  if (!/^\d{4}$/.test(code)) { $('#setupError').textContent = '请输入 4 位数字口令。'; return; }
  state.parentCode = code; save(); $('#parentSetupDialog').close(); enterParentMode();
});
$('#parentForm').addEventListener('submit', event => {
  event.preventDefault(); if ($('#parentCodeInput').value !== state.parentCode) { $('#parentError').textContent = '口令不正确，请重试。'; return; }
  $('#parentDialog').close(); enterParentMode();
});
$('#rewardManageBtn').addEventListener('click', () => { if (!parentActive) { $('#parentDialog').showModal(); return; } renderRewardEditor(); $('#rewardDialog').showModal(); });
function renderRewardEditor() { const root = $('#rewardEditor'); root.textContent = ''; state.rewards.forEach(reward => addRewardRow(reward)); }
function addRewardRow(reward = { icon: '🎁', title: '', cost: 100, id: `reward-${Date.now()}-${Math.random()}` }) {
  const row = document.createElement('div'); row.className = 'reward-row'; row.dataset.id = reward.id;
  row.innerHTML = `<input aria-label="图标" value="${reward.icon || '🎁'}" maxlength="3"><input aria-label="奖励名称" value="${reward.title}" maxlength="24" required><input aria-label="积分价格" type="number" min="1" value="${reward.cost}" required><button type="button" aria-label="删除奖励">×</button>`;
  row.querySelector('button').onclick = () => row.remove(); $('#rewardEditor').append(row);
}
$('#addRewardRow').addEventListener('click', () => addRewardRow());
$('#rewardForm').addEventListener('submit', event => {
  event.preventDefault(); const rewards = [...document.querySelectorAll('.reward-row')].map(row => {
    const inputs = row.querySelectorAll('input'); return { id: row.dataset.id, icon: inputs[0].value.trim() || '🎁', title: inputs[1].value.trim(), cost: Number(inputs[2].value) };
  }).filter(item => item.title && item.cost > 0);
  if (!rewards.length) return; state.rewards = rewards; state.rewardDefaultsVersion = REWARD_DEFAULTS_VERSION; save(); $('#rewardDialog').close(); render();
});
$('#historyDate').value = todayKey;
$('#historyDate').addEventListener('change', () => { historyRange = 'custom'; renderParentHistory(); });
document.querySelectorAll('[data-history-range]').forEach(button => button.addEventListener('click', () => { historyRange = button.dataset.historyRange; renderParentHistory(); }));

$('#infoBtn').addEventListener('click', () => $('#infoDialog').showModal());
document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
const navButtons = [...document.querySelectorAll('.nav-item')];
navButtons.forEach(button => button.addEventListener('click', () => { document.getElementById(button.dataset.section).scrollIntoView({ behavior: 'smooth', block: 'start' }); navButtons.forEach(item => item.classList.toggle('active', item === button)); }));

function shuffle(list) { return [...list].sort(() => Math.random() - 0.5); }
function gameDaily() { if (!state.gameDaily || state.gameDaily.day !== todayKey) state.gameDaily = blankGameDaily(); return state.gameDaily; }
function scoreText(score) { return `${score >= 0 ? '+' : ''}${Number(score.toFixed(1))}`; }
function renderGameLedger() {
  const ledger = gameDaily();
  $('#wordTrainScore').textContent = `今日 ${scoreText(ledger.word)} / ±10`; $('#mathGameScore').textContent = `今日 ${scoreText(ledger.math)} / ±10`;
  $('#gooseScore').textContent = `今日 ${scoreText(ledger.goose)} / ±10`; $('#mineGameScore').textContent = `今日 +${Number(ledger.mines.toFixed(1))} / +20`;
  const paid = Math.max(0, ledger.wheelSpins - 5); $('#wheelCount').textContent = `今天 ${ledger.wheelSpins}/10 次`;
  $('#wheelHint').textContent = ledger.wheelSpins >= 10 ? '今天已经抽满 10 次，明天再来吧。' : ledger.wheelSpins < 5 ? `今天还剩 ${5 - ledger.wheelSpins} 次免费机会，最多 10 次。` : `免费机会已用完，剩余 ${10 - ledger.wheelSpins} 次每次 10 积分（已付费 ${paid} 次）。`;
  $('#spinWheel').disabled = ledger.wheelSpins >= 10 || (ledger.wheelSpins >= 5 && state.points < 10);
  $('#spinWheel').textContent = ledger.wheelSpins >= 10 ? '今天已抽满' : ledger.wheelSpins < 5 ? '免费转一次' : '10 积分转一次';
}
function settleGame(key, delta, cap, floor = -cap) {
  const ledger = gameDaily(); const current = Number(ledger[key] || 0); const next = Math.max(floor, Math.min(cap, Number((current + delta).toFixed(1)))); const applied = Number((next - current).toFixed(1));
  if (!applied) return { applied, limited: true };
  ledger[key] = next; state.points = Number((state.points + applied).toFixed(1));
  state.activity.unshift({ type: 'game', text: `${key === 'word' ? '词语小火车' : key === 'math' ? '口算闯关' : key === 'goose' ? '英语抓大鹅' : '迷你扫雷'} ${scoreText(applied)} 积分`, at: Date.now() });
  save(); renderStats(); renderRewards(); renderGameLedger(); return { applied, limited: false };
}
let wordOrder = shuffle(WORD_TRAIN_BANK); let wordIndex = 0;
function nextWordQuestion() { wordIndex = (wordIndex + 1) % wordOrder.length; if (!wordIndex) wordOrder = shuffle(WORD_TRAIN_BANK); setTimeout(renderWordTrain, 350); }
function renderWordTrain() {
  const question = wordOrder[wordIndex]; $('#wordTrainPrompt').textContent = `哪一个词语表示：“${question.hint}”？`;
  const options = shuffle([question.word, ...shuffle(WORD_TRAIN_BANK.filter(item => item.word !== question.word)).slice(0, 3).map(item => item.word)]); const root = $('#wordTrainOptions'); root.textContent = ''; let answered = false;
  options.forEach(word => { const button = document.createElement('button'); button.textContent = word; button.onclick = () => {
    if (answered) return; answered = true; root.querySelectorAll('button').forEach(item => item.disabled = true); const correct = word === question.word; const result = settleGame('word', correct ? .5 : -.5, 10);
    $('#wordTrainResult').textContent = result.limited ? '今天词语积分已到上限，下题继续练习吧！' : correct ? '答对啦，+0.5 分！下一题来了 ✨' : '这题 -0.5 分，下一题继续加油！'; nextWordQuestion();
  }; root.append(button); });
}
function buildMathQuestions() {
  const list = [];
  for (let i = 0; i < 50; i++) { const a = 125 + i * 17, b = 238 + i * 13; list.push({ q: `${a} + ${b} = ?`, answer: a + b }); }
  for (let i = 0; i < 40; i++) { const a = 900 + i * 23, b = 125 + i * 11; list.push({ q: `${a} − ${b} = ?`, answer: a - b }); }
  for (let i = 0; i < 40; i++) { const a = 12 + (i % 18), b = 14 + ((i * 3) % 17); list.push({ q: `${a} × ${b} = ?`, answer: a * b }); }
  for (let i = 0; i < 30; i++) { const b = 6 + (i % 10), answer = 12 + i; list.push({ q: `${b * answer} ÷ ${b} = ?`, answer }); }
  for (let i = 0; i < 20; i++) { const a = (45 + i * 2) / 10, b = (12 + i) / 10; const plus = i % 2 === 0; list.push({ q: `${a.toFixed(1)} ${plus ? '+' : '−'} ${b.toFixed(1)} = ?`, answer: Number((plus ? a + b : a - b).toFixed(1)) }); }
  for (let i = 0; i < 20; i++) { const denominator = 5 + (i % 5), a = 1 + (i % 3), b = 1 + ((i + 1) % 3); list.push({ q: `${a}/${denominator} + ${b}/${denominator} = ?/${denominator}`, answer: a + b }); }
  return list;
}
const MATH_QUESTIONS = buildMathQuestions(); let mathOrder = shuffle(MATH_QUESTIONS); let mathIndex = 0; let mathAnswered = false;
function newMath() { mathAnswered = false; $('#mathQuestion').textContent = mathOrder[mathIndex].q; $('#mathAnswer').value = ''; $('#checkMath').disabled = false; }
function nextMathQuestion() { mathIndex = (mathIndex + 1) % mathOrder.length; if (!mathIndex) mathOrder = shuffle(MATH_QUESTIONS); setTimeout(newMath, 350); }
function checkMath() {
  if (mathAnswered || !$('#mathAnswer').value.trim()) { if (!$('#mathAnswer').value.trim()) $('#mathResult').textContent = '先输入答案再闯关哦。'; return; }
  mathAnswered = true; $('#checkMath').disabled = true; const answer = Number($('#mathAnswer').value), correct = Math.abs(answer - mathOrder[mathIndex].answer) < .0001; const result = settleGame('math', correct ? .5 : -.5, 10);
  $('#mathResult').textContent = result.limited ? '今天口算积分已到上限，下题继续练习吧！' : correct ? '答对啦，+0.5 分！下一关来啦 ✨' : '这题 -0.5 分，下一题继续加油！'; nextMathQuestion();
}
$('#checkMath').addEventListener('click', checkMath);
$('#mathAnswer').addEventListener('keydown', event => { if (event.key === 'Enter') { event.preventDefault(); checkMath(); } });
let gooseOrder = shuffle(KET_WORDS); let gooseIndex = 0;
function nextGooseQuestion() { gooseIndex = (gooseIndex + 1) % gooseOrder.length; if (!gooseIndex) gooseOrder = shuffle(KET_WORDS); setTimeout(renderGoose, 350); }
function renderGoose() {
  const target = gooseOrder[gooseIndex]; $('#gooseTarget').textContent = target.zh;
  const options = shuffle([target, ...shuffle(KET_WORDS.filter(word => word.en !== target.en)).slice(0, 3)]); const root = $('#gooseOptions'); root.textContent = ''; let answered = false;
  options.forEach(word => { const button = document.createElement('button'); button.textContent = word.en; button.onclick = () => {
    if (answered) return; answered = true; root.querySelectorAll('button').forEach(item => item.disabled = true); const correct = word.en === target.en; const result = settleGame('goose', correct ? .5 : -.5, 10);
    $('#gooseResult').textContent = result.limited ? '今天英语积分已到上限，下题继续练习吧！' : correct ? '抓到大鹅啦，+0.5 分！' : '大鹅跑开啦，-0.5 分，下一题继续！'; nextGooseQuestion();
  }; root.append(button); });
}
const WHEEL_PRIZES = [[1, 400], [3, 250], [5, 180], [8, 100], [10, 50], [15, 15], [20, 4], [30, 1]]; let wheelRotation = 0;
function pickWheelPrize(random = Math.random()) { let cursor = Math.floor(random * 1000); for (let index = 0; index < WHEEL_PRIZES.length; index++) { const [points, weight] = WHEEL_PRIZES[index]; if (cursor < weight) return { points, index }; cursor -= weight; } return { points: 1, index: 0 }; }
function spinWheel() {
  const ledger = gameDaily(); if (ledger.wheelSpins >= 10) { $('#wheelResult').textContent = '今天已经抽满 10 次啦。'; return; }
  const paid = ledger.wheelSpins >= 5; if (paid && state.points < 10) { $('#wheelResult').textContent = '余额不足 10 积分，不能继续抽。'; renderGameLedger(); return; }
  if (paid) state.points -= 10; const prize = pickWheelPrize(); ledger.wheelSpins++; state.points += prize.points;
  state.activity.unshift({ type: 'wheel', text: `幸运转盘${paid ? ' -10 后' : '（免费）'}抽中 +${prize.points}`, at: Date.now() }); save(); const target = (360 - prize.index * 45) % 360; const current = ((wheelRotation % 360) + 360) % 360; wheelRotation += 720 + ((target - current + 360) % 360); $('#wheelDisk').style.transform = `rotate(${wheelRotation}deg)`;
  $('#wheelResult').textContent = `指针停在 ${prize.points} 分，抽中 ${prize.points} 积分！${paid ? '已扣 10 积分。' : '本次免费。'}`; renderStats(); renderRewards(); renderGameLedger();
}
$('#spinWheel').addEventListener('click', spinWheel);
let mineCells = []; let mineOver = false;
function startMine() {
  const mineCount = { easy: 5, normal: 8, hard: 12 }[$('#mineLevel').value]; const mines = new Set();
  while (mines.size < mineCount) mines.add(Math.floor(Math.random() * 36));
  mineCells = Array.from({ length: 36 }, (_, index) => ({ mine: mines.has(index), open: false })); mineOver = false; $('#mineStatus').textContent = `${mineCount} 个地雷，点一个格子开始`; renderMine();
}
function renderMine() {
  const root = $('#mineBoard'); root.textContent = '';
  mineCells.forEach((cell, index) => { const button = document.createElement('button'); button.className = `mine-cell${cell.open ? ' open' : ''}${cell.open && cell.mine ? ' mine' : ''}`; button.textContent = cell.open ? (cell.mine ? '💣' : nearbyMines(index) || '') : ''; button.disabled = mineOver || cell.open; button.onclick = () => openMine(index); root.append(button); });
}
function nearbyMines(index) { const row = Math.floor(index / 6), col = index % 6; let count = 0; for (let r = row - 1; r <= row + 1; r++) for (let c = col - 1; c <= col + 1; c++) if (r >= 0 && r < 6 && c >= 0 && c < 6 && mineCells[r * 6 + c].mine) count++; return count; }
function openMine(index) {
  const cell = mineCells[index]; cell.open = true;
  if (cell.mine) { mineOver = true; mineCells.forEach(item => { if (item.mine) item.open = true; }); $('#mineStatus').textContent = '踩到地雷啦，重来一次！'; }
  else { const openCount = mineCells.filter(item => item.open && !item.mine).length; if (openCount === 36 - mineCells.filter(item => item.mine).length) { mineOver = true; const reward = { easy: 1, normal: 3, hard: 5 }[$('#mineLevel').value]; const result = settleGame('mines', reward, 20, 0); $('#mineStatus').textContent = result.limited ? '今天扫雷奖励已到 +20，上限内继续玩吧！' : `全部安全，太厉害了！+${result.applied} 积分`; } else $('#mineStatus').textContent = '继续找安全格子'; }
  renderMine();
}
$('#mineLevel').addEventListener('change', startMine); $('#restartMine').addEventListener('click', startMine);

formatDate(); render(); renderGameLedger(); renderWordTrain(); newMath(); renderGoose(); startMine();
if (!state.parentCode) requestAnimationFrame(() => $('#parentSetupDialog').showModal());
if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
