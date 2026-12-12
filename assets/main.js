/* 青禾 · 模块入口
   按顺序加载数据层与页面渲染层；后续拆分模块时只在这里增删 import。
   注意：本文件必须通过 http(s) 访问，直接双击 HTML（file://）会被浏览器拦截模块加载。 */
import './data.js';
import './app.js';