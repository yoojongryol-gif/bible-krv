// 기록을 읽고 세는 곳. 화면마다 따로 세지 않고 모두 여기의 함수를 쓴다(그래서 숫자가 늘 맞는다).
// 과, 종목, 단계의 이름과 업무 내용은 모두 사용자의 기록에 있다. 이 파일에는 적지 않는다.
const S3 = ['미완료', '완료', '점검 완료'], REP = [['day', '상시·일일'], ['week', '주간'], ['mon', '월간'], ['year', '연간'], ['any', '수시']];
const md = d => +d.slice(5, 7) + '월 ' + +d.slice(8) + '일', dw = d => DOW[toD(d).getDay()];
const kd = d => (d.slice(0, 4) !== ymd().slice(0, 4) && Math.abs(gap(ymd(), d)) > 60 ? d.slice(0, 4) + '년 ' : '') + md(d) + ' ' + dw(d) + '요일';
const hm = s => { if (!s) return ''; const [h, m] = s.split(':').map(Number); return (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + '시' + (m ? ' ' + m + '분' : ''); };
const hmE = x => !x.s2 ? '' : '~' + (x.s && (x.s < '12') === (x.s2 < '12') ? hm(x.s2).slice(3) : hm(x.s2)); // 종료. 오전·오후가 같으면 한 번만 적는다
const hms = x => hm(x.s) + hmE(x); // 시작~종료
const eom = (y, m) => new Date(y, m + 1, 0).getDate(); // m 은 0부터

/* ---------- 기록 꺼내기와 등록 ---------- */
let memoOf = null, memo = {};
function all(kind) { // 종류 하나의 기록 모두. 기록이 바뀔 때만 다시 만든다
  if (memoOf !== Store.all()) { memoOf = Store.all(); memo = {}; }
  return memo[kind] ??= Store.ids(kind + '-').flatMap(doc => Object.entries(Store.get(doc).i || {}).filter(([, v]) => v).map(([id, v]) => ({ id, doc, ...v })));
}
const ME = { id: 'me', k: 'me', n: '개인 업무' }, draft = { x: null }; // draft: 아직 아무것도 적지 않은 새 회의록. 처음 적을 때 저장한다
const one = (kind, id) => kind === 'place' && id === 'me' ? ME : all(kind).find(x => x.id === id) || (kind === 'meet' && draft.x?.id === id ? draft.x : undefined);
const docOf = (kind, d) => kind + '-' + (kind === 'meet' ? (d || ymd()).slice(0, 7) : /^(task|log|att|evt|note)$/.test(kind) ? (d || ymd()).slice(0, 4) : 'all');
function put(kind, id, v, d) {
  const x = one(kind, id);
  if (x && x === draft.x) { const { id: i, doc, ...w } = x; draft.x = null; if (location.hash.startsWith('#meet/new')) history.replaceState(history.state, '', '#meet/' + i); v = { ...w, ...v }; }
  Store.set(x ? x.doc : docOf(kind, d), id, v); return id;
}
const del = (kind, id) => { const x = one(kind, id); if (x) Store.set(x.doc, id, null); return x; };
const back = (kind, x) => { const { id, doc, ...v } = x; Store.many([[doc, id, v]]); };
const cfg = (id, or) => Store.get('cfg-all').i?.[id] ?? or, setCfg = (id, v) => Store.set('cfg-all', id, v);

/* ---------- 이름 ---------- */
const lv = k => (cfg('lv') || {})[k] || { a: '상위', b: '중간', c: '우리', d: '동아리' }[k];
const byNo = (a, b) => (a.no ?? 999) - (b.no ?? 999) || a.n.localeCompare(b.n);
const places = (k, hid) => all('place').filter(x => (!k || x.k === k) && (hid || !x.hide)).sort((a, b) => 'div spo clu'.indexOf(a.k) - 'div spo clu'.indexOf(b.k) || byNo(a, b));
const nm = t => String(t || '').replace(/\s/g, '').toLowerCase();
const pn = id => one('place', id)?.n || '없어진 곳';
const pns = x => x.lv && x.lv !== 'c' ? [lv(x.lv), ...(x.p || []).map(pn)].join(' · ') : x.np ? '담당 미정' : (x.p || []).length ? x.p.map(pn).join(', ') : '공통';

/* ---------- 업무: 정기 업무는 마감마다 따로 상태를 적는다 ---------- */
const logId = (x, due) => x.id + '_' + due;
const repN = x => x.rep ? REP.find(r => r[0] === x.rep)?.[1] || '' : x.src ? '수시 발생' : ''; // 목록에 보이는 주기. 수시 업무에서 생긴 일은 '수시 발생'
const st = (x, due) => x.rep ? one('log', logId(x, due)) || { s: 0 } : x;
function occ(x, d) { // d 가 들어 있는 주, 달, 해의 마감일
  if (x.rep === 'day') return d;
  if (x.rep === 'week') return add(d, (x.wd ?? 5) - toD(d).getDay());
  const y = +d.slice(0, 4), m = x.rep === 'mon' ? +d.slice(5, 7) - 1 : (x.mon || 12) - 1;
  return `${y}-${p2(m + 1)}-${p2(Math.min(x.dom || 31, eom(y, m)))}`;
}
function step(x, d, n) { // 앞뒤 마감일
  if (x.rep === 'day') return add(d, n); if (x.rep === 'week') return add(d, 7 * n);
  const f = new Date(+d.slice(0, 4), +d.slice(5, 7) - 1 + (x.rep === 'mon' ? n : 12 * n), 1); return occ(x, ymd(f));
}
const from = x => x.from || '2000-01-01';
function lateOf(x, t = ymd()) { // 놓친 마감 가운데 가장 최근 것
  if (!x.rep) return x.due && x.due < t && !x.s ? x.due : ''; if (x.rep === 'day' || x.rep === 'any') return '';
  let d = occ(x, t); if (d >= t) d = step(x, d, -1); return d >= from(x) && !st(x, d).s ? d : '';
}
function due1(x, t = ymd()) { // 화면의 단추가 다루는 마감: 놓친 것, 이번 것, 다음 것 차례
  if (!x.rep) return x.due || ''; if (x.rep === 'any') return ''; const l = lateOf(x, t); if (l) return l; let d = occ(x, t); while (d < from(x)) d = step(x, d, 1); return d;
}
function pend(t = ymd()) { // 아직 안 한 일 모두. 정기 업무는 놓친 것과 다음 것만
  const out = [];
  all('task').forEach(x => {
    if (x.rep === 'any') return; // 수시 업무은 '있음'을 눌러 한 번짜리 업무를 만들 때 비로소 할 일이 된다
    const soon = d => !isP(x) || (d && d <= add(t, 7)); // 쌓아 가는 업무는 진행률 칸에 있으니 마감이 가까울 때만 할 일에 나온다
    if (!x.rep) { if (!x.s && soon(x.due)) out.push({ x, due: x.due || '' }); return; }
    const l = lateOf(x, t); if (l) out.push({ x, due: l });
    let d = occ(x, t); while (d < t || d < from(x)) d = step(x, d, 1);
    if (x.rep === 'day') { if (!st(x, d).s) out.push({ x, due: d }); return; }
    for (let i = 0; i < 3 && st(x, d).s; i++) d = step(x, d, 1);
    if (gap(t, d) <= 30 && soon(d)) out.push({ x, due: d });
  });
  return out.sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || a.x.t.localeCompare(b.x.t));
}
const sat = t => add(t, 6 - toD(t).getDay()), week = t => [add(sat(t), -6), sat(t)].map(d => +d.slice(5, 7) + '/' + +d.slice(8)).join('~'); // 한 주는 일요일부터 토요일까지. '이번 주'는 어디서나 이 기준을 쓴다
const miss = x => [x.np ? (x.nl ? '담당·소속 미정' : '담당 미정') : x.nl && '소속 미정', !x.rep && !x.due && '날짜 없음'].filter(Boolean); // 아직 비어 있는 뼈대. nl: 소속을, np: 담당을 정하지 않고 저장한 업무(공통을 고른 것과 다르다)
// 소속: 세 단계와 동아리(d). 담당을 고르면 저절로 정해진다. cl: 동아리를 정하지 않고 소속만 동아리로 고른 것
const affOf = (p, com) => (p || []).length ? (p.some(id => one('place', id)?.k === 'clu') && !p.some(id => /^(div|spo)$/.test(one('place', id)?.k)) ? 'd' : 'c') : com ? 'c' : '';
const affIn = (p, com) => (p || []).join() === 'me' ? '' : affOf(p, com); // 업무를 등록할 때. 개인 업무는 다른 단계의 일일 수도 있어 저절로 정하지 않는다
const aff = x => /^[ab]$/.test(x.lv) ? x.lv : x.nl ? '' : x.cl ? 'd' : x.cx ? 'c' : affOf(x.p, 1), affN = k => k === 'd' ? '동아리' : k ? lv(k) : '미정';
const waits = x => String(x.memo || '').split(/[,\n]/).map(t => t.trim()).filter(t => t.length < 12 && /대기$/.test(t)); // 비고의 승인 대기, 자료 대기
const tidy = () => all('task').filter(x => (x.rep || !x.s) && miss(x).length).map(x => ({ x, due: due1(x) }));
function tiles(t = ymd()) {
  const P = pend(t), late = P.filter(i => i.due && i.due < t), on = P.filter(i => i.due >= t);
  return { late, day: on.filter(i => i.due === t), week: on.filter(i => i.due <= sat(t)), mon: on.filter(i => i.due <= add(t, 30)) };
}
const at = (x, id) => (x.p || []).includes(id);
const left = (id, P = pend()) => P.filter(i => id === '' ? !i.x.np && !i.x.cl && !(i.x.p || []).length && (!i.x.lv || i.x.lv === 'c') : at(i.x, id));
const checker = () => cfg('me')?.n || '본인'; // 점검한 사람의 기본값
function setS(x, due, s) { // 상태를 바꾸면 완료일과 점검일이 남아 현황이 저절로 쌓인다
  const o = st(x, due); if (s === 2 && o.s !== 2 && x.pr && !o.dk) return false; // 서류가 필요한 업무는 서류를 확인해야 점검 완료가 된다
  const t = ymd(), v = { s, d1: s ? o.d1 || t : '', d2: s === 2 ? t : '', by: s === 2 ? checker() : '' }; if (isP(x) && !s && o.s) v.pc = 0; // 다 한 것을 되돌리면 처음부터
  if (x.rep) put('log', logId(x, due), { k: x.id, due, ...v }, due); else put('task', x.id, v); return true;
}

