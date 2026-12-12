/* 青禾 · 页面渲染与交互
   页面内容全部由 QingheData 的数据渲染；表单新增/编辑/删除后立即写回数据层。 */
(function () {
  'use strict';

  var Data = window.QingheData;
  var root = document.getElementById('page-root');
  if (!Data || !root) return;

  var page = document.body.dataset.page;
  var WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  var STATUS_LABELS = Data.STATUS_LABELS;
  var STATUS_ORDER = Data.STATUS_ORDER;
  var OUTCOME_LABELS = Data.OUTCOME_LABELS;
  var OUTCOME_ORDER = Data.OUTCOME_ORDER;
  var ROUND_MODE_LABELS = Data.ROUND_MODE_LABELS;
  var ROUND_STATUS_LABELS = Data.ROUND_STATUS_LABELS;
  var ROUND_RESULT_LABELS = Data.ROUND_RESULT_LABELS;

  var JOB_STATUS = {
    applied: { label: STATUS_LABELS.applied, badge: 'badge-coral' },
    pending: { label: STATUS_LABELS.pending, badge: 'badge-neutral' },
    interviewing: { label: STATUS_LABELS.interviewing, badge: 'badge-green' },
    closed: { label: STATUS_LABELS.closed, badge: 'badge-neutral' },
    expired: { label: STATUS_LABELS.expired, badge: 'badge-muted' }
  };

  var JOB_STATUS_OPTIONS = STATUS_ORDER.map(function (key) {
    return [key, STATUS_LABELS[key]];
  });

  var OUTCOME_OPTIONS = [['', '请选择结果']].concat(OUTCOME_ORDER.map(function (key) {
    return [key, OUTCOME_LABELS[key]];
  }));

  var SOURCE_OPTIONS = [['', '不填写']].concat(Data.SOURCE_OPTIONS.map(function (item) {
    return [item, item];
  }));

  var ROUND_MODE_OPTIONS = Data.ROUND_MODES.map(function (key) {
    return [key, ROUND_MODE_LABELS[key]];
  });

  var ROUND_STATUS_OPTIONS = Data.ROUND_STATUSES.map(function (key) {
    return [key, ROUND_STATUS_LABELS[key]];
  });

  var ROUND_RESULT_OPTIONS = Data.ROUND_RESULTS.map(function (key) {
    return [key, ROUND_RESULT_LABELS[key]];
  });

  var DIFFICULTY_BADGE = {
    '入门': 'badge-neutral',
    '中等': 'badge-coral',
    '进阶': 'badge-rose'
  };

  var RESUME_TAG_BADGE = {
    '默认版本': 'badge-green',
    '草稿': 'badge-coral',
    '已归档': 'badge-neutral'
  };

  var RESUME_TAG_OPTIONS = [
    ['默认版本', '默认版本'],
    ['草稿', '草稿'],
    ['已归档', '已归档']
  ];

  var ICONS = {
    search: '<svg class="empty-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="21" cy="21" r="12"/><path d="m30 30 9 9"/><path d="M17 21h8"/></svg>',
    plus: '<svg class="empty-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="24" r="16"/><path d="M24 17v14M17 24h14"/></svg>',
    calendar: '<svg class="empty-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="12" width="32" height="28" rx="5"/><path d="M16 8v8M32 8v8M8 21h32M18 29h4M26 29h4"/></svg>',
    question: '<svg class="empty-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M40 23a15 15 0 0 1-22 13.4L9 39l2.6-9A15 15 0 1 1 40 23Z"/><path d="M20 19a4 4 0 1 1 5.6 3.7c-1.2.6-1.6 1.4-1.6 2.8"/><path d="M24 31h.01"/></svg>',
    file: '<svg class="empty-icon" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M28 6H15a5 5 0 0 0-5 5v26a5 5 0 0 0 5 5h18a5 5 0 0 0 5-5V16Z"/><path d="M28 6v10h10M18 25h12M18 32h8"/></svg>'
  };

  /* ---------- 基础工具 ---------- */

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseDate(value) {
    if (!value) return null;
    var text = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00' : value;
    var date = new Date(text);
    return isNaN(date.getTime()) ? null : date;
  }

  function fmtDateFromDate(date) {
    return (date.getMonth() + 1) + '月' + date.getDate() + '日，' + WEEKDAYS[date.getDay()];
  }

  function fmtShort(value) {
    var date = parseDate(value);
    return date ? (date.getMonth() + 1) + '月' + date.getDate() + '日' : '日期未设置';
  }

  function fmtDate(value) {
    var date = parseDate(value);
    return date ? fmtDateFromDate(date) : '日期未设置';
  }

  function fmtTime(value) {
    var date = parseDate(value);
    if (!date) return '';
    return String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
  }

  function fmtShortDT(value) {
    var date = parseDate(value);
    if (!date) return '时间未设置';
    return String(date.getMonth() + 1).padStart(2, '0') + '-' +
      String(date.getDate()).padStart(2, '0') + ' ' +
      String(date.getHours()).padStart(2, '0') + ':' +
      String(date.getMinutes()).padStart(2, '0');
  }

  function fmtMonthDay(value) {
    var date = parseDate(value);
    if (!date) return '日期未设置';
    return String(date.getMonth() + 1).padStart(2, '0') + '-' +
      String(date.getDate()).padStart(2, '0');
  }

  function fmtFullDT(value) {
    var date = parseDate(value);
    if (!date) return '时间未设置';
    return date.getFullYear() + '-' +
      String(date.getMonth() + 1).padStart(2, '0') + '-' +
      String(date.getDate()).padStart(2, '0') +
      '（' + WEEKDAYS[date.getDay()] + '）' +
      String(date.getHours()).padStart(2, '0') + ':' +
      String(date.getMinutes()).padStart(2, '0');
  }

  function dateTimeLocalValue(value) {
    var date = parseDate(value);
    if (!date) return '';
    return date.getFullYear() + '-' +
      String(date.getMonth() + 1).padStart(2, '0') + '-' +
      String(date.getDate()).padStart(2, '0') + 'T' +
      String(date.getHours()).padStart(2, '0') + ':' +
      String(date.getMinutes()).padStart(2, '0');
  }

  function nextHourValue() {
    var date = new Date();
    date.setMinutes(0, 0, 0);
    date.setHours(date.getHours() + 1);
    return dateTimeLocalValue(date);
  }

  function startOfToday() {
    var date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  }

  function relativeDay(value) {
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

  function greeting() {
    var hour = new Date().getHours();
    if (hour < 6) return '夜深了';
    if (hour < 12) return '上午好';
    if (hour < 18) return '下午好';
    return '晚上好';
  }

  function timeValue(value, fallback) {
    var date = parseDate(value);
    return date ? date.getTime() : fallback;
  }

  function byUpdatedDesc(a, b) {
    return timeValue(b.updatedAt, 0) - timeValue(a.updatedAt, 0);
  }

  function byAppliedDesc(a, b) {
    return timeValue(b.appliedAt, 0) - timeValue(a.appliedAt, 0);
  }

  function byCompany(a, b) {
    return String(a.company || '').localeCompare(String(b.company || ''), 'zh-Hans-CN');
  }

  function splitLines(value) {
    return String(value || '')
      .split('\n')
      .map(function (line) { return line.trim(); })
      .filter(Boolean);
  }

  function outcomeLabel(outcome) {
    return OUTCOME_LABELS[outcome] || '';
  }

  function jobStatusBadge(status, outcome) {
    var info = JOB_STATUS[status] || JOB_STATUS.applied;
    var badge = info.badge;
    if (status === 'closed') {
      badge = outcome === 'offer' ? 'badge-green' : 'badge-rose';
    }
    return '<span class="badge ' + badge + '">' + esc(info.label) + '</span>';
  }

  function outcomeBadge(outcome) {
    if (!outcome) return '';
    var cls = outcome === 'offer' ? 'badge-green' : (outcome === 'rejected' ? 'badge-rose' : 'badge-neutral');
    return '<span class="badge badge-outline ' + cls + '">' + esc(outcomeLabel(outcome)) + '</span>';
  }

  function jobStatusBadges(job) {
    return jobStatusBadge(job.status, job.outcome) + (job.outcome ? outcomeBadge(job.outcome) : '');
  }

  function roundStatusBadge(round) {
    var cls = round.status === 'done' ? 'badge-green' : (round.status === 'cancelled' ? 'badge-rose' : 'badge-neutral');
    return '<span class="badge ' + cls + '">' + esc(ROUND_STATUS_LABELS[round.status] || round.status) + '</span>';
  }

  function roundResultBadge(result) {
    var cls = result === 'passed' ? 'badge-green' : (result === 'failed' ? 'badge-rose' : 'badge-neutral');
    return '<span class="badge ' + cls + '">' + esc(ROUND_RESULT_LABELS[result] || result) + '</span>';
  }

  function roundProgress(job) {
    var active = job.rounds.filter(function (round) { return round.status !== 'cancelled'; });
    var done = active.filter(function (round) { return round.status === 'done'; }).length;
    return done + '/' + active.length + ' 轮';
  }

  function sortedRounds(job) {
    return job.rounds.slice().sort(function (a, b) {
      return timeValue(a.scheduledAt, 0) - timeValue(b.scheduledAt, 0) || (a.seq || 0) - (b.seq || 0);
    });
  }

  function nextScheduledRound(job) {
    return sortedRounds(job).filter(function (round) { return round.status === 'scheduled'; })[0] || null;
  }

  function arrangementFor(job) {
    if (job.status === 'closed' || job.status === 'expired') return null;
    var items = [];
    var round = nextScheduledRound(job);
    if (round) {
      items.push({
        kind: 'round',
        at: round.scheduledAt,
        ms: timeValue(round.scheduledAt, Infinity),
        label: round.name + '（' + (ROUND_MODE_LABELS[round.mode] || '面试') + '）',
        round: round
      });
    }
    if (job.followUpAt) {
      items.push({
        kind: 'followup',
        at: job.followUpAt,
        ms: timeValue(job.followUpAt, Infinity),
        label: job.followUpNote || '跟进',
        round: null
      });
    }
    items.sort(function (a, b) { return a.ms - b.ms; });
    return items[0] || null;
  }

  function arrangementTime(job) {
    var item = arrangementFor(job);
    return item ? item.ms : Infinity;
  }

  function compareJobs(a, b, sort) {
    if (sort === 'applied') {
      return byAppliedDesc(a, b) || byUpdatedDesc(a, b);
    }
    if (sort === 'next') {
      var left = arrangementTime(a);
      var right = arrangementTime(b);
      if (left === right) return byUpdatedDesc(a, b);
      return left - right;
    }
    if (sort === 'company') {
      return byCompany(a, b) || byUpdatedDesc(a, b);
    }
    return byUpdatedDesc(a, b);
  }

  function overdueDays(value) {
    var target = parseDate(value);
    if (!target) return 0;
    var targetDay = new Date(target.getFullYear(), target.getMonth(), target.getDate());
    var diff = Math.round((startOfToday().getTime() - targetDay.getTime()) / 86400000);
    return diff > 0 ? diff : 0;
  }

  function isOverdue(value) {
    var target = parseDate(value);
    return Boolean(target && target.getTime() < Date.now());
  }

  function overdueText(value) {
    var days = overdueDays(value);
    if (days > 0) return '已逾期 ' + days + ' 天';
    return isOverdue(value) ? '今天已过时' : '';
  }

  function expiryText(job) {
    if (job.status !== 'applied') return '';
    var expire = parseDate(job.expireAt);
    if (!expire) return '';
    var diff = expire.getTime() - Date.now();
    if (diff <= 0) return '已到期';
    if (diff < 86400000) return '今日 24:00 后失效';
    return '还有 ' + Math.ceil(diff / 86400000) + ' 天到期';
  }

  function statusHint(job) {
    if (job.status === 'applied') return expiryText(job) || '等待企业回应';
    if (job.status === 'pending') {
      return job.followUpAt
        ? (overdueText(job.followUpAt) ? overdueText(job.followUpAt) + ' · ' : '') + fmtShortDT(job.followUpAt) + ' 跟进'
        : '待安排跟进';
    }
    if (job.status === 'interviewing') {
      var round = nextScheduledRound(job);
      return round
        ? (overdueText(round.scheduledAt) ? overdueText(round.scheduledAt) + ' · ' : '') + fmtShortDT(round.scheduledAt) + ' ' + round.name
        : '待安排下一轮';
    }
    if (job.status === 'closed') return job.outcome ? '结果：' + outcomeLabel(job.outcome) : '已结束';
    if (job.status === 'expired') return (job.expiredAt ? fmtMonthDay(job.expiredAt) + ' ' : '') + '已失效';
    return '';
  }

  function arrangementHTML(job) {
    var item = arrangementFor(job);
    if (!item) return '<span class="muted-text">暂无安排</span>';
    var late = overdueText(item.at);
    return (late ? '<span class="overdue-text">' + esc(late) + '</span> ' : '') +
      '<span class="num">' + esc(fmtShortDT(item.at)) + '</span> ' + esc(item.label);
  }

  function upcomingEvents(state) {
    var items = [];
    state.jobs.forEach(function (job) {
      if (job.status === 'closed' || job.status === 'expired') return;
      var round = nextScheduledRound(job);
      if (round) {
        items.push({
          job: job,
          kind: 'round',
          at: round.scheduledAt,
          ms: timeValue(round.scheduledAt, Infinity),
          label: round.name + '（' + (ROUND_MODE_LABELS[round.mode] || '面试') + '）',
          note: round.review || round.place || job.notes
        });
      }
      if (job.followUpAt) {
        items.push({
          job: job,
          kind: 'followup',
          at: job.followUpAt,
          ms: timeValue(job.followUpAt, Infinity),
          label: job.followUpNote || '跟进',
          note: job.notes
        });
      }
    });
    return items.sort(function (a, b) { return a.ms - b.ms; });
  }

  function statusCounts(jobs) {
    var counts = { all: jobs.length };
    STATUS_ORDER.forEach(function (key) { counts[key] = 0; });
    jobs.forEach(function (job) {
      if (counts[job.status] != null) counts[job.status] += 1;
    });
    return counts;
  }

  function jobMatchesQuery(job, query) {
    var text = query.trim().toLowerCase();
    if (!text) return true;
    var haystack = [
      job.company,
      job.title,
      job.location,
      job.notes,
      job.contact && job.contact.name,
      job.contact && job.contact.info
    ].join(' ').toLowerCase();
    return haystack.indexOf(text) !== -1;
  }

  function computeStats(state) {
    var jobs = state.jobs;
    var total = jobs.length;
    var expired = jobs.filter(function (job) { return job.status === 'expired'; }).length;
    var responded = jobs.filter(function (job) {
      return Boolean(job.respondedAt) ||
        Boolean(job.firstInterviewAt) ||
        job.rounds.length > 0 ||
        (job.status === 'closed' && job.outcome === 'offer');
    }).length;
    var interviewed = jobs.filter(function (job) {
      return Boolean(job.firstInterviewAt) ||
        job.rounds.length > 0 ||
        (job.status === 'closed' && job.outcome === 'offer');
    }).length;
    var closed = jobs.filter(function (job) { return job.status === 'closed'; }).length;
    var offers = jobs.filter(function (job) { return job.status === 'closed' && job.outcome === 'offer'; }).length;
    var valid = total - expired;

    var roundsDone = 0;
    var passed = 0;
    var decided = 0;
    var jobsWithRounds = 0;
    jobs.forEach(function (job) {
      if (job.rounds.length) jobsWithRounds += 1;
      job.rounds.forEach(function (round) {
        if (round.status === 'done') roundsDone += 1;
        if (round.result === 'passed' || round.result === 'failed') {
          decided += 1;
          if (round.result === 'passed') passed += 1;
        }
      });
    });

    var overdueFollowups = jobs.filter(function (job) {
      return job.followUpAt &&
        parseDate(job.followUpAt) &&
        parseDate(job.followUpAt).getTime() < startOfToday().getTime() &&
        job.status !== 'closed' &&
        job.status !== 'expired';
    }).length;

    var offerDen = Math.max(interviewed, offers);
    var funnel = [
      { key: 'total', label: '投递', count: total },
      { key: 'responded', label: '有回应', count: responded },
      { key: 'interviewed', label: '进入面试', count: interviewed },
      { key: 'closed', label: '走完流程', count: closed },
      { key: 'offer', label: '拿到 Offer', count: offers }
    ];

    return {
      total: total,
      valid: valid,
      expired: expired,
      responded: responded,
      interviewed: interviewed,
      closed: closed,
      offers: offers,
      responseRate: total ? responded / total : null,
      interviewRate: total ? interviewed / total : null,
      offerRate: offerDen ? offers / offerDen : null,
      expiredRate: total ? expired / total : null,
      avgRounds: jobsWithRounds ? roundsDone / jobsWithRounds : null,
      passRate: decided ? passed / decided : null,
      overdueFollowups: overdueFollowups,
      roundsDone: roundsDone,
      jobsWithRounds: jobsWithRounds,
      decidedRounds: decided,
      funnel: funnel,
      migrated: state.jobs.some(function (job) {
        return (job.timeline || []).some(function (event) {
          return event.type === 'note' && event.text.indexOf('数据升级') !== -1;
        });
      })
    };
  }

  function formatRate(rate) {
    return rate == null ? '—' : Math.round(rate * 100) + '%';
  }

  function formatPercent(count, total) {
    return total ? Math.round((count / total) * 100) + '%' : '—';
  }

  function eventTypeLabel(type) {
    var map = {
      applied: '投递',
      status: '状态',
      round_scheduled: '面试安排',
      round_done: '面试完成',
      round_result: '面试结果',
      followup: '跟进',
      outcome: '结果',
      auto_expire: '系统',
      note: '记录'
    };
    return map[type] || '记录';
  }

  function eventClass(type) {
    if (type === 'followup') return 'is-followup';
    if (type === 'auto_expire' || type === 'outcome') return 'is-alert';
    if (type === 'round_done' || type === 'round_result' || type === 'applied') return 'is-done';
    return '';
  }

  function topicName(state, topicId) {
    var topic = state.topics.find(function (item) { return item.id === topicId; });
    return topic ? topic.name : '未分类';
  }

  function topicErrorText(code) {
    if (code === 'duplicate') return '已有同名主题。';
    if (code === 'reserved') return '「全部」是系统筛选项，不能作为主题名称。';
    if (code === 'limit') return '最多 ' + Data.TOPIC_LIMIT + ' 个主题。';
    if (code === 'missing') return '这个主题已经不存在。';
    if (code === 'not-empty') return '该主题下还有题目，不能删除。';
    if (code === 'last') return '至少保留一个主题。';
    return '请输入 1–' + Data.TOPIC_NAME_MAX + ' 个字符的主题名称。';
  }

  function questionErrorText(code) {
    if (code === 'text-required') return '请填写题目。';
    if (code === 'text-too-long') return '题目不能超过 300 字。';
    if (code === 'thoughts-count') return '参考思路最多 10 条。';
    if (code === 'thoughts-length') return '每条参考思路不能超过 200 字。';
    if (code === 'thoughts-total') return '参考思路总长度不能超过 2000 字。';
    if (code === 'topic-missing') return '请选择一个有效主题。';
    return topicErrorText(code);
  }

  function difficultyBadge(level) {
    return '<span class="badge ' + (DIFFICULTY_BADGE[level] || 'badge-neutral') + '">' + esc(level || '中等') + '</span>';
  }

  function resumeTagBadge(tag) {
    return '<span class="badge ' + (RESUME_TAG_BADGE[tag] || 'badge-neutral') + '">' + esc(tag || '草稿') + '</span>';
  }

  function localNote() {
    return Data.isPersistent()
      ? '数据保存在当前浏览器，刷新后仍会保留。'
      : '当前浏览器无法使用本地存储，修改只在本次会话有效。';
  }

  function editNote() {
    return Data.isPersistent()
      ? '修改会立即保存，并同步到其他页面。'
      : '本地存储不可用，修改只在本次会话有效。';
  }

  function storageTag() {
    return Data.isPersistent() ? '数据保存在本浏览器' : '本地存储不可用';
  }

  function defaultResume(state) {
    var defaultOne = state.resumes.find(function (resume) { return resume.tag === '默认版本'; });
    if (defaultOne) return defaultOne;
    var active = state.resumes.filter(function (resume) { return resume.tag !== '已归档'; }).sort(byUpdatedDesc);
    return active[0] || state.resumes[0] || null;
  }

  function isDialogOpen() {
    var dialog = document.querySelector('dialog.mdl[open]');
    return Boolean(dialog);
  }

  /* ---------- 弹窗与提示 ---------- */

  var dialogEl = null;

  function ensureDialog() {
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

  function formSnapshot(form) {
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

  function clearFieldErrors(form) {
    form.querySelectorAll('.field-error').forEach(function (node) { node.remove(); });
    form.querySelectorAll('[aria-invalid="true"]').forEach(function (node) {
      node.removeAttribute('aria-invalid');
    });
  }

  function setFieldError(form, name, message) {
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

  function nativeFieldMessage(input) {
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

  function openFormDialog(options) {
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

  function openConfirmDialog(options) {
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

  var toastTimer = null;

  function toast(message, options) {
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

  function focusRow(selector, id) {
    var button = Array.prototype.slice.call(root.querySelectorAll('[data-action="' + selector + '"]'))
      .find(function (item) { return item.dataset.id === id; });
    if (!button) return;
    button.focus({ preventScroll: true });
    button.scrollIntoView({ block: 'center' });
  }

  /* ---------- 表单控件 ---------- */

  function inputField(label, name, value, options) {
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

  function selectField(label, name, value, choices, extra) {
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

  function textareaField(label, name, value, options) {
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

  function checkboxField(label, name, checked, options) {
    options = options || {};
    return [
      '<label class="check-line">',
      '  <input type="checkbox" name="' + esc(name) + '"' + (checked ? ' checked' : '') + (options.disabled ? ' disabled' : '') + '>',
      '  <span>' + esc(label) + '</span>',
      '</label>'
    ].join('');
  }

  function emptyMarkup(options) {
    var actions = options.actions || (options.action ? [options.action] : []);
    var actionHTML = actions.length
      ? '<div class="empty-actions">' + actions.map(function (action) {
          return action.href
            ? '<a class="btn btn-quiet" href="' + esc(action.href) + '">' + esc(action.label) + '</a>'
            : '<button class="btn btn-quiet" type="button" data-action="' + esc(action.action) + '">' + esc(action.label) + '</button>';
        }).join('') + '</div>'
      : '';
    return [
      '<div class="empty">',
      ICONS[options.icon || 'search'],
      '<h3 class="empty-title">' + esc(options.title) + '</h3>',
      '<p class="empty-text">' + esc(options.text) + '</p>',
      actionHTML,
      '</div>'
    ].join('');
  }

  function homeEmpty(title, text, href, label) {
    return [
      '<div class="home-empty">',
      '<p class="home-empty-title">' + esc(title) + '</p>',
      '<p class="home-empty-text">' + esc(text) + '</p>',
      href ? '<a class="section-link" href="' + esc(href) + '">' + esc(label) + '</a>' : '',
      '</div>'
    ].join('');
  }

  /* ---------- 首页 ---------- */

  function mountHome() {
    function render() {
      var state = Data.getState();
      var upcoming = upcomingEvents(state);
      var pendingCount = state.jobs.filter(function (job) { return job.status === 'pending'; }).length;
      var activeCount = state.jobs.filter(function (job) {
        return job.status === 'applied' || job.status === 'pending' || job.status === 'interviewing';
      }).length;
      var upcomingInterviews = 0;
      state.jobs.forEach(function (job) {
        if (job.status === 'closed' || job.status === 'expired') return;
        job.rounds.forEach(function (round) {
          if (round.status === 'scheduled' && timeValue(round.scheduledAt, 0) >= Date.now()) {
            upcomingInterviews += 1;
          }
        });
      });
      var practicedCount = state.questions.filter(function (question) { return question.practiced; }).length;
      var recentJobs = state.jobs.slice().sort(byUpdatedDesc).slice(0, 3);
      var unpracticed = state.questions.filter(function (question) { return !question.practiced; }).slice(0, 2);
      var resume = defaultResume(state);
      var next = upcoming[0];

      var subtitle;
      if (next) {
        var late = overdueText(next.at);
        subtitle = (late ? '有逾期安排：' : '下一项安排：') +
          relativeDay(next.at) + ' ' + fmtTime(next.at) + '，' +
          next.job.company + ' · ' + next.label + '。';
      } else {
        subtitle = state.jobs.length
          ? '接下来没有面试或跟进安排。可以给岗位补充面试轮次或下次跟进。'
          : '还没有岗位和安排，从添加第一个岗位开始。';
      }
      if (pendingCount) subtitle += '另有 ' + pendingCount + ' 个岗位等待跟进。';

      var scheduleHTML = upcoming.length
        ? [
            '<ol class="timeline">',
            upcoming.slice(0, 4).map(function (item) {
              var followup = item.kind === 'followup';
              var late = overdueText(item.at);
              return [
                '<li class="timeline-item' + (followup ? ' is-followup' : '') + '">',
                '  <div class="timeline-meta">',
                '    <span>' + esc(fmtDate(item.at)) + ' ' + esc(fmtTime(item.at)) + '</span>',
                late ? '    <span class="overdue-text">' + esc(late) + '</span>' : '',
                '    <span class="badge ' + (followup ? 'badge-neutral' : 'badge-coral') + '">' + (followup ? '跟进' : '面试') + '</span>',
                '  </div>',
                '  <p class="timeline-title"><a class="timeline-link" href="jobs.html?job=' + encodeURIComponent(item.job.id) + '">' + esc(item.job.company) + ' · ' + esc(item.label) + '</a></p>',
                '  <p class="timeline-text">' + esc(item.note || item.job.notes || '还没有填写安排备注。') + '</p>',
                '</li>'
              ].join('');
            }).join(''),
            '</ol>',
            upcoming.length > 4 ? '<p class="timeline-more">还有 ' + (upcoming.length - 4) + ' 项安排，去岗位页查看。</p>' : ''
          ].join('')
        : homeEmpty('还没有安排', '在岗位页给岗位添加面试轮次或下次跟进时间，这里会自动出现。', 'jobs.html', '去岗位页添加');

      var practiceHTML = unpracticed.length
        ? '<div class="practice-list">' + unpracticed.map(function (question) {
            return [
              '<a class="practice-link" href="questions.html?open=' + encodeURIComponent(question.id) + '">',
              '  <span>',
              '    <span class="practice-title">' + esc(question.text) + '</span>',
              '    <span class="practice-cat">' + esc(topicName(state, question.topicId)) + '，未练习</span>',
              '  </span>',
              '</a>'
            ].join('');
          }).join('') + '</div>'
        : (state.questions.length
          ? homeEmpty('题目已经全部练过', '共 ' + state.questions.length + ' 道题都标记为已练习。可以回题库再复习一遍。', 'questions.html', '回题库看看')
          : homeEmpty('题库还是空的', '添加第一道面试题，练过的题会在这里推荐复习。', 'questions.html', '去添加题目'));

      var hasDefault = state.resumes.some(function (item) { return item.tag === '默认版本'; });
      var resumeNote = resume
        ? state.resumes.length + ' 个版本，' + (hasDefault ? '默认：' + resume.name : '未设置默认版本，最近：' + resume.name) + '，' + fmtShort(resume.updatedAt) + '更新'
        : '还没有简历版本';

      root.innerHTML = [
        '<section class="sky-band" aria-labelledby="home-title">',
        '  <div class="clouds" aria-hidden="true"><i class="cloud cloud-1"></i><i class="cloud cloud-2"></i><i class="cloud cloud-3"></i></div>',
        '  <div class="band-top">',
        '    <p class="band-date">' + esc(fmtDateFromDate(new Date())) + '</p>',
        '    <span class="demo-tag">' + esc(storageTag()) + '</span>',
        '  </div>',
        '  <div class="band-bottom">',
        '    <h1 class="band-title" id="home-title">' + esc(greeting()) + '，' + esc(state.profile.name) + '。</h1>',
        '    <p class="band-sub">' + esc(subtitle) + '</p>',
        '  </div>',
        '</section>',

        '<div class="home-grid">',
        '  <div class="home-main">',
        '    <section class="card" aria-labelledby="schedule-title">',
        '      <div class="card-head"><h2 class="card-title" id="schedule-title">接下来的安排</h2><span class="card-note">来自岗位的面试与跟进</span></div>',
        scheduleHTML,
        '    </section>',

        '    <section aria-labelledby="recent-title">',
        '      <div class="section-head"><h2 class="section-title" id="recent-title">最近关注的岗位</h2><a class="section-link" href="jobs.html">查看全部岗位</a></div>',
        recentJobs.length
          ? '<div class="row-list">' + recentJobs.map(function (job) {
              return [
                '<a class="row' + (job.status === 'expired' ? ' is-expired' : '') + '" href="jobs.html?job=' + encodeURIComponent(job.id) + '">',
                '  <span class="row-main">',
                '    <span class="row-title">' + esc(job.title) + '</span>',
                '    <span class="row-sub">' + esc([job.company, job.location, job.salary].filter(Boolean).join('，')) + '</span>',
                '  </span>',
                '  <span class="row-side">',
                '    ' + jobStatusBadges(job),
                '    <span class="row-date">' + esc(fmtShort(job.updatedAt)) + '更新</span>',
                '  </span>',
                '</a>'
              ].join('');
            }).join('') + '</div>'
          : homeEmpty('还没有关注的岗位', '添加第一个岗位后，首页的进度、安排和统计会一起更新。', 'jobs.html', '去添加岗位'),
        '    </section>',
        '  </div>',

        '  <div class="home-aside">',
        '    <section class="card card--compact" aria-labelledby="overview-title">',
        '      <div class="card-head"><h2 class="card-title" id="overview-title">求职概况</h2><span class="card-note">截至 ' + esc(fmtShort(Data.today())) + '</span></div>',
        '      <div class="metric-grid">',
        '        <div class="metric"><span class="metric-label">关注岗位</span><span class="metric-value num">' + state.jobs.length + '</span></div>',
        '        <div class="metric"><span class="metric-label">进行中流程</span><span class="metric-value num">' + activeCount + '</span></div>',
        '        <div class="metric"><span class="metric-label">近期面试</span><span class="metric-value num">' + upcomingInterviews + '</span></div>',
        '        <div class="metric"><span class="metric-label">已练习题目</span><span class="metric-value num">' + practicedCount + ' / ' + state.questions.length + '</span></div>',
        '      </div>',
        '    </section>',

        '    <section class="card card--compact" aria-labelledby="practice-title">',
        '      <div class="card-head"><h2 class="card-title" id="practice-title">继续练习</h2><span class="card-note">' + (unpracticed.length ? '还没练过' : (state.questions.length ? '已全部练习' : '题库为空')) + '</span></div>',
        practiceHTML,
        '    </section>',

        '    <section class="card card--compact" aria-labelledby="quick-title">',
        '      <div class="card-head"><h2 class="card-title" id="quick-title">快捷入口</h2></div>',
        '      <div class="quick-list">',
        '        <a class="quick-link" href="jobs.html"><span class="quick-name">岗位求职</span><span class="quick-note">' + state.jobs.length + ' 个岗位，' + pendingCount + ' 个待跟进</span></a>',
        '        <a class="quick-link" href="questions.html"><span class="quick-name">面试题库</span><span class="quick-note">' + state.questions.length + ' 道题，' + practicedCount + ' 道已练习</span></a>',
        '        <a class="quick-link" href="resumes.html"><span class="quick-name">简历管理</span><span class="quick-note">' + esc(resumeNote) + '</span></a>',
        '      </div>',
        '    </section>',
        '  </div>',
        '</div>',
        '<p class="page-foot">' + esc(localNote()) + '</p>'
      ].join('');
    }

    render();
    Data.subscribe(function (state, source) {
      if (source === 'external') render();
    });
    window.addEventListener('pageshow', function (event) {
      if (event.persisted) render();
    });
  }

  /* ---------- 岗位求职 ---------- */

  var JOBS_VIEW_KEY = 'qinghe-jobs-view';
  var EXPIRY_BATCH_KEY = 'qinghe-expiry-batch';

  function readStoredView() {
    try {
      return localStorage.getItem(JOBS_VIEW_KEY) === 'board' ? 'board' : 'list';
    } catch (error) {
      return 'list';
    }
  }

  function storeView(view) {
    try {
      localStorage.setItem(JOBS_VIEW_KEY, view);
    } catch (error) {
      /* 视图偏好保存失败不影响业务数据 */
    }
  }

  function storeExpiryBatch(items) {
    var ids = [];
    try {
      var existing = JSON.parse(sessionStorage.getItem(EXPIRY_BATCH_KEY) || '[]');
      if (Array.isArray(existing)) ids = existing;
    } catch (error) {
      ids = [];
    }
    (items || []).forEach(function (item) {
      var id = typeof item === 'string' ? item : item.id;
      if (id && ids.indexOf(id) === -1) ids.push(id);
    });
    try {
      sessionStorage.setItem(EXPIRY_BATCH_KEY, JSON.stringify(ids));
    } catch (error) {
      /* 会话内提示保存失败不影响自动失效本身 */
    }
  }

  function takeExpiryBatch() {
    try {
      var ids = JSON.parse(sessionStorage.getItem(EXPIRY_BATCH_KEY) || '[]');
      sessionStorage.removeItem(EXPIRY_BATCH_KEY);
      return Array.isArray(ids) ? ids : [];
    } catch (error) {
      return [];
    }
  }

  function mountJobs(startupExpiry) {
    var ui = {
      query: '',
      statuses: new Set(),
      sort: 'updated',
      view: readStoredView(),
      statsOpen: false,
      expanded: new Set(),
      collapsedColumns: new Set(),
      jdOpen: new Set(),
      timelineOpen: new Set(),
      drawerId: null,
      drawerTrigger: null,
      batch: [],
      scroll: { list: 0, board: 0 },
      focusId: null,
      focusAdd: false
    };

    var initialJob = new URLSearchParams(location.search).get('job');
    if (initialJob && Data.getState().jobs.some(function (job) { return job.id === initialJob; })) {
      ui.drawerId = initialJob;
    }

    (startupExpiry || []).forEach(function (item) {
      var id = typeof item === 'string' ? item : item.id;
      if (id && ui.batch.indexOf(id) === -1) ui.batch.push(id);
    });
    takeExpiryBatch().forEach(function (id) {
      if (id && ui.batch.indexOf(id) === -1) ui.batch.push(id);
    });

    var searchTimer = null;
    var expiryTimer = null;
    var drawerLayer = null;
    var drawerEl = null;
    var drawerScroll = 0;
    var lastFocused = null;

    function findJob(id) {
      return Data.getState().jobs.find(function (item) { return item.id === id; }) || null;
    }

    function baseJobs(state) {
      return state.jobs.filter(function (job) { return jobMatchesQuery(job, ui.query); });
    }

    function filteredJobs(state) {
      var jobs = statusFiltered(baseJobs(state));
      return jobs.sort(function (a, b) { return compareJobs(a, b, ui.sort); });
    }

    function statusFiltered(jobs) {
      if (!ui.statuses.size) return jobs.slice();
      return jobs.filter(function (job) { return ui.statuses.has(job.status); });
    }

    function addBatch(expired) {
      (expired || []).forEach(function (item) {
        var id = typeof item === 'string' ? item : item.id;
        if (id && ui.batch.indexOf(id) === -1) ui.batch.push(id);
      });
    }

    function liveBatch(state) {
      return ui.batch.filter(function (id) {
        var job = state.jobs.find(function (item) { return item.id === id; });
        return job && job.status === 'expired';
      });
    }

    /* ---------- 页面骨架 ---------- */

    function statusFilterButtons(counts) {
      var buttons = [
        '<button class="filter" type="button" data-action="filter-status" data-status="all" aria-pressed="' +
          (ui.statuses.size === 0 ? 'true' : 'false') + '">全部 <span class="filter-count" data-count="all">' + counts.all + '</span></button>'
      ];
      STATUS_ORDER.forEach(function (key) {
        buttons.push(
          '<button class="filter" type="button" data-action="filter-status" data-status="' + key + '" aria-pressed="' +
          (ui.statuses.has(key) ? 'true' : 'false') + '">' +
          esc(STATUS_LABELS[key]) + ' <span class="filter-count" data-count="' + key + '">' + counts[key] + '</span></button>'
        );
      });
      return buttons.join('');
    }

    function bandSubtitle(state, counts) {
      if (!state.jobs.length) return '添加第一个岗位后，首页的进度和安排会同步更新。';
      return counts.applied + ' 个投递中、' + counts.pending + ' 个待跟进、' +
        counts.interviewing + ' 个面试中、' + counts.closed + ' 个已结束、' +
        counts.expired + ' 个已失效。搜索和筛选只作用于本页数据。';
    }

    function render() {
      var state = Data.getState();
      var counts = statusCounts(baseJobs(state));

      root.innerHTML = [
        '<section class="sky-band" aria-labelledby="jobs-title">',
        '  <div class="clouds" aria-hidden="true"><i class="cloud cloud-1"></i><i class="cloud cloud-2"></i><i class="cloud cloud-3"></i></div>',
        '  <div class="band-top">',
        '    <p class="band-date">共 ' + state.jobs.length + ' 个岗位</p>',
        '    <span class="demo-tag">' + esc(storageTag()) + '</span>',
        '  </div>',
        '  <div class="band-bottom">',
        '    <h1 class="band-title" id="jobs-title">岗位求职</h1>',
        '    <p class="band-sub">' + esc(bandSubtitle(state, counts)) + '</p>',
        '  </div>',
        '</section>',

        '<div id="expiry-banner" class="notice-wrap" hidden></div>',

        '<section class="toolbar jobs-toolbar" aria-labelledby="job-toolbar-title">',
        '  <h2 class="sr-only" id="job-toolbar-title">搜索、筛选和排序岗位</h2>',
        '  <div class="toolbar-top">',
        '    <div class="field field--search">',
        '      <label class="field-label" for="job-search">搜索职位、公司、地点或备注</label>',
        '      <input class="input" id="job-search" type="search" placeholder="例如：Agent、星澜智能、上海" value="' + esc(ui.query) + '" autocomplete="off">',
        '    </div>',
        '    <div class="toolbar-controls">',
        '      <label class="compact-field">',
        '        <span class="field-label">排序</span>',
        '        <select class="input input--compact" id="job-sort">',
        '          <option value="updated"' + (ui.sort === 'updated' ? ' selected' : '') + '>最近更新</option>',
        '          <option value="applied"' + (ui.sort === 'applied' ? ' selected' : '') + '>投递日期</option>',
        '          <option value="next"' + (ui.sort === 'next' ? ' selected' : '') + '>下一项安排</option>',
        '          <option value="company"' + (ui.sort === 'company' ? ' selected' : '') + '>公司名称</option>',
        '        </select>',
        '      </label>',
        '      <div class="segmented" role="group" aria-label="切换视图">',
        '        <button type="button" data-action="set-view" data-view="list" aria-pressed="' + (ui.view === 'list') + '">列表</button>',
        '        <button type="button" data-action="set-view" data-view="board" aria-pressed="' + (ui.view === 'board') + '">看板</button>',
        '      </div>',
        '      <button class="btn btn-primary" type="button" id="job-add-btn" data-action="add-job">添加岗位</button>',
        '    </div>',
        '  </div>',
        '  <div class="field field--filters">',
        '    <span class="field-label" id="status-label">按状态筛选，可多选</span>',
        '    <div class="filters" role="group" aria-labelledby="status-label">' + statusFilterButtons(counts) + '</div>',
        '  </div>',
        '</section>',

        '<section class="stats-card" aria-labelledby="stats-title">',
        '  <h2 class="sr-only" id="stats-title">岗位统计</h2>',
        '  <div id="stats-panel"></div>',
        '</section>',

        ui.view === 'list'
          ? [
              '<section aria-labelledby="jobs-list-title">',
              '  <div class="section-head">',
              '    <h2 class="section-title" id="jobs-list-title">岗位列表</h2>',
              '    <p class="count-line" aria-live="polite">显示 <span class="num" id="job-visible-count">0</span> 个岗位<span id="job-count-suffix"></span></p>',
              '  </div>',
              '  <ul class="record-list job-list" id="job-list"></ul>',
              '  <div id="job-empty" class="empty-wrap" hidden></div>',
              '</section>'
            ].join('')
          : [
              '<section aria-labelledby="jobs-board-title">',
              '  <div class="section-head">',
              '    <h2 class="section-title" id="jobs-board-title">岗位看板</h2>',
              '    <p class="count-line" aria-live="polite">显示 <span class="num" id="job-visible-count">0</span> 个岗位</p>',
              '  </div>',
              '  <div class="board-scroll"><div class="board" id="job-board"></div></div>',
              '  <div id="board-empty" class="empty-wrap" hidden></div>',
              '</section>'
            ].join(''),

        '<p class="page-foot">' + esc(localNote()) + '</p>'
      ].join('');

      paintAll();
      if (ui.drawerId) {
        openDrawer(ui.drawerId, null, true);
        setTimeout(function () {
          if (!drawerEl || drawerEl.contains(document.activeElement)) return;
          var closeButton = drawerEl.querySelector('[data-action="close-drawer"]');
          if (closeButton) closeButton.focus();
        }, 0);
      }

      if (ui.focusId) {
        var focusTarget = ui.focusId;
        ui.focusId = null;
        setTimeout(function () { focusRow('open-job', focusTarget); }, 0);
      } else if (ui.focusAdd) {
        ui.focusAdd = false;
        setTimeout(function () {
          var button = document.getElementById('job-add-btn');
          if (button) { button.focus(); button.scrollIntoView({ block: 'nearest' }); }
        }, 0);
      }
    }

    function paintAll() {
      var state = Data.getState();
      var base = baseJobs(state);
      var counts = statusCounts(base);
      updateFilterUI(counts);
      var jobs = filteredJobs(state);

      var count = document.getElementById('job-visible-count');
      if (count) count.textContent = String(jobs.length);
      var suffix = document.getElementById('job-count-suffix');
      if (suffix) {
        suffix.textContent = jobs.length ? '，点击岗位打开详情' : '';
        suffix.hidden = jobs.length === 0;
      }

      if (ui.view === 'list') {
        paintList(jobs, state);
      } else {
        paintBoard(jobs, state);
      }
      paintStats(state);
      paintBanner(state);
    }

    function updateFilterUI(counts) {
      root.querySelectorAll('[data-action="filter-status"]').forEach(function (button) {
        var status = button.dataset.status;
        var pressed = status === 'all' ? ui.statuses.size === 0 : ui.statuses.has(status);
        button.setAttribute('aria-pressed', String(pressed));
        var count = button.querySelector('.filter-count');
        if (count) count.textContent = String(counts[status] || 0);
      });
    }

    function emptyFilteredMarkup(state) {
      var statusText = ui.statuses.size
        ? STATUS_ORDER.filter(function (key) { return ui.statuses.has(key); }).map(function (key) { return STATUS_LABELS[key]; }).join('、')
        : '全部';
      var sortText = {
        updated: '最近更新',
        applied: '投递日期',
        next: '下一项安排',
        company: '公司名称'
      }[ui.sort] || '最近更新';
      return emptyMarkup({
        icon: 'search',
        title: '没有符合条件的岗位',
        text: '当前筛选（关键词“' + (ui.query.trim() || '无') + '”，状态“' + statusText + '”，排序“' + sortText + '”）没有匹配到岗位。可以换个关键词，或清除筛选。',
        action: { action: 'clear-filters', label: '清除搜索和筛选' }
      });
    }

    function emptyAllMarkup() {
      return emptyMarkup({
        icon: 'plus',
        title: '还没有岗位',
        text: '添加第一个正在关注的岗位，首页的进度、安排和统计会一起更新。',
        action: { action: 'add-job', label: '添加岗位' }
      });
    }

    function paintList(jobs, state) {
      var list = document.getElementById('job-list');
      var empty = document.getElementById('job-empty');
      if (!list || !empty) return;
      list.innerHTML = jobs.map(jobRow).join('');
      if (jobs.length) {
        empty.hidden = true;
        empty.innerHTML = '';
      } else {
        empty.hidden = false;
        empty.innerHTML = state.jobs.length === 0 ? emptyAllMarkup() : emptyFilteredMarkup(state);
      }
    }

    function paintBoard(jobs, state) {
      var board = document.getElementById('job-board');
      var empty = document.getElementById('board-empty');
      if (!board || !empty) return;
      if (state.jobs.length === 0) {
        board.innerHTML = '';
        empty.hidden = false;
        empty.innerHTML = emptyAllMarkup();
        return;
      }
      empty.hidden = true;
      empty.innerHTML = '';
      board.innerHTML = boardHTML(jobs, state);
    }

    /* ---------- 列表 ---------- */

    function jobRow(job) {
      var detailId = 'job-quick-' + job.id;
      var quickOpen = ui.expanded.has(job.id);
      var sub = [job.company, job.location, job.salary].filter(Boolean).join('，');
      return [
        '<li class="record job-record' + (job.status === 'expired' ? ' is-expired' : '') + '" data-job-id="' + esc(job.id) + '">',
        '  <div class="job-row">',
        '    <button class="job-main" type="button" data-action="open-job" data-id="' + esc(job.id) + '" aria-label="打开 ' + esc(job.company + ' · ' + job.title) + ' 的详情">',
        '      <span class="record-title">' + esc(job.title || '未填写职位') + '</span>',
        '      <span class="record-sub">' + esc(sub || '还没有填写公司信息') + '</span>',
        '    </button>',
        '    <div class="job-next"><span class="job-next-label">下一项安排</span><span class="job-next-text">' + arrangementHTML(job) + '</span></div>',
        '    <div class="job-side">',
        '      <span class="job-badges">' + jobStatusBadges(job) + '</span>',
        '      <span class="row-date">' + esc(fmtMonthDay(job.updatedAt)) + ' 更新</span>',
        '      <span class="round-progress num">' + esc(roundProgress(job)) + '</span>',
        '      <span class="job-actions">',
        '        <button class="btn btn-quiet btn-small" type="button" data-action="quick-preview" data-id="' + esc(job.id) + '" aria-expanded="' + quickOpen + '" aria-controls="' + esc(detailId) + '">' + (quickOpen ? '收起预览' : '快速预览') + '</button>',
        '        <button class="btn btn-quiet btn-small" type="button" data-action="open-job" data-id="' + esc(job.id) + '">详情</button>',
        '      </span>',
        '    </div>',
        '  </div>',
        '  <div class="record-detail job-quick" id="' + esc(detailId) + '"' + (quickOpen ? '' : ' hidden') + '>',
        '    <div class="quick-grid">',
        '      <div><p class="detail-label">岗位描述摘要</p><p class="quick-text clamp-3">' + esc(job.description || '还没有填写岗位描述。') + '</p></div>',
        '      <div><p class="detail-label">最近一轮面试</p>' + quickRoundHTML(job) + '</div>',
        '      <div><p class="detail-label">最近动态</p>' + quickTimelineHTML(job) + '</div>',
        '    </div>',
        '    <div class="detail-actions">',
        '      <span class="detail-meta">投递于 ' + esc(fmtMonthDay(job.appliedAt)) + ' · ' + esc(roundProgress(job)) + '</span>',
        '      <div class="record-actions">',
        '        <button class="btn btn-quiet btn-small" type="button" data-action="open-job" data-id="' + esc(job.id) + '">查看完整详情</button>',
        '        <button class="btn btn-quiet btn-small" type="button" data-action="edit-job" data-id="' + esc(job.id) + '">编辑岗位</button>',
        '        <button class="btn btn-danger btn-small" type="button" data-action="delete-job" data-id="' + esc(job.id) + '">删除岗位</button>',
        '      </div>',
        '    </div>',
        '  </div>',
        '</li>'
      ].join('');
    }

    function quickRoundHTML(job) {
      var rounds = sortedRounds(job);
      var round = rounds.length ? rounds[rounds.length - 1] : null;
      if (!round) return '<p class="quick-text muted-text">还没有面试记录。</p>';
      return [
        '<p class="quick-text"><span class="badge badge-neutral">' + esc(ROUND_STATUS_LABELS[round.status]) + '</span> ' +
          esc(round.name) + ' · ' + esc(fmtShortDT(round.scheduledAt)) + '</p>',
        '<p class="quick-text muted-text">' + esc(ROUND_MODE_LABELS[round.mode]) +
          (round.result !== 'pending' && round.result !== 'na' ? ' · 结果：' + esc(ROUND_RESULT_LABELS[round.result]) : '') + '</p>'
      ].join('');
    }

    function quickTimelineHTML(job) {
      var events = job.timeline.slice().sort(function (a, b) {
        return timeValue(b.at, 0) - timeValue(a.at, 0);
      }).slice(0, 3);
      if (!events.length) return '<p class="quick-text muted-text">还没有动态。</p>';
      return '<ul class="mini-timeline">' + events.map(function (event) {
        return '<li>' + esc(fmtShortDT(event.at)) + ' ' + esc(event.text) + '</li>';
      }).join('') + '</ul>';
    }

    /* ---------- 看板 ---------- */

    function boardHTML(jobs, state) {
      var columns = ui.statuses.size
        ? STATUS_ORDER.filter(function (key) { return ui.statuses.has(key); })
        : STATUS_ORDER.slice();
      var emptyText = {
        applied: '还没有投递中的岗位',
        pending: '还没有待跟进的岗位',
        interviewing: '还没有面试中的岗位',
        closed: '还没有已结束的岗位',
        expired: '还没有已失效的岗位'
      };
      return columns.map(function (status) {
        var columnJobs = jobs.filter(function (job) { return job.status === status; });
        var collapsed = ui.collapsedColumns.has(status);
        var share = jobs.length ? Math.round((columnJobs.length / jobs.length) * 100) + '%' : '—';
        return [
          '<section class="board-column' + (collapsed ? ' is-collapsed' : '') + '" aria-labelledby="board-' + status + '">',
          '  <div class="board-column-head">',
          '    <button class="board-column-toggle" type="button" data-action="toggle-column" data-status="' + status + '" aria-expanded="' + (!collapsed) + '">',
          '      <span class="board-column-title" id="board-' + status + '">' + esc(STATUS_LABELS[status]) + '</span>',
          '      <span class="board-column-meta"><span class="num">' + columnJobs.length + '</span> · ' + share + '</span>',
          '      <span class="board-column-caret" aria-hidden="true">' + (collapsed ? '▸' : '▾') + '</span>',
          '    </button>',
          '  </div>',
          '  <div class="board-cards" role="list"' + (collapsed ? ' hidden' : '') + '>',
          columnJobs.length
            ? columnJobs.map(boardCard).join('')
            : '<p class="board-empty-col">' + esc(emptyText[status]) + '</p>',
          '  </div>',
          '</section>'
        ].join('');
      }).join('');
    }

    function boardCard(job) {
      var moveOptions = STATUS_ORDER.filter(function (status) {
        if (status === job.status) return false;
        if (status === 'expired') return job.status === 'applied';
        return true;
      });
      return [
        '<article class="board-card' + (job.status === 'expired' ? ' is-expired' : '') + '" role="listitem" data-job-id="' + esc(job.id) + '">',
        '  <button class="board-card-open" type="button" data-action="open-job" data-id="' + esc(job.id) + '" aria-label="打开 ' + esc(job.company + ' · ' + job.title) + ' 的详情">',
        '    <span class="board-card-title">' + esc(job.title || '未填写职位') + '</span>',
        '    <span class="board-card-sub">' + esc([job.company, job.location, job.salary].filter(Boolean).join(' · ') || '还没有填写公司信息') + '</span>',
        '    <span class="board-card-time">' + esc(statusHint(job)) + '</span>',
        '    <span class="board-card-foot"><span>' + esc(roundProgress(job)) + '</span><span>' + esc(fmtMonthDay(job.updatedAt)) + ' 更新</span></span>',
        '  </button>',
        '  <details class="card-menu">',
        '    <summary aria-label="更多操作">···</summary>',
        '    <div class="menu-list">',
        '      <button type="button" data-action="edit-job" data-id="' + esc(job.id) + '">编辑岗位</button>',
        '      <p class="menu-label">移动到</p>',
        moveOptions.map(function (status) {
          return '<button type="button" data-action="move-job" data-id="' + esc(job.id) + '" data-status="' + status + '">' + esc(STATUS_LABELS[status]) + '</button>';
        }).join(''),
        '      <button class="menu-danger" type="button" data-action="delete-job" data-id="' + esc(job.id) + '">删除岗位</button>',
        '    </div>',
        '  </details>',
        '</article>'
      ].join('');
    }

    /* ---------- 统计 ---------- */

    function metricLine(label, value, note) {
      return [
        '<div class="metric stat-metric">',
        '  <span class="metric-label">' + esc(label) + '</span>',
        '  <span class="metric-value num">' + esc(value) + '</span>',
        note ? '  <span class="metric-note">' + esc(note) + '</span>' : '',
        '</div>'
      ].join('');
    }

    function paintStats(state) {
      var panel = document.getElementById('stats-panel');
      if (!panel) return;
      var stats = computeStats(state);
      if (stats.total === 0) {
        panel.innerHTML = '<p class="stats-empty">还没有岗位数据。添加岗位后，这里会自动计算回应率和转化情况。</p>';
        return;
      }
      var smallSample = stats.total > 0 && (
        stats.total < 3 ||
        stats.interviewed < 3 ||
        stats.decidedRounds < 3 ||
        stats.jobsWithRounds < 3
      );
      var summary = [
        '<div class="stats-summary">',
        '  <div class="stat-inline"><span>岗位总数</span><strong class="num">' + stats.total + '</strong></div>',
        '  <div class="stat-inline"><span>回应率</span><strong class="num">' + formatRate(stats.responseRate) + '</strong></div>',
        '  <div class="stat-inline"><span>面试转化率</span><strong class="num">' + formatRate(stats.interviewRate) + '</strong></div>',
        '  <div class="stat-inline"><span>Offer 率</span><strong class="num">' + formatRate(stats.offerRate) + '</strong></div>',
        '  <div class="stat-inline' + (stats.overdueFollowups ? ' is-alert' : '') + '"><span>待跟进逾期</span><strong class="num">' + stats.overdueFollowups + '</strong></div>',
        smallSample ? '  <span class="stats-small-note">样本较少，仅供参考</span>' : '',
        '  <button class="btn btn-quiet btn-small stats-toggle" type="button" id="stats-toggle" data-action="toggle-stats" aria-expanded="' + ui.statsOpen + '">' + (ui.statsOpen ? '收起统计' : '展开统计') + '</button>',
        '</div>'
      ];

      var body = '';
      if (ui.statsOpen) {
        var funnel = stats.funnel.map(function (stage, index) {
          var percent = stats.total ? (stage.count / stats.total) * 100 : 0;
          var width = stage.count ? Math.max(6, percent) : 0;
          var previous = index > 0 ? stats.funnel[index - 1] : null;
          return [
            '<div class="funnel-row" role="listitem">',
            '  <div class="funnel-label">' + esc(stage.label) + '</div>',
            '  <div class="funnel-track"><span class="funnel-bar" style="width:' + width + '%"></span></div>',
            '  <div class="funnel-value"><span class="num">' + stage.count + '</span> · ' + formatPercent(stage.count, stats.total) + '</div>',
            '</div>',
            previous
              ? '<p class="funnel-conversion">相邻转化：' + formatPercent(stage.count, previous.count) + '</p>'
              : ''
          ].join('');
        }).join('');

        body = [
          '<div class="stats-body">',
          '  <div class="stats-note">统计基于全部岗位，不受搜索和筛选影响。' +
            (stats.migrated ? '当前包含迁移数据，历史标记为近似值。' : '') +
            (stats.closed > stats.interviewed ? '走完流程包含未进入面试即结束的岗位。' : '') +
            (smallSample ? ' <span class="muted-text">样本较少，仅供参考。</span>' : '') +
          '</div>',
          '  <div class="metric-grid stats-metrics">',
          metricLine('有效投递', stats.valid, '岗位总数 − 已失效'),
          metricLine('回应率', formatRate(stats.responseRate), stats.responded + ' / ' + stats.total),
          metricLine('面试转化率', formatRate(stats.interviewRate), stats.interviewed + ' / ' + stats.total),
          metricLine('Offer 率', formatRate(stats.offerRate), stats.offers + ' / ' + Math.max(stats.interviewed, stats.offers)),
          metricLine('失效占比', formatRate(stats.expiredRate), stats.expired + ' / ' + stats.total),
          metricLine('平均面试轮次', stats.avgRounds == null ? '—' : stats.avgRounds.toFixed(1), '已完成 ' + stats.roundsDone + ' 轮'),
          metricLine('轮次通过率', formatRate(stats.passRate), stats.decidedRounds + ' 轮有结果'),
          metricLine('待跟进逾期', stats.overdueFollowups, '早于今天的跟进'),
          '  </div>',
          '  <div class="funnel-head"><h3 class="funnel-title">投递漏斗</h3><span class="card-note">相对投递总数的比例</span></div>',
          '  <div class="funnel" role="list">' + funnel + '</div>',
          '</div>'
        ].join('');
      }

      panel.innerHTML = summary.join('') + body;
    }

    /* ---------- 失效提示条 ---------- */

    function paintBanner(state) {
      var banner = document.getElementById('expiry-banner');
      if (!banner) return;
      var ids = liveBatch(state);
      if (ids.length === 0) {
        banner.hidden = true;
        banner.innerHTML = '';
        ui.batch = ui.batch.filter(function (id) { return ids.indexOf(id) !== -1; });
        return;
      }
      ui.batch = ids;
      banner.hidden = false;
      banner.innerHTML = [
        '<div class="notice" role="status">',
        '  <div class="notice-copy">',
        '    <p class="notice-title">有 ' + ids.length + ' 个岗位投递后 3 个自然日无进展，已标记为已失效。</p>',
        '    <p class="notice-text">可以撤销并重新计时，或改为待跟进。</p>',
        '  </div>',
        '  <div class="notice-actions">',
        '    <button class="btn btn-quiet btn-small" type="button" data-action="undo-expiry">撤销</button>',
        '    <button class="btn btn-quiet btn-small" type="button" data-action="expiry-to-pending">改为待跟进</button>',
        '    <button class="btn btn-quiet btn-small" type="button" data-action="dismiss-expiry">知道了</button>',
        '  </div>',
        '</div>'
      ].join('');
    }

    /* ---------- 详情抽屉 ---------- */

    function ensureDrawer() {
      if (drawerLayer) return;
      drawerLayer = document.createElement('div');
      drawerLayer.className = 'drawer-layer';
      drawerLayer.hidden = true;
      drawerLayer.innerHTML = [
        '<div class="drawer-backdrop" data-drawer-close></div>',
        '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabindex="-1"></aside>'
      ].join('');
      document.body.appendChild(drawerLayer);
      drawerEl = drawerLayer.querySelector('.drawer');

      drawerLayer.addEventListener('click', function (event) {
        if (event.target.closest('[data-drawer-close]')) {
          closeDrawer();
          return;
        }
        var actionEl = event.target.closest('[data-action]');
        if (!actionEl || !drawerLayer.contains(actionEl)) return;
        handleDrawerAction(actionEl);
      });
      drawerEl.addEventListener('change', function (event) {
        if (event.target.matches('[data-role="drawer-status"]')) {
          var job = findJob(ui.drawerId);
          if (!job) return;
          var next = event.target.value;
          if (next === job.status) return;
          requestStatusChange(job, next);
        }
      });
      document.addEventListener('keydown', handleDrawerKeydown);
    }

    function openDrawer(id, trigger, silent) {
      ensureDrawer();
      var job = findJob(id);
      if (!job) {
        closeDrawer();
        return;
      }
      if (!silent) lastFocused = trigger || document.activeElement;
      ui.drawerId = id;
      drawerLayer.hidden = false;
      document.body.classList.add('drawer-open');
      renderDrawer();
      if (!silent) {
        var close = drawerEl.querySelector('[data-action="close-drawer"]');
        if (close) close.focus();
      }
    }

    function closeDrawer() {
      if (!drawerLayer) return;
      drawerLayer.hidden = true;
      document.body.classList.remove('drawer-open');
      ui.drawerId = null;
      if (location.search.indexOf('job=') !== -1) {
        try {
          history.replaceState(null, '', location.pathname);
        } catch (error) {
          /* 忽略无法修改地址栏的环境 */
        }
      }
      if (lastFocused && document.contains(lastFocused)) {
        lastFocused.focus({ preventScroll: true });
      }
    }

    function renderDrawer(preserveInput) {
      if (!drawerEl || !ui.drawerId) return;
      var job = findJob(ui.drawerId);
      if (!job) {
        closeDrawer();
        return;
      }
      if (preserveInput) {
        var active = document.activeElement;
        if (active && drawerEl.contains(active) && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) {
          var badges = drawerEl.querySelector('.drawer-badges');
          if (badges) badges.innerHTML = jobStatusBadges(job);
          var statusSelect = drawerEl.querySelector('[data-role="drawer-status"]');
          if (statusSelect) statusSelect.value = job.status;
          return;
        }
      }
      drawerScroll = drawerEl.scrollTop;
      drawerEl.innerHTML = drawerHTML(job);
      drawerEl.scrollTop = drawerScroll;
    }

    function infoItem(label, value) {
      return '<div class="info-item"><dt>' + esc(label) + '</dt><dd>' + value + '</dd></div>';
    }

    function drawerHTML(job) {
      var statusChoices = STATUS_ORDER.filter(function (key) {
        return key !== 'expired' || job.status === 'applied' || job.status === 'expired';
      }).map(function (key) {
        return [key, STATUS_LABELS[key]];
      });

      var roundList = sortedRounds(job);
      var allRoundsFailed = roundList.length > 0 &&
        roundList.every(function (round) { return round.result === 'failed'; }) &&
        !roundList.some(function (round) { return round.status === 'scheduled' || round.status === 'rescheduled'; });
      var roundsHTML = roundList.length
        ? roundList.map(function (round) {
            var details = [];
            if (round.questions) details.push('<p class="round-detail-text"><strong>面试问题</strong><br>' + esc(round.questions).replace(/\n/g, '<br>') + '</p>');
            if (round.review) details.push('<p class="round-detail-text"><strong>复盘</strong><br>' + esc(round.review).replace(/\n/g, '<br>') + '</p>');
            return [
              '<article class="round-item">',
              '  <div class="round-top">',
              '    <span class="round-name">第 ' + round.seq + ' 轮 · ' + esc(round.name) + '</span>',
              '    <span class="round-badges">' + roundStatusBadge(round) + (round.status === 'done' ? roundResultBadge(round.result) : '') + '</span>',
              '    <span class="round-actions">',
              '      <button class="link-action" type="button" data-action="edit-round" data-round-id="' + esc(round.id) + '">编辑</button>',
              '      <button class="link-action danger" type="button" data-action="delete-round" data-round-id="' + esc(round.id) + '">删除</button>',
              '    </span>',
              '  </div>',
              '  <p class="round-meta">' + esc(fmtFullDT(round.scheduledAt)) + ' · ' + esc(ROUND_MODE_LABELS[round.mode]) +
                (round.durationMin ? ' · ' + round.durationMin + ' 分钟' : '') +
                (round.place ? ' · ' + esc(round.place) : '') + '</p>',
              '  <p class="round-meta">' + (round.interviewers ? '面试官：' + esc(round.interviewers) : '未填写面试官') +
                (round.score ? ' · 自评分：' + round.score + '/5' : '') + '</p>',
              details.length
                ? '<details class="round-detail"><summary>问题与复盘</summary>' + details.join('') + '</details>'
                : '',
              '</article>'
            ].join('');
          }).join('')
        : '<p class="drawer-empty">还没有面试记录。添加第一轮面试后，岗位会自动进入“面试中”。</p>';

      var events = job.timeline.slice().sort(function (a, b) {
        return timeValue(b.at, 0) - timeValue(a.at, 0);
      });
      var timelineOpen = ui.timelineOpen.has(job.id);
      var shownEvents = timelineOpen ? events : events.slice(0, 5);
      var timelineHTML = shownEvents.length
        ? shownEvents.map(function (event) {
            return [
              '<li class="tl-item ' + eventClass(event.type) + '">',
              '  <span class="tl-date num">' + esc(fmtShortDT(event.at)) + '</span>',
              '  <span class="tl-body">',
              '    <span class="tl-text">' + esc(event.text) + '</span>',
              '    <span class="tl-meta">' + esc(eventTypeLabel(event.type)) +
                (event.source === 'system' ? ' · <span class="source-tag">系统</span>' : '') + '</span>',
              '  </span>',
              event.type === 'followup'
                ? '<button class="link-action danger tl-delete" type="button" data-action="delete-followup" data-event-id="' + esc(event.id) + '">删除</button>'
                : '',
              '</li>'
            ].join('');
          }).join('')
        : '<li class="drawer-empty">还没有时间线记录。</li>';

      var followUp = job.followUpAt
        ? esc(fmtFullDT(job.followUpAt)) + (job.followUpNote ? '<br><span class="muted-text">' + esc(job.followUpNote) + '</span>' : '')
        : '<span class="muted-text">未安排</span>';

      var contact = job.contact && (job.contact.name || job.contact.info)
        ? [
            esc(job.contact.name || '未填写姓名'),
            job.contact.role ? '<span class="muted-text">' + esc(job.contact.role) + '</span>' : '',
            job.contact.info ? '<br><span class="muted-text">' + esc(job.contact.info) + '</span>' : ''
          ].join(' ')
        : '<span class="muted-text">还没有填写联系人</span>';

      var url = job.url && /^https?:\/\//i.test(job.url)
        ? '<a href="' + esc(job.url) + '" target="_blank" rel="noopener noreferrer">打开岗位链接</a>'
        : (job.url ? esc(job.url) + ' <span class="muted-text">（链接格式不支持打开）</span>' : '<span class="muted-text">未填写</span>');

      var statusControl = [
        '<label class="drawer-status">',
        '  <span class="sr-only">修改岗位状态</span>',
        '  <select class="input input--compact" data-role="drawer-status" aria-label="修改岗位状态">',
        statusChoices.map(function (choice) {
          return '<option value="' + choice[0] + '"' + (choice[0] === job.status ? ' selected' : '') + '>' + esc(choice[1]) + '</option>';
        }).join(''),
        '  </select>',
        '</label>'
      ].join('');

      var outcomeRow = job.status === 'closed'
        ? infoItem('结果', outcomeBadge(job.outcome) + ' <button class="link-action" type="button" data-action="edit-outcome">修改</button>')
        : '';
      var expiryRow = job.status === 'applied'
        ? infoItem('失效时间', esc(fmtFullDT(job.expireAt)) + ' <span class="muted-text">（' + esc(expiryText(job)) + '）</span>')
        : '';
      var expiredRow = job.status === 'expired' && job.expiredAt
        ? infoItem('失效于', esc(fmtFullDT(job.expiredAt)))
        : '';

      return [
        '<div class="drawer-head">',
        '  <div class="drawer-head-main">',
        '    <p class="drawer-eyebrow">' + esc(job.company || '未填写公司') + '</p>',
        '    <h2 class="drawer-title" id="drawer-title">' + esc(job.title || '未填写职位') + '</h2>',
        '    <div class="drawer-badges">' + jobStatusBadges(job) + '</div>',
        '  </div>',
        '  <button class="btn btn-quiet btn-small drawer-close" type="button" data-action="close-drawer"><span class="drawer-close-wide">关闭</span><span class="drawer-close-narrow">返回</span></button>',
        '</div>',
        '<div class="drawer-body">',

        '  <section class="drawer-section" aria-labelledby="drawer-basic">',
        '    <div class="drawer-section-head"><h3 class="drawer-section-title" id="drawer-basic">基本信息</h3>' + statusControl + '</div>',
        '    <dl class="info-grid">',
        infoItem('工作地点', esc(job.location || '未填写')),
        infoItem('薪资范围', esc(job.salary || '未填写')),
        infoItem('投递日期', esc(fmtDate(job.appliedAt))),
        infoItem('更新时间', esc(fmtDate(job.updatedAt))),
        infoItem('岗位来源', esc(job.source || '未填写')),
        infoItem('下一项安排', arrangementHTML(job)),
        expiryRow,
        expiredRow,
        outcomeRow,
        infoItem('下次跟进', followUp),
        infoItem('联系人', contact),
        infoItem('岗位链接', url),
        '    </dl>',
        '    <div class="drawer-inline-actions">',
        '      <button class="btn btn-quiet btn-small" type="button" data-action="edit-job" data-id="' + esc(job.id) + '">编辑岗位</button>',
        job.status !== 'closed'
          ? '      <button class="btn btn-quiet btn-small" type="button" data-action="set-followup" data-id="' + esc(job.id) + '">' + (job.followUpAt ? '修改下次跟进' : '设置下次跟进') + '</button>'
          : '',
        '    </div>',
        '  </section>',

        '  <section class="drawer-section" aria-labelledby="drawer-jd">',
        '    <div class="drawer-section-head"><h3 class="drawer-section-title" id="drawer-jd">岗位描述</h3>',
        job.description
          ? '      <button class="link-action" type="button" data-action="toggle-jd">' + (ui.jdOpen.has(job.id) ? '收起' : '展开') + '</button>'
          : '',
        '    </div>',
        job.description
          ? '    <p class="jd-text' + (ui.jdOpen.has(job.id) ? ' is-open' : '') + '">' + esc(job.description) + '</p>'
          : '    <p class="drawer-empty">还没有填写岗位描述。</p>',
        '  </section>',

        '  <section class="drawer-section" aria-labelledby="drawer-rounds">',
        '    <div class="drawer-section-head"><h3 class="drawer-section-title" id="drawer-rounds">面试轮次</h3>',
        '      <button class="btn btn-quiet btn-small" type="button" data-action="add-round">添加面试轮次</button>',
        '    </div>',
        roundsHTML,
        allRoundsFailed && job.status !== 'closed'
          ? '    <div class="round-alert"><span>所有面试已出结果。</span><button class="link-action" type="button" data-action="close-job">标记岗位为已结束</button></div>'
          : '',
        '  </section>',

        '  <section class="drawer-section" aria-labelledby="drawer-timeline">',
        '    <div class="drawer-section-head"><h3 class="drawer-section-title" id="drawer-timeline">时间线</h3>',
        job.status !== 'closed'
          ? '      <button class="btn btn-quiet btn-small" type="button" data-action="add-followup">记录跟进</button>'
          : '',
        '    </div>',
        '    <ol class="tl-list">' + timelineHTML + '</ol>',
        events.length > 5
          ? '    <button class="link-action" type="button" data-action="toggle-timeline">' + (timelineOpen ? '收起时间线' : '展开全部（共 ' + events.length + ' 条）') + '</button>'
          : '',
        '  </section>',

        '  <section class="drawer-section" aria-labelledby="drawer-notes-title">',
        '    <div class="drawer-section-head"><h3 class="drawer-section-title" id="drawer-notes-title">我的备注</h3></div>',
        '    <textarea class="input textarea" id="drawer-notes" aria-label="我的备注" rows="4" maxlength="1000" placeholder="准备重点、面试反馈、需要确认的事">' + esc(job.notes) + '</textarea>',
        '    <div class="drawer-inline-actions"><button class="btn btn-quiet btn-small" type="button" data-action="save-notes">保存备注</button></div>',
        '  </section>',

        '  <section class="drawer-actions">',
        '    <button class="btn btn-quiet btn-small" type="button" data-action="copy-job">复制岗位信息</button>',
        '    <button class="btn btn-danger btn-small" type="button" data-action="delete-job" data-id="' + esc(job.id) + '">删除岗位</button>',
        '  </section>',
        '</div>'
      ].join('');
    }

    function handleDrawerAction(actionEl) {
      var action = actionEl.dataset.action;
      var job = findJob(ui.drawerId);
      if (!job) return;

      if (action === 'close-drawer') {
        closeDrawer();
        return;
      }

      if (action === 'toggle-jd') {
        if (ui.jdOpen.has(job.id)) ui.jdOpen.delete(job.id);
        else ui.jdOpen.add(job.id);
        renderDrawer();
        var jdButton = drawerEl.querySelector('[data-action="toggle-jd"]');
        if (jdButton) jdButton.focus();
        return;
      }

      if (action === 'toggle-timeline') {
        if (ui.timelineOpen.has(job.id)) ui.timelineOpen.delete(job.id);
        else ui.timelineOpen.add(job.id);
        renderDrawer();
        var tlButton = drawerEl.querySelector('[data-action="toggle-timeline"]');
        if (tlButton) tlButton.focus();
        return;
      }

      if (action === 'edit-job') {
        openJobEditor(job);
        return;
      }

      if (action === 'delete-job') {
        confirmDeleteJob(job);
        return;
      }

      if (action === 'close-job') {
        requestStatusChange(job, 'closed');
        return;
      }

      if (action === 'edit-outcome') {
        openOutcomeEditDialog(job);
        return;
      }

      if (action === 'add-round') {
        openRoundEditor(job, null);
        return;
      }

      if (action === 'edit-round') {
        var round = job.rounds.find(function (item) { return item.id === actionEl.dataset.roundId; });
        if (round) openRoundEditor(job, round);
        return;
      }

      if (action === 'delete-round') {
        confirmDeleteRound(job, actionEl.dataset.roundId);
        return;
      }

      if (action === 'add-followup') {
        openFollowUpDialog(job);
        return;
      }

      if (action === 'set-followup') {
        openFollowUpScheduleDialog(job);
        return;
      }

      if (action === 'save-notes') {
        var notes = document.getElementById('drawer-notes');
        if (!notes) return;
        var snapshot = Data.snapshotJob(job.id);
        Data.updateNotes(job.id, notes.value);
        paintAll();
        renderDrawer();
        toast('备注已保存', {
          action: {
            label: '撤销',
            onClick: function () {
              Data.restoreJob(snapshot);
              paintAll();
              renderDrawer();
            }
          }
        });
        return;
      }

      if (action === 'delete-followup') {
        var eventId = actionEl.dataset.eventId;
        var snapshotFollowup = Data.snapshotJob(job.id);
        openConfirmDialog({
          title: '删除这条跟进记录？',
          message: '只会删除这条手动跟进记录，不影响岗位其他信息。',
          confirmLabel: '删除记录',
          onConfirm: function () {
            Data.deleteTimelineEvent(job.id, eventId);
            paintAll();
            renderDrawer();
          },
          afterClose: function () {
            toast('跟进记录已删除', {
              action: {
                label: '撤销',
                onClick: function () {
                  Data.restoreJob(snapshotFollowup);
                  paintAll();
                  renderDrawer();
                }
              }
            });
          }
        });
        return;
      }

      if (action === 'copy-job') {
        copyJob(job);
      }
    }

    function handleDrawerKeydown(event) {
      if (!drawerLayer || drawerLayer.hidden) return;
      if (isDialogOpen()) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        closeDrawer();
        return;
      }
      if (event.key !== 'Tab') return;
      var focusables = Array.prototype.slice.call(drawerEl.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
      )).filter(function (element) {
        return element.offsetParent !== null;
      });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    /* ---------- 状态变更 ---------- */

    function applyStatusChange(job, nextStatus, outcome) {
      var snapshot = Data.snapshotJob(job.id);
      var updated = Data.changeJobStatus(job.id, nextStatus, { outcome: outcome });
      if (!updated) {
        toast('无法移动到“' + STATUS_LABELS[nextStatus] + '”');
        renderDrawer();
        return;
      }
      paintAll();
      renderDrawer();
      toast('状态已改为“' + STATUS_LABELS[nextStatus] + '”', {
        action: {
          label: '撤销',
          onClick: function () {
            Data.restoreJob(snapshot);
            paintAll();
            renderDrawer();
          }
        }
      });
    }

    function requestStatusChange(job, nextStatus) {
      if (job.status === nextStatus) return;
      if (nextStatus === 'expired' && job.status !== 'applied') {
        toast('只有“投递中”的岗位可以手动标记为已失效');
        renderDrawer();
        return;
      }

      if (nextStatus === 'closed') {
        var pendingRounds = job.rounds.filter(function (round) { return round.status === 'scheduled'; }).length;
        openOutcomeDialog(job, pendingRounds, function (outcome) {
          applyStatusChange(job, 'closed', outcome);
        });
        renderDrawer();
        return;
      }

      if (job.status === 'closed') {
        openConfirmDialog({
          title: '改回“' + STATUS_LABELS[nextStatus] + '”？',
          message: '该岗位已记录结果“' + (outcomeLabel(job.outcome) || '未填写') + '”。改回其他状态会清除结果，继续？',
          confirmLabel: '继续修改',
          onConfirm: function () {
            applyStatusChange(job, nextStatus);
          },
          afterClose: function () {
            renderDrawer();
          }
        });
        renderDrawer();
        return;
      }

      applyStatusChange(job, nextStatus);
    }

    function openOutcomeEditDialog(job) {
      var snapshot = Data.snapshotJob(job.id);
      openFormDialog({
        title: '修改结束结果',
        submitLabel: '保存结果',
        body: [
          selectField('结果', 'outcome', job.outcome || '', OUTCOME_OPTIONS.slice(1)),
          '<p class="form-hint">结果会同步更新岗位徽标、首页和统计。</p>'
        ].join(''),
        onSubmit: function (formData, form) {
          var outcome = formData.get('outcome');
          if (!outcome) {
            setFieldError(form, 'outcome', '请选择结果');
            return false;
          }
          Data.updateJob(job.id, { outcome: outcome });
          return true;
        },
        afterClose: function () {
          paintAll();
          renderDrawer();
          toast('结束结果已更新', {
            action: {
              label: '撤销',
              onClick: function () {
                Data.restoreJob(snapshot);
                paintAll();
                renderDrawer();
              }
            }
          });
        }
      });
    }

    function openOutcomeDialog(job, pendingRounds, callback) {
      openFormDialog({
        title: '标记为已结束',
        submitLabel: '保存结果',
        body: [
          selectField('结果', 'outcome', '', OUTCOME_OPTIONS.slice(1), { hint: '必须选择结果后才能保存' }),
          pendingRounds
            ? checkboxField('我确认结束流程（仍有 ' + pendingRounds + ' 轮待进行）', 'confirmEnd', false)
            : '',
          '<p class="form-hint">保存后岗位状态会变为“已结束”，结果会显示在列表、看板和首页。</p>'
        ].join(''),
        onSubmit: function (formData, form) {
          var outcome = formData.get('outcome');
          if (!outcome) {
            setFieldError(form, 'outcome', '请选择结果');
            return false;
          }
          if (pendingRounds && formData.get('confirmEnd') !== 'on') {
            setFieldError(form, 'confirmEnd', '请确认结束仍有待进行轮次的流程');
            return false;
          }
          callback(outcome);
          return true;
        }
      });
    }

    /* ---------- 岗位表单 ---------- */

    function openJobEditor(job) {
      var editing = Boolean(job);
      var snapshot = editing ? Data.snapshotJob(job.id) : null;
      var saveInfo = null;

      openFormDialog({
        title: editing ? '编辑岗位' : '添加岗位',
        submitLabel: editing ? '保存修改' : '添加岗位',
        body: jobFormBody(job),
        onMount: mountJobForm,
        onSubmit: function (formData, form) {
          var input = readJobForm(formData);
          if (!validateJobForm(form, input)) return false;
          if (editing && job.status === 'closed' && input.status !== 'closed' &&
              !window.confirm('该岗位已记录结束结果，改回其他状态会清除结果。继续？')) {
            return false;
          }

          if (editing) {
            var updated = Data.updateJob(job.id, input);
            if (!updated) {
              setFieldError(form, 'company', '岗位不存在，请刷新页面后重试');
              return false;
            }
            if (input.roundAt) {
              Data.addRound(job.id, {
                name: input.roundName || '一面',
                scheduledAt: input.roundAt,
                mode: input.roundMode,
                status: input.roundStatus,
                result: 'pending'
              });
            }
            var editExpiry = Data.runExpiryCheck();
            addBatch(editExpiry);
            saveInfo = {
              type: 'edit',
              id: job.id,
              snapshot: snapshot,
              expired: editExpiry.some(function (item) { return item.id === job.id; })
            };
            ui.drawerId = job.id;
          } else {
            var created = Data.addJob(input);
            if (input.roundAt) {
              Data.addRound(created.id, {
                name: input.roundName || '一面',
                scheduledAt: input.roundAt,
                mode: input.roundMode,
                status: input.roundStatus,
                result: 'pending'
              });
            }
            var addExpiry = Data.runExpiryCheck();
            addBatch(addExpiry);
            saveInfo = {
              type: 'add',
              id: created.id,
              expired: addExpiry.some(function (item) { return item.id === created.id; }),
              autoInterview: input.roundAt && Data.getState().jobs.some(function (item) {
                return item.id === created.id && item.status === 'interviewing';
              })
            };
            if (!saveInfo.expired) ui.drawerId = created.id;
          }
          ui.query = '';
          ui.statuses.clear();
          ui.sort = 'updated';
          return true;
        },
        afterClose: function () {
          render();
          if (!saveInfo) return;
          if (saveInfo.expired) {
            toast('投递日期距今已超过 3 个自然日，已标记为已失效', {
              action: {
                label: '撤销',
                onClick: function () {
                  Data.restoreExpired([saveInfo.id]);
                  ui.batch = ui.batch.filter(function (id) { return id !== saveInfo.id; });
                  paintAll();
                  renderDrawer();
                }
              }
            });
            return;
          }
          if (saveInfo.type === 'add') {
            toast(saveInfo.autoInterview ? '岗位已添加，并自动进入面试中' : '岗位已添加', {
              action: {
                label: '撤销',
                onClick: function () {
                  Data.deleteJob(saveInfo.id);
                  closeDrawer();
                  paintAll();
                }
              }
            });
          } else {
            toast('岗位已保存', {
              action: {
                label: '撤销',
                onClick: function () {
                  Data.restoreJob(saveInfo.snapshot);
                  paintAll();
                  renderDrawer();
                }
              }
            });
          }
        }
      });
    }

    function mountJobForm(form) {
      var status = form.querySelector('[name="status"]');
      var outcome = form.querySelector('[name="outcome"]');
      if (!status || !outcome) return;
      function syncOutcome() {
        var closed = status.value === 'closed';
        outcome.disabled = !closed;
        if (!closed) outcome.value = '';
        ['followUpAt', 'followUpNote'].forEach(function (name) {
          var field = form.querySelector('[name="' + name + '"]');
          if (field) field.disabled = closed;
        });
      }
      status.addEventListener('change', syncOutcome);
      syncOutcome();
    }

    function validateJobForm(form, input) {
      if (!input.company) {
        setFieldError(form, 'company', '请填写公司名称');
        return false;
      }
      if (!input.title) {
        setFieldError(form, 'title', '请填写职位名称');
        return false;
      }
      if (!input.appliedAt) {
        setFieldError(form, 'appliedAt', '请选择投递日期');
        return false;
      }
      if (input.appliedAt > Data.today()) {
        setFieldError(form, 'appliedAt', '投递日期不能晚于今天');
        return false;
      }
      if (input.url && !/^https?:\/\/.+/i.test(input.url)) {
        setFieldError(form, 'url', '岗位链接必须以 http:// 或 https:// 开头');
        return false;
      }
      if (input.status === 'closed' && !input.outcome) {
        setFieldError(form, 'outcome', '状态为已结束时，请选择结果');
        return false;
      }
      if (input.roundAt && !input.roundName.trim()) {
        setFieldError(form, 'roundName', '请填写第一轮面试的名称');
        return false;
      }
      return true;
    }

    function jobFormBody(job) {
      job = job || {};
      var editing = Boolean(job.id);
      var status = job.status || 'applied';
      var statusChoices = STATUS_ORDER.filter(function (key) {
        return key !== 'expired' || status === 'expired';
      }).map(function (key) {
        return [key, STATUS_LABELS[key]];
      });
      var roundSection = editing ? '' : [
        '<div class="form-section">',
        '  <div class="form-section-head"><h3 class="form-section-title">第一轮面试（可选）</h3><span class="form-hint">填写时间后才会创建轮次</span></div>',
        '  <div class="form-grid">',
        inputField('轮次名称', 'roundName', '一面', { maxlength: 20, placeholder: '例如：一面' }),
        inputField('时间', 'roundAt', '', { type: 'datetime-local' }),
        selectField('形式', 'roundMode', 'video', ROUND_MODE_OPTIONS),
        selectField('轮次状态', 'roundStatus', 'scheduled', ROUND_STATUS_OPTIONS.slice(0, 2)),
        '  </div>',
        '  <p class="form-hint">如果有时间，保存岗位时会同步创建轮次；为投递中 / 待跟进的岗位创建后会自动进入面试中。</p>',
        '</div>'
      ].join('');

      return [
        '<div class="form-grid">',
        inputField('公司名称', 'company', job.company, { required: true, maxlength: 40, placeholder: '例如：星澜智能' }),
        inputField('职位名称', 'title', job.title, { required: true, maxlength: 60, placeholder: '例如：AI Agent 应用工程师' }),
        inputField('工作地点', 'location', job.location, { maxlength: 30, placeholder: '例如：上海徐汇' }),
        inputField('薪资范围', 'salary', job.salary, { maxlength: 20, placeholder: '例如：25–40K' }),
        selectField('求职状态', 'status', status, statusChoices),
        inputField('投递日期', 'appliedAt', job.appliedAt || Data.today(), { type: 'date', required: true, max: Data.today() }),
        selectField('岗位来源', 'source', job.source || '', SOURCE_OPTIONS),
        selectField('结果（仅已结束）', 'outcome', job.outcome || '', OUTCOME_OPTIONS, {
          hint: '状态改为“已结束”时必填'
        }),
        inputField('联系人姓名', 'contactName', job.contact && job.contact.name, { maxlength: 20, placeholder: '例如：王老师' }),
        inputField('联系人角色', 'contactRole', job.contact && job.contact.role, { maxlength: 20, placeholder: '例如：HR' }),
        inputField('联系方式', 'contactInfo', job.contact && job.contact.info, { maxlength: 40, placeholder: '只作文本保存，不做拨号' }),
        inputField('岗位链接', 'url', job.url, { type: 'url', placeholder: 'https://…' }),
        inputField('下次跟进时间', 'followUpAt', dateTimeLocalValue(job.followUpAt), { type: 'datetime-local' }),
        inputField('下次跟进备注', 'followUpNote', job.followUpNote, { maxlength: 200, placeholder: '例如：回复面试时间' }),
        ' </div>',
        textareaField('岗位描述摘要 / JD 原文', 'description', job.description, {
          rows: 3,
          maxlength: 5000,
          placeholder: '负责哪些场景、工具与评测？'
        }),
        textareaField('我的备注', 'notes', job.notes, {
          rows: 3,
          maxlength: 1000,
          placeholder: '准备重点、联系人、需要确认的事'
        }),
        roundSection,
        '<p class="form-hint">投递日期起 3 个自然日内无进展会自动失效；编辑公司、备注等不会重置计时。</p>'
      ].join('');
    }

    function readJobForm(formData) {
      var status = formData.get('status') || 'applied';
      return {
        company: formData.get('company'),
        title: formData.get('title'),
        location: formData.get('location'),
        salary: formData.get('salary'),
        status: status,
        appliedAt: formData.get('appliedAt'),
        source: formData.get('source'),
        contact: {
          name: formData.get('contactName'),
          role: formData.get('contactRole'),
          info: formData.get('contactInfo')
        },
        url: formData.get('url'),
        followUpAt: formData.get('followUpAt'),
        followUpNote: formData.get('followUpNote'),
        description: formData.get('description'),
        notes: formData.get('notes'),
        outcome: status === 'closed' ? formData.get('outcome') : null,
        roundName: formData.get('roundName') || '',
        roundAt: formData.get('roundAt') || '',
        roundMode: formData.get('roundMode') || 'video',
        roundStatus: formData.get('roundStatus') || 'scheduled'
      };
    }

    /* ---------- 面试轮次表单 ---------- */

    function openRoundEditor(job, round) {
      var editing = Boolean(round);
      var snapshot = Data.snapshotJob(job.id);
      var saveInfo = null;
      var maxSeq = job.rounds.reduce(function (max, item) {
        return Math.max(max, Number(item.seq) || 0);
      }, 0);
      var defaultName = '第 ' + (maxSeq + 1) + ' 面';

      openFormDialog({
        title: editing ? '编辑面试轮次' : '添加面试轮次',
        submitLabel: editing ? '保存轮次' : '添加轮次',
        body: roundFormBody(job, round, defaultName),
        onMount: function (form) { mountRoundForm(form, job); },
        onSubmit: function (formData, form) {
          var input = readRoundForm(formData);
          if (!input.name) {
            setFieldError(form, 'name', '请填写轮次名称');
            return false;
          }
          if (!input.scheduledAt) {
            setFieldError(form, 'scheduledAt', '请选择面试时间');
            return false;
          }
          if (input.durationMin != null && (input.durationMin < 15 || input.durationMin > 480)) {
            setFieldError(form, 'durationMin', '时长需在 15–480 分钟之间');
            return false;
          }
          if (editing) {
            Data.updateRound(job.id, round.id, input);
            saveInfo = { autoStatus: false };
          } else {
            var result = Data.addRound(job.id, input);
            saveInfo = { autoStatus: result ? result.autoStatus : false };
          }
          ui.drawerId = job.id;
          return true;
        },
        afterClose: function () {
          render();
          var current = findJob(job.id);
          var allFailed = current && current.rounds.length &&
            current.rounds.every(function (item) { return item.result === 'failed'; }) &&
            !current.rounds.some(function (item) { return item.status === 'scheduled' || item.status === 'rescheduled'; });
          var message = saveInfo && saveInfo.autoStatus
            ? '岗位已自动进入面试中'
            : (editing ? '面试轮次已保存' : '面试轮次已添加');
          if (allFailed) message += '；所有面试已出结果，可标记岗位为已结束';
          toast(message, {
            action: {
              label: '撤销',
              onClick: function () {
                Data.restoreJob(snapshot);
                paintAll();
                renderDrawer();
              }
            }
          });
        }
      });
    }

    function mountRoundForm(form, job) {
      var status = form.querySelector('[name="status"]');
      var result = form.querySelector('[name="result"]');
      var scheduledAt = form.querySelector('[name="scheduledAt"]');
      var warning = form.querySelector('[data-round-warning]');
      if (!status || !result) return;
      function syncResult() {
        var done = status.value === 'done';
        result.disabled = !done;
        if (!done) result.value = status.value === 'cancelled' || status.value === 'rescheduled' ? 'na' : 'pending';
      }
      function syncDateWarning() {
        if (!warning || !scheduledAt || !job.appliedAt) return;
        var chosen = scheduledAt.value ? scheduledAt.value.slice(0, 10) : '';
        if (chosen && chosen < job.appliedAt) {
          warning.hidden = false;
          warning.textContent = '面试时间早于投递日期（' + job.appliedAt + '），请确认是否符合实际。';
        } else {
          warning.hidden = true;
          warning.textContent = '';
        }
      }
      status.addEventListener('change', syncResult);
      if (scheduledAt) {
        scheduledAt.addEventListener('input', syncDateWarning);
        scheduledAt.addEventListener('change', syncDateWarning);
      }
      syncResult();
      syncDateWarning();
    }

    function roundFormBody(job, round, defaultName) {
      round = round || {};
      var status = round.status || 'scheduled';
      var result = round.result || 'pending';
      var scheduledAt = round.scheduledAt ? dateTimeLocalValue(round.scheduledAt) : nextHourValue();
      var score = round.score == null ? '' : String(round.score);
      return [
        '<div class="form-grid">',
        inputField('轮次名称', 'name', round.name || defaultName, { required: true, maxlength: 20, placeholder: '一面 / 二面 / HR 面' }),
        selectField('形式', 'mode', round.mode || 'video', ROUND_MODE_OPTIONS),
        inputField('时间', 'scheduledAt', scheduledAt, { type: 'datetime-local', required: true }),
        inputField('时长（分钟）', 'durationMin', round.durationMin == null ? '' : round.durationMin, { type: 'number', min: 15, max: 480, step: 5, placeholder: '15–480' }),
        selectField('轮次状态', 'status', status, ROUND_STATUS_OPTIONS),
        selectField('结果', 'result', result, ROUND_RESULT_OPTIONS, { hint: '只有已完成轮次可选通过 / 未通过' }),
        selectField('自评分', 'score', score, [['', '未评分'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']]),
        inputField('面试官', 'interviewers', round.interviewers, { maxlength: 60, placeholder: '多人用逗号分隔' }),
        inputField('地点或会议链接', 'place', round.place, { maxlength: 200, placeholder: '飞书会议 / 公司会议室' }),
        ' </div>',
        textareaField('面试问题（一行一题）', 'questions', round.questions, {
          rows: 4,
          maxlength: 1000,
          placeholder: '1. 介绍一下你负责的最复杂项目\n2. 如何做首屏性能优化'
        }),
        textareaField('复盘', 'review', round.review, {
          rows: 4,
          maxlength: 1000,
          placeholder: '聊了什么、答得如何、下次怎么改进'
        }),
        '<p class="form-warning" data-round-warning hidden></p>',
        '<p class="form-hint">轮次时间早于投递日期时仍可保存，但请在详情里核对。</p>'
      ].join('');
    }

    function readRoundForm(formData) {
      var status = formData.get('status') || 'scheduled';
      var result = status === 'done' ? (formData.get('result') || 'pending') : 'pending';
      if (status === 'cancelled' || status === 'rescheduled') result = 'na';
      var score = formData.get('score');
      return {
        name: formData.get('name'),
        mode: formData.get('mode'),
        scheduledAt: formData.get('scheduledAt'),
        durationMin: formData.get('durationMin') === '' ? null : Number(formData.get('durationMin')),
        place: formData.get('place'),
        interviewers: formData.get('interviewers'),
        status: status,
        result: result,
        score: score === '' ? null : Number(score),
        questions: formData.get('questions'),
        review: formData.get('review')
      };
    }

    /* ---------- 跟进表单 ---------- */

    function openFollowUpDialog(job) {
      if (job.status === 'closed') return;
      var snapshot = Data.snapshotJob(job.id);
      var canMarkPending = job.status !== 'pending' && job.status !== 'closed';
      openFormDialog({
        title: '记录跟进',
        submitLabel: '保存跟进',
        body: [
          textareaField('本次跟进内容', 'content', '', {
            required: true,
            rows: 3,
            maxlength: 500,
            placeholder: '例如：已发感谢邮件，等二面通知'
          }),
          '<div class="form-grid">',
          inputField('跟进时间', 'at', dateTimeLocalValue(Data.nowISO()), { type: 'datetime-local' }),
          inputField('下次跟进时间', 'nextAt', dateTimeLocalValue(job.followUpAt), { type: 'datetime-local' }),
          inputField('下次跟进备注', 'nextNote', job.followUpNote, { maxlength: 200, placeholder: '下次要确认什么' }),
          ' </div>',
          canMarkPending
            ? checkboxField('同时把岗位状态改为待跟进', 'markPending', job.status === 'applied' || job.status === 'expired' ? true : false)
            : '',
          '<p class="form-hint">下次跟进时间留空会清除当前提醒；跟进记录会写入时间线。</p>'
        ].join(''),
        onSubmit: function (formData, form) {
          var content = formData.get('content');
          if (!content || !content.trim()) {
            setFieldError(form, 'content', '请填写本次跟进内容');
            return false;
          }
          Data.addFollowUp(job.id, {
            content: content,
            at: formData.get('at'),
            nextAt: formData.get('nextAt'),
            nextNote: formData.get('nextNote'),
            markPending: formData.get('markPending') === 'on'
          });
          return true;
        },
        afterClose: function () {
          paintAll();
          renderDrawer();
          toast('跟进已记录', {
            action: {
              label: '撤销',
              onClick: function () {
                Data.restoreJob(snapshot);
                paintAll();
                renderDrawer();
              }
            }
          });
        }
      });
    }

    function openFollowUpScheduleDialog(job) {
      if (job.status === 'closed') return;
      openFormDialog({
        title: '设置下次跟进',
        submitLabel: '保存',
        body: [
          inputField('下次跟进时间', 'followUpAt', dateTimeLocalValue(job.followUpAt), { type: 'datetime-local' }),
          inputField('跟进备注', 'followUpNote', job.followUpNote, { maxlength: 200, placeholder: '例如：回复面试时间' }),
          '<p class="form-hint">留空时间会清除当前跟进提醒；不会改变岗位状态。</p>'
        ].join(''),
        onSubmit: function (formData) {
          Data.setFollowUp(job.id, {
            followUpAt: formData.get('followUpAt'),
            followUpNote: formData.get('followUpNote')
          });
          return true;
        },
        afterClose: function () {
          paintAll();
          renderDrawer();
          toast('下次跟进已更新');
        }
      });
    }

    /* ---------- 删除 ---------- */

    function confirmDeleteJob(job) {
      var snapshot = Data.snapshotJob(job.id);
      openConfirmDialog({
        title: '删除这个岗位？',
        message: '删除后，这个岗位的面试记录、跟进和时间线会一起消失。确认删除后 5 秒内仍可在提示中撤销。',
        confirmLabel: '删除岗位',
        onConfirm: function () {
          Data.deleteJob(job.id);
          if (ui.drawerId === job.id) closeDrawer();
          ui.focusAdd = true;
        },
        afterClose: function () {
          paintAll();
          toast('岗位已删除', {
            action: {
              label: '撤销',
              onClick: function () {
                Data.restoreJob(snapshot);
                paintAll();
              }
            }
          });
        }
      });
    }

    function confirmDeleteRound(job, roundId) {
      var round = job.rounds.find(function (item) { return item.id === roundId; });
      if (!round) return;
      var snapshot = Data.snapshotJob(job.id);
      openConfirmDialog({
        title: '删除这一轮面试？',
        message: '“' + round.name + '”的面试问题与复盘会一起删除。岗位状态不会变化。',
        confirmLabel: '删除轮次',
        onConfirm: function () {
          Data.deleteRound(job.id, roundId);
          paintAll();
          renderDrawer();
        },
        afterClose: function () {
          toast('面试轮次已删除', {
            action: {
              label: '撤销',
              onClick: function () {
                Data.restoreJob(snapshot);
                paintAll();
                renderDrawer();
              }
            }
          });
        }
      });
    }

    /* ---------- 复制 ---------- */

    function copyJob(job) {
      var lines = [
        job.company + ' · ' + job.title,
        [job.location, job.salary].filter(Boolean).join(' · '),
        '状态：' + STATUS_LABELS[job.status] + (job.outcome ? ' · ' + outcomeLabel(job.outcome) : ''),
        '投递日期：' + job.appliedAt,
        job.source ? '来源：' + job.source : '',
        job.contact && job.contact.name ? '联系人：' + [job.contact.name, job.contact.role, job.contact.info].filter(Boolean).join(' / ') : '',
        job.url ? '链接：' + job.url : '',
        '',
        '面试轮次：',
        sortedRounds(job).length
          ? sortedRounds(job).map(function (round) {
              return '- ' + round.name + ' ' + fmtShortDT(round.scheduledAt) + ' ' + ROUND_STATUS_LABELS[round.status] +
                (round.result !== 'pending' && round.result !== 'na' ? ' ' + ROUND_RESULT_LABELS[round.result] : '');
            }).join('\n')
          : '- 暂无',
        '',
        job.notes ? '备注：' + job.notes : ''
      ].filter(function (line) { return line !== null && line !== undefined; }).join('\n');

      function done() {
        toast('岗位信息已复制');
      }

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(lines).then(done).catch(fallbackCopy);
      } else {
        fallbackCopy();
      }

      function fallbackCopy() {
        var area = document.createElement('textarea');
        area.value = lines;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
          done();
        } catch (error) {
          toast('复制失败，请手动选择文本');
        }
        area.remove();
      }
    }

    /* ---------- 自动失效检查 ---------- */

    function checkExpiry(showToast) {
      var expired = Data.runExpiryCheck();
      if (!expired || !expired.length) return;
      addBatch(expired);
      paintAll();
      if (ui.drawerId) renderDrawer(true);
      if (showToast) {
        toast('有 ' + expired.length + ' 个岗位投递后 3 个自然日无进展，已标记为已失效');
      }
    }

    /* ---------- 事件绑定 ---------- */

    root.addEventListener('click', function (event) {
      var actionEl = event.target.closest('[data-action]');
      if (!actionEl || !root.contains(actionEl)) return;
      var action = actionEl.dataset.action;

      if (action === 'open-job') {
        openDrawer(actionEl.dataset.id, actionEl);
        return;
      }

      if (action === 'quick-preview') {
        var id = actionEl.dataset.id;
        var detail = document.getElementById(actionEl.getAttribute('aria-controls'));
        var expanded = actionEl.getAttribute('aria-expanded') === 'true';
        actionEl.setAttribute('aria-expanded', String(!expanded));
        actionEl.textContent = expanded ? '快速预览' : '收起预览';
        if (detail) detail.hidden = expanded;
        if (expanded) ui.expanded.delete(id);
        else ui.expanded.add(id);
        return;
      }

      if (action === 'filter-status') {
        var status = actionEl.dataset.status;
        if (status === 'all') {
          ui.statuses.clear();
        } else if (ui.statuses.has(status)) {
          ui.statuses.delete(status);
        } else {
          ui.statuses.add(status);
        }
        paintAll();
        return;
      }

      if (action === 'clear-filters') {
        ui.query = '';
        ui.statuses.clear();
        var search = document.getElementById('job-search');
        if (search) search.value = '';
        paintAll();
        if (search) search.focus();
        return;
      }

      if (action === 'set-view') {
        var view = actionEl.dataset.view;
        if (view !== 'list' && view !== 'board') return;
        ui.scroll[ui.view] = window.scrollY;
        ui.view = view;
        storeView(view);
        render();
        var target = root.querySelector('[data-action="set-view"][data-view="' + view + '"]');
        if (target) target.focus({ preventScroll: true });
        window.scrollTo(0, ui.scroll[view] || 0);
        return;
      }

      if (action === 'toggle-stats') {
        ui.statsOpen = !ui.statsOpen;
        paintStats(Data.getState());
        var statsToggle = document.getElementById('stats-toggle');
        if (statsToggle) statsToggle.focus();
        return;
      }

      if (action === 'toggle-column') {
        var column = actionEl.dataset.status;
        if (ui.collapsedColumns.has(column)) ui.collapsedColumns.delete(column);
        else ui.collapsedColumns.add(column);
        paintBoard(filteredJobs(Data.getState()), Data.getState());
        var header = root.querySelector('[data-action="toggle-column"][data-status="' + column + '"]');
        if (header) header.focus();
        return;
      }

      if (action === 'add-job') {
        openJobEditor(null);
        return;
      }

      if (action === 'edit-job') {
        var editJob = findJob(actionEl.dataset.id);
        if (editJob) openJobEditor(editJob);
        var editMenu = actionEl.closest('details');
        if (editMenu) editMenu.open = false;
        return;
      }

      if (action === 'delete-job') {
        var deleteJob = findJob(actionEl.dataset.id);
        if (deleteJob) confirmDeleteJob(deleteJob);
        var menu = actionEl.closest('details');
        if (menu) menu.open = false;
        return;
      }

      if (action === 'move-job') {
        var moveJob = findJob(actionEl.dataset.id);
        if (moveJob) requestStatusChange(moveJob, actionEl.dataset.status);
        var moveMenu = actionEl.closest('details');
        if (moveMenu) moveMenu.open = false;
        return;
      }

      if (action === 'undo-expiry') {
        var count = Data.restoreExpired(ui.batch.slice());
        ui.batch = [];
        paintAll();
        toast('已恢复 ' + count + ' 个岗位为投递中，并重新计时');
        return;
      }

      if (action === 'expiry-to-pending') {
        var pendingCount = Data.markExpiredAsPending(ui.batch.slice());
        ui.batch = [];
        paintAll();
        toast('已将 ' + pendingCount + ' 个岗位改为待跟进');
        return;
      }

      if (action === 'dismiss-expiry') {
        ui.batch = [];
        paintAll();
      }
    });

    root.addEventListener('click', function (event) {
      if (event.target.closest('[data-action]')) return;
      var row = event.target.closest('.job-record .job-row');
      if (!row) return;
      var record = row.closest('[data-job-id]');
      if (record) openDrawer(record.dataset.jobId, row);
    });

    root.addEventListener('input', function (event) {
      if (event.target.id !== 'job-search') return;
      ui.query = event.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(paintAll, 150);
    });

    root.addEventListener('change', function (event) {
      if (event.target.id !== 'job-sort') return;
      ui.sort = event.target.value;
      paintAll();
    });

    Data.subscribe(function (state, source) {
      if (source !== 'external') return;
      if (isDialogOpen()) return;
      paintAll();
      if (ui.drawerId) renderDrawer(true);
    });

    window.addEventListener('pageshow', function (event) {
      if (!event.persisted) return;
      checkExpiry(false);
      render();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') checkExpiry(true);
    });

    expiryTimer = setInterval(function () { checkExpiry(true); }, 60000);

    render();
  }

  /* ---------- 面试题库 ---------- */

  function mountQuestions() {
    var ui = { query: '', topicId: 'all', practice: 'all', open: new Set(), focusId: null, focusAdd: false };
    var searchTimer = null;
    var initialQuestion = new URLSearchParams(location.search).get('open');
    var firstPaint = true;

    if (initialQuestion && Data.getState().questions.some(function (question) { return question.id === initialQuestion; })) {
      ui.open.add(initialQuestion);
      ui.focusId = initialQuestion;
    }

    function currentTopic(state) {
      return state.topics.find(function (topic) { return topic.id === ui.topicId; }) || null;
    }

    function searchHits(state) {
      var query = ui.query.trim().toLowerCase();
      if (!query) return state.questions.slice();
      return state.questions.filter(function (question) {
        var inText = question.text.toLowerCase().indexOf(query) !== -1;
        var inThoughts = question.thoughts.some(function (thought) {
          return thought.toLowerCase().indexOf(query) !== -1;
        });
        return inText || inThoughts;
      });
    }

    function matchesPractice(question) {
      if (ui.practice === 'practiced') return question.practiced;
      if (ui.practice === 'unpracticed') return !question.practiced;
      return true;
    }

    function visibleQuestions(state) {
      return searchHits(state).filter(function (question) {
        var topicOk = ui.topicId === 'all' || question.topicId === ui.topicId;
        return topicOk && matchesPractice(question);
      });
    }

    function topicCounts(state) {
      var counts = { all: 0 };
      state.topics.forEach(function (topic) { counts[topic.id] = 0; });
      searchHits(state).filter(matchesPractice).forEach(function (question) {
        counts.all += 1;
        if (counts[question.topicId] != null) counts[question.topicId] += 1;
      });
      return counts;
    }

    function practiceCounts(state) {
      var counts = { all: 0, unpracticed: 0, practiced: 0 };
      searchHits(state).forEach(function (question) {
        if (ui.topicId !== 'all' && question.topicId !== ui.topicId) return;
        counts.all += 1;
        if (question.practiced) counts.practiced += 1;
        else counts.unpracticed += 1;
      });
      return counts;
    }

    function practicedCount(state) {
      return state.questions.filter(function (question) { return question.practiced; }).length;
    }

    function questionRow(question, state) {
      var open = ui.open.has(question.id);
      var detailId = 'question-detail-' + question.id;
      var thoughts = question.thoughts.length
        ? '<ul class="thought-list">' + question.thoughts.map(function (thought) {
            return '<li>' + esc(thought) + '</li>';
          }).join('') + '</ul>'
        : '<p class="detail-text">还没有填写参考思路，可以点「编辑题目」补充。</p>';
      return [
        '<li class="record' + (question.practiced ? ' is-practiced' : '') + '" data-question-id="' + esc(question.id) + '">',
        '  <button class="record-head question-head" type="button" aria-expanded="' + open + '" aria-controls="' + esc(detailId) + '" data-action="toggle-question" data-id="' + esc(question.id) + '">',
        '    <span class="record-main">',
        '      <span class="question-text">' + esc(question.text) + '</span>',
        '      <span class="question-meta">',
        '        <span>' + esc(topicName(state, question.topicId)) + '</span>',
        difficultyBadge(question.difficulty),
        '        <span class="badge ' + (question.practiced ? 'badge-green' : 'badge-neutral') + ' q-status">' + (question.practiced ? '已练习' : '未练习') + '</span>',
        '      </span>',
        '    </span>',
        '    <span class="record-side"><span class="record-action">' + (open ? '收起思路' : '查看思路') + '</span></span>',
        '  </button>',
        '  <div class="record-detail" id="' + esc(detailId) + '"' + (open ? '' : ' hidden') + '>',
        '    <p class="detail-label">参考思路</p>',
        thoughts,
        '    <div class="thought-foot">',
        '      <p class="reference-note">这是参考思路，不是唯一标准答案。</p>',
        '      <div class="record-actions">',
        '        <button class="btn btn-quiet btn-small practice-toggle" type="button" data-action="toggle-practice" data-id="' + esc(question.id) + '" aria-pressed="' + question.practiced + '">' + (question.practiced ? '取消已练习' : '标记已练习') + '</button>',
        '        <button class="btn btn-quiet btn-small" type="button" data-action="edit-question" data-id="' + esc(question.id) + '">编辑题目</button>',
        '        <button class="btn btn-danger btn-small" type="button" data-action="delete-question" data-id="' + esc(question.id) + '">删除题目</button>',
        '      </div>',
        '    </div>',
        '  </div>',
        '</li>'
      ].join('');
    }

    function updateFilterCounts() {
      var state = Data.getState();
      var counts = topicCounts(state);
      root.querySelectorAll('[data-topic-count]').forEach(function (node) {
        var key = node.dataset.topicCount;
        node.textContent = String(counts[key] == null ? 0 : counts[key]);
      });
      var practice = practiceCounts(state);
      root.querySelectorAll('[data-practice-count]').forEach(function (node) {
        var key = node.dataset.practiceCount;
        node.textContent = String(practice[key] == null ? 0 : practice[key]);
      });
    }

    function updatePracticeButtons() {
      root.querySelectorAll('[data-action="filter-practice"]').forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.dataset.practice === ui.practice));
      });
    }

    function updatePracticeUI() {
      var state = Data.getState();
      var practiced = practicedCount(state);
      var count = document.getElementById('practice-count');
      if (count) count.textContent = String(practiced);
      var band = document.getElementById('question-band-count');
      if (band) band.textContent = state.questions.length + ' 道题 · ' + practiced + ' 道已练习 · ' + state.topics.length + ' 个主题';
    }

    function paintList() {
      var state = Data.getState();
      if (ui.topicId !== 'all' && !currentTopic(state)) ui.topicId = 'all';
      var questions = visibleQuestions(state);
      var list = document.getElementById('question-list');
      var empty = document.getElementById('question-empty');
      var count = document.getElementById('question-visible-count');
      if (!list || !empty || !count) return;

      list.innerHTML = questions.map(function (question) {
        return questionRow(question, state);
      }).join('');
      count.textContent = String(questions.length);
      empty.hidden = questions.length !== 0;

      if (questions.length === 0) {
        if (!state.questions.length) {
          empty.innerHTML = emptyMarkup({
            icon: 'plus',
            title: '还没有题目',
            text: '题库还是空的。添加第一道题，把主题、难度和参考思路整理在一起。',
            action: { action: 'add-question', label: '添加题目' }
          });
        } else if (ui.query.trim()) {
          var queryPractice = ui.practice === 'all' ? '全部' : (ui.practice === 'practiced' ? '已练习' : '未练习');
          empty.innerHTML = emptyMarkup({
            icon: 'search',
            title: '没有找到匹配的题目',
            text: '当前搜索（关键词“' + (ui.query.trim() || '无') + '”，主题“' + (ui.topicId === 'all' ? '全部' : topicName(state, ui.topicId)) + '”，练习状态“' + queryPractice + '”）没有匹配到题目。可以换个关键词，或清除搜索和筛选。',
            action: { action: 'clear-question-filters', label: '清除搜索和筛选' }
          });
        } else {
          var topic = currentTopic(state);
          var topicTotal = topic
            ? state.questions.filter(function (question) { return question.topicId === topic.id; }).length
            : 0;
          if (topic && topicTotal === 0) {
            empty.innerHTML = emptyMarkup({
              icon: 'search',
              title: '「' + topic.name + '」下还没有题目',
              text: '这个主题下还没有题目。添加一道题，或切换到其他主题。',
              actions: [
                { action: 'add-question', label: '添加题目' },
                { action: 'filter-all', label: '查看全部题目' }
              ]
            });
          } else if (ui.practice !== 'all') {
            var practiceLabel = ui.practice === 'practiced' ? '已练习' : '未练习';
            empty.innerHTML = emptyMarkup({
              icon: 'search',
              title: '当前筛选下没有题目',
              text: '当前范围里没有“' + practiceLabel + '”的题目。可以查看全部练习状态，或清除筛选。',
              actions: [
                { action: 'show-all-practice', label: '查看全部练习状态' },
                { action: 'clear-question-filters', label: '清除搜索和筛选' }
              ]
            });
          } else {
            empty.innerHTML = emptyMarkup({
              icon: 'search',
              title: '没有找到题目',
              text: '当前筛选没有匹配到题目，可以清除筛选后重试。',
              action: { action: 'clear-question-filters', label: '清除搜索和筛选' }
            });
          }
        }
      } else {
        empty.innerHTML = '';
      }
    }

    function updateTopicButtons() {
      root.querySelectorAll('[data-action="filter-topic"]').forEach(function (button) {
        button.setAttribute('aria-pressed', String(button.dataset.topicId === ui.topicId));
      });
    }

    function render() {
      var state = Data.getState();
      if (ui.topicId !== 'all' && !currentTopic(state)) ui.topicId = 'all';
      var counts = topicCounts(state);
      var practice = practiceCounts(state);
      var practiced = practicedCount(state);
      var atLimit = state.topics.length >= Data.TOPIC_LIMIT;
      var bandSub = state.questions.length
        ? '围绕大模型、RAG、Agent 与项目复盘的常问题目，把回答思路和练习状态放在一起。'
        : '还没有题目。添加第一道常被问到的题，开始整理自己的回答。';

      var chips = [
        '<button class="filter" type="button" data-action="filter-topic" data-topic-id="all" aria-pressed="' + (ui.topicId === 'all') + '">全部<span class="filter-count" data-topic-count="all">' + counts.all + '</span></button>'
      ].concat(state.topics.map(function (topic) {
        return '<button class="filter" type="button" data-action="filter-topic" data-topic-id="' + esc(topic.id) + '" aria-pressed="' + (ui.topicId === topic.id) + '">' + esc(topic.name) + '<span class="filter-count" data-topic-count="' + esc(topic.id) + '">' + (counts[topic.id] || 0) + '</span></button>';
      }));

      chips.push(
        '<button class="filter filter--add" type="button" data-action="add-topic"' +
        (atLimit
          ? ' disabled aria-label="＋ 新建主题（最多 ' + Data.TOPIC_LIMIT + ' 个主题）" title="最多 ' + Data.TOPIC_LIMIT + ' 个主题"'
          : '') +
        '>＋ 新建主题</button>'
      );

      var practiceChips = [
        '<button class="filter" type="button" data-action="filter-practice" data-practice="all" aria-pressed="' + (ui.practice === 'all') + '">全部<span class="filter-count" data-practice-count="all">' + practice.all + '</span></button>',
        '<button class="filter" type="button" data-action="filter-practice" data-practice="unpracticed" aria-pressed="' + (ui.practice === 'unpracticed') + '">未练习<span class="filter-count" data-practice-count="unpracticed">' + practice.unpracticed + '</span></button>',
        '<button class="filter" type="button" data-action="filter-practice" data-practice="practiced" aria-pressed="' + (ui.practice === 'practiced') + '">已练习<span class="filter-count" data-practice-count="practiced">' + practice.practiced + '</span></button>'
      ].join('');

      root.innerHTML = [
        '<section class="sky-band" aria-labelledby="questions-title">',
        '  <div class="clouds" aria-hidden="true"><i class="cloud cloud-1"></i><i class="cloud cloud-2"></i><i class="cloud cloud-3"></i></div>',
        '  <div class="band-top">',
        '    <p class="band-date" id="question-band-count">' + state.questions.length + ' 道题 · ' + practiced + ' 道已练习 · ' + state.topics.length + ' 个主题</p>',
        '    <span class="demo-tag">' + esc(storageTag()) + '</span>',
        '  </div>',
        '  <div class="band-bottom">',
        '    <h1 class="band-title" id="questions-title">面试题库</h1>',
        '    <p class="band-sub">' + esc(bandSub) + '</p>',
        '  </div>',
        '</section>',

        '<section aria-labelledby="question-toolbar-title">',
        '  <h2 class="sr-only" id="question-toolbar-title">搜索、按练习状态和主题筛选题目</h2>',
        '  <div class="toolbar">',
        '    <div class="toolbar-fields">',
        '      <div class="field">',
        '        <label class="field-label" for="question-search">搜索题目或思路</label>',
        '        <input class="input" id="question-search" type="search" placeholder="例如：评测、SKILL、召回" value="' + esc(ui.query) + '" autocomplete="off">',
        '      </div>',
        '      <div class="field field--practice">',
        '        <span class="field-label" id="practice-filter-label">练习状态</span>',
        '        <div class="filters" role="group" aria-labelledby="practice-filter-label">',
        practiceChips,
        '        </div>',
        '      </div>',
        '      <div class="field field--filters">',
        '        <div class="field-label-line">',
        '          <span class="field-label" id="category-label">按主题筛选</span>',
        '          <button class="link-btn filter-manage" type="button" data-action="manage-topics">管理主题</button>',
        '        </div>',
        '        <div class="filters" role="group" aria-labelledby="category-label">',
        chips.join(''),
        '        </div>',
        '      </div>',
        '    </div>',
        '    <div class="toolbar-action">',
        '      <p class="demo-note">' + esc(editNote()) + '</p>',
        '      <button class="btn btn-primary" type="button" id="question-add-btn" data-action="add-question">添加题目</button>',
        '    </div>',
        '  </div>',
        '</section>',

        '<section aria-labelledby="question-list-title">',
        '  <div class="section-head"><h2 class="section-title" id="question-list-title">题目列表</h2><p class="count-line" aria-live="polite">显示 <span class="num" id="question-visible-count">0</span> 道题；全部题目中已练习 <span class="num" id="practice-count">' + practiced + '</span> 道</p></div>',
        '  <ul class="record-list" id="question-list"></ul>',
        '  <div id="question-empty" class="empty-wrap" hidden></div>',
        '</section>',

        '<p class="page-foot">' + esc(localNote()) + '</p>'
      ].join('');

      paintList();

      if (firstPaint) {
        firstPaint = false;
        if (ui.focusId) {
          var target = ui.focusId;
          ui.focusId = null;
          setTimeout(function () { focusRow('toggle-question', target); }, 0);
        }
      } else if (ui.focusId) {
        var id = ui.focusId;
        ui.focusId = null;
        setTimeout(function () { focusRow('toggle-question', id); }, 0);
      } else if (ui.focusAdd) {
        ui.focusAdd = false;
        setTimeout(function () {
          var button = document.getElementById('question-add-btn');
          if (button) { button.focus(); button.scrollIntoView({ block: 'nearest' }); }
        }, 0);
      }
    }

    function openQuestionEditor(question) {
      var state = Data.getState();
      var editing = Boolean(question);
      var defaultTopicId = editing
        ? question.topicId
        : (ui.topicId !== 'all' ? ui.topicId : (state.topics[0] ? state.topics[0].id : ''));
      var savedQuestion = null;
      var savedTopic = null;
      var message = '';

      openFormDialog({
        title: editing ? '编辑题目' : '添加题目',
        submitLabel: editing ? '保存修改' : '添加题目',
        body: questionFormBody(question, state, defaultTopicId),
        onMount: function (form) {
          var select = form.querySelector('[name="topicId"]');
          var field = form.querySelector('[data-new-topic-field]');
          var input = form.querySelector('[name="newTopicName"]');
          if (!select || !field || !input) return;

          function syncNewTopic() {
            var isNew = select.value === '__new__';
            field.hidden = !isNew;
            input.required = isNew;
            if (isNew) input.focus();
          }

          select.addEventListener('change', syncNewTopic);
          syncNewTopic();
        },
        onSubmit: function (formData, form) {
          var topicId = formData.get('topicId');
          var input = {
            text: formData.get('text'),
            topicId: topicId,
            newTopicName: topicId === '__new__' ? formData.get('newTopicName') : '',
            difficulty: formData.get('difficulty'),
            thoughts: splitLines(formData.get('thoughts')),
            practiced: formData.get('practiced') === 'on'
          };
          var result = Data.saveQuestion(editing ? question.id : null, input);
          if (!result.ok) {
            if (result.code === 'missing') {
              toast('题目已在其他页面删除。');
              var dialog = form.closest('dialog');
              if (dialog) dialog.close();
              render();
              return false;
            }
            setFieldError(form, result.field || 'text', questionErrorText(result.code));
            return false;
          }

          savedQuestion = result.question;
          savedTopic = result.topic;
          if (editing) {
            message = result.createdTopic
              ? '题目已保存，并创建主题「' + savedTopic.name + '」'
              : '题目已保存';
          } else {
            message = result.createdTopic
              ? '题目已添加，并创建主题「' + savedTopic.name + '」'
              : '题目已添加';
          }
          ui.query = '';
          ui.topicId = savedQuestion.topicId;
          ui.practice = 'all';
          ui.open.add(savedQuestion.id);
          ui.focusId = savedQuestion.id;
          return true;
        },
        afterClose: function () {
          render();
          toast(message);
        }
      });
    }

    function openTopicManager(options) {
      options = options || {};
      var dialog = ensureDialog();
      var trigger = document.activeElement;
      var renamingId = null;
      var pendingDeleteId = null;
      var addValue = '';
      var renameValue = '';
      var error = null;

      function topicCount(state, id) {
        return state.questions.filter(function (question) { return question.topicId === id; }).length;
      }

      function focusAddInput() {
        var input = dialog.querySelector('[data-topic-add-input]');
        if (input) input.focus();
      }

      function focusList() {
        var first = dialog.querySelector('.topic-manager-actions button:not([disabled])');
        if (first) first.focus();
        else focusAddInput();
      }

      function saveRename() {
        if (!renamingId) return;
        var input = dialog.querySelector('[data-topic-rename-input]');
        var value = input ? input.value : renameValue;
        var result = Data.renameTopic(renamingId, value);
        if (!result.ok) {
          error = { scope: 'rename', id: renamingId, message: topicErrorText(result.code) };
          renameValue = value;
          paint();
          var field = dialog.querySelector('[data-topic-rename-input]');
          if (field) field.focus();
          return;
        }
        renamingId = null;
        error = null;
        renameValue = '';
        if (result.unchanged) {
          paint();
          focusList();
          return;
        }
        paint();
        render();
        toast('主题已重命名');
        focusList();
      }

      function paint() {
        var state = Data.getState();
        var topics = state.topics;
        var atLimit = topics.length >= Data.TOPIC_LIMIT;
        var addError = error && error.scope === 'add' ? error.message : '';
        var rows = topics.map(function (topic) {
          var count = topicCount(state, topic.id);
          var isRenaming = renamingId === topic.id;
          var isDeleting = pendingDeleteId === topic.id;
          var canDelete = count === 0 && topics.length > 1;
          var reason = count > 0
            ? '该主题下还有 ' + count + ' 道题，不能删除。请先修改这些题目的主题。'
            : (topics.length <= 1 ? '至少保留一个主题。' : '');
          var rowError = error && error.scope === 'rename' && error.id === topic.id ? error.message : '';
          var actions;

          if (isRenaming) {
            actions = [
              '<div class="topic-rename-row">',
              '  <input class="input" data-topic-rename-input data-id="' + esc(topic.id) + '" maxlength="' + Data.TOPIC_NAME_MAX + '" value="' + esc(renameValue) + '" aria-label="重命名主题「' + esc(topic.name) + '」">',
              '  <button class="btn btn-primary btn-small" type="button" data-action="topic-rename-save" data-id="' + esc(topic.id) + '">保存</button>',
              '  <button class="btn btn-quiet btn-small" type="button" data-action="topic-rename-cancel">取消</button>',
              '</div>',
              rowError ? '<p class="topic-error" role="alert">' + esc(rowError) + '</p>' : ''
            ].join('');
          } else if (isDeleting) {
            actions = [
              '<div class="topic-delete-confirm">',
              '  <p>删除主题「' + esc(topic.name) + '」？该主题下没有题目，删除后不可恢复。</p>',
              '  <div class="topic-manager-actions">',
              '    <button class="btn btn-danger btn-small" type="button" data-action="topic-delete-confirm" data-id="' + esc(topic.id) + '">确认删除</button>',
              '    <button class="btn btn-quiet btn-small" type="button" data-action="topic-delete-cancel">取消</button>',
              '  </div>',
              '</div>'
            ].join('');
          } else {
            actions = [
              '<div class="topic-manager-actions">',
              '  <button class="btn btn-quiet btn-small" type="button" data-action="topic-rename" data-id="' + esc(topic.id) + '">重命名</button>',
              '  <button class="btn btn-danger btn-small" type="button" data-action="topic-delete" data-id="' + esc(topic.id) + '"' + (canDelete ? '' : ' disabled') + '>删除</button>',
              '</div>'
            ].join('');
          }

          return [
            '<li class="topic-manager-row" data-topic-id="' + esc(topic.id) + '">',
            '  <div class="topic-manager-main">',
            '    <span class="topic-manager-name">' + esc(topic.name) + '</span>',
            '    <span class="topic-manager-count num">' + count + ' 道题</span>',
            '  </div>',
            actions,
            reason && !isRenaming && !isDeleting ? '<p class="topic-manager-hint">' + esc(reason) + '</p>' : '',
            '</li>'
          ].join('');
        }).join('');

        dialog.innerHTML = [
          '<div class="mdl-form">',
          '  <div class="mdl-head">',
          '    <h2 class="mdl-title" id="mdl-title">管理主题</h2>',
          '    <button class="mdl-close" type="button" data-close>关闭</button>',
          '  </div>',
          '  <div class="mdl-body">',
          '    <p class="topic-manager-desc">主题用于归类题目和筛选。重命名不会改变题目归属；有题目的主题不能删除。</p>',
          '    <form class="topic-add-form" data-topic-add novalidate>',
          '      <div class="form-field">',
          '        <label class="form-label" for="topic-add-input">新增主题</label>',
          '        <div class="topic-add-line">',
          '          <input class="input" id="topic-add-input" data-topic-add-input name="topicName" maxlength="' + Data.TOPIC_NAME_MAX + '" value="' + esc(addValue) + '" placeholder="输入新主题名称，例如：多模态应用"' + (atLimit ? ' disabled' : '') + '>',
          '          <button class="btn btn-primary" type="submit"' + (atLimit ? ' disabled' : '') + '>添加主题</button>',
          '        </div>',
          addError ? '        <span class="field-error" role="alert">' + esc(addError) + '</span>' : '',
          '        <span class="form-hint">' + (atLimit ? '最多 ' + Data.TOPIC_LIMIT + ' 个主题' : '1–' + Data.TOPIC_NAME_MAX + ' 个字符；重名不能添加。') + '</span>',
          '      </div>',
          '    </form>',
          '    <ul class="topic-manager-list">' + rows + '</ul>',
          '  </div>',
          '  <div class="mdl-actions">',
          '    <button class="btn btn-quiet" type="button" data-close>完成</button>',
          '  </div>',
          '</div>'
        ].join('');
      }

      function cleanupHandlers() {
        dialog.onclick = null;
        dialog.onsubmit = null;
        dialog.oninput = null;
        dialog.onkeydown = null;
      }

      function closeManager() {
        cleanupHandlers();
        dialog.close();
        render();
        if (trigger && document.contains(trigger)) {
          trigger.focus();
        } else {
          var manage = root.querySelector('[data-action="manage-topics"]');
          if (manage) manage.focus();
        }
      }

      dialog._attemptClose = closeManager;
      dialog.onclick = function (event) {
        if (event.target.closest('[data-close]')) {
          closeManager();
          return;
        }
        var actionEl = event.target.closest('[data-action]');
        if (!actionEl || !dialog.contains(actionEl)) return;
        var action = actionEl.dataset.action;
        var id = actionEl.dataset.id;

        if (action === 'topic-rename') {
          var topic = Data.getState().topics.find(function (item) { return item.id === id; });
          if (!topic) return;
          renamingId = id;
          pendingDeleteId = null;
          error = null;
          renameValue = topic.name;
          paint();
          var input = dialog.querySelector('[data-topic-rename-input]');
          if (input) { input.focus(); input.select(); }
          return;
        }

        if (action === 'topic-rename-save') {
          saveRename();
          return;
        }

        if (action === 'topic-rename-cancel') {
          renamingId = null;
          error = null;
          renameValue = '';
          paint();
          focusList();
          return;
        }

        if (action === 'topic-delete') {
          pendingDeleteId = id;
          renamingId = null;
          error = null;
          paint();
          var confirm = dialog.querySelector('[data-action="topic-delete-confirm"]');
          if (confirm) confirm.focus();
          return;
        }

        if (action === 'topic-delete-cancel') {
          pendingDeleteId = null;
          paint();
          focusList();
          return;
        }

        if (action === 'topic-delete-confirm') {
          var result = Data.deleteTopic(id);
          if (!result.ok) {
            error = { scope: 'add', message: topicErrorText(result.code) };
            pendingDeleteId = null;
            paint();
            return;
          }
          if (ui.topicId === id) ui.topicId = 'all';
          pendingDeleteId = null;
          error = null;
          paint();
          render();
          toast('主题已删除');
          focusList();
        }
      };

      dialog.onsubmit = function (event) {
        if (!event.target.matches('[data-topic-add]')) return;
        event.preventDefault();
        var input = dialog.querySelector('[data-topic-add-input]');
        var value = input ? input.value : addValue;
        var result = Data.addTopic(value);
        if (!result.ok) {
          error = { scope: 'add', message: topicErrorText(result.code) };
          addValue = value;
          paint();
          focusAddInput();
          return;
        }
        addValue = '';
        error = null;
        paint();
        render();
        toast('主题已添加');
        focusAddInput();
      };

      dialog.oninput = function (event) {
        if (event.target.matches('[data-topic-add-input]')) addValue = event.target.value;
        if (event.target.matches('[data-topic-rename-input]')) renameValue = event.target.value;
      };

      dialog.onkeydown = function (event) {
        if (event.key === 'Enter' && event.target.matches('[data-topic-rename-input]')) {
          event.preventDefault();
          saveRename();
          return;
        }
        if (event.key === 'Escape' && renamingId) {
          event.preventDefault();
          renamingId = null;
          error = null;
          renameValue = '';
          paint();
          focusList();
        }
      };

      paint();
      dialog.addEventListener('close', cleanupHandlers, { once: true });
      dialog.showModal();
      if (options.focus === 'add') focusAddInput();
      else focusList();
    }

    root.addEventListener('click', function (event) {
      var actionEl = event.target.closest('[data-action]');
      if (!actionEl || !root.contains(actionEl)) return;
      var action = actionEl.dataset.action;

      if (action === 'toggle-question') {
        var id = actionEl.dataset.id;
        var expanded = actionEl.getAttribute('aria-expanded') === 'true';
        var detail = document.getElementById(actionEl.getAttribute('aria-controls'));
        actionEl.setAttribute('aria-expanded', String(!expanded));
        if (detail) detail.hidden = expanded;
        var label = actionEl.querySelector('.record-action');
        if (label) label.textContent = expanded ? '查看思路' : '收起思路';
        if (expanded) ui.open.delete(id);
        else ui.open.add(id);
        return;
      }

      if (action === 'filter-topic') {
        ui.topicId = actionEl.dataset.topicId || 'all';
        updateTopicButtons();
        updatePracticeButtons();
        updateFilterCounts();
        paintList();
        return;
      }

      if (action === 'filter-all') {
        ui.topicId = 'all';
        updateTopicButtons();
        updatePracticeButtons();
        updateFilterCounts();
        paintList();
        return;
      }

      if (action === 'filter-practice') {
        ui.practice = actionEl.dataset.practice || 'all';
        updatePracticeButtons();
        updateFilterCounts();
        paintList();
        return;
      }

      if (action === 'show-all-practice') {
        ui.practice = 'all';
        updatePracticeButtons();
        updateFilterCounts();
        paintList();
        return;
      }

      if (action === 'clear-question-filters') {
        ui.query = '';
        ui.topicId = 'all';
        ui.practice = 'all';
        var search = document.getElementById('question-search');
        if (search) search.value = '';
        updateTopicButtons();
        updatePracticeButtons();
        updateFilterCounts();
        paintList();
        if (search) search.focus();
        return;
      }

      if (action === 'toggle-practice') {
        var updated = Data.toggleQuestion(actionEl.dataset.id);
        if (!updated) return;
        updatePracticeUI();
        updateFilterCounts();
        if (ui.practice !== 'all') {
          paintList();
          toast(updated.practiced ? '已标记为已练习' : '已取消练习标记');
          return;
        }
        var record = actionEl.closest('[data-question-id]');
        var status = record ? record.querySelector('.q-status') : null;
        if (status) {
          status.textContent = updated.practiced ? '已练习' : '未练习';
          status.className = 'badge ' + (updated.practiced ? 'badge-green' : 'badge-neutral') + ' q-status';
        }
        actionEl.setAttribute('aria-pressed', String(updated.practiced));
        actionEl.textContent = updated.practiced ? '取消已练习' : '标记已练习';
        if (record) record.classList.toggle('is-practiced', updated.practiced);
        toast(updated.practiced ? '已标记为已练习' : '已取消练习标记');
        return;
      }

      if (action === 'add-question') {
        openQuestionEditor(null);
        return;
      }

      if (action === 'edit-question') {
        var editQuestion = Data.getState().questions.find(function (item) { return item.id === actionEl.dataset.id; });
        if (editQuestion) openQuestionEditor(editQuestion);
        return;
      }

      if (action === 'delete-question') {
        var state = Data.getState();
        var question = state.questions.find(function (item) { return item.id === actionEl.dataset.id; });
        if (!question) return;
        var removedId = question.id;
        openConfirmDialog({
          title: '删除这道题？',
          message: '删除题目「' + question.text + '」？题目和参考思路会一起删除，无法撤销。',
          confirmLabel: '删除题目',
          onConfirm: function () {
            Data.deleteQuestion(removedId);
            ui.open.delete(removedId);
            ui.focusAdd = true;
          },
          afterClose: function () {
            render();
            toast('题目已删除');
          }
        });
        return;
      }

      if (action === 'manage-topics') {
        openTopicManager({ focus: 'list' });
        return;
      }

      if (action === 'add-topic') {
        openTopicManager({ focus: 'add' });
      }
    });

    root.addEventListener('input', function (event) {
      if (event.target.id !== 'question-search') return;
      ui.query = event.target.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {
        updateFilterCounts();
        paintList();
      }, 150);
    });

    root.addEventListener('keydown', function (event) {
      if (event.target.id !== 'question-search' || event.key !== 'Escape') return;
      if (!ui.query) return;
      event.preventDefault();
      ui.query = '';
      event.target.value = '';
      updateFilterCounts();
      paintList();
    });

    Data.subscribe(function (state, source) {
      if (source === 'external' && !isDialogOpen()) render();
    });
    window.addEventListener('pageshow', function (event) {
      if (event.persisted) render();
    });

    render();
  }

  function questionFormBody(question, state, defaultTopicId) {
    question = question || {};
    state = state || { topics: [] };
    var topicChoices = state.topics.map(function (topic) {
      return [topic.id, topic.name];
    });
    var canCreateTopic = state.topics.length < Data.TOPIC_LIMIT;
    if (canCreateTopic) topicChoices.push(['__new__', '＋ 新建主题…']);

    var selectedTopic = question.topicId || defaultTopicId || (state.topics[0] ? state.topics[0].id : '');
    if (!state.topics.some(function (topic) { return topic.id === selectedTopic; })) {
      selectedTopic = state.topics[0] ? state.topics[0].id : '';
    }

    return [
      textareaField('题目', 'text', question.text, {
        required: true,
        rows: 2,
        maxlength: 300,
        placeholder: '例如：什么是 GSB 对比法？'
      }),
      '<div class="form-grid">',
      selectField('主题', 'topicId', selectedTopic, topicChoices, {
        required: true,
        hint: canCreateTopic ? '找不到合适的主题？可以在下拉框里直接新建。' : '最多 ' + Data.TOPIC_LIMIT + ' 个主题，请先在主题管理中删除空主题。'
      }),
      selectField('难度', 'difficulty', question.difficulty || '中等', [
        ['入门', '入门'],
        ['中等', '中等'],
        ['进阶', '进阶']
      ]),
      '</div>',
      '<div data-new-topic-field hidden>',
      inputField('新主题名称', 'newTopicName', '', {
        maxlength: Data.TOPIC_NAME_MAX,
        placeholder: '例如：多模态应用',
        hint: '1–' + Data.TOPIC_NAME_MAX + ' 个字符；不能与现有主题重名，也不能命名为“全部”。'
      }),
      '</div>',
      textareaField('参考思路', 'thoughts', (question.thoughts || []).join('\n'), {
        rows: 5,
        maxlength: 2000,
        placeholder: '一行一条，不必写成标准答案',
        hint: '每行会显示为一条参考要点；最多 10 条，每条不超过 200 字。'
      }),
      checkboxField('我已完成这道题', 'practiced', question.practiced),
      '<p class="form-hint">参考思路只是提示，面试时用自己的经历来讲。</p>'
    ].join('');
  }

  /* ---------- 简历管理 ---------- */

  var RESUME_EMPTY_NAME = '未填写姓名';
  var RESUME_EMPTY_TARGET = '未填写求职岗位';

  function deepClone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function resumeBasics(resume) {
    return resume && resume.basics ? resume.basics : {};
  }

  function resumeHasPlaceholder(resume) {
    var basics = resumeBasics(resume);
    return !basics.name || basics.name === RESUME_EMPTY_NAME ||
      !basics.targetRole || basics.targetRole === RESUME_EMPTY_TARGET;
  }

  function resumeHasContent(resume) {
    if (!resume) return false;
    var basics = resumeBasics(resume);
    return Boolean(
      resume.summary ||
      (resume.skillGroups || []).length ||
      (resume.educations || []).length ||
      (resume.experiences || []).length ||
      (resume.selfEvaluation || []).length ||
      basics.photo ||
      (basics.targetRole && basics.targetRole !== RESUME_EMPTY_TARGET)
    );
  }

  function resumeCompleteness(resume) {
    var checks = 0;
    var basics = resumeBasics(resume);
    if (basics.name && basics.name !== RESUME_EMPTY_NAME &&
        basics.targetRole && basics.targetRole !== RESUME_EMPTY_TARGET) checks += 1;
    if ((resume.skillGroups || []).some(function (item) { return item.content; })) checks += 1;
    if ((resume.educations || []).some(function (item) { return item.school; })) checks += 1;
    if ((resume.experiences || []).some(function (exp) {
      return exp.company && (exp.projects || []).some(function (project) {
        return project.name && (project.background || project.mainWork.length || project.implementation || project.results.length);
      });
    })) checks += 1;
    if ((resume.selfEvaluation || []).length) checks += 1;
    return checks;
  }

  function resumeProjectCount(resume) {
    return (resume.experiences || []).reduce(function (total, exp) {
      return total + (exp.projects || []).length;
    }, 0);
  }

  function resumeSourceBadge(resume) {
    if (!resume.source || resume.source === 'manual') return '';
    if (resume.source === 'duplicate') {
      return '<span class="badge badge-neutral">副本</span>';
    }
    return '<span class="badge badge-neutral">导入</span>';
  }

  function resumeMatchesQuery(resume, query) {
    var q = String(query || '').trim().toLowerCase();
    if (!q) return true;
    var parts = [
      resume.name,
      resumeBasics(resume).name,
      resumeBasics(resume).targetRole
    ];
    (resume.experiences || []).forEach(function (exp) {
      parts.push(exp.company);
      (exp.projects || []).forEach(function (project) { parts.push(project.name); });
    });
    return parts.join(' ').toLowerCase().indexOf(q) !== -1;
  }

  function resumeTagCounts(resumes, query) {
    var counts = { '全部': 0, '默认版本': 0, '草稿': 0, '已归档': 0 };
    resumes.forEach(function (resume) {
      if (!resumeMatchesQuery(resume, query)) return;
      counts['全部'] += 1;
      counts[resume.tag] = (counts[resume.tag] || 0) + 1;
    });
    return counts;
  }

  function resumeCountText(resume) {
    var experienceCount = (resume.experiences || []).length;
    var projectCount = resumeProjectCount(resume);
    var text = experienceCount + ' 段经历';
    if (projectCount) text += ' · ' + projectCount + ' 个项目';
    return text;
  }

  function escMultiline(value) {
    return esc(value).replace(/\n/g, '<br>');
  }

  function docSectionHTML(title, body) {
    if (!body) return '';
    return [
      '<section class="resume-section">',
      '  <h3 class="resume-section-title">' + esc(title) + '</h3>',
      body,
      '</section>'
    ].join('');
  }

  function docMetaLine(label, value) {
    if (value == null || value === '') return '';
    return '<p class="doc-label-line"><strong>' + esc(label) + '：</strong>' + escMultiline(value) + '</p>';
  }

  function resumeDocHeaderHTML(resume) {
    var basics = resumeBasics(resume);
    var meta = [];
    if (basics.age != null) meta.push('<span><strong>年龄：</strong>' + esc(basics.age) + '</span>');
    if (basics.politicalStatus) meta.push('<span><strong>政治面貌：</strong>' + esc(basics.politicalStatus) + '</span>');
    if (basics.phone) meta.push('<span><strong>电话：</strong>' + esc(basics.phone) + '</span>');
    if (basics.email) meta.push('<span><strong>邮箱：</strong>' + esc(basics.email) + '</span>');
    return [
      '<header class="resume-doc-head' + (basics.photo ? '' : ' no-photo') + '">',
      '  <span class="resume-doc-accent" aria-hidden="true"></span>',
      '  <div class="resume-doc-identity">',
      '    <h2 class="resume-doc-name">' + esc(basics.name || RESUME_EMPTY_NAME) + '</h2>',
      '    <p class="resume-doc-target">求职岗位：' + esc(basics.targetRole || RESUME_EMPTY_TARGET) + '</p>',
      meta.length ? '    <div class="resume-doc-meta">' + meta.join('') + '</div>' : '',
      '  </div>',
      basics.photo
        ? '  <img class="resume-doc-photo" src="' + esc(basics.photo) + '" alt="个人照片">'
        : '',
      '</header>'
    ].join('');
  }

  function resumeDocHTML(resume) {
    if (!resume) return '';
    var basics = resumeBasics(resume);
    var sections = [];

    if (resume.summary) {
      sections.push(docSectionHTML('个人简介', '<p class="resume-summary">' + escMultiline(resume.summary) + '</p>'));
    }

    var skillItems = (resume.skillGroups || []).filter(function (item) { return item.content; });
    if (skillItems.length) {
      sections.push(docSectionHTML('专业技能', '<ul class="resume-bullets">' + skillItems.map(function (item) {
        return '<li>' + (item.label ? '<strong>' + esc(item.label) + '：</strong>' : '') + escMultiline(item.content) + '</li>';
      }).join('') + '</ul>'));
    }

    var educations = (resume.educations || []).filter(function (item) { return item.school; });
    if (educations.length) {
      sections.push(docSectionHTML('教育背景', educations.map(function (item) {
        var title = [item.school, item.major].filter(Boolean).join(' · ');
        if (item.degree && item.degree !== '不填') title += '（' + item.degree + '）';
        return [
          '<div class="resume-edu">',
          '  <div class="resume-entry-head"><strong>' + esc(title) + '</strong>' + (item.period ? '<span>' + esc(item.period) + '</span>' : '') + '</div>',
          docMetaLine('主修课程', item.courses),
          docMetaLine('绩点 / 排名', item.gpa),
          docMetaLine('荣誉与职务', item.honors),
          '</div>'
        ].join('');
      }).join('')));
    }

    var experiences = (resume.experiences || []).filter(function (exp) { return exp.company || exp.role || (exp.projects || []).length; });
    if (experiences.length) {
      sections.push(docSectionHTML('工作经历', experiences.map(function (exp) {
        var title = [exp.company, exp.role].filter(Boolean).join(' · ');
        var projects = (exp.projects || []).filter(function (project) {
          return project.name || project.background || (project.mainWork || []).length || project.implementation || (project.results || []).length;
        }).map(function (project) {
          var projectParts = [];
          if (project.period) projectParts.push('<p class="resume-project-period"><strong>项目时间：</strong>' + esc(project.period) + '</p>');
          if (project.background) projectParts.push('<p><strong>项目背景：</strong>' + escMultiline(project.background) + '</p>');
          if ((project.mainWork || []).length) {
            projectParts.push('<div class="resume-mainwork"><p><strong>主要工作</strong></p><ol class="resume-mainwork-list">' + project.mainWork.map(function (work) {
              var details = (work.details || []).length
                ? '<ol class="resume-detail-list">' + work.details.map(function (detail) { return '<li>' + escMultiline(detail) + '</li>'; }).join('') + '</ol>'
                : '';
              return '<li><strong>' + esc(work.title) + '</strong>' + details + '</li>';
            }).join('') + '</ol></div>');
          }
          if (project.implementation) projectParts.push('<p><strong>系统实现与部署：</strong>' + escMultiline(project.implementation) + '</p>');
          if ((project.results || []).length) {
            projectParts.push('<div class="resume-results"><p><strong>项目成果</strong></p><ul class="resume-bullets">' + project.results.map(function (result) {
              var match = String(result).match(/^([^：:]{1,16})[：:]\s*(.+)$/);
              return '<li>' + (match ? '<strong>' + esc(match[1]) + '：</strong>' + escMultiline(match[2]) : escMultiline(result)) + '</li>';
            }).join('') + '</ul></div>');
          }
          return [
            '<div class="resume-project">',
            '  <h4 class="resume-project-name">' + esc(project.name || '未命名项目') + '</h4>',
            projectParts.join(''),
            '</div>'
          ].join('');
        }).join('');
        return [
          '<div class="resume-exp">',
          '  <div class="resume-entry-head"><strong>' + esc(title || '未填写公司') + '</strong>' + (exp.period ? '<span>' + esc(exp.period) + '</span>' : '') + '</div>',
          projects,
          '</div>'
        ].join('');
      }).join('')));
    }

    var selfEvaluation = (resume.selfEvaluation || []).filter(Boolean);
    if (selfEvaluation.length) {
      sections.push(docSectionHTML('自我评价', '<ul class="resume-bullets">' + selfEvaluation.map(function (item) {
        return '<li>' + escMultiline(item) + '</li>';
      }).join('') + '</ul>'));
    }

    return [
      '<article class="resume-doc">',
      resumeDocHeaderHTML(resume),
      sections.join(''),
      '</article>'
    ].join('');
  }

  /* ---------- Markdown 导出 ---------- */

  function escapeMdInline(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\\/g, '\\\\')
      .replace(/`/g, '\\`')
      .replace(/\*/g, '\\*')
      .replace(/_/g, '\\_')
      .replace(/\[/g, '\\[')
      .replace(/\]/g, '\\]');
  }

  function escapeMdText(value) {
    return escapeMdInline(String(value == null ? '' : value).replace(/\s*\n\s*/g, ' ').trim());
  }

  function escapeMdLine(value) {
    var text = escapeMdText(value);
    if (/^([#>\-+*]|\d+\.)/.test(text)) text = '\\' + text;
    return text;
  }

  function resumeToMarkdown(resume) {
    var basics = resumeBasics(resume);
    var lines = ['<!-- qinghe-resume:v1 -->'];
    lines.push('# ' + escapeMdInline(basics.name || RESUME_EMPTY_NAME));
    lines.push('');
    lines.push('> 求职岗位：' + escapeMdInline(basics.targetRole || RESUME_EMPTY_TARGET));
    var info = [];
    if (basics.age != null) info.push('年龄：' + basics.age);
    if (basics.politicalStatus) info.push('政治面貌：' + escapeMdText(basics.politicalStatus));
    if (info.length) lines.push(info.join(' ｜ '));
    var contact = [];
    if (basics.phone) contact.push('电话：' + escapeMdText(basics.phone));
    if (basics.email) contact.push('邮箱：' + escapeMdText(basics.email));
    if (contact.length) lines.push(contact.join(' ｜ '));
    lines.push('');

    if (resume.summary) {
      lines.push('## 个人简介');
      lines.push(escapeMdLine(resume.summary));
      lines.push('');
    }

    var skills = (resume.skillGroups || []).filter(function (item) { return item.content; });
    if (skills.length) {
      lines.push('## 专业技能');
      skills.forEach(function (item) {
        lines.push('- ' + (item.label ? '**' + escapeMdInline(item.label) + '**：' : '') + escapeMdText(item.content));
      });
      lines.push('');
    }

    var educations = (resume.educations || []).filter(function (item) { return item.school; });
    if (educations.length) {
      lines.push('## 教育背景');
      educations.forEach(function (item) {
        var title = [escapeMdInline(item.school), escapeMdInline(item.major)].filter(Boolean).join(' · ');
        if (item.degree && item.degree !== '不填') title += '（' + escapeMdInline(item.degree) + '）';
        lines.push('### ' + title);
        if (item.period) lines.push('**时间：** ' + escapeMdText(item.period));
        if (item.courses) lines.push('**主修课程：** ' + escapeMdText(item.courses));
        if (item.gpa) lines.push('**绩点 / 排名：** ' + escapeMdText(item.gpa));
        if (item.honors) lines.push('**荣誉与职务：** ' + escapeMdText(item.honors));
        lines.push('');
      });
    }

    var experiences = (resume.experiences || []).filter(function (exp) {
      return exp.company || exp.role || (exp.projects || []).length;
    });
    if (experiences.length) {
      lines.push('## 工作经历');
      experiences.forEach(function (exp) {
        var title = [exp.company, exp.role].filter(Boolean).map(escapeMdInline).join(' · ');
        lines.push('### ' + (title || '未填写公司'));
        if (exp.period) lines.push('**时间：** ' + escapeMdText(exp.period));
        lines.push('');
        (exp.projects || []).forEach(function (project) {
          if (!project.name && !project.background && !(project.mainWork || []).length &&
              !project.implementation && !(project.results || []).length) return;
          lines.push('#### ' + escapeMdInline(project.name || '未命名项目'));
          if (project.period) lines.push('**项目时间：** ' + escapeMdText(project.period));
          if (project.background) lines.push('**项目背景：** ' + escapeMdText(project.background));
          if ((project.mainWork || []).length) {
            lines.push('**主要工作：**');
            project.mainWork.forEach(function (work, index) {
              lines.push((index + 1) + '. **' + escapeMdInline(work.title || '主要工作') + '**');
              (work.details || []).forEach(function (detail) {
                lines.push('   - ' + escapeMdLine(detail));
              });
            });
          }
          if (project.implementation) lines.push('**系统实现与部署：** ' + escapeMdText(project.implementation));
          if ((project.results || []).length) {
            lines.push('**项目成果：**');
            project.results.forEach(function (result) {
              lines.push('- ' + escapeMdLine(result));
            });
          }
          lines.push('');
        });
      });
    }

    var selfEvaluation = (resume.selfEvaluation || []).filter(Boolean);
    if (selfEvaluation.length) {
      lines.push('## 自我评价');
      selfEvaluation.forEach(function (item) {
        lines.push('- ' + escapeMdLine(item));
      });
      lines.push('');
    }

    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  /* ---------- Markdown 导入 ---------- */

  function cleanMd(value) {
    var text = String(value == null ? '' : value);
    text = text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1');
    text = text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    text = text.replace(/\\([\\`*_\[\]#>\-+])/g, '$1');
    text = text.replace(/\\(\d+\.)/g, '$1');
    return text.trim();
  }

  function parseMarkdownLabel(line) {
    var text = String(line || '').trim();
    if (/^[-*+]\s+/.test(text) || /^\d+[.、)]\s*/.test(text) || /^[a-zA-Z][.、)]\s*/.test(text) || /^[•⚫●▪◦·]/.test(text)) return null;
    var match = text.match(/^\*\*(.+?)[：:]\*\*\s*(.*)$/);
    if (match) return { label: match[1].trim(), value: match[2].trim() };
    match = text.match(/^([^：:]{1,24})[：:]\s*(.*)$/);
    if (match && !/^https?$/.test(match[1])) return { label: match[1].trim(), value: match[2].trim() };
    return null;
  }

  function markdownSectionKey(title) {
    var text = String(title || '').replace(/\s/g, '');
    if (/个人简介|简介|概述|个人概述/.test(text)) return 'summary';
    if (/专业技能|技能清单|技能/.test(text)) return 'skills';
    if (/教育背景|教育经历/.test(text)) return 'education';
    if (/工作经历|工作经验|项目经历/.test(text)) return 'work';
    if (/自我评价|个人评价|自我总结/.test(text)) return 'self';
    return 'unknown';
  }

  function parseEducationTitle(title) {
    var text = cleanMd(title);
    var degreeMatch = text.match(/[（(](本科|硕士|博士|大专|其他)[）)]/);
    var degree = degreeMatch ? degreeMatch[1] : '不填';
    text = text.replace(/[（(](本科|硕士|博士|大专|其他)[）)]/g, '').trim();
    var parts = text.split(/\s*[·|｜]\s*/).filter(Boolean);
    if (parts.length === 1) {
      var schoolMatch = parts[0].match(/^(.+?(?:大学|学院|学校))(.+)$/);
      if (schoolMatch) {
        return { school: schoolMatch[1], major: schoolMatch[2], degree: degree };
      }
    }
    return {
      school: parts[0] || '',
      major: parts.slice(1).join(' · '),
      degree: degree
    };
  }

  function parseWorkTitle(title) {
    var text = cleanMd(title);
    var parts = text.split(/\s*[·|｜]\s*/).filter(Boolean);
    if (parts.length > 1) {
      return {
        company: parts[0] || '',
        role: parts.slice(1).join(' · ')
      };
    }
    var dash = text.indexOf('-');
    if (dash > 1 && dash < text.length - 1) {
      return {
        company: text.slice(0, dash).trim(),
        role: text.slice(dash + 1).trim()
      };
    }
    return { company: text, role: '' };
  }

  function newEducationEntry(title) {
    var data = title ? parseEducationTitle(title) : { school: '', major: '', degree: '不填' };
    return {
      id: '',
      period: '',
      school: data.school,
      major: data.major,
      degree: data.degree,
      courses: '',
      gpa: '',
      honors: ''
    };
  }

  function newExperienceEntry(title) {
    var data = title ? parseWorkTitle(title) : { company: '', role: '' };
    return {
      id: '',
      company: data.company,
      role: data.role,
      period: '',
      projects: []
    };
  }

  function newProjectEntry(title) {
    return {
      id: '',
      name: title ? cleanMd(title) : '',
      period: '',
      background: '',
      mainWork: [],
      implementation: '',
      results: []
    };
  }

  function parseResumeMarkdown(text) {
    var raw = String(text == null ? '' : text).replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    var lines = raw.split('\n');
    var resume = {
      id: '',
      name: '导入草稿 · ' + Data.today(),
      tag: '草稿',
      source: 'import-markdown',
      createdAt: Data.today(),
      updatedAt: Data.today(),
      basics: {
        name: '',
        targetRole: '',
        age: null,
        politicalStatus: '',
        phone: '',
        email: '',
        photo: ''
      },
      summary: '',
      skillGroups: [],
      educations: [],
      experiences: [],
      selfEvaluation: [],
      unmapped: []
    };
    var warnings = [];
    var section = '';
    var unknownTitle = '';
    var unknownBuffer = [];
    var currentEdu = null;
    var currentExp = null;
    var currentProject = null;
    var currentWork = null;
    var mode = '';
    var inCode = false;
    var summaryLines = [];
    var projectOnlySection = false;

    function flushUnknown() {
      var content = unknownBuffer.join('\n').trim();
      if (content) resume.unmapped.push({ id: '', section: unknownTitle || '未识别', text: content });
      unknownBuffer = [];
    }

    function ensureEdu() {
      if (!currentEdu) {
        currentEdu = newEducationEntry('');
        resume.educations.push(currentEdu);
      }
      return currentEdu;
    }

    function ensureExp() {
      if (!currentExp) {
        currentExp = newExperienceEntry('');
        resume.experiences.push(currentExp);
      }
      return currentExp;
    }

    function ensureProject() {
      ensureExp();
      if (!currentProject) {
        currentProject = newProjectEntry('');
        currentExp.projects.push(currentProject);
      }
      return currentProject;
    }

    function handleInfoLine(line) {
      var text = String(line);
      var keyPattern = /(姓名|求职岗位|求职意向|应聘岗位|目标岗位|年龄|政治面貌|电话|手机|邮箱)\s*[：:]/g;
      var matches = [];
      var match;
      while ((match = keyPattern.exec(text))) {
        matches.push({ key: match[1], start: match.index, end: keyPattern.lastIndex });
      }
      if (!matches.length) return;
      matches.forEach(function (item, index) {
        var nextStart = index + 1 < matches.length ? matches[index + 1].start : text.length;
        var value = cleanMd(text.slice(item.end, nextStart).replace(/^[｜|]\s*/, '').trim());
        var label = item.key;
        if (/^姓名$/.test(label)) {
          resume.basics.name = value;
        } else if (/^(求职岗位|求职意向|应聘岗位|目标岗位)$/.test(label)) {
          resume.basics.targetRole = value;
        } else if (/^年龄$/.test(label)) {
          var age = Number(value.replace(/\s/g, ''));
          resume.basics.age = isFinite(age) ? age : null;
        } else if (/^政治面貌$/.test(label)) {
          resume.basics.politicalStatus = value;
        } else if (/^(电话|手机)$/.test(label)) {
          resume.basics.phone = value.replace(/\s/g, '');
        } else if (/^邮箱$/.test(label)) {
          resume.basics.email = value.replace(/\s/g, '');
        }
      });
    }

    lines.forEach(function (line) {
      var trim = line.trim();
      if (trim === '<!-- qinghe-resume:v1 -->') return;
      if (trim.startsWith('```')) {
        inCode = !inCode;
        return;
      }
      if (inCode) {
        unknownBuffer.push(line);
        return;
      }
      if (!trim) {
        if (mode === 'background' || mode === 'implementation') mode = '';
        return;
      }

      var h1 = trim.match(/^#\s+(.+)$/);
      if (h1) {
        resume.basics.name = cleanMd(h1[1]);
        return;
      }
      var target = trim.match(/^>\s*求职岗位[：:]\s*(.*)$/);
      if (target) {
        resume.basics.targetRole = cleanMd(target[1]);
        return;
      }
      var h2 = trim.match(/^##\s+(.+)$/);
      if (h2) {
        flushUnknown();
        var title = cleanMd(h2[1]);
        section = markdownSectionKey(title);
        unknownTitle = title;
        projectOnlySection = /项目经历|项目经验/.test(title.replace(/\s/g, ''));
        currentEdu = null;
        currentExp = null;
        currentProject = null;
        currentWork = null;
        mode = '';
        return;
      }
      var h3 = trim.match(/^###\s+(.+)$/);
      if (h3) {
        if (section === 'education') {
          currentEdu = newEducationEntry(h3[1]);
          resume.educations.push(currentEdu);
        } else if (section === 'work') {
          if (projectOnlySection) {
            ensureExp();
            if (!currentExp.company) currentExp.company = '项目经历';
            currentProject = newProjectEntry(h3[1]);
            currentExp.projects.push(currentProject);
            currentWork = null;
            mode = '';
            return;
          }
          currentExp = newExperienceEntry(h3[1]);
          resume.experiences.push(currentExp);
          currentProject = null;
          currentWork = null;
        } else {
          unknownBuffer.push(line);
        }
        mode = '';
        return;
      }
      var h4 = trim.match(/^####\s+(.+)$/);
      if (h4 && section === 'work') {
        ensureExp();
        if (projectOnlySection && !currentExp.company) currentExp.company = '项目经历';
        currentProject = newProjectEntry(h4[1]);
        currentExp.projects.push(currentProject);
        currentWork = null;
        mode = '';
        return;
      }

      if (!section) {
        if (parseMarkdownLabel(trim)) handleInfoLine(trim);
        else if (trim !== '---') unknownBuffer.push(line);
        return;
      }

      if (section === 'summary') {
        summaryLines.push(trim);
        return;
      }

      if (section === 'skills') {
        var skillMarker = /^[-*+]\s+/.test(trim) || /^[⚫●•▪◦·]/.test(trim);
        var skillText = trim.replace(/^[-*+]\s+/, '').replace(/^[⚫●•▪◦·]\s*/, '');
        var colon = skillText.indexOf('：') !== -1 ? skillText.indexOf('：') : skillText.indexOf(':');
        if (skillMarker || !resume.skillGroups.length) {
          if (colon !== -1) {
            resume.skillGroups.push({
              id: '',
              label: cleanMd(skillText.slice(0, colon)),
              content: cleanMd(skillText.slice(colon + 1))
            });
          } else {
            resume.skillGroups.push({ id: '', label: '', content: cleanMd(skillText) });
          }
        } else {
          var lastSkill = resume.skillGroups[resume.skillGroups.length - 1];
          lastSkill.content = (lastSkill.content ? lastSkill.content + ' ' : '') + cleanMd(skillText);
        }
        return;
      }

      if (section === 'education') {
        var eduLabel = parseMarkdownLabel(trim);
        if (eduLabel) {
          var edu = ensureEdu();
          var label = eduLabel.label.replace(/\s/g, '');
          var eduValue = cleanMd(eduLabel.value);
          if (/^时间$/.test(label)) {
            edu.period = eduValue;
          } else if (/^主修课程$/.test(label)) {
            edu.courses = eduValue;
          } else if (/^(本科绩点|绩点|绩点\/排名|排名)$/.test(label)) {
            var pieces = eduValue.split('。');
            edu.gpa = (pieces.shift() || '').trim();
            if (pieces.length) {
              edu.honors = (edu.honors ? edu.honors + ' ' : '') + pieces.join('。').trim();
            }
          } else if (/^荣誉与职务$/.test(label)) {
            edu.honors = eduValue;
          } else {
            edu.honors = (edu.honors ? edu.honors + ' ' : '') + cleanMd(trim);
          }
          return;
        }
        if (!currentEdu) {
          currentEdu = newEducationEntry(trim);
          resume.educations.push(currentEdu);
        } else {
          currentEdu.honors = (currentEdu.honors ? currentEdu.honors + ' ' : '') + cleanMd(trim);
        }
        return;
      }

      if (section === 'work') {
        var workLabel = parseMarkdownLabel(trim);
        if (!workLabel && /^(项目背景|主要工作|系统实现与部署|项目成果)$/.test(trim.replace(/\s/g, ''))) {
          workLabel = { label: trim.replace(/\s/g, ''), value: '' };
        }
        var workLabelName = workLabel ? workLabel.label.replace(/\s/g, '') : '';
        var knownWorkLabels = ['时间', '项目时间', '项目背景', '主要工作', '系统实现与部署', '项目成果', '项目名称'];
        var hasKnownWorkLabel = workLabel && knownWorkLabels.indexOf(workLabelName) !== -1;

        if (hasKnownWorkLabel) {
          var value = cleanMd(workLabel.value);
          if (/^时间$/.test(workLabelName)) {
            if (currentProject && !currentProject.period) currentProject.period = value;
            else ensureExp().period = value;
          } else if (/^项目时间$/.test(workLabelName)) {
            ensureProject().period = value;
          } else if (/^项目背景$/.test(workLabelName)) {
            ensureProject().background = value;
            mode = value ? '' : 'background';
          } else if (/^主要工作$/.test(workLabelName)) {
            ensureProject();
            mode = 'mainwork';
            currentWork = null;
          } else if (/^系统实现与部署$/.test(workLabelName)) {
            ensureProject().implementation = value;
            mode = value ? '' : 'implementation';
          } else if (/^项目成果$/.test(workLabelName)) {
            ensureProject();
            mode = 'results';
          } else if (/^项目名称$/.test(workLabelName)) {
            ensureProject().name = value;
          }
          return;
        }

        var numbered = trim.match(/^\d+[.、)]\s*(.+)$/);
        var lettered = trim.match(/^[a-zA-Z][.、)]\s*(.+)$/);
        var bullet = trim.match(/^[-*+]\s+(.+)$/);
        var pdfBullet = trim.match(/^[•⚫●▪◦·]\s*(.+)$/);

        if (mode === 'mainwork') {
          if (numbered) {
            var workText = cleanMd(numbered[1]);
            var workColon = workText.indexOf('：') !== -1 ? workText.indexOf('：') : workText.indexOf(':');
            var workTitle = workColon !== -1 ? workText.slice(0, workColon).trim() : workText;
            var workDetail = workColon !== -1 ? workText.slice(workColon + 1).trim() : '';
            currentWork = {
              id: '',
              title: workTitle,
              details: workDetail ? [workDetail] : []
            };
            ensureProject().mainWork.push(currentWork);
          } else if (lettered || bullet || pdfBullet) {
            if (!currentWork) {
              currentWork = { id: '', title: '主要工作', details: [] };
              ensureProject().mainWork.push(currentWork);
            }
            currentWork.details.push(cleanMd((lettered || bullet || pdfBullet)[1]));
          } else if (currentWork) {
            if (currentWork.details.length) {
              currentWork.details[currentWork.details.length - 1] += ' ' + cleanMd(trim);
            } else {
              currentWork.details.push(cleanMd(trim));
            }
          } else {
            unknownBuffer.push(line);
          }
          return;
        }

        if (mode === 'results') {
          var resultText = cleanMd((numbered || lettered || bullet || pdfBullet || [null, trim])[1]);
          var resultMarker = Boolean(numbered || lettered || bullet || pdfBullet) ||
            /^[^：:]{1,20}[：:]/.test(resultText);
          var projectResults = ensureProject().results;
          if (resultMarker || !projectResults.length) {
            projectResults.push(resultText);
          } else {
            projectResults[projectResults.length - 1] += ' ' + resultText;
          }
          return;
        }

        if (mode === 'background' && currentProject) {
          currentProject.background = (currentProject.background ? currentProject.background + ' ' : '') + cleanMd(trim);
          return;
        }

        if (mode === 'implementation' && currentProject) {
          currentProject.implementation = (currentProject.implementation ? currentProject.implementation + ' ' : '') + cleanMd(trim);
          return;
        }

        if (workLabel) {
          unknownBuffer.push(line);
          return;
        }

        if (!currentExp) {
          currentExp = newExperienceEntry(trim);
          resume.experiences.push(currentExp);
        } else if (!currentProject) {
          currentProject = newProjectEntry(trim);
          currentExp.projects.push(currentProject);
        } else {
          unknownBuffer.push(line);
        }
        return;
      }

      if (section === 'self') {
        var selfMarker = /^[-*+]\s+/.test(trim) || /^[⚫●•▪◦·]/.test(trim) || /^\d+[.、)]\s*/.test(trim);
        var selfText = trim
          .replace(/^[-*+]\s+/, '')
          .replace(/^[⚫●•▪◦·]\s*/, '')
          .replace(/^\d+[.、)]\s*/, '');
        if (selfMarker || !resume.selfEvaluation.length) {
          if (selfText) resume.selfEvaluation.push(cleanMd(selfText));
        } else {
          resume.selfEvaluation[resume.selfEvaluation.length - 1] =
            (resume.selfEvaluation[resume.selfEvaluation.length - 1] + ' ' + cleanMd(selfText)).trim();
        }
        return;
      }

      unknownBuffer.push(line);
    });

    if (summaryLines.length) resume.summary = cleanMd(summaryLines.join(' '));
    flushUnknown();

    if (!resume.basics.name) {
      resume.basics.name = RESUME_EMPTY_NAME;
      warnings.push('没有识别到姓名，已使用占位内容。');
    }
    if (!resume.basics.targetRole) {
      resume.basics.targetRole = RESUME_EMPTY_TARGET;
      warnings.push('没有识别到求职岗位，已使用占位内容。');
    }
    resume.skillGroups = resume.skillGroups.filter(function (item) { return item.content; });
    resume.educations = resume.educations.filter(function (item) {
      return item.school || item.period || item.major || item.courses || item.gpa || item.honors;
    });
    resume.experiences = resume.experiences.filter(function (exp) {
      return exp.company || exp.role || exp.period || exp.projects.length;
    });

    var hasStructured = resume.summary || resume.skillGroups.length || resume.educations.length ||
      resume.experiences.length || resume.selfEvaluation.length;
    if (!hasStructured && raw.trim()) {
      resume.unmapped.push({ id: '', section: '未识别', text: raw.trim() });
      warnings.push('没有识别到标准章节，全文已放入待整理内容。');
    }
    if (resume.unmapped.length) {
      warnings.push('有 ' + resume.unmapped.length + ' 段内容未能归类，已放入待整理内容。');
    }
    return {
      resume: resume,
      warnings: warnings,
      unmappedCount: resume.unmapped.length
    };
  }

  /* ---------- PDF 文本导入 ---------- */

  function pdfTextToMarkdown(text) {
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    var section = '';
    var hasName = false;
    var professionalSections = /^(专业技能|技能|教育背景|教育经历|工作经历|工作经验|项目经历|自我评价|个人评价)$/;
    var infoSections = /^(个人信息|基本信息)$/;
    var targetSections = /^(求职意向|求职岗位|应聘岗位|目标岗位)$/;
    var labelPattern = /^(项目背景|主要工作|系统实现与部署|项目成果)\s*(?:[：:]\s*(.*))?$/;
    var datePattern = /^\d{4}[.\-/]\d{1,2}\s*[—–-]\s*(?:\d{4}[.\-/]\d{1,2}|至今)\s*(.*)$/;

    lines.forEach(function (line) {
      var trim = line.trim();
      if (!trim) {
        out.push('');
        return;
      }
      trim = trim.replace(/(\d)\s+(?=\d)/g, '$1');
      trim = trim.replace(/(\d)\s*([.\-/])\s*(\d)/g, '$1$2$3');
      trim = trim.replace(/(\d)\s+(?=\d)/g, '$1');

      var targetInline = trim.match(/^(求职岗位|求职意向|应聘岗位|目标岗位)\s*[：:]\s*(.*)$/);
      if (targetInline) {
        out.push('> 求职岗位：' + targetInline[2]);
        return;
      }
      if (targetSections.test(trim)) {
        section = 'target';
        return;
      }
      if (infoSections.test(trim)) {
        section = 'info';
        return;
      }
      if (professionalSections.test(trim)) {
        section = trim;
        out.push('## ' + trim);
        return;
      }
      if (section === 'target') {
        out.push('> 求职岗位：' + trim);
        section = 'info';
        return;
      }

      if (!hasName && !parseMarkdownLabel(trim) &&
          !/^项目[一二三四五六七八九十\d]*[：:]/.test(trim) &&
          !labelPattern.test(trim) && !datePattern.test(trim) &&
          !/^\d+[.、)]\s*/.test(trim) && !/^[a-zA-Z][.、)]\s*/.test(trim) &&
          !/^[-*+]\s+/.test(trim) && !/^[•⚫●▪◦·]/.test(trim)) {
        out.push('# ' + trim);
        hasName = true;
        return;
      }

      if (/^项目[一二三四五六七八九十\d]*[：:]/.test(trim)) {
        out.push('#### ' + trim.replace(/^项目[一二三四五六七八九十\d]*[：:]/, ''));
        return;
      }
      var label = trim.match(labelPattern);
      if (label) {
        out.push('**' + label[1] + '：**' + (label[2] ? ' ' + label[2] : ''));
        return;
      }
      if (section === '教育背景' || section === '教育经历' || section === '工作经历' || section === '工作经验' || section === '项目经历') {
        var date = trim.match(datePattern);
        if (date) {
          var rest = date[1] || '';
          if (rest) {
            out.push('### ' + rest);
            out.push('**时间：** ' + trim.slice(0, trim.length - rest.length).trim());
          } else {
            out.push('**时间：** ' + trim);
          }
          return;
        }
      }
      if (/^\d+[.、)]\s*/.test(trim)) {
        out.push(trim);
        return;
      }
      if (/^[a-zA-Z][.、)]\s*/.test(trim) || /^[-*+]\s+/.test(trim) || /^[•⚫●▪◦·]/.test(trim)) {
        out.push('- ' + trim.replace(/^([a-zA-Z][.、)]|[-*+]|[•⚫●▪◦·])\s*/, ''));
        return;
      }
      out.push(trim);
    });
    return out.join('\n');
  }

  function extractPdfText(file) {
    if (!window.pdfjsLib) {
      return Promise.reject(new Error('当前页面没有加载 PDF 解析库，请改用 Markdown 或 JSON 导入。'));
    }
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/pdf.worker.min.js';
    return file.arrayBuffer().then(function (buffer) {
      return window.pdfjsLib.getDocument({ data: buffer }).promise;
    }).then(function (pdf) {
      if (pdf.numPages > 20) {
        pdf.destroy();
        throw new Error('这份 PDF 超过 20 页，暂不支持导入。');
      }
      var pages = [];
      var chain = Promise.resolve();
      for (var i = 1; i <= pdf.numPages; i += 1) {
        (function (pageNumber) {
          chain = chain.then(function () {
            return pdf.getPage(pageNumber).then(function (page) {
              return page.getTextContent().then(function (content) {
                var rows = {};
                content.items.forEach(function (item) {
                  if (!item.str || !item.str.trim()) return;
                  var y = Math.round(item.transform[5] / 3) * 3;
                  if (!rows[y]) rows[y] = [];
                  rows[y].push({ x: item.transform[4], str: item.str });
                });
                var ys = Object.keys(rows).map(Number).sort(function (a, b) { return b - a; });
                pages.push(ys.map(function (y) {
                  var parts = rows[y].sort(function (a, b) { return a.x - b.x; });
                  var line = '';
                  parts.forEach(function (part) {
                    if (!line) {
                      line = part.str;
                    } else {
                      var prev = line.slice(-1);
                      var next = part.str.charAt(0);
                      var cjk = /[一-鿿]/.test(prev) || /[一-鿿]/.test(next);
                      line += (cjk ? '' : ' ') + part.str;
                    }
                  });
                  var normalized = line.replace(/\s+/g, ' ').trim();
                  normalized = normalized.replace(/(\d)\s+(?=\d)/g, '$1');
                  normalized = normalized.replace(/(\d)\s*([.\-/])\s*(\d)/g, '$1$2$3');
                  normalized = normalized.replace(/(\d)\s+(?=\d)/g, '$1');
                  return normalized;
                }).filter(Boolean).join('\n'));
              });
            });
          });
        })(i);
      }
      return chain.then(function () {
        pdf.destroy();
        return pages.join('\n');
      });
    }).catch(function (error) {
      if (error && (error.name === 'PasswordException' || /password/i.test(error.message || ''))) {
        throw new Error('这份 PDF 有密码保护，请先解除密码后再导入。');
      }
      throw error;
    });
  }

  /* ---------- JSON 导入 ---------- */

  function hasDangerousKey(value, depth) {
    if (!value || typeof value !== 'object' || depth > 20) return false;
    var keys = Object.keys(value);
    for (var i = 0; i < keys.length; i += 1) {
      var key = keys[i];
      if (key === '__proto__' || key === 'prototype' || key === 'constructor') return true;
      if (hasDangerousKey(value[key], depth + 1)) return true;
    }
    return false;
  }

  function parseResumeJson(text) {
    var parsed;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new Error('JSON 文件无法解析，请确认文件没有损坏。');
    }
    if (hasDangerousKey(parsed, 0)) {
      throw new Error('JSON 中包含不允许的字段名。');
    }
    if (!parsed || parsed.format !== 'qinghe.resume') {
      throw new Error('这不是青禾导出的简历 JSON 文件。');
    }
    if (typeof parsed.schemaVersion !== 'number' || parsed.schemaVersion > 1) {
      throw new Error('这个文件来自更高版本的青禾，请升级页面后再导入。');
    }
    var resumes;
    if (parsed.mode === 'single') {
      resumes = [parsed.resume];
    } else if (parsed.mode === 'backup') {
      resumes = parsed.resumes;
    } else {
      throw new Error('JSON 文件的导出模式不受支持。');
    }
    if (!Array.isArray(resumes) || !resumes.length) {
      throw new Error('JSON 文件里没有可导入的简历版本。');
    }
    if (resumes.length > Data.RESUME_LIMIT) {
      throw new Error('导入后会超过 50 个版本，请先删除或归档部分版本。');
    }
    resumes.forEach(function (resume, index) {
      if (!resume || typeof resume !== 'object') {
        throw new Error('第 ' + (index + 1) + ' 个版本的数据不完整。');
      }
      if (!resume.name || typeof resume.name !== 'string') {
        throw new Error('第 ' + (index + 1) + ' 个版本缺少版本名称。');
      }
    });
    return {
      resumes: resumes,
      warnings: []
    };
  }

  function importName(name, used) {
    var base = String(name || '导入草稿').trim().slice(0, 50);
    var lower = used.map(function (item) { return item.toLowerCase(); });
    if (lower.indexOf(base.toLowerCase()) === -1) return base;
    var candidate = base.slice(0, 44) + '（导入）';
    if (lower.indexOf(candidate.toLowerCase()) === -1) return candidate;
    var n = 2;
    while (n < 1000) {
      var suffix = '（导入 ' + n + '）';
      candidate = base.slice(0, 50 - suffix.length) + suffix;
      if (lower.indexOf(candidate.toLowerCase()) === -1) return candidate;
      n += 1;
    }
    return base;
  }

  function prepareJsonResume(resume, used) {
    var copy = deepClone(resume);
    copy.source = 'import-json';
    copy.name = importName(copy.name, used);
    used.push(copy.name);
    if (copy.basics && typeof copy.basics === 'object') {
      if (!copy.basics.name) copy.basics.name = RESUME_EMPTY_NAME;
      if (!copy.basics.targetRole) copy.basics.targetRole = RESUME_EMPTY_TARGET;
    }
    if (copy.basics && copy.basics.photo) {
      var photo = String(copy.basics.photo);
      if (!/^data:image\/(?:jpeg|png|webp);base64,/i.test(photo) || photo.length > 273100) {
        copy.basics.photo = '';
        return { resume: copy, warning: '「' + copy.name + '」的照片无法使用，将不导入照片。' };
      }
    }
    return { resume: copy, warning: '' };
  }

  function prepareMarkdownResume(resume, used) {
    var copy = deepClone(resume);
    copy.name = importName(copy.name, used);
    used.push(copy.name);
    copy.source = copy.source || 'import-markdown';
    copy.tag = '草稿';
    copy.createdAt = Data.today();
    copy.updatedAt = Data.today();
    return copy;
  }

  /* ---------- 照片处理 ---------- */

  function compressPhoto(file, callback) {
    if (!file) return;
    if (['image/jpeg', 'image/png', 'image/webp'].indexOf(file.type) === -1) {
      callback('只支持 JPEG、PNG 或 WebP 图片。');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      callback('照片不能超过 5MB。');
      return;
    }
    var reader = new FileReader();
    reader.onerror = function () { callback('照片读取失败，请换一张图片。'); };
    reader.onload = function () {
      var image = new Image();
      image.onerror = function () { callback('照片无法解码，请换一张图片。'); };
      image.onload = function () {
        var sourceWidth = image.naturalWidth;
        var sourceHeight = image.naturalHeight;
        if (!sourceWidth || !sourceHeight) {
          callback('照片尺寸无效，请换一张图片。');
          return;
        }
        var targetRatio = 3 / 4;
        var cropWidth = sourceWidth;
        var cropHeight = Math.round(sourceWidth / targetRatio);
        if (cropHeight > sourceHeight) {
          cropHeight = sourceHeight;
          cropWidth = Math.round(sourceHeight * targetRatio);
        }
        var cropX = Math.round((sourceWidth - cropWidth) / 2);
        var cropY = Math.round((sourceHeight - cropHeight) / 2);
        var canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 800;
        var context = canvas.getContext('2d');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
        var qualities = [0.82, 0.72, 0.62, 0.52];
        var dataUrl = '';
        for (var i = 0; i < qualities.length; i += 1) {
          dataUrl = canvas.toDataURL('image/jpeg', qualities[i]);
          if (dataUrl.length <= 273100) break;
        }
        if (dataUrl.length > 273100) {
          callback('照片压缩后仍超过 200KB，请换一张更小的图片。');
          return;
        }
        callback(null, dataUrl);
      };
      image.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  /* ---------- 下载与打印 ---------- */

  function sanitizeFilePart(value) {
    return String(value || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim();
  }

  function resumeFileBase(resume) {
    var basics = resumeBasics(resume);
    var date = Data.today().replace(/-/g, '');
    var name = sanitizeFilePart(basics.name || RESUME_EMPTY_NAME);
    var target = sanitizeFilePart(basics.targetRole || '简历');
    var version = sanitizeFilePart(resume.name || '版本');
    return (name + '_' + target + '_' + version + '_' + date).slice(0, 80);
  }

  function downloadText(filename, content, mime) {
    try {
      var blob = new Blob([content], { type: mime });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return true;
    } catch (error) {
      return false;
    }
  }

  function buildResumeEnvelope(resume) {
    return {
      format: 'qinghe.resume',
      schemaVersion: 1,
      mode: 'single',
      exportedAt: new Date().toISOString(),
      resume: deepClone(resume)
    };
  }

  function printResume(resume) {
    if (!resume) return;
    if (resumeHasPlaceholder(resume)) {
      toast('请先填写姓名和求职岗位再导出。');
      return;
    }
    var printRoot = document.getElementById('resume-print-root');
    if (!printRoot) {
      printRoot = document.createElement('div');
      printRoot.id = 'resume-print-root';
      document.body.appendChild(printRoot);
    }
    printRoot.innerHTML = resumeDocHTML(resume);
    var previousTitle = document.title;
    var title = resumeFileBase(resume);
    var cleaned = false;
    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove('printing-resume');
      document.title = previousTitle;
      printRoot.innerHTML = '';
      window.removeEventListener('afterprint', cleanup);
    }
    document.body.classList.add('printing-resume');
    document.title = title;
    window.addEventListener('afterprint', cleanup);
    var pages = estimateResumePages(resume);
    toast('预计约 ' + pages + ' 页。已打开打印窗口，请在打印设置中选择「另存为 PDF」。');
    setTimeout(function () {
      window.print();
    }, 30);
    setTimeout(cleanup, 60000);
  }

  function estimateResumePages(resume) {
    if (!resume || !resumeHasContent(resume)) return 1;
    var holder = document.getElementById('resume-measure');
    if (!holder) {
      holder = document.createElement('div');
      holder.id = 'resume-measure';
      holder.className = 'resume-measure';
      document.body.appendChild(holder);
    }
    holder.innerHTML = resumeDocHTML(resume);
    var doc = holder.querySelector('.resume-doc');
    var height = doc ? doc.scrollHeight : 0;
    holder.innerHTML = '';
    return Math.max(1, Math.ceil((height || 1123) / 1123));
  }

  function downloadBlob(filename, blob) {
    try {
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return true;
    } catch (error) {
      return false;
    }
  }

  /* ---------- DOCX 导出 ---------- */

  function xmlEscape(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function docxRun(text, options) {
    options = options || {};
    var props = [];
    if (options.bold) props.push('<w:b/>');
    if (options.size) props.push('<w:sz w:val="' + Number(options.size) + '"/>');
    if (options.color) props.push('<w:color w:val="' + options.color + '"/>');
    var rPr = props.length ? '<w:rPr>' + props.join('') + '</w:rPr>' : '';
    return '<w:r>' + rPr + '<w:t xml:space="preserve">' + xmlEscape(text) + '</w:t></w:r>';
  }

  function docxParagraphRuns(runs, options) {
    options = options || {};
    var props = [];
    if (options.style) props.push('<w:pStyle w:val="' + options.style + '"/>');
    if (options.spacing) {
      props.push('<w:spacing w:before="' + options.spacing[0] + '" w:after="' + options.spacing[1] + '"/>');
    }
    if (options.indent != null) props.push('<w:ind w:left="' + options.indent + '"/>');
    if (options.shading) props.push('<w:shd w:val="clear" w:color="auto" w:fill="' + options.shading + '"/>');
    if (options.border) {
      props.push('<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="' + options.border + '"/></w:pBdr>');
    }
    var pPr = props.length ? '<w:pPr>' + props.join('') + '</w:pPr>' : '';
    return '<w:p>' + pPr + runs.join('') + '</w:p>';
  }

  function docxParagraphText(text, paragraphOptions, runOptions) {
    var lines = String(text || '').split(/\n+/).filter(Boolean);
    return lines.map(function (line) {
      return docxParagraphRuns([docxRun(line, runOptions)], paragraphOptions);
    }).join('');
  }

  function docxLabelValue(label, value, options) {
    if (value == null || value === '') return '';
    return docxParagraphRuns([
      docxRun(label + '：', { bold: true, size: 21 }),
      docxRun(String(value).replace(/\n+/g, ' '), { size: 21 })
    ], options || { spacing: [0, 20] });
  }

  function docxSectionHeading(title) {
    return docxParagraphRuns([docxRun(title, { bold: true, size: 26, color: '2F6B5F' })], {
      style: 'Heading1',
      spacing: [240, 80],
      shading: 'E8F3EF'
    });
  }

  function docxSubHeading(title, period) {
    var runs = [docxRun(title, { bold: true, size: 23, color: '5A4A3A' })];
    if (period) runs.push(docxRun('　　' + period, { size: 21, color: '6B5947' }));
    return docxParagraphRuns(runs, { style: 'Heading2', spacing: [140, 30] });
  }

  function docxProjectHeading(title) {
    return docxParagraphRuns([docxRun(title, { bold: true, size: 22, color: '5A4A3A' })], {
      style: 'Heading3',
      spacing: [100, 20]
    });
  }

  function docxBullet(runs) {
    return docxParagraphRuns([docxRun('• ', { size: 21 })].concat(runs), { indent: 360, spacing: [0, 20] });
  }

  function buildDocxDocumentXml(resume) {
    var basics = resumeBasics(resume);
    var body = [];
    body.push(docxParagraphRuns([docxRun(basics.name || RESUME_EMPTY_NAME, { bold: true, size: 48, color: '5A4A3A' })], {
      style: 'Title',
      spacing: [0, 80],
      border: 'D4C49A'
    }));
    body.push(docxParagraphRuns([
      docxRun('求职岗位：', { bold: true, size: 22, color: '2F6B5F' }),
      docxRun(basics.targetRole || RESUME_EMPTY_TARGET, { size: 22, color: '2F6B5F' })
    ], { spacing: [0, 80] }));

    var infoRuns = [];
    if (basics.age != null) {
      if (infoRuns.length) infoRuns.push(docxRun('　　', { size: 21 }));
      infoRuns.push(docxRun('年龄：', { bold: true, size: 21 }), docxRun(String(basics.age), { size: 21 }));
    }
    if (basics.politicalStatus) {
      if (infoRuns.length) infoRuns.push(docxRun('　　', { size: 21 }));
      infoRuns.push(docxRun('政治面貌：', { bold: true, size: 21 }), docxRun(basics.politicalStatus, { size: 21 }));
    }
    if (infoRuns.length) body.push(docxParagraphRuns(infoRuns, { spacing: [0, 30] }));

    var contactRuns = [];
    if (basics.phone) {
      contactRuns.push(docxRun('电话：', { bold: true, size: 21 }), docxRun(basics.phone, { size: 21 }));
    }
    if (basics.email) {
      if (contactRuns.length) contactRuns.push(docxRun('　　', { size: 21 }));
      contactRuns.push(docxRun('邮箱：', { bold: true, size: 21 }), docxRun(basics.email, { size: 21 }));
    }
    if (contactRuns.length) body.push(docxParagraphRuns(contactRuns, { spacing: [0, 100] }));

    if (resume.summary) {
      body.push(docxSectionHeading('个人简介'));
      body.push(docxParagraphText(resume.summary, { spacing: [0, 30] }, { size: 21 }));
    }

    var skills = (resume.skillGroups || []).filter(function (item) { return item.content; });
    if (skills.length) {
      body.push(docxSectionHeading('专业技能'));
      skills.forEach(function (item) {
        var runs = [];
        if (item.label) {
          runs.push(docxRun(item.label, { bold: true, size: 21 }), docxRun('：', { bold: true, size: 21 }));
        }
        runs.push(docxRun(item.content, { size: 21 }));
        body.push(docxBullet(runs));
      });
    }

    var educations = (resume.educations || []).filter(function (item) { return item.school; });
    if (educations.length) {
      body.push(docxSectionHeading('教育背景'));
      educations.forEach(function (item) {
        var title = [item.school, item.major].filter(Boolean).join(' · ');
        if (item.degree && item.degree !== '不填') title += '（' + item.degree + '）';
        body.push(docxSubHeading(title, ''));
        body.push(docxLabelValue('时间', item.period));
        body.push(docxLabelValue('主修课程', item.courses));
        body.push(docxLabelValue('绩点 / 排名', item.gpa));
        body.push(docxLabelValue('荣誉与职务', item.honors));
      });
    }

    var experiences = (resume.experiences || []).filter(function (exp) {
      return exp.company || exp.role || (exp.projects || []).length;
    });
    if (experiences.length) {
      body.push(docxSectionHeading('工作经历'));
      experiences.forEach(function (exp) {
        var title = [exp.company, exp.role].filter(Boolean).join(' · ') || '未填写公司';
        body.push(docxSubHeading(title, ''));
        body.push(docxLabelValue('时间', exp.period));
        (exp.projects || []).forEach(function (project) {
          if (!project.name && !project.background && !(project.mainWork || []).length &&
              !project.implementation && !(project.results || []).length) return;
          body.push(docxProjectHeading(project.name || '未命名项目'));
          body.push(docxLabelValue('项目时间', project.period));
          if (project.background) {
            body.push(docxParagraphRuns([
              docxRun('项目背景：', { bold: true, size: 21 }),
              docxRun(project.background.replace(/\n+/g, ' '), { size: 21 })
            ], { spacing: [0, 20] }));
          }
          if ((project.mainWork || []).length) {
            body.push(docxParagraphRuns([docxRun('主要工作', { bold: true, size: 21 })], { spacing: [60, 20] }));
            project.mainWork.forEach(function (work, index) {
              body.push(docxParagraphRuns([
                docxRun((index + 1) + '. ', { bold: true, size: 21 }),
                docxRun(work.title || '主要工作', { bold: true, size: 21 })
              ], { indent: 360, spacing: [0, 20] }));
              (work.details || []).forEach(function (detail, detailIndex) {
                body.push(docxParagraphRuns([
                  docxRun(String.fromCharCode(97 + (detailIndex % 26)) + '. ', { size: 21 }),
                  docxRun(detail, { size: 21 })
                ], { indent: 720, spacing: [0, 10] }));
              });
            });
          }
          if (project.implementation) {
            body.push(docxParagraphRuns([
              docxRun('系统实现与部署：', { bold: true, size: 21 }),
              docxRun(project.implementation.replace(/\n+/g, ' '), { size: 21 })
            ], { spacing: [40, 20] }));
          }
          if ((project.results || []).length) {
            body.push(docxParagraphRuns([docxRun('项目成果', { bold: true, size: 21 })], { spacing: [60, 20] }));
            project.results.forEach(function (result) {
              body.push(docxBullet([docxRun(result, { size: 21 })]));
            });
          }
        });
      });
    }

    var selfEvaluation = (resume.selfEvaluation || []).filter(Boolean);
    if (selfEvaluation.length) {
      body.push(docxSectionHeading('自我评价'));
      selfEvaluation.forEach(function (item) {
        body.push(docxBullet([docxRun(item, { size: 21 })]));
      });
    }

    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
      '<w:body>',
      body.join(''),
      '<w:sectPr>',
      '  <w:pgSz w:w="11906" w:h="16838"/>',
      '  <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="720" w:footer="720" w:gutter="0"/>',
      '</w:sectPr>',
      '</w:body>',
      '</w:document>'
    ].join('');
  }

  function docxStylesXml() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">',
      '<w:docDefaults>',
      '  <w:rPrDefault><w:rPr><w:rFonts w:ascii="Quicksand" w:eastAsia="Noto Sans SC" w:hAnsi="Quicksand"/><w:sz w:val="21"/><w:color w:val="5A4A3A"/><w:lang w:eastAsia="zh-CN"/></w:rPr></w:rPrDefault>',
      '  <w:pPrDefault><w:pPr><w:spacing w:after="40" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault>',
      '</w:docDefaults>',
      '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>',
      '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:qFormat/><w:rPr><w:b/><w:sz w:val="48"/><w:color w:val="5A4A3A"/></w:rPr></w:style>',
      '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:qFormat/><w:rPr><w:b/><w:sz w:val="26"/><w:color w:val="2F6B5F"/></w:rPr></w:style>',
      '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:qFormat/><w:rPr><w:b/><w:sz w:val="23"/><w:color w:val="5A4A3A"/></w:rPr></w:style>',
      '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:qFormat/><w:rPr><w:b/><w:sz w:val="22"/><w:color w:val="5A4A3A"/></w:rPr></w:style>',
      '</w:styles>'
    ].join('');
  }

  function docxContentTypes() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>',
      '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>',
      '</Types>'
    ].join('');
  }

  function docxRootRels() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>',
      '</Relationships>'
    ].join('');
  }

  function docxDocRels() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
      '</Relationships>'
    ].join('');
  }

  function exportDocx(resume) {
    if (!resume) return;
    if (resumeHasPlaceholder(resume)) {
      toast('请先填写姓名和求职岗位再导出。');
      return;
    }
    if (!window.JSZip) {
      toast('当前页面没有加载 DOCX 导出库，请刷新后重试。');
      return;
    }
    try {
      var zip = new window.JSZip();
      zip.file('[Content_Types].xml', docxContentTypes());
      zip.folder('_rels').file('.rels', docxRootRels());
      var word = zip.folder('word');
      word.file('document.xml', buildDocxDocumentXml(resume));
      word.file('styles.xml', docxStylesXml());
      word.folder('_rels').file('document.xml.rels', docxDocRels());
      var filename = resumeFileBase(resume) + '.docx';
      zip.generateAsync({
        type: 'blob',
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        compression: 'DEFLATE'
      }).then(function (blob) {
        if (downloadBlob(filename, blob)) toast('DOCX 已下载：' + filename);
        else toast('下载被拦截，请允许本站下载后重试。');
      }).catch(function () {
        toast('DOCX 生成失败，请重试。');
      });
    } catch (error) {
      toast('DOCX 生成失败，请重试。');
    }
  }

  /* ---------- DOCX 导入 ---------- */

  var DOCX_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

  function docxElements(parent, local) {
    var list = parent.getElementsByTagNameNS(DOCX_NS, local);
    if (list.length) return list;
    list = parent.getElementsByTagName('w:' + local);
    if (list.length) return list;
    return parent.getElementsByTagName(local);
  }

  function docxFirst(parent, local) {
    return docxElements(parent, local)[0] || null;
  }

  function docxStyleLevels(stylesXml) {
    var levels = {};
    if (!stylesXml) return levels;
    try {
      var doc = new DOMParser().parseFromString(stylesXml, 'application/xml');
      var styles = docxElements(doc, 'style');
      Array.prototype.forEach.call(styles, function (style) {
        var id = style.getAttributeNS(DOCX_NS, 'styleId') || style.getAttribute('w:styleId') || '';
        var nameEl = docxFirst(style, 'name');
        var name = nameEl
          ? (nameEl.getAttributeNS(DOCX_NS, 'val') || nameEl.getAttribute('w:val') || '')
          : '';
        if (!id) return;
        var styleName = name.trim().toLowerCase().replace(/\s+/g, ' ');
        var styleId = id.trim().toLowerCase();
        if (styleName === 'title' || styleId === 'title') levels[id] = 0;
        else if (/^(heading\s*1|标题\s*1)$/.test(styleName) || styleId === 'heading1') levels[id] = 1;
        else if (/^(heading\s*2|标题\s*2)$/.test(styleName) || styleId === 'heading2') levels[id] = 2;
        else if (/^(heading\s*3|标题\s*3)$/.test(styleName) || styleId === 'heading3') levels[id] = 3;
        else if (/^(heading\s*4|标题\s*4)$/.test(styleName) || styleId === 'heading4') levels[id] = 4;
      });
    } catch (error) {
      return levels;
    }
    return levels;
  }

  function docxXmlToMarkdown(xml, styleLevels) {
    var parser = new DOMParser();
    var doc = parser.parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) {
      throw new Error('DOCX 内容无法解析。');
    }
    var paragraphs = docxElements(doc, 'p');
    var lines = [];
    var hasName = false;
    Array.prototype.forEach.call(paragraphs, function (paragraph) {
      var texts = docxElements(paragraph, 't');
      var text = '';
      Array.prototype.forEach.call(texts, function (item) { text += item.textContent || ''; });
      text = text.replace(/\s+/g, ' ').trim();
      if (!text) return;

      var styleEl = docxFirst(paragraph, 'pStyle');
      var style = styleEl
        ? (styleEl.getAttributeNS(DOCX_NS, 'val') || styleEl.getAttribute('w:val') || '')
        : '';
      var styleKey = String(style);
      var level = Object.prototype.hasOwnProperty.call(styleLevels, styleKey) ? styleLevels[styleKey] : null;
      if (level == null) {
        var lower = styleKey.toLowerCase();
        if (lower === 'title') level = 0;
        else if (/heading\s*1|标题\s*1/.test(lower)) level = 1;
        else if (/heading\s*2|标题\s*2/.test(lower)) level = 2;
        else if (/heading\s*3|标题\s*3/.test(lower)) level = 3;
        else if (/heading\s*4|标题\s*4/.test(lower)) level = 4;
      }
      if (level != null) {
        lines.push(new Array(level + 2).join('#') + ' ' + text);
        if (level === 0) hasName = true;
        return;
      }
      if (/^(个人信息|基本信息)$/.test(text)) return;
      if (/^(个人简历|简历|resume)$/i.test(text)) return;
      if (/^(专业技能|技能|教育背景|教育经历|工作经历|工作经验|项目经历|自我评价|个人评价)$/.test(text)) {
        lines.push('## ' + text);
        return;
      }
      if (/^项目[一二三四五六七八九十\d]*[：:]/.test(text)) {
        lines.push('#### ' + text.replace(/^项目[一二三四五六七八九十\d]*[：:]\s*/, ''));
        return;
      }
      var numbering = docxElements(paragraph, 'numPr').length;
      var isBullet = numbering || /^[•⚫●▪◦·]/.test(text) || /^[-*+]\s+/.test(text);
      if (!hasName && !isBullet && !parseMarkdownLabel(text)) {
        lines.push('# ' + text);
        hasName = true;
        return;
      }
      if (isBullet) {
        lines.push('- ' + text.replace(/^([•⚫●▪◦·]|[-*+]\s*)/, ''));
        return;
      }
      lines.push(text);
    });
    return lines.join('\n');
  }

  function extractDocxMarkdown(file) {
    if (!window.JSZip) {
      return Promise.reject(new Error('当前页面没有加载 DOCX 解析库。'));
    }
    return file.arrayBuffer().then(function (buffer) {
      return window.JSZip.loadAsync(buffer);
    }).then(function (zip) {
      var documentEntry = zip.file('word/document.xml');
      if (!documentEntry) throw new Error('这不是有效的 DOCX 文件。');
      var stylesEntry = zip.file('word/styles.xml');
      return Promise.all([
        documentEntry.async('string'),
        stylesEntry ? stylesEntry.async('string') : Promise.resolve('')
      ]);
    }).then(function (results) {
      return docxXmlToMarkdown(results[0], docxStyleLevels(results[1]));
    });
  }

  /* ---------- 编辑器 ---------- */

  function editorInput(label, field, value, options) {
    options = options || {};
    return [
      '<label class="form-field' + (options.full ? ' form-field--full' : '') + '">',
      '  <span class="form-label">' + esc(label) + (options.required ? '<span class="req" aria-hidden="true"> *</span>' : '') + '</span>',
      '  <input class="input" data-e="' + esc(field) + '" type="' + esc(options.type || 'text') + '" value="' + esc(value == null ? '' : value) + '"',
      options.maxlength ? ' maxlength="' + Number(options.maxlength) + '"' : '',
      options.min != null ? ' min="' + esc(options.min) + '"' : '',
      options.max != null ? ' max="' + esc(options.max) + '"' : '',
      options.required ? ' required' : '',
      options.placeholder ? ' placeholder="' + esc(options.placeholder) + '"' : '',
      '>',
      options.hint ? '  <span class="form-hint">' + esc(options.hint) + '</span>' : '',
      '</label>'
    ].join('');
  }

  function editorTextarea(label, field, value, options) {
    options = options || {};
    return [
      '<label class="form-field form-field--full">',
      '  <span class="form-label">' + esc(label) + (options.required ? '<span class="req" aria-hidden="true"> *</span>' : '') + '</span>',
      '  <textarea class="input textarea" data-e="' + esc(field) + '" rows="' + (options.rows || 3) + '"',
      options.maxlength ? ' maxlength="' + Number(options.maxlength) + '"' : '',
      options.placeholder ? ' placeholder="' + esc(options.placeholder) + '"' : '',
      '>' + esc(value == null ? '' : value) + '</textarea>',
      options.hint ? '  <span class="form-hint">' + esc(options.hint) + '</span>' : '',
      '</label>'
    ].join('');
  }

  function editorSelect(label, field, value, choices, options) {
    options = options || {};
    return [
      '<label class="form-field' + (options.full ? ' form-field--full' : '') + '">',
      '  <span class="form-label">' + esc(label) + '</span>',
      '  <select class="input" data-e="' + esc(field) + '">',
      choices.map(function (item) {
        return '<option value="' + esc(item[0]) + '"' + (String(item[0]) === String(value) ? ' selected' : '') + '>' + esc(item[1]) + '</option>';
      }).join(''),
      '  </select>',
      '</label>'
    ].join('');
  }

  function repField(label, field, value, maxlength, options) {
    options = options || {};
    return [
      '<label class="form-field' + (options.full ? ' form-field--full' : '') + '">',
      '  <span class="form-label">' + esc(label) + '</span>',
      '  <input class="input" data-f="' + esc(field) + '" value="' + esc(value == null ? '' : value) + '"' + (maxlength ? ' maxlength="' + Number(maxlength) + '"' : '') + '>',
      '</label>'
    ].join('');
  }

  function repTextarea(label, field, value, rows, maxlength, options) {
    options = options || {};
    return [
      '<label class="form-field form-field--full">',
      '  <span class="form-label">' + esc(label) + '</span>',
      '  <textarea class="input textarea" data-f="' + esc(field) + '" rows="' + (rows || 3) + '"' + (maxlength ? ' maxlength="' + Number(maxlength) + '"' : '') + '>' + esc(value == null ? '' : value) + '</textarea>',
      options.hint ? '  <span class="form-hint">' + esc(options.hint) + '</span>' : '',
      '</label>'
    ].join('');
  }

  function repSelect(label, field, value, choices) {
    return [
      '<label class="form-field">',
      '  <span class="form-label">' + esc(label) + '</span>',
      '  <select class="input" data-f="' + esc(field) + '">',
      choices.map(function (item) {
        return '<option value="' + esc(item[0]) + '"' + (String(item[0]) === String(value) ? ' selected' : '') + '>' + esc(item[1]) + '</option>';
      }).join(''),
      '  </select>',
      '</label>'
    ].join('');
  }

  function repActions() {
    return [
      '<div class="rep-actions">',
      '  <button class="link-btn" type="button" data-action="rep-up">上移</button>',
      '  <button class="link-btn" type="button" data-action="rep-down">下移</button>',
      '  <button class="link-btn link-btn--danger" type="button" data-action="rep-remove">移除</button>',
      '</div>'
    ].join('');
  }

  function skillRowHTML(item) {
    item = item || {};
    return [
      '<fieldset class="repeat-row" data-rep="skill"' + (item.id ? ' data-id="' + esc(item.id) + '"' : '') + '>',
      '  <legend class="repeat-legend">技能组</legend>',
      '  <div class="form-grid">',
      repField('分类名', 'label', item.label, 20),
      repField('说明（必填）', 'content', item.content, 300, { full: true }),
      '  </div>',
      repActions(),
      '</fieldset>'
    ].join('');
  }

  function educationRowHTML(item) {
    item = item || {};
    return [
      '<fieldset class="repeat-row" data-rep="education"' + (item.id ? ' data-id="' + esc(item.id) + '"' : '') + '>',
      '  <legend class="repeat-legend">教育背景</legend>',
      '  <div class="form-grid">',
      repField('时间', 'period', item.period, 30),
      repField('学校（必填）', 'school', item.school, 40),
      repField('专业', 'major', item.major, 40),
      repSelect('学历', 'degree', item.degree || '不填', Data.RESUME_DEGREES.map(function (degree) { return [degree, degree]; })),
      repField('主修课程', 'courses', item.courses, 300, { full: true }),
      repField('绩点 / 排名', 'gpa', item.gpa, 100),
      repField('荣誉与职务', 'honors', item.honors, 300, { full: true }),
      '  </div>',
      repActions(),
      '</fieldset>'
    ].join('');
  }

  function mainWorkRowHTML(item) {
    item = item || {};
    return [
      '<fieldset class="repeat-row repeat-row--nested2" data-rep="work"' + (item.id ? ' data-id="' + esc(item.id) + '"' : '') + '>',
      '  <legend class="repeat-legend">主要工作</legend>',
      '  <div class="form-grid">',
      repField('标题（必填）', 'title', item.title, 60, { full: true }),
      repTextarea('细节（每行一条）', 'details', (item.details || []).join('\n'), 3, 2400, { hint: '最多 8 条，每条不超过 300 字。' }),
      '  </div>',
      repActions(),
      '</fieldset>'
    ].join('');
  }

  function projectRowHTML(item) {
    item = item || {};
    return [
      '<fieldset class="repeat-row repeat-row--nested" data-rep="project"' + (item.id ? ' data-id="' + esc(item.id) + '"' : '') + '>',
      '  <legend class="repeat-legend">项目</legend>',
      '  <div class="form-grid">',
      repField('项目名称（必填）', 'name', item.name, 60),
      repField('项目时间', 'period', item.period, 30),
      repTextarea('项目背景', 'background', item.background, 3, 500),
      '  </div>',
      '  <div class="nested-head"><h4>主要工作</h4><button class="btn btn-quiet btn-small" type="button" data-action="add-work">添加主要工作</button></div>',
      '  <div data-main-list>' + (item.mainWork || []).map(mainWorkRowHTML).join('') + '</div>',
      repTextarea('系统实现与部署', 'implementation', item.implementation, 3, 800),
      repTextarea('项目成果（每行一条）', 'results', (item.results || []).join('\n'), 3, 2000, { hint: '最多 10 条，每条不超过 200 字。' }),
      repActions(),
      '</fieldset>'
    ].join('');
  }

  function experienceRowHTML(item) {
    item = item || {};
    return [
      '<fieldset class="repeat-row repeat-row--nested" data-rep="experience"' + (item.id ? ' data-id="' + esc(item.id) + '"' : '') + '>',
      '  <legend class="repeat-legend">工作经历</legend>',
      '  <div class="form-grid">',
      repField('公司 / 组织（必填）', 'company', item.company, 40),
      repField('职位 / 角色', 'role', item.role, 40),
      repField('时间', 'period', item.period, 30, { full: true }),
      '  </div>',
      '  <div class="nested-head"><h4>项目</h4><button class="btn btn-quiet btn-small" type="button" data-action="add-project">添加项目</button></div>',
      '  <div data-project-list>' + (item.projects || []).map(projectRowHTML).join('') + '</div>',
      repActions(),
      '</fieldset>'
    ].join('');
  }

  function photoBlockHTML(photo) {
    return [
      '<div class="photo-field">',
      '  <div class="photo-preview" data-photo-preview>',
      photo
        ? '<img src="' + esc(photo) + '" alt="个人照片预览">'
        : '<span>未选择照片</span>',
      '  </div>',
      '  <div class="photo-actions">',
      '    <button class="btn btn-quiet btn-small" type="button" data-action="choose-photo">选择照片</button>',
      '    <button class="btn btn-quiet btn-small" type="button" data-action="remove-photo">移除照片</button>',
      '    <p class="form-hint">JPEG / PNG / WebP，源文件不超过 5MB；压缩后不超过 200KB。照片只保存在本地。</p>',
      '  </div>',
      '  <input class="sr-only" type="file" accept="image/jpeg,image/png,image/webp" data-photo-input>',
      '  <input type="hidden" data-photo-value value="' + esc(photo || '') + '">',
      '</div>'
    ].join('');
  }

  function blankResume(state) {
    var latest = state.resumes.filter(function (item) { return item.tag !== '已归档'; }).sort(byUpdatedDesc)[0];
    var basics = latest ? resumeBasics(latest) : {};
    return {
      id: '',
      name: '',
      tag: '草稿',
      source: 'manual',
      createdAt: Data.today(),
      updatedAt: Data.today(),
      basics: {
        name: basics.name || state.profile.name || '',
        targetRole: '',
        age: null,
        politicalStatus: '',
        phone: basics.phone || '',
        email: basics.email || state.profile.email || '',
        photo: ''
      },
      summary: '',
      skillGroups: [],
      educations: [],
      experiences: [],
      selfEvaluation: [],
      unmapped: []
    };
  }

  function editorPageHTML(resume, isNew, showPreview) {
    return [
      '<form id="resume-editor" class="resume-editor-page" novalidate>',
      '  <div class="editor-bar">',
      '    <button class="btn btn-quiet" type="button" data-action="editor-back">返回</button>',
      '    <div class="editor-bar-title">',
      '      <h1>' + (isNew ? '新建简历版本' : '编辑简历版本') + '</h1>',
      '      <p>内容只保存在当前浏览器；保存后回到预览。</p>',
      '    </div>',
      '    <button class="btn btn-quiet" type="button" data-action="toggle-editor-preview" aria-pressed="' + (showPreview ? 'true' : 'false') + '">' + (showPreview ? '隐藏预览' : '显示预览') + '</button>',
      '    <button class="btn btn-primary" type="submit">保存</button>',
      '  </div>',
      '  <div class="editor-layout' + (showPreview ? ' has-preview' : '') + '">',
      '    <nav class="editor-nav" aria-label="简历章节">',
      '      <a href="#edit-basics">基本信息</a>',
      '      <a href="#edit-summary">个人简介</a>',
      '      <a href="#edit-skills">专业技能</a>',
      '      <a href="#edit-education">教育背景</a>',
      '      <a href="#edit-experience">工作经历</a>',
      '      <a href="#edit-self">自我评价</a>',
      resume.unmapped.length ? '      <a href="#edit-unmapped">待整理内容</a>' : '',
      '    </nav>',
      '    <div class="editor-main">',
      '      <div class="editor-error" data-editor-error role="alert" hidden></div>',
      '      <section class="editor-section" id="edit-basics">',
      '        <div class="editor-section-head"><h2>基本信息</h2><p>姓名和求职岗位必填；联系方式可选。</p></div>',
      '        <div class="form-grid">',
      editorInput('版本名称', 'version.name', resume.name, { required: true, maxlength: 50, placeholder: '例如：Agent 应用开发 · 默认版' }),
      editorInput('姓名', 'basics.name', resume.basics.name, { required: true, maxlength: 20 }),
      editorInput('求职岗位', 'basics.targetRole', resume.basics.targetRole, { required: true, maxlength: 40, placeholder: '例如：AI Agent 应用开发工程师' }),
      editorInput('年龄', 'basics.age', resume.basics.age == null ? '' : resume.basics.age, { type: 'number', min: 16, max: 70 }),
      editorInput('政治面貌', 'basics.politicalStatus', resume.basics.politicalStatus, { maxlength: 20 }),
      editorInput('电话', 'basics.phone', resume.basics.phone, { maxlength: 20 }),
      editorInput('邮箱', 'basics.email', resume.basics.email, { maxlength: 80, type: 'email' }),
      '        </div>',
      photoBlockHTML(resume.basics.photo),
      '      </section>',
      '      <section class="editor-section" id="edit-summary">',
      '        <div class="editor-section-head"><h2>个人简介</h2><p>可选，用两三句话概括你的方向和优势。</p></div>',
      editorTextarea('个人简介', 'summary', resume.summary, { rows: 3, maxlength: 300 }),
      '      </section>',
      '      <section class="editor-section" id="edit-skills">',
      '        <div class="editor-section-head"><h2>专业技能</h2><button class="btn btn-quiet btn-small" type="button" data-action="add-skill">添加技能组</button></div>',
      '        <div data-skill-list>' + (resume.skillGroups || []).map(skillRowHTML).join('') + '</div>',
      '        <p class="form-hint">最多 10 组；没有内容的空行在保存时忽略。</p>',
      '      </section>',
      '      <section class="editor-section" id="edit-education">',
      '        <div class="editor-section-head"><h2>教育背景</h2><button class="btn btn-quiet btn-small" type="button" data-action="add-education">添加教育经历</button></div>',
      '        <div data-education-list>' + (resume.educations || []).map(educationRowHTML).join('') + '</div>',
      '      </section>',
      '      <section class="editor-section" id="edit-experience">',
      '        <div class="editor-section-head"><h2>工作经历与项目</h2><button class="btn btn-quiet btn-small" type="button" data-action="add-experience">添加工作经历</button></div>',
      '        <div data-experience-list>' + (resume.experiences || []).map(experienceRowHTML).join('') + '</div>',
      '        <p class="form-hint">没有正式工作经历时，可以把课程项目或开源项目填在这里。</p>',
      '      </section>',
      '      <section class="editor-section" id="edit-self">',
      '        <div class="editor-section-head"><h2>自我评价</h2><p>一行一条，最多 10 条。</p></div>',
      editorTextarea('自我评价', 'selfEvaluation', (resume.selfEvaluation || []).join('\n'), { rows: 4, maxlength: 2000, hint: '每行一条，每条不超过 200 字。' }),
      '      </section>',
      resume.unmapped.length
        ? [
            '      <section class="editor-section" id="edit-unmapped">',
            '        <div class="editor-section-head"><h2>待整理内容</h2><p>导入时未能归类的内容，不会进入简历正文。</p></div>',
            resume.unmapped.map(function (item) {
              return '<div class="unmapped-block" data-unmapped data-id="' + esc(item.id) + '"><p class="unmapped-section">' + esc(item.section || '未识别') + '</p><p>' + escMultiline(item.text) + '</p><button class="link-btn link-btn--danger" type="button" data-action="remove-unmapped" data-id="' + esc(item.id) + '">移除这段</button></div>';
            }).join(''),
            '      </section>'
          ].join('')
        : '',
      '    </div>',
      '    <aside class="editor-preview-panel" data-editor-preview-panel' + (showPreview ? '' : ' hidden') + '>',
      '      <div class="editor-preview-head"><h2>实时预览</h2><p data-editor-page-hint>预计约 1 页</p></div>',
      '      <div class="editor-preview-body" data-editor-preview-body></div>',
      '    </aside>',
      '  </div>',
      '</form>'
    ].join('');
  }

  function editorSnapshot(form) {
    var parts = [];
    form.querySelectorAll('[data-e],[data-f]').forEach(function (element) {
      parts.push((element.dataset.e || element.dataset.f || '') + '=' + element.value);
    });
    form.querySelectorAll('[data-unmapped]').forEach(function (element) {
      parts.push('unmapped=' + (element.dataset.id || ''));
    });
    var photo = form.querySelector('[data-photo-value]');
    if (photo) parts.push('photo=' + photo.value);
    return parts.join('&');
  }

  function valField(container, field) {
    var element = container.querySelector('[data-f="' + field + '"]');
    return element ? element.value : '';
  }

  function readSkillRows(form) {
    return Array.prototype.slice.call(form.querySelectorAll('[data-rep="skill"]')).map(function (row) {
      return {
        id: row.dataset.id || '',
        label: valField(row, 'label'),
        content: valField(row, 'content')
      };
    }).filter(function (item) { return item.label || item.content; });
  }

  function readEducationRows(form) {
    return Array.prototype.slice.call(form.querySelectorAll('[data-rep="education"]')).map(function (row) {
      return {
        id: row.dataset.id || '',
        period: valField(row, 'period'),
        school: valField(row, 'school'),
        major: valField(row, 'major'),
        degree: valField(row, 'degree') || '不填',
        courses: valField(row, 'courses'),
        gpa: valField(row, 'gpa'),
        honors: valField(row, 'honors')
      };
    }).filter(function (item) {
      return item.period || item.school || item.major || item.courses || item.gpa || item.honors;
    });
  }

  function readProjectRows(expRow) {
    return Array.prototype.slice.call(expRow.querySelectorAll('[data-rep="project"]')).map(function (row) {
      return {
        id: row.dataset.id || '',
        name: valField(row, 'name'),
        period: valField(row, 'period'),
        background: valField(row, 'background'),
        mainWork: Array.prototype.slice.call(row.querySelectorAll('[data-rep="work"]')).map(function (workRow) {
          return {
            id: workRow.dataset.id || '',
            title: valField(workRow, 'title'),
            details: splitLines(valField(workRow, 'details'))
          };
        }).filter(function (work) { return work.title || work.details.length; }),
        implementation: valField(row, 'implementation'),
        results: splitLines(valField(row, 'results'))
      };
    }).filter(function (project) {
      return project.name || project.period || project.background || project.mainWork.length ||
        project.implementation || project.results.length;
    });
  }

  function readExperienceRows(form) {
    return Array.prototype.slice.call(form.querySelectorAll('[data-rep="experience"]')).map(function (row) {
      return {
        id: row.dataset.id || '',
        company: valField(row, 'company'),
        role: valField(row, 'role'),
        period: valField(row, 'period'),
        projects: readProjectRows(row)
      };
    }).filter(function (exp) {
      return exp.company || exp.role || exp.period || exp.projects.length;
    });
  }

  function editorError(message, field) {
    var error = new Error(message);
    error.field = field || null;
    return error;
  }

  function validateAndReadResume(form, draft) {
    var versionName = form.querySelector('[data-e="version.name"]').value.trim();
    if (!versionName || versionName.length > 50) {
      throw editorError('请输入 1–50 个字符的版本名称。', form.querySelector('[data-e="version.name"]'));
    }
    var stateNow = Data.getState();
    var duplicate = stateNow.resumes.some(function (item) {
      return item.id !== draft.id && item.name.toLowerCase() === versionName.toLowerCase();
    });
    if (duplicate) {
      throw editorError('已有同名版本。', form.querySelector('[data-e="version.name"]'));
    }

    var name = form.querySelector('[data-e="basics.name"]').value.trim();
    if (!name || name.length > 20) {
      throw editorError('请输入 1–20 个字符的姓名。', form.querySelector('[data-e="basics.name"]'));
    }
    var targetRole = form.querySelector('[data-e="basics.targetRole"]').value.trim();
    if (!targetRole || targetRole.length > 40) {
      throw editorError('请输入 1–40 个字符的求职岗位。', form.querySelector('[data-e="basics.targetRole"]'));
    }
    var ageValue = form.querySelector('[data-e="basics.age"]').value.trim();
    var age = null;
    if (ageValue) {
      age = Number(ageValue);
      if (!isFinite(age) || Math.floor(age) !== age || age < 16 || age > 70) {
        throw editorError('年龄需为 16–70 的整数。', form.querySelector('[data-e="basics.age"]'));
      }
    }
    var phone = form.querySelector('[data-e="basics.phone"]').value.trim();
    if (phone && !/^[0-9+\-()\s]{6,20}$/.test(phone)) {
      throw editorError('电话只能包含数字、空格、+、- 和括号，长度 6–20。', form.querySelector('[data-e="basics.phone"]'));
    }
    var email = form.querySelector('[data-e="basics.email"]').value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw editorError('请输入有效的邮箱地址。', form.querySelector('[data-e="basics.email"]'));
    }
    var summary = form.querySelector('[data-e="summary"]').value.trim();
    if (summary.length > 300) {
      throw editorError('个人简介不能超过 300 字。', form.querySelector('[data-e="summary"]'));
    }

    var skillRows = readSkillRows(form);
    if (skillRows.length > 10) {
      throw editorError('专业技能最多 10 组。');
    }
    skillRows.forEach(function (item) {
      if (!item.content) {
        throw editorError('请填写技能说明。', form.querySelector('[data-rep="skill"] [data-f="content"]'));
      }
      if (item.label.length > 20 || item.content.length > 300) {
        throw editorError('技能分类名不超过 20 字，说明不超过 300 字。');
      }
    });

    var educationRows = readEducationRows(form);
    if (educationRows.length > 6) {
      throw editorError('教育背景最多 6 条。');
    }
    educationRows.forEach(function (item) {
      if (!item.school) {
        throw editorError('请填写学校名称。', form.querySelector('[data-rep="education"] [data-f="school"]'));
      }
      if (item.period.length > 30 || item.school.length > 40 || item.major.length > 40 ||
          item.courses.length > 300 || item.gpa.length > 100 || item.honors.length > 300) {
        throw editorError('教育背景中有字段超过长度限制。');
      }
    });

    var experienceRows = readExperienceRows(form);
    if (experienceRows.length > 10) {
      throw editorError('工作经历最多 10 条。');
    }
    var projectTotal = 0;
    experienceRows.forEach(function (exp) {
      if (!exp.company) {
        throw editorError('请填写公司或组织名称。', form.querySelector('[data-rep="experience"] [data-f="company"]'));
      }
      if (exp.company.length > 40 || exp.role.length > 40 || exp.period.length > 30) {
        throw editorError('工作经历中有字段超过长度限制。');
      }
      if (exp.projects.length > 8) {
        throw editorError('每段工作经历最多 8 个项目。');
      }
      projectTotal += exp.projects.length;
      exp.projects.forEach(function (project) {
        if (!project.name) {
          throw editorError('请填写项目名称。', form.querySelector('[data-rep="project"] [data-f="name"]'));
        }
        if (!project.background && !project.mainWork.length && !project.implementation && !project.results.length) {
          throw editorError('项目「' + project.name + '」还没有内容。');
        }
        if (project.name.length > 60 || project.period.length > 30 || project.background.length > 500 ||
            project.implementation.length > 800) {
          throw editorError('项目「' + project.name + '」有字段超过长度限制。');
        }
        if (project.mainWork.length > 10) {
          throw editorError('项目「' + project.name + '」的主要工作最多 10 条。');
        }
        project.mainWork.forEach(function (work) {
          if (!work.title) {
            throw editorError('请填写主要工作标题。', form.querySelector('[data-rep="work"] [data-f="title"]'));
          }
          if (work.title.length > 60 || work.details.length > 8 ||
              work.details.some(function (detail) { return detail.length > 300; })) {
            throw editorError('主要工作标题不超过 60 字，细节最多 8 条、每条不超过 300 字。');
          }
        });
        if (project.results.length > 10 || project.results.some(function (item) { return item.length > 200; })) {
          throw editorError('项目成果最多 10 条，每条不超过 200 字。');
        }
      });
    });
    if (projectTotal > 20) {
      throw editorError('全部项目合计最多 20 个。');
    }

    var selfEvaluation = splitLines(form.querySelector('[data-e="selfEvaluation"]').value);
    if (selfEvaluation.length > 10 || selfEvaluation.some(function (item) { return item.length > 200; })) {
      throw editorError('自我评价最多 10 条，每条不超过 200 字。');
    }

    var photoInput = form.querySelector('[data-photo-value]');
    var photo = photoInput ? photoInput.value : '';
    if (photo && (!/^data:image\/(?:jpeg|png|webp);base64,/i.test(photo) || photo.length > 273100)) {
      throw editorError('照片无法使用，请重新选择。');
    }

    var resume = {
      id: draft.id || '',
      name: versionName,
      tag: draft.tag || '草稿',
      source: draft.source || 'manual',
      createdAt: draft.createdAt || Data.today(),
      updatedAt: Data.today(),
      basics: {
        name: name,
        targetRole: targetRole,
        age: age,
        politicalStatus: form.querySelector('[data-e="basics.politicalStatus"]').value.trim(),
        phone: phone,
        email: email,
        photo: photo
      },
      summary: summary,
      skillGroups: skillRows,
      educations: educationRows,
      experiences: experienceRows,
      selfEvaluation: selfEvaluation,
      unmapped: draft.unmapped || []
    };
    var withoutPhoto = deepClone(resume);
    withoutPhoto.basics.photo = '';
    if (JSON.stringify(withoutPhoto).length > 200000) {
      throw editorError('这份简历内容过大，无法保存。请精简长文本。');
    }
    return resume;
  }

  function showEditorError(form, message, field) {
    var box = form.querySelector('[data-editor-error]');
    if (box) {
      box.hidden = false;
      box.textContent = message;
    }
    if (field) {
      field.setAttribute('aria-invalid', 'true');
      try { field.focus({ preventScroll: true }); } catch (error) { field.focus(); }
      field.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    toast(message);
  }

  /* ---------- 导入对话框 ---------- */

  function openImportDialog(onImported) {
    var parsed = null;
    var fileName = '';
    var submitButton = null;
    var previewEl = null;
    var errorEl = null;

    function setError(message) {
      if (!errorEl) return;
      errorEl.hidden = !message;
      errorEl.textContent = message || '';
    }

    function renderJsonPreview() {
      if (!parsed) return;
      var warnings = parsed.warnings || [];
      var checkboxes = parsed.resumes.map(function (resume, index) {
        var basics = resumeBasics(resume);
        return [
          '<label class="import-version">',
          '  <input type="checkbox" data-import-index="' + index + '" checked>',
          '  <span><strong>' + esc(resume.name || '未命名版本') + '</strong>',
          '  <span class="import-version-meta">' + esc(basics.targetRole || '未填写求职岗位') + ' · ' + esc(resume.tag || '草稿') + ' · ' + esc(resume.updatedAt || '') + '</span></span>',
          '</label>'
        ].join('');
      }).join('');
      previewEl.innerHTML = [
        '<div class="import-preview">',
        '  <p class="import-file">已读取：<strong>' + esc(fileName) + '</strong>，共 ' + parsed.resumes.length + ' 个版本。</p>',
        parsed.resumes.length > 1 ? '  <p class="form-hint">选择要导入的版本；导入后会作为新版本加入，不会覆盖现有简历。</p>' : '',
        '  <div class="import-version-list">' + checkboxes + '</div>',
        warnings.length ? '  <ul class="import-warnings">' + warnings.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ul>' : '',
        '</div>'
      ].join('');
      if (submitButton) submitButton.disabled = false;
    }

    function renderMarkdownPreview(result, typeLabel) {
      var resume = result.resume;
      var basics = resumeBasics(resume);
      var warnings = result.warnings || [];
      previewEl.innerHTML = [
        '<div class="import-preview">',
        '  <p class="import-file">已读取：<strong>' + esc(fileName) + '</strong>（' + esc(typeLabel) + '）。</p>',
        '  <p><strong>' + esc(basics.name) + '</strong> · ' + esc(basics.targetRole) + '</p>',
        '  <p class="form-hint">专业技能 ' + resume.skillGroups.length + ' 组 · 教育背景 ' + resume.educations.length + ' 条 · 工作经历 ' + resume.experiences.length + ' 段 · 项目 ' + resumeProjectCount(resume) + ' 个 · 自我评价 ' + resume.selfEvaluation.length + ' 条</p>',
        warnings.length ? '  <ul class="import-warnings">' + warnings.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ul>' : '',
        resume.unmapped.length ? '  <p class="form-hint">有 ' + resume.unmapped.length + ' 段待整理内容，保存后可在编辑器中整理。</p>' : '',
        '  <p class="form-hint">导入后会保存为草稿，请逐项检查内容。</p>',
        '</div>'
      ].join('');
      if (submitButton) submitButton.disabled = false;
    }

    openFormDialog({
      title: '导入简历',
      submitLabel: '导入',
      body: [
        '<div class="import-note">支持 JSON 备份、Markdown、PDF 和 DOCX。文件只在本地解析，不会上传。</div>',
        '<div class="import-drop" data-import-drop tabindex="0" role="button" aria-label="拖放文件到这里，或点击选择文件">',
        '  <strong>拖放文件到这里</strong>',
        '  <span>或点击选择文件</span>',
        '</div>',
        '<label class="form-field form-field--full"><span class="form-label">选择文件</span>',
        '  <input class="input" type="file" accept=".json,.md,.markdown,.txt,.pdf,.docx" data-import-file>',
        '  <span class="form-hint">JSON ≤20MB · Markdown ≤2MB · PDF / DOCX ≤10MB</span>',
        '</label>',
        '<div data-import-preview><p class="form-hint">选择文件后会在这里显示导入预览。</p></div>',
        '<p class="field-error" data-import-error role="alert" hidden></p>'
      ].join(''),
      onMount: function (form) {
        submitButton = form.querySelector('button[type="submit"]');
        previewEl = form.querySelector('[data-import-preview]');
        errorEl = form.querySelector('[data-import-error]');
        submitButton.disabled = true;
        var fileInput = form.querySelector('[data-import-file]');

        function readFile(file) {
          if (file.text) return file.text();
          return new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onload = function () { resolve(String(reader.result || '')); };
            reader.onerror = function () { reject(new Error('文件读取失败。')); };
            reader.readAsText(file, 'utf-8');
          });
        }

        function processFile(file) {
          if (!file) return;
          parsed = null;
          fileName = file.name;
          setError('');
          if (submitButton) submitButton.disabled = true;
          previewEl.innerHTML = '<p class="form-hint">正在读取文件…</p>';
          var lower = file.name.toLowerCase();
          var ext = lower.slice(lower.lastIndexOf('.') + 1);
          var maxSize = ext === 'json'
            ? 20 * 1024 * 1024
            : ((ext === 'pdf' || ext === 'docx') ? 10 * 1024 * 1024 : 2 * 1024 * 1024);
          var sizeLabel = ext === 'json' ? 'JSON 20MB' : ((ext === 'pdf' || ext === 'docx') ? (ext === 'pdf' ? 'PDF 10MB' : 'DOCX 10MB') : 'Markdown 2MB');
          if (file.size > maxSize) {
            setError('文件超过大小限制：' + sizeLabel + '。');
            previewEl.innerHTML = '<p class="form-hint">没有读取文件。</p>';
            return;
          }
          if (ext === 'json') {
            readFile(file).then(function (text) {
              var result = parseResumeJson(text);
              var used = Data.getState().resumes.map(function (item) { return item.name; });
              var warnings = result.warnings.slice();
              result.resumes = result.resumes.map(function (resume) {
                var prepared = prepareJsonResume(resume, used);
                if (prepared.warning) warnings.push(prepared.warning);
                return prepared.resume;
              });
              parsed = { type: 'json', resumes: result.resumes, warnings: warnings };
              renderJsonPreview();
            }).catch(function (error) {
              parsed = null;
              setError(error.message || '导入失败。');
              previewEl.innerHTML = '<p class="form-hint">没有可导入的内容。</p>';
            });
            return;
          }
          if (ext === 'pdf') {
            if (!window.pdfjsLib) {
              setError('当前页面没有加载 PDF 解析库，请改用 Markdown 或 JSON 导入。');
              previewEl.innerHTML = '<p class="form-hint">PDF 导入暂不可用。</p>';
              return;
            }
            previewEl.innerHTML = '<p class="form-hint">正在提取 PDF 文字…</p>';
            extractPdfText(file).then(function (text) {
              if (!text || text.replace(/\s/g, '').length < 30) {
                throw new Error('这份 PDF 没有可提取的文字，暂不支持扫描件。可以先转成可复制文字的 PDF 或 Markdown。');
              }
              var result = parseResumeMarkdown(pdfTextToMarkdown(text));
              result.resume.source = 'import-pdf';
              result.resume.name = 'PDF 导入草稿 · ' + Data.today();
              parsed = { type: 'markdown', resumes: [result.resume], warnings: result.warnings.concat(['PDF 解析是尽力识别，不保证还原原始版式。保存后请逐项检查。']) };
              renderMarkdownPreview(result, 'PDF 文本');
              return;
            }).catch(function (error) {
              parsed = null;
              setError(error.message || 'PDF 解析失败。');
              previewEl.innerHTML = '<p class="form-hint">没有可导入的内容。</p>';
            });
            return;
          }
          if (ext === 'docx') {
            if (!window.JSZip) {
              setError('当前页面没有加载 DOCX 解析库，请改用 Markdown、PDF 或 JSON 导入。');
              previewEl.innerHTML = '<p class="form-hint">DOCX 导入暂不可用。</p>';
              return;
            }
            previewEl.innerHTML = '<p class="form-hint">正在读取 DOCX…</p>';
            extractDocxMarkdown(file).then(function (text) {
              if (!text || !text.trim()) throw new Error('这份 DOCX 里没有可读取的文字。');
              var result = parseResumeMarkdown(text);
              result.resume.source = 'import-docx';
              result.resume.name = 'DOCX 导入草稿 · ' + Data.today();
              parsed = {
                type: 'markdown',
                resumes: [result.resume],
                warnings: result.warnings.concat(['DOCX 解析为尽力识别，复杂版式可能需要手动调整。'])
              };
              renderMarkdownPreview(result, 'DOCX');
            }).catch(function (error) {
              parsed = null;
              setError(error.message || 'DOCX 解析失败。');
              previewEl.innerHTML = '<p class="form-hint">没有可导入的内容。</p>';
            });
            return;
          }
          if (ext === 'md' || ext === 'markdown' || ext === 'txt') {
            readFile(file).then(function (text) {
              var result = parseResumeMarkdown(text);
              parsed = { type: 'markdown', resumes: [result.resume], warnings: result.warnings };
              renderMarkdownPreview(result, 'Markdown');
            }).catch(function (error) {
              parsed = null;
              setError(error.message || '导入失败。');
              previewEl.innerHTML = '<p class="form-hint">没有可导入的内容。</p>';
            });
            return;
          }
          setError('只支持 JSON、Markdown、PDF 或 DOCX 文件。');
          previewEl.innerHTML = '<p class="form-hint">没有读取文件。</p>';
        }

        fileInput.addEventListener('change', function () {
          var file = fileInput.files && fileInput.files[0];
          if (file) processFile(file);
        });

        var dropZone = form.querySelector('[data-import-drop]');
        if (dropZone) {
          ['dragenter', 'dragover'].forEach(function (name) {
            dropZone.addEventListener(name, function (event) {
              event.preventDefault();
              dropZone.classList.add('is-over');
            });
          });
          ['dragleave', 'drop'].forEach(function (name) {
            dropZone.addEventListener(name, function (event) {
              event.preventDefault();
              dropZone.classList.remove('is-over');
            });
          });
          dropZone.addEventListener('drop', function (event) {
            var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
            if (file) processFile(file);
          });
          dropZone.addEventListener('click', function () { fileInput.click(); });
          dropZone.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              fileInput.click();
            }
          });
        }
      },
      onSubmit: function (formData, form) {
        if (!parsed) {
          setError('请先选择一个可解析的简历文件。');
          return false;
        }
        var list = [];
        if (parsed.type === 'json') {
          var checked = form.querySelectorAll('[data-import-index]:checked');
          checked.forEach(function (checkbox) {
            list.push(parsed.resumes[Number(checkbox.dataset.importIndex)]);
          });
          if (!list.length) {
            setError('请至少选择一个要导入的版本。');
            return false;
          }
        } else {
          var used = Data.getState().resumes.map(function (item) { return item.name; });
          list = parsed.resumes.map(function (resume) {
            return prepareMarkdownResume(resume, used);
          });
        }
        if (parsed.type === 'json') {
          // JSON 的标签由数据层按“已有版本则全部草稿”规则处理。
        }
        var result = Data.addResumes(list, { tagMode: 'preserve-if-empty' });
        if (!result.ok) {
          if (result.reason === 'limit') setError('导入后会超过 50 个版本，请先删除或归档部分版本。');
          else setError('导入失败，现有简历没有被修改。请检查浏览器存储后重试。');
          return false;
        }
        window.setTimeout(function () {
          if (onImported) onImported(result.count, result.resumes[0] ? result.resumes[0].id : null);
        }, 0);
        return true;
      }
    });
  }

  /* ---------- 页面挂载 ---------- */

  function mountResumes() {
    var initialState = Data.getState();
    var initial = defaultResume(initialState);
    var deepLinkId = '';
    try {
      deepLinkId = new URLSearchParams(window.location.search).get('id') || '';
    } catch (error) {
      deepLinkId = '';
    }
    var deepLinked = deepLinkId ? initialState.resumes.find(function (item) { return item.id === deepLinkId; }) : null;
    var ui = {
      selectedId: deepLinked ? deepLinked.id : (initial ? initial.id : null),
      query: '',
      tag: '全部',
      sort: 'updated',
      editing: null,
      editorPreview: window.innerWidth >= 1360,
      initialSnapshot: '',
      focusId: deepLinked ? deepLinked.id : null,
      focusAdd: false
    };

    function ensureSelection(stateNow) {
      if (ui.selectedId && stateNow.resumes.some(function (item) { return item.id === ui.selectedId; })) return;
      var fallback = defaultResume(stateNow);
      ui.selectedId = fallback ? fallback.id : null;
    }

    function visibleResumes(stateNow) {
      var list = stateNow.resumes.filter(function (resume) {
        if (ui.tag !== '全部' && resume.tag !== ui.tag) return false;
        return resumeMatchesQuery(resume, ui.query);
      });
      if (ui.sort === 'name') {
        list.sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'zh-Hans-CN'); });
      } else if (ui.sort === 'created') {
        list.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
      } else {
        list.sort(byUpdatedDesc);
      }
      return list;
    }

    function selectedResume(stateNow) {
      return stateNow.resumes.find(function (item) { return item.id === ui.selectedId; }) || null;
    }

    function listCardHTML(resume) {
      var basics = resumeBasics(resume);
      var pressed = resume.id === ui.selectedId;
      var archived = resume.tag === '已归档';
      return [
        '<button class="version' + (archived ? ' version--archived' : '') + '" type="button" data-action="select-resume" data-id="' + esc(resume.id) + '" aria-pressed="' + pressed + '">',
        '  <span class="version-top"><span class="version-name">' + esc(resume.name) + '</span>' + resumeTagBadge(resume.tag) + '</span>',
        '  <span class="version-meta">',
        '    <span>目标岗位：' + esc(basics.targetRole || RESUME_EMPTY_TARGET) + '</span>',
        '    <span>' + esc(fmtShort(resume.updatedAt)) + '更新 · ' + esc(resumeCountText(resume)) + '</span>',
        resume.source && resume.source !== 'manual'
          ? '    <span class="version-source">' + resumeSourceBadge(resume) + '</span>'
          : '',
        '  </span>',
        '</button>'
      ].join('');
    }

    function listHTML(resumes) {
      return [
        '<div class="section-head"><h2 class="section-title" id="version-title">简历版本</h2><p class="count-line" id="resume-visible-count">显示 ' + resumes.length + ' 个版本</p></div>',
        '<div class="version-list" role="group" aria-label="简历版本列表">' + resumes.map(listCardHTML).join('') + '</div>',
        '<p class="resume-filter-note" id="resume-filter-note" hidden></p>'
      ].join('');
    }

    function filterButtonsHTML(counts) {
      var tags = ['全部', '默认版本', '草稿', '已归档'];
      return tags.map(function (tag) {
        return '<button class="filter" type="button" data-action="filter-resume-tag" data-tag="' + esc(tag) + '" aria-pressed="' + (ui.tag === tag) + '"><span>' + esc(tag) + '</span><span data-count>' + (counts[tag] || 0) + '</span></button>';
      }).join('');
    }

    function previewHTML(resume) {
      if (!resume) {
        return [
          '<section class="preview-card" aria-labelledby="preview-title">',
          '  <div class="card-head"><h2 class="card-title" id="preview-title">版本预览</h2></div>',
          emptyMarkup({ icon: 'file', title: '还没有可预览的版本', text: '新建或导入一份简历后，这里会显示 A4 预览。', action: { action: 'add-resume', label: '新建版本' } }),
          '</section>'
        ].join('');
      }
      var archived = resume.tag === '已归档';
      var canDefault = !archived && !resumeHasPlaceholder(resume) && resume.tag !== '默认版本';
      var canArchive = !archived && resume.tag !== '默认版本';
      var defaultTitle = archived
        ? '已归档版本不能设为默认，请先恢复为草稿。'
        : (resumeHasPlaceholder(resume) ? '请先填写姓名和求职岗位。' : (resume.tag === '默认版本' ? '当前已是默认版本。' : ''));
      var archiveTitle = resume.tag === '默认版本' ? '默认版本不能归档，请先将其他版本设为默认。' : '';
      var empty = !resumeHasContent(resume);
      return [
        '<section class="preview-card" aria-labelledby="preview-title">',
        '  <div class="card-head preview-head">',
        '    <div><h2 class="card-title" id="preview-title">版本预览</h2><p class="card-note">更新于 ' + esc(fmtShort(resume.updatedAt)) + ' · 完整度 ' + resumeCompleteness(resume) + '/5 · 预计约 ' + estimateResumePages(resume) + ' 页</p></div>',
        '    <div class="preview-tools">',
        resumeTagBadge(resume.tag),
        '      <button class="btn btn-quiet btn-small" type="button" data-action="edit-resume" data-id="' + esc(resume.id) + '"' + (archived ? ' disabled title="已归档版本，恢复为草稿后才能编辑"' : '') + '>编辑版本</button>',
        '      <button class="btn btn-quiet btn-small" type="button" data-action="export-pdf" data-id="' + esc(resume.id) + '">导出 PDF</button>',
        '      <details class="resume-menu">',
        '        <summary class="btn btn-quiet btn-small">更多</summary>',
        '        <div class="resume-menu-body">',
        '          <button type="button" data-action="set-default-resume" data-id="' + esc(resume.id) + '"' + (canDefault ? '' : ' disabled') + (defaultTitle ? ' title="' + esc(defaultTitle) + '"' : '') + '>设为默认版本</button>',
        '          <button type="button" data-action="duplicate-resume" data-id="' + esc(resume.id) + '">复制版本</button>',
        archived
          ? '          <button type="button" data-action="restore-resume" data-id="' + esc(resume.id) + '">恢复为草稿</button>'
          : '          <button type="button" data-action="archive-resume" data-id="' + esc(resume.id) + '"' + (canArchive ? '' : ' disabled') + (archiveTitle ? ' title="' + esc(archiveTitle) + '"' : '') + '>归档版本</button>',
        '          <button type="button" data-action="export-md" data-id="' + esc(resume.id) + '">导出 Markdown</button>',
        '          <button type="button" data-action="export-docx" data-id="' + esc(resume.id) + '">导出 DOCX</button>',
        '          <button type="button" data-action="export-json" data-id="' + esc(resume.id) + '">导出 JSON</button>',
        '          <button type="button" data-action="export-json-no-photo" data-id="' + esc(resume.id) + '">导出 JSON（不含照片）</button>',
        '          <button type="button" class="menu-danger" data-action="delete-resume" data-id="' + esc(resume.id) + '">删除版本</button>',
        '        </div>',
        '      </details>',
        '    </div>',
        '  </div>',
        archived ? '  <p class="archived-note">已归档版本只读；恢复为草稿后才能编辑。</p>' : '',
        empty
          ? emptyMarkup({ icon: 'file', title: '这个版本还没有内容', text: '点「编辑版本」填写基本信息，预览会立即生成。', action: { action: 'edit-resume', label: '编辑版本' } }).replace('data-action="edit-resume"', 'data-action="edit-resume" data-id="' + esc(resume.id) + '"')
          : '  <div class="preview-shell">' + resumeDocHTML(resume) + '</div>',
        '  <p class="inline-demo">预览内容随保存同步更新，数据只保存在当前浏览器。</p>',
        '</section>'
      ].join('');
    }

    function mainShellHTML() {
      var stateNow = Data.getState();
      ensureSelection(stateNow);
      var counts = resumeTagCounts(stateNow.resumes, ui.query);
      var visible = visibleResumes(stateNow);
      var hasDefault = stateNow.resumes.some(function (item) { return item.tag === '默认版本'; });
      var defaultOne = stateNow.resumes.find(function (item) { return item.tag === '默认版本'; });
      var bandSub = stateNow.resumes.length
        ? '按投递方向整理简历版本，导入现有简历，导出 PDF、Markdown 或 JSON 备份。' +
          (hasDefault ? '当前默认版本：' + defaultOne.name + '。' : '还没有设置默认版本。')
        : '还没有简历版本。新建一个版本，或从 JSON、Markdown、PDF 导入一份现有简历。';

      var content;
      if (!stateNow.resumes.length) {
        content = emptyMarkup({
          icon: 'file',
          title: '还没有简历版本',
          text: '新建一个版本，或从 JSON、Markdown、PDF 导入一份现有简历。',
          actions: [
            { action: 'add-resume', label: '新建版本' },
            { action: 'import-resume', label: '导入简历' }
          ]
        });
      } else {
        content = [
          '<div class="resume-grid">',
          '  <section id="resume-list-region" aria-labelledby="version-title">' + (visible.length ? listHTML(visible) : emptyMarkup({ icon: 'search', title: '没有找到匹配的版本', text: '可以换个关键词，或清除搜索和标签筛选。', action: { action: 'clear-resume-filters', label: '清除筛选' } }) + (ui.selectedId ? '<p class="resume-filter-note">当前预览的版本不在筛选结果中。</p>' : '')) + '</section>',
          '  <section id="resume-preview-region">' + previewHTML(selectedResume(stateNow)) + '</section>',
          '</div>'
        ].join('');
      }

      root.innerHTML = [
        '<section class="sky-band" aria-labelledby="resumes-title">',
        '  <div class="clouds" aria-hidden="true"><i class="cloud cloud-1"></i><i class="cloud cloud-2"></i><i class="cloud cloud-3"></i></div>',
        '  <div class="band-top">',
        '    <p class="band-date">' + stateNow.resumes.length + ' 个版本</p>',
        '    <span class="demo-tag">' + esc(storageTag()) + '</span>',
        '  </div>',
        '  <div class="band-bottom">',
        '    <h1 class="band-title" id="resumes-title">简历管理</h1>',
        '    <p class="band-sub">' + esc(bandSub) + '</p>',
        '  </div>',
        '</section>',

        '<div class="resume-toolbar">',
        '  <div class="resume-toolbar-top">',
        '    <label class="resume-search" for="resume-search"><span class="sr-only">搜索版本、岗位或项目</span><input id="resume-search" class="input" type="search" value="' + esc(ui.query) + '" placeholder="搜索版本、岗位或项目，例如：Agent、RAG"></label>',
        '    <div class="resume-actions">',
        '      <button class="btn btn-quiet" type="button" data-action="import-resume">导入</button>',
        '      <details class="resume-menu resume-export-menu">',
        '        <summary class="btn btn-quiet">导出</summary>',
        '        <div class="resume-menu-body">',
        '          <button type="button" data-action="export-pdf"' + (stateNow.resumes.length ? '' : ' disabled') + '>导出 PDF</button>',
        '          <button type="button" data-action="export-md"' + (stateNow.resumes.length ? '' : ' disabled') + '>导出 Markdown</button>',
        '          <button type="button" data-action="export-docx"' + (stateNow.resumes.length ? '' : ' disabled') + '>导出 DOCX</button>',
        '          <button type="button" data-action="export-json"' + (stateNow.resumes.length ? '' : ' disabled') + '>导出 JSON（当前版本）</button>',
        '          <button type="button" data-action="export-json-no-photo"' + (stateNow.resumes.length ? '' : ' disabled') + '>导出 JSON（不含照片）</button>',
        '          <button type="button" data-action="export-backup"' + (stateNow.resumes.length ? '' : ' disabled') + '>导出全部版本备份</button>',
        '        </div>',
        '      </details>',
        '      <button class="btn btn-primary" type="button" id="resume-add-btn" data-action="add-resume">新建版本</button>',
        '    </div>',
        '  </div>',
        '  <div class="resume-filter-row">',
        '    <div class="filters" role="group" aria-label="按标签筛选">' + filterButtonsHTML(counts) + '</div>',
        '    <div class="resume-filter-tools">',
        '      <label class="resume-sort"><span class="sr-only">排序</span><select id="resume-sort" class="input input--compact">',
        '        <option value="updated"' + (ui.sort === 'updated' ? ' selected' : '') + '>最近更新</option>',
        '        <option value="created"' + (ui.sort === 'created' ? ' selected' : '') + '>创建时间</option>',
        '        <option value="name"' + (ui.sort === 'name' ? ' selected' : '') + '>名称</option>',
        '      </select></label>',
        '      <p class="card-note">' + stateNow.resumes.length + ' 个版本 · 完整度用于提示，不影响保存</p>',
        '    </div>',
        '  </div>',
        '</div>',

        content,
        '<p class="sr-only" id="resume-live" aria-live="polite"></p>',
        '<p class="page-foot">' + esc(localNote()) + ' 简历导入导出文件只在本地处理，不会上传。</p>'
      ].join('');

      if (ui.focusId) {
        var id = ui.focusId;
        ui.focusId = null;
        setTimeout(function () { focusRow('select-resume', id); }, 0);
      } else if (ui.focusAdd) {
        ui.focusAdd = false;
        setTimeout(function () {
          var button = document.getElementById('resume-add-btn');
          if (button) { button.focus(); button.scrollIntoView({ block: 'nearest' }); }
        }, 0);
      }
    }

    function updateList() {
      var stateNow = Data.getState();
      if (!stateNow.resumes.length) {
        render();
        return;
      }
      ensureSelection(stateNow);
      var visible = visibleResumes(stateNow);
      var region = document.getElementById('resume-list-region');
      if (region) {
        region.innerHTML = visible.length
          ? listHTML(visible)
          : emptyMarkup({
              icon: 'search',
              title: '没有找到匹配的版本',
              text: '可以换个关键词，或清除搜索和标签筛选。',
              action: { action: 'clear-resume-filters', label: '清除筛选' }
            }) + (ui.selectedId ? '<p class="resume-filter-note">当前预览的版本不在筛选结果中。</p>' : '');
      }
      var counts = resumeTagCounts(stateNow.resumes, ui.query);
      root.querySelectorAll('[data-action="filter-resume-tag"]').forEach(function (button) {
        button.setAttribute('aria-pressed', String(ui.tag === button.dataset.tag));
        var count = button.querySelector('[data-count]');
        if (count) count.textContent = counts[button.dataset.tag] || 0;
      });
      var countLine = document.getElementById('resume-visible-count');
      if (countLine) countLine.textContent = '显示 ' + visible.length + ' 个版本';
      var note = document.getElementById('resume-filter-note');
      if (note) {
        var selectedId = ui.selectedId;
        var selectedVisible = visible.some(function (item) { return item.id === selectedId; });
        note.hidden = selectedVisible || !selectedId;
        if (!note.hidden) note.textContent = '当前预览的版本不在筛选结果中。';
      }
      var previewRegion = document.getElementById('resume-preview-region');
      if (previewRegion) {
        previewRegion.innerHTML = previewHTML(selectedResume(stateNow));
      }
      var live = document.getElementById('resume-live');
      var selected = selectedResume(stateNow);
      if (live && selected) live.textContent = '正在预览：' + selected.name;
    }

    function readPreviewResume(form) {
      var draft = ui.editing ? ui.editing.draft : blankResume(Data.getState());
      var preview = deepClone(draft);
      function field(name) {
        var element = form.querySelector('[data-e="' + name + '"]');
        return element ? String(element.value || '').trim() : '';
      }
      var ageValue = field('basics.age');
      var age = ageValue ? Number(ageValue) : null;
      if (age != null && (!isFinite(age) || age < 16 || age > 70)) age = null;
      var photo = form.querySelector('[data-photo-value]');
      preview.basics = {
        name: field('basics.name') || RESUME_EMPTY_NAME,
        targetRole: field('basics.targetRole') || RESUME_EMPTY_TARGET,
        age: age,
        politicalStatus: field('basics.politicalStatus'),
        phone: field('basics.phone'),
        email: field('basics.email'),
        photo: photo ? photo.value : ''
      };
      preview.summary = field('summary');
      preview.skillGroups = readSkillRows(form);
      preview.educations = readEducationRows(form);
      preview.experiences = readExperienceRows(form);
      preview.selfEvaluation = splitLines(field('selfEvaluation'));
      preview.unmapped = draft.unmapped || [];
      return preview;
    }

    var editorPreviewTimer = null;

    function updateEditorPreview() {
      var panel = root.querySelector('[data-editor-preview-panel]');
      var form = document.getElementById('resume-editor');
      if (!panel || panel.hidden || !form) return;
      var body = panel.querySelector('[data-editor-preview-body]');
      var hint = panel.querySelector('[data-editor-page-hint]');
      var preview = readPreviewResume(form);
      if (body) {
        body.innerHTML = resumeHasContent(preview)
          ? resumeDocHTML(preview)
          : '<p class="editor-preview-empty">填写基本信息后，这里会生成实时预览。</p>';
      }
      if (hint) hint.textContent = '预计约 ' + estimateResumePages(preview) + ' 页';
    }

    function scheduleEditorPreview() {
      if (!ui.editing) return;
      clearTimeout(editorPreviewTimer);
      editorPreviewTimer = setTimeout(updateEditorPreview, 180);
    }

    function render() {
      if (ui.editing) {
        root.innerHTML = editorPageHTML(ui.editing.draft, !ui.editing.id, ui.editorPreview);
        var form = document.getElementById('resume-editor');
        if (form) {
          ui.initialSnapshot = editorSnapshot(form);
          form.querySelectorAll('[data-e], [data-f]').forEach(function (element) {
            element.addEventListener('input', function () {
              element.removeAttribute('aria-invalid');
              var box = form.querySelector('[data-editor-error]');
              if (box) box.hidden = true;
            });
          });
          form.addEventListener('input', scheduleEditorPreview);
          form.addEventListener('change', scheduleEditorPreview);
          updateEditorPreview();
          var firstField = form.querySelector('[data-e="version.name"]');
          if (firstField) {
            try { firstField.focus({ preventScroll: true }); } catch (error) { firstField.focus(); }
          }
        }
        return;
      }
      mainShellHTML();
    }

    function startEdit(resume) {
      if (resume && resume.tag === '已归档') {
        toast('已归档版本不能编辑，请先恢复为草稿。');
        return;
      }
      var draft = resume ? deepClone(resume) : blankResume(Data.getState());
      ui.editing = {
        id: resume ? resume.id : null,
        draft: draft
      };
      ui.initialSnapshot = '';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function attemptEditorBack() {
      var form = document.getElementById('resume-editor');
      if (form && editorSnapshot(form) !== ui.initialSnapshot) {
        if (!window.confirm('放弃未保存的修改？')) return;
      }
      ui.editing = null;
      ui.focusId = ui.selectedId;
      render();
    }

    function saveEditor(form) {
      var draft = ui.editing ? ui.editing.draft : null;
      if (!draft) return;
      var box = form.querySelector('[data-editor-error]');
      if (box) box.hidden = true;
      form.querySelectorAll('[aria-invalid="true"]').forEach(function (element) {
        element.removeAttribute('aria-invalid');
      });
      var resume;
      try {
        resume = validateAndReadResume(form, draft);
      } catch (error) {
        showEditorError(form, error.message, error.field);
        return;
      }
      var saved;
      if (ui.editing.id) {
        saved = Data.updateResume(ui.editing.id, resume);
        if (!saved) {
          showEditorError(form, '这个版本已在其他页面删除，当前修改没有保存。', form.querySelector('[data-e="version.name"]'));
          return;
        }
      } else {
        saved = Data.addResume(resume);
        if (!saved) {
          showEditorError(form, '最多保留 50 个版本。请先删除或归档部分版本。', form.querySelector('[data-e="version.name"]'));
          return;
        }
      }
      ui.editing = null;
      ui.selectedId = saved.id;
      ui.focusId = saved.id;
      render();
      toast(Data.isPersistent()
        ? (ui.selectedId && saved ? '简历版本已保存' : '简历版本已创建')
        : '修改只在本次会话有效，刷新后会丢失。');
    }

    function findResume(id) {
      return Data.getState().resumes.find(function (item) { return item.id === id; }) || null;
    }

    function announce(message) {
      toast(Data.isPersistent() ? message : '修改只在本次会话有效，刷新后会丢失。');
    }

    function setDefault(id) {
      var resume = findResume(id);
      if (!resume) return;
      if (resume.tag === '已归档') { toast('已归档版本不能设为默认，请先恢复为草稿。'); return; }
      if (resumeHasPlaceholder(resume)) { toast('请先填写姓名和求职岗位。'); return; }
      var hadDefault = Data.getState().resumes.some(function (item) { return item.tag === '默认版本'; });
      Data.setResumeTag(id, '默认版本');
      ui.focusId = id;
      render();
      announce(hadDefault ? '已将「' + resume.name + '」设为默认版本，原默认版本已转为草稿。' : '已将「' + resume.name + '」设为默认版本。');
    }

    function duplicateResume(id) {
      var resume = findResume(id);
      if (!resume) return;
      var copy = deepClone(resume);
      copy.id = '';
      copy.name = (resume.name + ' · 副本').slice(0, 50);
      copy.tag = '草稿';
      copy.source = 'duplicate';
      copy.createdAt = Data.today();
      copy.updatedAt = Data.today();
      copy.skillGroups.forEach(function (item) { item.id = ''; });
      copy.educations.forEach(function (item) { item.id = ''; });
      copy.experiences.forEach(function (exp) {
        exp.id = '';
        exp.projects.forEach(function (project) {
          project.id = '';
          project.mainWork.forEach(function (work) { work.id = ''; });
        });
      });
      copy.unmapped.forEach(function (item) { item.id = ''; });
      var created = Data.addResume(copy);
      if (!created) { toast('最多保留 50 个版本。请先删除或归档部分版本。'); return; }
      ui.selectedId = created.id;
      ui.focusId = created.id;
      render();
      announce('简历版本已复制');
    }

    function archiveResume(id) {
      var resume = findResume(id);
      if (!resume) return;
      if (resume.tag === '默认版本') { toast('默认版本不能归档，请先将其他版本设为默认。'); return; }
      if (resume.tag === '已归档') return;
      openConfirmDialog({
        title: '归档这个版本？',
        message: '归档「' + resume.name + '」后不会出现在默认列表中，可随时恢复。',
        confirmLabel: '归档版本',
        onConfirm: function () {
          Data.setResumeTag(id, '已归档');
        },
        afterClose: function () { ui.focusId = id; render(); announce('「' + resume.name + '」已归档'); }
      });
    }

    function restoreResume(id) {
      var resume = findResume(id);
      if (!resume) return;
      Data.setResumeTag(id, '草稿');
      ui.focusId = id;
      render();
      announce('「' + resume.name + '」已恢复为草稿');
    }

    function deleteResume(id) {
      var stateNow = Data.getState();
      var resume = stateNow.resumes.find(function (item) { return item.id === id; });
      if (!resume) return;
      var index = stateNow.resumes.findIndex(function (item) { return item.id === id; });
      var snapshot = Data.snapshotResume(id);
      openConfirmDialog({
        title: '删除这个简历版本？',
        message: '删除「' + resume.name + '」？这个版本的内容和照片会从当前浏览器移除，5 秒内可撤销。' +
          (resume.tag === '默认版本' ? '删除后首页会回退到最近更新的未归档版本。' : ''),
        confirmLabel: '删除版本',
        onConfirm: function () {
          var removed = Data.deleteResume(id);
          if (!removed) { toast('这个版本已经不存在。'); return; }
          ensureSelection(Data.getState());
          ui.focusId = ui.selectedId;
          render();
          toast(Data.isPersistent() ? '简历版本已删除' : '修改只在本次会话有效，刷新后会丢失。', {
            action: {
              label: '撤销',
              onClick: function () {
                var result = Data.restoreResume(snapshot, index);
                if (result.ok) {
                  ui.selectedId = result.resume.id;
                  ui.focusId = result.resume.id;
                  render();
                  toast('已恢复「' + result.resume.name + '」');
                } else {
                  toast(result.reason === 'limit' ? '版本数已达上限，无法撤销。' : '撤销失败，数据没有变化。');
                }
              }
            }
          });
        }
      });
    }

    function exportJson(resume, noPhoto) {
      if (!resume) return;
      var payload = deepClone(resume);
      if (noPhoto && payload.basics) payload.basics.photo = '';
      var filename = resumeFileBase(resume) + (noPhoto ? '_无照片' : '') + '.json';
      if (downloadText(filename, JSON.stringify(buildResumeEnvelope(payload), null, 2), 'application/json;charset=utf-8')) {
        toast('JSON 已下载：' + filename);
      } else {
        toast('下载被拦截，请允许本站下载后重试。');
      }
    }

    function exportBackup() {
      var stateNow = Data.getState();
      if (!stateNow.resumes.length) { toast('还没有可导出的简历版本。'); return; }
      openConfirmDialog({
        title: '导出全部版本备份？',
        message: '备份会包含全部 ' + stateNow.resumes.length + ' 个版本、已归档版本和照片，文件可能较大。',
        confirmLabel: '导出备份',
        onConfirm: function () {
          var envelope = {
            format: 'qinghe.resume',
            schemaVersion: 1,
            mode: 'backup',
            exportedAt: new Date().toISOString(),
            resumes: deepClone(stateNow.resumes)
          };
          var filename = '青禾简历备份_' + Data.today().replace(/-/g, '') + '.json';
          if (downloadText(filename, JSON.stringify(envelope, null, 2), 'application/json;charset=utf-8')) {
            toast('JSON 已下载：' + filename);
          } else {
            toast('下载被拦截，请允许本站下载后重试。');
          }
        }
      });
    }

    function exportMarkdown(resume) {
      if (!resume) return;
      if (resumeHasPlaceholder(resume)) { toast('请先填写姓名和求职岗位再导出。'); return; }
      var filename = resumeFileBase(resume) + '.md';
      if (downloadText(filename, resumeToMarkdown(resume), 'text/markdown;charset=utf-8')) {
        toast('Markdown 已下载：' + filename);
      } else {
        toast('下载被拦截，请允许本站下载后重试。');
      }
    }

    function addRepRow(actionEl) {
      var action = actionEl.dataset.action;
      var form = document.getElementById('resume-editor');
      if (!form) return;
      if (action === 'add-skill') {
        var skillList = form.querySelector('[data-skill-list]');
        if (skillList.children.length >= 10) { toast('专业技能最多 10 组。'); return; }
        skillList.insertAdjacentHTML('beforeend', skillRowHTML({}));
        return;
      }
      if (action === 'add-education') {
        var eduList = form.querySelector('[data-education-list]');
        if (eduList.children.length >= 6) { toast('教育背景最多 6 条。'); return; }
        eduList.insertAdjacentHTML('beforeend', educationRowHTML({}));
        return;
      }
      if (action === 'add-experience') {
        var expList = form.querySelector('[data-experience-list]');
        if (expList.children.length >= 10) { toast('工作经历最多 10 条。'); return; }
        expList.insertAdjacentHTML('beforeend', experienceRowHTML({}));
        return;
      }
      var expRow = actionEl.closest('[data-rep="experience"]');
      if (action === 'add-project' && expRow) {
        var projectList = expRow.querySelector('[data-project-list]');
        if (projectList.children.length >= 8) { toast('每段工作经历最多 8 个项目。'); return; }
        if (form.querySelectorAll('[data-rep="project"]').length >= 20) { toast('全部项目合计最多 20 个。'); return; }
        projectList.insertAdjacentHTML('beforeend', projectRowHTML({}));
        return;
      }
      var projectRow = actionEl.closest('[data-rep="project"]');
      if (action === 'add-work' && projectRow) {
        var mainList = projectRow.querySelector('[data-main-list]');
        if (mainList.children.length >= 10) { toast('每个项目最多 10 条主要工作。'); return; }
        mainList.insertAdjacentHTML('beforeend', mainWorkRowHTML({}));
      }
    }

    function moveRep(actionEl) {
      var row = actionEl.closest('[data-rep]');
      if (!row) return;
      var direction = actionEl.dataset.action === 'rep-up' ? -1 : 1;
      var sibling = direction < 0 ? row.previousElementSibling : row.nextElementSibling;
      while (sibling && (!sibling.matches || !sibling.matches('[data-rep="' + row.dataset.rep + '"]'))) {
        sibling = direction < 0 ? sibling.previousElementSibling : sibling.nextElementSibling;
      }
      if (!sibling) return;
      if (direction < 0) row.parentNode.insertBefore(row, sibling);
      else row.parentNode.insertBefore(sibling, row);
    }

    function removeRep(actionEl) {
      var row = actionEl.closest('[data-rep]');
      if (row) row.remove();
    }

    root.addEventListener('click', function (event) {
      var actionEl = event.target.closest('[data-action]');
      if (!actionEl || !root.contains(actionEl)) return;
      var action = actionEl.dataset.action;
      var id = actionEl.dataset.id;
      var openMenu = actionEl.closest('details.resume-menu');
      if (openMenu) openMenu.removeAttribute('open');

      if (action === 'select-resume') {
        ui.selectedId = id;
        ui.focusId = id;
        updateList();
        setTimeout(function () { focusRow('select-resume', id); }, 0);
        return;
      }
      if (action === 'filter-resume-tag') {
        ui.tag = actionEl.dataset.tag || '全部';
        updateList();
        setTimeout(function () {
          var buttons = root.querySelectorAll('[data-action="filter-resume-tag"]');
          Array.prototype.forEach.call(buttons, function (button) {
            if (button.dataset.tag === ui.tag) button.focus();
          });
        }, 0);
        return;
      }
      if (action === 'clear-resume-filters') {
        ui.query = '';
        ui.tag = '全部';
        var search = document.getElementById('resume-search');
        if (search) search.value = '';
        updateList();
        return;
      }
      if (action === 'add-resume') {
        startEdit(null);
        return;
      }
      if (action === 'edit-resume') {
        startEdit(findResume(id));
        return;
      }
      if (action === 'toggle-editor-preview') {
        ui.editorPreview = !ui.editorPreview;
        var editorLayout = root.querySelector('.editor-layout');
        var previewPanel = root.querySelector('[data-editor-preview-panel]');
        if (editorLayout) editorLayout.classList.toggle('has-preview', ui.editorPreview);
        if (previewPanel) previewPanel.hidden = !ui.editorPreview;
        actionEl.setAttribute('aria-pressed', String(ui.editorPreview));
        actionEl.textContent = ui.editorPreview ? '隐藏预览' : '显示预览';
        if (ui.editorPreview) updateEditorPreview();
        return;
      }
      if (action === 'editor-back') {
        attemptEditorBack();
        return;
      }
      if (action === 'set-default-resume') { setDefault(id); return; }
      if (action === 'duplicate-resume') { duplicateResume(id); return; }
      if (action === 'archive-resume') { archiveResume(id); return; }
      if (action === 'restore-resume') { restoreResume(id); return; }
      if (action === 'delete-resume') { deleteResume(id); return; }
      if (action === 'export-pdf') {
        var pdfResume = id ? findResume(id) : selectedResume(Data.getState());
        if (pdfResume) printResume(pdfResume);
        return;
      }
      if (action === 'export-md') {
        var mdResume = id ? findResume(id) : selectedResume(Data.getState());
        if (mdResume) exportMarkdown(mdResume);
        return;
      }
      if (action === 'export-docx') {
        var docxResume = id ? findResume(id) : selectedResume(Data.getState());
        if (docxResume) exportDocx(docxResume);
        return;
      }
      if (action === 'export-json') {
        var jsonResume = id ? findResume(id) : selectedResume(Data.getState());
        if (jsonResume) exportJson(jsonResume, false);
        return;
      }
      if (action === 'export-json-no-photo') {
        var jsonNoPhotoResume = id ? findResume(id) : selectedResume(Data.getState());
        if (jsonNoPhotoResume) exportJson(jsonNoPhotoResume, true);
        return;
      }
      if (action === 'export-backup') { exportBackup(); return; }
      if (action === 'import-resume') {
        openImportDialog(function (count, firstId) {
          if (firstId) ui.selectedId = firstId;
          ui.focusId = firstId;
          render();
          toast('已导入 ' + count + ' 个版本');
        });
        return;
      }
      if (action === 'add-skill' || action === 'add-education' || action === 'add-experience' ||
          action === 'add-project' || action === 'add-work') {
        event.preventDefault();
        addRepRow(actionEl);
        scheduleEditorPreview();
        return;
      }
      if (action === 'rep-up' || action === 'rep-down') {
        event.preventDefault();
        moveRep(actionEl);
        scheduleEditorPreview();
        return;
      }
      if (action === 'rep-remove') {
        event.preventDefault();
        removeRep(actionEl);
        scheduleEditorPreview();
        return;
      }
      if (action === 'choose-photo') {
        event.preventDefault();
        var input = root.querySelector('[data-photo-input]');
        if (input) input.click();
        return;
      }
      if (action === 'remove-photo') {
        event.preventDefault();
        var hidden = root.querySelector('[data-photo-value]');
        if (hidden) hidden.value = '';
        var preview = root.querySelector('[data-photo-preview]');
        if (preview) preview.innerHTML = '<span>未选择照片</span>';
        scheduleEditorPreview();
        return;
      }
      if (action === 'remove-unmapped') {
        event.preventDefault();
        if (!ui.editing) return;
        ui.editing.draft.unmapped = ui.editing.draft.unmapped.filter(function (item) { return item.id !== id; });
        var block = actionEl.closest('[data-unmapped]');
        if (block) block.remove();
        scheduleEditorPreview();
        return;
      }
    });

    root.addEventListener('input', function (event) {
      if (event.target.id !== 'resume-search') return;
      ui.query = event.target.value;
      updateList();
    });

    root.addEventListener('change', function (event) {
      if (event.target.id === 'resume-sort') {
        ui.sort = event.target.value;
        updateList();
        return;
      }
      if (!event.target.matches('[data-photo-input]')) return;
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      toast('正在压缩照片…');
      compressPhoto(file, function (error, dataUrl) {
        if (error) { toast(error); return; }
        var hidden = root.querySelector('[data-photo-value]');
        if (hidden) hidden.value = dataUrl;
        var preview = root.querySelector('[data-photo-preview]');
        if (preview) preview.innerHTML = '<img src="' + esc(dataUrl) + '" alt="个人照片预览">';
        scheduleEditorPreview();
        toast('照片已选择，保存后生效。');
      });
    });

    root.addEventListener('submit', function (event) {
      if (event.target.id !== 'resume-editor') return;
      event.preventDefault();
      saveEditor(event.target);
    });

    root.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        var form = document.getElementById('resume-editor');
        if (!form) return;
        event.preventDefault();
        saveEditor(form);
      }
    });

    window.addEventListener('beforeunload', function (event) {
      var form = document.getElementById('resume-editor');
      if (form && editorSnapshot(form) !== ui.initialSnapshot) {
        event.preventDefault();
        event.returnValue = '';
      }
    });

    document.addEventListener('click', function (event) {
      root.querySelectorAll('details.resume-menu[open]').forEach(function (menu) {
        if (!menu.contains(event.target)) menu.removeAttribute('open');
      });
    });

    Data.subscribe(function (state, source) {
      if (source === 'external' && !ui.editing) render();
    });
    window.addEventListener('pageshow', function (event) {
      if (event.persisted && !ui.editing) render();
    });

    render();
  }

  /* ---------- 启动 ---------- */

  var mounts = {
    home: mountHome,
    jobs: mountJobs,
    questions: mountQuestions,
    resumes: mountResumes
  };

  Data.subscribe(function (state, source) {
    if (source === 'storage-error') {
      toast('本地存储空间不足或不可用，修改只保留在本次会话。');
    }
  });

  var startupExpiry = typeof Data.runExpiryCheck === 'function' ? Data.runExpiryCheck() : [];
  if (startupExpiry.length) storeExpiryBatch(startupExpiry);
  if (mounts[page]) mounts[page](startupExpiry);

  var initialWarning = Data.getLoadWarning && Data.getLoadWarning();
  if (initialWarning) {
    setTimeout(function () { toast(initialWarning); }, 0);
  }
  if (page !== 'jobs' && startupExpiry.length) {
    setTimeout(function () {
      toast('有 ' + startupExpiry.length + ' 个岗位已自动标记为已失效，可在岗位页查看或撤销');
    }, 0);
  }
})();
