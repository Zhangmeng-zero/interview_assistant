/* 格式化与排序工具的测试
   这些函数是纯函数，不碰 DOM，是最适合先上测试的一批。 */

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  esc, parseDate, fmtDateFromDate, fmtShort, fmtDate, fmtTime, fmtShortDT,
  fmtMonthDay, fmtFullDT, dateTimeLocalValue, startOfToday, relativeDay,
  greeting, timeValue, byUpdatedDesc, byAppliedDesc, byCompany, splitLines
} from '../assets/lib/format.js';

/* 统一用本地时间构造日期，避免不同时区下断言漂移 */
const at = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min, 0, 0);

test('esc：把五种危险字符转成实体', () => {
  assert.equal(esc('<script>'), '&lt;script&gt;');
  assert.equal(esc('a & b'), 'a &amp; b');
  assert.equal(esc('"引号"'), '&quot;引号&quot;');
  assert.equal(esc("it's"), 'it&#39;s');
});

test('esc：null / undefined / 数字 / 布尔都不报错', () => {
  assert.equal(esc(null), '');
  assert.equal(esc(undefined), '');
  assert.equal(esc(0), '0');
  assert.equal(esc(false), 'false');
});

test('parseDate：合法日期解析成 Date，非法返回 null', () => {
  assert.equal(parseDate(''), null);
  assert.equal(parseDate('不是日期'), null);
  assert.equal(parseDate('2026-12-12').getFullYear(), 2026);
  // 纯日期补成当天 00:00，不受时区影响
  assert.equal(parseDate('2026-12-12').getHours(), 0);
});

test('fmtShort / fmtDate：中文日期与星期', () => {
  assert.equal(fmtShort('2026-12-12'), '12月12日');
  assert.equal(fmtDate('2026-12-12'), '12月12日，周六');
  assert.equal(fmtShort(''), '日期未设置');
  assert.equal(fmtDate('坏数据'), '日期未设置');
});

test('fmtTime / fmtShortDT / fmtMonthDay：补零格式', () => {
  const value = at(2026, 1, 5, 9, 7);
  assert.equal(fmtTime(value), '09:07');
  assert.equal(fmtShortDT(value), '01-05 09:07');
  assert.equal(fmtMonthDay(value), '01-05');
  assert.equal(fmtShortDT(''), '时间未设置');
});

test('fmtFullDT：带星期的完整时间', () => {
  assert.equal(fmtFullDT(at(2026, 12, 12, 18, 5)), '2026-12-12（周六）18:05');
});

test('dateTimeLocalValue：与 datetime-local 输入框互通', () => {
  assert.equal(dateTimeLocalValue(at(2026, 12, 12, 9, 5)), '2026-12-12T09:05');
  assert.equal(dateTimeLocalValue(''), '');
  // 往返一次不丢信息
  assert.equal(dateTimeLocalValue(parseDate('2026-12-12T09:05')), '2026-12-12T09:05');
});

test('startOfToday：返回今天零点', () => {
  const start = startOfToday();
  assert.equal(start.getHours(), 0);
  assert.equal(start.getMinutes(), 0);
  assert.equal(start.getDate(), new Date().getDate());
});

test('relativeDay：今天 / 明天 / 后天 / 其他日期', () => {
  const now = new Date();
  const day = (offset) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    return dateTimeLocalValue(date);
  };
  assert.equal(relativeDay(day(0)), '今天');
  assert.equal(relativeDay(day(1)), '明天');
  assert.equal(relativeDay(day(2)), '后天');
  assert.equal(relativeDay(''), '日期未设置');
  // 第 3 天起改成具体日期
  assert.match(relativeDay(day(9)), /月.+日，周/);
});

test('greeting：只可能返回四个问候语之一', () => {
  assert.ok(['夜深了', '上午好', '下午好', '晚上好'].includes(greeting()));
});

test('timeValue：无效值回退到 fallback', () => {
  assert.equal(timeValue('', 0), 0);
  assert.equal(timeValue('坏数据', -1), -1);
  assert.equal(timeValue('2026-12-12'), at(2026, 12, 12).getTime());
});

test('byUpdatedDesc / byAppliedDesc：新的在前', () => {
  const a = { updatedAt: '2026-12-01', appliedAt: '2026-11-01' };
  const b = { updatedAt: '2026-12-10', appliedAt: '2026-11-20' };
  assert.ok(byUpdatedDesc(a, b) > 0);
  assert.ok(byAppliedDesc(a, b) > 0);
  // 缺字段时按 0 处理，不抛错
  assert.equal(typeof byUpdatedDesc({}, {}), 'number');
});

test('byCompany：按中文公司名排序', () => {
  const list = [{ company: '星野出行' }, { company: '北辰数据' }, { company: '木棉传媒' }];
  const sorted = list.slice().sort(byCompany).map((item) => item.company);
  assert.deepEqual(sorted, ['北辰数据', '木棉传媒', '星野出行']);
});

test('splitLines：按行切分、去空白、丢空行', () => {
  assert.deepEqual(splitLines('第一行\n  第二行  \n\n第三行'), ['第一行', '第二行', '第三行']);
  assert.deepEqual(splitLines(''), []);
  assert.deepEqual(splitLines(null), []);
});