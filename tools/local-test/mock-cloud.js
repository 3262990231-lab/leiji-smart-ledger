/**
 * Minimal in-memory stand-in for the wx-server-sdk used by the cloud functions.
 *
 * WHY: the real cloud environment needs a WeChat account, so the permission and
 * boundary cases in docs/50-test-cases.md could not be executed at all. The cloud
 * functions are plain Node modules (exports.main), so replacing the SDK lets us
 * actually RUN those cases on this machine and record real output.
 *
 * WHAT THIS IS NOT: it is not the WeChat cloud. Results here prove the JS logic
 * (permission gates, validation, overlap checks) -- NOT the real database rules,
 * indexes, or network behaviour. Cloud-env execution is still required.
 *
 * Supported surface (only what the cloud functions actually call):
 *   cloud.init / cloud.DYNAMIC_CURRENT_ENV / cloud.database / cloud.getWXContext
 *   db.collection().where().limit().skip().orderBy().get() / .count() / .add()
 *   db.collection().doc(id).get() / .update() / .set()
 *   db.runTransaction(callback)（失败时回滚内存快照）
 *   db.collection().aggregate().match().group().end()   <- 只认 $.sum 与 "$字段" 引用
 *   db.command (eq / neq / gte / or / and), db.command.aggregate.sum, db.RegExp, db.serverDate
 *
 * AGGREGATE SCOPE (B-17): the debt sums now run in the database, so this stand-in
 * implements exactly the pipeline the cloud functions use -- `match()` then
 * `group({ _id: null | '$field', total: $.sum('$field') })`. Any other stage or
 * accumulator THROWS instead of silently computing something wrong.
 */

'use strict';

const state = {
  data: new Map(),
  openid: '',
  seq: 0,
  broken: new Map(),
  files: new Map(),
};

function reset(seed) {
  state.data = new Map();
  state.openid = '';
  state.seq = 0;
  state.broken = new Map();
  state.files = new Map();
  Object.keys(seed || {}).forEach((name) => {
    state.data.set(name, (seed[name] || []).map((doc) => Object.assign({}, doc)));
  });
}

/**
 * Emulate a collection that the cloud refuses to touch -- e.g. the real
 * "-502005 Db or Table not exist" you get before the collection has been created.
 * serviceList is expected to survive that (the intro slot is empty this round).
 */
function breakCollection(name, error) {
  state.broken.set(name, error || { errCode: -502005, message: 'Db or Table not exist' });
}

function setFile(fileId, content) {
  state.files.set(String(fileId), Buffer.isBuffer(content) ? Buffer.from(content) : Buffer.from(String(content)));
}

function snapshot(name) {
  return (state.data.get(name) || []).map((doc) => Object.assign({}, doc));
}

function setOpenid(value) {
  state.openid = value || '';
}

function rows(name) {
  if (!state.data.has(name)) state.data.set(name, []);
  return state.data.get(name);
}

/**
 * 第 22 轮：与真云对齐的 `data:` 包装校验。
 *   `.add() / .update() / .set()` 在真云都必须写 `{ data: {...} }`；旧替身把裸对象也当数据用，
 *   于是"事务里 update/set 漏 data 包装"这种错在本地 365 条用例里一条都照不出来（第 21 轮
 *   "点结清 = 服务异常"的真因）。这里照真云的报错抛，谁漏谁红。
 */
function requireData(options) {
  if (!options || typeof options.data !== 'object' || options.data === null) {
    throw new Error('parameter.data should be object instead of undefined;');
  }
}

function isMatch(doc, cond) {
  if (!cond) return true;
  // 顶层逻辑命令（真云的 where(_.or([...])) / where(_.and([...])) 就是这个形状）：
  // 递归处理，允许嵌套（例如 {__and:[{status:'done'}, {__or:[...]}]}）。
  if (cond.__or !== undefined) {
    return (cond.__or || []).some((sub) => isMatch(doc, sub));
  }
  if (cond.__and !== undefined) {
    return (cond.__and || []).every((sub) => isMatch(doc, sub));
  }
  return Object.keys(cond).every((key) => {
    const expected = cond[key];
    // 第 23 轮：支持 `a.b` 嵌套路径（真云的 where({'tenant_change_request.status':'pending'}) 就是这个形状）
    const actual = valueAt(doc, key);
    if (expected && expected.__regexp) {
      const re = new RegExp(expected.__regexp.regexp, expected.__regexp.options || '');
      return re.test(String(actual === undefined || actual === null ? '' : actual));
    }
    // neq: the real SDK has it and serviceList relies on `is_active: _.neq(false)`.
    // Checked with `!== undefined` on purpose -- `neq(false)` must not be mistaken
    // for "no operator" just because the expected value itself is falsy.
    if (expected && expected.__neq !== undefined) {
      return actual !== expected.__neq;
    }
    if (expected && expected.__in !== undefined) {
      return (expected.__in || []).indexOf(actual) !== -1;
    }
    // gte: used by the monthly "paid this month" aggregation (recorded_at >= 月初)
    if (expected && expected.__gte !== undefined) {
      return actual >= expected.__gte;
    }
    if (expected && expected.__gt !== undefined) {
      return actual > expected.__gt;
    }
    if (expected && expected.__lte !== undefined) {
      return actual <= expected.__lte;
    }
    if (expected && expected.__lt !== undefined) {
      return actual < expected.__lt;
    }
    return actual === expected;
  });
}