// 쌓아 가는 업무는 완료 여부가 아니라 몇 %인지로 점검한다. 연간 업무는 따로 정하지 않으면 %로 본다
const isP = x => !!(x.rep !== 'day' && x.rep !== 'any' && (x.pct ?? (x.rep === 'year' ? 1 : 0)));
const pcOf = (x, due) => { const o = st(x, due); return o.s ? 100 : o.pc || 0; };
function setPc(x, due, n) { // 100%가 되면 했음이 되고, 점검일마다 그때의 %가 남는다
  n = Math.min(100, Math.max(0, Math.round(n / 5) * 5)); if (n === pcOf(x, due)) return; const o = st(x, due), t = ymd(), v = { pc: n, h: { [t]: n }, s: n === 100 ? 1 : 0, d1: n === 100 ? o.d1 || t : '', d2: '' };
  if (x.rep) put('log', logId(x, due), { k: x.id, due, ...v }, due); else put('task', x.id, v);
}
const pcHist = (x, due) => Object.entries(st(x, due).h || {}).sort((a, b) => a[0].localeCompare(b[0]));
const pcList = (id, t = ymd()) => all('task').filter(x => isP(x) && (id == null || at(x, id)) && (x.rep || !x.s)).map(x => ({ x, due: due1(x, t) })).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));

