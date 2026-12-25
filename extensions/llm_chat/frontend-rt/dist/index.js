var Xa = Object.defineProperty;
var Si = (e) => {
  throw TypeError(e);
};
var Za = (e, t, n) => t in e ? Xa(e, t, { enumerable: !0, configurable: !0, writable: !0, value: n }) : e[t] = n;
var ie = (e, t, n) => Za(e, typeof t != "symbol" ? t + "" : t, n), hs = (e, t, n) => t.has(e) || Si("Cannot " + n);
var h = (e, t, n) => (hs(e, t, "read from private field"), n ? n.call(e) : t.get(e)), q = (e, t, n) => t.has(e) ? Si("Cannot add the same private member more than once") : t instanceof WeakSet ? t.add(e) : t.set(e, n), Me = (e, t, n, r) => (hs(e, t, "write to private field"), r ? r.call(e, n) : t.set(e, n), n), R = (e, t, n) => (hs(e, t, "access private method"), n);
var Zr = Array.isArray, Qa = Array.prototype.indexOf, zn = Array.prototype.includes, Qr = Array.from, $i = Object.defineProperty, Pt = Object.getOwnPropertyDescriptor, $a = Object.getOwnPropertyDescriptors, el = Object.prototype, tl = Array.prototype, eo = Object.getPrototypeOf, Ti = Object.isExtensible;
const nl = () => {
};
function rl(e) {
  for (var t = 0; t < e.length; t++)
    e[t]();
}
function sl() {
  var e, t, n = new Promise((r, s) => {
    e = r, t = s;
  });
  return { promise: n, resolve: e, reject: t };
}
const U = 2, on = 4, Qs = 8, to = 1 << 24, nt = 16, Ue = 32, mt = 64, no = 128, $s = 256, ke = 512, Se = 1024, we = 2048, Re = 4096, Le = 8192, me = 16384, Ft = 32768, lr = 1 << 25, an = 65536, jr = 1 << 17, il = 1 << 18, kr = 1 << 19, ol = 1 << 20, Pe = 1 << 25, Nn = 1 << 21, zt = 1 << 22, Ve = 1 << 23, al = 1 << 27, Ke = 1 << 26, nn = Symbol("$state"), ro = Symbol("component"), ll = Symbol("legacy props"), Or = Symbol("attributes"), Cs = Symbol("class"), Is = Symbol("style"), Qn = Symbol("text"), Rr = Symbol("form reset"), Rc = Symbol("hmr anchor"), ei = (
  // We gotta write it like this because after downleveling the pure comment may end up in the wrong location
  !!globalThis.document?.contentType && /* @__PURE__ */ globalThis.document.contentType.includes("xml")
), fl = 1, ul = 2, so = 4, cl = 8, dl = 16, vl = 1, pl = 4, hl = 8, gl = 16, _l = 1, io = {}, Ee = Symbol("uninitialized"), ti = "http://www.w3.org/1999/xhtml", bl = "http://www.w3.org/2000/svg", wl = "@attach";
function kl() {
  console.warn("https://svelte.dev/e/derived_inert");
}
function ml() {
  console.warn("https://svelte.dev/e/select_multiple_invalid_value");
}
function xl() {
  console.warn("https://svelte.dev/e/svelte_boundary_reset_noop");
}
let yl = !1;
function oo(e) {
  return e === this.v;
}
function El(e, t) {
  return e != e ? t == t : e !== t || e !== null && typeof e == "object" || typeof e == "function";
}
function ao(e) {
  return !El(e, this.v);
}
function Sl(e) {
  throw new Error("https://svelte.dev/e/lifecycle_outside_component");
}
function Tl(e, t, n) {
  throw new Error("https://svelte.dev/e/each_key_duplicate");
}
function Al(e) {
  throw new Error("https://svelte.dev/e/effect_in_teardown");
}
function Cl() {
  throw new Error("https://svelte.dev/e/effect_in_unowned_derived");
}
function Il(e) {
  throw new Error("https://svelte.dev/e/effect_orphan");
}
function Ml() {
  throw new Error("https://svelte.dev/e/effect_update_depth_exceeded");
}
function lo() {
  throw new Error("https://svelte.dev/e/invalid_bundler_config");
}
function Pl(e) {
  throw new Error("https://svelte.dev/e/props_invalid_value");
}
function Ll() {
  throw new Error("https://svelte.dev/e/state_descriptors_fixed");
}
function Nl() {
  throw new Error("https://svelte.dev/e/state_prototype_fixed");
}
function Ol() {
  throw new Error("https://svelte.dev/e/state_unsafe_mutation");
}
function Rl() {
  throw new Error("https://svelte.dev/e/svelte_boundary_reset_onerror");
}
let fo = !1;
let ni = !1, Xt = [];
function uo() {
  var e = Xt;
  Xt = [], rl(e);
}
function mr(e) {
  if (Xt.length === 0 && !rr) {
    var t = Xt;
    queueMicrotask(() => {
      t === Xt && uo();
    });
  }
  Xt.push(e);
}
function zl() {
  for (; Xt.length > 0; )
    uo();
}
const Dl = -7169;
function Ge(e, t) {
  e.f = e.f & Dl | t;
}
function xr(e) {
  (e.f & ke) !== 0 || e.edges === null ? Ge(e, Se) : Ge(e, Re);
}
let Ne = null;
function Hr(e) {
  Ne = e;
}
function $r(e, t = !1, n) {
  Ne = {
    p: Ne,
    i: !1,
    c: null,
    e: null,
    s: e,
    x: null,
    r: (
      /** @type {Effect} */
      W
    ),
    l: null
  };
}
function es(e) {
  var t = (
    /** @type {ComponentContext} */
    Ne
  ), n = t.e;
  if (n !== null) {
    t.e = null;
    for (var r of n)
      zo(r);
  }
  return t.i = !0, Ne = t.p, ri(e);
}
function ri(e = {}) {
  return $i(e, ro, { value: !0 }), e;
}
function co() {
  return !0;
}
let ot = null;
function vo(e, t, n, r) {
  var s = t.map(fr);
  {
    r(s);
    return;
  }
}
function jl(e) {
  for (; e.merged !== null; ) e = e.merged;
  return e;
}
// @__NO_SIDE_EFFECTS__
function fr(e) {
  var t = U | we;
  return W !== null && (W.f |= kr), {
    ctx: Ne,
    deps: null,
    dv: null,
    edges: null,
    effects: null,
    equals: oo,
    f: t,
    fn: e,
    reactions: null,
    rv: 0,
    v: (
      /** @type {V} */
      Ee
    ),
    wv: 0,
    parent: W,
    ac: null
  };
}
const Ai = Symbol("obsolete");
// @__NO_SIDE_EFFECTS__
function Hl(e) {
  const t = /* @__PURE__ */ fr(e);
  return Yo(t), t;
}
// @__NO_SIDE_EFFECTS__
function po(e) {
  const t = /* @__PURE__ */ fr(e);
  return t.equals = ao, t;
}
function Fl(e) {
  var t = e.effects;
  if (t !== null) {
    e.effects = null;
    for (var n = 0; n < t.length; n += 1)
      ze(
        /** @type {Effect} */
        t[n]
      );
  }
}
function ts(e) {
  var t = W, n = e.parent;
  if (!_t && n !== null && e.v !== Ee && // if it was never evaluated before, it's guaranteed to fail downstream, so we try to execute instead
  (n.f & (me | Le)) !== 0)
    return kl(), xr(e), e.v;
  Vt(n);
  try {
    return Fl(e), Jo(e);
  } finally {
    Vt(t);
  }
}
function ur(e) {
  var t = (
    /** @type {Derived} */
    e
  );
  if (ci(t)) {
    var n = Te?.records, r = n?.get(t);
    r !== void 0 && Yr(r.deps, r.dv) ? (n.delete(t), Qo(t, r)) : ts(t);
  }
}
function Fr(e) {
  var t = (
    /** @type {Map<Derived, Derived | DerivedRecord | BatchValue>} */
    Zt
  ), n = t.get(e);
  if (n !== void 0 || We !== null && (e.f & ke) === 0 && (n = If(e), n !== void 0))
    return n;
  var r = vr, s = (
    /** @type {Batch} */
    Te
  ), i = (
    /** @type {Map<Value, BatchValue>} */
    X.get(e)
  ), o = i ?? e, f = i === void 0 ? (e.f & Ke) !== 0 : i.assigned, u = (
    /** @type {DerivedRecord | undefined} */
    s.get_record(e)
  );
  return f && !ui((u ?? e).deps, o.wv) ? n = o : u !== void 0 && Yr(u.deps, u.dv) ? n = u : i === void 0 && !f && e.dv !== null && Yr(e.deps, e.dv) ? n = e : (ts(e), n = /** @type {DerivedRecord | undefined} */
  s.records?.get(e) ?? e), (e.f & ke) !== 0 ? t.set(e, n) : We !== null && Mf(e, n, r), n;
}
function Ul(e) {
  if (e.effects !== null)
    for (const t of e.effects)
      (t.teardown || (t.f & al) !== 0) && (t.teardown?.(), t.fn !== null && (t.teardown = nl), di(t), ai(t));
}
function ho(e) {
  if (e.effects !== null)
    for (const t of e.effects)
      t.teardown && t.fn !== null && pr(t);
}
let Ht = null, wn = null, Q = null, Mr = null, le = null;
function Ms(e) {
  le = e;
}
function Ur(e) {
  var t = le = {
    reverted_values: new Map(le?.reverted_values),
    derived_cache: /* @__PURE__ */ new Map(),
    parent: le
  };
  for (const [n, r] of e ?? []) t.reverted_values.set(n, r);
  return t;
}
function go(e) {
  for (var t = le; t !== null; t = t.parent)
    t.reverted_values.delete(e), t.derived_cache.clear();
}
let X = null, Zt = null, Te = null, Ps = null;
var gs = /* @__PURE__ */ new Set();
let rr = !1, sr = null, ir = null;
var Ci = 0, Wt = null, _s = 0;
let Vl = 1, bs = null;
var hr, gr, Ye, at, An, Ze, Qe, Lt, Nt, Js, Kr, A, Ls, zr, _o, Ns, bo, ql, wo, ko, mo, Os, $n, Kt, Bl, Rs, zs, Ds, Yl, er;
const Jr = class Jr {
  constructor() {
    q(this, A);
    ie(this, "id", Vl++);
    /** True as soon as `#process` was called */
    ie(this, "started", !1);
    ie(this, "linked", !0);
    /** @type {Batch | null} */
    ie(this, "prev", null);
    /** @type {Batch | null} */
    ie(this, "next", null);
    /** @type {Map<Effect, ReturnType<typeof deferred<any>>>} */
    ie(this, "async_deriveds", /* @__PURE__ */ new Map());
    /**
     * The current values (and their versions) of any sources that are updated in this batch,
     * including deriveds that were overridden via assignment — until it commits them (see `#commit`).
     * Its keys are those of `this.previous`, plus the sources this batch gave their first value. `e` says whether
     * the value is an error
     * @type {Map<Value, BatchValue>}
     */
    ie(this, "current", /* @__PURE__ */ new Map());
    /**
     * The values (and their versions) of any sources that are updated in this batch _before_ those updates took place.
     * For a derived, `assigned` says whether its value before was assigned, too (otherwise it was computed).
     * A source that this batch gave its first value (e.g. an async expression that resolved for the first time) has
     * no entry: there's no value from before it, so other views can't undo the write, and teardowns don't revert it.
     * @type {Map<Value, BatchValue>}
     */
    ie(this, "previous", /* @__PURE__ */ new Map());
    /**
     * Results of reactions that belong to this batch rather than to the real world:
     * deriveds evaluated in this batch's view of the world with values that are not the
     * latest ones, and block/async effects that ran while this batch was processed.
     * Effect records become global state when the batch commits (see `promote_record`)
     * @type {Map<Reaction, BatchRecord> | null}
     */
    ie(this, "records", null);
    /**
     * Earlier batches whose changes are part of this batch's view of the world, because
     * they intersect with it (this batch will be merged into them, see `#merge`)
     * @type {Batch[]}
     */
    ie(this, "folded", []);
    /**
     * When the batch is committed (and the DOM is updated), we need to remove old branches
     * and append new ones by calling the functions added inside (if/each/key/etc) blocks.
     * Each callback maps to the writes that apply in the teardowns it causes, if it was added
     * while block effects re-ran eagerly (see `eager_block_writes`)
     * @type {Map<(batch: Batch) => void, Map<Value, BatchValue> | null>}
     */
    q(this, hr, /* @__PURE__ */ new Map());
    /**
     * If a fork is discarded, we need to destroy any effects that are no longer needed
     * (see `#commit_callbacks`)
     * @type {Map<(batch: Batch) => void, Map<Value, BatchValue> | null>}
     */
    q(this, gr, /* @__PURE__ */ new Map());
    /**
     * Async effects that are currently in flight
     * @type {Map<Effect, number>}
     */
    q(this, Ye, /* @__PURE__ */ new Map());
    /**
     * Effects whose async work settled, waiting to be removed from `#pending`
     * when this batch starts processing (so another batch flushing first doesn't
     * treat this batch's boundary work as rendered before it flushes)
     * @type {Effect[]}
     */
    q(this, at, []);
    /**
     * A deferred that resolves when the batch is committed, used with `settled()`
     * TODO replace with Promise.withResolvers once supported widely enough
     * @type {{ promise: Promise<void>, resolve: (value?: any) => void, reject: (reason: unknown) => void } | null}
     */
    q(this, An, null);
    /**
     * Effects to (re-)validate when this batch is processed next, and their status (DIRTY or MAYBE_DIRTY):
     * those that were scheduled while it wasn't being processed (see {@link schedule}), and those whose run
     * was deferred because it has pending work (see `#defer_effects`)
     * @type {Map<Effect, number>}
     */
    q(this, Ze, /* @__PURE__ */ new Map());
    /**
     * Effects that were scheduled in this batch but not yet 'resolved' into the
     * root effects that need to be flushed. Resolving — the upwards traversal that
     * marks the path to each effect on the shared effect tree (see #resolve) — is
     * deferred until the batch is processed, so that the markers are created and
     * consumed within a single traversal. Scheduling into other batches (which can
     * happen concurrently, e.g. while a batch is committed) can therefore never
     * observe (and be confused by) this batch's markers.
     * May contain duplicates — deduplication happens during resolving
     * @type {Effect[]}
     */
    q(this, Qe, []);
    /**
     * Branches that still exist, but will be destroyed when this batch
     * is committed — we skip over these during `#process`
     * @type {Set<Effect>}
     */
    q(this, Lt, /* @__PURE__ */ new Set());
    /**
     * Branches that this batch selected (see `unskip_effect`). A branch that is offscreen until
     * it is committed (see `EFFECT_OFFSCREEN`) only exists in the views of the batches that selected it
     * @type {Set<Effect>}
     */
    q(this, Nt, /* @__PURE__ */ new Set());
    ie(this, "is_fork", !1);
    /**
     * The batch that this one was merged into, if any (see `#merge`). Its async work that is still in flight
     * continues as part of that one
     * @type {Batch | null}
     */
    ie(this, "merged", null);
    /**
     * Batches whose runs this batch aborted. Merge into them before waiting for pending work.
     * Requests belong to this batch because a synchronous derived can abort outside traversal,
     * before an unrelated batch is processed (e.g. a fork being committed).
     * @type {Set<Batch>}
     */
    ie(this, "merge_requests", /* @__PURE__ */ new Set());
    q(this, Js, !1);
    q(this, Kr, !1);
    wn === null ? Ht = wn = this : (wn.next = this, this.prev = wn), wn = this;
  }
  /**
   * Whether `effect` is inside a branch that this batch skips, i.e. doesn't exist in its view of the world
   * @param {Effect} effect
   */
  is_skipped(t) {
    for (var n = (
      /** @type {Effect | null} */
      t
    ); n !== null; n = n.parent)
      if (R(this, A, zr).call(this, n)) return !0;
    return !1;
  }
  /**
   * Whether async work in `effect` holds up this batch — or, with `root`, the boundary whose content `root` is.
   * It doesn't if the effect is inside a branch that this batch skips (the branch is going to be destroyed),
   * or inside a boundary that is pending (which shows its pending snippet in the meantime).
   * Unlike a skipped branch, the content of a pending boundary does exist in the view of the batch: its
   * effects are still re-validated (see `#revalidate`), they just don't keep the batch from committing
   * @param {Effect} effect
   * @param {Effect | null} [root]
   */
  is_blocked_by(t, n = null) {
    return !1;
  }
  /**
   * Whether `root` (a boundary's `#main_effect`) exists and has no blocking pending async work in this batch's view
   * @param {Effect} root
   */
  is_boundary_ready(t) {
    return !0;
  }
  /**
   * @param {Effect} effect
   */
  skip_effect(t) {
    h(this, Lt).add(t), h(this, Nt).delete(t);
  }
  /**
   * @param {Effect} effect
   */
  unskip_effect(t) {
    (h(this, Lt).delete(t) || !h(this, Nt).has(t) && ((t.f & Pe) !== 0 || this.folded.some((n) => h(n, Lt).has(t)))) && this.revalidate_branch(t), h(this, Nt).add(t);
  }
  /**
   * Like `unskip_effect`, for a branch that was just created offscreen while this batch is processed.
   * Its effects ran in this batch's view of the world when they were created, so there's nothing to re-validate
   * TODO can we skip revalidation in `unskip_effect` in more cases, by detecting whether things changed
   * inside a branch while it was skipped?
   * @param {Effect} effect
   */
  unskip_new_effect(t) {
    h(this, Nt).add(t);
  }
  /**
   * @param {Effect} effect
   */
  revalidate_branch(t) {
    for (var n = t.first; n !== null; n = n.next) {
      var r = n.f;
      (r & (me | Le)) === 0 && !R(this, A, zr).call(this, n) && ((r & (Ue | mt | jr)) === 0 && n.fn !== null && this.schedule(n, Re), this.revalidate_branch(n));
    }
  }
  /**
   * Associate a change to a given source with the current
   * batch, noting its previous and current values (and versions).
   * The source itself is only updated if this is its latest value, i.e. unless this
   * is a fork (whose writes only exist in its own view of the world) or a later batch
   * already wrote to it (e.g. because an async expression resolved in an earlier batch).
   * @param {Value} source
   * @param {any} value
   * @param {boolean} same whether the value equals the real one (it can, if this batch sees another one, see
   * `internal_set`) — in which case the source isn't updated, and the value gets the same version
   * @param {boolean} [error] whether the value is an error (thrown when read, see `runtime.js#get`)
   * @param {Effect[] | null} [updated_during_traversal]
   */
  capture(t, n, r, s = !1, i = null) {
    var o = this.previous.get(t), f = Xl(this, t);
    o === void 0 && (o = f?.previous.get(t), o === void 0 && (t.v !== Ee || (t.f & (U | zt)) === 0) && (o = {
      v: t.v,
      wv: t.wv,
      e: (t.f & Ve) !== 0,
      assigned: (t.f & Ke) !== 0
    }), o !== void 0 && this.previous.set(t, o)), _t ? go(t) : o !== void 0 && (le?.reverted_values.set(t, o), le?.derived_cache.clear());
    var u = {
      v: n,
      wv: r ? t.wv : fi(),
      e: s,
      // a write to a derived is an assignment
      assigned: (t.f & U) !== 0,
      async: (t.f & zt) !== 0
    };
    this.current.set(t, u), Pr && (En ?? (En = /* @__PURE__ */ new Set())).add(t), X?.set(t, u), r && li(), Zt?.delete(
      /** @type {Derived} */
      t
    ), !this.is_fork && f !== null && f.previous.set(t, u), !this.is_fork && !r && f === null && Zl(t, u), r || (Wt = null, _s = 0, this.mark(t, we, i), Wt = null);
  }
  deactivate() {
    Q = Mr = X = Zt = Te = null;
  }
  flush() {
    var n;
    var t = Ur(this.previous);
    try {
      if (R(this, A, Ns).call(this), gs.size > 0)
        for (const r of gs)
          gs.delete(r), r.linked && !h(r, Kr) && R(n = r, A, Ns).call(n);
    } finally {
      Ci = 0, Ps = null, sr = null, ir = null, le = t.parent, this.deactivate();
    }
  }
  discard() {
    R(this, A, Rs).call(this, h(this, gr));
    for (const t of this.async_deriveds.values())
      t.reject(Ai);
    R(this, A, er).call(this), h(this, An)?.resolve();
  }
  /**
   * Make this batch's writes the real world, part of every other batch's view (see `#commit`).
   * If it has pending work it stays linked, coming first from now on (see `#move_to_front`)
   */
  commit_writes() {
  }
  /**
   * @param {Effect} effect
   */
  increment(t) {
  }
  /**
   * @param {Effect} effect
   */
  decrement(t) {
  }
  /** @param {(batch: Batch) => void} fn */
  oncommit(t) {
    h(this, hr).set(t, Dt?.size ? Dt : null);
  }
  /** @param {(batch: Batch) => void} fn */
  ondiscard(t) {
    h(this, gr).set(t, Dt?.size ? Dt : null);
  }
  settled() {
    return (h(this, An) ?? Me(this, An, sl())).promise;
  }
  static ensure() {
    if (Q === null) {
      const t = Q = new Jr();
      Mr === null && !rr && mr(() => {
        t.started || t.flush();
      });
    }
    return Q;
  }
  /**
   * Make this the current batch, and its view of the world the active one
   */
  activate() {
    Q = this, Te = this, bs !== this.id && (bs = null);
    {
      X = Zt = null;
      return;
    }
  }
  /**
   * The record of `reaction` in this batch's view of the world, i.e. that of this batch
   * or of the (earlier) batches whose changes it includes, if any
   * @param {Reaction} reaction
   * @returns {BatchRecord | undefined}
   */
  get_record(t) {
    for (var n = this.records?.get(t), r = this.folded.length; n === void 0 && r--; )
      n = this.folded[r].records?.get(t);
    return n;
  }
  /**
   * @param {Value} signal
   * @param {number} status should be DIRTY or MAYBE_DIRTY
   * @param {Effect[] | null} [updated_during_traversal]
   * @returns {void}
   */
  mark(t, n, r = null) {
    var s = t.reactions;
    if (s !== null) {
      var i = s.length;
      if (_s += i, _s > 1e5 && Wt === null && (Wt = /* @__PURE__ */ new Set()), Wt !== null) {
        if (Wt.has(t)) return;
        Wt.add(t);
      }
      for (var o = 0; o < i; o++) {
        var f = s[o], u = f.f, a = (u & we) === 0;
        if ((u & U) !== 0) {
          a && Ge(f, n);
          var c = (
            /** @type {Derived} */
            f
          );
          Zt?.delete(c), this.mark(c, Re, r);
        } else if (a) {
          var v = (
            /** @type {Effect} */
            f
          );
          (u & nt) !== 0 && kt !== null && (Ge(v, n), kt.add(v)), r !== null ? (Ge(v, n), r.push(v)) : this.schedule(v, n);
        }
      }
    }
  }
  /**
   * Schedule `effect` to be (re-)validated when this batch is processed. Its status only applies right
   * away if this is the batch that the current flush processes (next), or if a reaction is running (which
   * may have read what changed). Otherwise, whether an effect is dirty depends on this batch's view of the
   * world, so other batches (which may be processed first) mustn't see it: it is kept with this batch until
   * it is processed, and then checked against the exact versions of its dependencies (i.e. MAYBE_DIRTY)
   * @param {Effect} effect
   * @param {number} status DIRTY or MAYBE_DIRTY
   */
  schedule(t, n) {
    if (Ps = t, Te !== null && Te !== this && t !== F) {
      R(this, A, $n).call(this, t, (t.f & Nn) !== 0 ? n : Re);
      return;
    }
    if (Mr !== this && F === null) {
      if (this.prev !== null || this.next !== null || this.is_fork) {
        R(this, A, $n).call(this, t, Re);
        return;
      }
      n = Re;
    }
    R(this, A, zs).call(this, t, n);
  }
};
hr = new WeakMap(), gr = new WeakMap(), Ye = new WeakMap(), at = new WeakMap(), An = new WeakMap(), Ze = new WeakMap(), Qe = new WeakMap(), Lt = new WeakMap(), Nt = new WeakMap(), Js = new WeakMap(), Kr = new WeakMap(), A = new WeakSet(), Ls = function() {
  return !1;
}, /**
 * Whether `effect` is a branch that this batch skips, or that only exists offscreen for other batches
 * @param {Effect} effect
 */
