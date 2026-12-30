// 저장소: 계정에 저장(db)하고, 쓸 수 없으면 이 기기(localStorage)에 저장한다.
// 문서 하나하나는 "바뀐 부분만" 합쳐 저장하고, 지운 항목은 null 로 남긴다.
const Store = (() => {
  const LS = 'myday.v1';
  let docs = {}, remote = new Set(), pend = {}, busy = {}, col = null;
  let mode = 'loading', note = '', onChange = () => {};
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const clone = x => JSON.parse(JSON.stringify(x));
  function merge(a, b) {
    const o = isObj(a) ? { ...a } : {};
    for (const k in b) o[k] = isObj(b[k]) ? merge(o[k], b[k]) : b[k];
    return o;
  }
  function saveLocal() {
    try { localStorage.setItem(LS, JSON.stringify(docs)); note = ''; }
    catch (e) { note = '이 기기에 저장하지 못했습니다. 저장 공간을 확인해 주세요.'; }
  }
  // 설치형 앱의 계정 동기화용: 항목마다 고친 시각(ts)을 따로 적어 둔다. 동기화 단위는 문서 안의 항목 하나이다
  const TS = 'myday.ts', OWN = { settings: ['fs', 'font', 'backup'] }; // OWN: 기기마다 따로 두는 설정
  let ts = {}; try { ts = JSON.parse(localStorage.getItem(TS)) || {}; } catch (e) {}
  const deep = id => id.startsWith('rlog-') ? 3 : 2, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function flat(id, d, n = deep(id), pre = '', o = {}) {
    for (const k in d) { if (d[k] === undefined || (!pre && OWN[id]?.includes(k))) continue; const p = pre + k; if (n > 1 && isObj(d[k])) flat(id, d[k], n - 1, p + '\n', o); else o[p] = d[k]; }
    return o;
  }
  function stamp(id, was, now) {
    const a = flat(id, was), b = flat(id, now), t = { ...ts[id] }; let ch = false;
    for (const p in b) if (!(p in a) || !same(a[p], b[p])) { t[p] = Math.max(Date.now(), (t[p] || 0) + 1); ch = true; }
    if (ch) { ts = { ...ts, [id]: t }; saveTs(); }
  }
  function saveTs() { try { localStorage.setItem(TS, JSON.stringify(ts)); } catch (e) { note = '이 기기에 저장하지 못했습니다. 저장 공간을 확인해 주세요.'; } }
  function pack(id) { // 문서 하나를 {항목: [고친 시각, 내용]} 으로. 어느 기기에서나 같은 글이 되게 이름순으로 적는다
    const f = flat(id, docs[id]), ks = Object.keys(f).sort(); return ks.length ? JSON.stringify(ks.map(k => [k, (ts[id] || {})[k] || 0, f[k]])) : '';
  }
  // 받은 쪽이 이기는가: 나중에 고친 것. 시각이 같으면(동기화 전의 기록) 지운 것보다 있는 것, 짧은 것보다 긴 것
  function wins(t, v, t0, v0) {
    if (t !== t0) return t > t0; if (v === null || v0 === null) return v0 === null && v !== null;
    const a = JSON.stringify(v), b = JSON.stringify(v0); return a.length !== b.length ? a.length > b.length : a > b;
  }
  function mix(id, l) { // 다른 기기에서 온 내용을 합친다. 바뀐 것이 있으면 true
    if (!Array.isArray(l)) return false; const f = flat(id, docs[id]), t = { ...ts[id] }; let d = null;
    for (const [p, u, v] of l) {
      if (typeof p !== 'string' || typeof u !== 'number' || v === undefined) continue; const ks = p.split('\n'); if (ks.includes('__proto__') || OWN[id]?.includes(ks[0])) continue;
      if (p in f && (same(f[p], v) ? u <= (t[p] || 0) : !wins(u, v, t[p] || 0, f[p]))) continue;
      d ??= clone(docs[id] || {}); let o = d; ks.slice(0, -1).forEach(k => { o = isObj(o[k]) ? o[k] : (o[k] = {}); }); o[ks.at(-1)] = v; t[p] = u;
    }
    if (!d) return false; docs = { ...docs, [id]: d }; ts = { ...ts, [id]: t }; return true;
  }
  async function flush(id) {
    if (busy[id] || !pend[id] || mode !== 'cloud') return;
    busy[id] = true;
    const p = pend[id]; pend[id] = null;
    let fly = p;
    inflight[id] = fly;
    try {
      const ref = col.doc(id);
      if (remote.has(id)) await ref.update(clone(p)); else await ref.set(clone(docs[id]));
      remote.add(id); inflight[id] = null; note = '';
    } catch (e) {
      inflight[id] = null;
      pend[id] = merge(p, pend[id] || {});
      const full = e && e.code === 'quota_exceeded', dead = e && (e.code === 'revoked' || e.code === 'not_granted');
      note = full ? '저장 공간이 가득 찼습니다. 오래된 기록을 정리해 주세요.'
        : dead ? '저장 연결이 끊겼습니다. 화면을 새로 열어 주세요.' : '저장하지 못한 기록이 있습니다. 잠시 뒤 다시 시도합니다.';
      if (e && e.code === 'invalid_argument') remote.has(id) ? remote.delete(id) : remote.add(id);
      if (!full && !dead) setTimeout(() => flush(id), 4000 + Math.random() * 3000);
      busy[id] = false; onChange(); return;
    }
    busy[id] = false; onChange('status');
    if (pend[id]) flush(id);
  }
  const inflight = {};
  function patch(id, p) {
    const was = docs[id]; docs = { ...docs, [id]: merge(was, p) };
    if (mode === 'local') { if (window.PWA) stamp(id, was, docs[id]); saveLocal(); if (typeof Sync !== 'undefined') Sync.edit(); }
    else { pend[id] = merge(pend[id] || {}, p); flush(id); }
    onChange();
  }
  function goLocal(why) {
    mode = 'local'; note = why;
    try { docs = merge(JSON.parse(localStorage.getItem(LS) || '{}'), docs); } catch (e) {}
    onChange();
  }
  async function start(cb) {
    onChange = cb;
    if (!window.claude || !window.claude.use) return goLocal('');
    const timer = setTimeout(() => { if (mode === 'loading') { note = '아직 저장된 기록을 불러오지 못했습니다. 계속 연결하고 있습니다.'; onChange(); } }, 10000);
    let db = null, uid = null;
    try {
      const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]);
      db = d; uid = u ? await u.id() : null;
    } catch (e) {}
    if (!db || !uid) { clearTimeout(timer); return goLocal('계정에 저장할 수 없어 이 기기에만 저장합니다.'); }
    col = db.collection('data/users/' + uid);
    col.onSnapshot(s => {
      const next = {};
      s.docs.forEach(d => { next[d.id] = d.data(); });
      for (const id of Object.keys(docs)) if (!(id in next) && (pend[id] || inflight[id])) next[id] = docs[id];
      for (const id in next) { if (inflight[id]) next[id] = merge(next[id], inflight[id]); if (pend[id]) next[id] = merge(next[id], pend[id]); }
      docs = next;
      if (!s.metadata.fromCache) {
        s.docs.forEach(d => { if (!d.metadata.hasPendingWrites) remote.add(d.id); });
        clearTimeout(timer);
        if (mode !== 'cloud') { mode = 'cloud'; note = ''; }
        Object.keys(pend).forEach(flush);
      }
      onChange('remote');
    }, e => { clearTimeout(timer); mode = 'dead'; note = '저장 연결이 끊겼습니다. 화면을 새로 열어 주세요.'; onChange(); });
  }
  return {
    start, patch, pack, mix, keepMix: () => { saveTs(); saveLocal(); onChange('remote'); }, ping: () => onChange('sync'),
    get: id => docs[id] || {},
    ids: pre => Object.keys(docs).filter(k => k.startsWith(pre)),
    all: () => docs,
    status: () => ({ mode, note, saving: Object.values(pend).some(Boolean) || Object.values(inflight).some(Boolean) })
  };
})();
