/* 青禾 · 弹窗与提示
   表单弹窗、确认弹窗、轻提示（toast）及其焦点管理。
   只依赖 esc()，不依赖任何页面状态；四个页面共用同一套弹窗实例。 */

import { esc } from '../lib/format.js';

var dialogEl = null;
var toastTimer = null;

export function isDialogOpen() {
  var dialog = document.querySelector('dialog.mdl[open]');
  return Boolean(dialog);
}

export function ensureDialog() {
  if (!dialogEl) {
    dialogEl = document.createElement('dialog');
    dialogEl.className = 'mdl';
    dialogEl.setAttribute('aria-modal', 'true');
    dialogEl.setAttribute('aria-labelledby', 'mdl-title');
    dialogEl.addEventListener('close', function () {
      if (dialogEl.open) return;
      dialogEl.innerHTML = '';
      dialogEl._attemptClose = null;
    });
    dialogEl.addEventListener('cancel', function (event) {
      if (!dialogEl._attemptClose) return;
      event.preventDefault();
      dialogEl._attemptClose();
    });
    document.body.appendChild(dialogEl);
  }
  if (dialogEl.open) dialogEl.close();
  return dialogEl;
}

export function formSnapshot(form) {
  var values = [];
  Array.prototype.forEach.call(form.elements, function (element) {
    if (!element.name || element.disabled) return;
    if (element.type === 'checkbox') {
      values.push(element.name + '=' + (element.checked ? '1' : '0'));
    } else {
      values.push(element.name + '=' + element.value);
    }
  });
  return values.join('&');
}

export function clearFieldErrors(form) {
  form.querySelectorAll('.field-error').forEach(function (node) { node.remove(); });
  form.querySelectorAll('[aria-invalid="true"]').forEach(function (node) {
    node.removeAttribute('aria-invalid');
  });
}

export function setFieldError(form, name, message) {
  var input = form.querySelector('[name="' + name + '"]');
  if (!input) return;
  input.setAttribute('aria-invalid', 'true');
  var field = input.closest('.form-field') || input.parentElement;
  var error = field.querySelector('.field-error');
  if (!error) {
    error = document.createElement('span');
    error.className = 'field-error';
    field.appendChild(error);
  }
  error.textContent = message;
  input.focus();
  input.scrollIntoView({ block: 'center' });
}

export function nativeFieldMessage(input) {
  if (!input || !input.validity) return '请检查此项';
  if (input.validity.valueMissing) return '请填写此项';
  if (input.validity.typeMismatch && input.type === 'url') return '请输入有效的网址（以 http:// 或 https:// 开头）';
  if (input.validity.rangeUnderflow) return '不能小于 ' + input.min;
  if (input.validity.rangeOverflow) return '不能大于 ' + input.max;
  if (input.validity.tooLong) return '内容超过长度限制';
  if (input.validity.tooShort) return '内容少于最小长度';
  if (input.validity.badInput) return '请输入有效内容';
  return '请检查此项';
}

export function openFormDialog(options) {
  var dialog = ensureDialog();
  dialog.innerHTML = [
    '<form class="mdl-form" novalidate>',
    '  <div class="mdl-head">',
    '    <h2 class="mdl-title" id="mdl-title">' + esc(options.title) + '</h2>',
    '    <button class="mdl-close" type="button" data-close>关闭</button>',
    '  </div>',
    '  <div class="mdl-body">' + options.body + '</div>',
    '  <div class="mdl-actions">',
    '    <button class="btn btn-quiet" type="button" data-close>取消</button>',
    '    <button class="btn btn-primary" type="submit">' + esc(options.submitLabel || '保存') + '</button>',
    '  </div>',
    '</form>'
  ].join('');

  var form = dialog.querySelector('form');
  if (options.onMount) options.onMount(form);
  var initial = formSnapshot(form);
  var submitted = false;
  var trigger = document.activeElement;
  dialog.addEventListener('close', function () {
    if (dialog.open || submitted) return;
    if (trigger && document.contains(trigger)) trigger.focus();
  }, { once: true });

  function attemptClose() {
    if (!submitted && formSnapshot(form) !== initial && !window.confirm('放弃未保存的修改？')) {
      return;
    }
    dialog.close();
  }

  dialog._attemptClose = attemptClose;

  dialog.querySelectorAll('[data-close]').forEach(function (button) {
    button.addEventListener('click', attemptClose);
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearFieldErrors(form);
    if (typeof form.checkValidity === 'function' && !form.checkValidity()) {
      var invalid = form.querySelector(':invalid');
      if (invalid) setFieldError(form, invalid.name, nativeFieldMessage(invalid));
      return;
    }
    var result = options.onSubmit(new FormData(form), form);
    if (result === false) return;
    submitted = true;
    dialog.close();
    if (options.afterClose) options.afterClose();
  });

  dialog.showModal();
  var first = form.querySelector('input:not([type="hidden"]):not([readonly]), textarea, select');
  if (first) first.focus();
}

export function openConfirmDialog(options) {
  var dialog = ensureDialog();
  dialog.innerHTML = [
    '<div class="mdl-form">',
    '  <div class="mdl-head">',
    '    <h2 class="mdl-title" id="mdl-title">' + esc(options.title) + '</h2>',
    '    <button class="mdl-close" type="button" data-close>关闭</button>',
    '  </div>',
    '  <div class="mdl-body"><p class="confirm-text">' + esc(options.message) + '</p></div>',
    '  <div class="mdl-actions">',
    '    <button class="btn btn-quiet" type="button" data-close>取消</button>',
    '    <button class="btn btn-danger-solid" type="button" data-confirm>' + esc(options.confirmLabel || '删除') + '</button>',
    '  </div>',
    '</div>'
  ].join('');

  var confirmTrigger = document.activeElement;
  dialog._attemptClose = function () { dialog.close(); };
  dialog.addEventListener('close', function () {
    if (dialog.open) return;
    if (confirmTrigger && document.contains(confirmTrigger)) confirmTrigger.focus();
  }, { once: true });

  dialog.querySelectorAll('[data-close]').forEach(function (button) {
    button.addEventListener('click', function () { dialog.close(); });
  });

  dialog.querySelector('[data-confirm]').addEventListener('click', function () {
    dialog.close();
    if (options.onConfirm) options.onConfirm();
    if (options.afterClose) options.afterClose();
  });

  dialog.showModal();
  var cancel = dialog.querySelector('.mdl-actions [data-close]');
  if (cancel) cancel.focus();
}

export function toast(message, options) {
  options = options || {};
  var element = document.getElementById('app-toast');
  if (!element) {
    element = document.createElement('div');
    element.id = 'app-toast';
    element.className = 'toast';
    element.setAttribute('role', 'status');
    element.setAttribute('aria-live', 'polite');
    document.body.appendChild(element);
  }
  element.innerHTML = '';
  var text = document.createElement('span');
  text.textContent = message;
  element.appendChild(text);
  if (options.action) {
    var action = document.createElement('button');
    action.type = 'button';
    action.className = 'toast-action';
    action.textContent = options.action.label || '撤销';
    action.addEventListener('click', function () {
      element.hidden = true;
      clearTimeout(toastTimer);
      if (options.action.onClick) options.action.onClick();
    });
    element.appendChild(action);
  }
  element.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    element.hidden = true;
  }, options.action ? 5000 : (options.duration || 3000));
}