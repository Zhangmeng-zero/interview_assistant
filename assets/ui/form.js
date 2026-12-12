/* 青禾 · 表单控件
   生成表单字段的 HTML 片段：输入框、下拉、多行文本、勾选框。
   只依赖 esc()，不读取任何页面状态；调用方把返回值拼进自己的模板。
   从 assets/app.js 原样搬出，逻辑未改。 */

import { esc } from '../lib/format.js';

export function inputField(label, name, value, options) {
  options = options || {};
  var attrs = '';
  if (options.maxlength) attrs += ' maxlength="' + Number(options.maxlength) + '"';
  if (options.min != null) attrs += ' min="' + esc(options.min) + '"';
  if (options.max != null) attrs += ' max="' + esc(options.max) + '"';
  if (options.step != null) attrs += ' step="' + esc(options.step) + '"';
  if (options.autocomplete) attrs += ' autocomplete="' + esc(options.autocomplete) + '"';
  if (options.disabled) attrs += ' disabled';
  return [
    '<label class="form-field' + (options.full ? ' form-field--full' : '') + '">',
    '  <span class="form-label">' + esc(label) + (options.required ? '<span class="req" aria-hidden="true"> *</span>' : '') + '</span>',
    '  <input class="input" id="f-' + esc(name) + '" name="' + esc(name) + '" type="' + esc(options.type || 'text') + '"',
    '    value="' + esc(value == null ? '' : value) + '"',
    options.required ? ' required' : '',
    options.placeholder ? ' placeholder="' + esc(options.placeholder) + '"' : '',
    attrs,
    '>',
    options.hint ? '  <span class="form-hint">' + esc(options.hint) + '</span>' : '',
    '</label>'
  ].join('');
}

export function selectField(label, name, value, choices, extra) {
  extra = extra || {};
  return [
    '<label class="form-field' + (extra.full ? ' form-field--full' : '') + '">',
    '  <span class="form-label">' + esc(label) + (extra.required ? '<span class="req" aria-hidden="true"> *</span>' : '') + '</span>',
    '  <select class="input" id="f-' + esc(name) + '" name="' + esc(name) + '"' + (extra.disabled ? ' disabled' : '') + '>',
    choices.map(function (item) {
      var selected = String(item[0]) === String(value) ? ' selected' : '';
      return '<option value="' + esc(item[0]) + '"' + selected + '>' + esc(item[1]) + '</option>';
    }).join(''),
    '  </select>',
    extra.hint ? '  <span class="form-hint">' + esc(extra.hint) + '</span>' : '',
    '</label>'
  ].join('');
}

export function textareaField(label, name, value, options) {
  options = options || {};
  return [
    '<label class="form-field form-field--full">',
    '  <span class="form-label">' + esc(label) + (options.required ? '<span class="req" aria-hidden="true"> *</span>' : '') + '</span>',
    '  <textarea class="input textarea" id="f-' + esc(name) + '" name="' + esc(name) + '" rows="' + (options.rows || 4) + '"',
    options.required ? ' required' : '',
    options.maxlength ? ' maxlength="' + Number(options.maxlength) + '"' : '',
    options.placeholder ? ' placeholder="' + esc(options.placeholder) + '"' : '',
    '>' + esc(value == null ? '' : value) + '</textarea>',
    options.hint ? '  <span class="form-hint">' + esc(options.hint) + '</span>' : '',
    '</label>'
  ].join('');
}

export function checkboxField(label, name, checked, options) {
  options = options || {};
  return [
    '<label class="check-line">',
    '  <input type="checkbox" name="' + esc(name) + '"' + (checked ? ' checked' : '') + (options.disabled ? ' disabled' : '') + '>',
    '  <span>' + esc(label) + '</span>',
    '</label>'
  ].join('');
}