// 저장소: 기록은 언제나 이 기기에 먼저 저장하고, 로그인하면 sync.js 가 계정과 맞춘다.
// 문서 = { i: { 기록 id: 기록 } }. 기록 하나가 동기화 단위이고, 지운 기록은 null 로 남긴다.
const Store = (() => {
  const LS = 'workapp.v1', TS = 'workapp.ts';
  let docs = {}, ts = {}, note = '', onChange = () => {};
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function merge(a, b) {
    const o = isObj(a) ? { ...a } : {};
    for (const k in b) o[k] = isObj(b[k]) ? merge(o[k], b[k]) : b[k];
    return o;
  }
  function save() {
    try { localStorage.setItem(TS, JSON.stringify(ts)); localStorage.setItem(LS, JSON.stringify(docs)); note = ''; }
    catch (e) { note = '이 기기에 저장하지 못했습니다. 저장 공간을 확인해 주세요.'; }
  }
  // 문서 하나를 [[기록 id, 고친 시각, 내용], ...] 으로. 어느 기기에서나 같은 글이 되게 이름순으로 적는다
  function pack(id) {
    const f = docs[id]?.i || {}, ks = Object.keys(f).sort();
    return ks.length ? JSON.stringify(ks.map(k => [k, ts[id]?.[k] || 0, f[k]])) : '';
  }
  // 받은 쪽이 이기는가: 나중에 고친 것. 시각이 같으면 지운 것보다 있는 것, 짧은 것보다 긴 것
  function wins(t, v, t0, v0) {
    if (t !== t0) return t > t0; if (v === null || v0 === null) return v0 === null && v !== null;
    const a = JSON.stringify(v), b = JSON.stringify(v0); return a.length !== b.length ? a.length > b.length : a > b;
  }
  function mix(id, l) { // 다른 곳에서 온 기록을 합친다. 바뀐 것이 있으면 true
    if (!Array.isArray(l)) return false; const i = { ...docs[id]?.i }, t = { ...ts[id] }; let ch = false;
    for (const [k, u, v] of l) {
      if (typeof k !== 'string' || k === '__proto__' || typeof u !== 'number' || (v !== null && !isObj(v))) continue;
      if (k in i && (same(i[k], v) ? u <= (t[k] || 0) : !wins(u, v, t[k] || 0, i[k]))) continue;
      i[k] = v; t[k] = u; ch = true;
    }
    if (ch) { docs = { ...docs, [id]: { i } }; ts = { ...ts, [id]: t }; } return ch;
  }
  // 같은 기기에서 창을 두 개 열어도 서로 덮어쓰지 않게, 쓰기 전에 저장된 것을 다시 읽어 합친다
  function pull() { const d = read(LS), t = read(TS); let ch = false; for (const id in d) if (mix(id, Object.entries(d[id].i || {}).map(([k, v]) => [k, t[id]?.[k] || 0, v]))) ch = true; return ch; }
  addEventListener('storage', e => { if (e.key === LS && pull()) onChange('remote'); });
  return {
    start(cb) { docs = read(LS); ts = read(TS); onChange = cb; cb(); },
    set(id, k, v) { // v 가 null 이면 지움, 아니면 있던 기록에 합친다
      pull(); const was = docs[id]?.i?.[k], now = v === null ? null : merge(was, v); if (same(was, now)) return;
      docs = { ...docs, [id]: { i: { ...docs[id]?.i, [k]: now } } };
      ts = { ...ts, [id]: { ...ts[id], [k]: Math.max(Date.now(), (ts[id]?.[k] || 0) + 1) } };
      save(); Sync.edit(); onChange();
    },
    // 여러 기록을 한 번에: [[문서, id, 내용], ...]. stamp 가 'next' 면 있던 시각 바로 다음으로 적는다. 1 로 주면 이미 있는 기록은 건드리지 않고 없는 것만 채운다
    many(l, stamp) {
      pull(); let n = 0; const now = Date.now();
      for (const [id, k, v] of l) if (mix(id, [[k, stamp === 'next' ? (ts[id]?.[k] || 0) + 1 : stamp || Math.max(now, (ts[id]?.[k] || 0) + 1), v]])) n++;
      if (n) { save(); Sync.edit(); } onChange(); return n;
    },
    weak(id, k) { pull(); if (docs[id]?.i?.[k] && ts[id]?.[k] > 1) { ts = { ...ts, [id]: { ...ts[id], [k]: 1 } }; save(); } },
    pack, mix, keepMix: () => { save(); onChange('remote'); }, ping: () => onChange('sync'),
    get: id => docs[id] || {}, ids: pre => Object.keys(docs).filter(k => k.startsWith(pre)), all: () => docs, note: () => note
  };
})();