/* ---------- 과와 종목의 활동 내역 ---------- */
function span(kind, n, t = ymd()) { // 한 달, 분기, 반기, 1년. n 은 앞뒤로 몇 번 옮겼는지
  const L = { m: 1, q: 3, h: 6, y: 12 }[kind], f = new Date(+t.slice(0, 4), Math.floor((+t.slice(5, 7) - 1) / L) * L + n * L, 1), e = new Date(f.getFullYear(), f.getMonth() + L, 0), y = f.getFullYear(), m = f.getMonth();
  return [ymd(f), ymd(e), kind === 'm' ? `${y}년 ${m + 1}월` : kind === 'q' ? `${y}년 ${m / 3 + 1}분기` : kind === 'h' ? `${y}년 ${m ? '하반기' : '상반기'}` : `${y}년`];
}
function acts(id, [a, b]) { // [날짜, 제목, 덧붙임, 갈 곳]
  const inR = d => d && d >= a && d <= b, out = [], daily = {};
  all('task').forEach(x => { if (at(x, id) && !x.rep && x.s && inR(x.d1)) out.push([x.d1, x.t, x.s === 2 ? '점검 완료' : '완료', 'task/' + x.id, 't']); });
  all('log').forEach(l => { const x = l.s && inR(l.d1) && one('task', l.k); if (!x || !at(x, id)) return;
    if (x.rep === 'day') { const k = x.id + l.d1.slice(0, 7); daily[k] ??= [l.d1, x.t, 0, 'task/' + x.id, 't']; daily[k][2]++; if (l.d1 > daily[k][0]) daily[k][0] = l.d1; }
    else out.push([l.d1, x.t, l.s === 2 ? '점검 완료' : '완료', 'task/' + x.id, 't']); });
  all('task').forEach(x => { if (!isP(x) || !at(x, id)) return; (x.rep ? all('log').filter(l => l.k === x.id) : [x]).forEach(l => { const H = Object.entries(l.h || {}).filter(y => inR(y[0]) && y[1] < 100).sort((p, q) => p[0].localeCompare(q[0])); if (H.length) out.push([H.at(-1)[0], x.t, '진행률 ' + H.at(-1)[1] + '%', 'task/' + x.id, 'p']); }); });
  Object.values(daily).forEach(x => out.push([x[0], x[1], x[2] + '번 완료', x[3], x[4]]));
  all('pap').forEach(x => { if (x.p === id && x.s && inR(x.d1)) out.push([x.d1, x.t, '행사 서류', 'papers/' + x.ev, 'w']); });
  all('meet').forEach(x => { if (at(x, id) && inR(x.d)) out.push([x.d, x.t, '회의', 'meet/' + x.id, 'm']); });
  all('att').forEach(x => { if (x.p === id && inR(x.d)) out.push([x.d, kindN(x.k), came(x).length + '명 참석', 'place/' + id, 'a', null, x.k]); });
  all('tour').forEach(x => { if (tPl(x).includes(id) && inR(x.d) && x.d <= ymd()) out.push([x.d, x.t, x.pl || '', 'tour/' + x.id, 'c']); });
  all('evt').forEach(x => { // 지난 일정과 기록. 되풀이 일정은 기록이나 출석을 남긴 날만 한 것으로 본다
    if (!(at(x, id) || runs(x, id)) || (x.rep && x.rep !== '없음') || !inR(x.d) || x.d > ymd()) return;
    const k = attK(x), i = k ? out.findIndex(o => o[4] === 'a' && o[0] === x.d && o[1] === k.n) : -1, n = i < 0 ? '' : out.splice(i, 1)[0][2];
    out.push([x.d, evL(x), [n, ...evM(x), (x.memo || '').split('\n')[0]].filter(Boolean).join(' · '), 'cal', 'e', x]); });
  return out.sort((p, q) => q[0].localeCompare(p[0]));
}

