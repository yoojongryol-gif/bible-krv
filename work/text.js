// 글 읽기와 달력 계산. 이 파일에는 업무 내용이나 단체 이름을 적지 않는다(코드는 공개된다)
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const p2 = n => String(n).padStart(2, '0');
const ymd = (d = new Date()) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const toD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = toD(s); d.setDate(d.getDate() + n); return ymd(d); };
const gap = (a, b) => Math.round((toD(b) - toD(a)) / 864e5);
const days = ([a, b]) => { const l = []; for (let d = a; d <= b; d = add(d, 1)) l.push(d); return l; };
const DOW = '일월화수목금토';
const wk1 = d => add(d, -((toD(d).getDay() + 6) % 7)); // 그 주의 월요일. 달력과 '이번 주'가 함께 쓴다
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/* 국가 공휴일: '관공서의 공휴일에 관한 규정' 제2·3조대로 계산한다. 음력 날짜, 선거일, 임시공휴일만 표로 둔다. 2031년부터는 표에 한 줄을 더해야 한다 */
const LUNAR = { 2025: ['01-29', '05-05', '10-06'], 2026: ['02-17', '05-24', '09-25'], 2027: ['02-07', '05-13', '09-15'], 2028: ['01-27', '05-02', '10-03'], 2029: ['02-13', '05-20', '09-22'], 2030: ['02-03', '05-09', '09-12'] }; // 설날, 부처님오신날, 추석
const ONCE = { '2025-01-27': '임시공휴일', '2025-06-03': '대통령 선거일', '2026-06-03': '지방선거일', '2028-04-12': '국회의원 선거일' };
const holMemo = {};
function hols(y) { // { 날짜: 이름 }
  if (holMemo[y]) return holMemo[y];
  const L = LUNAR[y], H = {}, put = (d, n, sub) => (H[d] ??= []).push([n, sub]); // sub: 2 토·일 모두 대체, 1 일요일만, 0 없음
  if (!L) return holMemo[y] = {};
  [['01-01', '새해 첫날', 0], ['03-01', '삼일절', 2], ['05-05', '어린이날', 2], ['06-06', '현충일', 0], ['08-15', '광복절', 2], ['10-03', '개천절', 2], ['10-09', '한글날', 2], ['12-25', '성탄절', 2], ...(y >= 2026 ? [['05-01', '노동절', 2], ['07-17', '제헌절', 2]] : [])].forEach(([d, n, s]) => put(`${y}-${d}`, n, s));
  [['설날', L[0]], ['추석', L[2]]].forEach(([n, d]) => [-1, 0, 1].forEach(i => put(add(`${y}-${d}`, i), i ? n + ' 연휴' : n, 1)));
  put(`${y}-${L[1]}`, '부처님오신날', 2);
  Object.keys(ONCE).filter(d => +d.slice(0, 4) === +y).forEach(d => put(d, ONCE[d], 0));
  Object.keys(H).sort().forEach(d => {
    const w = toD(d).getDay(), l = H[d].filter(x => x[1]), n = (w === 0 && l.length) || (w === 6 && l.some(x => x[1] === 2)) || l.length > 1;
    if (!n) return;
    let s = add(d, 1); while (H[s] || toD(s).getDay() % 6 === 0) s = add(s, 1);
    H[s] = [[l.map(x => x[0].replace(' 연휴', '')).join('·') + ' 대체공휴일', 0]];
  });
  return holMemo[y] = Object.fromEntries(Object.entries(H).sort().map(([d, l]) => [d, l.map(x => x[0]).join('·')]));
}
let lunF; const lunar = d => { try { lunF ??= new Intl.DateTimeFormat('ko-u-ca-dangi', { month: 'numeric', day: 'numeric' }); const p = lunF.formatToParts(toD(d)), g = t => p.find(x => x.type === t)?.value || ''; return lunF.resolvedOptions().calendar === 'dangi' ? g('month') + '/' + g('day') : ''; } catch (e) { return ''; } }; // 음력. 기기가 모르면 비워 둔다
const hol = d => hols(d.slice(0, 4))[d] || '';
/* ---------- 복사한 일정 글 읽기: 글에서 날짜, 시간, 장소, 제목을 찾아 일정으로 나눈다 ---------- */
function readEvents(text, base, pick) { // base: 오늘, pick: 글에 날짜가 없을 때 쓸 날
  const out = [], ok = (y, m, d) => { const x = new Date(y, m - 1, d); return x.getMonth() === m - 1 && x.getDate() === d ? ymd(x) : null; };
  let today = base, cur = null, last = null, head = '', lab = false, row = '';
  // 일정이 아닌 줄: 바로 위 일정의 자세한 내용으로 붙이고, 붙일 곳이 없으면 넣지 않은 글(skip)로 모은다
  const skip = [], DESC = /(니다|세요|해요|돼요|까요|어요|아요|예요|네요|게요|바람|요망|지참|착용|필수|참조|참고|엄수|가능|불가)[\s.!~ㅎㅋ^]*$|^[※*(]|^(준비물|복장|대상|문의|연락처|주차|회비|참석|비고|안내|내용|담당|인원|주관|주최)|https?:|\d{2,4}-\d{3,4}-\d{4}|^.{31,}$/, HI = /^(안녕|감사합니다|고맙습니다|수고|좋은\s*(아침|하루|저녁)|넵|(?:네|예)[,.!]?\s*(?:알겠|확인|감사|$)|확인했|알겠|공지\s*(드립|합)|알려\s*드립|다음과\s*같)/, AT = /(\d\s*층|\d\s*호|회의실|대강당|강당|교육관|체육관|센터|카페|식당|본당|사무실|운동장|경기장)$/;
  const note = x => { if (last) last.forEach(y => (y.memo ??= []).push(x)); else skip.push(x); }, setHead = v => { if (head) skip.push(head); head = v; };
  const near = (m, d, w) => { // 연도가 없으면 가까운 앞날. 요일이 적혀 있으면 요일이 맞는 해를 먼저 고른다
    const y = +today.slice(0, 4), l = [y, y + 1, y - 1].map(k => ok(k, m, d)).filter(Boolean), fit = l.filter(x => Math.abs(gap(today, x)) < 370 && DOW[toD(x).getDay()] === w);
    return (w && fit[0]) || l.find(x => gap(today, x) >= -60) || l[0] || null;
  };
  const W = '(?:\\s*[(\\[]?\\s*([일월화수목금토])(?:요일)?\\s*[)\\]]|\\s*([일월화수목금토])요일)?';
  function date(s) { // [날짜들, 남은 글, 반복, 요일이 다른지]
    let m, d, w;
    const cut = (x = '') => s.slice(0, m.index) + ' ' + x + s.slice(m.index + m[0].length), bad = () => !!w && DOW[toD(d).getDay()] !== w;
    if (m = s.match(/매주\s*([일월화수목금토])(?:요일)?(?![가-힣])/)) { d = today; while (DOW[toD(d).getDay()] !== m[1]) d = add(d, 1); return [[d], cut(), '매주']; }
    if (m = s.match(/매월\s*(\d{1,2})\s*일/)) { const y = toD(today); for (let i = 0; i < 13; i++) { const f = new Date(y.getFullYear(), y.getMonth() + i, 1); d = ok(f.getFullYear(), f.getMonth() + 1, +m[1]); if (d && d >= today) return [[d], cut(), '매월']; } return null; }
    const yr = s.match(/매년\s*/); if (yr) s = s.replace(yr[0], '');
    const forms = [
      [new RegExp('(20\\d\\d|(?<!\\d)\\d\\d)\\s*(?:년|[.\\-/])\\s*(\\d{1,2})\\s*(?:월|[.\\-/])\\s*(\\d{1,2})(?!\\d)\\s*(?:일|\\.)?' + W), x => { w = x[4] || x[5]; return ok(+x[1] < 100 ? 2000 + +x[1] : +x[1], +x[2], +x[3]); }],
      [new RegExp('(?<!\\d)(\\d{1,2})\\s*월\\s*(\\d{1,2})\\s*일?(?!\\d)' + W), x => { w = x[3] || x[4]; return near(+x[1], +x[2], w); }],
      [new RegExp('(?<![\\d/.:])(\\d{1,2})\\s*/\\s*(\\d{1,2})(?![\\d/])' + W), x => { w = x[3] || x[4]; return near(+x[1], +x[2], w); }],
      [new RegExp('^[^\\d가-힣]*(\\d{1,2})\\s*[.\\-]\\s*(\\d{1,2})(?!\\d)\\.?' + W), x => { w = x[3] || x[4]; return near(+x[1], +x[2], w); }],
      [new RegExp('(?<!월\\s*|\\d)(\\d{1,2})\\s*일(?!\\s*(?:동안|간|차|째|정|곱|치))' + W), x => { w = x[2] || x[3]; const a = toD(cur || today), D = +x[1]; let r = ok(a.getFullYear(), a.getMonth() + 1, D); if (!cur && (!r || r < today)) { const f = new Date(a.getFullYear(), a.getMonth() + 1, 1); r = ok(f.getFullYear(), f.getMonth() + 1, D); } return r; }],
      [/(오늘|내일모레|내일|모레|글피)/, x => add(today, { 오늘: 0, 내일: 1, 모레: 2, 내일모레: 2, 글피: 3 }[x[1]])],
      [/(이번\s*주|다음\s*주|다다음\s*주|담\s*주)\s*([일월화수목금토])(?:요일)?(?![가-힣])/, x => { const a = toD(today).getDay(), k = x[1].replace(/\s/g, ''), n = { 이번주: 0, 다음주: 1, 담주: 1, 다다음주: 2 }[k]; return add(today, -((a + 6) % 7) + n * 7 + (DOW.indexOf(x[2]) + 6) % 7); }],
      [new RegExp('(?<![가-힣])([일월화수목금토])요일'), x => { let r = today; while (DOW[toD(r).getDay()] !== x[1]) r = add(r, 1); return r; }]
    ];
    for (const [re, f] of forms) {
      m = s.match(re); if (!m) continue; w = null; d = f(m); if (!d) continue;
      let rest = cut('\u0001'), l = [d], flag = bad(), z;
      const r2 = rest.match(new RegExp('\\u0001\\s*[~\\-–—∼〜]\\s*(?:(?:(\\d{4})\\s*[.\\-/년]\\s*)?(\\d{1,2})\\s*[.\\-/월]\\s*)?(\\d{1,2})(?!\\s*[:시\\d])\\s*(?:일|\\.)?' + W));
      if (r2) { const a = toD(d); z = ok(+(r2[1] || a.getFullYear()), +(r2[2] || a.getMonth() + 1), +r2[3]); if (z && z < d && !r2[1]) z = ok(a.getFullYear() + 1, +(r2[2] || 1), +r2[3]); if (z && z > d && gap(d, z) <= 31) { l = days([d, z]); rest = rest.replace(r2[0], '\u0001'); } }
      return [l, rest.replace(/\u0001\s*까지/, ' 마감 ').replace('\u0001', ' '), yr ? '매년' : '없음', flag];
    }
    return null;
  }
  function time(s) { // [시작, 끝, 남은 글]
    const A = '(오전|오후|아침|저녁|밤|새벽|낮|점심|AM|PM|am|pm)?\\s*', T = A + '(?:(\\d{1,2})\\s*:\\s*(\\d{2})|(\\d{1,2})\\s*시(?!간)(?:\\s*(\\d{1,2})\\s*분|\\s*(반))?)\\s*(AM|PM|am|pm)?';
    const one = (g, h0) => { let ap = g[0] || g[6] || '', h = +(g[1] ?? g[3]), n = g[1] != null ? +g[2] : g[4] ? +g[4] : g[5] ? 30 : 0; if (h > 24 || n > 59) return null;
      const pm = /오후|저녁|밤|낮|점심|pm/i.test(ap), am = /오전|아침|새벽|am/i.test(ap);
      if (pm && h < 12 && !(/낮|점심/.test(ap) && h > 9)) h += 12; else if (/밤/.test(ap) && h === 12) h = 0; else if (am && h === 12) h = 0;
      else if (!ap && h0 != null && h < 12 && h * 60 + n < h0) h += 12; else if (!ap && h0 == null && g[1] == null && h >= 1 && h <= 6) h += 12; // "3시"는 오후로 본다
      return h === 24 ? null : p2(h) + ':' + p2(n); };
    const m = s.match(new RegExp(T + '(?:\\s*(?:부터)?\\s*[~\\-–—∼〜]\\s*' + T + '|\\s*부터\\s*' + T + ')?')); if (!m) return ['', '', s];
    const a = one(m.slice(1, 8)); if (!a) return ['', '', s];
    const g = m[9] != null || m[11] != null ? m.slice(8, 15) : m[16] != null || m[18] != null ? m.slice(15, 22) : null, e = g ? one(g, +a.slice(0, 2) * 60 + +a.slice(3)) || '' : '';
    return [a, e > a ? e : '', s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length).replace(/^\s*(까지|부터|에)(?![가-힣])/, '')];
  }
  const tidy = s => s.replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/^[\s\-–—~•·●○■□▶▷★☆※*✔✓✅📅📌🗓️⏰📍:,.|/)\]]+|[\s\-–—~:,|/(\[]+$/gu, '').replace(/^(?:\d{1,2}[.)]\s+|에\s+|은\s+|는\s+)/, '').replace(/^마감\s+(.+)$/, '$1 마감').replace(/(?:(?:이|가)\s+|\s+)(있어요|있습니다|있음|있어)[.!~]*$/, '').replace(/\s*(입니다|이에요|예요)[.!~]*$/, '').replace(/\s+/g, ' ').trim();
  const push = (l, x) => { last = l.map(d => ({ title: '', s: '', e: '', rep: '없음', place: '', raw: row, n: l.length, ...x, d })); out.push(...last); };
  for (let s of text.replace(/\r/g, '').split('\n')) {
    s = s.trim(); if (!s) { if (!lab) setHead(''); continue; }
    let m; row = s;
    if ((m = s.match(/^-{3,}\s*(.+?)\s*-{3,}$/)) || (m = s.match(/^(20\d\d년 \d{1,2}월 \d{1,2}일 [일월화수목금토]요일)$/) && /\[(오전|오후) \d/.test(text) ? [0, s] : null)) { const d = date(m[1]); if (d) { today = d[0][0]; cur = null; } continue; } // 카카오톡 날짜 줄
    s = s.replace(/^\[[^\]]{1,20}\]\s*\[(?:오전|오후)\s*\d{1,2}:\d{2}\]\s*/, ''); // 카카오톡 보낸 사람과 시각
    if (m = s.match(/^(20\d\d)[.년]\s*(\d{1,2})[.월]\s*(\d{1,2})[.일]?\s*(?:오전|오후)\s*\d{1,2}:\d{2},\s*[^:]{1,20}\s:\s*(.*)$/)) { today = ok(+m[1], +m[2], +m[3]) || today; s = m[4]; }
    row = s; if (!s) continue;
    const L = s.match(/^[^가-힣\w]*(일\s*시|날\s*짜|일\s*자|시\s*간|장\s*소|위\s*치|제\s*목|행사명|모임명|일정명?|내\s*용|안\s*건|주\s*제|준비물|참석자?|문의|비고|회비)\s*[:：]\s*(.*)$/), k = L && L[1].replace(/\s/g, '');
    if (L) {
      lab = true; const v = L[2].trim();
      if (/일시|날짜|일자/.test(k)) { const d = date(v), t = time(d ? d[1] : v); if (d) { cur = null; push(d[0], { s: t[0], e: t[1], rep: d[2], bad: d[3], title: head || tidy(t[2]) }); head = ''; } }
      else if (k === '시간') { const t = time(v); if (last) last.forEach(x => { x.s = t[0]; x.e = t[1]; }); }
      else if (/장소|위치/.test(k)) { if (last) last.forEach(x => x.place = v); }
      else if (/제목|행사명|모임명|일정/.test(k)) { const d = date(v); if (d) { const t = time(d[1]); push(d[0], { s: t[0], e: t[1], rep: d[2], bad: d[3], title: tidy(t[2]) }); } else if (last && !last[0].title) last.forEach(x => x.title = tidy(v)); else { head = tidy(v); } }
      else if (/내용|안건|주제/.test(k) && last && !last[0].title) last.forEach(x => x.title = tidy(v)); else note(s);
      continue;
    }
    const d = date(s), t = time(d ? d[1] : s); let rest = t[2], place = '';
    if (m = rest.match(/(?:장소\s*[:：]?\s*|@\s*|📍\s*)([^,()]+)/)) { place = m[1].trim(); rest = rest.replace(m[0], ' '); }
    const title = tidy(rest);
    if (d) {
      const x = { s: t[0], e: t[1], rep: d[2], bad: d[3], place };
      if (title) { push(d[0], { ...x, title }); cur = null; setHead(''); }
      else if (head) { push(d[0], { ...x, title: head }); head = ''; cur = null; }
      else { cur = d[0][0]; last = null; if (t[0] || d[0].length > 1) { push(d[0], x); cur = null; } else cur = d[0][0]; }
    } else if (last && !last[0].title && title) { last.forEach(x => { x.title = title; if (t[0] && !x.s) { x.s = t[0]; x.e = t[1]; } if (place) x.place = place; }); }
    else if (!t[0] && HI.test(s)) skip.push(s);
    else if (last && (lab || (DESC.test(s) && (!t[0] || /까지/.test(s))))) note(s);
    else if (cur && last && !t[0] && !last[0].place && title.length < 15 && AT.test(title)) last.forEach(x => x.place = title);
    else if (cur && title) { const c = cur; push([c], { s: t[0], e: t[1], place, title }); }
    else if (t[0] && title) push([last ? last[0].d : pick], { s: t[0], e: t[1], place, title, no: !last });
    else if (title && !lab) setHead(title.replace(/^\[(.*)\]$/, '$1'));
    else if (t[0] && last) last.forEach(x => { if (!x.s) { x.s = t[0]; x.e = t[1]; } });
  }
  if (!out.length && head) { row = head; push([pick], { title: head, no: true }); } else if (head) skip.push(head);
  const res = out.map(x => ({ ...x, title: x.title || '제목 없는 일정', memo: (x.memo || []).join('\n') })); res.skip = skip; return res;
}