zr = function(t) {
  return h(this, Lt).has(t) || (t.f & Pe) !== 0 && !h(this, Nt).has(t);
}, /**
 * Convert the effects that were scheduled in this batch into the root effects
 * that need to be traversed, marking the path to each effect (by clearing the
 * `CLEAN` flag on ancestor branches) so that the traversal can find them.
 * This happens right before traversal rather than at scheduling time, so that
 * the markers left on the (shared) effect tree are created and consumed within
 * a single traversal — scheduling into other batches can never observe them
 * @returns {Effect[]}
 */
_o = function() {
  var t = [];
  for (const i of h(this, Qe))
    if (!((i.f & me) !== 0 || (i.f & (we | Re)) === 0)) {
      for (var n = i, r = !1; n.parent !== null; ) {
        n = n.parent;
        var s = n.f;
        if ((s & (mt | Ue)) !== 0) {
          if ((s & Se) === 0) {
            r = !0;
            break;
          }
          n.f ^= Se;
        }
      }
      r || t.push(n);
    }
  return Me(this, Qe, []), t;
}, Ns = function() {
  var n;
  for (var t = this; t !== null; )
    t = R(n = t, A, bo).call(n);
}, /**
 * Processes this batch and returns the batch that needs to be processed next, if any
 * @returns {Batch | null}
 */
bo = function() {
  var w, x;
  if (Q = Mr = this, h(this, at).length > 0) {
    for (const d of h(this, at)) {
      var t = h(this, Ye).get(d) ?? 0;
      t <= 1 ? h(this, Ye).delete(d) : h(this, Ye).set(d, t - 1);
    }
    h(this, at).length = 0;
  }
  if (le?.derived_cache.clear(), this.started = !0, bs = this.id, h(this, Ze).size > 0) {
    for (const [d, m] of h(this, Ze)) R(this, A, zs).call(this, d, m);
    h(this, Ze).clear();
  }
  this.activate();
  for (var n = sr = [], r = [], s = ir = []; h(this, Qe).length > 0; ) {
    Ci++ > 1e3 && (R(this, A, er).call(this), Kl());
    for (const d of R(this, A, _o).call(this))
      try {
        R(this, A, wo).call(this, d, n, r);
      } catch (m) {
        throw js(d, !0), R(this, A, Ls).call(this) || this.discard(), m;
      }
    if (h(this, Qe).length > 0) {
      for (const d of r) h(this, Qe).push(d);
      for (const d of n) h(this, Qe).push(d);
      r.length = 0, n.length = 0;
    }
  }
  if (Q = null, s.length > 0) {
    var i = Jr.ensure();
    for (const d of s)
      (d.f & Se) === 0 && i.schedule(d, Re);
  }
  if (sr = null, ir = null, this.merge_requests.size > 0) {
    const d = Array.from(this.merge_requests, jl).filter((m) => m !== this && m.linked && !m.is_fork).sort((m, M) => m.id - M.id);
    if (this.merge_requests.clear(), d.length > 0) {
      R(this, A, Kt).call(this, r), R(this, A, Kt).call(this, n);
      for (var o = this, f = d.length; f--; ) {
        var u = d[f];
        u !== o && (R(w = u, A, Os).call(w, o), o = u);
      }
      return o;
    }
  }
  if (R(this, A, Ls).call(this)) {
    R(this, A, Kt).call(this, r), R(this, A, Kt).call(this, n);
    for (const d of h(this, Lt))
      js(d);
    return s.length > 0 ? (
      /** @type {Batch} */
      /** @type {unknown} */
      Q
    ) : null;
  }
  const a = R(this, A, ko).call(this);
  if (a)
    return R(this, A, Kt).call(this, r), R(this, A, Kt).call(this, n), R(x = a, A, Os).call(x, this), a;
  R(this, A, Ds).call(this, !0), R(this, A, Rs).call(this, h(this, hr));
  var c = Pr, v = En;
  try {
    Pr = !0;
    var g = Ii(r);
    Ii(n, g);
  } finally {
    Pr = c, En = v;
  }
  h(this, An)?.resolve();
  var k = (
    /** @type {Batch | null} */
    /** @type {unknown} */
    Q
  );
  if (h(this, Ye).size === 0 && (h(this, Qe).length === 0 || k !== null) && R(this, A, er).call(this), k !== null && le !== null)
    for (const [d, m] of le.reverted_values)
      k.previous.get(d)?.wv !== m.wv && le.reverted_values.delete(d);
  return k;
}, /**
 * Schedule the reactions that (transitively) depend on `sources` for re-validation in this batch.
 * They are marked MAYBE_DIRTY, which means that they are only re-run if the exact versions
 * of their dependencies differ from the ones they last saw (in this batch's view of the world)
 * @param {Iterable<Source>} sources
 */
ql = function(t) {
}, /**
 * Traverse the effect tree, executing effects or stashing
 * them for later execution as appropriate
 * @param {Effect} root
 * @param {Effect[]} effects
 * @param {Effect[]} render_effects
 */
wo = function(t, n, r) {
  t.f ^= Se;
  for (var s = t.first; s !== null; ) {
    var i = s.f, o = (i & (Ue | mt)) !== 0, f = o && (i & Se) !== 0, u = f || (i & (Le | jr)) !== 0 || R(this, A, zr).call(this, s);
    if (!u && s.fn !== null) {
      o ? s.f ^= Se : (i & on) !== 0 ? n.push(s) : ci(s) && pr(s);
      var a = s.first;
      if (a !== null) {
        s = a;
        continue;
      }
    }
    for (; s !== null; ) {
      var c = s.next;
      if (c !== null) {
        s = c;
        break;
      }
      s = s.parent;
    }
  }
}, ko = function() {
  for (var t = this.prev; t !== null; t = t.prev)
    if (!t.is_fork && R(this, A, mo).call(this, t)) return t;
  return null;
}, /** @param {Batch} batch */
mo = function(t) {
  for (const n of this.current.keys())
    if (t.current.has(n)) return !0;
  return !1;
}, /**
 * Take over the writes of a later batch that depends on this one, because it finished first
 * or aborted one of this batch's runs.
 * Values it produced (async results, deriveds) remain valid; block effects select their
 * branches again for this batch, if needed (their selections are keyed by batch)
 * @param {Batch} batch
 */
Os = function(t) {
  var r;
  for (const s of t.merge_requests) this.merge_requests.add(s);
  t.merge_requests.clear();
  for (const [s, i] of t.current) {
    if (!this.previous.has(s)) {
      const o = t.previous.get(s);
      o && this.previous.set(s, o);
    }
    this.current.set(s, i);
  }
  for (const [s, i] of t.async_deriveds) {
    const o = this.async_deriveds.get(s);
    o && o !== i && i.promise.then(o.resolve, o.reject), this.async_deriveds.set(s, i);
  }
  for (const [s, i] of t.records ?? [])
    (s.f & nt) === 0 && (this.records?.get(s), (this.records ?? (this.records = /* @__PURE__ */ new Map())).set(s, i), t.records?.delete(s));
  if (t.async_deriveds.clear(), h(t, Ye).size > 0) {
    for (const [s, i] of h(t, Ye))
      h(this, Ye).set(s, (h(this, Ye).get(s) ?? 0) + i);
    h(t, Ye).clear();
  }
  if (h(t, at).length > 0) {
    for (const s of h(t, at))
      h(this, at).push(s);
    h(t, at).length = 0;
  }
  if (h(t, Ze).size > 0) {
    for (const [s, i] of h(t, Ze))
      R(this, A, $n).call(this, s, i);
    h(t, Ze).clear();
  }
  const n = () => t.discard();
  this.oncommit(n), this.ondiscard(n), t.merged = this, R(r = t, A, er).call(r);
}, /**
 * Note that `effect` needs to be (re-)validated, without downgrading a DIRTY effect to MAYBE_DIRTY
 * @param {Effect} effect
 * @param {number} status DIRTY or MAYBE_DIRTY
 */
$n = function(t, n) {
  (n === we || h(this, Ze).get(t) !== we) && h(this, Ze).set(t, n);
}, /**
 * @param {Effect[]} effects
 */
Kt = function(t) {
  for (var n = 0; n < t.length; n += 1) {
    var r = t[n], s = r.f & (we | Re);
    s !== 0 && (R(this, A, $n).call(this, r, r.dv === null ? Re : s), Ge(r, Se));
  }
}, Bl = function() {
}, /**
 * Runs the commit/discard callbacks.
 * A callback that was added while block effects re-ran eagerly detaches the branches that such a run
 * deselected (see `flush_queued_effects`). The teardowns it causes see the writes that applied in the
 * run's view, like they would have during the run: of the values that the current teardown context
 * reverts, the writes of the effects that ran before the one whose writes caused the run are restored.
 * Callbacks run untracked, because a batch can commit while an effect runs (e.g. one that calls `flushSync`)
 * @param {Map<(batch: Batch) => void, Map<Value, BatchValue> | null>} callbacks
 */
Rs = function(t) {
  Dn(() => {
    for (const [r, s] of t) {
      if (s === null) {
        r(this);
        continue;
      }
      var n = Ur();
      for (const [i, o] of s)
        n.reverted_values.has(i) && n.reverted_values.set(i, o);
      try {
        r(this);
      } finally {
        le = n.parent;
      }
    }
  }), t.clear();
}, /**
 * @param {Effect} effect
 * @param {number} status
 */
zs = function(t, n) {
  (t.f & we) === 0 && Ge(t, n), h(this, Qe).push(t);
}, /** @param {boolean} commit whether the effects' runs become global state */
Ds = function(t = !1) {
  var n = this.records;
  if (n !== null) {
    this.records = null;
    for (const [s, i] of n)
      if ((s.f & (U | me)) === 0) {
        var r = (s.f & zt) !== 0 && Hi(i) && !Hi(s);
        if (t && !r && (Qo(s, i), (s.f & zt) !== 0))
          for (let o = Ht; o !== null; o = o.next)
            o !== this && !o.records?.has(s) && o.async_deriveds.get(
              /** @type {Effect} */
              s
            )?.reject(Ai);
        Rf(s);
      }
  }
}, /**
 * A batch that committed while work inside a pending boundary was in flight stays linked, so that the results
 * arrive in it. Its writes are the real world now, part of every other batch's view, so it comes first from now
 * on: This ensures logic about who sees what values in intersects/merge/etc work correctly.
 */