/* ---------- 출석: 평균 = 나온 횟수 ÷ 모인 횟수. 그날의 인원표를 함께 남겨, 나중에 들어오거나 나간 사람도 맞게 센다 ---------- */
const KINDS0 = [{ id: 'k1', n: '훈련' }], KINDS = () => cfg('att')?.l || KINDS0, kindN = k => KINDS().find(x => x.id === k)?.n || '모임';
const members = (p, off) => all('mem').filter(x => x.p === p && !!x.off === !!off).sort((a, b) => a.n.localeCompare(b.n));
const came = x => (x.m || []).filter(id => x.y?.[id]);
const sess = (p, k, r) => all('att').filter(x => (!p || x.p === p) && (!k || x.k === k) && (!r || (x.d >= r[0] && x.d <= r[1]))).sort((a, b) => b.d.localeCompare(a.d));
const rate = l => { const n = l.reduce((s, x) => s + (x.m || []).length, 0); return n ? Math.round(l.reduce((s, x) => s + came(x).length, 0) / n * 100) : null; };
const rateOf = (l, id) => { const m = l.filter(x => (x.m || []).includes(id)); return m.length ? [Math.round(m.filter(x => x.y?.[id]).length / m.length * 100), m.filter(x => x.y?.[id]).length, m.length] : null; };