/** 取值：`a.b` 走嵌套路径；取不到回 undefined（与真云一致） */
function valueAt(doc, key) {
  if (String(key).indexOf('.') === -1) return doc[key];
  return String(key).split('.').reduce(function (acc, part) {
    return acc === undefined || acc === null ? undefined : acc[part];
  }, doc);
}

/** `$field` 取值引用：'$debt_amount' → doc.debt_amount；其它原样返回 */
function resolveRef(doc, ref) {
  if (typeof ref === 'string' && ref.charAt(0) === '$') return doc[ref.slice(1)];
  return ref;
}

/**
 * 最小聚合 pipeline（B-17）：只支持 match → group，group 只支持 $.sum。
 * 不认识的 stage / 累加器**直接抛错** —— 静默算错比崩掉危险得多。
 */
class Aggregate {
  constructor(name) {
    this.name = name;
    this.stages = [];
  }

  match(cond) {
    this.stages.push({ kind: 'match', cond: cond });
    return this;
  }

  group(spec) {
    this.stages.push({ kind: 'group', spec: spec });
    return this;
  }

  /**
   * 聚合的 limit（2026-09-28，C 第 4 轮 R4-C-01 之后补）：
   * **真云聚合默认只回 20 组** —— group 之后不写 limit 就会被悄悄截断。
   * 本地以前不模拟这个上限，于是"上云才算错"的 bug 在本地永远绿。
   */
  limit(n) {
    this.stages.push({ kind: 'limit', n: n });
    return this;
  }

  async end() {
    const broken = state.broken.get(this.name);
    if (broken) {
      const err = new Error(broken.message || 'collection unavailable');
      err.errCode = broken.errCode;
      throw err;
    }

    let docs = rows(this.name).map((doc) => Object.assign({}, doc));
    this.stages.forEach((stage) => {
      if (stage.kind === 'match') {
        docs = docs.filter((doc) => isMatch(doc, stage.cond));
        return;
      }
      if (stage.kind === 'group') {
        const spec = stage.spec || {};
        if (!Object.prototype.hasOwnProperty.call(spec, '_id')) {
          throw new Error('mock aggregate: group() 必须带 _id');
        }
        const groups = new Map();
        docs.forEach((doc) => {
          const key = spec._id === null ? null : String(resolveRef(doc, spec._id));
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(doc);
        });
        docs = Array.from(groups.entries()).map((entry) => {
          const out = { _id: entry[0] };
          Object.keys(spec).forEach((field) => {
            if (field === '_id') return;
            const expr = spec[field];
            if (expr && expr.__sum !== undefined) {
              out[field] = entry[1].reduce(
                (acc, doc) => acc + (Number(resolveRef(doc, expr.__sum)) || 0),
                0
              );
              return;
            }
            throw new Error('mock aggregate: 不支持的累加器 ' + field + '（只实现了 $.sum）');
          });
          return out;
        });
        return;
      }
      if (stage.kind === 'limit') {
        docs = docs.slice(0, Number(stage.n) || 0);
        return;
      }
      throw new Error('mock aggregate: 不支持的 stage ' + stage.kind);
    });

    // 真云的默认上限：group 之后没显式 limit 的，只回前 20 组（R4-C-01 的根因）
    const sawLimit = this.stages.some((s) => s.kind === 'limit');
    const sawGroup = this.stages.some((s) => s.kind === 'group');
    if (sawGroup && !sawLimit && docs.length > 20) docs = docs.slice(0, 20);

    return { list: docs };
  }
}

class Collection {
  constructor(name, cond) {
    this.name = name;
    this.cond = cond || null;
    this._order = null;
    this._skip = 0;
    this._limit = null;
  }

  _clone() {
    const next = new Collection(this.name, this.cond);
    next._order = this._order;
    next._skip = this._skip;
    next._limit = this._limit;
    return next;
  }

  where(cond) {
    const next = this._clone();
    next.cond = cond;
    return next;
  }

  /** 聚合入口（B-17）：返回一条最小 pipeline，见 Aggregate 类 */
  aggregate() {
    return new Aggregate(this.name);
  }

  orderBy(field, dir) {
    const next = this._clone();
    next._order = { field: field, dir: dir };
    return next;
  }

  skip(n) {
    const next = this._clone();
    next._skip = Number(n) || 0;
    return next;
  }

  limit(n) {
    const next = this._clone();
    next._limit = Number(n);
    return next;
  }

  _rows() {
    let list = rows(this.name).filter((doc) => isMatch(doc, this.cond));
    if (this._order) {
      const field = this._order.field;
      const sign = this._order.dir === 'desc' ? -1 : 1;
      list = list.slice().sort((a, b) => {
        if (a[field] === b[field]) return 0;
        return (a[field] > b[field] ? 1 : -1) * sign;
      });
    }
    if (this._skip) list = list.slice(this._skip);
    if (this._limit !== null && !Number.isNaN(this._limit)) list = list.slice(0, this._limit);
    return list;
  }

