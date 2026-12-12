/* 青禾 · 格式化与排序工具
   纯函数，不依赖 DOM、不依赖数据层；供 app.js 及其他模块 import。
   从 assets/app.js 原样搬出，逻辑未改。 */

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function parseDate(value) {
  if (!value) return null;
  var text = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00' : value;
  var date = new Date(text);
  return isNaN(date.getTime()) ? null : date;
}

export function fmtDateFromDate(date) {
  return (date.getMonth() + 1) + '月' + date.getDate() + '日，' + WEEKDAYS[date.getDay()];
}

export function fmtShort(value) {
  var date = parseDate(value);
  return date ? (date.getMonth() + 1) + '月' + date.getDate() + '日' : '日期未设置';
}

export function fmtDate(value) {
  var date = parseDate(value);
  return date ? fmtDateFromDate(date) : '日期未设置';
}

export function fmtTime(value) {
  var date = parseDate(value);
  if (!date) return '';
  return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
}

export function fmtShortDT(value) {
  var date = parseDate(value);
  if (!date) return '时间未设置';
  return String(date.getMonth() + 1).padStart(2, '0') + '-' +
    String(date.getDate()).padStart(2, '0') + ' ' +
    String(date.getHours()).padStart(2, '0') + ':' +
    String(date.getMinutes()).padStart(2, '0');
}

export function fmtMonthDay(value) {
  var date = parseDate(value);
  if (!date) return '日期未设置';
  return String(date.getMonth() + 1).padStart(2, '0') + '-' +
    String(date.getDate()).padStart(2, '0');
}

export function fmtFullDT(value) {
  var date = parseDate(value);
  if (!date) return '时间未设置';
  return date.getFullYear() + '-' +
    String(date.getMonth() + 1).padStart(2, '0') + '-' +
    String(date.getDate()).padStart(2, '0') +
    '（' + WEEKDAYS[date.getDay()] + '）' +
    String(date.getHours()).padStart(2, '0') + ':' +
    String(date.getMinutes()).padStart(2, '0');
}

export function dateTimeLocalValue(value) {
  var date = parseDate(value);
  if (!date) return '';
  return date.getFullYear() + '-' +
    String(date.getMonth() + 1).padStart(2, '0') + '-' +
    String(date.getDate()).padStart(2, '0') + 'T' +
    String(date.getHours()).padStart(2, '0') + ':' +
    String(date.getMinutes()).padStart(2, '0');
}

export function nextHourValue() {
  var date = new Date();
  date.setMinutes(0, 0, 0);
  date.setHours(date.getHours() + 1);
  return dateTimeLocalValue(date);
}

export function startOfToday() {
  var date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

export function relativeDay(value) {
  var date = parseDate(value);
  if (!date) return '日期未设置';
  var today = new Date();
  today.setHours(0, 0, 0, 0);
  var target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  var diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return '今天';
  if (diff === 1) return '明天';
  if (diff === 2) return '后天';
  return fmtDateFromDate(date);
}

export function greeting() {
  var hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 12) return '上午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function timeValue(value, fallback) {
  var date = parseDate(value);
  return date ? date.getTime() : fallback;
}

export function byUpdatedDesc(a, b) {
  return timeValue(b.updatedAt, 0) - timeValue(a.updatedAt, 0);
}

export function byAppliedDesc(a, b) {
  return timeValue(b.appliedAt, 0) - timeValue(a.appliedAt, 0);
}

export function byCompany(a, b) {
  return String(a.company || '').localeCompare(String(b.company || ''), 'zh-Hans-CN');
}

export function splitLines(value) {
  return String(value || '')
    .split('\n')
    .map(function (line) { return line.trim(); })
    .filter(Boolean);
}