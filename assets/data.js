/* 青禾 · 本地数据层 v2
   不依赖 DOM，只负责数据读写、状态机、迁移、持久化与变更通知。 */
(function () {
  'use strict';

  var KEY = 'qinghe-workbench-agent-v1';
  var SCHEMA_VERSION = 2;
  var TIMELINE_LIMIT = 200;
  var TOPIC_LIMIT = 20;
  var TOPIC_NAME_MAX = 16;
  var TOPIC_RESERVED = '全部';
  var DEFAULT_TOPICS = [
    { id: 'topic-foundation', name: '大模型基础' },
    { id: 'topic-prompt', name: 'Prompt 与 SKILL' },
    { id: 'topic-rag', name: 'RAG 与知识库' },
    { id: 'topic-agent', name: 'Agent 与工具调用' },
    { id: 'topic-engineering', name: '工程化与部署' },
    { id: 'topic-eval', name: '评测与实验' },
    { id: 'topic-project', name: '项目与复盘' },
    { id: 'topic-behavior', name: '行为面试' }
  ];

  var STATUS_ORDER = ['applied', 'pending', 'interviewing', 'closed', 'expired'];
  var STATUS_LABELS = {
    applied: '投递中',
    pending: '待跟进',
    interviewing: '面试中',
    closed: '已结束',
    expired: '已失效'
  };
  var OUTCOME_ORDER = ['offer', 'rejected', 'withdrawn'];
  var OUTCOME_LABELS = {
    offer: '拿到 Offer',
    rejected: '未通过',
    withdrawn: '我放弃'
  };
  var ROUND_STATUSES = ['scheduled', 'done', 'cancelled', 'rescheduled'];
  var ROUND_RESULTS = ['pending', 'passed', 'failed', 'na'];
  var ROUND_MODES = ['phone', 'video', 'onsite', 'written', 'other'];
  var ROUND_MODE_LABELS = {
    phone: '电话',
    video: '视频',
    onsite: '现场',
    written: '笔试',
    other: '其他'
  };
  var ROUND_STATUS_LABELS = {
    scheduled: '待进行',
    done: '已完成',
    cancelled: '已取消',
    rescheduled: '已改期'
  };
  var ROUND_RESULT_LABELS = {
    pending: '待定',
    passed: '通过',
    failed: '未通过',
    na: '不适用'
  };
  var EVENT_TYPES = ['applied', 'status', 'round_scheduled', 'round_done', 'round_result', 'followup', 'outcome', 'auto_expire', 'note'];
  var SOURCE_OPTIONS = ['招聘网站', '内推', '官网', '其他'];
  var CONTACT_ROLES = ['HR', '猎头', '面试官', '其他'];

  var ALLOWED = {
    applied: ['pending', 'interviewing', 'closed', 'expired'],
    pending: ['applied', 'interviewing', 'closed'],
    interviewing: ['applied', 'pending', 'closed'],
    closed: ['applied', 'pending', 'interviewing'],
    expired: ['applied', 'pending', 'interviewing', 'closed']
  };

  var loadWarning = '';

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function dateISO(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function toLocalDT(d) {
    return dateISO(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function parseDate(value) {
    if (!value) return null;
    var text = String(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) text += 'T00:00:00';
    var date = new Date(text);
    return isNaN(date.getTime()) ? null : date;
  }

  function dateOnly(value) {
    var d = parseDate(value);
    return d ? dateISO(d) : '';
  }

  function dateTime(value, fallback) {
    var d = parseDate(value);
    return d ? toLocalDT(d) : (fallback || '');
  }

  function nowISO() {
    return toLocalDT(new Date());
  }

  function today() {
    return dateISO(new Date());
  }

  function startOfDay(value) {
    var d = parseDate(value);
    if (!d) d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  function addDaysDate(value, days) {
    var d = parseDate(value);
    if (!d) d = new Date();
    d.setDate(d.getDate() + days);
    return dateISO(d);
  }

  function computeExpireAt(startDate) {
    return addDaysDate(dateOnly(startDate) || today(), 3) + 'T00:00:00';
  }

  function dayOffset(days) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    return dateISO(d);
  }

  function at(days, hours, minutes) {
    var d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(hours, minutes, 0, 0);
    return toLocalDT(d);
  }

  function formatShort(value) {
    var d = parseDate(value);
    if (!d) return '时间未设置';
    return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function uid(prefix) {
    var random = (window.crypto && typeof window.crypto.randomUUID === 'function')
      ? window.crypto.randomUUID()
      : Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    return prefix + '-' + random;
  }

  function str(value) {
    return value == null ? '' : String(value).trim();
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function oneOf(list, value, fallback) {
    return list.indexOf(value) !== -1 ? value : fallback;
  }

  function numberOrNull(value) {
    if (value === '' || value == null) return null;
    var n = Number(value);
    return isFinite(n) ? n : null;
  }

  var canPersist = true;
  try {
    localStorage.setItem(KEY + '-probe', '1');
    localStorage.removeItem(KEY + '-probe');
  } catch (error) {
    canPersist = false;
  }

  /* ---------- 示例数据 ---------- */

  function seed() {
    var todayStart = today() + 'T00:00:00';
    return {
      version: SCHEMA_VERSION,
      profile: {
        name: '林岸',
        email: 'lin.an@example.com'
      },
      topics: clone(DEFAULT_TOPICS),
      jobs: [
        {
          id: 'job-xinglan',
          company: '星澜智能',
          title: 'AI Agent 应用工程师',
          location: '上海徐汇',
          salary: '25–40K',
          status: 'interviewing',
          statusSince: at(-2, 18, 0),
          appliedAt: dayOffset(-14),
          expireAt: null,
          expiredAt: '',
          respondedAt: at(-11, 10, 0),
          firstInterviewAt: at(-7, 15, 0),
          closedAt: null,
          offerAt: null,
          outcome: null,
          source: '内推',
          contact: { name: '王老师', role: 'HR', info: '招聘平台站内信' },
          url: 'https://example.com/jobs/xinglan',
          followUpAt: '',
          followUpNote: '',
          description: '基于大模型构建企业级 Agent 应用：负责工具调用、RAG 知识检索、任务编排与效果评测，技术栈以 Claude API、TypeScript 和 Python 为主。',
          notes: '二面会考察一个真实 Agent 场景的拆解；提前梳理工具调用失败率和评测集设计。',
          rounds: [
            {
              id: 'r-xinglan-1',
              seq: 1,
              name: '一面',
              mode: 'video',
              scheduledAt: at(-6, 14, 0),
              durationMin: 45,
              place: '飞书会议',
              interviewers: '前端负责人',
              status: 'done',
              result: 'passed',
              score: 4,
              questions: '1. 介绍一下你负责的最复杂的 Agent 项目\n2. 工具调用失败时怎么兜底',
              review: '项目讲得清楚，评测部分可以更具体。',
              createdAt: at(-9, 10, 0),
              updatedAt: at(-6, 16, 0)
            },
            {
              id: 'r-xinglan-2',
              seq: 2,
              name: '二面',
              mode: 'video',
              scheduledAt: at(1, 14, 0),
              durationMin: 40,
              place: '飞书会议',
              interviewers: 'Agent 平台负责人',
              status: 'scheduled',
              result: 'pending',
              score: null,
              questions: '',
              review: '重点准备 RAG、工具调用和评测体系的落地细节。',
              createdAt: at(-3, 10, 0),
              updatedAt: at(-3, 10, 0)
            }
          ],
          timeline: [
            { id: 'e-xinglan-1', type: 'applied', at: at(-14, 9, 0), text: '投递简历', source: 'user', refId: '' },
            { id: 'e-xinglan-2', type: 'status', at: at(-11, 10, 0), text: '状态由“投递中”改为“待跟进”', source: 'user', refId: '' },
            { id: 'e-xinglan-3', type: 'round_scheduled', at: at(-9, 10, 0), text: '安排一面（视频），' + formatShort(at(-6, 14, 0)), source: 'user', refId: 'r-xinglan-1' },
            { id: 'e-xinglan-4', type: 'round_done', at: at(-6, 16, 0), text: '一面完成，结果：通过', source: 'user', refId: 'r-xinglan-1' },
            { id: 'e-xinglan-5', type: 'round_result', at: at(-6, 16, 5), text: '一面结果：通过', source: 'user', refId: 'r-xinglan-1' },
            { id: 'e-xinglan-6', type: 'round_scheduled', at: at(-3, 10, 0), text: '安排二面（视频），' + formatShort(at(1, 14, 0)), source: 'user', refId: 'r-xinglan-2' },
            { id: 'e-xinglan-7', type: 'status', at: at(-2, 18, 0), text: '状态由“待跟进”改为“面试中”', source: 'user', refId: '' }
          ],
          createdAt: dayOffset(-14),
          updatedAt: dayOffset(-2)
        },
        {
          id: 'job-beichen',
          company: '北辰数据',
          title: '大模型应用开发工程师',
          location: '杭州余杭',
          salary: '22–35K',
          status: 'pending',
          statusSince: at(-2, 9, 0),
          appliedAt: dayOffset(-10),
          expireAt: null,
          expiredAt: '',
          respondedAt: at(-2, 9, 0),
          firstInterviewAt: null,
          closedAt: null,
          offerAt: null,
          outcome: null,
          source: '招聘网站',
          contact: { name: '李女士', role: 'HR', info: '邮件：li@example.com' },
          url: 'https://example.com/jobs/beichen',
          followUpAt: at(2, 10, 0),
          followUpNote: '从两个时间选项中选定一个，并确认是否需要准备评测案例。',
          description: '面向零售客户搭建智能分析与问答 Agent，连接内部数据工具，优化检索、会话状态与回答质量。',
          notes: 'HR 在 12 月 9 日发来两个面试时间选项，计划周一上午回复。',
          rounds: [],
          timeline: [
            { id: 'e-beichen-1', type: 'applied', at: at(-10, 9, 0), text: '投递简历', source: 'user', refId: '' },
            { id: 'e-beichen-2', type: 'status', at: at(-2, 9, 0), text: '状态由“投递中”改为“待跟进”', source: 'user', refId: '' }
          ],
          createdAt: dayOffset(-10),
          updatedAt: dayOffset(-2)
        },
        {
          id: 'job-mumian',
          company: '木棉传媒',
          title: 'Agent 产品应用开发',
          location: '北京朝阳',
          salary: '20–32K',
          status: 'interviewing',
          statusSince: at(-1, 19, 0),
          appliedAt: dayOffset(-12),
          expireAt: null,
          expiredAt: '',
          respondedAt: at(-3, 11, 0),
          firstInterviewAt: at(-1, 19, 0),
          closedAt: null,
          offerAt: null,
          outcome: null,
          source: '内推',
          contact: { name: '周老师', role: '面试官', info: '微信沟通' },
          url: '',
          followUpAt: '',
          followUpNote: '',
          description: '负责内容生产 Agent 与团队 SKILL：把选题、资料整理、初稿生成串成可复用工作流，并跟踪生成质量。',
          notes: '一面为电话面，准备一个内容生成 Agent 的完整案例，讲清流程、工具和评测。',
          rounds: [
            {
              id: 'r-mumian-1',
              seq: 1,
              name: '一面',
              mode: 'phone',
              scheduledAt: at(3, 19, 30),
              durationMin: 30,
              place: '电话',
              interviewers: '内容业务负责人',
              status: 'scheduled',
              result: 'pending',
              score: null,
              questions: '',
              review: '准备一个内容生成 Agent 案例，讲清目标、工具调用和效果评估。',
              createdAt: at(-1, 19, 0),
              updatedAt: at(-1, 19, 0)
            }
          ],
          timeline: [
            { id: 'e-mumian-1', type: 'applied', at: at(-12, 9, 0), text: '投递简历', source: 'user', refId: '' },
            { id: 'e-mumian-2', type: 'status', at: at(-3, 11, 0), text: '状态由“投递中”改为“待跟进”', source: 'user', refId: '' },
            { id: 'e-mumian-3', type: 'status', at: at(-1, 19, 0), text: '状态由“待跟进”改为“面试中”', source: 'user', refId: '' },
            { id: 'e-mumian-4', type: 'round_scheduled', at: at(-1, 19, 0), text: '安排一面（电话），' + formatShort(at(3, 19, 30)), source: 'user', refId: 'r-mumian-1' }
          ],
          createdAt: dayOffset(-12),
          updatedAt: dayOffset(-1)
        },
        {
          id: 'job-haiyan',
          company: '海盐智能',
          title: 'LLM 应用工程师',
          location: '远程',
          salary: '薪资面议',
          status: 'closed',
          statusSince: at(-7, 17, 0),
          appliedAt: dayOffset(-22),
          expireAt: null,
          expiredAt: '',
          respondedAt: at(-18, 10, 0),
          firstInterviewAt: at(-15, 10, 0),
          closedAt: at(-7, 17, 0),
          offerAt: null,
          outcome: 'rejected',
          source: '招聘网站',
          contact: { name: '赵老师', role: 'HR', info: '招聘平台站内信' },
          url: '',
          followUpAt: '',
          followUpNote: '',
          description: '为中小企业搭建基于大模型的客服和知识库应用，涉及 RAG、提示词与人工兜底流程。',
          notes: '对方已招到合适人选，流程结束，不再跟进。',
          rounds: [
            {
              id: 'r-haiyan-1',
              seq: 1,
              name: '一面',
              mode: 'onsite',
              scheduledAt: at(-14, 10, 0),
              durationMin: 60,
              place: '公司会议室',
              interviewers: '技术负责人',
              status: 'done',
              result: 'failed',
              score: 2,
              questions: '1. RAG 召回不准时怎么优化\n2. 如何设计人工兜底流程',
              review: '项目深度不足，回答偏概念。',
              createdAt: at(-15, 10, 0),
              updatedAt: at(-14, 12, 0)
            }
          ],
          timeline: [
            { id: 'e-haiyan-1', type: 'applied', at: at(-22, 9, 0), text: '投递简历', source: 'user', refId: '' },
            { id: 'e-haiyan-2', type: 'round_scheduled', at: at(-15, 10, 0), text: '安排一面（现场），' + formatShort(at(-14, 10, 0)), source: 'user', refId: 'r-haiyan-1' },
            { id: 'e-haiyan-3', type: 'round_done', at: at(-14, 12, 0), text: '一面完成，结果：未通过', source: 'user', refId: 'r-haiyan-1' },
            { id: 'e-haiyan-4', type: 'outcome', at: at(-7, 17, 0), text: '已结束：未通过', source: 'user', refId: '' }
          ],
          createdAt: dayOffset(-22),
          updatedAt: dayOffset(-7)
        },
        {
          id: 'job-nanfeng',
          company: '南风科技',
          title: 'Agent 平台工程师',
          location: '深圳南山',
          salary: '30–45K',
          status: 'closed',
          statusSince: at(-5, 16, 0),
          appliedAt: dayOffset(-25),
          expireAt: null,
          expiredAt: '',
          respondedAt: at(-22, 10, 0),
          firstInterviewAt: at(-20, 14, 0),
          closedAt: at(-5, 16, 0),
          offerAt: at(-5, 16, 0),
          outcome: 'offer',
          source: '内推',
          contact: { name: '陈总', role: '面试官', info: '内推人转达' },
          url: 'https://example.com/jobs/nanfeng',
          followUpAt: '',
          followUpNote: '',
          description: '建设内部 Agent 平台：统一接入模型与工具，沉淀 SKILL 和评测集，支持业务团队快速搭建应用。',
          notes: '已拿到 offer，正在比较其他机会。',
          rounds: [
            {
              id: 'r-nanfeng-1',
              seq: 1,
              name: '一面',
              mode: 'video',
              scheduledAt: at(-19, 14, 0),
              durationMin: 45,
              place: '腾讯会议',
              interviewers: '平台负责人',
              status: 'done',
              result: 'passed',
              score: 4,
              questions: '1. 工具调用协议怎么设计\n2. 如何做多租户隔离',
              review: '平台抽象讲得比较完整。',
              createdAt: at(-20, 14, 0),
              updatedAt: at(-19, 16, 0)
            },
            {
              id: 'r-nanfeng-2',
              seq: 2,
              name: '二面',
              mode: 'onsite',
              scheduledAt: at(-12, 10, 0),
              durationMin: 60,
              place: '深圳办公室',
              interviewers: '技术总监',
              status: 'done',
              result: 'passed',
              score: 4,
              questions: '1. 如何评估 Agent 平台的成功\n2. 失败项目复盘',
              review: '业务理解不错，案例可以再量化。',
              createdAt: at(-13, 10, 0),
              updatedAt: at(-12, 12, 0)
            },
            {
              id: 'r-nanfeng-3',
              seq: 3,
              name: 'HR 面',
              mode: 'phone',
              scheduledAt: at(-6, 15, 0),
              durationMin: 30,
              place: '电话',
              interviewers: 'HRBP',
              status: 'done',
              result: 'passed',
              score: 5,
              questions: '',
              review: '薪资和入职时间已沟通。',
              createdAt: at(-7, 10, 0),
              updatedAt: at(-6, 16, 0)
            }
          ],
          timeline: [
            { id: 'e-nanfeng-1', type: 'applied', at: at(-25, 9, 0), text: '投递简历', source: 'user', refId: '' },
            { id: 'e-nanfeng-2', type: 'round_scheduled', at: at(-20, 14, 0), text: '安排一面（视频），' + formatShort(at(-19, 14, 0)), source: 'user', refId: 'r-nanfeng-1' },
            { id: 'e-nanfeng-3', type: 'round_done', at: at(-19, 16, 0), text: '一面完成，结果：通过', source: 'user', refId: 'r-nanfeng-1' },
            { id: 'e-nanfeng-4', type: 'round_scheduled', at: at(-13, 10, 0), text: '安排二面（现场），' + formatShort(at(-12, 10, 0)), source: 'user', refId: 'r-nanfeng-2' },
            { id: 'e-nanfeng-5', type: 'round_done', at: at(-12, 12, 0), text: '二面完成，结果：通过', source: 'user', refId: 'r-nanfeng-2' },
            { id: 'e-nanfeng-6', type: 'round_scheduled', at: at(-7, 10, 0), text: '安排 HR 面（电话），' + formatShort(at(-6, 15, 0)), source: 'user', refId: 'r-nanfeng-3' },
            { id: 'e-nanfeng-7', type: 'round_done', at: at(-6, 16, 0), text: 'HR 面完成，结果：通过', source: 'user', refId: 'r-nanfeng-3' },
            { id: 'e-nanfeng-8', type: 'outcome', at: at(-5, 16, 0), text: '已结束：拿到 Offer', source: 'user', refId: '' }
          ],
          createdAt: dayOffset(-25),
          updatedAt: dayOffset(-5)
        },
        {
          id: 'job-xingye',
          company: '星野出行',
          title: 'Agent 应用工程师',
          location: '广州天河',
          salary: '18–30K',
          status: 'applied',
          statusSince: dayOffset(-1) + 'T00:00:00',
          appliedAt: dayOffset(-1),
          expireAt: computeExpireAt(dayOffset(-1)),
          expiredAt: '',
          respondedAt: null,
          firstInterviewAt: null,
          closedAt: null,
          offerAt: null,
          outcome: null,
          source: '招聘网站',
          contact: { name: '', role: '', info: '' },
          url: 'https://example.com/jobs/xingye',
          followUpAt: at(1, 10, 0),
          followUpNote: '跟进投递状态，确认是否收到简历。',
          description: '建设内部 Agent 平台与出行场景助手，负责工具接入、会话编排和线上效果监控。',
          notes: '投递后暂无回复，计划明天上午跟进一次。',
          rounds: [],
          timeline: [
            { id: 'e-xingye-1', type: 'applied', at: dayOffset(-1) + 'T09:00:00', text: '投递简历', source: 'user', refId: '' }
          ],
          createdAt: dayOffset(-1),
          updatedAt: dayOffset(-1)
        },
        {
          id: 'job-yunqi',
          company: '云栖科技',
          title: '前端开发工程师',
          location: '上海徐汇',
          salary: '18–25K',
          status: 'expired',
          statusSince: at(-5, 0, 0),
          appliedAt: dayOffset(-8),
          expireAt: null,
          expiredAt: at(-5, 0, 0),
          respondedAt: null,
          firstInterviewAt: null,
          closedAt: null,
          offerAt: null,
          outcome: null,
          source: '官网',
          contact: { name: '', role: '', info: '' },
          url: '',
          followUpAt: '',
          followUpNote: '',
          description: '负责增长业务前端开发，参与设计系统和性能优化。',
          notes: '官网投递后一直没有回应，已自动失效。',
          rounds: [],
          timeline: [
            { id: 'e-yunqi-1', type: 'applied', at: dayOffset(-8) + 'T10:00:00', text: '投递简历', source: 'user', refId: '' },
            { id: 'e-yunqi-2', type: 'auto_expire', at: at(-5, 0, 0), text: '投递后 3 个自然日无进展，系统自动标记为已失效', source: 'system', refId: '' }
          ],
          createdAt: dayOffset(-8),
          updatedAt: dayOffset(-5)
        }
      ],
      questions: [
        {
          id: 'q-foundation-1',
          text: '为什么现在的大模型都用 Transformer 架构？',
          topicId: 'topic-foundation',
          difficulty: '中等',
          practiced: true,
          thoughts: [
            '长文本依赖：自注意力能直接建立开头和结尾的联系，解决 RNN 记不住长距离信息的问题。',
            '并行计算：整段文本同时运算，充分利用 GPU，显著降低大模型训练的时间成本。',
            '通用架构：编解码结构既能理解又能生成，能扩展到图片、语音、视频；多头注意力和位置编码补足语义与顺序。'
          ]
        },
        {
          id: 'q-eval-1',
          text: '大模型评测里的打分法怎么落地？',
          topicId: 'topic-eval',
          difficulty: '入门',
          practiced: false,
          thoughts: [
            '先和业务对齐核心维度，比如客服场景用相关性、准确性、完整性、有用性。',
            '给每个维度写 1–5 分的明确标准和正反例，先拿 10 条样本试打分，统一口径。',
            '批量打分后统计均分和各分数段占比，输出可复盘的整体质量报告。'
          ]
        },
        {
          id: 'q-eval-2',
          text: '挑错法的错误分类体系应该怎么制定？',
          topicId: 'topic-eval',
          difficulty: '中等',
          practiced: false,
          thoughts: [
            '先制定统一的错误分类：幻觉、逻辑、格式、内容、安全 5 大类。',
            '每类再分二级分类，并为每个分类写定义和示例，减少主观判断。',
            '逐条标注错误类型、位置和描述，统计占比，找 Top3 问题并分析根因。'
          ]
        },
        {
          id: 'q-eval-3',
          text: '什么是 GSB 对比法？你怎么用它？',
          topicId: 'topic-eval',
          difficulty: '中等',
          practiced: true,
          thoughts: [
            '抽取 100–500 条覆盖核心场景的测试用例，用新旧模型分别生成，并打乱输出顺序。',
            '从准确性、相关性、完整性、流畅度四个维度判断 Good / Same / Bad。',
            '计算胜率、败率和净胜率；净胜率大于 0 说明新版本有提升，例如客服模型迭代的净胜率达到 18%。'
          ]
        },
        {
          id: 'q-eval-4',
          text: '大模型评测常用的核心指标有哪些？',
          topicId: 'topic-eval',
          difficulty: '中等',
          practiced: true,
          thoughts: [
            '常用准确率、召回率、合规率、幻觉率和 badcase 率，每个指标先明确口径。',
            '准确率是完全正确样本占比；幻觉率是有幻觉错误样本占比。',
            '用 Excel 的 COUNTIF 等函数统计，例如标书生成模型准确率从 75% 提升到 90%，幻觉率从 15% 降到 5%。'
          ]
        },
        {
          id: 'q-eval-5',
          text: '一份好的大模型评测报告应该包含什么？',
          topicId: 'topic-eval',
          difficulty: '入门',
          practiced: false,
          thoughts: [
            '先写评测概述和测试集说明，让读者知道评了什么、样本从哪来。',
            '再给核心指标对比和 badcase 分类、根因分析。',
            '最后给出对应具体 badcase 的优化建议和明确结论，方便算法团队直接落地。'
          ]
        },
        {
          id: 'q-eval-6',
          text: '怎么保证大模型评测的客观性？',
          topicId: 'topic-eval',
          difficulty: '中等',
          practiced: true,
          thoughts: [
            '标准明确：每个打分和错误分类都有定义与示例。',
            '多人交叉复核，争议样本集中讨论，避免单人主观偏差。',
            'GSB 对比时打乱输出顺序，避免先入为主。'
          ]
        },
        {
          id: 'q-eval-7',
          text: '如何把评测结论转化为 Agent 的优化动作？',
          topicId: 'topic-eval',
          difficulty: '进阶',
          practiced: false,
          thoughts: [
            '先把 badcase 按幻觉、逻辑、格式、内容、安全分类，找 Top3 问题。',
            '针对根因优化：幻觉补充检索或 SFT 数据，格式问题加强 Prompt 约束，工具调用问题改 schema 和重试。',
            '改完用同一套评测集和 GSB 对比验证，净胜率大于 0 再上线。'
          ]
        },
        {
          id: 'q-eval-8',
          text: '你怎么计算幻觉率？',
          topicId: 'topic-eval',
          difficulty: '入门',
          practiced: false,
          thoughts: [
            '先逐条检查模型输出，标注所有存在幻觉错误的样本。',
            '幻觉率 = 有幻觉错误的样本数 ÷ 总样本数 × 100%。',
            '例如 100 条样本里有 3 条出现幻觉，幻觉率就是 3%。'
          ]
        },
        {
          id: 'q-eval-9',
          text: '评测报告里最重要的部分是什么？',
          topicId: 'topic-eval',
          difficulty: '中等',
          practiced: false,
          thoughts: [
            '最重要的是 badcase 分析和优化建议，评测的目的不是打分，而是发现问题、推动优化。',
            '把 badcase 分类并分析根因，让问题可定位、可复现。',
            '每条建议对应具体问题，方便算法和应用团队直接落地。'
          ]
        },
        {
          id: 'q-project-1',
          text: '你在做 SKILL 时遇到了什么困难，如何解决的？',
          topicId: 'topic-project',
          difficulty: '中等',
          practiced: false,
          thoughts: [
            '路径坑：把 skills.md 建成了文件，正确做法是 .claude/skills/<name>/SKILL.md，入口文件名必须大写。',
            '模板和范例结构打架，后来统一成同一套板块，输出才稳定。',
            '不要提前建一堆空目录，按痛点加文件：格式不稳加 template，风格不像加 examples。'
          ]
        },
        {
          id: 'q-project-2',
          text: '你做了什么 SKILL，可以分享一下吗？',
          topicId: 'topic-project',
          difficulty: '中等',
          practiced: true,
          thoughts: [
            '做了一个周报生成 SKILL：收集工作记录、归类整理、按模板生成、人工确认四步。',
            'template 放 7 个板块骨架，examples 放被总监夸过的周报，config 放个人信息。',
            'SKILL.md 开头写清角色和核心原则，让模型自动关注进度、风险、决策和成果。'
          ]
        },
        {
          id: 'q-agent-1',
          text: 'SKILL 是什么，谈谈你的理解。',
          topicId: 'topic-prompt',
          difficulty: '入门',
          practiced: false,
          thoughts: [
            '把 SKILL 理解成给 Claude 装的专用 App，把某个场景需要的知识和流程打包起来。',
            '技术上是一个 .claude/skills/ 下的文件夹，入口是带 YAML 头的 SKILL.md，按需加辅助文件。',
            '本质是 Prompt 模板 + 上下文文件 + 工作流。'
          ]
        },
        {
          id: 'q-agent-2',
          text: '怎么样才能写好一个 SKILL？',
          topicId: 'topic-prompt',
          difficulty: '中等',
          practiced: false,
          thoughts: [
            '从最小版本开始，先只写 SKILL.md 把流程跑通，再按痛点补 template、examples。',
            '给范例比写一堆规则有效；给模型一个明确角色；模板和范例必须同结构。',
            '文件越少越好，加文件前先问：没有它，SKILL 还能用吗？'
          ]
        },
        {
          id: 'q-agent-3',
          text: '怎么提升 SKILL 的任务准确率？',
          topicId: 'topic-prompt',
          difficulty: '中等',
          practiced: false,
          thoughts: [
            '正反例并行：用“完成、推进、上线”，别用“做了、搞了”；结果要量化。',
            '给范例别给抽象规则；把流程拆成职责单一的步骤。',
            '重要约束在开头和结尾各写一遍；同一输入跑三遍做稳定性测试。'
          ]
        },
        {
          id: 'q-agent-4',
          text: 'SKILL.md 随着业务变大越写越长，导致 AI 不听某些指令，要怎么解决？',
          topicId: 'topic-prompt',
          difficulty: '进阶',
          practiced: false,
          thoughts: [
            '把格式抽到 template，把范例抽到 examples，SKILL.md 只保留流程和核心规则。',
            '按场景拆成多个 SKILL，别在一个文件里堆 if-else；显式声明最高优先级规则。',
            '定期清理过时或冲突的规则，能用范例替代的规则就删掉。'
          ]
        },
        {
          id: 'q-rag-1',
          text: 'RAG 召回不准时，怎么定位和优化？',
          topicId: 'topic-rag',
          difficulty: '中等',
          practiced: false,
          thoughts: [
            '先拆分问题：是查询表达、切分粒度、索引过滤还是召回策略导致漏检。',
            '对比关键词、向量和混合检索的 Recall@K，必要时加查询改写、元数据过滤和重排。',
            '用同一套标注集验证改动，避免只凭个别 case 调参。'
          ]
        },
        {
          id: 'q-rag-2',
          text: '如何评估一个 RAG 系统？',
          topicId: 'topic-rag',
          difficulty: '进阶',
          practiced: false,
          thoughts: [
            '拆成检索和生成两段：检索看 Recall@K、上下文相关性，生成看忠实度和答案相关性。',
            '除了离线指标，还要用 GSB 对比端到端回答质量，并统计无答案、引用错误等 badcase。',
            '评测集要覆盖真实问题分布，改动前后用同一套样本回归。'
          ]
        },
        {
          id: 'q-agent-tool-1',
          text: 'Agent 工具调用失败时，怎么做兜底？',
          topicId: 'topic-agent',
          difficulty: '中等',
          practiced: false,
          thoughts: [
            '先区分失败类型：参数错误、权限问题、超时、业务失败，分别决定重试、降级还是人工介入。',
            '重试要带退避和幂等键；工具返回结构化错误，避免把原始异常直接丢给模型。',
            '准备替代工具或人工兜底，并把失败原因写进日志和评测集。'
          ]
        },
        {
          id: 'q-agent-tool-2',
          text: '如何设计多轮 Agent 的工具调用与状态管理？',
          topicId: 'topic-agent',
          difficulty: '进阶',
          practiced: false,
          thoughts: [
            '用显式状态记录目标、已完成步骤、工具结果和待确认事项，不把全部上下文反复塞给模型。',
            '工具 schema 要稳定、可校验；执行循环设置最大步数，超限时转人工或返回当前结果。',
            '保留 trace 和检查点，支持失败恢复、重放和过程评测。'
          ]
        },
        {
          id: 'q-engineering-1',
          text: '多智能体系统怎么划分职责和通信？',
          topicId: 'topic-engineering',
          difficulty: '进阶',
          practiced: false,
          thoughts: [
            '按职责拆 Planner、Executor、Reviewer 等角色，每个角色有明确输入、输出和退出条件。',
            '用结构化消息或共享状态通信，避免自由文本互相污染；设置轮次上限防止循环。',
            '关键决策保留人工检查点，并用 trace 观察协作成本和质量。'
          ]
        },
        {
          id: 'q-engineering-2',
          text: '线上 Agent 应用如何控制延迟和成本？',
          topicId: 'topic-engineering',
          difficulty: '中等',
          practiced: false,
          thoughts: [
            '按任务难度做模型路由，简单任务用小模型；能缓存的结果不重复调用。',
            '并行执行互不依赖的工具，设置超时、重试上限和熔断，避免一个慢工具拖垮整条链路。',
            '按请求统计 token、工具调用数和耗时，给 Agent 设置预算并在超限时降级。'
          ]
        },
        {
          id: 'q-behavior-1',
          text: '讲一个你和产品经理意见不一致的例子。',
          topicId: 'topic-behavior',
          difficulty: '中等',
          practiced: false,
          thoughts: [
            '用 STAR 讲清背景、分歧点和双方的真实诉求，重点说明你如何对齐目标而不是争对错。',
            '用数据、用户反馈或小范围验证推动决策，明确取舍和风险。',
            '最后说明结果、复盘和后续协作方式。'
          ]
        },
        {
          id: 'q-behavior-2',
          text: '讲一次失败或没做好的项目，你怎么复盘？',
          topicId: 'topic-behavior',
          difficulty: '中等',
          practiced: false,
          thoughts: [
            '先交代目标和结果，不回避自己的责任，区分外部变化和可控问题。',
            '从需求判断、方案设计、执行和协作中找根因，避免只归因于时间不够。',
            '说明后续改进了什么，以及在新项目里如何验证改进有效。'
          ]
        }
      ],
      resumes: [
        {
          id: 'resume-agent',
          name: 'Agent 应用开发 · 默认版',
          tag: '默认版本',
          source: 'manual',
          createdAt: dayOffset(-120),
          updatedAt: dayOffset(-4),
          basics: {
            name: '林岸',
            targetRole: 'AI Agent 应用开发工程师',
            age: 28,
            politicalStatus: '群众',
            phone: '13800000000',
            email: 'lin.an@example.com',
            photo: ''
          },
          summary: '3 年大模型应用与 Agent 开发经验，做过企业知识库 RAG、工具调用和评测体系；近半年主导 Agent 工作流重构，把工具调用成功率从 82% 提升到 96%。',
          skillGroups: [
            {
              id: 'skill-agent-1',
              label: '编程语言与基础',
              content: '熟练掌握 Python 及其 AI 生态，熟悉 TypeScript、Linux 常用命令和服务部署。'
            },
            {
              id: 'skill-agent-2',
              label: 'LLM 应用开发',
              content: '熟悉 LangChain 核心组件，能独立搭建 RAG、工具调用和多轮任务流程。'
            },
            {
              id: 'skill-agent-3',
              label: 'Agent 与工程化',
              content: '理解 Multi-Agent 协作、ReAct 和失败兜底；熟悉 MCP、日志与灰度发布。'
            },
            {
              id: 'skill-agent-4',
              label: '评测与实验',
              content: '能搭建评测集、GSB 对比和回归流程，用数据验证 Agent 迭代效果。'
            }
          ],
          educations: [
            {
              id: 'edu-agent-1',
              period: '2018.09—2022.07',
              school: '示例大学',
              major: '信息管理',
              degree: '本科',
              courses: 'Python、数据库、机器学习、软件工程',
              gpa: '3.6，专业前 10%',
              honors: '校级奖学金；担任班级学习委员'
            }
          ],
          experiences: [
            {
              id: 'exp-agent-1',
              company: '云杉智能',
              role: 'AI 应用工程师',
              period: '2023.07—至今',
              projects: [
                {
                  id: 'prj-agent-1',
                  name: '企业知识库 Agent',
                  period: '2023.08—2024.03',
                  background: '企业内部文档分散在多个系统，员工查找信息耗时长，答案缺少来源。',
                  mainWork: [
                    {
                      id: 'mw-agent-1',
                      title: '需求分析与方案设计',
                      details: [
                        '调研客服与运营的查询流程，确定以知识问答为核心。',
                        '设计 RAG 检索、引用和失败兜底方案。'
                      ]
                    },
                    {
                      id: 'mw-agent-2',
                      title: '知识库与工具接入',
                      details: [
                        '接入 12 个内部工具，统一参数校验、日志和失败提示。',
                        '搭建混合检索链路，支持按部门过滤和来源引用。'
                      ]
                    }
                  ],
                  implementation: '使用 Python 搭建服务，接入 Claude API 与本地向量库，部署在内网服务器。',
                  results: [
                    '效率提升：信息查找时间从 10 分钟缩短到 1 分钟以内。',
                    '质量保障：回答附带来源引用，工具调用成功率从 82% 提升到 96%。'
                  ]
                },
                {
                  id: 'prj-agent-2',
                  name: 'Agent 评测与回归',
                  period: '2024.04—2024.09',
                  background: 'Agent 迭代缺少统一评测，改动容易引入回归。',
                  mainWork: [
                    {
                      id: 'mw-agent-3',
                      title: '评测集与流程',
                      details: [
                        '整理 120 条真实任务，覆盖单轮与多轮工具调用。',
                        '建立 GSB 对比和回归检查流程。'
                      ]
                    }
                  ],
                  implementation: '用脚本批量运行评测集，输出对比报告和失败样例。',
                  results: [
                    '迭代周期缩短：常见需求的验证时间从 2 天缩短到半天。',
                    '稳定性提升：连续三个版本未出现工具调用成功率下降。'
                  ]
                }
              ]
            },
            {
              id: 'exp-agent-2',
              company: '星尘工作室',
              role: '应用开发实习生',
              period: '2022.03—2022.10',
              projects: [
                {
                  id: 'prj-agent-3',
                  name: '内容管理后台',
                  period: '',
                  background: '',
                  mainWork: [
                    {
                      id: 'mw-agent-4',
                      title: '后台与 API 集成',
                      details: [
                        '开发内容管理后台和第三方 API 集成。',
                        '为后续 Agent 工具接入打基础。'
                      ]
                    }
                  ],
                  implementation: '',
                  results: []
                }
              ]
            }
          ],
          selfEvaluation: [
            '注重效率，能在模糊需求下快速拆解问题。',
            '习惯把取舍、风险和验证结果讲清楚。',
            '对 Agent 的稳定性与可评测性有持续兴趣。'
          ],
          unmapped: []
        },
        {
          id: 'resume-agent-platform',
          name: 'Agent 平台开发 · 备选版',
          tag: '草稿',
          source: 'manual',
          createdAt: dayOffset(-90),
          updatedAt: dayOffset(-9),
          basics: {
            name: '林岸',
            targetRole: 'Agent 平台工程师',
            age: 28,
            politicalStatus: '群众',
            phone: '13800000000',
            email: 'lin.an@example.com',
            photo: ''
          },
          summary: '从应用开发转向 Agent 平台建设，做过模型与工具接入、SKILL 治理和评测流程；关注平台化复用与稳定性。',
          skillGroups: [
            {
              id: 'skill-platform-1',
              label: '平台与协议',
              content: '参与内部 Agent 平台工具协议设计，统一模型调用、工具注册和日志。'
            },
            {
              id: 'skill-platform-2',
              label: '评测与治理',
              content: '维护评测集与回归流程，支持 3 个业务团队迭代 Agent 应用。'
            },
            {
              id: 'skill-platform-3',
              label: '技术栈',
              content: 'Python、TypeScript、Claude API、MCP、RAG、评测流程和平台架构。'
            }
          ],
          educations: [
            {
              id: 'edu-platform-1',
              period: '2018.09—2022.07',
              school: '示例大学',
              major: '信息管理',
              degree: '本科',
              courses: 'Python、数据库、机器学习',
              gpa: '3.6，专业前 10%',
              honors: '校级奖学金'
            }
          ],
          experiences: [
            {
              id: 'exp-platform-1',
              company: '云杉智能',
              role: 'AI 应用工程师',
              period: '2023.07—至今',
              projects: [
                {
                  id: 'prj-platform-1',
                  name: 'Agent 平台工具接入',
                  period: '2024.10—2025.05',
                  background: '多个业务团队重复接入模型和工具，缺少统一的协议与日志。',
                  mainWork: [
                    {
                      id: 'mw-platform-1',
                      title: '工具协议与接入',
                      details: [
                        '参与工具注册、参数校验和调用日志设计。',
                        '支持 3 个业务团队复用同一套接入流程。'
                      ]
                    }
                  ],
                  implementation: '使用 TypeScript 和 Python 提供接入 SDK，配套示例与文档。',
                  results: [
                    '复用提升：新工具接入时间从 3 天缩短到 1 天。',
                    '稳定性提升：统一日志后，线上问题定位时间明显缩短。'
                  ]
                }
              ]
            },
            {
              id: 'exp-platform-2',
              company: '数据分析训练营',
              role: '结业项目',
              period: '2025.01—2025.06',
              projects: [
                {
                  id: 'prj-platform-2',
                  name: '经营分析看板',
                  period: '',
                  background: '',
                  mainWork: [
                    {
                      id: 'mw-platform-2',
                      title: '数据口径与看板',
                      details: [
                        '用 SQL 和 Tableau 完成经营分析看板。',
                        '为智能问答场景准备数据口径。'
                      ]
                    }
                  ],
                  implementation: '',
                  results: []
                }
              ]
            }
          ],
          selfEvaluation: [
            '关注平台化复用和长期维护成本。',
            '习惯先统一口径，再推进实现。'
          ],
          unmapped: []
        }
      ]
    };
  }

  /* ---------- 规范化 ---------- */

  var DIFFICULTIES = ['入门', '中等', '进阶'];
  var LEGACY_TOPICS = {
    foundation: 'topic-foundation',
    eval: 'topic-eval',
    project: 'topic-project'
  };
  var RESUME_TAGS = ['默认版本', '草稿', '已归档'];
  var RESUME_SOURCES = ['manual', 'import-json', 'import-markdown', 'import-pdf', 'import-docx', 'duplicate'];
  var RESUME_LIMIT = 50;
  var RESUME_DEGREES = ['本科', '硕士', '博士', '大专', '其他', '不填'];

  function normalizeContact(contact) {
    contact = contact || {};
    return {
      name: str(contact.name),
      role: str(contact.role),
      info: str(contact.info)
    };
  }

  function normalizeRound(round, index) {
    round = round || {};
    var scheduledAt = dateTime(round.scheduledAt, nowISO());
    var status = oneOf(ROUND_STATUSES, round.status, parseDate(scheduledAt) && parseDate(scheduledAt).getTime() < Date.now() ? 'done' : 'scheduled');
    var result = oneOf(ROUND_RESULTS, round.result, 'pending');
    if (status !== 'done' && (result === 'passed' || result === 'failed')) result = 'na';
    if (status === 'cancelled' || status === 'rescheduled') result = 'na';
    var score = numberOrNull(round.score);
    if (score != null && (score < 1 || score > 5)) score = null;
    var duration = numberOrNull(round.durationMin);
    if (duration != null && (duration < 15 || duration > 480)) duration = null;
    return {
      id: str(round.id) || uid('round'),
      seq: Number(round.seq) > 0 ? Number(round.seq) : index + 1,
      name: str(round.name) || ('第 ' + (index + 1) + ' 面'),
      mode: oneOf(ROUND_MODES, round.mode, 'video'),
      scheduledAt: scheduledAt,
      durationMin: duration,
      place: str(round.place),
      interviewers: str(round.interviewers),
      status: status,
      result: result,
      score: score,
      questions: str(round.questions),
      review: str(round.review),
      createdAt: dateTime(round.createdAt, nowISO()),
      updatedAt: dateTime(round.updatedAt, nowISO())
    };
  }

  function normalizeEvent(event, index) {
    event = event || {};
    return {
      id: str(event.id) || uid('event'),
      type: oneOf(EVENT_TYPES, event.type, 'note'),
      at: dateTime(event.at, nowISO()),
      text: str(event.text) || '（无描述）',
      source: event.source === 'system' ? 'system' : 'user',
      refId: str(event.refId)
    };
  }

  function normalizeJob(job) {
    job = job || {};
    var createdAt = dateOnly(job.createdAt) || today();
    var status = oneOf(STATUS_ORDER, job.status, 'applied');
    var appliedAt = dateOnly(job.appliedAt) || createdAt;
    var updatedAt = dateOnly(job.updatedAt) || today();
    var statusSince = dateTime(job.statusSince);
    if (!statusSince) {
      statusSince = status === 'applied'
        ? appliedAt + 'T00:00:00'
        : dateTime(updatedAt + 'T00:00:00');
    }
    var expireAt = null;
    if (status === 'applied') {
      expireAt = dateTime(job.expireAt) || computeExpireAt(dateOnly(statusSince) || appliedAt);
    }
    var expiredAt = '';
    if (status === 'expired') {
      expiredAt = dateTime(job.expiredAt) || statusSince;
    } else if (status === 'closed') {
      expiredAt = dateTime(job.expiredAt);
    }
    var outcome = status === 'closed' ? oneOf(OUTCOME_ORDER, job.outcome, 'withdrawn') : null;
    var closedAt = status === 'closed' ? (dateTime(job.closedAt) || statusSince) : null;
    var offerAt = status === 'closed' && outcome === 'offer'
      ? (dateTime(job.offerAt) || closedAt)
      : null;
    var followUpAt = dateTime(job.followUpAt);
    if (status === 'closed') followUpAt = '';
    var rounds = Array.isArray(job.rounds)
      ? job.rounds.map(normalizeRound).filter(function (round) { return round.name; })
      : [];
    var timeline = Array.isArray(job.timeline)
      ? job.timeline.map(normalizeEvent).filter(Boolean)
      : [];
    var respondedAt = dateTime(job.respondedAt);
    if (!respondedAt) {
      if (status === 'pending' || status === 'interviewing') {
        respondedAt = statusSince;
      } else if (status === 'closed' && (rounds.length || outcome === 'offer' || outcome === 'rejected')) {
        respondedAt = statusSince;
      }
    }
    var firstInterviewAt = dateTime(job.firstInterviewAt);
    if (!firstInterviewAt) {
      if (status === 'interviewing') {
        firstInterviewAt = statusSince;
      } else if (rounds.length) {
        firstInterviewAt = rounds[0].scheduledAt;
      }
    }
    if (!respondedAt && (firstInterviewAt || rounds.length)) {
      respondedAt = firstInterviewAt || rounds[0].createdAt || statusSince;
    }
    if (!timeline.length) {
      timeline.push({
        id: uid('event'),
        type: 'applied',
        at: appliedAt + 'T09:00:00',
        text: '投递简历',
        source: 'user',
        refId: ''
      });
    }
    if (timeline.length > TIMELINE_LIMIT) timeline = timeline.slice(timeline.length - TIMELINE_LIMIT);

    return {
      id: str(job.id) || uid('job'),
      company: str(job.company),
      title: str(job.title),
      location: str(job.location),
      salary: str(job.salary),
      status: status,
      statusSince: statusSince,
      appliedAt: appliedAt,
      expireAt: expireAt,
      expiredAt: expiredAt,
      respondedAt: respondedAt || null,
      firstInterviewAt: firstInterviewAt || null,
      closedAt: closedAt,
      offerAt: offerAt,
      outcome: outcome,
      source: str(job.source),
      contact: normalizeContact(job.contact),
      url: str(job.url),
      followUpAt: followUpAt,
      followUpNote: status === 'closed' ? '' : str(job.followUpNote),
      description: str(job.description),
      notes: str(job.notes),
      rounds: rounds,
      timeline: timeline,
      createdAt: createdAt,
      updatedAt: updatedAt
    };
  }

  function topicById(topics, id) {
    return topics.find(function (topic) { return topic.id === id; }) || null;
  }

  function legacyTopicId(category, text, topics) {
    var key = str(category);
    var topicId = LEGACY_TOPICS[key];
    if (key === 'agent') {
      topicId = /SKILL|提示词|prompt/i.test(str(text)) ? 'topic-prompt' : 'topic-agent';
    }
    if (topicId && topicById(topics, topicId)) return topicId;
    return topics[0].id;
  }

  function normalizeTopics(rawTopics) {
    var list = Array.isArray(rawTopics) ? rawTopics : clone(DEFAULT_TOPICS);
    if (!list.length) {
      return [{ id: 'topic-uncategorized', name: '未分类' }];
    }
    list = list.slice(0, TOPIC_LIMIT);

    var usedIds = {};
    var usedNames = {};
    return list.map(function (topic) {
      topic = topic || {};
      var id = str(topic.id) || uid('topic');
      if (usedIds[id]) id = uid('topic');
      usedIds[id] = true;

      var name = str(topic.name) || '未分类';
      if (name === TOPIC_RESERVED) name = '未分类';
      var base = name;
      var index = 2;
      while (usedNames[name.toLowerCase()]) {
        var suffix = '（' + index + '）';
        name = base.slice(0, Math.max(1, TOPIC_NAME_MAX - suffix.length)) + suffix;
        index += 1;
      }
      usedNames[name.toLowerCase()] = true;
      return { id: id, name: name };
    });
  }

  function topicNameError(topics, name, excludeId) {
    var value = str(name);
    if (!value || value.length > TOPIC_NAME_MAX) return 'invalid-name';
    if (value === TOPIC_RESERVED) return 'reserved';
    var lower = value.toLowerCase();
    var duplicated = topics.some(function (topic) {
      return topic.id !== excludeId && topic.name.toLowerCase() === lower;
    });
    return duplicated ? 'duplicate' : '';
  }

  function normalizeQuestion(question, topics) {
    question = question || {};
    topics = Array.isArray(topics) && topics.length ? topics : normalizeTopics(null);
    var thoughts = Array.isArray(question.thoughts)
      ? question.thoughts.map(str).filter(Boolean)
      : [];
    var topicId = str(question.topicId);
    if (!topicById(topics, topicId)) {
      topicId = legacyTopicId(question.category, question.text, topics);
    }
    return {
      id: str(question.id) || uid('question'),
      text: str(question.text),
      topicId: topicId,
      difficulty: DIFFICULTIES.indexOf(question.difficulty) !== -1 ? question.difficulty : '中等',
      practiced: Boolean(question.practiced),
      thoughts: thoughts
    };
  }

  function normalizePhoto(value) {
    var text = String(value == null ? '' : value);
    if (!/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=\s]+$/i.test(text)) return '';
    return text.length <= 273100 ? text : '';
  }

  function normalizeId(value, prefix) {
    return str(value) || uid(prefix);
  }

  function normalizeSkillGroup(item) {
    item = item || {};
    var label = str(item.label);
    var content = str(item.content);
    if (!label && !content) return null;
    return {
      id: normalizeId(item.id, 'skill'),
      label: label,
      content: content
    };
  }

  function normalizeEducation(item) {
    item = item || {};
    var education = {
      id: normalizeId(item.id, 'edu'),
      period: str(item.period),
      school: str(item.school),
      major: str(item.major),
      degree: oneOf(RESUME_DEGREES, item.degree, '不填'),
      courses: str(item.courses),
      gpa: str(item.gpa),
      honors: str(item.honors)
    };
    if (!education.period && !education.school && !education.major &&
        !education.courses && !education.gpa && !education.honors) return null;
    return education;
  }

  function normalizeMainWork(item) {
    item = item || {};
    var title = str(item.title);
    var details = Array.isArray(item.details)
      ? item.details.map(str).filter(Boolean)
      : (str(item.details) ? [str(item.details)] : []);
    if (!title && !details.length) return null;
    return {
      id: normalizeId(item.id, 'work'),
      title: title,
      details: details
    };
  }

  function normalizeProject(item) {
    item = item || {};
    var project = {
      id: normalizeId(item.id, 'project'),
      name: str(item.name),
      period: str(item.period),
      background: str(item.background),
      mainWork: (Array.isArray(item.mainWork) ? item.mainWork : []).map(normalizeMainWork).filter(Boolean),
      implementation: str(item.implementation),
      results: Array.isArray(item.results) ? item.results.map(str).filter(Boolean) : []
    };
    if (!project.name && !project.period && !project.background && !project.mainWork.length &&
        !project.implementation && !project.results.length) return null;
    return project;
  }

  function normalizeExperience(item) {
    item = item || {};
    var projects = (Array.isArray(item.projects) ? item.projects : []).map(normalizeProject).filter(Boolean);
    var experience = {
      id: normalizeId(item.id, 'exp'),
      company: str(item.company),
      role: str(item.role),
      period: str(item.period),
      projects: projects
    };
    if (!experience.company && !experience.role && !experience.period && !projects.length) return null;
    return experience;
  }

  function normalizeUnmapped(item) {
    item = item || {};
    var text = str(item.text);
    if (!text) return null;
    return {
      id: normalizeId(item.id, 'unmapped'),
      section: str(item.section) || '未识别',
      text: text
    };
  }

  function normalizeResume(resume, profile) {
    resume = resume || {};
    profile = profile || {};
    var isLegacy = !resume.basics || typeof resume.basics !== 'object';
    var basics = resume.basics && typeof resume.basics === 'object' ? resume.basics : {};
    var targetRole = str(basics.targetRole) || (isLegacy ? str(resume.target) : '');
    var createdAt = dateOnly(resume.createdAt) || dateOnly(resume.updatedAt) || today();
    var updatedAt = dateOnly(resume.updatedAt) || createdAt;

    var skillGroups;
    if (isLegacy) {
      var legacySkills = str(resume.skills);
      skillGroups = legacySkills
        ? [{ id: uid('skill'), label: '专业技能', content: legacySkills }]
        : [];
    } else {
      skillGroups = (Array.isArray(resume.skillGroups) ? resume.skillGroups : [])
        .map(normalizeSkillGroup).filter(Boolean);
    }

    var educations;
    if (isLegacy) {
      var legacyEducation = str(resume.education);
      educations = legacyEducation
        ? [{
            id: uid('edu'),
            period: '',
            school: legacyEducation,
            major: '',
            degree: '不填',
            courses: '',
            gpa: '',
            honors: ''
          }]
        : [];
    } else {
      educations = (Array.isArray(resume.educations) ? resume.educations : [])
        .map(normalizeEducation).filter(Boolean);
    }

    var experiences;
    if (isLegacy) {
      var legacyExperience = Array.isArray(resume.experience) ? resume.experience : [];
      experiences = legacyExperience.map(function (item) {
        item = item || {};
        var bullets = Array.isArray(item.bullets) ? item.bullets.map(str).filter(Boolean) : [];
        var projects = bullets.length
          ? [{
              id: uid('project'),
              name: '主要工作',
              period: '',
              background: '',
              mainWork: [{ id: uid('work'), title: '主要工作', details: bullets }],
              implementation: '',
              results: []
            }]
          : [];
        return {
          id: uid('exp'),
          company: str(item.company),
          role: str(item.role),
          period: str(item.period),
          projects: projects
        };
      }).filter(function (item) {
        return item.company || item.role || item.period || item.projects.length;
      });
    } else {
      experiences = (Array.isArray(resume.experiences) ? resume.experiences : [])
        .map(normalizeExperience).filter(Boolean);
    }

    var selfEvaluation = Array.isArray(resume.selfEvaluation)
      ? resume.selfEvaluation.map(str).filter(Boolean)
      : [];

    var unmapped = (Array.isArray(resume.unmapped) ? resume.unmapped : [])
      .map(normalizeUnmapped).filter(Boolean);

    var age = numberOrNull(basics.age);
    if (age != null && (age < 16 || age > 70)) age = null;

    var name = str(resume.name) || '未命名版本';
    if (name.length > 50) name = name.slice(0, 50);

    return {
      id: str(resume.id) || uid('resume'),
      name: name,
      tag: oneOf(RESUME_TAGS, resume.tag, '草稿'),
      source: oneOf(RESUME_SOURCES, resume.source, 'manual'),
      createdAt: createdAt,
      updatedAt: updatedAt,
      basics: {
        name: str(basics.name) || (str(profile.name) || '未填写姓名'),
        targetRole: targetRole || '未填写求职岗位',
        age: age,
        politicalStatus: str(basics.politicalStatus),
        phone: str(basics.phone),
        email: str(basics.email) || (isLegacy ? str(profile.email) : ''),
        photo: normalizePhoto(basics.photo)
      },
      summary: str(resume.summary),
      skillGroups: skillGroups,
      educations: educations,
      experiences: experiences,
      selfEvaluation: selfEvaluation,
      unmapped: unmapped
    };
  }

  function cloneResumeWithoutIds(input) {
    var copy = clone(input || {});
    copy.id = '';
    (Array.isArray(copy.skillGroups) ? copy.skillGroups : []).forEach(function (item) {
      item.id = '';
    });
    (Array.isArray(copy.educations) ? copy.educations : []).forEach(function (item) {
      item.id = '';
    });
    (Array.isArray(copy.experiences) ? copy.experiences : []).forEach(function (exp) {
      exp.id = '';
      (Array.isArray(exp.projects) ? exp.projects : []).forEach(function (project) {
        project.id = '';
        (Array.isArray(project.mainWork) ? project.mainWork : []).forEach(function (work) {
          work.id = '';
        });
      });
    });
    (Array.isArray(copy.unmapped) ? copy.unmapped : []).forEach(function (item) {
      item.id = '';
    });
    return copy;
  }

  function uniqueResumeName(name, used) {
    var base = str(name) || '未命名版本';
    if (base.length > 50) base = base.slice(0, 50);
    var lower = used.map(function (item) { return String(item).toLowerCase(); });
    if (lower.indexOf(base.toLowerCase()) === -1) return base;
    var n = 2;
    while (n < 1000) {
      var suffix = '（' + n + '）';
      var candidate = base.slice(0, 50 - suffix.length) + suffix;
      if (lower.indexOf(candidate.toLowerCase()) === -1) return candidate;
      n += 1;
    }
    return base;
  }

  function ensureUniqueResumeNames(resumes) {
    var used = [];
    resumes.forEach(function (resume) {
      resume.name = uniqueResumeName(resume.name, used);
      used.push(resume.name);
    });
    return resumes;
  }

  function keepOneDefault(resumes) {
    var seen = false;
    resumes.forEach(function (resume) {
      if (resume.tag !== '默认版本') return;
      if (seen) {
        resume.tag = '草稿';
      } else {
        seen = true;
      }
    });
    return resumes;
  }

  /* ---------- v1 -> v2 迁移 ---------- */

  function modeFromLabel(label) {
    var text = str(label);
    if (/电话/.test(text)) return 'phone';
    if (/现场|线下/.test(text)) return 'onsite';
    if (/笔试/.test(text)) return 'written';
    if (/视频|会议|飞书|腾讯|zoom/i.test(text)) return 'video';
    return 'other';
  }

  function migrateEvent(type, atValue, text, source, refId) {
    return {
      id: uid('event'),
      type: type,
      at: dateTime(atValue, nowISO()),
      text: text,
      source: source || 'user',
      refId: refId || ''
    };
  }

  function migrateV1Job(oldJob) {
    oldJob = oldJob || {};
    var createdAt = dateOnly(oldJob.createdAt) || today();
    var updatedAt = dateOnly(oldJob.updatedAt) || createdAt;
    var status = oneOf(['pending', 'interviewing', 'closed'], oldJob.status, 'pending');
    var rounds = [];
    var timeline = [];
    var followUpAt = '';
    var followUpNote = '';
    var nextAt = dateTime(oldJob.nextAt);
    var nextLabel = str(oldJob.nextLabel) || '面试';
    var nextStatus = str(oldJob.nextStatus);
    var isInterview = false;

    if (nextAt) {
      if (nextStatus === '待参加') {
        isInterview = true;
      } else if (nextStatus === '待跟进') {
        isInterview = false;
      } else {
        isInterview = status === 'interviewing' || /面|笔试|终面|电话|视频|现场|HR/i.test(nextLabel);
      }
    }

    if (nextAt && isInterview && status !== 'closed') {
      var roundStatus = parseDate(nextAt).getTime() < Date.now() ? 'done' : 'scheduled';
      rounds.push({
        id: uid('round'),
        seq: 1,
        name: nextLabel,
        mode: modeFromLabel(nextLabel),
        scheduledAt: nextAt,
        durationMin: null,
        place: '',
        interviewers: '',
        status: roundStatus,
        result: 'pending',
        score: null,
        questions: '',
        review: str(oldJob.nextNote),
        createdAt: dateTime(oldJob.updatedAt, nowISO()),
        updatedAt: dateTime(oldJob.updatedAt, nowISO())
      });
      timeline.push(migrateEvent('round_scheduled', oldJob.updatedAt, '安排' + nextLabel + '，' + formatShort(nextAt), 'user', rounds[0].id));
      if (roundStatus === 'done') {
        timeline.push(migrateEvent('round_done', nextAt, nextLabel + '完成，结果：待定', 'user', rounds[0].id));
      }
    } else if (nextAt && status !== 'closed') {
      followUpAt = nextAt;
      followUpNote = str(oldJob.nextNote) || nextLabel;
      timeline.push(migrateEvent('note', oldJob.updatedAt, '旧版安排：' + nextLabel + '，' + formatShort(nextAt), 'system', ''));
    } else if (nextAt && status === 'closed') {
      timeline.push(migrateEvent('note', oldJob.updatedAt, '旧版已结束岗位遗留安排：' + nextLabel + '，' + formatShort(nextAt), 'system', ''));
    }

    timeline.unshift(migrateEvent('applied', createdAt + 'T09:00:00', '投递简历', 'user', ''));
    timeline.push(migrateEvent('note', nowISO(), '数据升级：旧版“下次安排”已转换为面试轮次或跟进安排', 'system', ''));

    var respondedAt = status === 'pending' || status === 'interviewing' || status === 'closed'
      ? dateTime(updatedAt + 'T09:00:00')
      : null;
    var firstInterviewAt = status === 'interviewing'
      ? dateTime(updatedAt + 'T09:00:00')
      : (rounds.length ? rounds[0].scheduledAt : null);
    if (status === 'closed') {
      timeline.push(migrateEvent('outcome', updatedAt, '已结束：我放弃（迁移默认）', 'system', ''));
    }

    return {
      id: str(oldJob.id) || uid('job'),
      company: str(oldJob.company),
      title: str(oldJob.title),
      location: str(oldJob.location),
      salary: str(oldJob.salary),
      status: status,
      statusSince: dateTime(updatedAt + 'T00:00:00'),
      appliedAt: createdAt,
      expireAt: null,
      expiredAt: '',
      respondedAt: respondedAt,
      firstInterviewAt: firstInterviewAt,
      closedAt: status === 'closed' ? dateTime(updatedAt + 'T17:00:00') : null,
      offerAt: null,
      outcome: status === 'closed' ? 'withdrawn' : null,
      source: '',
      contact: { name: '', role: '', info: '' },
      url: '',
      followUpAt: followUpAt,
      followUpNote: followUpNote,
      description: str(oldJob.description),
      notes: str(oldJob.notes),
      rounds: rounds,
      timeline: timeline,
      createdAt: createdAt,
      updatedAt: updatedAt,
      _migrated: true
    };
  }

  function migrateV1(state) {
    var migrated = {
      version: SCHEMA_VERSION,
      profile: state.profile || { name: '林岸', email: 'lin.an@example.com' },
      jobs: (Array.isArray(state.jobs) ? state.jobs : []).map(migrateV1Job),
      questions: Array.isArray(state.questions) ? state.questions : [],
      resumes: Array.isArray(state.resumes) ? state.resumes : []
    };
    return migrated;
  }

  function normalizeState(state) {
    var topics = normalizeTopics(state.topics);
    var profile = {
      name: str(state.profile && state.profile.name) || '林岸',
      email: str(state.profile && state.profile.email) || 'lin.an@example.com'
    };
    var resumes = (Array.isArray(state.resumes) ? state.resumes : []).map(function (resume) {
      return normalizeResume(resume, profile);
    });
    resumes = ensureUniqueResumeNames(resumes);
    resumes = keepOneDefault(resumes);
    return {
      version: SCHEMA_VERSION,
      profile: profile,
      topics: topics,
      jobs: (Array.isArray(state.jobs) ? state.jobs : []).map(normalizeJob),
      questions: (Array.isArray(state.questions) ? state.questions : []).map(function (question) {
        return normalizeQuestion(question, topics);
      }),
      resumes: resumes
    };
  }

  function isValid(state) {
    return Boolean(
      state &&
      (state.version === 1 || state.version === SCHEMA_VERSION) &&
      state.profile &&
      Array.isArray(state.jobs) &&
      Array.isArray(state.questions) &&
      Array.isArray(state.resumes)
    );
  }

  /* ---------- 读写与通知 ---------- */

  var listeners = [];

  function notify(source) {
    var snapshot = clone(state);
    listeners.slice().forEach(function (fn) {
      try {
        fn(snapshot, source);
      } catch (error) {
        console.error('数据订阅回调出错：', error);
      }
    });
  }

  function save() {
    if (!canPersist) return false;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      canPersist = false;
      console.warn('本地存储写入失败，数据只保留在内存中。', error);
      return false;
    }
  }

  function backupRaw(raw) {
    try {
      localStorage.setItem(KEY + '-backup', raw);
      return true;
    } catch (error) {
      console.warn('原始数据备份失败，已停止写入以保护原数据。', error);
      return false;
    }
  }

  function load() {
    if (canPersist) {
      var raw = null;
      try {
        raw = localStorage.getItem(KEY);
      } catch (error) {
        loadWarning = '本地数据读取失败，已使用示例数据。';
        console.warn('本地数据读取失败，将使用示例数据。', error);
      }
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          if (isValid(parsed)) {
            if (parsed.version === 1) {
              var migrated = normalizeState(migrateV1(parsed));
              try {
                localStorage.setItem(KEY, JSON.stringify(migrated));
              } catch (writeError) {
                loadWarning = '数据升级失败，已保留原数据。';
                console.warn('迁移写回失败，保留内存迁移结果。', writeError);
              }
              return migrated;
            }
            var normalized = normalizeState(parsed);
            var needsTopicMigration = !Array.isArray(parsed.topics) ||
              parsed.topics.length === 0 ||
              (Array.isArray(parsed.questions) && parsed.questions.some(function (question) {
                return question && (question.category || !question.topicId);
              }));
            var needsResumeMigration = Array.isArray(parsed.resumes) && parsed.resumes.some(function (resume) {
              return resume && (!resume.basics || typeof resume.basics !== 'object');
            });
            if (needsTopicMigration || needsResumeMigration) {
              try {
                localStorage.setItem(KEY, JSON.stringify(normalized));
              } catch (topicWriteError) {
                loadWarning = '数据升级失败，已保留原数据。';
                console.warn('数据迁移写回失败，保留内存迁移结果。', topicWriteError);
              }
            }
            return normalized;
          }
          var backedUp = backupRaw(raw);
          if (!backedUp) canPersist = false;
          loadWarning = backedUp
            ? '本地数据格式不支持，原始数据已备份，当前使用示例数据。'
            : '原始数据无法备份，已停止写入，修改只保留在本次会话。';
          console.warn('本地数据格式不支持，' + (backedUp ? '已备份。' : '备份失败。'));
        } catch (error) {
          var backedUpParse = backupRaw(raw);
          if (!backedUpParse) canPersist = false;
          loadWarning = backedUpParse
            ? '本地数据读取失败，原始数据已备份，当前使用示例数据。'
            : '原始数据无法备份，已停止写入，修改只保留在本次会话。';
          console.warn('本地数据读取失败，' + (backedUpParse ? '已备份。' : '备份失败。'), error);
        }
      }
    }

    var fresh = normalizeState(seed());
    if (canPersist) {
      try {
        localStorage.setItem(KEY, JSON.stringify(fresh));
      } catch (error) {
        canPersist = false;
        loadWarning = '本地存储不可用，修改只保留在本次会话。';
      }
    }
    return fresh;
  }

  var state = load();

  function commit(mutate) {
    var draft = clone(state);
    var next = mutate(draft);
    if (!next) return null;
    state = next;
    var saved = save();
    notify(saved ? 'local' : 'storage-error');
    return clone(state);
  }

  function commitStrict(mutate) {
    var previous = state;
    var draft = clone(state);
    var next = mutate(draft);
    if (!next) return { ok: false, reason: 'invalid', state: clone(previous) };
    state = next;
    var saved = save();
    if (!saved) {
      state = previous;
      notify('storage-error');
      return { ok: false, reason: 'storage', state: clone(previous) };
    }
    notify('local');
    return { ok: true, state: clone(state) };
  }

  window.addEventListener('storage', function (event) {
    if (event.key !== KEY || !event.newValue) return;
    try {
      var parsed = JSON.parse(event.newValue);
      if (!isValid(parsed)) return;
      var incoming = parsed.version === 1 ? migrateV1(parsed) : parsed;
      state = normalizeState(incoming);
      notify('external');
    } catch (error) {
      console.warn('跨页面数据更新失败。', error);
    }
  });

  /* ---------- 状态机与时间线内部工具 ---------- */

  function findJob(draft, id) {
    return draft.jobs.find(function (job) { return job.id === id; }) || null;
  }

  function appendEvent(job, type, atValue, text, source, refId) {
    job.timeline.push({
      id: uid('event'),
      type: type,
      at: dateTime(atValue, nowISO()),
      text: text,
      source: source || 'user',
      refId: refId || ''
    });
    if (job.timeline.length > TIMELINE_LIMIT) {
      job.timeline = job.timeline.slice(job.timeline.length - TIMELINE_LIMIT);
    }
  }

  function clearOutcome(job) {
    job.outcome = null;
    job.closedAt = null;
    job.offerAt = null;
  }

  function applyTransition(job, nextStatus, options) {
    options = options || {};
    var from = job.status;
    if (from === nextStatus) return false;
    var allowed = ALLOWED[from] || [];
    if (allowed.indexOf(nextStatus) === -1) return false;
    if (options.source === 'system' && !(from === 'applied' && nextStatus === 'expired')) return false;

    var at = dateTime(options.at, nowISO());
    var startDate = dateOnly(options.startDate || at) || today();

    if (from === 'closed') clearOutcome(job);

    if (nextStatus === 'applied') {
      if (options.appliedAt) job.appliedAt = dateOnly(options.appliedAt);
      if (!job.appliedAt) job.appliedAt = startDate;
      job.expireAt = computeExpireAt(startDate);
      job.expiredAt = '';
      clearOutcome(job);
    } else {
      job.expireAt = null;
    }

    if (nextStatus === 'pending') {
      job.expiredAt = '';
      if (!job.respondedAt) job.respondedAt = at;
      clearOutcome(job);
    }

    if (nextStatus === 'interviewing') {
      job.expiredAt = '';
      if (!job.respondedAt) job.respondedAt = at;
      if (!job.firstInterviewAt) job.firstInterviewAt = at;
      clearOutcome(job);
    }

    if (nextStatus === 'closed') {
      if (from !== 'expired') job.expiredAt = '';
      job.outcome = oneOf(OUTCOME_ORDER, options.outcome, job.outcome || 'withdrawn');
      job.closedAt = at;
      job.offerAt = job.outcome === 'offer' ? (job.offerAt || at) : null;
      if (!job.respondedAt && (job.outcome === 'offer' || job.outcome === 'rejected' || job.rounds.length || job.firstInterviewAt)) {
        job.respondedAt = at;
      }
      job.followUpAt = '';
      job.followUpNote = '';
    }

    if (nextStatus === 'expired') {
      job.expiredAt = at;
      job.expireAt = null;
      clearOutcome(job);
    }

    job.status = nextStatus;
    job.statusSince = at;
    job.updatedAt = dateOnly(at) || today();

    if (options.eventType === 'auto_expire') {
      appendEvent(job, 'auto_expire', at, options.eventText || '投递后 3 个自然日无进展，系统自动标记为已失效', 'system');
    } else if (nextStatus === 'closed') {
      appendEvent(job, 'outcome', at, '已结束：' + (OUTCOME_LABELS[job.outcome] || '未选择结果'), 'user');
    } else {
      appendEvent(
        job,
        'status',
        at,
        options.eventText || ('状态由“' + (STATUS_LABELS[from] || from) + '”改为“' + (STATUS_LABELS[nextStatus] || nextStatus) + '”'),
        options.source === 'system' ? 'system' : 'user'
      );
    }
    return true;
  }

  /* ---------- 对外 API ---------- */

  window.QingheData = {
    today: today,
    nowISO: nowISO,
    STATUS_ORDER: STATUS_ORDER.slice(),
    STATUS_LABELS: Object.assign({}, STATUS_LABELS),
    OUTCOME_ORDER: OUTCOME_ORDER.slice(),
    OUTCOME_LABELS: Object.assign({}, OUTCOME_LABELS),
    ROUND_MODES: ROUND_MODES.slice(),
    ROUND_MODE_LABELS: Object.assign({}, ROUND_MODE_LABELS),
    ROUND_STATUSES: ROUND_STATUSES.slice(),
    ROUND_STATUS_LABELS: Object.assign({}, ROUND_STATUS_LABELS),
    ROUND_RESULTS: ROUND_RESULTS.slice(),
    ROUND_RESULT_LABELS: Object.assign({}, ROUND_RESULT_LABELS),
    SOURCE_OPTIONS: SOURCE_OPTIONS.slice(),
    TOPIC_LIMIT: TOPIC_LIMIT,
    TOPIC_NAME_MAX: TOPIC_NAME_MAX,
    RESUME_LIMIT: RESUME_LIMIT,
    RESUME_TAGS: RESUME_TAGS.slice(),
    RESUME_SOURCES: RESUME_SOURCES.slice(),
    RESUME_DEGREES: RESUME_DEGREES.slice(),

    isPersistent: function () {
      return canPersist;
    },

    getLoadWarning: function () {
      return loadWarning;
    },

    getState: function () {
      return clone(state);
    },

    subscribe: function (fn) {
      listeners.push(fn);
      return function () {
        var index = listeners.indexOf(fn);
        if (index !== -1) listeners.splice(index, 1);
      };
    },

    snapshotJob: function (id) {
      var job = state.jobs.find(function (item) { return item.id === id; });
      return job ? clone(job) : null;
    },

    /* 岗位 */
    addJob: function (input) {
      input = input || {};
      var job = normalizeJob(input);
      job.id = str(input.id) || job.id;
      job.createdAt = dateOnly(input.createdAt) || today();
      job.updatedAt = today();
      job.appliedAt = dateOnly(input.appliedAt) || job.createdAt;
      if (job.status === 'applied') {
        job.statusSince = job.appliedAt + 'T00:00:00';
        job.expireAt = computeExpireAt(job.appliedAt);
      } else {
        job.statusSince = dateTime(input.statusSince, nowISO());
        job.expireAt = null;
        if (!job.respondedAt && (job.status === 'pending' || job.status === 'interviewing' || job.status === 'closed')) {
          job.respondedAt = job.statusSince;
        }
        if (job.status === 'interviewing' && !job.firstInterviewAt) {
          job.firstInterviewAt = job.statusSince;
        }
        if (job.status === 'closed') {
          job.closedAt = job.closedAt || job.statusSince;
          job.outcome = oneOf(OUTCOME_ORDER, input.outcome, 'withdrawn');
          job.offerAt = job.outcome === 'offer' ? (job.offerAt || job.closedAt) : null;
          appendEvent(job, 'outcome', job.closedAt, '已结束：' + OUTCOME_LABELS[job.outcome], 'user');
        } else {
          appendEvent(job, 'status', job.statusSince, '初始状态为“' + STATUS_LABELS[job.status] + '”', 'user');
        }
      }
      if (!job.timeline.length) {
        appendEvent(job, 'applied', job.appliedAt + 'T09:00:00', '投递简历', 'user');
      }
      commit(function (draft) {
        draft.jobs.unshift(job);
        return draft;
      });
      return clone(job);
    },

    updateJob: function (id, patch) {
      patch = patch || {};
      var updated = null;
      commit(function (draft) {
        var job = findJob(draft, id);
        if (!job) return null;
        var oldAppliedAt = job.appliedAt;
        var oldOutcome = job.outcome;

        if (patch.status && patch.status !== job.status) {
          applyTransition(job, patch.status, {
            outcome: patch.outcome,
            source: 'user',
            at: nowISO()
          });
        } else if (job.status === 'closed' && patch.outcome && patch.outcome !== job.outcome) {
          job.outcome = oneOf(OUTCOME_ORDER, patch.outcome, job.outcome);
          job.offerAt = job.outcome === 'offer' ? (job.offerAt || nowISO()) : null;
          appendEvent(job, 'outcome', nowISO(), '结果改为：' + OUTCOME_LABELS[job.outcome], 'user');
          job.updatedAt = today();
        }

        if (patch.company != null) job.company = str(patch.company);
        if (patch.title != null) job.title = str(patch.title);
        if (patch.location != null) job.location = str(patch.location);
        if (patch.salary != null) job.salary = str(patch.salary);
        if (patch.source != null) job.source = str(patch.source);
        if (patch.description != null) job.description = str(patch.description);
        if (patch.notes != null) job.notes = str(patch.notes);
        if (patch.url != null) job.url = str(patch.url);
        if (patch.contact != null) job.contact = normalizeContact(patch.contact);

        if (patch.appliedAt != null) {
          job.appliedAt = dateOnly(patch.appliedAt) || job.appliedAt;
          if (job.status === 'applied' && job.appliedAt !== oldAppliedAt) {
            job.statusSince = job.appliedAt + 'T00:00:00';
            job.expireAt = computeExpireAt(job.appliedAt);
          }
        }

        if (patch.followUpAt != null) job.followUpAt = dateTime(patch.followUpAt);
        if (patch.followUpNote != null) job.followUpNote = str(patch.followUpNote);
        if (job.status === 'closed') {
          job.followUpAt = '';
          job.followUpNote = '';
        }

        if (patch.outcome != null && job.status === 'closed' && !patch.status) {
          job.outcome = oneOf(OUTCOME_ORDER, patch.outcome, job.outcome);
        }

        job.updatedAt = today();
        updated = clone(job);
        return draft;
      });
      return updated;
    },

    changeJobStatus: function (id, nextStatus, options) {
      options = options || {};
      var updated = null;
      commit(function (draft) {
        var job = findJob(draft, id);
        if (!job) return null;
        var changed = applyTransition(job, nextStatus, {
          outcome: options.outcome,
          source: options.source || 'user',
          at: options.at || nowISO(),
          startDate: options.startDate,
          eventText: options.eventText,
          eventType: options.eventType
        });
        if (!changed) return null;
        updated = clone(job);
        return draft;
      });
      return updated;
    },

    deleteJob: function (id) {
      var removed = null;
      commit(function (draft) {
        var job = findJob(draft, id);
        if (!job) return null;
        removed = clone(job);
        draft.jobs = draft.jobs.filter(function (item) { return item.id !== id; });
        return draft;
      });
      return removed;
    },

    restoreJob: function (job) {
      if (!job) return null;
      var restored = normalizeJob(job);
      commit(function (draft) {
        var index = draft.jobs.findIndex(function (item) { return item.id === restored.id; });
        if (index === -1) {
          draft.jobs.unshift(restored);
        } else {
          draft.jobs[index] = restored;
        }
        return draft;
      });
      return clone(restored);
    },

    /* 自动失效 */
    runExpiryCheck: function () {
      var expired = [];
      commit(function (draft) {
        var now = new Date();
        var nowTime = now.getTime();
        draft.jobs.forEach(function (job) {
          if (job.status !== 'applied' || !job.expireAt) return;
          var expireDate = parseDate(job.expireAt);
          if (!expireDate || expireDate.getTime() > nowTime) return;
          var before = clone(job);
          var changed = applyTransition(job, 'expired', {
            source: 'system',
            at: nowISO(),
            eventText: '投递后 3 个自然日无进展，系统自动标记为已失效',
            eventType: 'auto_expire'
          });
          if (changed) expired.push({ id: job.id, snapshot: before });
        });
        return expired.length ? draft : null;
      });
      return expired;
    },

    restoreExpired: function (ids) {
      var idSet = {};
      (ids || []).forEach(function (id) { idSet[id] = true; });
      var count = 0;
      commit(function (draft) {
        draft.jobs.forEach(function (job) {
          if (!idSet[job.id] || job.status !== 'expired') return;
          var changed = applyTransition(job, 'applied', {
            source: 'user',
            at: nowISO(),
            startDate: today(),
            eventText: '撤销自动失效，恢复为投递中并重新计时'
          });
          if (changed) count += 1;
        });
        return count ? draft : null;
      });
      return count;
    },

    markExpiredAsPending: function (ids) {
      var idSet = {};
      (ids || []).forEach(function (id) { idSet[id] = true; });
      var count = 0;
      commit(function (draft) {
        draft.jobs.forEach(function (job) {
          if (!idSet[job.id] || job.status !== 'expired') return;
          var changed = applyTransition(job, 'pending', {
            source: 'user',
            at: nowISO(),
            eventText: '由已失效手动恢复为待跟进'
          });
          if (changed) count += 1;
        });
        return count ? draft : null;
      });
      return count;
    },

    /* 面试轮次 */
    addRound: function (jobId, input) {
      input = input || {};
      var result = null;
      commit(function (draft) {
        var job = findJob(draft, jobId);
        if (!job) return null;
        var previousStatus = job.status;
        var maxSeq = job.rounds.reduce(function (max, item) {
          return Math.max(max, Number(item.seq) || 0);
        }, 0);
        var round = normalizeRound(input, job.rounds.length);
        round.seq = Number(input.seq) > 0 ? Number(input.seq) : maxSeq + 1;
        job.rounds.push(round);
        job.updatedAt = today();

        appendEvent(job, 'round_scheduled', nowISO(), '安排' + round.name + '（' + ROUND_MODE_LABELS[round.mode] + '），' + formatShort(round.scheduledAt), 'user', round.id);
        if (round.status === 'done') {
          appendEvent(job, 'round_done', nowISO(), round.name + '完成，结果：' + ROUND_RESULT_LABELS[round.result], 'user', round.id);
          if (round.result === 'passed' || round.result === 'failed') {
            appendEvent(job, 'round_result', nowISO(), round.name + '结果：' + ROUND_RESULT_LABELS[round.result], 'user', round.id);
          }
        }

        if ((previousStatus === 'applied' || previousStatus === 'pending') &&
            (round.status === 'scheduled' || round.status === 'done')) {
          applyTransition(job, 'interviewing', {
            source: 'user',
            at: nowISO(),
            eventText: '添加面试记录，岗位自动进入面试中'
          });
        } else if (job.status === 'interviewing') {
          if (!job.respondedAt) job.respondedAt = nowISO();
          if (!job.firstInterviewAt) job.firstInterviewAt = nowISO();
        }

        result = {
          job: clone(job),
          round: clone(round),
          previousStatus: previousStatus,
          autoStatus: previousStatus !== job.status
        };
        return draft;
      });
      return result;
    },

    updateRound: function (jobId, roundId, input) {
      input = input || {};
      var result = null;
      commit(function (draft) {
        var job = findJob(draft, jobId);
        if (!job) return null;
        var index = job.rounds.findIndex(function (round) { return round.id === roundId; });
        if (index === -1) return null;
        var oldRound = job.rounds[index];
        var merged = normalizeRound(Object.assign({}, oldRound, input, {
          id: oldRound.id,
          seq: oldRound.seq,
          createdAt: oldRound.createdAt,
          updatedAt: nowISO()
        }), index);
        job.rounds[index] = merged;
        job.updatedAt = today();

        if (oldRound.scheduledAt !== merged.scheduledAt) {
          appendEvent(job, 'round_scheduled', nowISO(), merged.name + '改期到 ' + formatShort(merged.scheduledAt), 'user', merged.id);
        }
        if (oldRound.status !== merged.status) {
          if (merged.status === 'done') {
            appendEvent(job, 'round_done', nowISO(), merged.name + '完成，结果：' + ROUND_RESULT_LABELS[merged.result], 'user', merged.id);
          } else {
            appendEvent(job, 'note', nowISO(), merged.name + '状态改为：' + ROUND_STATUS_LABELS[merged.status], 'user', merged.id);
          }
        }
        if (oldRound.result !== merged.result && merged.status === 'done') {
          appendEvent(job, 'round_result', nowISO(), merged.name + '结果：' + ROUND_RESULT_LABELS[merged.result], 'user', merged.id);
        }
        if (job.status === 'interviewing') {
          if (!job.respondedAt) job.respondedAt = nowISO();
          if (!job.firstInterviewAt) job.firstInterviewAt = nowISO();
        }
        result = { job: clone(job), round: clone(merged) };
        return draft;
      });
      return result;
    },

    deleteRound: function (jobId, roundId) {
      var result = null;
      commit(function (draft) {
        var job = findJob(draft, jobId);
        if (!job) return null;
        var round = job.rounds.find(function (item) { return item.id === roundId; });
        if (!round) return null;
        job.rounds = job.rounds.filter(function (item) { return item.id !== roundId; });
        appendEvent(job, 'note', nowISO(), '删除了一轮面试记录（' + round.name + '）', 'user', '');
        job.updatedAt = today();
        result = clone(job);
        return draft;
      });
      return result;
    },

    /* 跟进 */
    addFollowUp: function (jobId, input) {
      input = input || {};
      var content = str(input.content);
      if (!content) return null;
      var result = null;
      commit(function (draft) {
        var job = findJob(draft, jobId);
        if (!job) return null;
        var at = dateTime(input.at, nowISO());
        appendEvent(job, 'followup', at, '跟进：' + content, 'user', '');
        job.followUpAt = dateTime(input.nextAt);
        job.followUpNote = str(input.nextNote);
        job.updatedAt = today();
        if (input.markPending && job.status !== 'pending' && job.status !== 'closed') {
          applyTransition(job, 'pending', {
            source: 'user',
            at: at,
            eventText: '记录跟进，岗位改为待跟进'
          });
        }
        if (job.status === 'closed') {
          job.followUpAt = '';
          job.followUpNote = '';
        }
        result = clone(job);
        return draft;
      });
      return result;
    },

    setFollowUp: function (jobId, input) {
      input = input || {};
      var result = null;
      commit(function (draft) {
        var job = findJob(draft, jobId);
        if (!job) return null;
        job.followUpAt = dateTime(input.followUpAt);
        job.followUpNote = str(input.followUpNote);
        job.updatedAt = today();
        result = clone(job);
        return draft;
      });
      return result;
    },

    updateNotes: function (jobId, notes) {
      var result = null;
      commit(function (draft) {
        var job = findJob(draft, jobId);
        if (!job) return null;
        job.notes = str(notes);
        job.updatedAt = today();
        result = clone(job);
        return draft;
      });
      return result;
    },

    deleteTimelineEvent: function (jobId, eventId) {
      var result = null;
      commit(function (draft) {
        var job = findJob(draft, jobId);
        if (!job) return null;
        var event = job.timeline.find(function (item) { return item.id === eventId; });
        if (!event || event.type !== 'followup') return null;
        job.timeline = job.timeline.filter(function (item) { return item.id !== eventId; });
        job.updatedAt = today();
        result = clone(job);
        return draft;
      });
      return result;
    },

    /* 主题 */
    addTopic: function (name) {
      var code = topicNameError(state.topics, name, '');
      if (code) return { ok: false, code: code };
      if (state.topics.length >= TOPIC_LIMIT) return { ok: false, code: 'limit' };
      var topic = { id: uid('topic'), name: str(name) };
      commit(function (draft) {
        draft.topics.push(topic);
        return draft;
      });
      return { ok: true, topic: clone(topic) };
    },

    renameTopic: function (id, name) {
      var topic = topicById(state.topics, id);
      if (!topic) return { ok: false, code: 'missing' };
      var code = topicNameError(state.topics, name, id);
      if (code) return { ok: false, code: code };
      var value = str(name);
      if (value === topic.name) return { ok: true, topic: clone(topic), unchanged: true };
      var updated = null;
      commit(function (draft) {
        draft.topics = draft.topics.map(function (item) {
          if (item.id !== id) return item;
          updated = { id: item.id, name: value };
          return updated;
        });
        return draft;
      });
      return { ok: true, topic: clone(updated) };
    },

    deleteTopic: function (id) {
      var topic = topicById(state.topics, id);
      if (!topic) return { ok: false, code: 'missing' };
      if (state.topics.length <= 1) return { ok: false, code: 'last' };
      if (state.questions.some(function (question) { return question.topicId === id; })) {
        return { ok: false, code: 'not-empty' };
      }
      commit(function (draft) {
        draft.topics = draft.topics.filter(function (item) { return item.id !== id; });
        return draft;
      });
      return { ok: true };
    },

    /* 题目 */
    saveQuestion: function (id, input) {
      input = input || {};
      var editing = Boolean(id);
      if (editing && !state.questions.some(function (question) { return question.id === id; })) {
        return { ok: false, code: 'missing' };
      }

      var text = str(input.text);
      if (!text) return { ok: false, field: 'text', code: 'text-required' };
      if (text.length > 300) return { ok: false, field: 'text', code: 'text-too-long' };

      var thoughts = Array.isArray(input.thoughts)
        ? input.thoughts.map(str).filter(Boolean)
        : [];
      if (thoughts.length > 10) {
        return { ok: false, field: 'thoughts', code: 'thoughts-count' };
      }
      if (thoughts.some(function (thought) { return thought.length > 200; })) {
        return { ok: false, field: 'thoughts', code: 'thoughts-length' };
      }
      if (thoughts.join('\n').length > 2000) {
        return { ok: false, field: 'thoughts', code: 'thoughts-total' };
      }

      var newTopic = input.topicId === '__new__';
      var topicId = str(input.topicId);
      var newTopicName = str(input.newTopicName);
      var existingTopic = null;
      if (newTopic) {
        var nameCode = topicNameError(state.topics, newTopicName, '');
        if (nameCode) return { ok: false, field: 'newTopicName', code: nameCode };
        if (state.topics.length >= TOPIC_LIMIT) {
          return { ok: false, field: 'newTopicName', code: 'limit' };
        }
      } else {
        existingTopic = topicById(state.topics, topicId);
        if (!existingTopic) return { ok: false, field: 'topicId', code: 'topic-missing' };
      }

      var saved = null;
      var createdTopic = null;
      commit(function (draft) {
        var finalTopicId = topicId;
        if (newTopic) {
          createdTopic = { id: uid('topic'), name: newTopicName };
          draft.topics.push(createdTopic);
          finalTopicId = createdTopic.id;
        }
        var question = normalizeQuestion({
          id: editing ? id : uid('question'),
          text: text,
          topicId: finalTopicId,
          difficulty: input.difficulty,
          thoughts: thoughts,
          practiced: Boolean(input.practiced)
        }, draft.topics);
        if (editing) {
          draft.questions = draft.questions.map(function (item) {
            return item.id === id ? question : item;
          });
        } else {
          draft.questions.unshift(question);
        }
        saved = question;
        return draft;
      });

      return {
        ok: true,
        question: clone(saved),
        topic: createdTopic ? clone(createdTopic) : clone(existingTopic),
        createdTopic: Boolean(createdTopic)
      };
    },

    deleteQuestion: function (id) {
      var existed = state.questions.some(function (question) { return question.id === id; });
      if (!existed) return false;
      commit(function (draft) {
        draft.questions = draft.questions.filter(function (question) { return question.id !== id; });
        return draft;
      });
      return true;
    },

    toggleQuestion: function (id) {
      var updated = null;
      commit(function (draft) {
        draft.questions = draft.questions.map(function (question) {
          if (question.id !== id) return question;
          updated = Object.assign({}, question, { practiced: !question.practiced });
          return updated;
        });
        return draft;
      });
      return updated ? clone(updated) : null;
    },

    /* 简历 */
    snapshotResume: function (id) {
      var resume = state.resumes.find(function (item) { return item.id === id; });
      return resume ? clone(resume) : null;
    },

    addResume: function (input) {
      if (state.resumes.length >= RESUME_LIMIT) return null;
      var resume = normalizeResume(input, state.profile);
      resume.name = uniqueResumeName(resume.name, state.resumes.map(function (item) { return item.name; }));
      resume.createdAt = dateOnly(input && input.createdAt) || today();
      resume.updatedAt = today();
      commit(function (draft) {
        draft.resumes.unshift(resume);
        draft.resumes = keepOneDefault(draft.resumes);
        return draft;
      });
      return clone(resume);
    },

    addResumes: function (list, options) {
      options = options || {};
      list = Array.isArray(list) ? list : [];
      if (!list.length) return { ok: false, reason: 'empty', state: clone(state) };
      if (state.resumes.length + list.length > RESUME_LIMIT) {
        return { ok: false, reason: 'limit', state: clone(state) };
      }
      var prepared = list.map(function (input) {
        return normalizeResume(cloneResumeWithoutIds(input), state.profile);
      });
      var used = state.resumes.map(function (item) { return item.name; });
      prepared.forEach(function (resume) {
        resume.name = uniqueResumeName(resume.name, used);
        used.push(resume.name);
      });

      if (options.tagMode === 'preserve-if-empty' && state.resumes.length === 0) {
        var seenDefault = false;
        prepared.forEach(function (resume) {
          if (resume.tag !== '默认版本') return;
          if (seenDefault) resume.tag = '草稿';
          else seenDefault = true;
        });
      } else {
        prepared.forEach(function (resume) { resume.tag = '草稿'; });
      }

      var result = commitStrict(function (draft) {
        draft.resumes = prepared.concat(draft.resumes);
        draft.resumes = ensureUniqueResumeNames(draft.resumes);
        draft.resumes = keepOneDefault(draft.resumes);
        return draft;
      });
      if (!result.ok) return result;
      return { ok: true, count: prepared.length, resumes: clone(prepared), state: result.state };
    },

    restoreResume: function (snapshot, index) {
      if (!snapshot || typeof snapshot !== 'object') {
        return { ok: false, reason: 'invalid', state: clone(state) };
      }
      if (state.resumes.length + 1 > RESUME_LIMIT) {
        return { ok: false, reason: 'limit', state: clone(state) };
      }
      var resume = normalizeResume(cloneResumeWithoutIds(snapshot), state.profile);
      resume.name = uniqueResumeName(resume.name, state.resumes.map(function (item) { return item.name; }));
      var result = commitStrict(function (draft) {
        var at = Number(index);
        if (!isFinite(at) || at < 0 || at > draft.resumes.length) at = 0;
        draft.resumes.splice(at, 0, resume);
        draft.resumes = keepOneDefault(draft.resumes);
        return draft;
      });
      if (!result.ok) return result;
      return { ok: true, resume: clone(resume), state: result.state };
    },

    updateResume: function (id, patch) {
      var updated = null;
      commit(function (draft) {
        draft.resumes = draft.resumes.map(function (resume) {
          if (resume.id !== id) return resume;
          updated = normalizeResume(Object.assign({}, resume, patch, {
            id: resume.id,
            createdAt: resume.createdAt,
            updatedAt: today()
          }), draft.profile);
          return updated;
        });
        if (updated && updated.tag === '默认版本') {
          draft.resumes = draft.resumes.map(function (resume) {
            if (resume.id === updated.id || resume.tag !== '默认版本') return resume;
            return Object.assign({}, resume, { tag: '草稿' });
          });
        }
        draft.resumes = keepOneDefault(draft.resumes);
        return draft;
      });
      return updated ? clone(updated) : null;
    },

    setResumeTag: function (id, tag) {
      tag = oneOf(RESUME_TAGS, tag, '草稿');
      var updated = null;
      commit(function (draft) {
        draft.resumes = draft.resumes.map(function (resume) {
          if (resume.id !== id) return resume;
          updated = Object.assign({}, resume, { tag: tag });
          return updated;
        });
        if (updated && tag === '默认版本') {
          draft.resumes = draft.resumes.map(function (resume) {
            if (resume.id === updated.id || resume.tag !== '默认版本') return resume;
            return Object.assign({}, resume, { tag: '草稿' });
          });
        }
        draft.resumes = keepOneDefault(draft.resumes);
        return draft;
      });
      return updated ? clone(updated) : null;
    },

    deleteResume: function (id) {
      var existed = state.resumes.some(function (resume) { return resume.id === id; });
      if (!existed) return false;
      commit(function (draft) {
        draft.resumes = draft.resumes.filter(function (resume) { return resume.id !== id; });
        return draft;
      });
      return true;
    },

    /* 恢复示例数据，供演示与调试使用 */
    reset: function () {
      state = normalizeState(seed());
      var saved = save();
      notify(saved ? 'local' : 'storage-error');
      return clone(state);
    }
  };
})();
