/* 青禾 · 渲染原语
   用函数调用的形状描述界面：h(标签, 属性, 子节点…)，返回真实 DOM 元素。
   与“字符串拼 innerHTML”相比：
   1) 文本子节点由浏览器负责转义，不再需要逐处 esc()；
   2) 结构靠缩进表达，不用在引号与加号之间维护空格；
   3) 拿到的是元素本身，可以直接改属性、挂事件，不用渲染后再去 querySelector。 */

export function h(tag, props) {
  var el = document.createElement(tag);
  if (props) applyProps(el, props);
  appendChildren(el, Array.prototype.slice.call(arguments, 2));
  return el;
}

export function frag() {
  var fragment = document.createDocumentFragment();
  appendChildren(fragment, Array.prototype.slice.call(arguments, 0));
  return fragment;
}

/* 用一个节点整体替换容器的内容；容器为空时传入 null 也能安全执行。 */
export function mount(container, node) {
  if (!container) return container;
  if (node == null) container.replaceChildren();
  else container.replaceChildren(node);
  return container;
}

function applyProps(el, props) {
  Object.keys(props).forEach(function (key) {
    var value = props[key];
    if (value == null || value === false) return;

    if (key === 'class' || key === 'className') { el.className = value; return; }
    if (key === 'style' && typeof value === 'object') { Object.assign(el.style, value); return; }
    if (key === 'dataset' && typeof value === 'object') { Object.assign(el.dataset, value); return; }
    if (key.slice(0, 2) === 'on' && typeof value === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), value);
      return;
    }
    /* 手写的 <option selected> 是属性与选中状态同时成立；
       这里两样都写，生成的 DOM 才与手写 HTML 完全一致。 */
    if (key === 'selected') {
      el.selected = Boolean(value);
      if (value === true) el.setAttribute('selected', '');
      return;
    }
    if (key === 'hidden' || key === 'disabled' || key === 'checked' || key === 'required') {
      el[key] = Boolean(value);
      return;
    }
    if (value === true) { el.setAttribute(key, ''); return; }
    el.setAttribute(key, String(value));
  });
}

function appendChildren(el, children) {
  children.forEach(function (child) {
    if (child == null || child === false || child === true) return;
    if (Array.isArray(child)) { appendChildren(el, child); return; }
    if (child instanceof Node) { el.appendChild(child); return; }
    el.appendChild(document.createTextNode(String(child)));
  });
}