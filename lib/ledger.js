// Keep only counters and attempt identities. Never retain messages or streams.
const keys = ["uncachedInputTokens","outputTokens","cacheReadTokens","cacheWriteTokens"];
const zero = () => Object.fromEntries(keys.map(k => [k,0]));
const pair = () => [zero(),zero()];
function add(bucket, values, sign = 1) {
  for (const k of keys) bucket[k] += sign * values[k];
}

export function sample(e) {
  const d = e.data;
  if (!d) return;
  const {turn,step} = d;
  if (e.type === "turn/start") return {start:true,turn};
  if (e.type === "llm/retry-started") return {retry:true,turn,step};
  if (e.type !== "assistant/message" && e.type !== "assistant/attempt") return;
  let u = e.type === "assistant/message" ? d.usage : undefined;
  if (!u && Array.isArray(d.stream)) {
    u = d.stream.findLast(r => r?.type === "chunk" && r.chunk?.type === "usage")?.chunk.usage;
  }
  if (!u) return;
  const values = {uncachedInputTokens:u.inputTokens,outputTokens:u.outputTokens,
    cacheReadTokens:u.cacheReadTokens ?? 0,cacheWriteTokens:u.cacheWriteTokens ?? 0};
  if (!Number.isFinite(e.time) || !Number.isFinite(new Date(e.time).getTime()) ||
      !keys.every(k => Number.isSafeInteger(values[k]) && values[k]>=0)) return;
  return {time:e.time,turn,step,values};
}

export function ledger(tierAt) {
  const total = pair();
  let turn, current = pair(), last;
  return {
    push(s) {
      if (!s) return;
      if (s.start || turn !== s.turn) {
        turn = s.turn;
        current = pair();
        last = undefined;
      }
      if (s.start) return;
      if (s.retry) {
        if (last?.step === s.step) last = undefined;
        return;
      }
      if (last && last.step === s.step && Number.isInteger(s.step)) {
        if (keys.every(k => last.values[k] === s.values[k])) return;
        for (const buckets of [total,current]) add(buckets[last.tier],last.values,-1);
      }
      const tier = Number(tierAt(s.time).peak);
      for (const buckets of [total,current]) add(buckets[tier],s.values);
      last = {...s,tier};
    },
    result(expected, rates, price) {
      const tokens = zero();
      for (const b of total) add(tokens,b);
      if (expected && !keys.every(k => tokens[k] === expected[k])) return;
      const amount = b => (price(b[0],rates[0]) ?? 0) + (price(b[1],rates[1]) ?? 0);
      return {tokens,total:amount(total),turn:amount(current),
        last:last && price(last.values,rates[last.tier])};
    },
  };
}

// Only bootstrap sessions already selected by fetch. Buffer compact samples while
// the immutable history snapshot is being folded, then replay its unseen suffix.
export function track(ctx,tierAt) {
  const cache = new WeakMap();
  if (typeof ctx.on !== "function") return () => {};
  let controller;
  ctx.inject?.(["sessionController"], scope => {
    controller = scope.sessionController;
    return () => { controller = undefined; };
  });
  ctx.on("session/event",(session,event) => {
    const state = cache.get(session);
    if (!state) return;
    const item = {seq:event.seq,s:sample(event)};
    if (state.pending) state.pending.push(item);
    else state.consume(item);
  });
  return session => {
    if (!session || !Number.isSafeInteger(session.seq)) return;
    const old = cache.get(session);
    if (old?.pending || old?.retryAt > Date.now()) return;
    if (old && !old.bad && old.next === session.seq) return old.book;
    const state = {book:ledger(tierAt),next:0,pending:[],consume({seq,s}) {
      if (seq < this.next) return;
      if (seq !== this.next) { this.bad = true; return; }
      this.book.push(s);
      this.next++;
    }};
    cache.set(session,state);
    (async () => {
      const events = typeof session.readEvents === "function"
        ? await session.readEvents(0,session.seq)
        : (await (controller ?? ctx.get?.("sessionController") ?? ctx.sessionController).inspect(session.id)).events;
      for (let i=0;i<events.length;i++) {
        if (i && i%500 === 0) await new Promise(resolve => setImmediate(resolve));
        state.consume({seq:events[i].seq,s:sample(events[i])});
      }
      for (const item of state.pending) state.consume(item);
      state.pending = null;
      if (state.bad || state.next !== session.seq) throw Error("gap");
    })().catch(() => cache.set(session,{retryAt:Date.now()+60000,bad:true}));
  };
}
