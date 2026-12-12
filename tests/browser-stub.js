/* 测试用的最小浏览器环境
   数据层只依赖 localStorage 与 window 上的事件接口，这里用内存实现顶上。
   必须在 import ../assets/data.js 之前调用，因为数据层加载时就会读写一次存储。 */

export function installBrowser() {
  const store = new Map();
  const events = new Map();

  globalThis.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => { store.set(key, String(value)); },
    removeItem: (key) => { store.delete(key); },
    clear: () => { store.clear(); },
    key: (index) => Array.from(store.keys())[index] ?? null,
    get length() { return store.size; }
  };

  globalThis.window = globalThis;

  globalThis.addEventListener = (type, handler) => {
    if (!events.has(type)) events.set(type, []);
    events.get(type).push(handler);
  };
  globalThis.removeEventListener = (type, handler) => {
    const list = events.get(type) || [];
    const index = list.indexOf(handler);
    if (index !== -1) list.splice(index, 1);
  };
  globalThis.dispatchEvent = (event) => {
    (events.get(event.type) || []).forEach((handler) => handler(event));
    return true;
  };

  return { store, events };
}