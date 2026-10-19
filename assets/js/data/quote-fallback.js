/**
 * 每日金句的离线兜底快照。
 *
 * 数据于 2026-10-19 从今日诗词接口 https://v1.jinrishici.com/all.json
 * 抓取并保留接口返回的篇名与作者，作为接口暂时不可用时的兜底，
 * 不是人工或模型生成的句子。实时金句仍以接口当天返回为准。
 */
export const FALLBACK_QUOTES = Object.freeze([
  Object.freeze({ content: "星垂平野阔，月涌大江流。", origin: "旅夜书怀", author: "杜甫" }),
  Object.freeze({ content: "解鞍欹枕绿杨桥，杜宇一声春晓。", origin: "西江月·顷在黄州", author: "苏轼" }),
  Object.freeze({ content: "记得别伊时，桃花柳万丝。", origin: "菩萨蛮·新寒中酒敲窗雨", author: "纳兰性德" }),
  Object.freeze({ content: "竹径通幽处，禅房花木深。", origin: "题破山寺后禅院", author: "常建" }),
  Object.freeze({ content: "中山人予之猫，猫善捕鼠及鸡。", origin: "乞猫", author: "刘基" }),
  Object.freeze({ content: "彩线轻缠红玉臂，小符斜挂绿云鬟。", origin: "浣溪沙·端午", author: "苏轼" }),
  Object.freeze({ content: "爆竹声中一岁除，春风送暖入屠苏。", origin: "元日", author: "王安石" }),
  Object.freeze({ content: "莫嫌举世无知己，未有庸人不忌才。", origin: "三闾祠", author: "查慎行" }),
  Object.freeze({ content: "零落栖迟一杯酒，主人奉觞客长寿。", origin: "致酒行", author: "李贺" }),
  Object.freeze({ content: "春来秋去相思在，秋去春来信息稀。", origin: "闺怨", author: "鱼玄机" }),
  Object.freeze({ content: "雪声偏傍竹，寒梦不离家。", origin: "桂州腊夜", author: "戎昱" }),
  Object.freeze({ content: "君行逾十年，孤妾常独栖。", origin: "明月上高楼", author: "曹植" }),
]);