  _guard() {
    const broken = state.broken.get(this.name);
    if (broken) {
      const err = new Error(broken.message || 'collection unavailable');
      err.errCode = broken.errCode;
      throw err;
    }
  }

  async get() {
    this._guard();
    return { data: this._rows().map((doc) => Object.assign({}, doc)) };
  }

  async count() {
    this._guard();
    return { total: rows(this.name).filter((doc) => isMatch(doc, this.cond)).length };
  }

  /**
   * 第 24 轮 B24-1.3：`where(...).update({data})`（agentCode 的 issue/renew/disable 用它停旧码 / 续期）。
   * 真云语义：按条件批量更新；这里同样要求 `data:` 包装。
   */
  async update(options) {
    this._guard();
    requireData(options);
    const matched = rows(this.name).filter((doc) => isMatch(doc, this.cond));
    matched.forEach((doc) => Object.assign(doc, options.data || {}));
    return { stats: { updated: matched.length } };
  }

  async add(options) {
    this._guard();
    state.seq += 1;
    const id = 'mock_id_' + state.seq;
    rows(this.name).push(Object.assign({ _id: id }, options.data));
    return { _id: id };
  }

  doc(id) {
    const name = this.name;
    function guard() {
      const broken = state.broken.get(name);
      if (broken) {
        const err = new Error(broken.message || 'collection unavailable');
        err.errCode = broken.errCode;
        throw err;
      }
    }
    return {
      async get() {
        guard();
        const found = rows(name).find((doc) => doc._id === id);
        if (!found) {
          const err = new Error('document does not exist');
          err.errCode = -1;
          throw err;
        }
        return { data: Object.assign({}, found) };
      },
      async update(options) {
        guard();
        const found = rows(name).find((doc) => doc._id === id);
        if (!found) throw new Error('document does not exist');
        // ⚠️ 第 22 轮：与真云对齐 —— 这里的替身**不再容忍**省略 `data:` 包装。
        //   真云会抛 `parameter.data should be object instead of undefined`（第 21 轮"结清=服务异常"的真因），
        //   替身以前把 `options` 直接当数据用 → 这种错在本地永远测不出来。
        requireData(options);
        Object.assign(found, options.data || {});
        return { stats: { updated: 1 } };
      },
      async set(options) {
        guard();
        requireData(options);
        const data = options.data || {};
        const list = rows(name);
        const found = list.find((doc) => doc._id === id);
        if (found) Object.assign(found, data || {});
        else list.push(Object.assign({ _id: id }, data || {}));
        return { stats: { updated: found ? 1 : 0, created: found ? 0 : 1 } };
      },
    };
  }
}

const db = {
  collection(name) {
    return new Collection(name);
  },
  /**
   * 第 24 轮 B24-1.3：补 `db.createCollection`（agentCode 的 seed/issue 会调用）。
   * 真云语义：不存在则建、已存在抛错；云函数用 `.catch(() => null)` 幂等忽略。
   * 本地替身直接做成**幂等 no-op + lazy 建表**，够这四条写路径跑起来。
   */
  async createCollection(name) {
    if (!state.data.has(name)) state.data.set(name, []);
    return { ok: true };
  },
  command: {
    aggregate: {
      sum(field) {
        return { __sum: field };
      },
    },
    eq(value) {
      return value;
    },
    neq(value) {
      return { __neq: value };
    },
    in(list) {
      return { __in: Array.isArray(list) ? list.slice() : [] };
    },
    gte(value) {
      return { __gte: value };
    },
    gt(value) {
      return { __gt: value };
    },
    lte(value) {
      return { __lte: value };
    },
    lt(value) {
      return { __lt: value };
    },
    or(list) {
      return { __or: list };
    },
    and(list) {
      return { __and: list };
    },
  },
  RegExp(options) {
    return { __regexp: options || {} };
  },
  serverDate() {
    return { __serverDate: true };
  },
  async runTransaction(callback) {
    const before = new Map();
    state.data.forEach((list, name) => {
      before.set(name, list.map((doc) => Object.assign({}, doc)));
    });
    const beforeSeq = state.seq;
    try {
      return await callback({
        collection(name) {
          return new Collection(name);
        },
      });
    } catch (err) {
      state.data = before;
      state.seq = beforeSeq;
      throw err;
    }
  },
};

module.exports = {
  DYNAMIC_CURRENT_ENV: 'DYNAMIC_CURRENT_ENV',
  init() {},
  database() {
    return db;
  },
  getWXContext() {
    return { OPENID: state.openid };
  },
  async downloadFile(options) {
    const fileId = String((options && options.fileID) || '');
    if (!state.files.has(fileId)) throw new Error('file does not exist');
    return { fileContent: Buffer.from(state.files.get(fileId)) };
  },
  __mock: {
    reset: reset,
    snapshot: snapshot,
    setOpenid: setOpenid,
    breakCollection: breakCollection,
    setFile: setFile,
  },
};
