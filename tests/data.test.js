/* 数据层的测试
   覆盖：种子数据、岗位状态机、删除与恢复、订阅通知、主题数量与命名校验、本地持久化。
   数据层本身不碰 DOM，用 browser-stub 提供 localStorage 与事件接口即可在 Node 里跑。 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { installBrowser } from './browser-stub.js';

const { store } = installBrowser();
await import('../assets/data.js');

const Data = globalThis.QingheData;
const KEY = 'qinghe-workbench-agent-v1';

/* 每个用例都从一个干净的种子状态开始 */
test.beforeEach(() => {
  Data.reset();
});

test('种子数据：7 个岗位、2 份简历、24 道题、8 个主题', () => {
  const state = Data.getState();
  assert.equal(state.jobs.length, 7);
  assert.equal(state.resumes.length, 2);
  assert.equal(state.questions.length, 24);
  assert.equal(state.topics.length, 8);
});

test('addJob：新岗位是「投递中」，并带上 3 天后失效时间与首条时间线', () => {
  const job = Data.addJob({ company: '测试公司', title: '测试岗位' });
  assert.equal(job.status, 'applied');
  assert.equal(job.appliedAt, Data.today());
  assert.equal(job.statusSince, job.appliedAt + 'T00:00:00');
  assert.ok(job.expireAt, '投递中应带失效时间');
  assert.equal(job.timeline.length, 1);
  assert.equal(job.timeline[0].type, 'applied');
  assert.equal(job.timeline[0].text, '投递简历');
  assert.equal(Data.getState().jobs.length, 8);
});

test('changeJobStatus：投递中 → 面试中，补齐回应时间与首次面试时间', () => {
  const job = Data.addJob({ company: '测试公司', title: '测试岗位' });
  const moved = Data.changeJobStatus(job.id, 'interviewing');
  assert.equal(moved.status, 'interviewing');
  assert.ok(moved.respondedAt, '进入面试中应记录回应时间');
  assert.ok(moved.firstInterviewAt, '应记录首次面试时间');
  assert.equal(moved.expireAt, null, '离开投递中后不再自动失效');
});

test('changeJobStatus：非法流转被拒绝且状态不变', () => {
  const job = Data.addJob({ company: '测试公司', title: '测试岗位' });
  Data.changeJobStatus(job.id, 'pending');
  // 待跟进不能直接变成已失效
  assert.equal(Data.changeJobStatus(job.id, 'expired'), null);
  assert.equal(Data.snapshotJob(job.id).status, 'pending');
});

test('changeJobStatus：同状态重复设置不产生变化', () => {
  const job = Data.addJob({ company: '测试公司', title: '测试岗位' });
  assert.equal(Data.changeJobStatus(job.id, 'applied'), null);
});

test('changeJobStatus：结束流程默认按「我放弃」记录', () => {
  const job = Data.addJob({ company: '测试公司', title: '测试岗位' });
  const closed = Data.changeJobStatus(job.id, 'closed');
  assert.equal(closed.status, 'closed');
  assert.equal(closed.outcome, 'withdrawn');
  assert.ok(closed.closedAt);
  assert.equal(closed.offerAt, null);
});

test('changeJobStatus：结束并选择「拿到 Offer」时记录 Offer 时间', () => {
  const job = Data.addJob({ company: '测试公司', title: '测试岗位' });
  const closed = Data.changeJobStatus(job.id, 'closed', { outcome: 'offer' });
  assert.equal(closed.outcome, 'offer');
  assert.ok(closed.offerAt);
  assert.equal(closed.respondedAt !== null, true, '拿到 Offer 应视为已回应');
});

test('deleteJob 与 restoreJob：删掉后能原样放回', () => {
  const job = Data.addJob({ company: '测试公司', title: '测试岗位' });
  const removed = Data.deleteJob(job.id);
  assert.equal(removed.company, '测试公司');
  assert.equal(Data.snapshotJob(job.id), null);

  Data.restoreJob(removed);
  assert.equal(Data.snapshotJob(job.id).company, '测试公司');
});

test('getState：返回的是副本，改动不会污染内部状态', () => {
  const state = Data.getState();
  state.jobs[0].company = '被篡改';
  assert.notEqual(Data.getState().jobs[0].company, '被篡改');
});

test('subscribe：变更会通知订阅者，退订后不再通知', () => {
  let count = 0;
  const off = Data.subscribe(() => { count += 1; });
  Data.addJob({ company: 'A', title: 'a' });
  assert.equal(count, 1);
  off();
  Data.addJob({ company: 'B', title: 'b' });
  assert.equal(count, 1);
});

test('addTopic：空名、超长、保留字、重名都会被拒绝', () => {
  assert.deepEqual(Data.addTopic(''), { ok: false, code: 'invalid-name' });
  assert.deepEqual(Data.addTopic('这个名字明显超过了十六个字的上限需要被拒绝'), { ok: false, code: 'invalid-name' });
  assert.deepEqual(Data.addTopic('全部'), { ok: false, code: 'reserved' });
  assert.deepEqual(Data.addTopic('大模型基础'), { ok: false, code: 'duplicate' });
});

test('addTopic：正常新增，并且上限 20 个', () => {
  const first = Data.addTopic('新主题');
  assert.equal(first.ok, true);
  assert.equal(Data.getState().topics.length, 9);

  // 8 个内置 + 已加 1 个 = 9，再补 11 个正好 20
  for (let i = 0; i < 11; i += 1) {
    assert.equal(Data.addTopic('补充主题' + i).ok, true);
  }
  assert.equal(Data.getState().topics.length, 20);
  assert.deepEqual(Data.addTopic('第 21 个'), { ok: false, code: 'limit' });
});

test('持久化：每次变更都写入 localStorage', () => {
  assert.equal(store.has(KEY), true, '种子数据应已落盘');
  Data.addJob({ company: '写入测试', title: '岗位' });
  const saved = JSON.parse(store.get(KEY));
  assert.equal(saved.jobs[0].company, '写入测试');
  assert.equal(saved.version, 2, '存储结构版本号应为 2');
});