Yl = function() {
}, er = function() {
  if (this.linked) {
    var t = this.prev, n = this.next;
    t === null ? Ht = n : t.next = n, n === null ? wn = t : n.prev = t, this.linked = !1, R(this, A, Ds).call(this);
  }
};
let Ut = Jr, Gl = null;
function Wl(e) {
  var t = rr, n = Te !== Q ? Te : null;
  rr = !0;
  try {
    for (var r; ; ) {
      if (zl(), Q === null)
        return (
          /** @type {T} */
          r
        );
      Q.flush();
    }
  } finally {
    rr = t, Te = n;
  }
}
function Kl() {
  try {
    Ml();
  } catch (e) {
    ns(e, Ps);
  }
}
var Pr = !1, En = null;
let kt = null, Dt = null;
function Jl(e) {
  if ((e.f & (on | Ft)) !== on) return !1;
  for (var t = e.b; t !== null; t = t.parent)
    if (t.is_pending)
      return t.defer_effect(e), !0;
  return !1;
}
function Ii(e, t = null) {
  var n = e.length;
  if (n === 0) return t;
  for (var r = 0; r < n; ) {
    var s = e[r++];
    if ((s.f & (me | Le)) === 0 && // don't run if already marked for destruction in the next batch
    // (this can happen if an effect writes a value which e.g. makes an if block falsy)
    !Q?.is_skipped(s) && !Jl(s) && ci(s)) {
      kt = /* @__PURE__ */ new Set();
      var i = dr;
      if (pr(s), s.edges === null && s.first === null && s.nodes === null && s.teardown === null && s.ac === null && Ho(s), kt?.size > 0) {
        var o = le;
        t !== null && Ur(t);
        var f = Dt;
        Dt = new Map(t);
        try {
          for (const a of kt) {
            if ((a.f & (me | Le)) !== 0 || Q?.is_skipped(a)) continue;
            const c = [a];
            let v = a.parent;
            for (; v !== null; )
              kt.has(v) && (kt.delete(v), c.push(v)), v = v.parent;
            for (let g = c.length - 1; g >= 0; g--) {
              const k = c[g];
              (k.f & (me | Le)) !== 0 || Q?.is_skipped(k) || pr(k);
            }
          }
        } finally {
          Dt = f, kt?.clear(), le = o;
        }
      }
      if (dr !== i && Q !== null && En !== null)
        for (const a of En) {
          var u = Q.current.get(a);
          u !== void 0 && u.wv > i && (t ?? (t = /* @__PURE__ */ new Map())).set(a, u);
        }
    }
    En?.clear();
  }
  return kt = null, t;
}
function Xl(e, t) {
  for (var n = e.next; n !== null && (n.is_fork || !n.current.has(t)); )
    n = n.next;
  return n;
}
function Zl(e, t) {
  li(), e.v = t.v, e.wv = t.wv, e.f = t.e ? e.f | Ve : e.f & ~Ve, (e.f & U) !== 0 && (e.f |= Ke, xr(
    /** @type {Derived} */
    e
  ));
}
function js(e, t = !1) {
  if (!(!t && (e.f & Ue) !== 0 && (e.f & Se) !== 0)) {
    Ge(e, Se);
    for (var n = e.first; n !== null; )
      js(n, t), n = n.next;
  }
}
function cr(e, t) {
  var n = {
    f: 0,
    v: e,
    reactions: null,
    equals: oo,
    rv: 0,
    wv: 0
  };
  return n;
}
// @__NO_SIDE_EFFECTS__
function H(e, t) {
  const n = cr(e);
  return Yo(n), n;
}
// @__NO_SIDE_EFFECTS__
function Ql(e, t = !1, n = !0) {
  const r = cr(e);
  return t || (r.equals = ao), r;
}
function or(e) {
  F !== null && // since we are untracking the function inside `$inspect.with` we need to add this check
  // to ensure we error if state is set inside an inspect effect
  (!tt || (F.f & jr) !== 0) && co() && (F.f & (U | nt | zt | jr)) !== 0 && (vt === null || !vt.has(e)) && Ol();
}
function b(e, t, n = !1) {
  return or(e), Ct(e, t, n);
}
function Ct(e, t, n = !1) {
  let r = n ? He(t) : t;
  return Vr(e, r, ir);
}
function $l(e, t) {
  return or(e), Vr(e, t, ir);
}
function Vr(e, t, n = null) {
  var r = e.equals(t) && (e.f & Ve) === 0, s = X?.get(e);
  if (!r || s !== void 0 && (s.e || !e.equals.call(s, t))) {
    var i = Ut.ensure();
    (e.f & (U | we | Ke)) === (U | we) && ts(
      /** @type {Derived} */
      e
    ), i.capture(e, t, r, !1, n), W !== null && (W.f & Se) !== 0 && (W.f & (Ue | mt)) === 0 && (Be === null ? Af([e]) : Be.push(e));
  } else _t && go(e);
  return t;
}
function Mi(e) {
  $l(e, e.v + 1);
}
function Pi(e) {
  Ct(e, e.v + 1);
}
function ws(e) {
  return (X?.get(e) ?? e).v;
}
function Li(e) {
  var t = _t && e.wv <= is ? le?.reverted_values.get(e) : void 0;
  return (t ?? X?.get(e) ?? e).v;
}
function He(e) {
  if (typeof e != "object" || e === null || nn in e || ro in e)
    return e;
  const t = eo(e);
  if (t !== el && t !== tl)
    return e;
  var n = /* @__PURE__ */ new Map(), r = Zr(e), s = /* @__PURE__ */ H(0), i = sn, o = (u) => {
    if (sn === i)
      return u();
    var a = F, c = sn;
    gt(null), ji(i);
    var v = u();
    return gt(a), ji(c), v;
  };
  r && n.set("length", /* @__PURE__ */ H(
    /** @type {any[]} */
    e.length
  ));
  var f = (u, a) => o(() => {
    var c = a?.writable ? a.value : Ee, v = /* @__PURE__ */ H(c);
    try {
      v.v = He(c);
    } catch {
    }
    return v;
  });
  return new Proxy(
    /** @type {any} */
    e,
    {
      defineProperty(u, a, c) {
        (!("value" in c) || c.configurable === !1 || c.enumerable === !1 || c.writable === !1) && Ll(), or(s);
        var v = n.get(a);
        return v === void 0 ? o(() => {
          var g = /* @__PURE__ */ H(c.value);
          return n.set(a, g), g;
        }) : Ct(v, c.value, !0), !0;
      },
      deleteProperty(u, a) {
        or(s);
        var c = n.get(a);
        return c === void 0 && a in u && (c = f(a, Pt(u, a)), n.set(a, c)), c !== void 0 && (Ct(c, Ee), Pi(s)), !0;
      },
      get(u, a, c) {
        if (a === nn)
          return e;
        var v = n.get(a), g = a in u;
        if (v === void 0 && (!g || Pt(u, a)?.writable) && (v = o(() => {
          var w = He(g ? u[a] : Ee), x = /* @__PURE__ */ H(w);
          return x;
        }), n.set(a, v)), v !== void 0) {
          var k = l(v);
          return k === Ee ? void 0 : k;
        }
        return Reflect.get(u, a, c);
      },
      getOwnPropertyDescriptor(u, a) {
        this.has?.(u, a);
        var c = Reflect.getOwnPropertyDescriptor(u, a), v = n.get(a);
        if (v !== void 0) {
          var g = l(v);
          if (g === Ee)
            return;
          if (c && "value" in c)
            c.value = g;
          else
            return {
              enumerable: !0,
              configurable: !0,
              value: g,
              writable: !0
            };
        }
        return c;
      },
      has(u, a) {
        if (a === nn)
          return !0;
        var c = n.get(a), v = c === void 0 && Reflect.has(u, a);
        if (c !== void 0 || (W !== null || F !== null) && (!v || Pt(u, a)?.writable)) {
          c === void 0 && (c = o(() => {
            var k = v ? He(u[a]) : Ee, w = /* @__PURE__ */ H(k);
            return w;
          }), n.set(a, c));
          var g = l(c);
          return g !== Ee;
        }
        return v;
      },
      set(u, a, c, v) {
        or(s);
        var g = n.get(a), k = a in u;
        if (r && a === "length")
          for (var w = c; w < ws(
            /** @type {Source<number>} */
            g
          ); w += 1) {
            var x = n.get(w + "");
            x === void 0 && w in u && (x = f(w + "", Pt(u, w)), n.set(w + "", x)), x !== void 0 && Ct(x, Ee);
          }
        var d = Pt(u, a);
        if (g === void 0)
          (!k || d?.writable) && (g = f(a, d), Ct(g, He(c)), n.set(a, g));
        else {
          k = ws(g) !== Ee;
          var m = o(() => He(c));
          Ct(g, m);
        }
        if (d?.set && d.set.call(v, c), !k) {
          if (r && typeof a == "string") {
            var M = (
              /** @type {Source<number>} */
              n.get("length")
            ), P = Number(a);
            Number.isInteger(P) && P >= ws(M) && Ct(M, P + 1);
          }
          Pi(s);
        }
        return !0;
      },
      ownKeys(u) {
        l(s);
        var a = Reflect.ownKeys(u).filter((g) => {
          var k = n.get(g);
          return k === void 0 || Li(k) !== Ee;
        });
        for (var [c, v] of n)
          Li(v) !== Ee && !(c in u) && a.push(c);
        return a;
      },
      setPrototypeOf() {
        Nl();
      }
    }
  );
}
function Ni(e) {
  try {
    if (e !== null && typeof e == "object" && nn in e)
      return e[nn];
  } catch {
  }
  return e;
}
function xo(e, t) {
  return Object.is(Ni(e), Ni(t));
}
var Oi, yo = lo, Eo = lo;
function ef() {
  if (Oi === void 0) {
    Oi = window;
    var e = Element.prototype, t = Node.prototype, n = Text.prototype;
    yo = Pt(t, "firstChild").get, Eo = Pt(t, "nextSibling").get, Ti(e) && (e[Cs] = void 0, e[Or] = null, e[Is] = void 0, e.__e = void 0), Ti(n) && (n[Qn] = void 0);
  }
}
function tf(e) {
  return document.createTextNode(e);
}
function ln() {
  return document.createTextNode("");
}
// @__NO_SIDE_EFFECTS__
function fn(e) {
  return (
    /** @type {TemplateNode | null} */
    yo.call(e)
  );
}
// @__NO_SIDE_EFFECTS__
function yr(e) {
  return (
    /** @type {TemplateNode | null} */
    Eo.call(e)
  );
}
function N(e, t) {
  return /* @__PURE__ */ fn(e);
}
function et(e, t = !1) {
  {
    var n = /* @__PURE__ */ fn(e);
    return sf(n) && Mo(n) === "" ? /* @__PURE__ */ yr(n) : n;
  }
}
function pe(e, t = !1) {
  return /* @__PURE__ */ fn(e);
}
function z(e, t = 1, n = !1) {
  let r = e;
  for (; t--; )
    r = /** @type {TemplateNode} */
    /* @__PURE__ */ yr(r);
  return r;
}
function nf(e) {
  e.textContent = "";
}
function So() {
  if (Dt === null) return !1;
  var e = (
    /** @type {Effect} */
    W.f
  );
  return (e & Ft) !== 0;
}
function si(e, t, n) {
  return t == null || t === ti ? (
    /** @type {T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : Element} */
    document.createElement(e)
  ) : (
    /** @type {T extends keyof HTMLElementTagNameMap ? HTMLElementTagNameMap[T] : Element} */
    document.createElementNS(t, e)
  );
}
function qr() {
  return document.createDocumentFragment();
}
function rf(e = "") {
  return document.createComment(e);
}
function ii(e, t, n = "") {
  if (t.startsWith("xlink:")) {
    e.setAttributeNS("http://www.w3.org/1999/xlink", t, n);
    return;
  }
  return e.setAttribute(t, n);
}
function sf(e) {
  return e instanceof Comment;
}
function Sn(e) {
  return e.nodeName;
}
function To(e) {
  return (
    /** @type {TemplateNode | null} */
    e.lastChild
  );
}
function Ao(e) {
  return (
    /** @type {TemplateNode | null} */
    e.parentNode
  );
}
function ht(e, t) {
  return e.appendChild(t);
}
function Er(e, t) {
  e.before(t);
}
function Co(e) {
  e.remove();
}
function Io(e, t) {
  return (
    /** @type {ChildNode} */
    e.removeChild(t)
  );
}
function of(e, t) {
  e.textContent = t;
}
function af(e, t) {
  e.nodeValue = t;
}
function Mo(e) {
  return e.nodeValue;
}
function Ri(e, t) {
  e.value = t ?? "";
}
function lf(e, t) {
  e.checked = t;
}
function ff(e, t) {
  const n = e.value;
  e.defaultValue = t, e.value = n;
}
function uf(e, t) {
  const n = e.checked;
  e.defaultChecked = t, e.checked = n;
}
function cf(e, t) {
  return e.getAttribute(t);
}
function rn(e, t) {
  e.removeAttribute(t);
}
function Po(e, t) {
  return e.hasAttribute(t);
}
function df(e, t) {
  e.innerHTML = t;
}
function Lo(e, t) {
  return document.importNode(e, t);
}
function No(e, t, n, r) {
  e.addEventListener(t, n, r);
}
function vf(e, t, n, r) {
  e.removeEventListener(t, n, r);
}
function pf(e, t, n, r) {
  e.style.setProperty(t, n, r);
}
function hf(e, t) {
  e.style.removeProperty(t);
}
function gf(e, t) {
  e.style.cssText = t;
}
function _f(e, t, n) {
  e.classList.toggle(t, n);
}
function bf(e) {
  var t = W;
  if (t === null)
    return e;
  if ((t.f & Ft) === 0 && (t.f & on) === 0)
    throw e;
  ns(e, t);
}
function ns(e, t) {
  if (e === io)
    throw e;
  if (!(t !== null && (t.f & me) !== 0)) {
    for (; t !== null; ) {
      if ((t.f & no) !== 0 && (t.f & (me | lr)) === 0) {
        if ((t.f & Ft) === 0)
          throw e;
        try {
          t.b.error(e);
          return;
        } catch (n) {
          e = n;
        }
      }
      t = t.parent;
    }
    throw e;
  }
}
function wf(e) {
  W === null && (F === null && Il(), Cl()), _t && Al();
}
function kf(e, t) {
  var n = t.last;
  n === null ? t.last = t.first = e : (n.next = e, e.prev = n, t.last = e);
}
function xt(e, t) {
  var n = W;
  n !== null && (n.f & Le) !== 0 && (e |= Le);
  var r = {
    ctx: Ne,
    deps: null,
    dv: null,
    edges: null,
    nodes: null,
    f: e | we | ke,
    first: null,
    fn: t,
    last: null,
    next: null,
    parent: n,
    b: n && n.b,
    prev: null,
    teardown: null,
    wv: 0,
    ac: null,
    r: ot
  }, s = r;
  if ((e & on) !== 0)
    sr !== null ? sr.push(r) : Ut.ensure().schedule(r, we);
  else if (t !== null) {
    try {
      pr(r);
    } catch (o) {
      throw ze(r), o;
    }
    s.edges === null && s.teardown === null && s.nodes === null && s.first === s.last && // either `null`, or a singular child
    (s.f & kr) === 0 && (s = s.first, (e & nt) !== 0 && (e & an) !== 0 && s !== null && (s.f |= an));
  }
  if (s !== null && (s.parent = n, n !== null && kf(s, n), F !== null && (F.f & U) !== 0 && (e & mt) === 0)) {
    var i = (
      /** @type {Derived} */
      F
    );
    (i.effects ?? (i.effects = [])).push(s);
  }
  return r;
}
function Oo() {
  return F !== null && !tt;
}
function Ro(e) {
  const t = xt(Qs, null);
  return Ge(t, Se), t.teardown = e, t;
}
function tr(e) {
  wf();
  var t = (
    /** @type {Effect} */
    W.f
  ), n = !F && (t & Ue) !== 0 && Ne !== null && !Ne.i;
  if (n) {
    var r = (
      /** @type {ComponentContext} */
      Ne
    );
    (r.e ?? (r.e = [])).push(e);
  } else
    return zo(e);
}
function zo(e) {
  return xt(on | ol, e);
}
function mf(e) {
  Ut.ensure();
  const t = xt(mt | kr, e);
  return (n = {}) => new Promise((r) => {
    n.outro ? On(t, () => {
      ze(t), r(void 0);
    }) : (ze(t), r(void 0));
  });
}
function rs(e) {
  return xt(on, e);
}
function oi(e, t = 0) {
  return xt(Qs | t, e);
}
function ae(e, t = [], n = [], r = []) {
  vo(r, t, n, (s) => {
    xt(Qs, () => {
      e(...s.map(l));
    });
  });
}
function ss(e, t = 0) {
  var n = xt(nt | t, e);
  return n;
}
function Do(e, t = 0) {
  var n = xt(to | t, e);
  return n;
}
function dt(e) {
  return xt(Ue | kr, e);
}
function jo(e) {
  var t = e.teardown;
  if (t !== null) {
    const n = _t, r = is, s = le, i = F;
    Di(!0), gt(null);
    try {
      t.call(null);
    } catch (o) {
      ns(o, e.parent);
    } finally {
      Di(n, r), Ms(s), gt(i);
    }
  }
}
function ai(e, t = !1) {
  var n = e.first;
  for (e.first = e.last = null; n !== null; ) {
    var r = n.next;
    (n.f & mt) !== 0 ? n.parent = null : ze(n, t), n = r;
  }
}
function xf(e) {
  for (var t = e.first; t !== null; ) {
    var n = t.next;
    (t.f & Ue) === 0 && ze(t), t = n;
  }
}
function ze(e, t = !0) {
  var n = !1;
  try {
    (t || (e.f & il) !== 0) && e.nodes !== null && e.nodes.end !== null && (yf(
      e.nodes.start,
      /** @type {TemplateNode} */
      e.nodes.end
    ), n = !0), e.f |= lr, ai(e, t && !n), di(e);
    var r = e.nodes && e.nodes.t;
    if (r !== null)
      for (const i of r)
        i.stop();
    jo(e);
  } finally {
  }
  e.f ^= lr, e.f |= me;
  var s = e.parent;
  s !== null && s.first !== null && Ho(e), e.next = e.prev = e.teardown = e.ctx = e.deps = e.dv = e.edges = e.fn = e.nodes = e.ac = e.b = e.r = null;
}
function yf(e, t) {
  for (; e !== null; ) {
    var n = e === t ? null : /* @__PURE__ */ yr(e);
    Co(
      /** @type {ChildNode} */
      e
    ), e = n;
  }
}
function Ho(e) {
  var t = e.parent, n = e.prev, r = e.next;
  n !== null && (n.next = r), r !== null && (r.prev = n), t !== null && (t.first === e && (t.first = r), t.last === e && (t.last = n));
}
function On(e, t, n = !0) {
  var r = [];
  e.f |= $s, Fo(e, r, !0);
  var s = () => {
    n && ze(e), t && t();
  }, i = r.length;
  if (i > 0) {
    var o = le, f = () => {
      if (!--i) {
        var a = le;
        try {
          o && (o.derived_cache.clear(), Ms(o)), s();
        } finally {
          o && Ms(a);
        }
      }
    };
    for (var u of r)
      u.out(f);
  } else
    s();
}
function Fo(e, t, n) {
  if ((e.f & Le) === 0) {
    e.f ^= Le;
    var r = e.nodes && e.nodes.t;
    if (r !== null)
      for (const f of r)
        (f.is_global || n) && t.push(f);
    for (var s = e.first; s !== null; ) {
      var i = s.next;
      if ((s.f & mt) === 0) {
        var o = (s.f & an) !== 0 || // If this is a branch effect without a block effect parent,
        // it means the parent block effect was pruned. In that case,
        // transparency information was transferred to the branch effect.
        (s.f & Ue) !== 0 && (e.f & nt) !== 0;
        Fo(s, t, o ? n : !1);
      }
      s = i;
    }
  }
}
function Br(e) {
  e.f &= ~$s, Uo(e, !0);
}
function Uo(e, t) {
  if ((e.f & $s) === 0 && (e.f & Le) !== 0) {
    e.f ^= Le;
    var n = fo;
    ((e.f & Se) === 0 || n) && Ut.ensure().schedule(e, Re);
    for (var r = e.first; r !== null; ) {
      var s = r.next, i = (r.f & an) !== 0 || (r.f & Ue) !== 0;
      Uo(r, i ? t : !1), r = s;
    }
    var o = e.nodes && e.nodes.t;
    if (o !== null)
      for (const f of o)
        (f.is_global || t) && f.in();
  }
}
function Vo(e, t) {
  if (e.nodes)
    try {
      for (var n = e.nodes.start, r = e.nodes.end; n !== null; ) {
        var s = n === r ? null : /* @__PURE__ */ yr(n);
        ht(t, n), n = s;
      }
    } finally {
    }
}
function Ef(e, t) {
  if (t) {
    const n = document.body;
    e.autofocus = !0, mr(() => {
      document.activeElement === n && e.focus();
    });
  }
}
let zi = !1;
function Sf() {
  zi || (zi = !0, No(
    document,
    "reset",
    (e) => {
      Promise.resolve().then(() => {
        if (!e.defaultPrevented)
          for (
            const t of
            /**@type {HTMLFormElement} */
            e.target.elements
          )
            t[Rr]?.();
      });
    },
    // In the capture phase to guarantee we get noticed of it (no possibility of stopPropagation)
    { capture: !0 }
  ));
}
function qo(e) {
  var t = F, n = W;
  gt(null), Vt(null);
  try {
    return e();
  } finally {
    gt(t), Vt(n);
  }
}
function Tf(e, t, n, r = n) {
  e.addEventListener(t, () => qo(n));
  const s = (
    /** @type {any} */
    e[Rr]
  );
  s ? e[Rr] = () => {
    s(), r(!0);
  } : e[Rr] = () => r(!0), Sf();
}
let _t = !1, is = 0;
function Di(e, t = dr) {
  _t = e, is = t;
}
let Bo = { v: void 0, wv: 0, e: !1, assigned: !1 }, F = null, tt = !1;
function gt(e) {
  F = e;
}
let W = null;
function Vt(e) {
  W = e;
}
let vt = null;
function Yo(e) {
  F !== null && ((F.f & Nn) !== 0 || (F.f & U) !== 0) && (vt ?? (vt = /* @__PURE__ */ new Set())).add(e);
}
let fe = null, Fe = 0, Tn = null, Be = null;
function Af(e) {
  Be = e;
}
let dr = 1, Qt = 0, sn = Qt;
function ji(e) {
  sn = e;
}
let pt = 0, We = null, vr = 0;
function li() {
  pt !== 0 && (We?.clear(), vr++);
}
function Cf() {
  pt = 0, We = null;
}
function If(e) {
  if (We !== null) {
    var t = We.get(e);
    if (t && t.entry.wv === t.wv) return t.entry;
  }
}
function Mf(e, t, n) {
  We !== null && n === vr && We.set(e, { entry: t, wv: t.wv });
}
function fi(e = !1) {
  return e || li(), ++dr;
}
function Go(e) {
  return X === null ? (ur(e), e.wv) : (e.f & U) !== 0 ? Fr(
    /** @type {Derived} */
    e
  ).wv : (X.get(e) ?? e).wv;
}
function Yr(e, t) {
  if (e !== null) {
    pt !== 0 && X !== null && (pt += t.length, pt > 1e5 && (We ?? (We = /* @__PURE__ */ new Map())));
    for (var n = 0; n < t.length; n++)
      if (Go(e[n]) !== t[n]) return !1;
  }
  return !0;
}
function ui(e, t, n = null) {
  if (e !== null)
    for (var r = 0; r < e.length; r++) {
      var s = e[r];
      if ((s.f & U) === 0) {
        if (Go(s) > t) return !0;
        continue;
      }
      var i = (
        /** @type {Derived} */
        s
      );
      if (X === null ? ur(
        /** @type {Derived} */
        s
      ) : i = Fr(
        /** @type {Derived} */
        s
      ), i.wv > t) {
        var o = i === s ? (s.f & Ke) !== 0 : !("dv" in i);
        if (o) return !0;
        if (n === null)
          n = /* @__PURE__ */ new Set();
        else if (n.has(i))
          continue;
        if (ui(
          /** @type {DerivedRecord} */
          i.deps,
          t,
          n
        ))
          return !0;
        n.add(i);
      }
    }
  return !1;
}
function Wo(e) {
  return (e.f & (nt | zt)) !== 0 && Te?.get_record(e) || e;
}
function ci(e) {
  var t = e.f;
  if ((t & (we | Re)) === 0)
    return !1;
  if ((t & Ke) !== 0) {
    if (ui(e.deps, e.wv)) return !0;
  } else {
    if ((t & we) !== 0)
      return !0;
    var n = Wo(e), r = n.deps, s = n.dv;
    if (s === null) return !0;
    if (X === null) {
      var i = pt !== 0, o = vr;
      if (i && (pt += s.length, pt > 1e5 && (We ?? (We = /* @__PURE__ */ new Map()), (t & ke) === 0 && We.get(
        /** @type {Derived} */
        e
      ) === null)))
        return !1;
      for (var f = 0, u = s.length; f < u; f++) {
        var a = (
          /** @type {Value[]} */
          r[f]
        );
        if (ur(a), a.wv !== s[f]) return !0;
      }
      i && (t & (ke | U)) === U && o === vr && We?.set(
        /** @type {Derived} */
        e,
        null
      );
    } else if (!Yr(r, s))
      return !0;
  }
  return (t & ke) !== 0 && Ge(e, Se), !1;
}
function Ko(e, t, n) {
  var r = e.reactions;
  if (r !== null && !(vt !== null && vt.has(e)))
    for (var s = 0; s < r.length; s++) {
      var i = r[s];
      if ((i.f & U) !== 0) {
        var o = (
          /** @type {Derived} */
          i
        );
        if (n ?? (n = /* @__PURE__ */ new Set()), n.has(o)) continue;
        n.add(o), Ko(o, t, n);
      } else if (t === i) {
        var f = (
          /** @type {Batch} */
          Q
        );
        f.schedule(t, n === void 0 ? we : Re);
      }
    }
}
let mn = null;
function Hi({ deps: e, dv: t }) {
  return t === null || t.some((n, r) => (
    /** @type {Value[]} */
    e[r].wv !== n
  ));
}
function Pf(e) {
  return (e & zt) === 0 && (e & (nt | Ft)) !== (nt | Ft) ? !1 : Te !== null && Te === Q;
}
function Jo(e) {
  var t = fe, n = Fe, r = Tn, s = Be, i = F, o = vt, f = Ne, u = tt, a = sn, c = e.f;
  fe = /** @type {null | Value[]} */
  null, Fe = 0, Tn = null, Be = null, F = (c & (Ue | mt)) === 0 ? e : null, vt = null, Hr(e.ctx), tt = !1, sn = ++Qt;
  var v = mn;
  mn = null;
  try {
    e.f |= Nn;
    var g = (
      /** @type {Function} */
      e.fn
    ), k = g();
    if (e.f |= Ft, Fi(e, c, k, !1), co() && Be !== null && !tt && // bail out if the effect didn't read anything
    (fe !== null || Fe > 0) && (e.f & (U | Re | we)) === 0)
      for (var w = 0; w < /** @type {Source[]} */
      Be.length; w++)
        Ko(
          Be[w],
          /** @type {Effect} */
          e
        );
    if (i !== null && i !== e) {
      if (Qt++, i.deps !== null)
        for (let d = 0; d < n; d += 1)
          i.deps[d].rv = Qt;
      if (t !== null)
        for (const d of t)
          d.rv = Qt;
      Be !== null && (s === null ? s = Be : s.push(.../** @type {Source[]} */
      Be));
    }
    return k;
  } catch (d) {
    var x = d;
    try {
      x = bf(d);
    } finally {
      Fi(e, c, x, x === d);
    }
    return x;
  } finally {
    mn?.signal, e.f ^= Nn, fe = t, Fe = n, Tn = r, Be = s, F = i, vt = o, Hr(f), tt = u, sn = a, mn = v;
  }
}
function Fi(e, t, n, r) {
  var s = e.deps, i = Fe + (fe === null ? 0 : fe.length), o = e.dv;
  if ((e.f & me) === 0) {
    if ((t & U) !== 0 && _t) {
      for (var f = 0, u = 0; u < i; u++) {
        var a = u < Fe ? (
          /** @type {Value[]} */
          s[u]
        ) : (
          /** @type {Value[]} */
          fe[u - Fe]
        );
        f = Math.max(f, ra(a));
      }
      Bo = {
        v: n,
        wv: f,
        e: r,
        assigned: (t & Ke) !== 0
      };
      return;
    }
    if ((t & U) !== 0 && X === null && Ht !== null && Ht.next !== null && Zo(
      /** @type {Derived} */
      e,
      t
    ), fe === null && X === null && o !== null && i === s?.length && e.edges === s && (t & (nt | zt)) === 0) {
      for (var c = 0; c < i; c++) o[c] = s[c].wv;
      o.length !== i && (o.length = i), (t & U) !== 0 && Xo(
        /** @type {Derived} */
        e,
        n,
        r
      );
      return;
    }
    Lf(e, t, i, n, r);
  }
}
function Xo(e, t, n) {
  var r = e.f & ~Ke;
  (n || (r & Ve) !== 0 || !e.equals(t)) && (e.v = t, e.wv = fi(!0), r = n ? r | Ve : r & ~Ve), e.f = r, xr(e);
}
function Lf(e, t, n, r, s) {
  var i = Pf(t);
  if (X !== null && (t & U) !== 0) {
    var o = X.get(
      /** @type {Derived} */
      e
    );
    o !== void 0 && o.wv !== /** @type {Derived} */
    e.wv && (i = !0);
  }
  var f = e.deps, u = f;
  (fe !== null || Fe !== f?.length) && (u = Fe === 0 ? fe : (
    /** @type {Value[]} */
    f.slice(0, Fe).concat(fe ?? [])
  ));
  for (var a = !i && X === null && e.dv !== null ? e.dv : [], c = 0; c < n; c++) {
    var v = (
      /** @type {Value[]} */
      u[c]
    );
    a[c] = Nf(v), X !== null && (t & U) !== 0 && (a[c] !== v.wv || (v.f & (U | Se)) === U) && (i = !0);
  }
  a.length !== n && (a.length = n), !i && X !== null && (t & U) !== 0 && Zo(
    /** @type {Derived} */
    e,
    t
  );
  var g = i || $o(e), k = Oo() && (e.f & ke) !== 0, w = e.edges;
  if (i && w !== null) {
    if (fe !== null) {
      e.edges = w = w.slice();
      for (v of fe)
        zn.call(w, v) || (w.push(v), k && (v.reactions ?? (v.reactions = [])).push(e));
    }
  } else if (!g && w === f) {
    if (w !== null)
      for (c = Fe; c < w.length; c++) Gr(e, w[c]);
    if (k && fe !== null)
      for (v of fe) (v.reactions ?? (v.reactions = [])).push(e);
    e.edges = u;
  } else {
    var x = new Set(u);
    if (g)
      for (var d = Ht; d !== null; d = d.next)
        for (v of d.records?.get(e)?.deps ?? []) x.add(v);
    var m = g ? Array.from(x) : u;
    for (v of w ?? [])
      x.delete(v) || Gr(e, v);
    if (k)
      for (v of x) (v.reactions ?? (v.reactions = [])).push(e);
    e.edges = m;
  }
  if (i) {
    var M = (
      /** @type {Batch} */
      Te
    );
    (M.records ?? (M.records = /* @__PURE__ */ new Map())).set(
      e,
      (t & U) !== 0 ? {
        deps: u,
        dv: a,
        v: r,
        e: s,
        wv: Of(
          /** @type {Derived} */
          e,
          M,
          r,
          s
        ),
        ac: mn
      } : { deps: u, dv: a, ac: mn }
    );
  } else
    e.deps = u, e.dv = a, (t & U) !== 0 && (Xo(
      /** @type {Derived} */
      e,
      r,
      s
    ), Te?.records?.delete(e));
}
function Zo(e, t) {
  var n = e.dv;
  if (
    // no valid run, or one that doesn't depend on anything — which is only run again if it was invalidated
    !(n === null || n.length === 0 || // an assigned value isn't a run, see `get_view`
    (t & Ke) !== 0)
  )
    for (var r, s = Ht; s !== null; s = s.next)
      s !== Te && !s.records?.has(e) && (r ?? (r = {
        deps: e.deps,
        dv: n.slice(),
        v: e.v,
        wv: e.wv,
        e: (t & Ve) !== 0
      }), (s.records ?? (s.records = /* @__PURE__ */ new Map())).set(e, r));
}
function Nf(e) {
  if (X === null) return e.wv;
  if ((e.f & U) !== 0) {
    var t = (
      /** @type {Map<Derived, Derived | DerivedRecord | BatchValue>} */
      Zt
    ), n = t.get(
      /** @type {Derived} */
      e
    );
    return n !== void 0 ? n.wv : Tn?.get(
      /** @type {Derived} */
      e
    ) ?? -1;
  }
  return (X.get(e) ?? e).wv;
}
function Of(e, t, n, r) {
  if (!r) {
    var s = (
      /** @type {DerivedRecord | undefined} */
      t.get_record(e)
    );
    if (s !== void 0 && !s.e && e.equals.call(s, n))
      return s.wv;
    if ((e.f & Ve) === 0 && e.equals(n)) return e.wv;
  }
  return fi(!0);
}
function Qo(e, t) {
  if (e.deps = t.deps, e.dv = (e.f & U) !== 0 ? t.dv.slice() : t.dv, (e.f & U) !== 0) {
    var n = (
      /** @type {Derived} */
      e
    );
    n.v = t.v, n.wv = /** @type {number} */
    t.wv, n.f = (t.e ? n.f | Ve : n.f & ~Ve) & ~Ke, xr(n);
  }
  e.ac = t.ac ?? null, t.ac = null;
}
function $o(e) {
  for (var t = Ht; t !== null; t = t.next)
    if (t.records?.has(e)) return !0;
  return !1;
}
function Rf(e) {
  var t = e.edges, n = e.deps;
  if (!(t === n || $o(e))) {
    for (
      var r of
      /** @type {Value[]} */
      t
    )
      (n === null || !zn.call(n, r)) && Gr(e, r);
    e.edges = n;
  }
}
function ea(e, t) {
  var n = e.reactions ?? (e.reactions = []);
  zn.call(n, t) || n.push(t);
}
function Gr(e, t) {
  let n = t.reactions;
  if (n !== null) {
    var r = Qa.call(n, e);
    if (r !== -1) {
      var s = n.length - 1;
      s === 0 ? n = t.reactions = null : (n[r] = n[s], n.pop());
    }
  }
  if (n === null && (t.f & U) !== 0 && // Destroying a child effect while updating a parent effect can cause a dependency to appear
  // to be unused, when in fact it is used by the currently-updating parent. Checking `new_deps`
  // allows us to skip the expensive work of disconnecting and immediately reconnecting it
  (fe === null || !zn.call(fe, t))) {
    var i = (
      /** @type {Derived} */
      t
    );
    (i.f & ke) !== 0 && (i.f ^= ke, Zt?.delete(i)), i.v !== Ee && xr(i), Ul(i), di(i);
  }
}
function di(e) {
  var t = e.edges;
  if (t !== null)
    for (var n = 0; n < t.length; n++)
      Gr(e, t[n]);
}
function pr(e) {
  var t = e.f;
  if ((t & me) === 0) {
    Ge(e, Se);
    var n = W;
    W = e;
    try {
      (t & (nt | to)) !== 0 ? xf(e) : ai(e), jo(e);
      var r = Jo(e);
      e.teardown = typeof r == "function" ? r : null, e.wv = dr;
      var s;
    } finally {
      W = n;
    }
  }
}
async function kn() {
  await Promise.resolve(), Wl();
}
function l(e) {
  var t = e.f, n = (t & U) !== 0, r = !1, s = null;
  if (F !== null && !tt) {
    var i = W !== null && (W.f & me) !== 0;
    if (!i && (vt === null || !vt.has(e))) {
      r = n && (e.f & ke) === 0 && (F.f & ke) !== 0;
      var o = F.deps;
      if ((F.f & Nn) !== 0)
        e.rv < Qt && (e.rv = Qt, fe === null && o !== null && o[Fe] === e ? Fe++ : fe === null ? fe = [e] : fe.push(e));
      else {
        s = F;
        var f = F.edges;
        (f === null || !zn.call(f, e)) && (F.edges = f === null ? [e] : [...f, e]), ea(e, F);
      }
    }
  }
  if (_t) {
    var u = na(e);
    if (u !== void 0) {
      if (u.e) throw u.v;
      return u.v;
    }
  }
  var a;
  if (n) {
    var c = (
      /** @type {Derived} */
      e
    ), v = (c.f & Ft) === 0;
    if (r && (c.f |= ke), (t & ke) === 0 && !v && pt === 0) {
      pt = 1;
      try {
        X === null ? ur(c) : a = Fr(c);
      } finally {
        Cf();
      }
    } else X === null ? ur(c) : a = Fr(c);
    if (a !== void 0 && (c.f & ke) === 0 && F !== null && !tt && (F.f & Nn) !== 0) {
      var g = (Tn ?? (Tn = /* @__PURE__ */ new Map())).get(c);
      Tn.set(c, g === void 0 || g === a.wv ? a.wv : -1);
    }
    r && !v && (ho(c), ta(c));
  } else X !== null && (a = X.get(e));
  if (s !== null && zf(s, e, a === void 0 ? e.wv : a.wv), a !== void 0 && a !== e) {
    if (a.e) throw a.v;
    return a.v;
  }
  if ((e.f & Ve) !== 0)
    throw e.v;
  return e.v;
}
function zf(e, t, n) {
  var r = Wo(e), s = r.deps;
  r.dv !== null && (s === null || !zn.call(s, t)) && (r.deps = s === null ? [t] : [...s, t], r.dv.push(n));
}
function ta(e) {
  if (e.f |= ke, e.edges !== null)
    for (const t of e.edges)
      ea(t, e), (t.f & U) !== 0 && (t.f & ke) === 0 && (ho(
        /** @type {Derived} */
        t
      ), ta(
        /** @type {Derived} */
        t
      ));
}
function na(e) {
  var t = e.wv > is ? void 0 : le?.reverted_values.get(e);
  if ((e.f & U) === 0) return t;
  var n = (
    /** @type {Derived} */
    e
  ), r = (le ?? Ur()).derived_cache, s = r.get(n);
  if (s !== void 0) return s;
  var i = t ?? X?.get(n), o = i === void 0 ? (n.f & Ke) !== 0 : i.assigned, f = i === void 0 && !o ? n.dv : null, u = n.deps ?? [], a = o || f !== null, c = f?.length ?? u.length;
  i ?? (i = {
    v: n.v,
    wv: n.wv,
    e: (n.f & Ve) !== 0,
    assigned: (n.f & Ke) !== 0
  });
  for (var v = 0; a && v < c; v++) {
    var g = ra(u[v]);
    a = f === null ? g <= i.wv : g === f[v];
  }
  return a ? s = i : (ts(n), s = Bo, i.wv < s.wv && !i.e && !s.e && n.equals.call(i, s.v) && (s.wv = i.wv)), r.set(n, s), s;
}
function ra(e) {
  return (na(e) ?? X?.get(e) ?? e).wv;
}
function Dn(e) {
  var t = tt;
  try {
    return tt = !0, e();
  } finally {
    tt = t;
  }
}
function Df(e) {
  return e.endsWith("capture") && e !== "gotpointercapture" && e !== "lostpointercapture";
}
const jf = [
  "beforeinput",
  "click",
  "change",
  "dblclick",
  "contextmenu",
  "focusin",
  "focusout",
  "input",
  "keydown",
  "keyup",
  "mousedown",
  "mousemove",
  "mouseout",
  "mouseover",
  "mouseup",
  "pointerdown",
  "pointermove",
  "pointerout",
  "pointerover",
  "pointerup",
  "touchend",
  "touchmove",
  "touchstart"
];
function Hf(e) {
  return jf.includes(e);
}
const Ff = {
  // no `class: 'className'` because we handle that separately
  formnovalidate: "formNoValidate",
  ismap: "isMap",
  nomodule: "noModule",
  playsinline: "playsInline",
  readonly: "readOnly",
  defaultvalue: "defaultValue",
  defaultchecked: "defaultChecked",
  srcobject: "srcObject",
  novalidate: "noValidate",
  allowfullscreen: "allowFullscreen",
  disablepictureinpicture: "disablePictureInPicture",
  disableremoteplayback: "disableRemotePlayback"
};
function Uf(e) {
  return e = e.toLowerCase(), Ff[e] ?? e;
}
const Vf = ["touchstart", "touchmove"];
function qf(e) {
  return Vf.includes(e);
}
const $t = Symbol("events"), Dr = Symbol("propagation stopped at"), sa = /* @__PURE__ */ new Set(), Hs = /* @__PURE__ */ new Set();
function Bf(e, t, n, r = {}) {
  function s(...i) {
    var o = (
      /** @type {Event} */
      i[0]
    );
    if (r.capture || Fs.call(t, o), r.capture || o[Dr] !== t)
      return qo(() => n?.call(this, o));
  }
  return No(t, e, s, r), s;
}
function oe(e, t, n) {
  (t[$t] ?? (t[$t] = {}))[e] = n;
}
function ia(e) {
  for (var t = 0; t < e.length; t++)
    sa.add(e[t]);
  for (var n of Hs)
    n(e);
}
const Lr = /* @__PURE__ */ new Map();
function Yf(e) {
  var t = /* @__PURE__ */ new Set(), n = (r) => {
    for (var s = 0; s < r.length; s++) {
      var i = r[s];
      if (!t.has(i)) {
        t.add(i);
        var o = qf(i);
        for (const a of [e, document]) {
          var f = Lr.get(a);
          f === void 0 && (f = /* @__PURE__ */ new Map(), Lr.set(a, f));
          var u = f.get(i);
          u === void 0 ? (a.addEventListener(i, Fs, { passive: o }), f.set(i, 1)) : f.set(i, u + 1);
        }
      }
    }
  };
  return n(Qr(sa)), Hs.add(n), () => {
    for (var r of t)
      for (const o of [e, document]) {
        var s = (
          /** @type {Map<string, number>} */
          Lr.get(o)
        ), i = (
          /** @type {number} */
          s.get(r)
        );
        --i == 0 ? (o.removeEventListener(r, Fs), s.delete(r), s.size === 0 && Lr.delete(o)) : s.set(r, i);
      }
    Hs.delete(n);
  };
}
let ks = null, ms = !1;
function Fs(e) {
  var t = this, n = e.cancelBubble;
  if (!(n && e[Dr] === t)) {
    n || delete e[Dr];
    var r = (
      /** @type {Node} */
      t.ownerDocument
    ), s = e.type, i = e.composedPath?.() || [], o = (
      /** @type {null | Element} */
      i[0] || e.target
    );
    ks = e, ms || (ms = !0, setTimeout(() => {
      ms = !1, ks = null;
    }));
    var f = 0, u = ks === e && e[$t];
    if (u) {
      var a = i.indexOf(u);
      if (a !== -1 && (t === document || t === /** @type {any} */
      window)) {
        e[$t] = t;
        return;
      }
      var c = i.indexOf(t);
      if (c === -1)
        return;
      a <= c && (f = a);
    }
    if (o = /** @type {Element} */
    i[f] || e.target, o !== t) {
      $i(e, "currentTarget", {
        configurable: !0,
        get() {
          return o || r;
        }
      });
      var v = F, g = W;
      gt(null), Vt(null);
      try {
        for (var k, w = []; o !== null && o !== t; ) {
          try {
            var x = o[$t]?.[s];
            x != null && (!/** @type {any} */
            o.disabled || // DOM could've been updated already by the time this is reached, so we check this as well
            // -> the target could not have been disabled because it emits the event in the first place
            e.target === o) && x.call(o, e);
          } catch (d) {
            k ? w.push(d) : k = d;
          }
          if (e.cancelBubble) {
            n || (e[Dr] = t);
            break;
          }
          f++, o = f < i.length ? (
            /** @type {Element} */
            i[f]
          ) : null;
        }
        if (k) {
          for (let d of w)
            queueMicrotask(() => {
              throw d;
            });
          throw k;
        }
      } finally {
        o = null, e[$t] = t, delete e.currentTarget, gt(v), Vt(g);
      }
    }
  }
}
const Gf = (
  // We gotta write it like this because after downleveling the pure comment may end up in the wrong location
  globalThis?.window?.trustedTypes && /* @__PURE__ */ globalThis.window.trustedTypes.createPolicy("svelte-trusted-html", {
    /** @param {string} html */
    createHTML: (e) => e
  })
);
function Wf(e) {
  return (
    /** @type {string} */
    Gf?.createHTML(e) ?? e
  );
}
function oa(e) {
  var t = si("template");
  return df(t, Wf(e.replaceAll("<!>", "<!---->"))), t.content;
}
function Rn(e, t) {
  var n = (
    /** @type {Effect} */
    W
  );
  n.nodes === null && (n.nodes = { start: e, end: t, a: null, t: null });
}
// @__NO_SIDE_EFFECTS__
function D(e, t) {
  var n = (t & _l) !== 0, r, s = !e.startsWith("<!>");
  return () => {
    r === void 0 && (r = oa(s ? e : "<!>" + e), n || (r = /** @type {TemplateNode} */
    /* @__PURE__ */ fn(r)));
    var i = (
      /** @type {TemplateNode} */
      Lo(r, !0)
    );
    if (n) {
      var o = (
        /** @type {TemplateNode} */
        /* @__PURE__ */ fn(i)
      ), f = (
        /** @type {TemplateNode} */
        To(i)
      );
      Rn(o, f);
    } else
      Rn(i, i);
    return i;
  };
}
// @__NO_SIDE_EFFECTS__
function Kf(e, t, n = "svg") {
  var r = !e.startsWith("<!>"), s = `<${n}>${r ? e : "<!>" + e}</${n}>`, i;
  return () => {
    if (!i) {
      var o = (
        /** @type {DocumentFragment} */
        oa(s)
      ), f = (
        /** @type {Element} */
        /* @__PURE__ */ fn(o)
      );
      i = /** @type {Element} */
      /* @__PURE__ */ fn(f);
    }
    var u = (
      /** @type {TemplateNode} */
      Lo(i, !0)
    );
    return Rn(u, u), u;
  };
}
// @__NO_SIDE_EFFECTS__
function os(e, t) {
  return /* @__PURE__ */ Kf(e, t, "svg");
}
function Jt(e = "") {
  {
    var t = tf(e + "");
    return Rn(t, t), t;
  }
}
function ct() {
  var e = qr(), t = rf(""), n = ln();
  return ht(e, t), ht(e, n), Rn(t, n), e;
}
function E(e, t) {
  e !== null && Er(
    e,
    /** @type {Node} */
    t
  );
}
function Jf(e) {
  let t = 0, n = cr(0), r;
  return () => {
    Oo() && (l(n), oi(() => (t === 0 && (r = Dn(() => e(() => Mi(n)))), t += 1, () => {
      mr(() => {
        t -= 1, t === 0 && (r?.(), r = void 0, Mi(n));
      });
    })));
  };
}
var Xf = an | kr, Ot, Xs, Rt, Cn, lt, In, Mn, en, Pn, Zs, Ln, Ae, Qf, $f, aa, Us, eu, Vs, la, tu;
class Zf {
  /**
   * @param {TemplateNode} node
   * @param {BoundaryProps} props
   * @param {((anchor: Node) => void)} children
   * @param {((error: unknown) => unknown) | undefined} [transform_error]
   */
  constructor(t, n, r, s) {
    q(this, Ae);
    /** @type {Boundary | null} */
    ie(this, "parent");
    ie(this, "is_pending", !1);
    /**
     * API-level transformError transform function. Transforms errors before they reach the `failed` snippet.
     * Inherited from parent boundary, or defaults to identity.
     * @type {(error: unknown) => unknown}
     */
    ie(this, "transform_error");
    /** @type {TemplateNode} */
    q(this, Ot);
    /** @type {TemplateNode | null} */
    q(this, Xs, null);
    /** @type {BoundaryProps} */
    q(this, Rt);
    /** @type {((anchor: Node) => void)} */
    q(this, Cn);
    /** @type {Effect} */
    q(this, lt);
    /** @type {Effect | null} */
    q(this, In, null);
    /** @type {Effect | null} */
    q(this, Mn, null);
    /** @type {Effect | null} */
    q(this, en, null);
    /** @type {DocumentFragment | null} */
    q(this, Pn, null);
    /**
     * The number of pending async deriveds/expressions. Public so that `pending()` can
     * create the `effect_pending` source with the current count
     */
    ie(this, "local_pending_count", 0);
    q(this, Zs, !1);
    /**
     * User effects created inside this boundary. They will run when the boundary is revealed
     * @type {Effect[]}
     */
    q(this, Ln, []);
    /**
     * A source containing the number of pending async deriveds/expressions.
     * Only created if `$effect.pending()` is used inside the boundary,
     * otherwise updating the source results in needless `Batch.ensure()`
     * calls followed by no-op flushes. Created and cleared by `pending()` (outside the class, so
     * that `createSubscriber` is tree-shaken when `$effect.pending()` is unused)
     * @type {Source<number> | null}
     */
    ie(this, "effect_pending", null);
    /**
     * Subscribes the current reaction to `effect_pending`. Created by `pending()` on first use
     * @type {(() => void) | null}
     */
    ie(this, "effect_pending_subscriber", null);
    Me(this, Ot, t), Me(this, Rt, n), Me(this, Cn, (i) => {
      var o = (
        /** @type {Effect} */
        W
      );
      o.b = this, o.f |= no, r(i);
    }), this.parent = /** @type {Effect} */
    W.b, this.transform_error = s ?? this.parent?.transform_error ?? ((i) => i), Me(this, lt, ss(() => {
      R(this, Ae, Vs).call(this);
    }, Xf));
  }
  /**
   * Defer an effect inside a pending boundary until the boundary resolves
   * @param {Effect} effect
   */
  defer_effect(t) {
    h(this, Ln).push(t);
  }
  /**
   * @param {Batch} batch
   */
  is_ready(t) {
    return t.is_boundary_ready(
      /** @type {Effect} */
      h(this, In)
    );
  }
  reveal() {
    if (this.is_pending = !1, h(this, Mn) && On(h(this, Mn), () => {
      Me(this, Mn, null);
    }), h(this, Pn))
      try {
        Er(h(this, Ot), h(this, Pn)), Me(this, Pn, null);
      } finally {
      }
  }
  /**
   * @param {Effect[]} queue
   */
  queue_effects(t) {
    for (const n of h(this, Ln))
      Ge(n, we), t.push(n);
    h(this, Ln).length = 0;
  }
  /**
   * Update the source that powers `$effect.pending()` inside this boundary.
   * Do not call from inside the class
   * @param {1 | -1} d
   */
  update_effect_pending(t) {
  }
  /** @param {unknown} error */
  error(t) {
    throw t;
  }
}
Ot = new WeakMap(), Xs = new WeakMap(), Rt = new WeakMap(), Cn = new WeakMap(), lt = new WeakMap(), In = new WeakMap(), Mn = new WeakMap(), en = new WeakMap(), Pn = new WeakMap(), Zs = new WeakMap(), Ln = new WeakMap(), Ae = new WeakSet(), Qf = function() {
  try {
    Me(this, In, dt(() => h(this, Cn).call(this, h(this, Ot))));
  } catch (t) {
    this.error(t);
  }
}, /**
 * @param {unknown} error The deserialized error from the server's hydration comment
 */