/* ---------- 분기 점검: 월간 업무를 석 달 치 모은다 ---------- */
function quarter(n = 0, t = ymd()) {
  const r = span('q', n, t), k = r[0].slice(0, 4) + 'Q' + ((+r[0].slice(5, 7) - 1) / 3 + 1);
  return { r, k, l: [...places().filter(p => p.k !== 'clu'), ME].map(p => {
    let ok = 0, tot = 0; const miss = new Set();
    all('task').filter(x => x.rep === 'mon' && at(x, p.id)).forEach(x => { for (let i = 0, d = occ(x, r[0]); i < 3; i++, d = step(x, d, 1)) if (d >= from(x)) { tot++; st(x, d).s ? ok++ : miss.add(x.t); } });
    const A = p.k === 'spo' ? sess(p.id, KINDS()[0]?.id, r) : [];
    return { p, ok, tot, miss: [...miss], a: A.length, ar: rate(A), on: tot > 0 || A.length > 0, s: one('qc', p.id + '_' + k)?.s || 0 };
  }) };
}

/* ---------- 일정 ---------- */
const isSp = p => !!(p || []).length && p.every(id => /^(spo|clu)$/.test(one('place', id)?.k)); // 종목이나 동아리만 고른 일인지. 이때는 기록 양식을 쓴다
const EK = ['훈련', '대회', '친선경기', '그 외']; // 종목 활동의 종류
const MO = '모임', isClu = p => !!(p || []).length && p.every(id => one('place', id)?.k === 'clu'); // 동아리는 정해진 모임이라 종류를 고르지 않는다
const runs = (x, id) => (x.p || []).some(i => one('place', i)?.op === id); // 이 과가 운영을 맡은 동아리의 일정인지
const ekOf = x => !isSp(x.p) ? '' : x.ek || (EK.includes(x.t) ? x.t : '그 외');
const isAct = a => a[4] === 'e' || a[4] === 'c' || (a[4] === 'a' && EK.includes(a[1])), actK = a => a[4] === 'e' ? ekOf(a[5]) || '그 외' : a[4] === 'c' ? '대회' : a[1]; // 활동 내역 한 줄이 어떤 활동인지
// 종목 활동의 이름: 종목, 종류, 시작 시간, 꼬리표(tg: 어느 대회인지, 상대가 누구인지). 직접 적은 제목이 있는 예전 기록은 그 제목을 그대로 쓴다
const ekStd = x => { const k = ekOf(x); return !!k && k !== '그 외' && (!x.t || nm(x.t) === nm(k)); };
const evL = (x, nt) => { // nt: 시간을 뺀 이름
  const P = x.p || [], k = ekOf(x), p = P.length === 1 && P[0] !== 'me' ? nm(pn(P[0])) : '';
  const b = ekStd(x) ? P.map(pn).join(', ') + (k === MO ? '' : ' ' + k) : !p ? x.t : nm(x.t) === p ? x.t + (k && k !== '그 외' ? ' ' + k : '') : nm(x.t).includes(p) ? x.t : pn(P[0]) + ' ' + x.t;
  return b + (k && x.s && !nt ? ' ' + hm(x.s) : '') + (x.tg ? ' · ' + x.tg : '');
};
const evM = x => [ekOf(x) ? x.s2 && hms(x) : hms(x), x.pl]; // 이름에 없는 것만 작은 글로
const attK = x => KINDS().find(k => k.n === x.t || k.n === x.ek); // 출석을 세는 일정이면 그 항목
const xhol = d => all('holx').find(x => x.d === d)?.n || hol(d);
const evHit = (x, d) => (x.skip || []).includes(d) ? false : x.rep === '매일' ? d >= x.d : x.rep === '매주' ? d >= x.d && dw(d) === dw(x.d) : x.rep === '매월' ? d >= x.d && d.slice(8) === x.d.slice(8) : x.rep === '매년' ? d >= x.d && d.slice(5) === x.d.slice(5) : d >= x.d && d <= (x.e || x.d);
const evOn = d => { const l = all('evt').filter(x => evHit(x, d)), of = l.map(x => x.of).filter(Boolean); return l.filter(x => !of.includes(x.id)); }; // 되풀이 일정에 그날 기록을 남기면 기록만 보인다
function onDay(d, work, pl) { // 달력 한 칸: 일정, 행사, 회의, 업무
  // t: 시간까지 든 이름, n: 시간을 뺀 이름, m: 덧붙임, m1: 시간을 뺀 덧붙임
  const j = (...a) => a.filter(Boolean).join(' · ');
  const l = evOn(d).map(x => { const w = ((x.p || []).length > 1 || at(x, 'me')) && !ekStd(x) ? x.p.map(pn).join(', ') : '', o = x.t === '일정' && String(x.memo || '').split('\n')[0]; return { k: 'evt', id: x.id, r: x.rep, ek: ekStd(x) ? '' : ekOf(x), t: evL(x), n: evL(x, 1), lv: x.lv || 'c', s: x.s, s2: x.s2, p: x.p || [], m: j(w, ...evM(x), o), m1: j(w, x.pl, o) }; });
  all('tour').forEach(x => { if (x.d && d >= x.d && d <= tEnd(x)) l.push({ k: 'tour', id: x.id, t: x.t, lv: x.lv || 'c', s: x.s, s2: x.s2, p: tPl(x), m: j('행사', hms(x), x.pl), m1: j('행사', x.pl) }); });
  all('meet').forEach(x => { if (x.d === d) l.push({ k: 'meet', id: x.id, t: x.t, lv: x.lv || 'c', s: x.s, p: x.p || [], m: j('회의', hm(x.s)), m1: j('회의', x.pl) }); });
  if (work) all('task').forEach(x => { if (x.rep === 'day' || x.rep === 'any') return; const due = x.rep ? occ(x, d) : x.due, w = /[cd]/.test(aff(x)) ? affN(aff(x)) : ''; if (due === d && (!x.rep || d >= from(x))) l.push({ k: 'task', id: x.id, t: x.t, lv: '', s: x.tm, p: x.p || [], done: !!st(x, d).s, m: j(w, pns(x), hm(x.tm), x.pl), m1: j(w, pns(x), x.pl) }); });
  l.sort((a, b) => (a.k === 'task' && !a.s) - (b.k === 'task' && !b.s) || (a.s || '').localeCompare(b.s || '')); // 시간순. 시간이 없는 일정은 맨 위, 시간이 없는 업무는 맨 아래
  return pl ? l.filter(x => x.p.includes(pl) || (x.k === 'evt' && runs(x, pl))) : l;
}
function coming(n = 5, t = ymd(), w = 60, pl = '', work = false) { const l = []; for (let d = t, i = 0; i < w && l.length < n; i++, d = add(d, 1)) onDay(d, work, pl).forEach(x => { if ((x.r !== '매일' && x.k !== 'tour') || !l.some(y => y.id === x.id)) l.push({ ...x, d }); }); return l.slice(0, n); }

/* ---------- 행사와 공문 ---------- */
// 행사는 종목에 잇지 않는다(행사명으로 안다). 주관 동아리에만 나온다. 예전 기록의 종목(p)은 지우지 않고 쓰지 않는다
const tPl = x => x.h ? [x.h] : [];
const tours = () => all('tour').sort((a, b) => (a.d || '9').localeCompare(b.d || '9'));
const tEnd = x => x.e > x.d ? x.e : x.d || '', tDue = (x, off) => off == null || !x.d ? '' : add(off > 0 ? tEnd(x) : x.d, off); // 여러 날이면 끝난 뒤의 일은 종료일부터 센다
const tourOn = x => !x.end, evT = id => all('task').filter(x => x.ev === id).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.no || 0) - (b.no || 0));
const papers = id => all('pap').filter(x => x.ev === id).sort((a, b) => (a.no || 0) - (b.no || 0));
const offT = o => o == null || o === '' ? '승인 뒤 바로' : o === 0 ? '당일' : o < 0 ? -o + '일 전' : o + '일 뒤';
const ntT = id => all('task').filter(x => x.nt === id), mtT = id => all('task').filter(x => x.mt === id);
const ntOpen = x => !x.end;

/* ---------- 골라 쓰는 문구: 처음 것은 누구나 쓰는 말만, 직접 적은 말은 사용자의 기록(phr)에 쌓인다 ---------- */
const PHR = { w: ['자료 수집', '공문 작성', '장소 예약', '결과 보고', '취합', '공지', '보고', '예약', '점검', '자료 요청'], a: ['워크숍', '식사'], m: ['일정 확정', '담당자 지정', '다음 회의에서 재논의'], n: ['승인 대기', '자료 대기', '담당자 확인 필요'] };
function phrs(k, hid) { // 자주 쓴 차례. 직접 적은 말은 두 번 넘게 썼을 때부터 나온다(a: 저절로 센 말). 설정에서 넣은 말은 바로 나온다
  const m = new Map(PHR[k].map((t, i) => [nm(t), { t, n: 1.5 - i / 100, ids: [] }]));
  all('phr').filter(x => x.k === k).forEach(x => { const o = m.get(nm(x.t)) || { t: x.t, n: 0, ids: [], h: 1 }; o.n += x.n || 0; if ((x.n || 0) >= (x.a ? 3 : 2)) o.h = 0; o.x ||= x.x; o.ids.push(x.id); m.set(nm(x.t), o); });
  return [...m.values()].filter(o => !o.x && (hid || !o.h)).sort((a, b) => b.n - a.n);
}
function learn(k, t) { // 적은 말에 있던 문구가 들어 있으면 그 문구를 센 것으로, 없으면 새 문구로 남긴다
  t = String(t || '').trim(); if (!t || t.length > 30 || t.includes('\n')) return; let r = nm(t); const hit = [];
  [...phrs(k, 1)].sort((a, b) => b.t.length - a.t.length).forEach(o => { if (r.includes(nm(o.t))) { hit.push(o); r = r.replace(nm(o.t), '|'); } });
  (hit.length ? hit : [{ t, ids: [], h: 1 }]).forEach(o => { const id = o.ids[0]; put('phr', id || uid(), id ? { n: (one('phr', id).n || 0) + 1 } : { k, t: o.t, n: 1, ...(o.h ? { a: 1 } : {}) }); });
}
function unphr(k, t) { const L = all('phr').filter(x => x.k === k && nm(x.t) === nm(t)); if (L.length) L.forEach(x => put('phr', x.id, { x: 1 })); else put('phr', uid(), { k, t, n: 0, x: 1 }); }