$f = function(t) {
  const n = h(this, Rt).failed, { reset: r, invoke_onerror: s } = R(this, Ae, aa).call(this, t);
  mr(s), n && Me(this, en, dt(() => {
    n(
      h(this, Ot),
      () => t,
      () => r
    );
  }));
}, /**
 * Creates the `reset` function for a failed boundary, along with a function
 * that invokes `onerror` with it (if provided)
 * @param {unknown} error
 * @returns {{ reset: () => void, invoke_onerror: () => void }}
 */
aa = function(t) {
  var n = !1, r = !1;
  const s = () => {
    if (!R(this, Ae, Us).call(this)) {
      if (n) {
        xl();
        return;
      }
      n = !0, r && Rl(), h(this, en) !== null && On(h(this, en), () => {
        Me(this, en, null);
      }), R(this, Ae, la).call(this, () => {
        R(this, Ae, Vs).call(this);
      });
    }
  };
  return { reset: s, invoke_onerror: () => {
    if (!R(this, Ae, Us).call(this))
      try {
        r = !0, h(this, Rt).onerror?.(t, s), r = !1;
      } catch (o) {
        ns(o, h(this, lt) && h(this, lt).parent);
      }
  } };
}, Us = function() {
  return (h(this, lt).f & (me | lr)) !== 0;
}, eu = function() {
  h(this, Rt).pending;
}, Vs = function() {
  try {
    this.local_pending_count = 0, Me(this, In, dt(() => {
      h(this, Cn).call(this, h(this, Ot));
    }));
    const r = fo ? h(this, Rt).pending : void 0;
    var t = Ut.ensure(), n;
    r && this.is_ready(t);
  } catch (r) {
    this.error(r);
  }
}, /**
 * @template T
 * @param {() => T} fn
 */
la = function(t) {
  var n = W, r = F, s = Ne;
  Vt(h(this, lt)), gt(h(this, lt)), Hr(h(this, lt).ctx);
  try {
    return Ut.ensure(), t();
  } finally {
    Vt(n), gt(r), Hr(s);
  }
}, /**
 * @param {unknown} error
 */
tu = function(t) {
};
function ue(e, t) {
  var n = t == null ? "" : typeof t == "object" ? `${t}` : t;
  n !== /** @type {any} */
  (e[Qn] ?? (e[Qn] = Mo(e))) && (e[Qn] = n, af(e, `${n}`));
}
function nu(e, t) {
  return ru(e, t);
}
function ru(e, t) {
  return su(e, t);
}
function su(e, { target: t, anchor: n, props: r = {}, events: s, context: i, intro: o = !0, transformError: f, renderer: u }) {
  var a = void 0, c = mf(() => {
    var v = n ?? /** @type {Text} */
    ht(
      /** @type {Node} */
      t,
      ln()
    );
    new Zf(
      /** @type {TemplateNode} */
      v,
      {
        pending: () => {
        }
      },
      (k) => {
        $r({});
        var w = (
          /** @type {ComponentContext} */
          Ne
        );
        i && (w.c = i), s && (r.$$events = s), a = e(k, r) || ri(), es();
      },
      f
    );
    var g = u ? null : Yf(
      /** @type {EventTarget} */
      t
    );
    return () => {
      if (g?.(), v !== n) {
        var k = Ao(
          /** @type {Node} */
          v
        );
        k && Io(
          k,
          /** @type {ChildNode} */
          v
        );
      }
    };
  });
  return qs.set(a, c), a;
}
let qs = /* @__PURE__ */ new WeakMap();
function iu(e, t) {
  const n = qs.get(e);
  return n ? (qs.delete(e), n(t)) : Promise.resolve();
}
var ft, ut, $e, tn, _r, Xr, br, wr;
class fa {
  /**
   * @param {TemplateNode} anchor
   * @param {boolean} transition
   */
  constructor(t, n = !0) {
    /** @type {TemplateNode} */
    ie(this, "anchor");
    /** @type {Map<Batch, Key>} */
    q(this, ft, /* @__PURE__ */ new Map());
    /**
     * Map of keys to effects that are currently rendered in the DOM.
     * These effects are visible and actively part of the document tree.
     * Example:
     * ```
     * {#if condition}
     * 	foo
     * {:else}
     * 	bar
     * {/if}
     * ```
     * Can result in the entries `true->Effect` and `false->Effect`
     * @type {Map<Key, Effect>}
     */
    q(this, ut, /* @__PURE__ */ new Map());
    /**
     * Similar to #onscreen with respect to the keys, but contains branches that are not yet
     * in the DOM, because their insertion is deferred.
     * @type {Map<Key, Branch>}
     */
    q(this, $e, /* @__PURE__ */ new Map());
    /**
     * Keys of effects that are currently outroing
     * @type {Set<Key>}
     */
    q(this, tn, /* @__PURE__ */ new Set());
    /**
     * Whether to pause (i.e. outro) on change, or destroy immediately.
     * This is necessary for `<svelte:element>`
     */
    q(this, _r, !0);
    /**
     * The renderer that was active when this BranchManager was created.
     * Needed so that #commit can push the correct renderer when doing DOM operations
     * outside of an effect context (e.g. as a batch commit callback).
     * @type {Renderer | null}
     */
    q(this, Xr, null);
    /**
     * @param {Batch} batch
     */
    q(this, br, (t) => {
      if (h(this, ft).has(t))
        try {
          var n = (
            /** @type {Key} */
            h(this, ft).get(t)
          ), r = h(this, ut).get(n);
          if (r)
            Br(r), h(this, tn).delete(n);
          else {
            var s = h(this, $e).get(n);
            s && (Br(s.effect), h(this, ut).set(n, s.effect), h(this, $e).delete(n), Co(
              /** @type {ChildNode} */
              To(s.fragment)
            ), Er(this.anchor, s.fragment), r = s.effect, r.f &= ~Pe);
          }
          h(this, wr).call(this, t);
          for (const [i, o] of h(this, ut)) {
            if (i === n || h(this, tn).has(i)) continue;
            const f = () => {
              if (Array.from(h(this, ft).values()).includes(i)) {
                var a = qr();
                Vo(o, a), ht(a, ln()), h(this, $e).set(i, { effect: o, fragment: a });
              } else
                ze(o);
              h(this, tn).delete(i), h(this, ut).delete(i);
            };
            h(this, _r) || !r ? (h(this, tn).add(i), On(o, f, !1)) : f();
          }
        } finally {
        }
    });
    /**
     * @param {Batch} batch
     */
    q(this, wr, (t) => {
      for (const r of h(this, ft).keys())
        (r === t || !r.linked) && h(this, ft).delete(r);
      const n = Array.from(h(this, ft).values());
      for (const [r, s] of h(this, $e))
        n.includes(r) || (ze(s.effect), h(this, $e).delete(r));
    });
    this.anchor = t, Me(this, _r, n), Me(this, Xr, ot);
  }
  /**
   *
   * @param {any} key
   * @param {null | ((target: TemplateNode) => void)} fn
   */
  ensure(t, n) {
    var r = (
      /** @type {Batch} */
      Q
    ), s = So();
    if (n && !h(this, ut).has(t) && !h(this, $e).has(t))
      if (s) {
        var i = qr(), o = ln();
        ht(i, o);
        var f = dt(() => n(o));
        f.f |= Pe, r.unskip_new_effect(f), h(this, $e).set(t, { effect: f, fragment: i });
      } else
        h(this, ut).set(
          t,
          dt(() => n(this.anchor))
        );
    if (h(this, ft).set(r, t), s) {
      for (const [u, a] of h(this, ut))
        u === t ? r.unskip_effect(a) : r.skip_effect(a);
      for (const [u, a] of h(this, $e))
        u === t ? r.unskip_effect(a.effect) : r.skip_effect(a.effect);
      r.oncommit(h(this, br)), r.ondiscard(h(this, wr));
    } else
      h(this, br).call(this, r);
  }
}
ft = new WeakMap(), ut = new WeakMap(), $e = new WeakMap(), tn = new WeakMap(), _r = new WeakMap(), Xr = new WeakMap(), br = new WeakMap(), wr = new WeakMap();
function K(e, t, n = !1) {
  var r = new fa(e), s = n ? an : 0;
  function i(o, f) {
    r.ensure(o, f);
  }
  ss(() => {
    var o = !1;
    t((f, u = 0) => {
      o = !0, i(u, f);
    }), o || i(-1, null);
  }, s);
}
function ua(e) {
  var t, n, r = "";
  if (typeof e == "string" || typeof e == "number") r += e;
  else if (typeof e == "object") if (Array.isArray(e)) {
    var s = e.length;
    for (t = 0; t < s; t++) e[t] && (n = ua(e[t])) && (r && (r += " "), r += n);
  } else for (n in e) e[n] && (r && (r += " "), r += n);
  return r;
}
function ou() {
  for (var e, t, n = 0, r = "", s = arguments.length; n < s; n++) (e = arguments[n]) && (t = ua(e)) && (r && (r += " "), r += t);
  return r;
}
function xn(e) {
  return typeof e == "object" ? ou(e) : e ?? "";
}
const Ui = [...` 	
\r\f \v\uFEFF`];
function au(e, t, n) {
  var r = e == null ? "" : "" + e;
  if (t && (r = r ? r + " " + t : t), n) {
    for (var s of Object.keys(n))
      if (n[s])
        r = r ? r + " " + s : s;
      else if (r.length)
        for (var i = s.length, o = 0; (o = r.indexOf(s, o)) >= 0; ) {
          var f = o + i;
          (o === 0 || Ui.includes(r[o - 1])) && (f === r.length || Ui.includes(r[f])) ? r = (o === 0 ? "" : r.substring(0, o)) + r.substring(f + 1) : o = f;
        }
  }
  return r === "" ? null : r;
}
function Vi(e, t = !1) {
  var n = t ? " !important;" : ";", r = "";
  for (var s of Object.keys(e)) {
    var i = e[s];
    i != null && i !== "" && (r += " " + s + ": " + i + n);
  }
  return r;
}
function xs(e) {
  return e[0] !== "-" || e[1] !== "-" ? e.toLowerCase() : e;
}
function lu(e, t) {
  if (t) {
    var n = "", r, s;
    if (Array.isArray(t) ? (r = t[0], s = t[1]) : r = t, e) {
      e = String(e).replaceAll(/\/\*.*?\*\//g, "").trim();
      var i = !1, o = 0, f = !1, u = [];
      r && u.push(...Object.keys(r).map(xs)), s && u.push(...Object.keys(s).map(xs));
      var a = 0, c = -1;
      const x = e.length;
      for (var v = 0; v < x; v++) {
        var g = e[v];
        if (f ? g === "/" && e[v - 1] === "*" && (f = !1) : i ? i === g && (i = !1) : g === "/" && e[v + 1] === "*" ? f = !0 : g === '"' || g === "'" ? i = g : g === "(" ? o++ : g === ")" && o--, !f && i === !1 && o === 0) {
          if (g === ":" && c === -1)
            c = v;
          else if (g === ";" || v === x - 1) {
            if (c !== -1) {
              var k = xs(e.substring(a, c).trim());
              if (!u.includes(k)) {
                g !== ";" && v++;
                var w = e.substring(a, v).trim();
                n += " " + w + ";";
              }
            }
            a = v + 1, c = -1;
          }
        }
      }
    }
    return r && (n += Vi(r)), s && (n += Vi(s, !0)), n = n.trim(), n === "" ? null : n;
  }
  return e == null ? null : String(e);
}
function It(e, t) {
  return t;
}
function fu(e, t, n) {
  for (var r = [], s = t.length, i, o = 0; o < s; o++) {
    let c = t[o];
    On(
      c,
      () => {
        if (i) {
          if (i.pending.delete(c), i.done.add(c), i.pending.size === 0) {
            var v = (
              /** @type {Set<EachOutroGroup>} */
              e.outrogroups
            );
            Bs(e, Qr(i.done)), v.delete(i), v.size === 0 && (e.outrogroups = null);
          }
        } else
          r.push(c);
      },
      !1
    );
  }
  if (r.length === s) {
    var f = n !== null && e.pending.size === 0;
    if (f) {
      var u = (
        /** @type {Element} */
        n
      ), a = (
        /** @type {Element} */
        Ao(u)
      );
      nf(a), ht(a, u), e.items.clear();
    }
    Bs(e, t, !f);
  } else {
    i = {
      pending: new Set(t),
      done: new Set(r)
    };
    for (const c of r)
      i.pending.delete(c);
    (e.outrogroups ?? (e.outrogroups = /* @__PURE__ */ new Set())).add(i);
  }
}
function ca(e) {
  var t = /* @__PURE__ */ new Set();
  for (const n of e.pending.values())
    for (const r of n)
      t.add(
        /** @type {EachItem} */
        e.items.get(r).e
      );
  return t;
}
function Bs(e, t, n = !0) {
  for (var r = e.pending.size > 0 ? ca(e) : void 0, s = 0; s < t.length; s++) {
    var i = t[s];
    if (r?.has(i)) {
      i.f |= Pe;
      const o = qr();
      Vo(i, o), i !== e.effect.last && (Xe(e, i.prev, i.next), Xe(e, e.effect.last, i), Xe(e, i, null));
    } else
      ze(t[s], n);
  }
}
function uu(e, t) {
  if (e.outrogroups !== null) {
    for (const n of e.outrogroups)
      if (n.pending.has(t) || n.done.has(t)) return !0;
  }
  return !1;
}
var qi = /* @__PURE__ */ new WeakMap(), Bi = {};
function Yi() {
  var e = qi.get(Bi);
  if (e) return e;
  var t = ln();
  return qi.set(Bi, t), t;
}
function Mt(e, t, n, r, s, i = null) {
  var o = e, f = /* @__PURE__ */ new Map(), u = (t & so) !== 0;
  if (u) {
    var a = (
      /** @type {Element} */
      e
    );
    o = /** @type {Text} */
    ht(a, ln());
  }
  var c = null, v = /* @__PURE__ */ po(() => {
    var P = n();
    return (
      /** @type {V[]} */
      Zr(P) ? P : P == null ? [] : Qr(P)
    );
  }), g = /* @__PURE__ */ new Map(), k = !0;
  function w(P) {
    if ((M.effect.f & me) === 0) {
      try {
        M.pending.delete(P);
        var L = l(v);
        M.fallback = c, cu(M, L, o, t, r), c !== null && (L.length === 0 ? (c.f & Pe) === 0 ? Br(c) : (c.f ^= Pe, nr(c, null, o)) : On(c, () => {
          c = null;
        }));
      } finally {
      }
      d();
    }
  }
  function x(P) {
    M.pending.delete(P), (M.effect.f & me) === 0 && d();
  }
  function d() {
    for (var P, L = M.effect.last; L !== null; ) {
      var C = L.prev;
      if ((L.f & Ue) !== 0 && L !== c) {
        if ((L.f & Pe) === 0) break;
        P ?? (P = ca(M)), !P.has(L) && !uu(M, L) && ze(L);
      }
      L = C;
    }
  }
  var m = ss(() => {
    for (var P = (
      /** @type {V[]} */
      l(v)
    ), L = P.length, C = /* @__PURE__ */ new Set(), S = (
      /** @type {Batch} */
      Q
    ), Y = So(), re = 0; re < L; re += 1) {
      var ee = P[re], ce = r(ee, re), G = k ? null : f.get(ce);
      G ? (G.v && Vr(G.v, ee), G.i && Vr(G.i, re), Y && S.unskip_effect(G.e)) : (G = du(
        f,
        k ? o : Yi(),
        ee,
        ce,
        re,
        s,
        t,
        n
      ), k || (G.e.f |= Pe, Y && S.unskip_new_effect(G.e)), f.set(ce, G)), C.add(ce);
    }
    if (L === 0 && i && !c && (k ? c = dt(() => i(o)) : (c = dt(() => i(Yi())), c.f |= Pe, Y && S.unskip_new_effect(c))), Y && c !== null && (L === 0 ? S.unskip_effect(c) : S.skip_effect(c)), L > C.size && Tl(), !k)
      if (g.set(S, C), Y) {
        for (const [rt, un] of f)
          C.has(rt) || S.skip_effect(un.e);
        S.oncommit(w), S.ondiscard(x);
      } else
        w(S);
    l(v);
  }), M = { effect: m, flags: t, items: f, pending: g, outrogroups: null, fallback: c };
  k = !1;
}
function Jn(e) {
  for (; e !== null && (e.f & Ue) === 0; )
    e = e.next;
  return e;
}
function cu(e, t, n, r, s) {
  var i = (r & cl) !== 0, o = t.length, f = e.items, u = Jn(e.effect.first), a, c = null, v, g = [], k = [], w, x, d, m;
  if (i)
    for (m = 0; m < o; m += 1)
      w = t[m], x = s(w, m), d = /** @type {EachItem} */
      f.get(x).e, (d.f & Pe) === 0 && (d.nodes?.a?.measure(), (v ?? (v = /* @__PURE__ */ new Set())).add(d));
  for (m = 0; m < o; m += 1) {
    if (w = t[m], x = s(w, m), d = /** @type {EachItem} */
    f.get(x).e, e.outrogroups !== null)
      for (const G of e.outrogroups)
        G.pending.delete(d), G.done.delete(d);
    if ((d.f & Le) !== 0 && (Br(d), i && (d.nodes?.a?.unfix(), (v ?? (v = /* @__PURE__ */ new Set())).delete(d))), (d.f & Pe) !== 0)
      if (d.f ^= Pe, d === u)
        nr(d, null, n);
      else {
        var M = c ? c.next : u;
        d === e.effect.last && (e.effect.last = d.prev), d.prev && (d.prev.next = d.next), d.next && (d.next.prev = d.prev), Xe(e, c, d), Xe(e, d, M), nr(d, M, n), c = d, g = [], k = [], u = Jn(c.next);
        continue;
      }
    if (d !== u) {
      if (a !== void 0 && a.has(d)) {
        if (g.length < k.length) {
          var P = k[0], L;
          c = P.prev;
          var C = g[0], S = g[g.length - 1];
          for (L = 0; L < g.length; L += 1)
            nr(g[L], P, n);
          for (L = 0; L < k.length; L += 1)
            a.delete(k[L]);
          Xe(e, C.prev, S.next), Xe(e, c, C), Xe(e, S, P), u = P, c = S, m -= 1, g = [], k = [];
        } else
          a.delete(d), nr(d, u, n), Xe(e, d.prev, d.next), Xe(e, d, c === null ? e.effect.first : c.next), Xe(e, c, d), c = d;
        continue;
      }
      for (g = [], k = []; u !== null && u !== d; )
        (a ?? (a = /* @__PURE__ */ new Set())).add(u), k.push(u), u = Jn(u.next);
      if (u === null)
        continue;
    }
    (d.f & Pe) === 0 && g.push(d), c = d, u = Jn(d.next);
  }
  if (e.outrogroups !== null) {
    for (const G of e.outrogroups)
      G.pending.size === 0 && (Bs(e, Qr(G.done)), e.outrogroups?.delete(G));
    e.outrogroups.size === 0 && (e.outrogroups = null);
  }
  if (u !== null || a !== void 0) {
    var Y = [];
    if (a !== void 0)
      for (d of a)
        (d.f & Le) === 0 && Y.push(d);
    for (; u !== null; )
      (u.f & Le) === 0 && u !== e.fallback && Y.push(u), u = Jn(u.next);
    var re = Y.length;
    if (re > 0) {
      var ee = (r & so) !== 0 && o === 0 ? n : null;
      if (i) {
        for (m = 0; m < re; m += 1) {
          var ce = Y[m].nodes?.a;
          ce?.measure(), ce?.capture_size();
        }
        for (m = 0; m < re; m += 1) Y[m].nodes?.a?.set_position();
        for (m = 0; m < re; m += 1) Y[m].nodes?.a?.set_transform();
      }
      fu(e, Y, ee);
    }
  }
  i && mr(() => {
    if (v !== void 0)
      for (d of v)
        d.nodes?.a?.apply();
  });
}
function du(e, t, n, r, s, i, o, f) {
  var u = (o & fl) !== 0 ? (o & dl) === 0 ? /* @__PURE__ */ Ql(n, !1, !1) : cr(n) : null, a = (o & ul) !== 0 ? cr(s) : null;
  return {
    v: u,
    i: a,
    e: dt(() => (i(t, u ?? n, a ?? s, f), () => {
      e.delete(r);
    }))
  };
}
function nr(e, t, n) {
  if (e.nodes)
    for (var r = e.nodes.start, s = e.nodes.end, i = t && (t.f & Pe) === 0 ? (
      /** @type {EffectNodes} */
      t.nodes.start
    ) : n; r !== null; ) {
      var o = (
        /** @type {TemplateNode} */
        /* @__PURE__ */ yr(r)
      );
      if (Er(i, r), r === s)
        return;
      r = o;
    }
}
function Xe(e, t, n) {
  t === null ? e.effect.first = n : t.next = n, n === null ? e.effect.last = t : n.prev = t;
}
function vu(e, t, n, r, s, i) {
  var o = null, f = (
    /** @type {TemplateNode} */
    e
  ), u = new fa(f, !1);
  ss(() => {
    const a = t() || null;
    var c = a === "svg" ? bl : void 0;
    if (a === null) {
      u.ensure(null, null);
      return;
    }
    return u.ensure(a, (v) => {
      if (a) {
        var g = yl;
        if (o = si(a, c), Rn(o, o), r) {
          var k = null, w = (
            /** @type {Text} */
            ht(o, ln())
          );
          r(o, w), k && Io(o, k);
        }
        W.nodes.end = o, g || Er(v, o);
      }
    }), () => {
    };
  }, an), Ro(() => {
  });
}
function pu(e, t) {
  rs(() => {
    e = W?.parent?.nodes?.start ?? e;
    var n = e.getRootNode(), r = (
      /** @type {ShadowRoot} */
      n.host ? (
        /** @type {ShadowRoot} */
        n
      ) : (
        /** @type {Document} */
        n.head ?? /** @type {Document} */
        n.ownerDocument.head
      )
    );
    if (!/** @type {Element} */
    r.querySelector("#" + t.hash)) {
      const s = si("style");
      s.id = t.hash, of(s, t.code), ht(r, s);
    }
  });
}
function hu(e, t) {
  var n = void 0, r;
  Do(() => {
    n !== (n = t()) && (r && (ze(r), r = null), n && (r = dt(() => {
      rs(() => (
        /** @type {(node: Element) => void} */
        n(e)
      ));
    })));
  });
}
function je(e, t, n, r, s, i) {
  var o = (
    /** @type {any} */
    e[Cs]
  );
  if (o !== n || o === void 0 || // for edge case of `class={undefined}`
  // custom renderers only deal in attributes, so rather than toggling individual classes
  // (which would mean editing the `class` attribute), always set the whole thing
  ni) {
    var f = au(n, r, i);
    f == null ? rn(e, "class") : t ? e.className = f : ii(e, "class", f), e[Cs] = n;
  } else if (i && s !== i)
    for (var u in i) {
      var a = !!i[u];
      (s == null || a !== !!s[u]) && _f(
        /** @type {HTMLElement} */
        e,
        u,
        a
      );
    }
  return i;
}
function ys(e, t = {}, n, r) {
  for (var s in n) {
    var i = n[s];
    t[s] !== i && (n[s] == null ? hf(
      /** @type {HTMLElement} */
      e,
      s
    ) : pf(
      /** @type {HTMLElement} */
      e,
      s,
      i,
      r
    ));
  }
}
function Ys(e, t, n, r) {
  var s = (
    /** @type {any} */
    e[Is]
  );
  if (s !== t || ni) {
    var i = lu(t, r);
    i == null ? rn(e, "style") : gf(
      /** @type {HTMLElement} */
      e,
      i
    ), e[Is] = t;
  } else r && (Array.isArray(r) ? (ys(e, n?.[0], r[0]), ys(e, n?.[1], r[1], "important")) : ys(e, n, r));
  return r;
}
function da(e, t) {
  t ? Po(e, "selected") || ii(e, "selected", "") : rn(e, "selected");
}
function Gi(e, t) {
  var n = !("__defaultValue" in e);
  !n && e.__defaultValue === t || (e.__defaultValue = t, va(e, !n || "__value" in e));
}
function va(e, t) {
  var n = e.__defaultValue, r = e.multiple, s = r ? n ?? [] : null;
  if (!(r && !Zr(s))) {
    var i = e.selectedIndex, o = t && r ? new Set(e.selectedOptions) : null;
    for (var f of e.options) {
      var u = Ws(f);
      da(
        f,
        r ? (
          /** @type {any[]} */
          s.includes(u)
        ) : xo(u, n)
      );
    }
    if (t)
      if (o !== null)
        for (f of e.options) {
          var a = o.has(f);
          f.selected !== a && (f.selected = a);
        }
      else e.selectedIndex !== i && (e.selectedIndex = i);
  }
}
function Gs(e, t, n = !1) {
  if (e.multiple) {
    if (t == null)
      return;
    if (!Zr(t))
      return ml();
    for (var r of e.options)
      r.selected = t.includes(Ws(r));
    return;
  }
  for (r of e.options) {
    var s = Ws(r);
    if (xo(s, t)) {
      r.selected = !0;
      return;
    }
  }
  (!n || t !== void 0) && (e.selectedIndex = -1);
}
function gu(e) {
  var t = new MutationObserver((n) => {
    n.every(_u) || ("__defaultValue" in e && va(e, !1), "__value" in e && Gs(e, e.__value));
  });
  t.observe(e, {
    // Listen to option element changes
    childList: !0,
    subtree: !0,
    // because of <optgroup>
    // Listen to option element value attribute changes
    // (doesn't get notified of select value changes,
    // because that property is not reflected as an attribute)
    attributes: !0,
    attributeFilter: ["value"]
  }), Ro(() => {
    t.disconnect();
  });
}
function Ws(e) {
  return "__value" in e ? e.__value : e.value;
}
function _u(e) {
  if (
    /** @type {Element} */
    e.target.closest("selectedcontent") !== null
  )
    return !0;
  if (e.type === "childList") {
    var t = [...e.addedNodes, ...e.removedNodes];
    return t.length > 0 && t.every((n) => n.nodeName === "SELECTEDCONTENT");
  }
  return !1;
}
const Xn = Symbol("class"), Zn = Symbol("style"), pa = Symbol("is custom element"), ha = Symbol("is html"), bu = ei ? "input" : "INPUT", wu = ei ? "option" : "OPTION", ga = ei ? "select" : "SELECT";
function jt(e, t, n, r) {
  var s = _a(e), i = s[t];
  i !== (s[t] = n) && (n == null ? rn(e, t) : typeof n != "string" && ba(e).has(t) ? e[t] = n : ii(e, t, n));
}
function ku(e, t, n, r, s = !1, i = !1) {
  var o = _a(e), f = o[pa], u = !o[ha], a = t || {}, c = Sn(e) === wu, v = Sn(e) === ga;
  try {
    for (var g in t)
      !(g in n) && g[0] + g[1] !== "$$" && (n[g] = null);
    n.class ? n.class = xn(n.class) : (r || n[Xn]) && (n.class = null), n[Zn] && (n.style ?? (n.style = null));
    var k = ba(e);
    if (
      // the following logic only makes sense in a DOM environment
      ot == null && Sn(e) === bu && "type" in n && ("value" in n || "__value" in n)
    ) {
      var w = n.type;
      (w !== a.type || w === void 0 && e.hasAttribute("type")) && (a.type = w, jt(e, "type", w, i));
    }
    for (const C in n) {
      let S = n[C];
      if (c && C === "value" && S == null) {
        e.value = e.__value = "", a[C] = S;
        continue;
      }
      if (C === "class") {
        var x = ot == null && e.namespaceURI === ti;
        je(e, x, S, r, t?.[Xn], n[Xn]), a[C] = S, a[Xn] = n[Xn];
        continue;
      }
      if (C === "style") {
        Ys(e, S, t?.[Zn], n[Zn]), a[C] = S, a[Zn] = n[Zn];
        continue;
      }
      var d = a[C];
      if (!(S === d && !(S === void 0 && Po(e, C)))) {
        a[C] = S;
        var m = C[0] + C[1];
        if (m !== "$$" && !(m !== "on" && C.length > 2 && m.toLowerCase() === "on"))
          if (m === "on") {
            const Y = {}, re = "$$" + C;
            let ee = C.slice(2);
            var M = ot == null && Hf(ee);
            if (Df(ee) && (ee = ee.slice(0, -7), Y.capture = !0), !M && d) {
              if (S != null) continue;
              vf(e, ee, a[re], Y), a[re] = null;
            }
            if (M)
              oe(ee, e, S), ia([ee]);
            else if (S != null) {
              let ce = function(...G) {
                a[C].apply(this, G);
              };
              a[re] = Bf(ee, e, ce, Y);
            }
          } else if (C === "style")
            jt(e, C, S);
          else if (C === "autofocus")
            ot == null && Ef(
              /** @type {HTMLElement} */
              e,
              !!S
            );
          else if (!f && (C === "__value" || C === "value" && S != null))
            e.__value = S, (d == null || ot != null || // Only skip when `value` is a string (see `set_value` for why numeric getters
            // like `progress.value` and `meter.value` cannot use this shortcut)
            typeof S != "string" || // @ts-ignore
            e.value !== S) && Ri(e, S);
          else if (C === "selected" && c)
            da(
              /** @type {HTMLOptionElement} */
              e,
              S
            );
          else {
            var P = C;
            u || (P = Uf(P));
            var L = P === "defaultValue" || P === "defaultChecked";
            if (v && P === "defaultValue") continue;
            if (S == null && !f && !L)
              if (o[C] = null, (P === "value" || P === "checked") && ot == null) {
                let Y = (
                  /** @type {HTMLInputElement} */
                  e
                );
                const re = t === void 0;
                if (P === "value") {
                  let ee = Y.defaultValue;
                  rn(Y, P), ff(Y, ee), Ri(Y, Y.__value = re ? ee : null);
                } else {
                  let ee = Y.defaultChecked;
                  rn(Y, P), uf(Y, ee), lf(Y, re ? ee : !1);
                }
              } else
                rn(e, C), P === "value" && (e.__value = null);
            else L && ot != null || (L || (f || typeof S != "string") && k.has(P) ? (e[P] = S, P in o && (o[P] = Ee)) : (ot != null || typeof S != "function") && jt(e, P, S, i));
          }
      }
    }
  } finally {
  }
  return a;
}
function mu(e, t, n = [], r = [], s = [], i, o = !1, f = !1) {
  vo(s, n, r, (u) => {
    var a = void 0, c = {}, v = Sn(e) === ga, g = !1;
    if (Do(() => {
      var w = t(...u.map(l)), x = ku(
        e,
        a,
        w,
        i,
        o,
        f
      );
      if (g && v) {
        var d = (
          /** @type {HTMLSelectElement} */
          e
        );
        "defaultValue" in w && Gi(d, w.defaultValue), "value" in w && Gs(d, w.value);
      }
      for (let M of Object.getOwnPropertySymbols(c))
        w[M] || ze(c[M]);
      for (let M of Object.getOwnPropertySymbols(w)) {
        var m = w[M];
        M.description === wl && (!a || m !== a[M]) && (c[M] && ze(c[M]), c[M] = dt(() => hu(e, () => m))), x[M] = m;
      }
      a = x;
    }), v) {
      var k = (
        /** @type {HTMLSelectElement} */
        e
      );
      rs(() => {
        var w = (
          /** @type {Record<string | symbol, any>} */
          a
        );
        "defaultValue" in w && Gi(k, w.defaultValue), Gs(k, w.value, !0), gu(k);
      });
    }
    g = !0;
  });
}
function _a(e) {
  return (
    /** @type {Record<string | symbol, unknown>} **/
    /** @type {any} */
    e[Or] ?? (e[Or] = {
      [pa]: Sn(e).includes("-"),
      [ha]: e.namespaceURI === ti
    })
  );
}
var Wi = /* @__PURE__ */ new Map();
function ba(e) {
  var t = cf(e, "is"), n = t || Sn(e), r = Wi.get(n);
  if (r) return r;
  r = /* @__PURE__ */ new Set(), (!customElements || !(t || n.includes("-")) || customElements.get(t || n.toLowerCase())) && Wi.set(n, r);
  for (var s, i = e, o = Element.prototype; o !== i; ) {
    s = $a(i);
    for (var f in s)
      s[f].set && // better safe than sorry, we don't want spread attributes to mess with HTML content
      f !== "innerHTML" && f !== "textContent" && f !== "innerText" && r.add(f);
    i = eo(i);
  }
  return r;
}
function xu(e, t, n = t) {
  var r = /* @__PURE__ */ new WeakSet();
  Tf(e, "input", async (s) => {
    var i = s ? e.defaultValue : e.value;
    if (i = Es(e) ? Ss(i) : i, n(i), Q !== null && r.add(Q), await kn(), i !== (i = t())) {
      var o = e.selectionStart, f = e.selectionEnd, u = e.value.length;
      if (e.value = i ?? "", f !== null) {
        var a = e.value.length;
        o === f && f === u && a > u ? (e.selectionStart = a, e.selectionEnd = a) : (e.selectionStart = o, e.selectionEnd = Math.min(f, a));
      }
    }
  }), // If we are hydrating and the value has since changed,
  // then use the updated value from the input instead.
  // If defaultValue is set, then value == defaultValue
  // TODO Svelte 6: remove input.value check and set to empty string?
  Dn(t) == null && e.value && (n(Es(e) ? Ss(e.value) : e.value), Q !== null && r.add(Q)), oi(() => {
    var s = t();
    e === document.activeElement && r.has(
      /** @type {Batch} */
      Te
    ) || Es(e) && s === Ss(e.value) || e.type === "date" && !s && !e.value || s !== e.value && (e.value = s ?? "");
  });
}
function Es(e) {
  var t = e.type;
  return t === "number" || t === "range";
}
function Ss(e) {
  return e === "" ? null : +e;
}
function Ts(e, t) {
  return e === t || e?.[nn] === t;
}
function As(e = ri(), t, n, r) {
  var s = (
    /** @type {ComponentContext} */
    Ne.r
  ), i = (
    /** @type {Effect} */
    W
  );
  return rs(() => {
    var o, f;
    return oi(() => {
      o = f, f = [], Dn(() => {
        Ts(n(...f), e) || (t(e, ...f), o && Ts(n(...o), e) && t(null, ...o));
      });
    }), () => {
      let u = i;
      for (; u !== s && u.parent !== null && u.parent.f & lr; )
        u = u.parent;
      const a = () => {
        f && Ts(n(...f), e) && t(null, ...f);
      }, c = u.teardown;
      u.teardown = () => {
        a(), c?.();
      };
    };
  }), e;
}
let Nr = !1;
function yu(e) {
  var t = Nr;
  try {
    return Nr = !1, [e(), Nr];
  } finally {
    Nr = t;
  }
}
function Wr(e, t, n, r) {
  var s = !0, i = (n & hl) !== 0, o = (n & gl) !== 0, f = (
    /** @type {V} */
    r
  ), u = !0, a = (
    /** @type {Derived<V> | undefined} */
    void 0
  ), c = () => o && s ? (a ?? (a = /* @__PURE__ */ fr(
    /** @type {() => V} */
    r
  )), l(a)) : (u && (u = !1, f = o ? Dn(
    /** @type {() => V} */
    r
  ) : (
    /** @type {V} */
    r
  )), f);
  let v;
  if (i) {
    var g = nn in e || ll in e;
    v = Pt(e, t)?.set ?? (g && t in e ? (L) => e[t] = L : void 0);
  }
  var k, w = !1;
  i ? [k, w] = yu(() => (
    /** @type {V} */
    e[t]
  )) : k = /** @type {V} */
  e[t], k === void 0 && r !== void 0 && (k = c(), v && (Pl(), v(k)));
  var x;
  if (x = () => {
    var L = (
      /** @type {V} */
      e[t]
    );
    return L === void 0 ? c() : (u = !0, L);
  }, (n & pl) === 0)
    return x;
  if (v) {
    var d = e.$$legacy;
    return (
      /** @type {() => V} */
      (function(L, C) {
        return arguments.length > 0 ? ((!C || d || w) && v(C ? x() : L), L) : x();
      })
    );
  }
  var m = !1, M = ((n & vl) !== 0 ? fr : po)(() => (m = !1, x()));
  i && l(M);
  var P = (
    /** @type {Effect} */
    W
  );
  return (
    /** @type {() => V} */
    (function(L, C) {
      if (arguments.length > 0) {
        const S = C ? l(M) : i ? He(L) : L;
        return b(M, S), m = !0, f !== void 0 && (f = S), L;
      }
      return _t && m || (P.f & me) !== 0 ? M.v : l(M);
    })
  );
}
function Eu(e) {
  Ne === null && Sl(), tr(() => {
    const t = Dn(e);
    if (typeof t == "function") return (
      /** @type {() => void} */
      t
    );
  });
}
ef();
const Su = "5";
var Qi;
typeof window < "u" && ((Qi = globalThis.__svelte ?? (globalThis.__svelte = {})).v ?? (Qi.v = /* @__PURE__ */ new Set())).add(Su);
const Tu = "1.0.25", Au = "Ask questions about your realm — its governance, proposals, rules, and more — and get answers from an AI assistant in chat.", Cu = "Answers are written by an AI and can be wrong", Iu = {
  ai_answers_can_be_wrong: Cu
};
function Mu(e, t = {}) {
  return e.replace(
    /\{(\w+)\}/g,
    (n, r) => t[r] != null ? String(t[r]) : `{${r}}`
  );
}
function Pu(e, t) {
  if (!e || typeof e != "object" || Array.isArray(e)) return null;
  const n = e, r = n.extensions;
  if (r && typeof r == "object" && !Array.isArray(r)) {
    const s = r[t];
    if (s && typeof s == "object" && !Array.isArray(s))
      return s;
  }
  return n;
}
function Lu(e) {
  const t = { ...e.fallback };
  let n = { ...t };
  const { extensionId: r, version: s } = e;
  function i(f, u) {
    const a = n[f] ?? t[f] ?? f;
    return u ? Mu(a, u) : a;
  }
  async function o(f) {
    const u = (f || "en").trim() || "en", a = [`/ext/${r}/${s}/frontend/i18n/${u}.json`];
    u !== "en" && a.push(`/ext/${r}/${s}/frontend/i18n/en.json`);
    for (const c of a)
      try {
        const v = await fetch(c);
        if (!v.ok) continue;
        const g = Pu(await v.json(), r);
        if (g) {
          n = { ...t, ...g };
          return;
        }
      } catch {
      }
    n = { ...t };
  }
  return { t: i, load: o };
}
const wa = Lu({
  extensionId: "llm_chat",
  version: Tu,
  fallback: Iu
});
let Ks = () => {
};
const Nu = Jf((e) => (Ks = e, () => {
  Ks = () => {
  };
}));
function Ou(e, t) {
  return Nu(), wa.t(e, t);
}
async function Ki(e) {
  await wa.load(e), Ks();
}
function Ru(e) {
  if (typeof e != "string") return null;
  try {
    const t = new URL(e);
    return t.protocol === "https:" ? t.href : null;
  } catch {
    return null;
  }
}
const zu = /`([^`]+)`|\[([^[\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\*\*(.+?)\*\*|\*(.+?)\*/g;
function yn(e) {
  const t = [];
  let n = 0;
  for (const r of e.matchAll(zu)) {
    const s = r.index ?? 0;
    s > n && t.push({ type: "text", text: e.slice(n, s) });
    const [, i, o, f, u, a] = r;
    if (i !== void 0)
      t.push({ type: "code", text: i });
    else if (o !== void 0) {
      const c = Ru(f);
      c ? t.push({ type: "link", href: c, spans: yn(o) }) : t.push(...yn(o));
    } else u !== void 0 ? t.push({ type: "strong", spans: yn(u) }) : t.push({ type: "em", spans: yn(a) });
    n = s + r[0].length;
  }
  return n < e.length && t.push({ type: "text", text: e.slice(n) }), t;
}
function Du(e, t) {
  const n = [];
  let r = 0;
  for (const s of e.matchAll(t)) {
    const i = s.index ?? 0;
    n.push({ code: !1, text: e.slice(r, i), first: r === 0 }), n.push({ code: !0, text: s[1], first: !1 }), r = i + s[0].length;
  }
  return n.push({ code: !1, text: e.slice(r), first: r === 0 }), n;
}
const ju = /```([^`]*?)```/g, Hu = [
  [/^### (.+)$/, "h3"],
  [/^## (.+)$/, "h2"],
  [/^# (.+)$/, "h1"],
  [/^- (.+)$/, "li"],
  [/^\d+\. (.+)$/, "li-num"]
], Ji = Object.freeze({ type: "break" });
function Fu(e) {
  if (!e) return [];
  const t = [];
  for (const n of Du(e, ju))
    n.code ? t.push({ type: "pre", text: n.text }) : t.push(...Uu(n.text, n.first));
  return t;
}
function Uu(e, t) {
  const n = [];
  return e.split(/(\n+)/).forEach((r, s) => {
    s % 2 === 1 ? (n.push(Ji), r.length > 1 && n.push(Ji)) : r && n.push(Vu(r, t || s > 0));
  }), n;
}
function Vu(e, t) {
  if (t)
    for (const [n, r] of Hu) {
      const s = e.match(n);
      if (s) return { type: r, spans: yn(s[1]) };
    }
  return { type: "line", spans: yn(e) };
}
var qu = /* @__PURE__ */ D("<strong><!></strong>"), Bu = /* @__PURE__ */ D("<em><!></em>"), Yu = /* @__PURE__ */ D("<code> </code>"), Gu = /* @__PURE__ */ D('<a target="_blank" rel="noopener noreferrer nofollow"><!></a>');
function ar(e, t) {
  $r(t, !0);
  let n = Wr(t, "spans", 19, () => []), r = Wr(t, "classes", 19, () => ({}));
  var s = ct(), i = et(s);
  Mt(i, 17, n, It, (o, f) => {
    var u = ct(), a = et(u);
    {
      var c = (x) => {
        var d = qu(), m = N(d);
        ar(m, {
          get spans() {
            return l(f).spans;
          },
          get classes() {
            return r();
          }
        }), ae(() => je(d, 1, xn(r().strong))), E(x, d);
      }, v = (x) => {
        var d = Bu(), m = N(d);
        ar(m, {
          get spans() {
            return l(f).spans;
          },
          get classes() {
            return r();
          }
        }), ae(() => je(d, 1, xn(r().em))), E(x, d);
      }, g = (x) => {
        var d = Yu(), m = pe(d, !0);
        ae(() => {
          je(d, 1, xn(r().code)), ue(m, l(f).text);
        }), E(x, d);
      }, k = (x) => {
        var d = Gu(), m = N(d);
        ar(m, {
          get spans() {
            return l(f).spans;
          },
          get classes() {
            return r();
          }
        }), ae(() => {
          jt(d, "href", l(f).href), je(d, 1, xn(r().link));
        }), E(x, d);
      }, w = (x) => {
        var d = Jt();
        ae(() => ue(d, l(f).text)), E(x, d);
      };
      K(a, (x) => {
        l(f).type === "strong" ? x(c) : l(f).type === "em" ? x(v, 1) : l(f).type === "code" ? x(g, 2) : l(f).type === "link" ? x(k, 3) : x(w, -1);
      });
    }
    E(o, u);
  }), E(e, s), es();
}
var Wu = /* @__PURE__ */ D("<br/>"), Ku = /* @__PURE__ */ D("<pre><code> </code></pre>");
function Ju(e, t) {
  $r(t, !0);
  let n = Wr(t, "text", 3, ""), r = Wr(t, "classes", 19, () => ({}));
  const s = { h1: "h1", h2: "h2", h3: "h3", li: "li", "li-num": "li" };
  let i = /* @__PURE__ */ Hl(() => Fu(n()));
  var o = ct(), f = et(o);
  Mt(f, 17, () => l(i), It, (u, a) => {
    var c = ct(), v = et(c);
    {
      var g = (d) => {
        var m = Wu();
        E(d, m);
      }, k = (d) => {
        var m = Ku(), M = N(m), P = pe(M, !0);
        ae(() => {
          je(m, 1, xn(r().pre)), ue(P, l(a).text);
        }), E(d, m);
      }, w = (d) => {
        ar(d, {
          get spans() {
            return l(a).spans;
          },
          get classes() {
            return r();
          }
        });
      }, x = (d) => {
        var m = ct(), M = et(m);
        vu(M, () => s[l(a).type], !1, (P, L) => {
          mu(P, () => ({ class: r()[l(a).type] })), ar(L, {
            get spans() {
              return l(a).spans;
            },
            get classes() {
              return r();
            }
          });
        }), E(d, m);
      };
      K(v, (d) => {
        l(a).type === "break" ? d(g) : l(a).type === "pre" ? d(k, 1) : l(a).type === "line" ? d(w, 2) : d(x, -1);
      });
    }
    E(u, c);
  }), E(e, o), es();
}
const Xu = {
  pre: "bg-gray-100 dark:bg-gray-900 rounded-md p-3 my-2 overflow-x-auto text-xs font-mono",
  code: "bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded text-xs font-mono",
  link: "text-indigo-600 dark:text-indigo-400 underline hover:text-indigo-800",
  h1: "text-xl font-bold mt-3 mb-1",
  h2: "text-lg font-semibold mt-3 mb-1",
  h3: "text-base font-semibold mt-3 mb-1",
  li: "ml-4 list-disc",
  "li-num": "ml-4 list-decimal"
};
var Zu = /* @__PURE__ */ D('<button><span class="settings-assistant-emoji svelte-beco3k"> </span> <span class="settings-assistant-name svelte-beco3k"> </span></button>'), Qu = /* @__PURE__ */ D('<div class="settings-assistant-grid svelte-beco3k"></div>'), $u = /* @__PURE__ */ D('<p class="settings-section-desc svelte-beco3k">Loading assistants…</p>'), ec = /* @__PURE__ */ D('<div class="settings-history-item svelte-beco3k"><div class="settings-history-body svelte-beco3k"><div class="settings-history-title svelte-beco3k"> </div> <div class="settings-history-meta svelte-beco3k"> </div></div> <button class="settings-history-delete svelte-beco3k" title="Delete"><svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" class="svelte-beco3k"><path d="M3 4h10M6 4V3h4v1M5 4v8h6V4H5z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" class="svelte-beco3k"></path></svg></button></div>'), tc = /* @__PURE__ */ D('<div class="settings-history-list svelte-beco3k"></div>'), nc = /* @__PURE__ */ D('<p class="settings-section-desc svelte-beco3k"> </p>'), rc = /* @__PURE__ */ D('<section class="settings-section svelte-beco3k"><h2 class="settings-section-title svelte-beco3k">Conversation history</h2> <!> <button class="settings-danger-btn svelte-beco3k"><!></button></section>'), sc = /* @__PURE__ */ D(`<div class="settings-page svelte-beco3k"><h1 class="settings-title svelte-beco3k">AI Assistant — Settings</h1> <p class="settings-page-desc svelte-beco3k"> </p> <section class="settings-section svelte-beco3k"><h2 class="settings-section-title svelte-beco3k">Default assistant</h2> <p class="settings-section-desc svelte-beco3k">Which persona opens when you start a new conversation.</p> <!></section> <section class="settings-section svelte-beco3k"><h2 class="settings-section-title svelte-beco3k">Preferences</h2> <div class="settings-toggle svelte-beco3k"><div class="settings-toggle-info svelte-beco3k"><span class="settings-toggle-label svelte-beco3k">Show suggestion chips</span> <span class="settings-toggle-desc svelte-beco3k">Display quick-reply suggestions after each response.</span></div> <button role="switch" aria-label="Show suggestion chips"></button></div> <div class="settings-toggle svelte-beco3k"><div class="settings-toggle-info svelte-beco3k"><span class="settings-toggle-label svelte-beco3k">Share page context</span> <span class="settings-toggle-desc svelte-beco3k">Send the current page you're viewing as context to the assistant.</span></div> <button role="switch" aria-label="Share page context"></button></div></section> <!> <section class="settings-section svelte-beco3k"><h2 class="settings-section-title svelte-beco3k">About</h2> <div class="settings-about-row svelte-beco3k"><span class="settings-about-label svelte-beco3k">Extension version</span> <span class="settings-about-value svelte-beco3k">1.0.1</span></div> <div class="settings-about-row svelte-beco3k"><span class="settings-about-label svelte-beco3k">API status</span> <span><!></span></div> <button class="settings-link-btn svelte-beco3k">Check again</button></section></div>`), ic = /* @__PURE__ */ D('<div class="chat-toolbar svelte-beco3k"><button class="toolbar-btn svelte-beco3k" title="New conversation"><svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="svelte-beco3k"><path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="svelte-beco3k"></path></svg> <span class="svelte-beco3k">New chat</span></button> <button title="Conversation history"><svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" class="svelte-beco3k"><circle cx="10" cy="10" r="7.5" stroke="currentColor" stroke-width="1.5" class="svelte-beco3k"></circle><path d="M10 6.5V10l2.5 2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" class="svelte-beco3k"></path></svg> <span class="svelte-beco3k">History</span></button></div>'), oc = /* @__PURE__ */ D('<div class="focus-chip svelte-beco3k"><span class="focus-chip-label svelte-beco3k"> </span> <button class="focus-chip-btn svelte-beco3k" title="Explain current selection">Explain this</button></div>'), ac = /* @__PURE__ */ D('<button><span class="text-lg svelte-beco3k"> </span> <span class="text-sm font-medium svelte-beco3k"> </span></button>'), lc = /* @__PURE__ */ D('<div class="assistant-selector svelte-beco3k"></div>'), fc = /* @__PURE__ */ D('<div class="history-loading svelte-beco3k">Loading conversations…</div>'), uc = /* @__PURE__ */ D('<div class="history-empty svelte-beco3k">No past conversations yet. Start chatting!</div>'), cc = /* @__PURE__ */ D('<div class="history-item svelte-beco3k" role="button" tabindex="0"><div class="history-item-body svelte-beco3k"><div class="history-title svelte-beco3k"> </div> <div class="history-meta svelte-beco3k"> </div></div> <button class="history-delete svelte-beco3k" title="Delete"><svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" class="svelte-beco3k"><path d="M3 4h10M6 4V3h4v1M5 4v8h6V4H5z" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" class="svelte-beco3k"></path></svg></button></div>'), dc = /* @__PURE__ */ D('<div class="history-panel svelte-beco3k"><!></div>'), vc = /* @__PURE__ */ D(`<p class="svelte-beco3k">Welcome back! I'm your AI assistant. Ask me anything about this realm — governance, proposals, codices, or general questions.</p>`), pc = /* @__PURE__ */ D(`<p class="svelte-beco3k">Hello! I'm the realm's AI assistant. Feel free to ask me about this realm, its governance structure, or anything you'd like to know.</p>`), hc = /* @__PURE__ */ D('<div class="welcome-message svelte-beco3k"><div class="assistant-content markdown-content svelte-beco3k"><!></div></div>'), Xi = /* @__PURE__ */ os('<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" class="svelte-beco3k"><path d="M3 8l3.5 3.5L13 4.5" stroke="#4f46e5" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" class="svelte-beco3k"></path></svg>'), Zi = /* @__PURE__ */ os('<svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" class="svelte-beco3k"><rect x="5" y="5" width="9" height="9" rx="1.5" stroke="currentColor" stroke-width="1.3" class="svelte-beco3k"></rect><path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" class="svelte-beco3k"></path></svg>'), gc = /* @__PURE__ */ D('<div class="message-row user-row svelte-beco3k"><div class="user-message-wrap svelte-beco3k"><button class="copy-btn svelte-beco3k" title="Copy"><!></button> <div class="bubble user-bubble svelte-beco3k"> </div></div></div>'), _c = /* @__PURE__ */ D('<details class="thinking-block svelte-beco3k"><summary class="svelte-beco3k">Reasoning</summary> <div class="thinking-text svelte-beco3k"> </div></details>'), bc = /* @__PURE__ */ D('<div class="message-row assistant-row svelte-beco3k"><div class="assistant-message-wrap svelte-beco3k"><div class="assistant-content markdown-content svelte-beco3k"><!> <!></div> <button class="copy-btn copy-btn--assistant svelte-beco3k" title="Copy"><!></button></div></div>'), wc = /* @__PURE__ */ D('<p class="explain-wait svelte-beco3k">Analyzing codex… if the GPU was idle, the backend may need up to 5 minutes to start.</p>'), kc = /* @__PURE__ */ D('<p class="explain-wait svelte-beco3k">Awakening the AI assistant. This may take a few minutes.</p>'), mc = /* @__PURE__ */ D('<p class="stream-status svelte-beco3k"> </p>'), xc = /* @__PURE__ */ D('<div class="typing-animation svelte-beco3k"><span class="svelte-beco3k"></span> <span class="svelte-beco3k"></span> <span class="svelte-beco3k"></span></div>'), yc = /* @__PURE__ */ D('<div class="message-row assistant-row svelte-beco3k"><div class="assistant-content svelte-beco3k"><!> <!> <!></div></div>'), Ec = /* @__PURE__ */ D('<div class="error-banner svelte-beco3k"><span class="svelte-beco3k"> </span> <button class="error-dismiss svelte-beco3k" title="Dismiss">&times;</button></div>'), Sc = /* @__PURE__ */ D("<!> <!> <!>", 1), Tc = /* @__PURE__ */ D('<span class="suggestion-loading svelte-beco3k">Loading suggestions...</span>'), Ac = /* @__PURE__ */ D('<button class="suggestion-chip svelte-beco3k"> </button>'), Cc = /* @__PURE__ */ D('<div class="suggestions svelte-beco3k"><!></div>'), Ic = /* @__PURE__ */ os('<svg class="animate-spin h-5 w-5 svelte-beco3k" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25 svelte-beco3k" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75 svelte-beco3k" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg>'), Mc = /* @__PURE__ */ os('<svg class="h-5 w-5 svelte-beco3k" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" class="svelte-beco3k"></path></svg>'), Pc = /* @__PURE__ */ D('<div><!> <!> <!> <!> <div class="messages-area svelte-beco3k"><!></div> <div class="input-section svelte-beco3k"><!> <div class="input-row svelte-beco3k"><textarea class="chat-input svelte-beco3k" placeholder="Type a message..." rows="1"></textarea> <button class="send-btn svelte-beco3k" title="Send message (Enter)"><!></button></div> <p class="ai-notice svelte-beco3k"> </p></div></div>');
const Lc = {
  hash: "svelte-beco3k",
  code: `.llm-chat-root.svelte-beco3k {display:flex;flex-direction:column;
		/* Full-page: height via inline style + visualViewport. Sidebar: fill host panel. */max-height:100%;min-height:300px;overflow:hidden;background:transparent;
		/* Prevent the component itself from scrolling — only messages-area scrolls */overscroll-behavior:none;
		/* Flush to the top of the sidebar panel — no stray gap */margin-top:0;padding-top:0;}.llm-chat-root.sidebar-panel.svelte-beco3k {height:100%;min-height:0;flex:1;}

	/* Top toolbar */.chat-toolbar.svelte-beco3k {display:flex;gap:6px;padding:6px 14px;border-bottom:1px solid #e5e7eb;flex-shrink:0;}.toolbar-btn.svelte-beco3k {display:flex;align-items:center;gap:5px;padding:5px 10px;border-radius:8px;border:1px solid #e5e7eb;background:#f9fafb;color:#4b5563;font-size:13px;cursor:pointer;transition:all 0.15s ease;}.toolbar-btn.svelte-beco3k svg:where(.svelte-beco3k) {width:15px;height:15px;flex-shrink:0;}.toolbar-btn.svelte-beco3k:hover {background:#eef2ff;border-color:#c7d2fe;color:#4338ca;}.toolbar-btn.active.svelte-beco3k {background:#eef2ff;border-color:#6366f1;color:#4338ca;}

	/* History panel */.history-panel.svelte-beco3k {flex:1;min-height:0;overflow-y:auto;padding:8px 14px;display:flex;flex-direction:column;gap:4px;}.history-loading.svelte-beco3k,
	.history-empty.svelte-beco3k {padding:24px 0;text-align:center;color:#9ca3af;font-size:13px;}.history-item.svelte-beco3k {display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:10px;border:1px solid #f3f4f6;background:#fafafa;cursor:pointer;transition:background 0.12s ease, border-color 0.12s ease;}.history-item.svelte-beco3k:hover {background:#eef2ff;border-color:#c7d2fe;}.history-item-body.svelte-beco3k {flex:1;min-width:0;}.history-title.svelte-beco3k {font-size:13px;font-weight:500;color:#1f2937;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.history-meta.svelte-beco3k {font-size:11px;color:#9ca3af;margin-top:2px;}.history-delete.svelte-beco3k {flex-shrink:0;display:flex;align-items:center;justify-content:center;width:26px;height:26px;border:none;background:transparent;color:#d1d5db;cursor:pointer;border-radius:6px;padding:4px;transition:color 0.15s ease, background 0.15s ease;}.history-delete.svelte-beco3k svg:where(.svelte-beco3k) {width:14px;height:14px;}.history-delete.svelte-beco3k:hover {color:#ef4444;background:#fef2f2;}

	/* Document focus chip */.focus-chip.svelte-beco3k {display:flex;align-items:center;gap:8px;padding:8px 14px;border-bottom:1px solid #e5e7eb;background:#f8fafc;flex-shrink:0;}.focus-chip-label.svelte-beco3k {flex:1;min-width:0;font-size:12px;color:#4b5563;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.focus-chip-btn.svelte-beco3k {flex-shrink:0;padding:4px 10px;font-size:12px;font-weight:500;border-radius:9999px;border:1px solid #c7d2fe;background:#eef2ff;color:#4338ca;cursor:pointer;}.focus-chip-btn.svelte-beco3k:hover {background:#e0e7ff;}

	/* Assistant selector */.assistant-selector.svelte-beco3k {display:flex;gap:8px;padding:10px 0;border-bottom:1px solid #e5e7eb;flex-shrink:0;overflow-x:auto;}.assistant-btn.svelte-beco3k {display:flex;align-items:center;gap:6px;padding:6px 12px;border-radius:8px;border:1px solid #e5e7eb;background:#fff;cursor:pointer;transition:all 0.15s ease;white-space:nowrap;}.assistant-btn.svelte-beco3k:hover {background:#f3f4f6;border-color:#d1d5db;}.assistant-btn.active.svelte-beco3k {border-color:#6366f1;background:#eef2ff;color:#4338ca;}

	/* Messages area */.messages-area.svelte-beco3k {flex:1;min-height:0;overflow-y:auto;padding:8px 14px 16px;background:transparent;display:flex;flex-direction:column;gap:16px;}

	/* Welcome message */.welcome-message.svelte-beco3k {display:flex;align-items:flex-start;gap:12px;margin-top:4px;}

	/* Message rows */.message-row.svelte-beco3k {display:flex;gap:10px;max-width:100%;}.user-row.svelte-beco3k {justify-content:flex-end;}.assistant-row.svelte-beco3k {justify-content:flex-start;align-items:flex-start;}

	/* Avatar */.avatar.svelte-beco3k {flex-shrink:0;width:40px;height:40px;border-radius:50%;background:#fff;border:2px solid #e5e7eb;display:flex;align-items:center;justify-content:center;font-size:20px;box-shadow:0 1px 3px rgba(0, 0, 0, 0.08);}.avatar.small.svelte-beco3k {width:32px;height:32px;font-size:16px;}

	/* User message wrapper (bubble + copy) */.user-message-wrap.svelte-beco3k {display:flex;align-items:flex-end;gap:6px;max-width:80%;}

	/* Assistant message wrapper (content + copy) */.assistant-message-wrap.svelte-beco3k {display:flex;flex-direction:column;flex:1;min-width:0;gap:4px;}

	/* Copy button */.copy-btn.svelte-beco3k {flex-shrink:0;display:flex;align-items:center;justify-content:center;width:26px;height:26px;border:none;background:transparent;color:#9ca3af;cursor:pointer;border-radius:6px;padding:4px;transition:color 0.15s ease, background 0.15s ease;}.copy-btn.svelte-beco3k:hover {color:#4f46e5;background:#eef2ff;}.copy-btn.svelte-beco3k svg:where(.svelte-beco3k) {width:14px;height:14px;}.copy-btn--assistant.svelte-beco3k {align-self:flex-start;margin-left:2px;}

	/* Bubbles */.bubble.svelte-beco3k {padding:10px 14px;border-radius:16px;line-height:1.5;font-size:14px;word-wrap:break-word;overflow-wrap:break-word;}.user-bubble.svelte-beco3k {background:#4f46e5;color:#fff;border-bottom-right-radius:4px;box-shadow:0 1px 3px rgba(79, 70, 229, 0.3);white-space:pre-wrap;}

	/* Assistant content — no bubble, full width */.assistant-content.svelte-beco3k {flex:1;min-width:0;line-height:1.6;font-size:14px;color:#1f2937;word-wrap:break-word;overflow-wrap:break-word;padding:2px 0;}

	/* Markdown content inside assistant messages */.markdown-content.svelte-beco3k h1,
	.markdown-content.svelte-beco3k h2,
	.markdown-content.svelte-beco3k h3 {margin-top:12px;margin-bottom:4px;font-weight:600;}.markdown-content.svelte-beco3k h1 {font-size:1.125rem;}.markdown-content.svelte-beco3k h2 {font-size:1rem;}.markdown-content.svelte-beco3k h3 {font-size:0.9375rem;}.markdown-content.svelte-beco3k li {margin-left:16px;margin-bottom:2px;}.markdown-content.svelte-beco3k pre {margin:8px 0;border-radius:6px;}.markdown-content.svelte-beco3k strong {font-weight:600;}.markdown-content.svelte-beco3k a {color:#4f46e5;text-decoration:underline;}

	/* Error banner */.error-banner.svelte-beco3k {display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:13px;}.error-dismiss.svelte-beco3k {background:none;border:none;font-size:18px;cursor:pointer;color:#991b1b;padding:0 4px;line-height:1;opacity:0.7;}.error-dismiss.svelte-beco3k:hover {opacity:1;}.explain-wait.svelte-beco3k {margin:0 0 6px;font-size:12px;color:#6b7280;}.stream-status.svelte-beco3k {margin:0;font-size:13px;color:#4b5563;font-style:italic;
		animation: svelte-beco3k-status-pulse 1.6s ease-in-out infinite;}

	@keyframes svelte-beco3k-status-pulse {
		0%, 100% { opacity: 0.55; }
		50% { opacity: 1; }
	}.thinking-block.svelte-beco3k {margin:0 0 10px;padding:8px 10px;border-radius:8px;background:#f5f3ff;border:1px solid #ddd6fe;font-size:12px;}.thinking-block.svelte-beco3k summary:where(.svelte-beco3k) {cursor:pointer;font-weight:600;color:#6d28d9;user-select:none;list-style:none;}.thinking-block.svelte-beco3k summary:where(.svelte-beco3k)::-webkit-details-marker {display:none;}.thinking-block.svelte-beco3k summary:where(.svelte-beco3k)::before {content:'▸ ';display:inline-block;transition:transform 0.15s ease;}.thinking-block[open].svelte-beco3k summary:where(.svelte-beco3k)::before {transform:rotate(90deg);}.thinking-text.svelte-beco3k {margin-top:8px;color:#4c1d95;line-height:1.5;white-space:pre-wrap;word-break:break-word;max-height:240px;overflow-y:auto;}

	/* Typing animation */.typing-animation.svelte-beco3k {display:flex;align-items:center;gap:4px;padding:4px 0;}.typing-animation.svelte-beco3k span:where(.svelte-beco3k) {width:7px;height:7px;background-color:#9ca3af;border-radius:50%;
		animation: svelte-beco3k-typing 1.4s infinite ease-in-out;}.typing-animation.svelte-beco3k span:where(.svelte-beco3k):nth-child(1) {animation-delay:0s;}.typing-animation.svelte-beco3k span:where(.svelte-beco3k):nth-child(2) {animation-delay:0.2s;}.typing-animation.svelte-beco3k span:where(.svelte-beco3k):nth-child(3) {animation-delay:0.4s;}

	@keyframes svelte-beco3k-typing {
		0%, 60%, 100% {
			transform: translateY(0);
			opacity: 0.4;
		}
		30% {
			transform: translateY(-6px);
			opacity: 1;
		}
	}

	/* Input section */.input-section.svelte-beco3k {flex-shrink:0;padding:10px 14px;padding-bottom:max(10px, env(safe-area-inset-bottom, 0px));border-top:1px solid #e5e7eb;background:#fff;}.suggestions.svelte-beco3k {display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;justify-content:center;}.suggestion-loading.svelte-beco3k {font-size:12px;color:#9ca3af;}.suggestion-chip.svelte-beco3k {padding:5px 12px;font-size:12px;border-radius:16px;border:1px solid #e5e7eb;background:#f9fafb;color:#4b5563;cursor:pointer;transition:all 0.15s ease;white-space:nowrap;}.suggestion-chip.svelte-beco3k:hover {background:#eef2ff;border-color:#c7d2fe;color:#4338ca;}.input-row.svelte-beco3k {display:flex;gap:8px;align-items:flex-end;}.ai-notice.svelte-beco3k {margin:6px 0 0;font-size:0.75rem;line-height:1.3;color:#6b7280;text-align:center;}.chat-input.svelte-beco3k {flex:1;resize:none;padding:10px 14px;border-radius:12px;border:1px solid #d1d5db;font-size:16px; /* 16px prevents iOS auto-zoom on focus */line-height:1.4;min-height:42px;max-height:120px;overflow-y:auto;transition:border-color 0.15s ease, box-shadow 0.15s ease;outline:none;touch-action:manipulation;}.chat-input.svelte-beco3k:focus {border-color:#6366f1;box-shadow:0 0 0 3px rgba(99, 102, 241, 0.1);}.chat-input.svelte-beco3k::placeholder {color:#9ca3af;}.send-btn.svelte-beco3k {display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:12px;border:none;background:#4f46e5;color:#fff;cursor:pointer;transition:background 0.15s ease, opacity 0.15s ease;flex-shrink:0;}.send-btn.svelte-beco3k:hover:not(:disabled) {background:#4338ca;}.send-btn.svelte-beco3k:disabled {opacity:0.4;cursor:not-allowed;}

	/* ══════════════════════ Settings page ══════════════════════ */.settings-page.svelte-beco3k {max-width:none;width:100%;margin:0;padding:36px 0 60px;font-family:inherit;color:#111;}.settings-title.svelte-beco3k {font-size:1.35rem;font-weight:700;margin:0 0 8px;color:#111;}.settings-page-desc.svelte-beco3k {font-size:0.9rem;color:#6b7280;margin:0 0 32px;line-height:1.45;}.settings-section.svelte-beco3k {background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:20px 22px;margin-bottom:18px;display:flex;flex-direction:column;gap:14px;}.settings-section-title.svelte-beco3k {font-size:0.85rem;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#6b7280;margin:0;}.settings-section-desc.svelte-beco3k {font-size:0.875rem;color:#6b7280;margin:-8px 0 0;}

	/* Default assistant grid */.settings-assistant-grid.svelte-beco3k {display:flex;flex-wrap:wrap;gap:10px;}.settings-assistant-btn.svelte-beco3k {display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 16px;border:1.5px solid #e5e7eb;border-radius:10px;background:#f9fafb;cursor:pointer;transition:border-color 0.15s, background 0.15s;min-width:80px;}.settings-assistant-btn.selected.svelte-beco3k {border-color:#4f46e5;background:#eef2ff;}.settings-assistant-emoji.svelte-beco3k {font-size:1.5rem;}.settings-assistant-name.svelte-beco3k {font-size:0.8rem;font-weight:500;color:#374151;}

	/* Toggle rows */.settings-toggle.svelte-beco3k {display:flex;align-items:center;justify-content:space-between;gap:16px;cursor:pointer;}.settings-toggle-info.svelte-beco3k {display:flex;flex-direction:column;gap:2px;}.settings-toggle-label.svelte-beco3k {font-size:0.9rem;font-weight:500;color:#111;}.settings-toggle-desc.svelte-beco3k {font-size:0.8rem;color:#6b7280;}.settings-switch.svelte-beco3k {flex-shrink:0;width:40px;height:22px;border-radius:11px;background:#d1d5db;border:none;position:relative;cursor:pointer;transition:background 0.2s;outline:none;padding:0;}.settings-switch.svelte-beco3k::after {content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.2);transition:transform 0.2s;}.settings-switch.on.svelte-beco3k {background:#4f46e5;}.settings-switch.on.svelte-beco3k::after {transform:translateX(18px);}

	/* History list */.settings-history-list.svelte-beco3k {display:flex;flex-direction:column;gap:6px;max-height:260px;overflow-y:auto;border:1px solid #e5e7eb;border-radius:8px;padding:6px;}.settings-history-item.svelte-beco3k {display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:7px;background:#f9fafb;}.settings-history-body.svelte-beco3k {flex:1;min-width:0;}.settings-history-title.svelte-beco3k {font-size:0.875rem;font-weight:500;color:#111;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.settings-history-meta.svelte-beco3k {font-size:0.75rem;color:#9ca3af;margin-top:2px;}.settings-history-delete.svelte-beco3k {flex-shrink:0;width:28px;height:28px;border:none;background:transparent;cursor:pointer;border-radius:6px;color:#9ca3af;display:flex;align-items:center;justify-content:center;transition:background 0.15s, color 0.15s;}.settings-history-delete.svelte-beco3k:hover {background:#fee2e2;color:#dc2626;}.settings-danger-btn.svelte-beco3k {align-self:flex-start;padding:7px 14px;border:1.5px solid #fca5a5;border-radius:8px;background:#fff;color:#dc2626;font-size:0.85rem;font-weight:500;cursor:pointer;transition:background 0.15s;}.settings-danger-btn.svelte-beco3k:hover:not(:disabled) {background:#fee2e2;}.settings-danger-btn.svelte-beco3k:disabled {opacity:0.5;cursor:not-allowed;}

	/* About */.settings-about-row.svelte-beco3k {display:flex;justify-content:space-between;align-items:center;font-size:0.875rem;}.settings-about-label.svelte-beco3k {color:#6b7280;}.settings-about-value.svelte-beco3k {font-weight:500;color:#111;}.settings-api-status.svelte-beco3k {font-size:0.85rem;font-weight:500;}.settings-api-status.online.svelte-beco3k {color:#16a34a;}.settings-api-status.offline.svelte-beco3k {color:#dc2626;}.settings-api-status.unknown.svelte-beco3k {color:#9ca3af;}.settings-link-btn.svelte-beco3k {align-self:flex-start;padding:6px 12px;border:1px solid #e5e7eb;border-radius:7px;background:#f9fafb;color:#4f46e5;font-size:0.8rem;cursor:pointer;transition:background 0.15s;}.settings-link-btn.svelte-beco3k:hover {background:#eef2ff;}`
};
function Nc(e, t) {
  $r(t, !0), pu(e, Lc), tr(() => {
    const p = t.ctx?.locale;
    if (!p?.subscribe) {
      Ki("en");
      return;
    }
    return p.subscribe((_) => void Ki(_ || "en"));
  });
  function n() {
    const p = t.ctx.config?.network;
    if (p && p !== "ic") return p;
    const _ = globalThis.__CANISTER_IDS;
    return _?.network && _.network !== "ic" ? _.network : window.location.hostname.includes("icp0.io") ? "test" : "staging";
  }
  let r = /* @__PURE__ */ H(He([])), s = /* @__PURE__ */ H(""), i = /* @__PURE__ */ H(!1), o = /* @__PURE__ */ H(""), f = /* @__PURE__ */ H(!1), u = /* @__PURE__ */ H(He(typeof sessionStorage < "u" && sessionStorage.getItem("llm-chat-backend-awake") === "1")), a = /* @__PURE__ */ H(""), c = /* @__PURE__ */ H(void 0), v = /* @__PURE__ */ H(He([])), g = /* @__PURE__ */ H(!1), k = /* @__PURE__ */ H(void 0), w = /* @__PURE__ */ H(He([])), x = /* @__PURE__ */ H(null), d = /* @__PURE__ */ H(!1), m = /* @__PURE__ */ H(null), M = /* @__PURE__ */ H(void 0), P = /* @__PURE__ */ H("100%"), L = /* @__PURE__ */ H(null), C = /* @__PURE__ */ H(!1), S = /* @__PURE__ */ H(null), Y = /* @__PURE__ */ H(0), re, ee, ce = /* @__PURE__ */ H(null), G = /* @__PURE__ */ H(He([])), rt = /* @__PURE__ */ H(!1), un = /* @__PURE__ */ H(!1);
  const jn = "https://geister-api.realmsgos.dev/", ka = 36e4;
  let ma = `${jn}api/ask`, xa = `${jn}suggestions`, ya = `${jn}api/personas/assistants`, Hn = `${jn}api/conversations`;
  function Ea(p) {
    if (!p) return null;
    const _ = p.match(/^realms:\/\/codex_viewer\/codex\/([^?]+)/);
    if (!_) return null;
    try {
      return decodeURIComponent(_[1]);
    } catch {
      return _[1];
    }
  }
  function vi(p) {
    if (!p) return null;
    const _ = p.match(/^realms:\/\/voting\/proposal\/([^?#]+)/);
    if (!_) return null;
    try {
      return decodeURIComponent(_[1]);
    } catch {
      return _[1];
    }
  }
  function Sa(p) {
    !p || p.id === l(Y) || (b(Y, p.id, !0), b(s, p.message, !0), b(C, !0), p.autoSend ? setTimeout(() => void vn(), 150) : kn().then(ds));
  }
  function Ta() {
    if (vi(l(S)?.uri)) {
      t.ctx.host?.dispatch?.({
        type: "assistant.prompt",
        message: "Explain this proposal — its purpose, governance impact, and the main code or policy changes.",
        autoSend: !0
      });
      return;
    }
    t.ctx.host?.dispatch?.({ type: "assistant.prompt", autoSend: !0 });
  }
  function Aa() {
    re = t.ctx.host?.pendingPrompt?.subscribe?.(Sa), ee = t.ctx.host?.focus?.subscribe?.((p) => {
      b(S, p, !0);
    });
  }
  function pi(p, _) {
    if (_ === 503 && p instanceof Error && p.message) {
      const y = p.message.toLowerCase();
      return y.includes("pod") || y.includes("llm backend") || y.includes("ollama") || y.includes("waking up") || y.includes("still starting") ? "The AI assistant is still waking up. Please try again in a few minutes." : p.message;
    }
    return _ === 502 || _ === 530 ? "The AI backend is temporarily offline. Please try again in a few minutes." : _ === 504 || _ === 524 ? "The request timed out before the server could respond. Please try again." : _ && _ >= 500 ? "Server error. Please try again later." : p instanceof DOMException && p.name === "TimeoutError" || p instanceof Error && p.name === "AbortError" ? "The request timed out before the server could respond. Please try again." : p instanceof TypeError || p instanceof Error && p.message.includes("fetch") ? "Could not reach the AI service. Check your network or try again shortly." : p instanceof Error && p.message.includes("HTTP error") ? pi(p, Number(p.message.match(/Status:\s*(\d+)/)?.[1])) : "Failed to get a response. Please try again.";
  }
  function Ca(p) {
    const _ = p.toLowerCase();
    return _.includes("llm backend") || _.includes("cannot reach ollama") || _.includes("ollama at");
  }
  function Fn() {
    b(u, !0);
    try {
      sessionStorage.setItem("llm-chat-backend-awake", "1");
    } catch {
    }
  }
  function hi() {
    b(u, !1);
    try {
      sessionStorage.removeItem("llm-chat-backend-awake");
    } catch {
    }
  }
  function Ia(p) {
    const _ = p.toLowerCase();
    return _.includes("waking up") || _.includes("still starting");
  }
  function as() {
    b(o, ""), b(f, !1);
  }
  function Sr(p, _) {
    p.trim() && (b(f, !0), b(o, ""));
    const y = { text: p, isUser: !1, ..._.trim() ? { thinking: _ } : {} }, T = l(r)[l(r).length - 1];
    !T || T.isUser ? b(r, [...l(r), y], !0) : b(r, l(r).map((j, xe) => xe === l(r).length - 1 ? { ...j, ...y } : j), !0), kn().then(us);
  }
  function Ma(p, _) {
    const y = typeof p.type == "string" ? p.type : p.text ? "text" : "", T = typeof p.text == "string" ? p.text : "";
    if (y === "status" && T) {
      Fn(), b(o, T, !0);
      return;
    }
    if (y === "thinking" && T) {
      Fn(), _.thinking += T, Sr(_.text, _.thinking);
      return;
    }
    T && (Fn(), _.text += T, Sr(_.text, _.thinking));
  }
  let Un = "", yt = "", gi, _i, Et = /* @__PURE__ */ H(!1);
  const cn = !!t.ctx.sidebarPanel, bi = "llm_chat_prefs";
  function Pa() {
    try {
      return JSON.parse(localStorage.getItem(bi) || "{}");
    } catch {
      return {};
    }
  }
  function La(p) {
    try {
      localStorage.setItem(bi, JSON.stringify(p));
    } catch {
    }
  }
  const ls = Pa();
  let dn = /* @__PURE__ */ H(He(ls.defaultAssistant || "")), qt = /* @__PURE__ */ H(ls.showSuggestions !== !1), Vn = /* @__PURE__ */ H(ls.sharePageContext !== !1);
  tr(() => {
    La({
      defaultAssistant: l(dn),
      showSuggestions: l(qt),
      sharePageContext: l(Vn)
    });
  });
  let qn = /* @__PURE__ */ H("unknown"), Tr = /* @__PURE__ */ H(!1), fs = /* @__PURE__ */ H(!1);
  async function wi() {
    try {
      const p = await fetch(`${jn}api/personas/assistants`, { method: "HEAD", signal: AbortSignal.timeout(5e3) });
      b(qn, p.ok ? "online" : "offline", !0);
    } catch {
      b(qn, "offline");
    }
  }
  async function Na() {
    if (!(!yt || !l(Et))) {
      b(Tr, !0);
      try {
        await cs(), await Promise.all(l(G).map((p) => fetch(`${Hn}/${p.conversation_id}`, { method: "DELETE" }))), b(G, [], !0), b(r, [], !0), b(ce, null), b(fs, !0), setTimeout(
          () => {
            b(fs, !1);
          },
          2e3
        );
      } catch {
      } finally {
        b(Tr, !1);
      }
    }
  }
  Eu(async () => {
    const p = globalThis.__CANISTER_IDS?.realm_backend || "", _ = t.ctx.config?.canisterId || "";
    if (Un = p || _, gi = t.ctx.principal?.subscribe?.((y) => {
      yt = y || "";
    }), _i = t.ctx.isAuthenticated?.subscribe?.((y) => {
      b(Et, y, !0);
    }), !cn) {
      const y = window.visualViewport;
      if (y) {
        const T = () => {
          const j = l(M)?.getBoundingClientRect().top ?? y.offsetTop, xe = Math.max(Math.round(y.height - j), 200);
          b(P, `${xe}px`);
        };
        await kn(), T(), y.addEventListener("resize", T), y.addEventListener("scroll", T), window.addEventListener("resize", T), window.__chatVpCleanup = () => {
          y.removeEventListener("resize", T), y.removeEventListener("scroll", T), window.removeEventListener("resize", T);
        };
      }
    }
    if (Oa(), Aa(), await Ra(), l(dn) && l(w).length > 0) {
      const y = l(w).find((T) => T.id === l(dn));
      y && b(x, y, !0);
    }
    !l(C) && l(qt) && await Ar(), cn || (wi(), l(Et) && await cs());
  });
  function Oa() {
    try {
      const p = new URLSearchParams(window.location.search), _ = p.get("explain");
      if (!_) return;
      const [y, T] = _.split(":");
      if (y === "codex" && T)
        b(C, !0), t.ctx.backend.read("codex_status").then((j) => {
          if (j?.ok) {
            const xe = j.codex, Bt = xe?.id === T ? [xe.id, xe.version].filter(Boolean).join(" ") : `codex_${T}`, ye = `/extensions/codex_viewer/${T}`;
            b(L, T, !0), b(s, `Please explain this codex: [${Bt}](${ye})`), setTimeout(() => vn(), 300);
          }
        }).catch((j) => {
          console.error("Failed to fetch codex for explanation:", j), b(C, !1);
        });
      else if (y === "financial_statements") {
        b(C, !0);
        const j = p.get("context") || "";
        b(s, `Please explain the following financial statements of this realm in plain language. Highlight key insights, any concerns, and the overall financial health:

${j}`), setTimeout(() => vn(), 300);
      }
    } catch (p) {
      console.error("Error handling explain param:", p);
    }
  }
  tr(() => {
    l(r), kn().then(us);
  });
  function us() {
    l(c) && (l(c).scrollTop = l(c).scrollHeight);
  }
  async function Ra() {
    if (!l(d)) {
      b(d, !0);
      try {
        const p = await fetch(ya, {
          method: "GET",
          headers: { "Content-Type": "application/json" }
        });
        if (!p.ok) throw new Error(`HTTP ${p.status}`);
        const _ = await p.json();
        _.assistants && Array.isArray(_.assistants) && (b(w, _.assistants, !0), l(w).length > 0 && !l(x) && b(x, l(w)[0], !0));
      } catch (p) {
        console.error("Error fetching assistants:", p);
      } finally {
        b(d, !1);
      }
    }
  }
  async function Ar() {
    if (!l(g)) {
      b(g, !0);
      try {
        const p = new URLSearchParams({
          user_principal: yt || "",
          realm_principal: Un || "",
          persona: l(x)?.id || "ashoka"
        }), _ = await fetch(`${xa}?${p.toString()}`, {
          method: "GET",
          headers: { "Content-Type": "application/json" }
        });
        if (!_.ok) throw new Error(`HTTP ${_.status}`);
        const y = await _.json();
        y.suggestions && Array.isArray(y.suggestions) && b(v, y.suggestions, !0);
      } catch (p) {
        console.error("Error fetching suggestions:", p);
      } finally {
        b(g, !1);
      }
    }
  }
  async function vn() {
    if (!l(s).trim()) return;
    b(a, ""), b(
      r,
      [
        ...l(r),
        { text: l(s), isUser: !0 }
      ],
      !0
    );
    const p = l(s);
    b(s, ""), b(i, !0), as(), b(o, l(u) ? "Thinking…" : "", !0);
    try {
      await Ha();
      const _ = n(), y = {
        question: p,
        realm_principal: Un,
        user_principal: yt,
        stream: !0,
        verbosity: 1,
        persona: l(x)?.id || "ashoka",
        network: _,
        ...l(ce) ? { conversation_id: l(ce) } : {}
      };
      if (l(L))
        y.explain_codex_id = l(L), b(L, null);
      else {
        const be = Ea(l(S)?.uri);
        be && (y.explain_codex_id = be);
      }
      const T = vi(l(S)?.uri);
      T && (y.explain_proposal_id = T, y.page_context = {
        pathname: typeof window < "u" ? window.location.pathname : "",
        extensionId: "voting",
        title: l(S)?.label || "Proposal",
        proposalId: T
      }), l(S) && (y.focus = {
        uri: l(S).uri,
        label: l(S).label
      });
      const j = await fetch(ma, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream"
        },
        body: JSON.stringify(y),
        signal: AbortSignal.timeout(ka)
      });
      if (!j.ok) {
        let be = "";
        try {
          const De = await j.json();
          be = typeof De?.error == "string" ? De.error : "";
        } catch {
        }
        throw be ? Object.assign(new Error(be), { httpStatus: j.status }) : Object.assign(new Error(`HTTP error! Status: ${j.status}`), { httpStatus: j.status });
      }
      const xe = j.body?.getReader();
      if (!xe) throw new Error("Response body is not readable");
      const Bt = new TextDecoder(), ye = { text: "", thinking: "" };
      try {
        for (; ; ) {
          const { done: be, value: De } = await xe.read();
          if (be) break;
          const gn = Bt.decode(De, { stream: !0 }).split(`
`);
          for (const bt of gn)
            if (bt.startsWith("data: ")) {
              const Yt = bt.slice(6);
              if (Yt === "[DONE]") continue;
              try {
                Ma(JSON.parse(Yt), ye);
              } catch {
                ye.text += Yt, Sr(ye.text, ye.thinking);
              }
            } else bt.trim() && !bt.startsWith(":") && (ye.text += bt, Sr(ye.text, ye.thinking));
        }
      } finally {
        xe.releaseLock();
      }
      const St = ye.text, pn = ye.thinking;
      St.trim() ? Ca(St) ? (b(a, "The AI backend is temporarily offline. Please try again in a few minutes."), hi()) : St.trim() && Fn() : l(r).length > 0 && !l(r)[l(r).length - 1].isUser ? b(r, l(r).map((be, De) => De === l(r).length - 1 ? { ...be, text: "No response from LLM" } : be), !0) : b(
        r,
        [
          ...l(r),
          { text: "No response from LLM", isUser: !1 }
        ],
        !0
      ), b(i, !1), as(), b(C, !1), await Ar();
    } catch (_) {
      console.error("Error calling LLM:", _), b(a, pi(_, _?.httpStatus), !0), Ia(l(a)) && hi(), l(r).length > 0 && !l(r)[l(r).length - 1].isUser && b(r, l(r).slice(0, -1), !0);
    } finally {
      b(i, !1), as(), b(C, !1);
    }
  }
  function za() {
    b(a, "");
  }
  async function cs() {
    if (!(!yt || !l(Et))) {
      b(un, !0);
      try {
        const p = new URLSearchParams({
          user_principal: yt,
          realm_principal: Un
        }), _ = await fetch(`${Hn}?${p}`, { headers: { "Content-Type": "application/json" } });
        if (!_.ok) return;
        const y = await _.json();
        b(G, (y.conversations || []).sort((T, j) => new Date(j.updated_at).getTime() - new Date(T.updated_at).getTime()), !0);
      } catch {
      } finally {
        b(un, !1);
      }
    }
  }
  async function ki(p) {
    b(rt, !1), b(r, [], !0), b(ce, p.conversation_id, !0);
    const _ = l(w).find((y) => y.id === p.persona);
    _ && b(x, _, !0);
    try {
      const y = await fetch(`${Hn}/${p.conversation_id}/messages`, { headers: { "Content-Type": "application/json" } });
      if (!y.ok) return;
      const T = await y.json();
      b(r, Fa(T.messages || []), !0), l(r).some((j) => !j.isUser) && Fn(), await kn(), us();
    } catch {
    }
  }
  async function Da() {
    b(rt, !1), b(r, [], !0), b(ce, null), b(a, ""), b(v, [], !0), await Ar();
  }
  async function mi(p, _) {
    _.stopPropagation();
    try {
      await fetch(`${Hn}/${p}`, { method: "DELETE" }), b(G, l(G).filter((y) => y.conversation_id !== p), !0), l(ce) === p && (b(r, [], !0), b(ce, null));
    } catch {
    }
  }
  async function ja() {
    b(rt, !0), await cs();
  }
  function xi(p) {
    const _ = new Date(p), T = (/* @__PURE__ */ new Date()).getTime() - _.getTime(), j = Math.floor(T / 864e5);
    return j === 0 ? _.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : j === 1 ? "Yesterday" : j < 7 ? _.toLocaleDateString([], { weekday: "short" }) : _.toLocaleDateString([], { month: "short", day: "numeric" });
  }
  async function Ha() {
    if (!(l(ce) || !yt || !l(Et)))
      try {
        const p = await fetch(Hn, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_principal: yt,
            realm_principal: Un,
            persona: l(x)?.id || "ashoka"
          })
        });
        if (p.ok) {
          const _ = await p.json();
          b(ce, _.conversation_id || null, !0);
        }
      } catch {
      }
  }
  function yi(p, _) {
    const y = () => {
      b(m, _, !0), setTimeout(
        () => {
          b(m, null);
        },
        1500
      );
    }, T = () => {
      const j = document.createElement("textarea");
      j.value = p, j.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0", document.body.appendChild(j), j.focus(), j.select();
      try {
        document.execCommand("copy"), y();
      } catch {
      }
      document.body.removeChild(j);
    };
    navigator.clipboard ? navigator.clipboard.writeText(p).then(y).catch(T) : T();
  }
  function Fa(p) {
    const _ = [];
    for (const y of p) {
      if (!y || typeof y != "object") continue;
      const T = y;
      if (T.role && T.content != null) {
        _.push({ text: String(T.content), isUser: T.role === "user" });
        continue;
      }
      T.question != null && String(T.question).trim() && _.push({ text: String(T.question), isUser: !0 }), T.response != null && String(T.response).trim() && _.push({ text: String(T.response), isUser: !1 });
    }
    return _;
  }
  function ds() {
    if (l(k)) {
      l(k).style.height = "auto";
      const p = Math.max(40, Math.min(l(k).scrollHeight, 120));
      l(k).style.height = p + "px";
    }
  }
  function Ua(p) {
    p.key === "Enter" && !p.shiftKey && (p.preventDefault(), vn()), setTimeout(ds, 0);
  }
  function Va(p) {
    b(s, p, !0), vn();
  }
  function qa(p) {
    b(x, p, !0), b(r, [], !0), Ar();
  }
  tr(() => () => {
    gi?.(), _i?.(), re?.(), ee?.(), window.__chatVpCleanup?.();
  });
  var Ei = ct(), Ba = et(Ei);
  {
    var Ya = (p) => {
      var _ = sc(), y = z(N(_), 2), T = pe(y, !0), j = z(y, 2), xe = z(N(j), 4);
      {
        var Bt = (ne) => {
          var Ce = Qu();
          Mt(Ce, 21, () => l(w), It, (_n, I) => {
            var V = Zu(), $ = N(V), te = pe($, !0), se = z($, 2), de = pe(se, !0);
            ae(() => {
              je(V, 1, `settings-assistant-btn ${l(dn) === l(I).id || !l(dn) && l(w)[0].id === l(I).id ? "selected" : ""}`, "svelte-beco3k"), ue(te, l(I).emoji), ue(de, l(I).name);
            }), oe("click", V, () => b(dn, l(I).id, !0)), E(_n, V);
          }), E(ne, Ce);
        }, ye = (ne) => {
          var Ce = $u();
          E(ne, Ce);
        };
        K(xe, (ne) => {
          l(w).length > 0 ? ne(Bt) : ne(ye, -1);
        });
      }
      var St = z(j, 2), pn = z(N(St), 2), be = z(N(pn), 2), De = z(pn, 2), hn = z(N(De), 2), gn = z(St, 2);
      {
        var bt = (ne) => {
          var Ce = rc(), _n = z(N(Ce), 2);
          {
            var I = (O) => {
              var B = tc();
              Mt(B, 21, () => l(G), It, (he, Z) => {
                var Ie = ec(), st = N(Ie), wt = N(st), qe = pe(wt, !0), Je = z(wt, 2), ve = pe(Je), ge = z(st, 2);
                ae(
                  (_e) => {
                    ue(qe, l(Z).title), ue(ve, `${_e ?? ""} · ${l(Z).message_count ?? ""} message${l(Z).message_count === 1 ? "" : "s"}`);
                  },
                  [() => xi(l(Z).updated_at)]
                ), oe("click", ge, (_e) => mi(l(Z).conversation_id, _e)), E(he, Ie);
              }), E(O, B);
            }, V = (O) => {
              var B = nc(), he = pe(B, !0);
              ae(() => ue(he, l(un) ? "Loading…" : "No conversations yet.")), E(O, B);
            };
            K(_n, (O) => {
              l(G).length > 0 ? O(I) : O(V, -1);
            });
          }
          var $ = z(_n, 2), te = N($);
          {
            var se = (O) => {
              var B = Jt("✓ History cleared");
              E(O, B);
            }, de = (O) => {
              var B = Jt("Clearing…");
              E(O, B);
            }, J = (O) => {
              var B = Jt("Clear all history");
              E(O, B);
            };
            K(te, (O) => {
              l(fs) ? O(se) : l(Tr) ? O(de, 1) : O(J, -1);
            });
          }
          ae(() => $.disabled = l(Tr) || l(G).length === 0), oe("click", $, Na), E(ne, Ce);
        };
        K(gn, (ne) => {
          l(Et) && ne(bt);
        });
      }
      var Yt = z(gn, 2), Bn = z(N(Yt), 4), Cr = z(N(Bn), 2), Ir = N(Cr);
      {
        var Gt = (ne) => {
          var Ce = Jt("● Online");
          E(ne, Ce);
        }, Yn = (ne) => {
          var Ce = Jt("● Offline");
          E(ne, Ce);
        }, vs = (ne) => {
          var Ce = Jt("Checking…");
          E(ne, Ce);
        };
        K(Ir, (ne) => {
          l(qn) === "online" ? ne(Gt) : l(qn) === "offline" ? ne(Yn, 1) : ne(vs, -1);
        });
      }
      var ps = z(Bn, 2);
      ae(() => {
        ue(T, Au), je(be, 1, `settings-switch ${l(qt) ? "on" : ""}`, "svelte-beco3k"), jt(be, "aria-checked", l(qt)), je(hn, 1, `settings-switch ${l(Vn) ? "on" : ""}`, "svelte-beco3k"), jt(hn, "aria-checked", l(Vn)), je(Cr, 1, `settings-api-status ${l(qn) ?? ""}`, "svelte-beco3k");
      }), oe("click", be, () => b(qt, !l(qt))), oe("click", hn, () => b(Vn, !l(Vn))), oe("click", ps, wi), E(p, _);
    }, Ga = (p) => {
      var _ = Pc();
      let y;
      var T = N(_);
      {
        var j = (I) => {
          var V = ic(), $ = N(V), te = z($, 2);
          ae(() => je(te, 1, `toolbar-btn ${l(rt) ? "active" : ""}`, "svelte-beco3k")), oe("click", $, Da), oe("click", te, function(...se) {
            (l(rt) ? () => b(rt, !1) : ja)?.apply(this, se);
          }), E(I, V);
        };
        K(T, (I) => {
          l(Et) && I(j);
        });
      }
      var xe = z(T, 2);
      {
        var Bt = (I) => {
          var V = oc(), $ = N(V), te = pe($, !0), se = z($, 2);
          ae(() => {
            jt($, "title", l(S).uri), ue(te, l(S).label);
          }), oe("click", se, Ta), E(I, V);
        };
        K(xe, (I) => {
          cn && l(S)?.label && I(Bt);
        });
      }
      var ye = z(xe, 2);
      {
        var St = (I) => {
          var V = lc();
          Mt(V, 21, () => l(w), It, ($, te) => {
            var se = ac(), de = N(se), J = pe(de, !0), O = z(de, 2), B = pe(O, !0);
            ae(() => {
              je(se, 1, `assistant-btn ${l(x)?.id === l(te).id ? "active" : ""}`, "svelte-beco3k"), jt(se, "title", l(te).description), ue(J, l(te).emoji), ue(B, l(te).name);
            }), oe("click", se, () => qa(l(te))), E($, se);
          }), E(I, V);
        };
        K(ye, (I) => {
          l(w).length > 1 && I(St);
        });
      }
      var pn = z(ye, 2);
      {
        var be = (I) => {
          var V = dc(), $ = N(V);
          {
            var te = (J) => {
              var O = fc();
              E(J, O);
            }, se = (J) => {
              var O = uc();
              E(J, O);
            }, de = (J) => {
              var O = ct(), B = et(O);
              Mt(B, 17, () => l(G), It, (he, Z) => {
                var Ie = cc(), st = N(Ie), wt = N(st), qe = pe(wt, !0), Je = z(wt, 2), ve = pe(Je), ge = z(st, 2);
                ae(
                  (_e) => {
                    ue(qe, l(Z).title), ue(ve, `${_e ?? ""} · ${l(Z).message_count ?? ""} msg${l(Z).message_count === 1 ? "" : "s"}`);
                  },
                  [() => xi(l(Z).updated_at)]
                ), oe("click", Ie, () => ki(l(Z))), oe("keydown", Ie, (_e) => _e.key === "Enter" && ki(l(Z))), oe("click", ge, (_e) => mi(l(Z).conversation_id, _e)), E(he, Ie);
              }), E(J, O);
            };
            K($, (J) => {
              l(un) ? J(te) : l(G).length === 0 ? J(se, 1) : J(de, -1);
            });
          }
          E(I, V);
        };
        K(pn, (I) => {
          l(rt) && I(be);
        });
      }
      var De = z(pn, 2), hn = N(De);
      {
        var gn = (I) => {
          var V = hc(), $ = N(V), te = N($);
          {
            var se = (J) => {
              var O = vc();
              E(J, O);
            }, de = (J) => {
              var O = pc();
              E(J, O);
            };
            K(te, (J) => {
              l(Et) ? J(se) : J(de, -1);
            });
          }
          E(I, V);
        }, bt = (I) => {
          var V = Sc(), $ = et(V);
          Mt($, 17, () => l(r), It, (O, B, he) => {
            var Z = ct(), Ie = et(Z);
            {
              var st = (qe) => {
                var Je = gc(), ve = N(Je), ge = N(ve), _e = N(ge);
                {
                  var Gn = (At) => {
                    var Kn = Xi();
                    E(At, Kn);
                  }, Wn = (At) => {
                    var Kn = Zi();
                    E(At, Kn);
                  };
                  K(_e, (At) => {
                    l(m) === he ? At(Gn) : At(Wn, -1);
                  });
                }
                var it = z(ge, 2), Tt = pe(it, !0);
                ae(() => ue(Tt, l(B).text)), oe("click", ge, () => yi(l(B).text, he)), E(qe, Je);
              }, wt = (qe) => {
                var Je = bc(), ve = N(Je), ge = N(ve), _e = N(ge);
                {
                  var Gn = (Oe) => {
                    var bn = _c(), Ka = z(N(bn), 2), Ja = pe(Ka, !0);
                    ae(() => ue(Ja, l(B).thinking)), E(Oe, bn);
                  };
                  K(_e, (Oe) => {
                    l(B).thinking && Oe(Gn);
                  });
                }
                var Wn = z(_e, 2);
                {
                  var it = (Oe) => {
                    Ju(Oe, {
                      get text() {
                        return l(B).text;
                      },
                      get classes() {
                        return Xu;
                      }
                    });
                  };
                  K(Wn, (Oe) => {
                    l(B).text && Oe(it);
                  });
                }
                var Tt = z(ge, 2), At = N(Tt);
                {
                  var Kn = (Oe) => {
                    var bn = Xi();
                    E(Oe, bn);
                  }, Wa = (Oe) => {
                    var bn = Zi();
                    E(Oe, bn);
                  };
                  K(At, (Oe) => {
                    l(m) === he ? Oe(Kn) : Oe(Wa, -1);
                  });
                }
                oe("click", Tt, () => yi(l(B).text, he)), E(qe, Je);
              };
              K(Ie, (qe) => {
                l(B).isUser ? qe(st) : qe(wt, -1);
              });
            }
            E(O, Z);
          });
          var te = z($, 2);
          {
            var se = (O) => {
              var B = yc(), he = N(B), Z = N(he);
              {
                var Ie = (ve) => {
                  var ge = ct(), _e = et(ge);
                  {
                    var Gn = (it) => {
                      var Tt = wc();
                      E(it, Tt);
                    }, Wn = (it) => {
                      var Tt = kc();
                      E(it, Tt);
                    };
                    K(_e, (it) => {
                      l(C) ? it(Gn) : !l(u) && !l(o) && it(Wn, 1);
                    });
                  }
                  E(ve, ge);
                };
                K(Z, (ve) => {
                  l(f) || ve(Ie);
                });
              }
              var st = z(Z, 2);
              {
                var wt = (ve) => {
                  var ge = mc(), _e = pe(ge, !0);
                  ae(() => ue(_e, l(o))), E(ve, ge);
                };
                K(st, (ve) => {
                  l(o) && ve(wt);
                });
              }
              var qe = z(st, 2);
              {
                var Je = (ve) => {
                  var ge = xc();
                  E(ve, ge);
                };
                K(qe, (ve) => {
                  !l(f) && !l(o) && l(u) && !l(C) && ve(Je);
                });
              }
              E(O, B);
            };
            K(te, (O) => {
              l(i) && (!l(f) || l(o)) && O(se);
            });
          }
          var de = z(te, 2);
          {
            var J = (O) => {
              var B = Ec(), he = N(B), Z = pe(he, !0), Ie = z(he, 2);
              ae(() => ue(Z, l(a))), oe("click", Ie, za), E(O, B);
            };
            K(de, (O) => {
              l(a) && O(J);
            });
          }
          E(I, V);
        };
        K(hn, (I) => {
          l(r).length === 0 && !l(C) ? I(gn) : I(bt, -1);
        });
      }
      As(De, (I) => b(c, I), () => l(c));
      var Yt = z(De, 2), Bn = N(Yt);
      {
        var Cr = (I) => {
          var V = Cc(), $ = N(V);
          {
            var te = (de) => {
              var J = Tc();
              E(de, J);
            }, se = (de) => {
              var J = ct(), O = et(J);
              Mt(O, 17, () => l(v), It, (B, he) => {
                var Z = Ac(), Ie = pe(Z, !0);
                ae(() => ue(Ie, l(he))), oe("click", Z, () => Va(l(he))), E(B, Z);
              }), E(de, J);
            };
            K($, (de) => {
              l(g) ? de(te) : de(se, -1);
            });
          }
          E(I, V);
        };
        K(Bn, (I) => {
          l(qt) && (l(v).length > 0 || l(g)) && I(Cr);
        });
      }
      var Ir = z(Bn, 2), Gt = N(Ir);
      As(Gt, (I) => b(k, I), () => l(k));
      var Yn = z(Gt, 2), vs = N(Yn);
      {
        var ps = (I) => {
          var V = Ic();
          E(I, V);
        }, ne = (I) => {
          var V = Mc();
          E(I, V);
        };
        K(vs, (I) => {
          l(i) ? I(ps) : I(ne, -1);
        });
      }
      var Ce = z(Ir, 2), _n = pe(Ce, !0);
      As(_, (I) => b(M, I), () => l(M)), ae(
        (I, V) => {
          y = je(_, 1, "llm-chat-root svelte-beco3k", null, y, { "sidebar-panel": cn }), Ys(_, cn ? void 0 : `height: ${l(P)}`), Ys(De, l(rt) ? "display:none" : ""), Yn.disabled = I, ue(_n, V);
        },
        [
          () => l(i) || !l(s).trim(),
          () => Ou("ai_answers_can_be_wrong")
        ]
      ), oe("keydown", Gt, Ua), oe("input", Gt, () => ds()), xu(Gt, () => l(s), (I) => b(s, I)), oe("click", Yn, () => vn()), E(p, _);
    };
    K(Ba, (p) => {
      cn ? p(Ga, -1) : p(Ya);
    });
  }
  E(e, Ei), es();
}
ia(["click", "keydown", "input"]);
function zc(e, t) {
  const n = nu(Nc, { target: e, props: { ctx: t } });
  return {
    unmount() {
      try {
        iu(n);
      } catch {
      }
    }
  };
}
export {
  zc as default
};
