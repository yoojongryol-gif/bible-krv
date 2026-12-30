{
/* ---------- 도구 ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const p2 = n => String(n).padStart(2, '0');
const ymd = (d = new Date()) => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const toD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (s, n) => { const d = toD(s); d.setDate(d.getDate() + n); return ymd(d); };
const gap = (a, b) => Math.round((toD(b) - toD(a)) / 864e5);
const DOW = '일월화수목금토';
const kd = s => { const d = toD(s); return (d.getFullYear() !== new Date().getFullYear() ? d.getFullYear() + '년 ' : '') + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')'; };
const won = n => Number(n || 0).toLocaleString('ko-KR') + '원';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const items = doc => Object.entries(Store.get(doc).i || {}).filter(([, v]) => v).map(([id, v]) => ({ id, ...v }));
const btn = (a, label, cls = 'btn2', data = '') => `<button type="button" class="${cls}" data-a="${a}" ${data}>${label}</button>`;
const ICON = { today: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z', bible: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M12 6v5M10 8h4', memorize: 'M5 5h14v11H9l-4 4zM9 9h6M9 12h3', notes: 'M5 19l1-4L16 5l3 3L9 18zM14 7l3 3', log: 'M5 5h6v6H5zM13 5h6v6h-6zM5 13h6v6H5zM13 13h6v6h-6z', stat: 'M5 19V11M10 19V5M15 19v-6M20 19V8', manage: 'M5 7h8M17 7h2M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5 17h2M11 17h8M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0', health: 'M12 20 5 13a4.5 4.5 0 0 1 7-5.6A4.5 4.5 0 0 1 19 13z', cal: 'M5 6h14v13H5zM5 10h14M9 4v4M15 4v4' };

/* ---------- 설정과 소주제 ---------- */
// 대분류 안의 소분류. 메뉴, 오늘 화면, 설정 화면이 모두 이 표를 따른다
// 가계부는 다이어리의 가계부 칸과 통계의 가계부에서만 보인다 (오늘, 전체 보기에는 넣지 않는다)
const GROUP = { 성경: ['read', 'mem', 'note'], 다이어리: ['work', 'dday', 'event', 'todo', 'meet', 'diary', 'routine', 'study'], 건강: ['exercise', 'weight'] };
const TOPICS = { org: '조직·종목·회의 이름', work: '업무판', reg: '정기 업무', meet: '회의·메모', jot: '메모', weight: '몸무게', exercise: '운동', ledger: '가계부', fixed: '고정지출', event: '일정', todo: '할일', diary: '일기', dday: '디데이', routine: '루틴', study: '공부' };
const HOME = { read: '성경 1독', mem: '계시록 암송', note: '묵상 기록', weight: '몸무게', exercise: '운동', dday: '디데이', event: '일정', todo: '할일', work: '업무판', meet: '회의·메모', routine: '루틴', diary: '일기', study: '공부' };
const set = () => ({ goal: '2027-12-31', order: 'ot', per: 3, rate: 0.9, font: 19, fs: 1, hide: {}, ...Store.get('settings') });
const on = k => !set().hide[k];
const UI = { tab: 'today', topic: 'routine', sv: 'month', sd: ymd(), sf: '', cd: ymd(), cv: 'month', cf: '', addK: null, ptOff: {}, scope: 'day', month: ymd().slice(0, 7), b: 65, c: 0, sel: [], stage: 1, hide: 1, q: null, edit: null, draft: {}, open: new Set() };

/* ---------- 성경 ---------- */
const cache = {};
async function book(b) {
  if (!cache[b]) {
    const r = await fetch(window.PWA ? PWA.data + encodeURIComponent(BOOKS[b][0]) + '.json' : 'bible/b' + b + '.json'); if (!r.ok) throw Error('load');
    const j = await r.json(); cache[b] = window.PWA ? j.chapters.map(c => c.verses.map(v => v.text.trim())) : j;
  }
  return cache[b];
}
const isGap = t => t === '(없음)' || t === '상동' || /^\[?\d+절\]?과 (같음|동일함)\]?$/.test(t);
// 예수님이 직접 하신 말씀만 빨갛게 (red.js, v 는 1부터)
function redText(b, c, v, t) {
  const r = typeof RED === 'undefined' ? 0 : RED[b]?.[c + 1]?.[v]; if (!r || !t) return esc(t);
  if (r === 1) return `<span class="jw">${esc(t)}</span>`;
  let s = '', p = 0; for (let i = 0; i < r.length; i += 2) { s += esc(t.slice(p, r[i])) + `<span class="jw">${esc(t.slice(r[i], r[i + 1]))}</span>`; p = r[i + 1]; }
  return s + esc(t.slice(p));
}
// 고른 절을 3-5, 8 처럼 줄여 적고, 보낼 글을 만든다
const vRange = s => s.reduce((a, v) => { const l = a.at(-1); l && l[1] === v - 1 ? l[1] = v : a.push([v, v]); return a; }, []).map(([x, y]) => x === y ? x : x + '-' + y).join(', ');
const vAll = () => cache[UI.b][UI.c].map((t, i) => isGap(t) ? 0 : i + 1).filter(Boolean);
function vShare() {
  const { b, c } = UI, s = UI.sel.filter(v => vAll().includes(v)), all = s.length > 1 && s.length === vAll().length;
  return s.map(v => (s.length > 1 ? v + ' ' : '') + cache[b][c][v - 1]).join('\n') + `\n(${all ? refName(b, c) : `${BOOKS[b][0]} ${c + 1}:${vRange(s)}`})`;
}
const gapText = t => t === '(없음)' ? '이 절은 본문이 없습니다.' : '앞 절에 함께 실려 있습니다.';
const refName = (b, c, v) => `${BOOKS[b][0]} ${c + 1}${b === 18 ? '편' : '장'}${v == null ? '' : ' ' + v + '절'}`;
const CH = BOOKS.flatMap((x, b) => Array.from({ length: x[2] }, (_, c) => [b, c]));
const readDoc = () => 'read-' + (set().round || 1);
const readMap = () => Store.get(readDoc()).c || {};
const startAt = () => { const s = set(); return [s.rb ?? (s.order === 'nt' ? 39 : 0), s.rc || 0]; }; // 예전 설정(신약부터)도 이어받는다
function reading() {
  const s = set(), t = ymd(), m = readMap();
  const [sb, sc] = startAt(), at = CH.findIndex(x => x[0] === sb && x[1] === sc), seq = [...CH.slice(at), ...CH.slice(0, at)]; // 정한 곳부터 끝까지, 그다음 처음부터
  const done = seq.filter(([b, c]) => m[b + '-' + c]), today = done.filter(([b, c]) => m[b + '-' + c] === t);
  const left = seq.filter(([b, c]) => !m[b + '-' + c]);
  const days = Math.max(1, gap(t, s.goal) + 1), quota = +s.rq || Math.ceil((left.length + today.length) / days);
  return { done, today, left, quota, list: [...today, ...left.slice(0, Math.max(0, quota - today.length))], days, end: s.rq ? add(t, Math.max(0, Math.ceil((left.length + today.length) / quota) - 1)) : s.goal };
}
/* ---------- 암송 ---------- */
const RV = REV.flatMap((n, c) => Array.from({ length: n }, (_, v) => [c + 1, v + 1]));
const STEP = [0, 1, 3, 7, 14, 30, 60, 120];
const mem = () => Store.get('mem').v || {};
function memo() {
  const t = ymd(), m = mem();
  const learned = RV.filter(([c, v]) => m[c + '-' + v]?.l > 0);
  const due = learned.filter(([c, v]) => m[c + '-' + v].due <= t);
  const newToday = learned.filter(([c, v]) => m[c + '-' + v].on === t).length;
  const fresh = RV.filter(([c, v]) => !(m[c + '-' + v]?.l > 0));
  const next = fresh.slice(0, Math.max(0, set().per - newToday));
  const doneToday = learned.filter(([c, v]) => m[c + '-' + v].at === t).length;
  return { learned, due, next, newToday, fresh, doneToday };
}
const rvText = (c, v) => cache[65] ? cache[65][c - 1][v - 1] : '';

/* ---------- 듣기 ---------- */
let playing = null;
function stopTalk() { playing = null; try { speechSynthesis.cancel(); } catch (e) {} mark(); }
function talk(list, i = 0) {
  if (!('speechSynthesis' in window)) return toast('이 화면에서는 소리로 들을 수 없습니다.');
  const me = playing = { list, i }; speechSynthesis.cancel();
  const go = () => {
    if (playing !== me) return;
    if (me.i >= list.length) { playing = null; return render(); }
    const x = list[me.i], u = new SpeechSynthesisUtterance(x.text);
    u.lang = 'ko-KR'; u.rate = +set().rate; const v = speechSynthesis.getVoices().find(v => /^ko/i.test(v.lang)); if (v) u.voice = v;
    u.onend = () => { if (playing === me) { me.i++; go(); } };
    u.onerror = e => { if (playing === me) { playing = null; render(); if (!/interrupted|cancell?ed/.test(e.error)) toast('소리를 재생하지 못했습니다. 다시 눌러 주세요.'); } };
    me.cur = u; speechSynthesis.speak(u); mark(x.key);
  };
  render(); go();
}
function mark(key) { document.querySelectorAll('.v').forEach(e => e.classList.toggle('now', key != null && e.dataset.v === String(key))); }

/* ---------- 입력 양식: 소주제마다 칸만 정하면 저장, 고치기, 지우기가 따라온다 ---------- */
const CATS = ['식비', '생활', '교통', '주거·통신', '의료', '교육', '경조사', '헌금', '여가', '급여', '기타'];
const SHORT = ['sh', '달력에 보일 짧은 이름 (안 적어도 됩니다)', 'text', 'data-opt="1" maxlength="12" placeholder="예: 기체반"', 1];
const PAYS = ['신한카드', '국민카드', '신한 체크카드', '계좌이체', '현금'];
const pays = () => set().pays || PAYS;
const payOpt = v => ['', ...pays(), ...(v && !pays().includes(v) ? [v] : [])]; // 예전에 손으로 적은 이름도 그대로 둔다
const ORGK = ['조직', '종목', '회의'], ST = ['해야 할 일', '지시함', '진행 중', '점검', '막힘', '완료'], EMPTY = '공석', ETC = '공통';
const orgs = k => items('org').filter(x => k ? x.kind === k : x.kind !== '회의').sort((a, b) => (+a.no || 999) - (+b.no || 999) || ORGK.indexOf(a.kind) - ORGK.indexOf(b.kind) || a.name.localeCompare(b.name));
const orgOpt = v => ['', ...orgs().map(x => x.name), ...(v && !orgs().some(x => x.name === v) ? [v] : [])];
const kindOpt = v => ['회의록', ...orgs('회의').map(x => x.name), ...(v && v !== '회의록' && !orgs('회의').some(x => x.name === v) ? [v] : [])];
const FORMS = {
  weight: { doc: () => 'weight', id: x => x.d, f: [['d', '날짜', 'date'], ['kg', '몸무게(kg)', 'number', 'step="0.1" min="20" max="300" inputmode="decimal"']] },
  exercise: { doc: x => 'ex-' + x.d.slice(0, 4), f: [['d', '날짜', 'date'], ['name', '종목', 'text', 'placeholder="예: 스쿼트"'], ['min', '시간(분)', 'number', 'min="0" inputmode="numeric" data-opt="1"'], ['sets', '세트', 'number', 'min="0" inputmode="numeric" data-opt="1"'], ['memo', '메모', 'text', 'data-opt="1"', 1]] },
  ledger: { doc: x => 'led-' + x.d.slice(0, 7), f: [['d', '날짜', 'date'], ['k', '구분', ['지출', '수입']], ['amt', '금액(원)', 'number', 'min="1" inputmode="numeric"'], ['cat', '분류', CATS], ['pay', '결제수단', payOpt, 'data-opt="1"'], ['memo', '내용', 'text', 'data-opt="1"', 1]] },
  fixed: { doc: () => 'fixed', f: [['name', '내용', 'text', 'placeholder="예: 인터넷 요금"', 1], ['amt', '한 달 금액(원)', 'number', 'min="1" inputmode="numeric"'], ['day', '나가는 날(1~31)', 'number', 'min="1" max="31" inputmode="numeric" data-opt="1" placeholder="예: 25"'], ['cat', '분류', CATS], ['pay', '결제수단', payOpt, 'data-opt="1"']] },
  event: { doc: () => 'event', f: [['title', '일정', 'text', '', 1], ['d', '날짜', 'date'], ['s', '시작', 'time', 'data-opt="1"'], ['e', '끝', 'time', 'data-opt="1"'], ['rep', '반복', ['없음', '매일', '매주', '매월', '매년']], ['place', '장소', 'text', 'data-opt="1"', 1], ['memo', '자세한 내용', 'area', 'data-opt="1"', 1], SHORT], more: ['memo'] },
  todo: { doc: () => 'todo', f: [['title', '할일', 'text', '', 1], ['due', '기한', 'date', 'data-opt="1"'], ['imp', '중요도', ['보통', '높음']], SHORT] },
  diary: { doc: x => 'dia-' + x.d.slice(0, 7), id: x => x.d, f: [['d', '날짜', 'date'], ['text', '오늘 하루', 'area', '', 1]] },
  dday: { doc: () => 'dday', f: [['title', '이름', 'text', 'placeholder="예: 시험, 결혼기념일"', 1], ['d', '날짜', 'date'], ['kind', '세는 방법', ['남은 날', '매년', '시작한 날부터']]] },
  routine: { doc: () => 'routine', f: [['name', '루틴 이름', 'text', 'placeholder="예: 독서"', 1]] },
  org: { doc: () => 'org', f: [['name', '이름', 'text', 'maxlength="30"', 1], ['kind', '구분', ORGK], ['who', '담당자', 'text', 'data-opt="1" maxlength="30" placeholder="비었으면 공석"'], ['no', '보이는 차례', 'number', 'min="1" inputmode="numeric" data-opt="1"'], ['memo', '상태나 메모', 'text', 'data-opt="1" maxlength="200" placeholder="예: 3월 시작 예정"', 1], ['duty', '맡은 업무 (한 줄에 하나)', 'area', 'data-opt="1"', 1], ['ref', '참고 메모', 'area', 'data-opt="1"', 1]], more: ['duty', 'ref', 'no'] },
  work: { doc: () => 'work', f: [['title', '업무', 'text', '', 1], ['org', '조직·종목', orgOpt, 'data-opt="1"'], ['who', '담당자', 'text', 'data-opt="1" maxlength="30"'], ['st', '단계', ST], ['o', '지시한 날', 'date', 'data-opt="1"'], ['due', '마감일', 'date', 'data-opt="1"'], ['chk', '다음 점검일', 'date', 'data-opt="1"'], ['memo', '자세한 내용', 'area', 'data-opt="1"', 1]], more: ['st', 'o', 'chk', 'memo'] },
  reg: { doc: () => 'reg', f: [['title', '정기 업무', 'text', 'placeholder="예: 장비 점검"', 1], ['org', '조직·종목', orgOpt, 'data-opt="1"'], ['cat', '묶음', 'text', 'data-opt="1" maxlength="20" placeholder="예: 점검"'], ['rep', '마감', ['매주', '매월', '매년']], ['wd', '요일', [...'월화수목금토일']], ['mon', '월', 'number', 'min="1" max="12" inputmode="numeric" data-opt="1" placeholder="1~12"'], ['dom', '일 (말일은 31)', 'number', 'min="1" max="31" inputmode="numeric" data-opt="1" placeholder="1~31"'], ['ld', '며칠 전부터 알릴지', 'number', 'min="0" max="60" inputmode="numeric" data-opt="1" placeholder="비우면 알아서"'], ['memo', '자세한 내용', 'area', 'data-opt="1"', 1]], more: ['ld', 'memo'], show: (n, v) => n === 'wd' ? v === '매주' : n === 'mon' ? v === '매년' : n === 'dom' ? v !== '매주' : true },
  meet: { doc: x => 'mtg-' + x.d.slice(0, 7), f: [['title', '제목', 'text', '', 1], ['d', '날짜', 'date'], ['kind', '회의', kindOpt], ['who', '참석자', 'text', 'data-opt="1"', 1], ['text', '회의 내용', 'area', 'data-opt="1" class="tall"', 1], ['dec', '결정한 것 (한 줄에 하나)', 'area', 'data-opt="1"', 1], ['task', '할 일 (한 줄에 하나)', 'area', 'data-opt="1" placeholder="예: 1월 5일까지 장소 예약 (담당: 홍길동)"', 1]], more: ['who', 'dec', 'task'] },
  jot: { doc: x => 'jot-' + x.d.slice(0, 7), f: [['title', '제목', 'text', '', 1], ['d', '날짜', 'date'], ['text', '메모', 'area', 'class="tall"', 1]] },
  study: { doc: () => 'study', f: [['q', '앞면(질문)', 'text', '', 1], ['a', '뒷면(답)', 'area', '', 1]] }
};
const LABEL = { weight: '몸무게 저장', exercise: '운동 저장', ledger: '내역 저장', fixed: '고정지출 저장', event: '일정 저장', todo: '할일 추가', diary: '일기 저장', dday: '디데이 저장', routine: '루틴 추가', study: '카드 추가', org: '이름 저장', work: '업무 저장', reg: '정기 업무 저장', meet: '회의록 저장', jot: '메모 저장' };
function pastPick() { // 전에 적은 일정: 같은 일정은 한 번만, 최근 것부터
  if (!UI.pick) return btn('pick1', '지난 일정 불러오기', 'btn2 full') + (UI.copy ? '' : btn('pasteEv', '복사한 글 붙여 넣기', 'btn2 full'));
  const q = (UI.draft.pq || '').trim(), seen = new Set(), t = ymd();
  const l = items('event').sort((x, y) => (x.d > t) - (y.d > t) || (x.d > t ? x.d.localeCompare(y.d) : y.d.localeCompare(x.d))).filter(e => { const key = [e.title, e.s, e.e, e.place].join('|'); return !seen.has(key) && seen.add(key); });
  const f = l.filter(e => !q || (e.title + ' ' + (e.place || '')).includes(q));
  return `<div class="full past"><div class="row sp"><b>지난 일정</b>${btn('pick1', '접기', 'link')}</div>${l.length > 6 ? `<input id="pq" type="search" placeholder="제목이나 장소로 찾기" aria-label="지난 일정 찾기" value="${esc(UI.draft.pq || '')}">` : ''}${f.slice(0, 12).map(e => `<button type="button" data-a="load" data-id="${esc(e.id)}"><span>${esc(e.title)}</span><small>${[md(e.d), e.s && e.s + (e.e ? '~' + e.e : ''), esc(e.place || '')].filter(Boolean).join(', ')}</small></button>`).join('') || none(l.length ? '찾는 일정이 없습니다.' : '아직 적은 일정이 없습니다.')}${f.length > 12 ? '<small>최근 12개만 보입니다. 제목으로 찾아 보세요.</small>' : ''}</div>`;
}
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
// 붙여 넣은 글 나누기: 때가 정해진 것은 일정, 기한 안에 할 것은 할일, 말로 된 것은 메모(평소에는 빼 둔다)
const PK = ['일정', '할일', '메모'], END = '[\\s.!~ㅎㅋ^]*$';
function cutLines(t) { // 한 줄에 길게 이어진 글을 문장과 날짜마다 나눈다
  return t.split('\n').flatMap(l => l.length > 45 ? l.split(/(?<=[가-힣)][.!?])\s+/) : [l]).flatMap(l => l.split(/[,;]\s*(?=\d{1,2}\s*월\s*\d{1,2}\s*일|\d{1,2}\/\d{1,2}(?!\d))/).reduce((a, x) => { const p = a.at(-1); p != null && !/[가-힣]{2}/.test(p.replace(/[월일오전후시분요토화수목금\s\d]/g, '')) ? a[a.length - 1] = p + ', ' + x : a.push(x); return a; }, [])).join('\n');
}
function sortOne(x) {
  const raw = x.raw || x.title; let k = '일정', title = x.title.replace(new RegExp('\\s*(?:을|를|이|가)?\\s*(?:진행합니다|진행됩니다|열립니다|할\\s*예정입니다|예정입니다|하겠습니다|합니다|있겠습니다)' + END), '').trim() || x.title, memo = x.memo || '';
  const ask = title.replace(/\s*마감$/, '').replace(new RegExp('\\s*(?:을|를)?\\s*(?:해\\s*주시기\\s*바랍니다|주시기\\s*바랍니다|바랍니다|부탁\\s*드립니다|부탁드려요|부탁해요|해\\s*주세요|하세요|주세요)' + END), '').trim(), by = /(까지|마감|기한)/.test(raw), doing = /(제출|신청|등록|납부|입금|송금|결제|구매|구입|확인|연락|전화|보고|작성|회신|답장|준비|취합|하기|사기|챙기기|보내기)$/.test(ask.replace(/\s*마감$/, ''));
  if (x.rep === '없음' && x.n === 1 && (x.s ? by && !x.e && doing : by || doing)) { k = '할일'; title = (ask.replace(/\s*마감$/, '') || ask || title) + (x.s ? ` (${x.s}까지)` : ''); }
  else if (!x.s && x.rep === '없음' && new RegExp('(요|죠|니다|까|[?])' + END).test(title)) k = '메모';
  if (title.length > 28 && k !== '메모') { const p = title.search(/[,(;:]|\s-\s|\s(?:및|그리고|관련)\s/), w = title.slice(0, 25).replace(/\s+\S*$/, ''); memo = [raw, memo].filter(Boolean).join('\n'); title = (p > 3 && p < 28 ? title.slice(0, p) : w).trim(); }
  return { ...x, title, memo, k };
}
function pasteList(d) {
  try {
    const l = readEvents(cutLines(UI.draft.pt || ''), ymd(), d), o = l.slice(0, 60).map((x, i) => { const y = sortOne(x), k = UI.ptOff['k' + i] || y.k; return { ...y, k, dup: k === '일정' ? items('event').some(z => z.title === y.title && z.d === y.d && (z.s || '') === y.s) : k === '할일' && items('todo').some(z => z.title === y.title && (z.due || '') === y.d) }; });
    o.skip = l.skip || []; return o;
  } catch (e) { return []; } // 오래된 아이폰에서 읽지 못해도 앱은 멈추지 않는다
}
const ptOffOf = (l, i) => UI.ptOff[i] ?? (l[i].dup || (l[i].k === '메모' && !UI.ptOff['k' + i]));
function pasteView(d) { // 넣기 전에 읽은 결과를 종류별로 보여 준다. 누르면 빠지고, 종류를 바꿀 수 있다
  const l = pasteList(d), on = l.filter((x, i) => !ptOffOf(l, i));
  if (/"(docs|data)"\s*:/.test(UI.draft.pt || '')) return `<p>일정 글이 아니라 앱 기록입니다.</p>${btn('ptRec', '기록으로 가져오기', 'btn')}`;
  if (!(UI.draft.pt || '').trim()) return none('카톡이나 문자에서 복사한 글을 위 칸에 붙여 넣으면, 일정과 할일로 나누어 아래에 보여 드립니다.');
  const row = (x, i) => `<div class="item">${chk('ptTog', `<b>${esc(x.title)}</b><br><small>${kd(x.d)}${x.k === '할일' ? '까지' : ''} ${x.k === '일정' && x.s ? x.s + (x.e ? '~' + x.e : '') : ''}${x.k === '일정' && x.rep !== '없음' ? ' ' + x.rep : ''}${x.k === '일정' && x.place ? ' · ' + esc(x.place) : ''}</small>${x.memo ? `<br><small>내용: ${esc(x.memo.replace(/\n/g, ' / ').slice(0, 60))}${x.memo.length > 60 ? '…' : ''}</small>` : ''}${x.dup ? '<br><small>이미 있습니다.</small>' : x.no && x.k !== '메모' ? '<br><small class="danger">글에서 날짜를 찾지 못해 고른 날짜로 넣습니다.</small>' : x.bad ? '<br><small class="danger">글에 적힌 요일과 날짜가 맞지 않습니다.</small>' : ''}`, !ptOffOf(l, i), `data-n="${i}"`)}<select class="ptk" data-ptk="${i}" aria-label="종류">${PK.map(k => `<option ${k === x.k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>`;
  return (l.length ? PK.map(k => { const g = l.map((x, i) => [x, i]).filter(([x]) => x.k === k); return g.length ? `<div><h3>${k} <small>${g.length}건${k === '메모' ? ', 필요하면 체크하세요' : ''}</small></h3>${g.map(([x, i]) => row(x, i)).join('')}</div>` : ''; }).join('') : none('일정을 찾지 못했습니다. "1월 5일 오후 2시 치과"처럼 적어 주세요.')) + (l.skip?.length ? fold('pt-skip', `<small>넣지 않는 글 ${l.skip.length}줄</small>`, l.skip.map(x => `<p><small>${esc(x)}</small></p>`).join('')) : '') + (on.length ? btn('ptAdd', PK.map(k => [k, on.filter(x => x.k === k).length]).filter(x => x[1]).map(([k, n]) => `${k} ${n}건`).join(', ') + ' 넣기', 'btn') : '');
}
const pasteBox = d => `<div class="stack paste" data-pd="${d}"><label>복사한 글 붙여 넣기<textarea id="pt" placeholder="예: 1월 5일(화) 오후 2시 치과">${esc(UI.draft.pt || '')}</textarea></label><div id="ptv" class="stack">${pasteView(d)}</div>${btn('pasteEv', '붙여 넣기 닫기')}</div>`;
function form(k, pre = 'f', date = ymd()) {
  if (k === 'event' && UI.paste && !UI.edit && !UI.copy) return pasteBox(date);
  const F = FORMS[k], ed = UI.edit?.k === k ? UI.edit.x : null;
  const cp = !ed && UI.copy?.k === k ? UI.copy.x : null; // 복사한 상태: 내용은 채우고 날짜는 지금 고른 날로 둔다
  const val = n => cp ? n === 'd' ? (pre === 'f' ? (UI.copy.load ? ymd() : cp.d) : date) : cp[n] ?? '' : ed ? ed[n] ?? '' : n === 'd' || (n === 'due' && pre[0] === 'c') ? date : /^(work|reg)$/.test(k) && n === 'org' && UI.wo && UI.wo !== ETC ? UI.wo : k === 'meet' && n === 'kind' && UI.mk && UI.mk !== '메모' ? UI.mk : '';
  const sel = t => typeof t === 'function';
  return `<form class="form" data-form="${k}" data-pre="${pre}" novalidate>${cp ? `<p class="full dim"><b>${esc(cp.title)}</b> 일정을 ${UI.copy.load ? '불러왔습니다. 날짜를 확인하고 추가해 주세요.' : '복사했습니다. 날짜나 내용을 바꿔 저장하면 새 일정이 하나 더 생깁니다.'}</p>` : ''}${k === 'event' && !ed && (!cp || UI.copy.load) ? pastPick() : ''}${(fs => { const m = F.more || [], a = fs.filter(([n]) => !m.includes(n)), z = fs.filter(([n]) => m.includes(n)), used = z.some(x => x[2]); return a.map(x => x[1]).join('') + (z.length ? `<details class="fold full" ${used || FD['m-' + k] ? 'open' : ''} data-fold="${used ? '' : 'm-' + k}"><summary>더 적기 <small>${F.f.filter(([n]) => m.includes(n)).map(x => x[1].replace(/ \(.*/, '')).join(', ')}</small></summary><div class="form">${z.map(x => x[1]).join('')}</div></details>` : ''); })(F.f.filter(([n]) => !F.show || F.show(n, UI.draft[`${pre}-${k}-rep${ed ? '-' + ed.id : ''}`] ?? (ed?.rep || '매주'))).map(([n, l, t, at = '', full]) => {
    const id = cp ? `copy-${k}-${n}` : `${pre}-${k}-${n}${ed ? '-' + ed.id : ''}`, v = UI.draft[id] ?? val(n);
    const el = Array.isArray(t) || sel(t) ? `<select id="${id}" data-n="${n}" ${sel(t) ? at : ''}>${(sel(t) ? t(v) : t).map(o => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(o) || (n === 'org' ? ETC : '고르지 않음')}</option>`).join('')}</select>`
      : t === 'area' ? `<textarea id="${id}" data-n="${n}" ${at}>${esc(v)}</textarea>`
      : `<input id="${id}" data-n="${n}" type="${t}" ${at} value="${esc(v)}">`;
    return [n, `<label class="${full ? 'full' : ''}">${l}${el}</label>`, !!v && !(k === 'org' && n === 'no')];
  }))}<div class="row full"><button class="btn grow">${ed ? '고친 내용 저장' : cp ? (UI.copy.load ? '일정 추가' : '복사한 일정 추가') : LABEL[k]}</button>${ed ? btn('cancelEdit', '취소') : cp ? btn('endCopy', '닫기') : ''}</div></form>`;
}
function endCopy() { UI.copy = null; UI.paste = false; UI.ptOff = {}; UI.pick = false; delete UI.draft.pq; Object.keys(UI.draft).filter(k => k.startsWith('copy-')).forEach(k => delete UI.draft[k]); }
function submit(fm) {
  const k = fm.dataset.form, F = FORMS[k], x = {}; let bad = null;
  fm.querySelectorAll('[data-n]').forEach(e => {
    let v = e.value.trim();
    if (e.type === 'number' && v) v = Number(v);
    if (!bad && ((v === '' && !e.dataset.opt) || !e.checkValidity())) bad = e;
    x[e.dataset.n] = v;
  });
  if (bad) { bad.focus(); return toast(`${bad.closest('label').firstChild.textContent} 칸을 확인해 주세요.`); }
  if (k === 'event' && x.s && x.e && x.e < x.s) return toast('끝나는 시간이 시작보다 빠릅니다.');
  const ed = UI.edit?.k === k ? UI.edit.x : null, id = F.id ? F.id(x) : ed ? ed.id : uid();
  const cp = !ed && UI.copy?.k === k, pre0 = fm.dataset.pre === 'f' && UI.copy?.load;
  if (cp && items(F.doc(x)).some(y => F.f.every(([n]) => (y[n] ?? '') === x[n]))) return toast('똑같은 일정이 이미 있습니다. 날짜나 내용을 바꿔 주세요.');
  if (k === 'reg') { if (x.rep !== '매주' && !x.dom) return toast('마감하는 날을 적어 주세요.'); if (x.rep === '매년' && !x.mon) return toast('마감하는 달을 적어 주세요.'); }
  if (k === 'org' && items('org').some(y => y.name === x.name && y.id !== id)) return toast('같은 이름이 이미 있습니다.');
  fm.querySelectorAll('[data-n]').forEach(e => delete UI.draft[e.id]);
  UI.edit = null; if (cp) { UI.copy.x = x; if (pre0) UI.draft['copy-event-d'] = x.d; } else UI.addK = null;
  if (k === 'diary' && !ed) { const old = items(F.doc(x)).find(y => y.id === id); if (old) x.text = old.text + '\n' + x.text; }
  if (k === 'fixed') { // 금액을 바꾸면 지난달까지의 합계는 그대로 두고 이번 달부터 새 금액으로 센다
    const m = ymd().slice(0, 7); x.from = ed ? ed.from : m; x.to = ed ? ed.to || '' : '';
    if (ed && +ed.amt !== x.amt && ed.from < m) { x.from = m; Store.patch('fixed', { i: { [id]: { to: prevM(m) }, [uid()]: x } }); return toast('이번 달부터 새 금액으로 바뀝니다.'); }
  }
  if (ed && (F.doc(ed) !== F.doc(x) || ed.id !== id)) Store.patch(F.doc(ed), { i: { [ed.id]: null } });
  if (k === 'org') { // 이름을 바꾸면 그 이름으로 적은 업무와 회의록도 함께 바꾼다
    if (ed && ed.name !== x.name) { const I = {}; if (ed.kind !== '회의') items('work').filter(y => y.org === ed.name).forEach(y => I[y.id] = { org: x.name }); const G = {}; if (ed.kind !== '회의') items('reg').filter(y => y.org === ed.name).forEach(y => G[y.id] = { org: x.name }); if (Object.keys(G).length) Store.patch('reg', { i: G }); if (Object.keys(I).length) Store.patch('work', { i: I }); else if (ed.kind === '회의') Store.ids('mtg-').forEach(doc => { const J = {}; items(doc).filter(y => y.kind === ed.name).forEach(y => J[y.id] = { kind: x.name }); if (Object.keys(J).length) Store.patch(doc, { i: J }); }); if (UI.wo === ed.name) UI.wo = x.name; if (UI.mk === ed.name) UI.mk = x.name; }
  }
  if (k === 'reg') { if (!ed) x.from = ymd(); }
  if (k === 'work') { if (x.st === '지시함' && !x.o) x.o = ymd(); x.done = x.st === '완료' ? ed?.done || ymd() : null; }
  if (/^(meet|jot)$/.test(k)) { if (ed?.pin) x.pin = ed.pin; if (!ed) x.pin = null; UI.mo = id; UI.ex = null; keepDraft(); }
  if (k === 'study' && !ed) { x.l = 0; x.due = ymd(); }
  Store.patch(F.doc(x), { i: { [id]: x, ...(k === 'exercise' && id !== 'ck-' + x.d && items(F.doc(x)).some(y => y.id === 'ck-' + x.d) ? { ['ck-' + x.d]: null } : {}) } });
  if (x.d && k === 'ledger') UI.month = x.d.slice(0, 7);
  toast(cp ? '추가했습니다. 날짜를 바꿔 또 추가할 수 있습니다.' : '저장했습니다.');
}
const find = (k, id, d) => items(FORMS[k].doc({ d: d || '0000-00-00' })).find(x => x.id === id);
const acts = (k, x) => `${k === 'event' ? btn('copyEv', '복사', 'link', `data-id="${esc(x.id)}"`) : ''}${btn('edit', '고치기', 'link', `data-k="${k}" data-id="${esc(x.id)}" data-d="${esc(x.d || '')}"`)}${btn('del', '지우기', 'link danger', `data-k="${k}" data-id="${esc(x.id)}" data-d="${esc(x.d || '')}"`)}`;

/* ---------- 소주제 자료 ---------- */
const occurs = (e, d) => { if (d < e.d) return false; const a = toD(e.d), b = toD(d); return e.d === d || e.rep === '매일' || (e.rep === '매주' && a.getDay() === b.getDay()) || (e.rep === '매월' && a.getDate() === b.getDate()) || (e.rep === '매년' && e.d.slice(5) === d.slice(5)); };
const evs = d => items('event').filter(e => occurs(e, d)).sort((a, b) => (a.s || '').localeCompare(b.s || ''));
const rng = () => { const t = ymd(); if (UI.scope === 'day') return [t, t]; if (UI.scope === 'week') { const a = add(t, -toD(t).getDay()); return [a, add(a, 6)]; } const y = toD(t); return [t.slice(0, 8) + '01', ymd(new Date(y.getFullYear(), y.getMonth() + 1, 0))]; };
const days = ([a, b]) => Array.from({ length: gap(a, b) + 1 }, (_, i) => add(a, i));
const inR = (d, [a, b]) => d >= a && d <= b;
const exAll = () => Store.ids('ex-').flatMap(items).sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id));
const wts = () => items('weight').sort((a, b) => a.d.localeCompare(b.d));
const led = m => items('led-' + m).sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id));
const prevM = m => add(m + '-01', -1).slice(0, 7);
const fixOn = m => items('fixed').filter(x => (x.from || '') <= m && (!x.to || m <= x.to)).sort((x, y) => (+x.day || 1) - (+y.day || 1) || y.amt - x.amt); // 그 달에 나가는 고정지출
const fixSum = m => fixOn(m).reduce((s, x) => s + +x.amt, 0);
const fixIn = (R, all) => { // 기간 안에 나가는 고정지출. 통계에서는 아직 오지 않은 달을 세지 않는다
  const out = [], now = ymd().slice(0, 7); for (let m = R[0].slice(0, 7); m <= R[1].slice(0, 7) && (all || m <= now); m = add(m + '-28', 5).slice(0, 7)) { const z = +monR(m + '-01')[1].slice(8); fixOn(m).forEach(x => { const d = m + '-' + p2(Math.min(+x.day || 1, z)); if (inR(d, R)) out.push({ ...x, d }); }); } return out;
};
const isFix = (id, x) => x.k !== '수입' && x.k !== 'in' && (/^fixed-/.test(id) || /월 고정지출/.test(x.memo || ''));
const toFix = x => ({ name: (x.memo || '').replace(/\s*\(?월 고정지출\)?\s*/, '').trim() || x.cat || '고정지출', amt: +x.amt, day: +x.d.slice(8), cat: CATS.includes(x.cat) ? x.cat : '기타', pay: x.pay || '', from: x.d.slice(0, 7), to: '' });
const fixSame = x => items('fixed').find(y => y.name === x.name && +y.amt === x.amt && !y.to);
const fixLoose = () => Store.ids('led-').flatMap(id => items(id).filter(x => isFix(x.id, x)).map(x => ({ x, doc: id }))); // 가계부에 섞여 들어간 고정지출
function fixCard(m) {
  const l = fixOn(m), ed = UI.edit?.k === 'fixed', open = UI.addK === 'fixed', lo = fixLoose();
  return card('고정지출', `${+m.slice(5)}월`, (lo.length ? `<div class="stack note"><p>가계부에 고정지출 ${lo.length}건이 매일 지출과 섞여 있습니다. 옮기면 두 번 세지 않고 매달 이어집니다.</p>${btn('fixMove', '고정지출로 옮기기', 'btn')}</div>` : '')
    + (l.length ? `<p><span class="big">${won(fixSum(m))}</span> <small>매달 ${l.length}건</small></p><div>${l.map(x => `<div class="item"><p class="grow"><b>${won(x.amt)}</b> ${esc(x.name)}<br><small>${x.day ? `매달 ${x.day}일 · ` : ''}${esc(x.cat)}${x.pay ? ' · ' + esc(x.pay) : ''}</small></p>${acts('fixed', x)}</div>`).join('')}</div>` : lo.length ? '' : none('보험, 통신비처럼 매달 나가는 돈을 한 번만 적어 두면 달마다 이어집니다.'))
    + (open || ed ? form('fixed') + (ed ? '' : btn('addK', '닫기')) : ''), open || ed ? '' : btn('addK', '+ 적기', 'link', 'data-k="fixed"'));
}
const payBox = () => `<section class="card"><header><h2>결제수단</h2>${btn('payOpen', UI.pay ? '닫기' : '고치기', 'link')}</header>${UI.pay ? `<div>${pays().map((x, i) => `<div class="item"><p class="grow">${esc(x)}</p>${btn('payDel', '빼기', 'link danger', `data-n="${i}"`)}</div>`).join('')}</div><label>새 결제수단<input id="np" maxlength="20" placeholder="예: 삼성카드" value="${esc(UI.draft.np || '')}"></label>${btn('payAdd', '더하기', 'btn')}<small>빼도 이미 적은 내역의 결제수단은 그대로 남습니다.</small>` : `<p class="dim">${esc(pays().join(', '))}</p>`}</section>`;
const sum = (l, k) => l.filter(x => x.k === k).reduce((s, x) => s + x.amt, 0);
const notes = () => Store.ids('note-').map(id => ({ id, ...Store.get(id) })).filter(n => !n.del && n.text).sort((a, b) => (b.ts || 0) - (a.ts || 0));
const AUTO = { read: ['성경 읽기', d => Object.values(readMap()).includes(d)], mem: ['계시록 암송', d => Object.values(mem()).some(x => x && (x.at === d || x.on === d))], note: ['묵상 적기', d => notes().some(n => n.d === d)], ex: ['운동', d => exAll().some(x => x.d === d)] };
const rlog = d => (Store.get('rlog-' + d.slice(0, 7)).d || {})[d] || {};
function routines(d) {
  const off = Store.get('routine').off || {};
  return [...Object.entries(AUTO).map(([id, [name, f]]) => ({ id, name, auto: 1, done: f(d) || !!rlog(d)[id] })), { id: 'pray', name: '기도', done: !!rlog(d).pray }, ...items('routine').map(r => ({ ...r, own: 1, done: !!rlog(d)[r.id] }))].filter(r => !off[r.id]);
}
const todos = () => items('todo').sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (b.imp === '높음') - (a.imp === '높음') || (a.due || '9').localeCompare(b.due || '9'));
const late = x => !x.done && x.due && x.due < ymd();
function ddays(t = ymd()) { // 오늘 기준으로 센 디데이. 다가올 것이 먼저, 지난 것은 뒤
  return items('dday').map(x => {
    let on = x.d; if (x.kind === '매년') { const at = y => ymd(toD(y + x.d.slice(4))); on = at(t.slice(0, 4)); if (on < t) on = at(+t.slice(0, 4) + 1); if (on < x.d) on = x.d; }
    const n = gap(t, on), run = x.kind === '시작한 날부터' && n <= 0;
    return { ...x, on, run, n, txt: run ? `${1 - n}일째` : n ? `D${n > 0 ? '-' : '+'}${Math.abs(n)}` : '오늘', sort: run ? 1e6 : n < 0 ? 2e6 - n : n };
  }).sort((a, b) => a.sort - b.sort);
}
const ddOn = (x, d) => x.d === d || (x.kind === '매년' && d > x.d && ymd(toD(d.slice(0, 4) + x.d.slice(4))) === d);
const dues = () => items('study').filter(x => (x.due || '') <= ymd());

/* ---------- 조각 화면 ---------- */
const card = (t, sub, body, go = '') => `<section class="card"><header><h2>${t} <small>${sub}</small></h2>${go}</header>${body}</section>`;
const more = (r, l = '열기') => btn('go', l, 'link', `data-r="${r}"`);
// 접고 펼치는 칸: 펼친 상태는 이 기기에만 기억한다
const FD = (() => { try { return JSON.parse(localStorage.getItem('myday.fold')) || {}; } catch (e) { return {}; } })();
const fold = (key, head, body, open, cls = '') => `<details class="fold ${cls}" data-fold="${esc(key)}" ${FD[key] ?? open ? 'open' : ''}><summary>${head}</summary>${body}</details>`;
document.addEventListener('toggle', e => { const k = e.target.dataset?.fold; if (!k || (FD[k] ?? null) === e.target.open || !e.target.isConnected) return; FD[k] = e.target.open; try { localStorage.setItem('myday.fold', JSON.stringify(FD)); } catch (x) {} }, true);
const none = t => `<p class="dim">${t}</p>`;
const chk = (a, label, d, data) => `<button class="chk" aria-pressed="${!!d}" data-a="${a}" ${data}><span>${label}</span></button>`;
const chapRow = ([b, c]) => `<div class="item">${chk('readChk', refName(b, c), readMap()[b + '-' + c], `data-b="${b}" data-c="${c}"`)}${btn('openCh', '읽기', 'link', `data-b="${b}" data-c="${c}"`)}</div>`;
const todoRow = (x, ed) => `<div class="item">${chk('todoChk', `${esc(x.title)} ${x.imp === '높음' ? '<i class="tag warm">중요</i>' : ''} ${x.due ? `<small class="${late(x) ? 'danger' : 'du'}">${late(x) ? gap(x.due, ymd()) + '일 지남' : kd(x.due)}</small>` : ''}`, x.done, `data-id="${x.id}"`)}${ed ? acts('todo', x) : ''}</div>`;
const evRow = (e, d, ed) => `<div class="item ${ed ? 'ev' : ''}"><div class="grow"><b>${e.s ? esc(e.s) + (e.e ? '~' + esc(e.e) : '') : '하루 종일'}</b> ${esc(e.title)}${e.place ? ` <small>${esc(e.place)}</small>` : ''}${d ? `<br><small>${kd(d)}${e.rep !== '없음' ? ', ' + e.rep : ''}</small>` : ed && e.rep !== '없음' ? `<br><small>${e.rep} 반복</small>` : ''}${e.memo ? `<details class="evm"><summary>자세히</summary><span>${esc(e.memo)}</span></details>` : ''}</div>${ed ? acts('event', e) : ''}</div>`;
const rtRow = (r, d) => chk('rtChk', `${esc(r.name)}${r.auto ? ' <small>기록하면 자동 체크</small>' : ''}`, r.done, `data-id="${r.id}" data-d="${d}"`);
const barP = p => `<div class="bar"><i style="width:${Math.min(100, p)}%"></i></div>`;
const pct = (a, b) => (a / b * 100).toFixed(1).replace('.0', '');
const noteRow = n => `<div class="item"><div class="grow stack" style="gap:4px"><small>${kd(n.d)}${n.ref ? ' · <b>' + esc(n.ref) + '</b>' : ''}</small><p>${esc(n.text)}</p></div><div>${n.b != null ? btn('openCh', '본문', 'link', `data-b="${n.b}" data-c="${n.c}"`) : ''}${btn('editNote', '고치기', 'link', `data-id="${n.id}"`)}${btn('delNote', '지우기', 'link danger', `data-id="${n.id}"`)}</div></div>`;
const chart = (l, R) => l.length ? `<svg class="chart" ${R ? `data-a0="${R[0]}" data-b0="${R[1]}"` : ''} role="img" aria-label="몸무게 그래프: ${kd(l[0].d)} ${l[0].kg}kg${l.length > 1 ? `에서 ${kd(l.at(-1).d)} ${l.at(-1).kg}kg` : ''}"></svg>` : none('몸무게를 적으면 점으로 찍어 보여 드립니다.');

/* ---------- 오늘 ---------- */
function vToday() {
  const t = ymd(), R = rng(), D = days(R), rd = reading(), mm = memo(), rt = routines(t), td = todos(), ws = wts(), dd = on('dday') ? ddays(t).filter(x => x.run || x.n >= 0) : [];
  const lt = td.filter(late), dn = rt.filter(r => r.done).length, w = ws.at(-1), prev = ws.at(-2), day = UI.scope === 'day';
  const F = [];
  if (on('read') && rd.list.length > rd.today.length) F.push(['오늘 읽기', refName(...rd.list[rd.today.length]), `${rd.list.length - rd.today.length}장 남았어요`, 'openCh', `data-b="${rd.list[rd.today.length][0]}" data-c="${rd.list[rd.today.length][1]}"`]);
  if (on('mem') && mm.due.length) F.push(['복습할 날', `계시록 ${mm.due.length}절 복습`, '새 구절보다 먼저 하면 좋아요', 'goMem', '']);
  else if (on('mem') && mm.next.length) F.push(['오늘 암송', `계시록 ${mm.next[0][0]}장 ${mm.next[0][1]}절`, `새 구절 ${mm.next.length}절`, 'goMem', '']);
  if (on('todo')) lt.slice(0, 1).forEach(x => F.push([gap(x.due, t) + '일 지남', esc(x.title), lt.length > 1 ? `지난 할일 ${lt.length}건` : '할일', 'go', 'data-r="log-todo"']));
  if (on('work')) (w => w.length && F.push(['점검', esc(w[0].title), w.length > 1 ? `챙길 업무 ${w.length}건` : '챙길 업무', 'go', 'data-r="log-work"']))([...regNeed().filter(x => x.due <= t), ...wNeed()]);
  if (on('note') && F.length < 3 && !notes().some(n => n.d === t)) F.push(['묵상', '오늘의 묵상 적기', '느낀 점을 한 줄이라도', 'go', 'data-r="notes"']);
  const C = {
    read: () => card('성경 1독', `${rd.done.length} / 1,189장`, `<div class="shelf" aria-hidden="true">${BOOKS.map((x, b) => `<i style="--h:${rd.done.filter(y => y[0] === b).length / x[2] * 100}%"></i>`).join('')}</div>` + (day ? rd.list.map(chapRow).join('') || none('오늘 읽을 장을 모두 읽었어요.') : `<p>${D.length}일 동안 <b>${Object.values(readMap()).filter(d => d && inR(d, R)).length}장</b> 읽었어요.</p>`) + `<div class="row sp"><small>하루 ${rd.quota}장, ${kd(rd.end)}까지</small>${btn('goPlan', '정하기', 'link')}</div>`, more('bible')),
    mem: () => card('계시록 암송', `${mm.learned.length} / 404절`, barP(mm.learned.length / 4.04) + `<p>복습 <b>${mm.due.length}절</b>, 새 구절 <b>${mm.next.length}절</b></p>` + btn('goMem', mm.due.length + mm.next.length ? '암송 시작' : '더 외우기', 'btn')),
    note: () => { const n = notes().filter(n => inR(n.d, R)); return card('묵상 기록', `${n.length}건`, n.slice(0, 2).map(x => `<div class="quote"><small>${esc(x.ref || kd(x.d))}</small><p>${esc(x.text.slice(0, 110))}${x.text.length > 110 ? '…' : ''}</p></div>`).join('') || none('읽다가 마음에 남은 구절을 눌러 적어 보세요.'), more('notes', '적기')); },
    routine: () => day ? card('루틴', `${dn} / ${rt.length}`, `<div>${rt.map(r => rtRow(r, t)).join('')}</div>`, more('log-routine', '관리')) : card('루틴', '', rt.map(r => { const n = D.filter(d => d <= t && routines(d).find(y => y.id === r.id)?.done).length; return `<div><div class="row sp"><span>${esc(r.name)}</span><small>${n}일</small></div>${barP(n / D.length * 100)}</div>`; }).join('')),
    event: () => { const l = D.flatMap(d => evs(d).map(e => [e, d])); return card('일정', `${l.length}건`, l.slice(0, 8).map(([e, d]) => evRow(e, day ? '' : d)).join('') || none('등록한 일정이 없습니다.'), btn('calAdd', '추가', 'link', 'data-k="event"')); },
    todo: () => {
      const add1 = btn('calAdd', '추가', 'link', 'data-k="todo"'), wo = on('work');
      if (!day) { const P = perList(R, { work: wo, go: 'dGo' }); return card(UI.scope === 'week' ? '이 주 할일' : '이 달 할일', P.n, P.html || none('이 기간에 날짜를 정한 할일이 없습니다.'), add1); }
      const l = td.filter(x => x.done ? x.done === t : x.due && x.due <= t), nd = td.filter(x => !x.done && !x.due).length, f = wo ? workFold(t) : '', c = l.filter(x => !x.done).length;
      return card('오늘 할일', f ? `할일 ${c}, 업무 ${workLeft(dayWork(t))}` : `${c}건`, (l.slice(0, 6).map(x => todoRow(x)).join('') || (f ? '' : none('오늘 할일이 없습니다.'))) + (l.length > 6 ? btn('go', `나머지 ${l.length - 6}건`, 'link', 'data-r="log-todo"') : '') + f + (nd ? btn('go', `날짜 없는 할일 ${nd}건`, 'link', 'data-r="log-todo"') : ''), add1);
    },
    weight: () => card('몸무게', w ? kd(w.d) : '', (w ? `<p><span class="big">${w.kg}kg</span> ${prev ? `<small>지난 기록보다 ${(w.kg - prev.kg > 0 ? '+' : '') + (w.kg - prev.kg).toFixed(1)}kg</small>` : ''}</p>` + chart(ws) : '') + form('weight', 'h'), more('health')),
    exercise: () => { const l = exAll().filter(x => inR(x.d, R) && !isCk(x)); return card('운동', `${+t.slice(5, 7)}월 ${exOn(monR(t))}일`, (day ? exRow(t) : `<p>${D.length}일 동안 <b>${exOn(R)}일</b> 운동했어요.</p>`) + l.slice(0, 4).map(x => `<div class="item"><p>${esc(x.name)} <small>${[x.min && x.min + '분', x.sets && x.sets + '세트'].filter(Boolean).join(', ')}</small></p></div>`).join(''), more('health')); },
    diary: () => { const x = items('dia-' + t.slice(0, 7)).find(x => x.d === t); return card('일기', kd(t), x ? `<p style="white-space:pre-wrap">${esc(x.text.slice(0, 160))}</p>` : none('아직 쓰지 않았어요.'), more('log-diary', '쓰기')); },
    work: () => { const f = workFold(t), o = works().filter(wOpen).length; return !on('todo') && (o || orgs().length) ? card('업무판', `진행 ${o}건`, f || none('오늘 챙길 업무가 없습니다.'), f ? '' : more('log-work')) : ''; }, // 할일을 켜 두면 할일 카드 안에 함께 보인다
    meet: () => { const l = meets().slice(0, 3); return l.length ? card('회의·메모', '', `<div>${l.map(x => `<div class="item"><button class="wh grow" data-a="mGo" data-id="${esc(x.id)}"><b>${esc(x.title)}</b><small>${md(x.d)} · ${esc(x.kind)}</small></button></div>`).join('')}</div>`, more('log-meet')) : ''; },
    study: () => card('공부', `복습 ${dues().length}장`, none(items('study').length ? `카드 ${items('study').length}장 중 오늘 볼 카드 ${dues().length}장` : '외우고 싶은 내용을 카드로 만들어 보세요.'), more('log-study'))
  };
  const stats = [['read', '성경 1독', pct(rd.done.length, 1189) + '%', `오늘 ${rd.today.length} / ${rd.list.length}장`, 'bible'], ['mem', '계시록 암송', mm.learned.length + '절', `404절 중 ${pct(mm.learned.length, 404)}%`, 'memorize'], ['routine', '오늘 루틴', `${dn} / ${rt.length}`, '아래에서 체크', 'log-routine'], ['weight', '몸무게', w ? w.kg + 'kg' : '아직 없음', w ? kd(w.d) : '아래에서 입력', 'log-weight']].filter(x => on(x[0])).slice(0, 4);
  return `<div class="stack">${tip()}
  ${day && F.length ? `<section class="first"><h2>먼저 챙길 것</h2><div>${F.slice(0, 3).map(f => `<button data-a="${f[3]}" ${f[4]}><i class="tag warm">${f[0]}</i><b>${f[1]}</b><small>${f[2]}</small></button>`).join('')}</div></section>` : ''}
  ${dd.length ? `<section class="dd" aria-label="디데이">${dd.slice(0, 4).map(x => `<button data-a="go" data-r="log-dday"><b>${x.txt}</b><span>${esc(x.title)}</span></button>`).join('')}</section>` : ''}
  <section class="stats">${stats.map(s => `<button data-a="go" data-r="${s[4]}"><span>${s[1]}</span><b>${s[2]}</b><small>${s[3]}</small></button>`).join('')}</section>
  ${Object.entries(GROUP).map(([g, ks]) => { const l = ks.filter(k => C[k] && on(k)).map(k => C[k]()).filter(Boolean); return l.length ? fold('t-' + g, `<h2 class="gh">${g}</h2>`, `<div class="grid">${l.join('')}</div>`, true, 'big1') : ''; }).join('')}</div>`;
}

/* ---------- 다이어리와 건강: 날짜로 보고 적는다 ---------- */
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
const hol = d => hols(d.slice(0, 4))[d] || '';
const red = d => !toD(d).getDay() || hol(d) ? 'sun' : '';
const CALS = { cal: ['ledger', 'event', 'todo', 'diary', 'dday'], health: ['exercise', 'weight'] }; // 다이어리와 건강이 같은 달력 화면을 쓴다
const home = k => CALS.health.includes(k) ? 'health' : 'cal'; // 소분류가 들어 있는 대분류
const CAL = () => CALS[UI.tab] || CALS.cal;
const shown = k => cf() ? cf() === k : k !== 'ledger' && k !== 'weight'; // 전체 보기에는 가계부를, 건강 달력에는 몸무게를 넣지 않는다
const cf = () => UI.tab === 'health' ? '' : CAL().includes(UI.cf) ? UI.cf : '';
const man = n => n >= 1e4 ? +(n / 1e4).toFixed(n < 1e6 ? 1 : 0) + '만' : n >= 1e3 ? +(n / 1e3).toFixed(1) + '천' : n + '';
function calDay(d) {
  return { weight: items('weight').filter(x => x.d === d), exercise: items('ex-' + d.slice(0, 4)).filter(x => x.d === d), ledger: items('led-' + d.slice(0, 7)).filter(x => x.d === d), event: evs(d), todo: todos().filter(x => x.due ? x.due === d : x.done === d), diary: items('dia-' + d.slice(0, 7)).filter(x => x.d === d), dday: items('dday').filter(x => ddOn(x, d)) };
}
const calText = { // 달력 칸과 주간 줄에 쓰는 짧은 요약
  weight: l => l[0].kg + 'kg', exercise: l => { const m = l.reduce((s, x) => s + (+x.min || 0), 0); return m ? m + '분' : '했음'; },
  ledger: l => { const o = sum(l, '지출'), i = sum(l, '수입'); return o ? '-' + man(o) : '+' + man(i); }, event: l => l.length > 1 ? l.length + '건' : l[0].title, todo: l => l.filter(x => x.done).length + '/' + l.length, diary: l => l[0].text.split('\n')[0].slice(0, 12), dday: l => l.length > 1 ? l.length + '개' : l[0].title
};
const isCk = x => x.id === 'ck-' + x.d; // 체크만 한 운동 기록
const exOn = R => new Set(exAll().filter(x => inR(x.d, R)).map(x => x.d)).size; // 운동한 날 수
const monR = (d, n = 0) => { const x = toD(d); return [ymd(new Date(x.getFullYear(), x.getMonth() + n, 1)), ymd(new Date(x.getFullYear(), x.getMonth() + n + 1, 0))]; };
const exRow = d => chk('exChk', d === ymd() ? '오늘 운동했어요' : `${md(d)} 운동했어요`, exOn([d, d]), `data-d="${d}"`);
const short = x => x.sh || x.title;
const moText = (k, l) => k === 'event' || k === 'todo' || k === 'dday' ? l.map(x => [k, short(x), k === 'todo' && x.done]) : k === 'exercise' ? [[k + ' ck', '✓']] : [[k, k === 'diary' ? '일기' : calText[k](l)]]; // 월간 칸에 바로 보이는 글
const wkText = { // 주간 세로 칸에 한 건씩 쓰는 글
  weight: x => x.kg + 'kg', exercise: x => isCk(x) ? '✓' : x.name + (x.min ? ` ${x.min}분` : ''), ledger: x => (x.k === '수입' ? '+' : '-') + man(x.amt), event: x => (x.s ? x.s + ' ' : '') + short(x), todo: short, diary: x => calText.diary([x]), dday: x => x.title
};
const ddRow = x => `<div class="item"><p class="grow"><b>${x.txt}</b> ${esc(x.title)}<br><small>${kd(x.run ? x.d : x.on)}${x.kind === '매년' ? ', 매년' : x.run ? '부터' : ''}</small></p>${acts('dday', x)}</div>`;
const calRow = {
  weight: x => `<div class="item"><p class="grow"><b>${x.kg}kg</b></p>${acts('weight', x)}</div>`,
  exercise: x => `<div class="item"><p class="grow"><b>${esc(x.name)}</b> ${[x.min && x.min + '분', x.sets && x.sets + '세트', esc(x.memo)].filter(Boolean).join(', ')}</p>${acts('exercise', x)}</div>`,
  ledger: x => `<div class="item"><p class="grow"><b>${x.k === '수입' ? '+' : ''}${won(x.amt)}</b> ${esc(x.memo || x.cat)}<br><small>${esc(x.cat)}${x.pay ? ' · ' + esc(x.pay) : ''}</small></p>${acts('ledger', x)}</div>`,
  event: x => evRow(x, '', 1), todo: x => todoRow(x, 1),
  diary: x => `<div class="item"><p class="grow" style="white-space:pre-wrap">${esc(x.text)}</p><div>${acts('diary', x)}</div></div>`, dday: x => ddRow(ddays().find(y => y.id === x.id))
};
function dayPanel(d) {
  const D = calDay(d);
  return CAL().filter(shown).map(k => {
    const l = D[k], open = UI.addK === k || UI.copy?.k === k, ed = UI.edit?.k === k;
    return card(`${TOPICS[k]}`, l.length && k !== 'diary' ? esc(calText[k](l)) : '', (l.length ? `<div>${l.map(calRow[k]).join('')}</div>` : '') + (k === 'todo' ? UI.cv === 'day' ? workFold(d) : workFold(d, dayWork(d, 1), 1) : '') + (open || ed ? form(k, 'c' + d, d) + (open && !ed && !UI.copy && !(k === 'event' && UI.paste) ? btn('addK', '닫기') : '') : ''), open || ed || ((k === 'weight' || k === 'diary') && l.length) ? '' : `<span>${k === 'event' ? btn('pasteEv', '붙여 넣기', 'link', 'data-k="1"') : ''}${btn('addK', '+ 적기', 'link', `data-k="${k}"`)}</span>`);
  }).join('');
}
function exCard(d) { // 건강: 운동은 체크 한 번, 달마다 며칠 했는지 센다
  const R = monR(d), l = calDay(d).exercise.filter(x => !isCk(x)), open = UI.addK === 'exercise', ed = UI.edit?.k === 'exercise', n = exOn(R), q = exOn(monR(d, -1));
  return card(`운동`, '', `<p><span class="big">${n}일</span> <small>${+d.slice(5, 7)}월에 운동한 날${q ? `, 지난달 ${q}일` : ''}</small></p><div class="exck">${exRow(d)}</div>` + (l.length ? `<div>${l.map(calRow.exercise).join('')}</div>` : '') + (open || ed ? form('exercise', 'c' + d, d) + (ed ? '' : btn('addK', '닫기')) : '') + `<div class="row wrapr">${open || ed ? '' : btn('addK', '종목 적기', 'link', 'data-k="exercise"')}${btn('calStat', '통계', 'link', 'data-k="exercise"')}${btn('go', '전체 목록', 'link', 'data-r="log-exercise"')}</div>`);
}
function wtCard(d) { // 건강: 몸무게는 달력에 넣지 않고 한 달 그래프로 본다
  const R = monR(d), W = wts().filter(x => inR(x.d, R)), x = W.find(x => x.d === d), open = UI.addK === 'weight', ed = UI.edit?.k === 'weight', df = W.length > 1 ? W.at(-1).kg - W[0].kg : 0;
  return card(`몸무게`, `${+d.slice(5, 7)}월`, (W.length ? `<p><span class="big">${W.at(-1).kg}kg</span> <small>${W.length > 1 ? `이달 처음보다 ${df > 0 ? '+' : ''}${df.toFixed(1)}kg` : md(W[0].d)}</small></p>${chart(W, R)}` : none('이 달에는 몸무게 기록이 없습니다.')) + (x && !ed ? `<div class="item"><p class="grow">${md(d)} <b>${x.kg}kg</b></p>${acts('weight', x)}</div>` : '') + (open || ed ? form('weight', 'c' + d, d) + (ed ? '' : btn('addK', '닫기')) : '') + `<div class="row wrapr">${btn('calStat', '통계', 'link', 'data-k="weight"')}${btn('go', '전체 목록', 'link', 'data-r="log-weight"')}</div>`, open || ed || x ? '' : btn('addK', '+ 적기', 'link', 'data-k="weight"'));
}
const md = d => kd(d).replace(/ \(.\)$/, '');
const span7 = a => { const b = add(a, 6); return `${md(a)} ~ ${a.slice(0, 7) === b.slice(0, 7) ? +b.slice(8) + '일' : md(b)}`; };
const calSeg = v => `<div class="seg">${[['day', '일간'], ['week', '주간'], ['month', '월간']].map(([k, l]) => `<button data-a="cv" data-k="${k}" aria-pressed="${v === k}" style="padding:0 14px">${l}</button>`).join('')}</div>`;
const calHead = (t, v) => `<div class="row sp"><h1>${t}</h1>${calSeg(v)}</div>`;
// 다이어리는 큰 묶음 다섯. 어느 칸에서나 늘 보이고, 고른 묶음 안의 칸만 그 아래에 작게 나온다
const DG = [['', '전체', []], ['plan', '일정', ['event', 'todo', 'dday']], ['work', '업무', ['work', 'meet']], ['rec', '일기·가계부', ['diary', 'ledger']], ['habit', '습관', ['routine', 'study']]];
const dgOf = k => k ? DG.find(g => g[2].includes(k)) || DG[0] : DG[0];
const DL = (() => { try { return JSON.parse(localStorage.getItem('myday.dg')) || {}; } catch (e) { return {}; } })(); // 묶음마다 마지막에 보던 칸(이 기기에만)
const diaR = k => !k ? 'cal' : k !== 'dday' && CALS.cal.includes(k) ? 'cal/' + k : 'log-' + k; // 칸의 주소
const diaHead = (at, title, right = '', sub = true) => { const g = dgOf(at); if (at && DL[g[0]] !== at) { DL[g[0]] = at; try { localStorage.setItem('myday.dg', JSON.stringify(DL)); } catch (e) {} }
  return `<div class="row sp dh ${sub ? '' : 'slh'}"><h1 class="${sub ? '' : 'wtt'}">${title}</h1>${right}</div><nav class="seg dgs" id="dtabs" aria-label="다이어리 묶음">${DG.map(([k, l]) => `<button data-a="dg" data-k="${k}" aria-pressed="${k === g[0]}">${l}</button>`).join('')}</nav>${sub && g[2].length ? `<div class="subs" id="dsubs" role="group" aria-label="${g[1]} 안의 칸">${g[2].map(k => `<button data-a="cf" data-k="${k}" aria-pressed="${k === at}">${TOPICS[k]}</button>`).join('')}</div>` : ''}`; };
// 할일을 기간으로 나눈다. 오늘: 밀린 것과 오늘 것, 주간·월간: 그 기간에 날짜가 있는 것(할일과 업무)을 날짜별로
function perList(R, o = {}) {
  const seen = o.seen || new Set(); let left = 0, all = 0;
  const L = days(R).map(x => {
    const W = o.work === false ? { w: [], g: [] } : dayWork(x, 1), l = [...calDay(x).todo.map(y => [!!y.done, todoRow(y, o.ed)]), ...W.w.filter(y => !seen.has(y.id) && seen.add(y.id)).map(y => [!wOpen(y), wTick(y)]), ...W.g.map(y => [!!regDone(y, x), regRow(y)])].filter(y => !o.open || !y[0]).sort((a, b) => a[0] - b[0]);
    all += l.length; left += l.filter(y => !y[0]).length;
    return l.length ? `<div class="pdl"><button class="link pd" data-a="${o.go || 'cd'}" data-d="${x}" aria-label="${kd(x)} 자세히 보기">${kd(x)}${x === ymd() ? ' 오늘' : ''}</button>${l.map(y => y[1]).join('')}</div>` : '';
  }).filter(Boolean);
  return { left, all, n: left ? `남은 ${left}건` : all ? '모두 끝냄' : '없음', html: L.slice(0, 7).join('') + (L.length > 7 ? fold('per-more', `나머지 ${L.length - 7}일`, L.slice(7).join('')) : '') };
}
function perTodo(R, v, F) {
  const P = perList(R);
  return `<section class="card">${fold('per-' + (F || 'all'), `<h2>${v === 'week' ? '이 주' : +R[0].slice(5, 7) + '월'} 할일 <small>${P.n}</small></h2>`, P.html || none('이 기간에 날짜를 정한 할일이 없습니다.'), F === 'todo')}</section>`;
}
function todoAll() { // 할일 전체 목록: 겹치지 않게 오늘, 이 주, 이 달, 그 뒤로 나눈다
  const t = ymd(), we = add(t, 6 - toD(t).getDay()), me = monR(t)[1], end = we > me ? we : me, T = todos(), op = T.filter(x => !x.done), seen = new Set(dayWork(t).w.map(x => x.id)), W = dayWork(t);
  const sec = (k, h, n, body, open) => n ? `<section class="card">${fold('tl-' + k, `<h2>${h} <small>${n}건</small></h2>`, body, open)}</section>` : '';
  const now = op.filter(x => x.due && x.due <= t), wk = we > t ? perList([add(t, 1), we], { open: 1, ed: 1, seen, go: 'dGo' }) : { left: 0 }, mo = me > we ? perList([add(we > t ? we : t, 1), me], { open: 1, ed: 1, seen, go: 'dGo' }) : { left: 0 };
  const far = op.filter(x => x.due > end), fw = works().filter(x => wOpen(x) && !seen.has(x.id) && (x.due || x.chk) > end), nd = op.filter(x => !x.due), dn = T.filter(x => x.done).sort((a, b) => b.done.localeCompare(a.done));
  return `<section class="card"><h2>오늘 할일 <small>${now.length + workLeft(W)}건</small></h2>${now.map(x => todoRow(x, 1)).join('') + workFold(t) || none('오늘 할일이 없습니다.')}</section>`
    + sec('w', '이 주에 할 일', wk.left, wk.html, true) + sec('m', '이 달에 할 일', mo.left, mo.html, true) + sec('f', '그 뒤에 할 일', far.length + fw.length, far.map(x => todoRow(x, 1)).join('') + fw.map(wTick).join('')) + sec('n', '날짜를 정하지 않은 할일', nd.length, nd.map(x => todoRow(x, 1)).join(''), true) + sec('d', '끝낸 할일', dn.length, dn.slice(0, 100).map(x => todoRow(x, 1)).join(''));
}
function vCal() {
  const d = UI.cd, t = ymd(), y = +d.slice(0, 4), m = +d.slice(5, 7), v = UI.cv, F = cf(), H = UI.tab === 'health', on1 = CAL().filter(shown);
  const w0 = add(d, -toD(d).getDay()), first = d.slice(0, 8) + '01', last = ymd(new Date(y, m, 0));
  const title = v === 'month' ? `${y}년 ${m}월` : v === 'week' ? span7(w0) : kd(d);
  const R = v === 'month' ? [first, last] : [w0, add(w0, 6)];
  let body = '';
  const TT = innerWidth < 760 ? 4 : 6; // 달력 한 칸에 바로 보이는 제목 수
  if (v === 'month') {
    const s = add(first, -toD(first).getDay()), n = Math.ceil((gap(s, last) + 1) / 7) * 7;
    body = `<section class="card cal" data-slide><div class="mon">${[...DOW].map((x, i) => `<b class="${i ? '' : 'sun'}">${x}</b>`).join('')}${Array.from({ length: n }, (_, i) => add(s, i)).map(x => {
      const C = calDay(x), has = on1.filter(k => C[k].length), wk = calWork(x);
      return `<button data-a="cd" data-d="${x}" class="${x.slice(0, 7) !== d.slice(0, 7) ? 'out' : ''} ${x === t ? 'now' : ''} ${red(x)}" aria-pressed="${x === d}" aria-label="${kd(x)} ${hol(x)} ${has.map(k => TOPICS[k] + ' ' + esc(calText[k](C[k]))).concat(wk.map(y => '업무 ' + esc(y[0]))).join(', ') || '기록 없음'}"><b>${+x.slice(8)}</b>${(l => l.slice(0, l.length > TT ? TT - 1 : TT).map(([k, s, dn]) => `<i class="tt ${k} ${dn ? 'dn' : ''}">${esc(s)}</i>`).join('') + (l.length > TT ? `<small>+${l.length - TT + 1}</small>` : ''))([...has.flatMap(k => moText(k, C[k])), ...wk.map(([n, dn]) => ['work', n, dn])].sort((a, b) => !!a[2] - !!b[2]))}</button>`;
    }).join('')}</div>${(l => l.length ? `<p class="hol">${l.map(([x, n]) => `<span><b>${+x.slice(8)}일</b> ${n}</span>`).join('')}</p>` : '')(Object.entries(hols(y)).filter(([x]) => inR(x, R)))}</section>`;
  }
  if (v === 'week') body = `<section class="card wkc" data-slide>${days(R).map(x => { // 하루가 세로 한 칸, 기록은 그 아래로 쌓는다
    const C = calDay(x), has = on1.filter(k => C[k].length), wk = calWork(x), wl = wk.filter(y => !y[1]).length;
    return `<button class="wk ${x === t ? 'now' : ''}" data-a="cd" data-d="${x}" aria-pressed="${x === d}" aria-label="${kd(x)} ${hol(x)} ${has.map(k => TOPICS[k] + ' ' + esc(calText[k](C[k]))).concat(wk.length ? '업무 ' + wk.length + '건' : []).join(', ') || '기록 없음'}"><span class="${red(x)}">${DOW[toD(x).getDay()]}<b>${+x.slice(8)}</b></span>${hol(x) ? `<small class="sun">${hol(x)}</small>` : ''}${has.map(k => C[k].map(y => `<span class="it ${k} ${k === 'todo' && y.done ? 'dn' : ''}"><em>${esc(wkText[k](y))}</em></span>`).join('')).join('')}${wk.slice(0, 6).map(([n, dn]) => `<span class="it work ${dn ? 'dn' : ''}"><em>${esc(n)}</em></span>`).join('')}${wk.length > 6 ? `<small>업무 ${wk.length - 6}건 더</small>` : ''}</button>`;
  }).join('')}</section>`;
  let tot = '';
  if (v !== 'day') {
    const two = l => `<section class="stats two">${l.map(([n, x, y]) => `<div><span>${n}</span><b>${x}</b><small>${y}</small></div>`).join('')}</section>`;
    if (F === 'ledger') { const L = [...new Set(R.map(x => x.slice(0, 7)))].flatMap(led).filter(x => inR(x.d, R)); const s = sum(L, '지출'), f = fixIn(R, true).reduce((s, x) => s + +x.amt, 0); tot = two([['매일 지출', won(s), `${L.filter(x => x.k !== '수입').length}건`], ['고정지출', won(f), ''], ['모두 더한 지출', won(s + f), ''], ['수입', won(sum(L, '수입')), '']]); }
  }
  return `<div class="stack">${H ? calHead('건강', v) : diaHead(F, F ? TOPICS[F] : '전체', calSeg(v))}
  <div class="row sp slh">${btn('cMove', '이전', 'pill', 'data-n="-1"')}<button data-a="cd" data-t="1" data-d="${t}" aria-label="오늘로 가기" style="padding:0 6px;white-space:normal"><b>${title}</b></button>${btn('cMove', '다음', 'pill', 'data-n="1"')}</div>
  ${H ? (v === 'day' ? `<div data-slide>${exCard(d)}</div>` : exCard(d)) : ''}
  ${v === 'day' && hol(d) ? `<p class="sun"><b>${hol(d)}</b></p>` : ''}${body}${H ? wtCard(d) + '</div>' : `${v !== 'day' ? `${shown('todo') ? perTodo(R, v, F) : ''}<h2 id="dayhead">${kd(d)}${hol(d) ? ` <small class="sun">${hol(d)}</small>` : ''}</h2>` : ''}<div class="grid" ${v === 'day' ? 'data-slide' : ''}>${dayPanel(d)}</div>${tot}${F === 'ledger' ? `<div class="grid">${fixCard(d.slice(0, 7))}${payBox()}</div>` : ''}${F && SFS[F] ? btn('calStat', TOPICS[F] + ' 통계 보기') : ''}${F ? btn('go', TOPICS[F] + ' 전체 목록', 'btn2', `data-r="log-${F}"`) : ''}${F === 'event' && items('event').length ? btn('many', '일정 여러 개 정리') : ''}</div>`}`;
}

/* ---------- 통계 ---------- */
const SFS = { read: '성경', ledger: '가계부', todo: '할일', routine: '루틴', exercise: '운동', weight: '몸무게' };
const readDates = () => Store.ids('read-').flatMap(id => Object.values(Store.get(id).c || {})).filter(Boolean);
function statR(n = 0) { // n 만큼 앞뒤로 옮긴 기간
  const d = toD(UI.sd), y = d.getFullYear(), m = d.getMonth();
  if (UI.sv === 'week') { const a = add(UI.sd, -d.getDay() + n * 7); return [a, add(a, 6)]; }
  if (UI.sv === 'month') return [ymd(new Date(y, m + n, 1)), ymd(new Date(y, m + n + 1, 0))];
  return [`${y + n}-01-01`, `${y + n}-12-31`];
}
function buckets(list, R) { // list: [날짜, 값] → 주간·월간은 하루, 연간은 한 달 단위로 더한다
  const yr = UI.sv === 'year', keys = yr ? Array.from({ length: 12 }, (_, i) => R[0].slice(0, 5) + p2(i + 1)) : days(R), sumBy = {};
  list.forEach(([d, v]) => { const k = yr ? d.slice(0, 7) : d; sumBy[k] = (sumBy[k] || 0) + v; });
  return keys.map((k, i) => ({ v: sumBy[k] || 0, name: yr ? i + 1 + '월' : md(k), tick: yr ? i + 1 : UI.sv === 'week' ? DOW[i] : (i % 5 === 4 && i < 30) || i === 0 ? i + 1 : '' }));
}
function bars(k, B, f, title) {
  const mx = Math.max(...B.map(b => b.v)); if (!mx) return none(`${title}: 이 기간에는 기록이 없습니다.`);
  const pk = B.findIndex(b => b.v === mx);
  return `<div class="plot ${k}"><p><b>${title}</b> <small class="cap">가장 많은 때 ${B[pk].name} ${f(mx)}</small></p><div class="bars">${B.map(b => `<button data-a="bar" data-t="${b.name} ${esc(f(b.v))}" title="${b.name} ${esc(f(b.v))}" aria-label="${b.name} ${esc(f(b.v))}"><i style="height:${b.v / mx * 100}%"></i></button>`).join('')}</div><div class="ticks" aria-hidden="true">${B.map(b => `<span>${b.tick}</span>`).join('')}</div>
  <details><summary>숫자로 보기</summary>${B.filter(b => b.v).map(b => `<div class="row sp"><span>${b.name}</span><span>${f(b.v)}</span></div>`).join('')}</details></div>`;
}
const share = (l, tot, f) => l.map(([n, v]) => `<div><div class="row sp"><span>${esc(n)}</span><span>${f(v)}</span></div>${barP(v / tot * 100)}</div>`).join('');
const top5 = (l, name, val) => { const o = {}; l.forEach(x => o[name(x)] = (o[name(x)] || 0) + val(x)); return Object.entries(o).filter(x => x[1]).sort((a, b) => b[1] - a[1]); };
function vStat() {
  const R = statR(), Q = statR(-1), t = ymd(), one = UI.sf, w = { week: '지난주', month: '지난달', year: '지난해' }[UI.sv];
  const ti = UI.sv === 'week' ? span7(R[0]) : UI.sv === 'month' ? `${+R[0].slice(0, 4)}년 ${+R[0].slice(5, 7)}월` : R[0].slice(0, 4) + '년';
  const num = (v, p, f) => `<p><span class="big">${f(v)}</span> <small>${v === p ? `${w}과 같음` : `${w}보다 ${f(Math.abs(v - p))} ${v > p ? '많음' : '적음'}`}</small></p>`.replace(/지난(주|해)과/, '지난$1와').replace('지난달과', '지난달과');
  const span = days([R[0], R[1] < t ? R[1] : t]);
  const S = {
    read: () => {
      const rd = readDates(), m = Object.values(mem()).filter(x => x?.on).map(x => x.on), nt = notes().map(n => n.d), c = (l, r) => l.filter(d => inR(d, r)).length, pt = l => l.filter(d => inR(d, R)).map(d => [d, 1]), n = x => x + '장', v = x => x + '절', g = x => x + '건';
      return num(c(rd, R), c(rd, Q), n) + bars('read', buckets(pt(rd), R), n, '읽은 장') + (one ? num(c(m, R), c(m, Q), v) + bars('read', buckets(pt(m), R), v, '새로 외운 구절') + num(c(nt, R), c(nt, Q), g) + bars('read', buckets(pt(nt), R), g, '묵상') + `<p class="dim">지금까지 1독 ${pct(reading().done.length, 1189)}%, 계시록 암송 ${pct(memo().learned.length, 404)}%</p>` : `<p class="dim">새로 외운 구절 ${c(m, R)}절, 묵상 ${c(nt, R)}건</p>`);
    },
    weight: () => { const l = wts().filter(x => inR(x.d, R)), k = l.map(x => x.kg); if (!l.length) return none('이 기간에는 기록이 없습니다.'); const d = k.at(-1) - k[0]; return `<p><span class="big">${k.at(-1)}kg</span> <small>${l.length > 1 ? `기간 처음보다 ${d > 0 ? '+' : ''}${d.toFixed(1)}kg` : '한 번 기록'}</small></p>${chart(l, R)}<p class="dim">평균 ${(k.reduce((a, b) => a + b) / k.length).toFixed(1)}kg, 가장 낮음 ${Math.min(...k)}kg, 가장 높음 ${Math.max(...k)}kg</p>`; },
    exercise: () => { const i = exAll().filter(x => inR(x.d, R)), s = i.reduce((a, x) => a + (+x.min || 0), 0), f = x => x + '분', g = x => x + '일', T = top5(i, x => x.name, x => +x.min || 0); return num(exOn(R), exOn(Q), g) + (UI.sv === 'year' ? bars('exercise', buckets([...new Set(i.map(x => x.d))].map(d => [d, 1]), R), g, '운동한 날') : i.length ? `<p>${[...new Set(i.map(x => x.d))].sort().map(d => UI.sv === 'month' ? +d.slice(8) + '일' : md(d)).join(', ')}</p>` : none('이 기간에는 기록이 없습니다.')) + (s ? `<p class="dim">적은 운동 시간 ${s}분</p>` + (one ? bars('exercise', buckets(i.map(x => [x.d, +x.min || 0]), R), f, '운동 시간') + '<h3>종목별 시간</h3>' + share(T, s, f) : '') : ''); },
    ledger: () => { const all = Store.ids('led-').flatMap(items), i = all.filter(x => inR(x.d, R)), o = i.filter(x => x.k === '지출'), s = sum(i, '지출'), inc = sum(i, '수입'), fx = fixIn(R), fs = fx.reduce((s, x) => s + +x.amt, 0), T = top5(o, x => x.cat, x => x.amt); return num(s, sum(all.filter(x => inR(x.d, Q)), '지출'), won) + bars('ledger', buckets(o.map(x => [x.d, x.amt]), R), won, '매일 지출') + `<div><div class="row sp"><span>고정지출 ${fx.length}건</span><span>${won(fs)}</span></div><div class="row sp"><b>모두 더한 지출</b><b>${won(s + fs)}</b></div><div class="row sp"><span>수입</span><span>${won(inc)}</span></div><div class="row sp"><span>남은 돈</span><span>${won(inc - s - fs)}</span></div></div>` + (T.length ? '<h3>분류별 매일 지출</h3>' + share(one ? T : T.slice(0, 3), s, won) : '') + (one && o.length ? '<h3>결제수단별 매일 지출</h3>' + share(top5(o, x => x.pay || '적지 않음', x => x.amt), s, won) : ''); },
    todo: () => { const l = items('todo'), dn = r => l.filter(x => x.done && inR(x.done, r)), f = x => x + '건', due = l.filter(x => x.due && inR(x.due, R)); return num(dn(R).length, dn(Q).length, f) + bars('todo', buckets(dn(R).map(x => [x.done, 1]), R), f, '끝낸 할일') + (due.length ? `<p class="dim">이 기간이 기한인 할일 ${due.length}건 중 ${due.filter(x => x.done).length}건 끝냄</p>` : ''); },
    routine: () => { if (!span.length || R[0] > t) return none('아직 오지 않은 기간입니다.'); const D = span.map(d => [d, routines(d)]), rs = routines(t), T = rs.map(r => [r.name, D.filter(([, l]) => l.find(y => y.id === r.id)?.done).length]), tot = T.reduce((s, x) => s + x[1], 0); return `<p><span class="big">${Math.round(tot / Math.max(1, rs.length * span.length) * 100)}%</span> <small>${span.length}일 동안 지킨 비율</small></p>` + share(T, span.length, n => `${n} / ${span.length}일`) + (one ? bars('routine', buckets(D.map(([d, l]) => [d, l.filter(y => y.done).length]), R), n => n + '개', '지킨 루틴') : ''); }
  };
  return `<div class="stack"><div class="row sp"><h1>통계</h1><div class="seg">${[['week', '주간'], ['month', '월간'], ['year', '연간']].map(([k, l]) => `<button data-a="sv" data-k="${k}" aria-pressed="${UI.sv === k}" style="padding:0 14px">${l}</button>`).join('')}</div></div>
  <div class="row sp">${btn('sMove', '이전', 'pill', 'data-n="-1"')}<b>${ti}</b>${btn('sMove', '다음', 'pill', `data-n="1" ${R[1] >= t ? 'disabled' : ''}`)}</div>
  <div class="chips"><button data-a="sf" data-k="" aria-pressed="${!one}">전체</button>${Object.entries(SFS).map(([k, l]) => `<button data-a="sf" data-k="${k}" aria-pressed="${one === k}">${l}</button>`).join('')}</div>
  <div class="${one ? 'stack' : 'grid'}">${Object.keys(SFS).filter(k => one ? k === one : k === 'ledger' ? false : k === 'read' ? on('read') || on('mem') || on('note') : on(k)).map(k => card(SFS[k], '', S[k](), one ? '' : btn('sf', '자세히', 'link', `data-k="${k}"`))).join('')}</div></div>`;
}

/* ---------- 성경 ---------- */
const sub = k => `<div class="seg">${[['bible', '읽기'], ['memorize', '암송'], ['notes', '묵상']].map(([r, l]) => `<button data-a="go" data-r="${r}" aria-pressed="${k === r}">${l}</button>`).join('')}</div>`;
const span1 = l => { // [[책, 장]] → '창세기 1~4장'
  const o = []; l.forEach(([b, c]) => { const x = o.at(-1); if (x && x[0] === b && x[2] === c - 1) x[2] = c; else o.push([b, c, c]); });
  return o.map(([b, f, e]) => f === e ? refName(b, f) : `${BOOKS[b][0]} ${f + 1}~${e + 1}${b === 18 ? '편' : '장'}`).join(', ');
};
function planForm() {
  const s = set(), rd = reading(), [sb, sc] = startAt();
  return `<div class="form"><label>시작할 책<select data-set="rb" id="s-rb">${BOOKS.map((x, i) => `<option value="${i}" ${i === sb ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></label><label>시작할 장<select data-set="rc" id="s-rc">${Array.from({ length: BOOKS[sb][2] }, (_, i) => `<option value="${i}" ${i === sc ? 'selected' : ''}>${i + 1}${sb === 18 ? '편' : '장'}</option>`).join('')}</select></label>
  <label class="full">하루에 읽을 분량<select data-set="rq" id="s-rq"><option value="0">마칠 날짜에 맞춰 자동으로</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20].map(n => `<option value="${n}" ${n === +s.rq ? 'selected' : ''}>${n}장씩</option>`).join('')}</select></label>
  ${+s.rq ? '' : `<label class="full">마칠 날짜<input id="s-goal" type="date" data-set="goal" min="${ymd()}" value="${s.goal}"></label>`}</div>
  <small>${rd.left.length ? `하루 ${rd.quota}장씩 읽으면 ${kd(rd.end)}에 1독을 마칩니다. ` : ''}정한 곳부터 성경 끝까지 읽고, 이어서 창세기부터 읽습니다. 이미 읽은 장은 건너뜁니다.</small>`;
}
function vBible() {
  const { b, c } = UI, m = readMap(), txt = cache[b], done = m[b + '-' + c];
  if (!txt) { book(b).then(() => render()).catch(() => { $('#view').innerHTML = `<p class="pad">본문을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.</p>${btn('retry', '다시 불러오기', 'btn')}`; }); return '<p class="pad">본문을 불러오는 중입니다.</p>'; }
  const noted = new Set(notes().filter(n => n.b === b && n.c === c).flatMap(n => n.vs || []));
  const s = UI.sel, rd = reading(); if (!s.length) UI.nt = false;
  return `<div class="stack"><div class="row sp wrap"><h1>성경</h1><small>1독 ${rd.done.length} / 1,189장 (${pct(rd.done.length, 1189)}%)</small></div>${sub('bible')}
  <section class="card"><header><h2>오늘 읽을 곳 <small>${rd.today.length} / ${rd.list.length}장</small></h2>${btn('plan', UI.plan ? '접기' : '정하기', 'link')}</header><p>${span1(rd.list) || '모두 읽었습니다.'}</p>${UI.plan ? planForm() : (n => n && !(n[0] === b && n[1] === c) ? btn('openCh', refName(...n) + ' 읽기', 'btn', `data-b="${n[0]}" data-c="${n[1]}"`) : '')(rd.list[rd.today.length])}</section>
  <form class="row" data-search><input id="q" type="search" placeholder="예: 계 3:20 또는 단어" aria-label="성경 찾기" value="${esc(UI.draft.q || '')}"><button class="btn">찾기</button></form>
  ${UI.found ? `<section class="card"><header><h2>찾은 구절 <small>${UI.found.total}개</small></h2>${btn('closeFound', '닫기', 'link')}</header>${UI.found.list.map(([fb, fc, fv, t]) => `<button class="v word" data-a="openCh" data-b="${fb}" data-c="${fc}"><sup>${BOOKS[fb][1]} ${fc + 1}:${fv}</sup>${redText(fb, fc, fv, t)}</button>`).join('') || none('찾는 말이 없습니다. 띄어쓰기를 바꿔 보세요.')}${UI.found.total > 100 ? '<small>앞에서부터 100개만 보여 드립니다.</small>' : ''}</section>` : ''}
  <div class="row"><select id="selB" aria-label="책">${BOOKS.map((x, i) => `<option value="${i}" ${i === b ? 'selected' : ''}>${x[0]}</option>`).join('')}</select><select id="selC" aria-label="장">${Array.from({ length: BOOKS[b][2] }, (_, i) => `<option value="${i}" ${i === c ? 'selected' : ''}>${i + 1}${b === 18 ? '편' : '장'}${m[b + '-' + i] ? ' ✓' : ''}</option>`).join('')}</select></div>
  <section class="card"><header><h2>${refName(b, c)}</h2><span class="row" style="gap:0">${btn('font', '가−', 'link', 'data-n="-1" aria-label="글자 작게"')}${btn('font', '가+', 'link', 'data-n="1" aria-label="글자 크게"')}${playing ? btn('stop', '멈춤', 'link') : btn('hear', '듣기', 'link')}</span></header>
  <small>구절을 누르면 복사, 보내기, 묵상 적기가 나옵니다.</small>
  <div class="word" style="font-size:${set().font}px">${txt[c].map((t, i) => isGap(t) ? `<p class="v dim"><sup>${i + 1}</sup><small>${gapText(t)}</small></p>` : `<button class="v ${s.includes(i + 1) ? 'sel' : ''} ${noted.has(i + 1) ? 'note' : ''}" data-a="pick" data-v="${i + 1}"><sup>${i + 1}</sup>${redText(b, c, i + 1, t)}</button>`).join('')}</div>
  ${btn('readChk', done ? `${kd(done)}에 읽음 (누르면 취소)` : '이 장 다 읽었어요', done ? 'btn2' : 'btn', `data-b="${b}" data-c="${c}"`)}${startAt().join() === b + ',' + c ? '' : btn('from', '이 장부터 읽기로 정하기')}
  <div class="row sp">${btn('step', '이전 장', 'btn2', 'data-n="-1"')}${btn('step', '다음 장', 'btn2', 'data-n="1"')}</div></section>
  ${s.length ? `<div class="sheet stack" style="gap:8px"><div class="row sp wrap"><b>${s.length > 1 && s.length === vAll().length ? refName(b, c) + ' 전체' : refName(b, c, vRange(s))}</b><span class="row" style="gap:0">${s.length === vAll().length ? '' : btn('pickAll', '장 전체', 'link')}${btn('unpick', '닫기', 'link')}</span></div>
  <div class="row wrap">${btn('vCopy', '복사', 'btn2 grow')}${btn('vSend', '보내기', 'btn2 grow')}${UI.nt || UI.draft.nt ? '' : btn('ntOpen', '묵상 적기', 'btn2 grow')}</div>${UI.nt || UI.draft.nt ? `<textarea id="nt" placeholder="느낀 점을 적어 주세요." aria-label="묵상">${esc(UI.draft.nt || '')}</textarea>${btn('saveNote', '묵상 저장', 'btn')}` : ''}</div>` : ''}</div>`;
}
async function search(q) {
  q = q.trim(); if (!q) return;
  const r = q.match(/^([가-힣]+)\s*(\d+)(?:\s*[:장편]\s*(\d+)?\s*절?)?$/);
  if (r) { const b = BOOKS.findIndex(x => x[0] === r[1] || x[1] === r[1]); if (b > -1 && r[2] >= 1 && r[2] <= BOOKS[b][2]) { UI.found = null; return openCh(b, r[2] - 1, +r[3] || 0); } }
  const list = []; let total = 0;
  try {
    for (let b = 0; b < 66; b += 8) { toast(`성경 전체에서 찾는 중 (${b} / 66권)`); await Promise.all(BOOKS.slice(b, b + 8).map((_, i) => book(b + i))); }
  } catch (e) { return toast('본문을 불러오지 못했습니다. 다시 찾아 주세요.'); }
  for (let b = 0; b < 66; b++) cache[b].forEach((ch, c) => ch.forEach((t, v) => { if (!isGap(t) && t.includes(q)) { total++; if (list.length < 100) list.push([b, c, v + 1, t]); } }));
  UI.found = { total, list }; toast(`${total}개를 찾았습니다.`); render();
}
function openCh(b, c, v) {
  stopTalk(); Object.assign(UI, { b, c, sel: [] });
  book(b).then(() => { route('bible'); scrollTo(0, 0); if (v) { const e = document.querySelector(`.v[data-v="${v}"]`); if (e) { e.scrollIntoView({ block: 'center' }); e.classList.add('now'); } } }).catch(() => toast('본문을 불러오지 못했습니다.'));
}

/* ---------- 암송 ---------- */
const chosung = w => w[0] + '·'.repeat(Math.max(0, w.length - 1));
function hidden(i, key) { let h = 7; for (const ch of key + '/' + i) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 10 < [3, 6, 10][UI.hide - 1]; }
const cur = () => UI.q && UI.q.list[UI.q.i];
function vMem() {
  if (!cache[65]) { book(65).then(() => render()).catch(() => { $('#view').innerHTML = btn('retry', '본문 다시 불러오기', 'btn'); }); return '<p class="pad">계시록을 불러오는 중입니다.</p>'; }
  const mm = memo(), m = mem(), x = cur();
  if (x) {
    const [c, v] = x, key = c + '-' + v, t = rvText(c, v), ws = t.split(/\s+/), old = m[key]?.l > 0, i = RV.findIndex(y => y[0] === c && y[1] === v), pv = i > 0 ? RV[i - 1] : null;
    const st = ['듣기', '가리기', '첫 글자', '외우기'];
    let body = '';
    if (UI.stage === 1) body = `<p class="prac word">${redText(65, c - 1, v, t)}</p><div class="row">${playing ? btn('stop', '멈춤', 'btn2 grow') : btn('hearV', '듣기', 'btn2 grow', 'data-n="1"') + btn('hearV', '5번 반복', 'btn2 grow', 'data-n="5"')}</div>`;
    if (UI.stage === 2) body = `<div class="seg">${['조금', '많이', '전부'].map((l, n) => `<button data-a="hide" data-n="${n + 1}" aria-pressed="${UI.hide === n + 1}">${l}</button>`).join('')}</div><p class="prac word">${ws.map((w, n) => hidden(n, key) && !UI.open.has(n) ? `<button data-a="peek" data-n="${n}" aria-label="가린 단어 보기">${esc(w)}</button>` : esc(w)).join(' ')}</p><small>가린 단어를 누르면 보입니다.</small>`;
    if (UI.stage === 3) body = `<p class="prac word">${ws.map((w, n) => UI.open.has(n) ? esc(w) : `<button data-a="peek" data-n="${n}" style="color:inherit">${esc(chosung(w))}</button>`).join(' ')}</p><small>첫 글자만 보고 소리 내어 외워 보세요. 막히면 단어를 누르세요.</small>`;
    if (UI.stage === 4) body = UI.shown ? `<p class="prac word">${UI.shown === true ? redText(65, c - 1, v, t) : UI.shown}</p>${UI.score != null ? `<p>본문과 <b>${UI.score}%</b> 같습니다.${UI.score < 100 ? ' 색칠한 글자가 빠졌거나 다릅니다.' : ''}</p>` : ''}<div class="row">${btn('grade', '더 연습할래요', 'btn2 grow', 'data-n="0"')}${btn('grade', '외웠어요', 'btn grow', 'data-n="1"')}</div>`
      : `${pv ? `<div class="quote"><small>바로 앞 절</small><p class="word">${redText(65, pv[0] - 1, pv[1], rvText(...pv))}</p></div>` : ''}<textarea id="mt" placeholder="외운 대로 적거나, 소리 내어 외운 뒤 본문을 확인하세요." aria-label="외운 내용">${esc(UI.draft.mt || '')}</textarea>${btn('check', '본문 확인', 'btn')}`;
    return `<div class="stack"><div class="row sp"><h1>${c}장 ${v}절</h1>${btn('quit', '그만하기')}</div><div class="row sp"><i class="tag ${old ? 'warm' : ''}">${old ? '복습' : '새 구절'}</i><small>${UI.q.i + 1} / ${UI.q.list.length}</small></div>${barP(UI.q.i / UI.q.list.length * 100)}
    <div class="seg">${st.map((l, n) => `<button data-a="stage" data-n="${n + 1}" aria-pressed="${UI.stage === n + 1}">${l}</button>`).join('')}</div>
    <section class="card">${body}${UI.stage < 4 ? btn('stage', '다음 단계', 'btn', `data-n="${UI.stage + 1}"`) : ''}</section></div>`;
  }
  const cc = UI.mc, daysLeft = Math.ceil(mm.fresh.length / set().per);
  return `<div class="stack"><h1>계시록 암송</h1>${sub('memorize')}<section class="card"><p><span class="big">${mm.learned.length}절</span> <small>404절 중 ${pct(mm.learned.length, 404)}%</small></p>${barP(mm.learned.length / 4.04)}
  <p>오늘 복습 <b>${mm.due.length}절</b>, 새 구절 <b>${mm.next.length}절</b></p>${mm.due.length + mm.next.length ? btn('goMem', '암송 시작', 'btn') : `<p class="dim">오늘 분량을 마쳤습니다.</p>${mm.fresh.length ? btn('extra', '새 구절 더 외우기', 'btn2') : ''}`}
  ${mm.fresh.length ? `<small>하루 ${set().per}절이면 ${kd(add(ymd(), daysLeft))} 무렵 새 구절을 모두 익힙니다. 분량은 설정에서 바꿉니다.</small>` : ''}</section>
  <section class="card"><h2>장별 진도</h2><div class="cells">${REV.map((n, i) => { const k = Array.from({ length: n }, (_, v) => m[(i + 1) + '-' + (v + 1)]?.l > 0).filter(Boolean).length; return `<button data-a="mc" data-n="${i + 1}" aria-pressed="${cc === i + 1}" class="${k === n ? 'done' : k ? 'part' : ''}" aria-label="${i + 1}장 ${n}절 중 ${k}절">${i + 1}장</button>`; }).join('')}</div>
  ${cc ? `<div class="row sp"><h3>${cc}장</h3>${playing ? btn('stop', '멈춤') : btn('hearC', '이 장 듣기')}</div><small>구절을 누르면 바로 연습합니다.</small><div class="word">${cache[65][cc - 1].map((t, i) => `<button class="v" data-a="prac" data-v="${i + 1}"><sup>${i + 1}${m[cc + '-' + (i + 1)]?.l > 0 ? ' 외움' : ''}</sup>${redText(65, cc - 1, i + 1, t)}</button>`).join('')}</div>` : ''}</section></div>`;
}
const fresh1 = () => { UI.stage = 1; UI.hide = 1; UI.shown = null; UI.score = null; UI.open = new Set(); delete UI.draft.mt; };
function startMem(list) { stopTalk(); UI.q = { list, i: 0 }; fresh1(); if (mem()[list[0].join('-')]?.l > 0) UI.stage = 4; route('memorize'); scrollTo(0, 0); }
function compare(t, a) { // 띄어쓰기와 문장부호를 빼고 글자 순서를 맞춰 본다
  const cl = s => [...s].filter(c => /[가-힣0-9a-z]/i.test(c)), T = cl(t), A = cl(a), n = T.length, k = A.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(k + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = k - 1; j >= 0; j--) L[i][j] = T[i] === A[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ok = new Set(); for (let i = 0, j = 0; i < n && j < k;) if (T[i] === A[j]) { ok.add(i); i++; j++; } else L[i + 1][j] >= L[i][j + 1] ? i++ : j++;
  let i = -1; const html = [...t].map(c => { if (!/[가-힣0-9a-z]/i.test(c)) return esc(c); i++; return ok.has(i) ? esc(c) : `<mark>${esc(c)}</mark>`; }).join('');
  return [html, Math.floor(L[0][0] / Math.max(n, k, 1) * 100)];
}

/* ---------- 묵상, 기록, 설정 ---------- */
function vNotes() {
  const f = (UI.draft.nq || '').trim(), l = notes().filter(n => !f || (n.text + ' ' + (n.ref || '') + ' ' + n.d).includes(f)), e = UI.editNote && notes().find(n => n.id === UI.editNote);
  return `<div class="stack"><h1>묵상 기록</h1>${sub('notes')}<section class="card"><h2>${e ? '묵상 고치기' : '오늘의 묵상'}</h2>${e ? '' : `<label>말씀 구절 (적지 않아도 됩니다)<input id="nr" value="${esc(UI.draft.nr || '')}" placeholder="예: 요한계시록 1장 3절"></label>`}<textarea id="${e ? 'ne' : 'nn'}" aria-label="느낀 점" placeholder="느낀 점을 적어 주세요.">${esc(e ? UI.draft.ne ?? e.text : UI.draft.nn || '')}</textarea><div class="row">${btn(e ? 'saveEditNote' : 'saveFree', '저장', 'btn grow')}${e ? btn('cancelNote', '취소') : ''}</div></section>
  <section class="card"><header><h2>지난 묵상 <small>${l.length}건</small></h2></header><input id="nq" type="search" placeholder="구절, 내용, 날짜로 찾기" aria-label="묵상 찾기" value="${esc(UI.draft.nq || '')}"><div id="nl">${l.slice(0, 200).map(noteRow).join('') || none(f ? '찾는 묵상이 없습니다.' : '아직 적은 묵상이 없습니다. 성경에서 구절을 눌러도 적을 수 있습니다.')}</div></section></div>`;
}
const monthNav = () => `<div class="row sp">${btn('month', '이전 달', 'btn2', 'data-n="-1"')}<b>${UI.month.replace('-', '년 ').replace(/ 0?(\d+)$/, ' $1월')}</b>${btn('month', '다음 달', 'btn2', 'data-n="1"')}</div>`;
// 일정 여러 개 정리: 한꺼번에 넣은 것끼리 묶어 최근에 넣은 순서로 보인다(id 앞부분이 넣은 때)
function manyGroups() {
  const G = [], at = x => { const n = parseInt(x.id.slice(0, 8), 36); return x.id.length === 12 && n > 17e11 && n < 41e11 ? n : 0; };
  items('event').map(x => [at(x), x]).sort((a, b) => b[0] - a[0] || b[1].d.localeCompare(a[1].d)).forEach(([n, x]) => { const g = G.at(-1); g && (g[0] - n < 3000 || !n && !g[0]) && !!n === !!g[0] ? g[1].push(x) : G.push([n, [x]]); });
  return G;
}
function manyView() {
  const n = items('event').filter(x => UI.many.has(x.id)).length;
  return `<div class="row sp"><h3>여러 개 정리</h3>${btn('many', '닫기', 'link')}</div><small>일정이 아닌 것을 체크해서 할일이나 메모로 옮기거나 지웁니다. 최근에 넣은 것부터 보입니다.</small>${manyGroups().slice(0, 40).map(([t, l], i) => { const w = new Date(t); return `<div><div class="row sp"><small>${t ? `${md(ymd(w))} ${p2(w.getHours())}:${p2(w.getMinutes())}에 넣은 것` : '전에 넣은 것'} ${l.length}건</small>${l.length > 1 ? btn('mnAll', l.every(x => UI.many.has(x.id)) ? '모두 빼기' : '모두 고르기', 'link', `data-n="${i}"`) : ''}</div>${l.map(x => `<div class="item">${chk('mnTog', `${esc(x.title)}<br><small>${kd(x.d)} ${x.s || ''}${x.rep && x.rep !== '없음' ? ' ' + x.rep : ''}</small>`, UI.many.has(x.id), `data-id="${esc(x.id)}"`)}</div>`).join('')}</div>`; }).join('') || none('일정이 없습니다.')}${n ? `<div class="sheet stack" style="gap:8px"><b>${n}건 고름</b><div class="row wrap">${btn('mnGo', '할일로', 'btn2 grow', 'data-k="할일"')}${btn('mnGo', '메모로', 'btn2 grow', 'data-k="메모"')}${btn('mnGo', '지우기', 'btn2 grow danger', 'data-k="지우기"')}</div></div>` : ''}`;
}
const LOG = {
  weight: () => { const l = wts(); return form('weight') + chart(l) + l.slice().reverse().slice(0, 60).map(x => `<div class="item"><p class="grow"><b>${x.kg}kg</b> <small>${kd(x.d)}</small></p>${acts('weight', x)}</div>`).join(''); },
  exercise: () => form('exercise') + (exAll().slice(0, 80).map(x => `<div class="item"><p class="grow"><b>${esc(x.name)}</b> ${[x.min && x.min + '분', x.sets && x.sets + '세트', esc(x.memo)].filter(Boolean).join(', ')}<br><small>${kd(x.d)}</small></p>${acts('exercise', x)}</div>`).join('') || none('첫 운동을 적어 보세요.')),
  ledger: () => { const l = led(UI.month), out = sum(l, '지출'), by = CATS.map(c => [c, sum(l.filter(x => x.cat === c), '지출')]).filter(x => x[1]).sort((a, b) => b[1] - a[1]); const fx = fixSum(UI.month); return form('ledger') + monthNav() + `<p>매일 지출 <span class="big">${won(out)}</span></p><p class="dim">고정지출 ${won(fx)}, 모두 더한 지출 ${won(out + fx)}, 수입 ${won(sum(l, '수입'))}</p>` + by.map(([c, n]) => `<div><div class="row sp"><span>${c}</span><span>${won(n)}</span></div>${barP(n / out * 100)}</div>`).join('') + (l.map(x => `<div class="item"><p class="grow"><b class="${x.k === '수입' ? 'link' : ''}" style="padding:0">${x.k === '수입' ? '+' : ''}${won(x.amt)}</b> ${esc(x.memo || x.cat)}<br><small>${kd(x.d)} · ${esc(x.cat)}${x.pay ? ' · ' + esc(x.pay) : ''}</small></p>${acts('ledger', x)}</div>`).join('') || none('이 달의 내역이 없습니다.')); },
  event: () => { if (UI.many) return manyView(); const t = ymd(), l = Array.from({ length: 60 }, (_, i) => add(t, i)).flatMap(d => evs(d).map(e => [e, d])), seen = new Set(), u = l.filter(([e]) => !seen.has(e.id) && seen.add(e.id)), old = items('event').filter(e => !seen.has(e.id)).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 30); return form('event') + `<div class="row sp"><h3>다가오는 일정</h3>${items('event').length ? btn('many', '여러 개 정리', 'link') : ''}</div>` + (u.map(([e, d]) => evRow(e, d, 1)).join('') || none('60일 안에 일정이 없습니다.')) + (old.length ? '<h3>그 밖의 일정</h3>' + old.map(e => evRow(e, e.d, 1)).join('') : ''); },
  todo: () => `<section class="card">${form('todo')}</section>${todoAll()}`,
  diary: () => form('diary') + monthNav() + (items('dia-' + UI.month).sort((a, b) => b.d.localeCompare(a.d)).map(x => `<div class="item"><div class="grow"><small>${kd(x.d)}</small><p>${esc(x.text)}</p></div><div>${acts('diary', x)}</div></div>`).join('') || none('이 달의 일기가 없습니다.')),
  routine: () => { const t = ymd(), off = Store.get('routine').off || {}; return routines(t).map(r => `<div class="item">${rtRow(r, t)}${r.own ? acts('routine', r) : btn('rtOff', '숨기기', 'link', `data-id="${r.id}"`)}</div>`).join('') + Object.keys(off).filter(k => off[k]).map(k => `<div class="item"><span class="grow dim">${AUTO[k]?.[0] || '기도'}</span>${btn('rtOff', '다시 보이기', 'link', `data-id="${k}"`)}</div>`).join('') + form('routine'); },
  dday: () => form('dday') + (ddays().map(ddRow).join('') || none('시험일이나 기념일을 적으면 며칠 남았는지 오늘 화면에 나옵니다.')),
  study: () => { const d = dues(), x = d.find(y => y.id === UI.card) || d[0]; return (x ? `<div class="quote stack" style="gap:8px"><small>오늘 볼 카드 ${d.length}장</small><h3>${esc(x.q)}</h3>${UI.flip === x.id ? `<p style="white-space:pre-wrap">${esc(x.a)}</p><div class="row">${btn('stu', '아직', 'btn2 grow', `data-id="${x.id}" data-n="0"`)}${btn('stu', '알아요', 'btn grow', `data-id="${x.id}" data-n="1"`)}</div>` : btn('flip', '답 보기', 'btn', `data-id="${x.id}"`)}</div>` : none('오늘 볼 카드가 없습니다.')) + form('study') + items('study').map(y => `<div class="item"><p class="grow">${esc(y.q)}<br><small>다음 복습 ${kd(y.due)}</small></p>${acts('study', y)}</div>`).join(''); }
};
const vLog = () => { const k = UI.topic, g = home(k); return `<div class="stack ${k === 'work' && UI.wo ? 'wst' : ''}">${g === 'health' ? `<div class="row sp"><h1>${TOPICS[k]}</h1>${btn('go', '건강으로', 'pill', 'data-r="health"')}</div>` : k === 'work' && UI.wo ? diaHead('work', esc(UI.wo), `<div class="row">${btn('woMove', '이전', 'pill', `data-n="-1" ${wNext(-1) ? '' : 'disabled'}`)}${btn('woMove', '다음', 'pill', `data-n="1" ${wNext(1) ? '' : 'disabled'}`)}</div>`, false) : diaHead(k === 'fixed' ? 'ledger' : k, TOPICS[k], CALS.cal.includes(k) && k !== 'dday' ? calSeg('') : '') + (CALS.cal.includes(k) && k !== 'dday' ? '<h2>전체 목록</h2>' : '')}${k === 'work' ? vWork() : k === 'meet' ? vMeet() : k === 'fixed' ? fixCard(ymd().slice(0, 7)) + payBox() : k === 'todo' ? LOG.todo() : `<section class="card">${LOG[k]()}</section>${k === 'ledger' ? fixCard(UI.month) + payBox() : ''}`}</div>`; };
const SIZES = [[0.9, '작게'], [1, '보통'], [1.15, '크게'], [1.3, '더 크게'], [1.45, '최대']];
// 계정 동기화 칸. 비밀번호는 어디에도 저장하지 않는다
const when = t => { const d = new Date(t); return (ymd(d) === ymd() ? '오늘' : md(ymd(d))) + ' ' + d.toTimeString().slice(0, 5); };
function syncIn() {
  const s = Sync.state(), say = `<p id="sy-msg" role="status" class="${s.err ? 'over' : 'dim'}">${esc(s.err || s.msg)}</p>`, old = Sync.before() ? btn('syncBak', '합치기 전 기록 파일로 저장', 'link') : '';
  if (s.other) return `<p>전에 쓰던 계정과 다른 계정입니다. 이 기기의 기록을 이 계정에도 합칠까요?</p>${btn('syncJoin', '이 계정에 합치기', 'btn')}${btn('syncOut', '로그아웃')}${say}`;
  if (s.user) return `<p><b>${esc(s.email)}</b></p><p class="dim">${s.off ? '인터넷이 없습니다. 연결되면 자동으로 맞춥니다.' : !s.live ? (s.err ? '잠시 뒤 다시 연결합니다. 기록은 이 기기에 저장되어 있습니다.' : '계정 저장소에 연결하고 있습니다.') : s.wait ? '올리고 있습니다.' : '모두 맞췄습니다.'}${s.at ? ` 마지막 동기화 ${when(s.at)}` : ''}</p>${say}${btn('syncNow', '지금 맞추기', 'btn')}${btn('syncOut', '로그아웃')}${old}`;
  if (s.on && !s.err) return `<p class="dim">${s.off ? '인터넷이 없습니다. 연결되면 자동으로 맞춥니다.' : '로그인을 확인하고 있습니다.'}</p>`;
  return `<small>로그인하면 이 기기의 기록이 계정에 저장되고, 다른 기기와 합쳐집니다. <b>마이 플래너</b>에서 쓰던 이메일과 비밀번호를 그대로 쓰면 됩니다. 적어 둔 기록은 지워지지 않습니다.</small>
  <form data-sync><label>이메일<input id="sy-em" type="email" name="email" autocomplete="username" autocapitalize="none" value="${esc(UI.draft['sy-em'] || '')}"></label><label>비밀번호<input type="password" name="password" autocomplete="current-password"></label>${say}<button class="btn" ${s.busy ? 'disabled' : ''}>로그인</button></form>${btn('syncNew', '처음이면 계정 만들기')}${btn('syncPw', '비밀번호를 잊었을 때', 'link')}${old}`;
}
function drawSync() {
  if (!typing()) top(); const c = $('#sy'); if (!c) return; const s = Sync.state(), f = c.querySelector('form');
  if (f && !s.user && !s.other && (!s.on || s.err)) { const m = $('#sy-msg'); m.textContent = s.err || s.msg; m.className = s.err ? 'over' : 'dim'; f.querySelector('button').disabled = s.busy; } // 적던 이메일과 비밀번호를 지우지 않는다
  else c.innerHTML = syncIn();
}
function signIn(how) {
  const f = $('#sy form'), em = f.email.value.trim(), pw = f.password.value, say = t => { const m = $('#sy-msg'); m.textContent = t; m.className = 'over'; };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return say('이메일 주소를 확인해 주세요.');
  if (how !== 'forgot' && pw.length < 6) return say('비밀번호는 6자 이상입니다.');
  Sync[how](em, pw).then(ok => { if (ok && how !== 'forgot') delete UI.draft['sy-em']; });
}
function vSet() {
  const s = set();
  return `<div class="stack"><div class="row sp"><h1>설정</h1></div>
  ${window.PWA ? `<section class="card"><h2>앱 새로고침 <small>지금 버전 ${window.PWA.v}</small></h2><small>누르면 최신 화면을 받아 옵니다. 적어 둔 기록은 그대로 남습니다.</small>${btn('refresh', '새로고침', 'btn')}</section>` : ''}
  ${window.PWA ? `<section class="card"><h2>계정 동기화</h2><div id="sy">${syncIn()}</div></section>` : ''}
  <section class="card"><h2>글자 크기</h2><div class="sizes">${SIZES.map(([n, l]) => `<button data-a="fs" data-n="${n}" aria-pressed="${s.fs === n}"><b style="--z:${Math.round(17 * n)}px">가</b><span>${l}</span></button>`).join('')}</div><small>누르면 바로 바뀝니다. 성경 본문은 성경 화면의 가+, 가−로 따로 조절합니다.</small></section>
  <div class="grid">
  <section class="card"><h2>첫 화면에 보일 소주제</h2><small>체크를 풀어도 기록은 지워지지 않습니다.</small>${Object.entries(GROUP).map(([g, ks]) => `<h3>${g}</h3><div>${ks.map(k => chk('topic', HOME[k], on(k), `data-k="${k}"`)).join('')}</div>`).join('')}</section>
  <div class="stack"><section class="card"><h2>성경 1독</h2>${planForm()}${reading().left.length ? '' : btn('round', '다음 1독 시작', 'btn')}</section>
  <section class="card"><h2>암송과 듣기</h2><label>하루 새 구절<select id="s-per" data-set="per">${[1, 2, 3, 4, 5, 7, 10].map(n => `<option value="${n}" ${n === s.per ? 'selected' : ''}>${n}절</option>`).join('')}</select></label><label>읽어 주는 빠르기<select id="s-rate" data-set="rate">${[[0.7, '느리게'], [0.9, '보통'], [1.1, '조금 빠르게'], [1.3, '빠르게']].map(([n, l]) => `<option value="${n}" ${n === s.rate ? 'selected' : ''}>${l}</option>`).join('')}</select></label></section>
  <section class="card"><h2>기록 내보내기</h2><small>모든 기록을 JSON으로 복사합니다. 백업하거나 Muse 같은 AI에 붙여 넣을 수 있습니다. 가계부와 일기도 들어 있으니 붙여 넣을 곳을 확인하세요.</small>${btn('copyAll', '전체 기록 복사', 'btn')}${btn('copyWeek', '최근 7일 요약 복사')}</section>
  ${UI.imp ? inView() : ''}${window.PWA ? `<section class="card"><h2>백업과 되살리기</h2><small>${Sync.state().user ? '기록은 이 기기와 계정에 저장됩니다. 가끔 백업 파일도 저장해 두면 더 안전합니다.' : '기록은 이 핸드폰에만 저장됩니다. 앱을 지우면 기록도 지워지니 로그인하거나 가끔 백업 파일을 저장해 두세요.'}</small>${btn('saveFile', '백업 파일 저장', 'btn')}<label>백업 파일로 되살리기<input id="s-file" type="file" accept=".json,application/json"></label></section><section class="card"><h2>복사한 기록 가져오기</h2><small>기록 글을 복사한 뒤 아래 버튼을 누르세요. 아이폰이 물으면 붙여넣기를 누릅니다.</small>${btn('clip', '복사한 기록 가져오기', 'btn')}<label>버튼이 안 되면 여기에 붙여 넣기<textarea id="s-paste" placeholder="복사한 기록"></textarea></label>${btn('paste', '붙여 넣은 기록 읽기')}</section>` : ''}</div></div></div>`;
}
function weekText() {
  const t = ymd(), R = [add(t, -6), t], rd = Object.values(readMap()).filter(d => d && inR(d, R)).length, mm = memo(), w = wts().filter(x => inR(x.d, R)), l = [...new Set(days(R).map(d => d.slice(0, 7)))].flatMap(led).filter(x => inR(x.d, R)), ex = exAll().filter(x => inR(x.d, R));
  return [`최근 7일 (${R[0]} ~ ${R[1]})`, `성경: ${rd}장 읽음, 전체 ${reading().done.length}/1189장`, `계시록 암송: ${mm.learned.length}/404절, 복습 대기 ${mm.due.length}절`, `묵상: ${notes().filter(n => inR(n.d, R)).map(n => (n.ref || n.d) + ' - ' + n.text).join(' / ') || '없음'}`, `몸무게: ${w.map(x => x.d + ' ' + x.kg + 'kg').join(', ') || '없음'}`, `운동: ${ex.map(x => x.d + ' ' + x.name + (x.min ? ' ' + x.min + '분' : '')).join(', ') || '없음'}`, `매일 지출 ${won(sum(l, '지출'))}, 고정지출 매달 ${won(fixSum(t.slice(0, 7)))}, 수입 ${won(sum(l, '수입'))}`, `진행 업무: ${works().filter(wOpen).map(x => `${x.title}(${[x.org, x.st].filter(Boolean).join(', ')})`).join(', ') || '없음'}`, `남은 할일: ${todos().filter(x => !x.done).map(x => x.title).join(', ') || '없음'}`].join('\n');
}
const dump = () => JSON.stringify({ app: '나의 하루', version: 1, exported: ymd(), data: Store.all() }, null, 1);
// 다른 곳에서 만들어 온 기록("docs" 형식): 바로 덮어쓰지 않고, 앱 모양에 맞춘 뒤 이미 있는 것과 견주어 고르게 한다
const INK = d => ({ weight: 'weight', event: 'event', todo: 'todo', dday: 'dday', fixed: 'fixed', org: 'org', work: 'work', reg: 'reg' })[d] || (/^ex-/.test(d) ? 'exercise' : /^led-/.test(d) ? 'ledger' : /^dia-/.test(d) ? 'diary' : /^mtg-/.test(d) ? 'meet' : /^jot-/.test(d) ? 'jot' : null);
function readRecords(docs) {
  const out = []; let skip = 0;
  const day = v => /^\d{4}-\d\d-\d\d$/.test(v) && ymd(toD(v)) === v, KD = { out: '지출', expense: '지출', in: '수입', income: '수입' };
  for (const [doc, D] of Object.entries(docs)) {
    const k0 = INK(doc); if (!k0) { skip++; continue; }
    for (const [id0, o0] of Object.entries((D && D.i) || {})) {
      if (!o0 || typeof o0 !== 'object') continue;
      const fx = k0 === 'ledger' && isFix(id0, o0) && day(o0.d), k = fx ? 'fixed' : k0, o = fx ? toFix(o0) : o0;
      const x = {}; let bad = false;
      for (const [n, , t, at = ''] of FORMS[k].f) {
        let v = o[n] ?? ''; if (typeof v === 'object') v = '';
        if (k === 'ledger' && n === 'k') v = KD[v] || v;
        if (Array.isArray(t)) { if (!t.includes(v)) { if (k === 'ledger' && n === 'k') bad = true; v = n === 'cat' ? '기타' : t[0]; } }
        else if (t === 'number') { v = v === '' ? '' : Number(v); if (v !== '' && !(v >= +(at.match(/min="(\d+)"/)?.[1] || 0) && v <= +(at.match(/max="(\d+)"/)?.[1] || 1e12))) bad = true; }
        else { v = String(v).slice(0, 5000).trim(); if (t === 'date' && v && !day(v)) bad = true; if (t === 'time' && v && !/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) v = ''; }
        if (v === '' && !/data-opt/.test(at)) bad = true;
        x[n] = v;
      }
      if (bad) { skip++; continue; }
      if (k === 'todo' && day(o.done)) x.done = o.done;
      if (k === 'reg') { if (x.rep !== '매주' && !x.dom || x.rep === '매년' && !x.mon) { skip++; continue; } x.from = day(o.from) ? o.from : ymd(); }
      if (k === 'fixed') { x.from = /^\d{4}-\d\d$/.test(o.from) ? o.from : ymd().slice(0, 7); x.to = /^\d{4}-\d\d$/.test(o.to) ? o.to : ''; }
      const id = FORMS[k].id ? FORMS[k].id(x) : /^[\w-]{1,60}$/.test(id0) && !/^__/.test(id0) ? (k === 'org' && items('org').find(y => y.name === x.name)?.id) || id0 : uid(), old = items(FORMS[k].doc(x)), same = {
        weight: y => y.d === x.d && +y.kg === x.kg, exercise: y => y.d === x.d && y.name === x.name && +y.min === +x.min, ledger: y => y.d === x.d && y.k === x.k && +y.amt === x.amt && (y.memo || '') === x.memo,
        event: y => y.title === x.title && (y.s || '') === x.s && (y.d === x.d || (y.rep === x.rep && occurs(y, x.d))), todo: y => y.title === x.title && (y.due || '') === x.due, dday: y => y.title === x.title && y.d === x.d, diary: y => y.text === x.text, fixed: y => y.name === x.name && +y.amt === x.amt && !y.to,
        org: y => y.name === x.name && (y.who || '') === x.who && (y.memo || '') === x.memo && (y.duty || '') === x.duty && (y.ref || '') === x.ref && y.kind === x.kind, work: y => y.title === x.title && (y.org || '') === x.org, reg: y => ['title', 'org', 'cat', 'rep', 'wd', 'mon', 'dom', 'ld', 'memo'].every(n => String(y[n] ?? '') === String(x[n] ?? '')), meet: y => y.title === x.title && y.d === x.d, jot: y => y.title === x.title && y.d === x.d
      }[k], was = old.find(y => y.id === id);
      if (k === 'org' && was) FORMS.org.f.forEach(([n]) => { if (x[n] === '') x[n] = was[n] ?? ''; }); // 빈칸으로는 앱에 적어 둔 담당자나 메모를 지우지 않는다
      const st = old.some(same) ? 'same' : was ? 'diff' : 'new';
      out.push({ k, id, x, st, was, on: st === 'new' || (st === 'diff' && /^(org|reg)$/.test(k)) || (st === 'diff' && k === 'ledger' && !['지출', '수입'].includes(was.k)) });
    }
  }
  return { l: out.sort((a, b) => (a.x.d || a.x.due || '9').localeCompare(b.x.d || b.x.due || '9')), skip };
}
const inText = { weight: x => x.kg + 'kg', exercise: x => esc(x.name) + (x.min ? ` ${x.min}분` : ''), ledger: x => `${x.k === '수입' ? '+' : ''}${won(x.amt)} ${esc(x.memo || x.cat)}`, fixed: x => `${won(x.amt)} ${esc(x.name)}`, event: x => `${x.s} ${esc(x.title)}${x.rep !== '없음' ? ' ' + x.rep : ''}`, todo: x => esc(x.title), dday: x => esc(x.title), diary: x => esc(x.text.slice(0, 40)), org: x => `${esc(x.kind)} ${esc(x.name)}${x.who || x.memo ? ` <small>${esc([x.who, x.memo].filter(Boolean).join(', '))}</small>` : ''}${x.duty ? ` <small>맡은 업무 ${duty(x).length}가지</small>` : ''}${x.ref ? ' <small>참고 메모 있음</small>' : ''}`, work: x => `${esc(x.title)} <small>${esc([x.org, x.st].filter(Boolean).join(', '))}</small>`, reg: x => `${esc(x.title)} <small>${esc([x.org, x.cat].filter(Boolean).join(', '))}, ${regWhen(x)}</small>`, meet: x => esc(x.title), jot: x => esc(x.title) };
function inView() {
  const { l, skip } = UI.imp, n = l.filter(x => x.on).length, ks = Object.keys(TOPICS).filter(k => l.some(x => x.k === k));
  return `<section class="card" id="imp"><h2>넣을 기록 고르기</h2><small>눌러서 빼거나 넣을 수 있습니다. 이미 있는 기록은 빼 두었습니다.</small>${ks.map(k => { const g = l.map((x, i) => [x, i]).filter(([x]) => x.k === k), c = g.filter(([x]) => x.on); return `<div class="paste"><div class="row sp"><h3>${TOPICS[k]} ${c.length} / ${g.length}건</h3>${btn('impAll', c.length ? '모두 빼기' : '모두 넣기', 'link', `data-k="${k}"`)}</div>${k === 'ledger' && c.length ? `<p class="dim">고른 지출 ${won(sum(c.map(([x]) => x.x), '지출'))}</p>` : k === 'fixed' && c.length ? `<p class="dim">한 달에 ${won(c.reduce((s, [x]) => s + x.x.amt, 0))}</p>` : ''}${g.map(([x, i]) => `<div class="item">${chk('impTog', `${inText[k](x.x)}<br><small>${k === 'fixed' ? `매달 ${x.x.day || 1}일, ${+x.x.from.slice(5)}월부터` : x.x.d || x.x.due ? kd(x.x.d || x.x.due) : /^(org|reg|work)$/.test(k) ? (x.st === 'new' ? '새로 넣음' : '바뀜') : '날짜 없음'}${x.st === 'same' ? ', 이미 있습니다' : x.st === 'diff' ? `, <b class="danger">지금은 ${inText[k](x.was)}</b>` : ''}</small>`, x.on, `data-n="${i}"`)}</div>`).join('')}</div>`; }).join('')}${skip ? `<small>읽을 수 없는 ${skip}건은 뺐습니다.</small>` : ''}${n ? btn('impAdd', `기록 ${n}건 넣기`, 'btn') : none('새로 넣을 기록이 없습니다.')}${btn('impEnd', '닫기')}</section>`;
}
function restore(s) {
  const c = String(s || ''), i0 = c.indexOf('{'), i1 = c.lastIndexOf('}'); if (i0 >= 0 && i1 > i0) s = c.slice(i0, i1 + 1); // 앞뒤에 다른 말이 붙어 있어도 기록만 읽는다
  try { JSON.parse(s); } catch (e) { s = s.replace(/[\u201c\u201d]/g, '"').replace(/\u00a0/g, ' '); }
  let j; try { j = JSON.parse(s); } catch (e) { return toast('백업 내용을 읽지 못했습니다. 전체를 붙여 넣었는지 확인해 주세요.'); }
  const ob = x => x && typeof x === 'object' && !Array.isArray(x);
  if (ob(j) && j.app === '나의 하루' && ob(j.docs)) {
    const m = readRecords(j.docs); if (!m.l.length) return toast('넣을 수 있는 기록이 없습니다.');
    UI.imp = m; delete UI.draft['s-paste']; render(); $('#imp')?.scrollIntoView({ block: 'start' }); return;
  }
  if (!ob(j) || j.app !== '나의 하루' || !ob(j.data) || !Object.values(j.data).every(ob)) return toast('나의 하루 백업이 아닙니다.');
  const n = Object.entries(j.data); n.forEach(([id, d]) => Store.patch(id, d));
  delete UI.draft['s-paste']; render(); toast('기록을 되살렸습니다.');
}
async function saveFile(old, tag) {
  old = typeof old === 'string' ? old : ''; const name = `나의하루-${old ? tag : '백업'}-` + ymd() + '.json', f = new File([old || dump()], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] });
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    if (!old) Store.patch('settings', { backup: ymd() }); toast('백업 파일을 만들었습니다.');
  } catch (e) { if (e.name !== 'AbortError') toast('백업 파일을 만들지 못했습니다.'); }
}
const tip = () => window.PWA && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches && !UI.noTip ? `<section class="card"><h2>홈 화면에 앱으로 설치하기</h2><p>사파리 아래쪽 공유 버튼을 누르고 <b>홈 화면에 추가</b>를 고르세요. 기록은 설치한 앱에서 시작해야 그대로 이어집니다.</p>${btn('noTip', '닫기')}</section>` : '';
async function copy(s) { try { await navigator.clipboard.writeText(s); toast('복사했습니다.'); } catch (e) { toast('복사하지 못했습니다. 다시 눌러 주세요.'); } }

/* ---------- 회의·메모와 업무판: 이름(조직, 종목, 회의)은 사용자가 앱에서 정한다. 여기에는 아무 이름도 적지 않는다 ---------- */
const works = () => items('work').sort((a, b) => (a.st === '완료') - (b.st === '완료') || (a.due || '9').localeCompare(b.due || '9') || (a.chk || '9').localeCompare(b.chk || '9'));
const wOpen = x => x.st !== '완료', wLate = x => wOpen(x) && x.due && x.due < ymd(), wChk = x => wOpen(x) && ((x.chk && x.chk <= ymd()) || x.st === '점검');
const wlogs = id => items('wlog').filter(x => x.w === id).sort((a, b) => (b.ts || 0) - (a.ts || 0));
const wOf = x => x.org || ETC, wWho = x => x.who || (o => o?.who && o.who !== EMPTY ? o.who : '')(items('org').find(o => o.name === x.org));
const wNeed = () => works().filter(x => wLate(x) || (wOpen(x) && x.due === ymd()) || wChk(x) || (wOpen(x) && x.st === '막힘'));
// 정기 업무: 매주·매월·매년 마감마다 다시 나타난다. 한 표시는 regd-해 에 '업무_마감일' 로 남긴다
const WD = '일월화수목금토';
const monDue = (y, m, x) => { const f = new Date(y, m, 1); return ymd(new Date(f.getFullYear(), f.getMonth(), Math.min(+x.dom || 31, new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate()))); };
function regNext(x, d, back) { // back 이면 d 보다 앞선 마지막 마감, 아니면 d 이후 첫 마감
  const a = toD(d), y = a.getFullYear(), m = a.getMonth();
  if (x.rep === '매주') { const n = add(d, (WD.indexOf(x.wd) - a.getDay() + 7) % 7); return back ? add(n, -7) : n; }
  const l = x.rep === '매월' ? [-1, 0, 1].map(i => monDue(y, m + i, x)) : [-1, 0, 1].map(i => monDue(y + i, (+x.mon || 12) - 1, x));
  return back ? l.filter(z => z < d).at(-1) : l.find(z => z >= d);
}
const regKey = (x, due) => x.id + '_' + due, regDoc = due => 'regd-' + due.slice(0, 4), regDone = (x, due) => Store.get(regDoc(due)).i?.[regKey(x, due)]?.d;
const regLd = x => x.ld === '' || x.ld == null ? { 매주: 2, 매월: 5, 매년: 30 }[x.rep] : +x.ld;
const regLate = x => { const p = regNext(x, ymd(), 1); return p >= (x.from || ymd()) && !regDone(x, p) ? p : ''; };
const regs = () => items('reg').map(x => { const late = regLate(x); return { ...x, late, due: late || regNext(x, ymd()) }; }).sort((a, b) => a.due.localeCompare(b.due) || a.title.localeCompare(b.title));
const regNeed = () => regs().flatMap(x => { const n = regNext(x, ymd()), l = x.late ? [{ ...x }] : []; if (gap(ymd(), n) <= regLd(x) && !regDone(x, n)) l.push({ ...x, late: '', due: n }); return l; }).sort((a, b) => a.due.localeCompare(b.due));
const regWhen = x => x.rep === '매주' ? `매주 ${x.wd}요일` : (x.rep === '매년' ? `매년 ${x.mon}월 ` : '매월 ') + (+x.dom === 31 && !(x.rep === '매년') ? '말일' : x.dom + '일');
const regRow = (x, full) => { const t = ymd(), dn = regDone(x, x.due), open = full && UI.rg === x.id, h = open ? Store.ids('regd-').flatMap(id => items(id)).filter(y => y.id.startsWith(x.id + '_')).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 5) : [];
  return `<div class="wi"><div class="item">${chk('regChk', `<b>${esc(x.title)}</b><br><small>${full ? regWhen(x) + ' · ' : x.org ? esc(x.org) + ' · ' : ''}<span class="${x.late || (x.due === t && !dn) ? 'danger' : ''}">${dn ? `${md(x.due)} 마감분 끝냄` : x.late ? `${md(x.due)} 마감 지남` : x.due === t ? '오늘 마감' : md(x.due) + ' 마감'}</span></small>`, dn, `data-id="${esc(x.id)}" data-d="${x.due}"`)}${full ? btn('rg', open ? '접기' : '자세히', 'link', `data-id="${esc(x.id)}"`) : btn('rGo', '자세히', 'link', `data-id="${esc(x.id)}"`)}</div>${open ? `<div class="stack wd">${x.memo ? `<p style="white-space:pre-wrap">${esc(x.memo)}</p>` : ''}${h.length ? `<small>최근에 끝낸 마감: ${h.map(y => md(y.id.slice(-10))).join(', ')}</small>` : ''}<div class="row">${acts('reg', x)}</div></div>` : ''}</div>`; };
// 할일 칸에 함께 보이는 그날의 업무. 따로 베끼지 않고 업무판의 기록을 그대로 보여 주고 체크한다
const wDue = x => wLate(x) || x.due === ymd() ? (wLate(x) ? md(x.due) + ' 마감 지남' : '오늘 마감') : x.st === '막힘' ? '막힘' : wChk(x) ? '점검할 일' : x.due ? md(x.due) + ' 마감' : x.chk ? md(x.chk) + ' 점검' : x.st;
const wTick = x => `<div class="item">${chk('wDone', `<b>${esc(x.title)}</b><br><small>${esc(wOf(x))} · ${wOpen(x) ? `<span class="${wLate(x) || x.due === ymd() || x.st === '막힘' ? 'danger' : ''}">${wDue(x)}</span>` : '완료'}</small>`, !wOpen(x), `data-id="${esc(x.id)}"`)}${btn('wGo', '자세히', 'link', `data-id="${esc(x.id)}"`)}</div>`;
function dayWork(d, only) { // only: 그날이 마감이나 점검일인 것만 (달력 칸)
  const t = ymd(), on = x => regNext(x, d) === d && d >= (x.from || t);
  if (only || d !== t) return { g: items('reg').filter(on).map(x => ({ ...x, due: d, late: d < t && !regDone(x, d) ? d : '' })), w: works().filter(x => x.due === d || (wOpen(x) && x.chk === d)) };
  const back = items('reg').flatMap(x => Store.ids('regd-').flatMap(id => items(id)).filter(y => y.d === t && y.id.startsWith(x.id + '_')).map(y => ({ ...x, due: y.id.slice(-10), late: '' }))); // 오늘 체크한 것은 오늘까지 보인다
  return { g: [...regNeed().filter(x => x.due <= t), ...back], w: [...wNeed(), ...works().filter(x => x.done === t)] };
}
const workLeft = ({ g, w }) => g.filter(x => !regDone(x, x.due)).length + w.filter(wOpen).length;
const workFold = (d, W = dayWork(d), only) => { const L = [...W.g.map(x => [regDone(x, x.due) ? 1 : 0, x.due, regRow(x)]), ...W.w.map(x => [wOpen(x) ? 0 : 1, x.due || x.chk || '', wTick(x)])].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1])).map(x => x[2]), n = workLeft(W);
  return L.length ? `<div class="tw">${fold('todo-work', `<b>${d === ymd() && !only ? '챙길 업무' : '이날 업무'}</b> <small>${n ? n + '건' : '모두 끝냄'}</small>`, `<div>${L.slice(0, 5).join('')}</div>${L.length > 5 ? fold('todo-more', `나머지 ${L.length - 5}건`, `<div>${L.slice(5).join('')}</div>`) : ''}${btn('go', '업무판 열기', 'link', 'data-r="log-work"')}`, true)}</div>` : ''; };
const calWork = d => { if (UI.tab === 'health' || !shown('todo')) return []; const W = dayWork(d, 1); return [...W.w.map(x => [x.title, !wOpen(x)]), ...W.g.map(x => [x.title, !!regDone(x, d)])].sort((a, b) => a[1] - b[1]); }; // 달력 칸에 쓰는 업무
const regBox = l => l.length ? `<section class="card"><h2>정기 업무 <small>${l.length}가지</small></h2>${[...new Set(l.map(x => x.cat || ''))].sort((a, b) => !a - !b || a.localeCompare(b)).map(c => { const g = l.filter(x => (x.cat || '') === c), n = g.filter(x => x.late).length; return fold('r-' + c, `<b>${esc(c) || '그 밖'}</b> <small>${g.length}가지${n ? `, <span class="danger">지남 ${n}</span>` : ''}</small>`, `<div>${g.map(x => regRow(x, 1)).join('')}</div>`, l.length < 6); }).join('')}</section>` : '';
const wRow = (x, tag) => {
  const open = UI.wk === x.id, who = wWho(x), lg = open ? wlogs(x.id) : [];
  return `<div class="wi"><button class="wh" data-a="wk" data-id="${esc(x.id)}" aria-expanded="${open}"><span class="row wrap"><i class="tag ${x.st === '막힘' ? 'bad' : x.st === '점검' ? 'warm' : x.st === '완료' ? 'off' : ''}">${x.st}</i>${tag ? `<small>${esc(wOf(x))}</small>` : ''}</span><b>${esc(x.title)}</b><small>${[who && esc(who), wOpen(x) && x.due && `<span class="${wLate(x) ? 'danger' : ''}">${wLate(x) ? `마감 ${gap(x.due, ymd())}일 지남` : '마감 ' + md(x.due)}</span>`, wOpen(x) && x.chk && `<span class="${x.chk <= ymd() ? 'danger' : ''}">점검 ${x.chk === ymd() ? '오늘' : md(x.chk)}</span>`, x.done && md(x.done) + ' 완료'].filter(Boolean).join(' · ') || '담당자와 마감일이 없습니다'}</small></button>
  ${open ? `<div class="stack wd"><div class="chips" role="group" aria-label="진행 단계">${ST.map(s => `<button data-a="wSt" data-id="${esc(x.id)}" data-k="${s}" aria-pressed="${x.st === s}">${s}</button>`).join('')}</div>${x.memo ? `<p style="white-space:pre-wrap">${esc(x.memo)}</p>` : ''}${x.o ? `<small>지시한 날 ${kd(x.o)}</small>` : ''}
  ${fold('w-log', '<b>점검 적기</b>', `<div class="stack"><label>점검한 내용<textarea id="wl-${esc(x.id)}" placeholder="예: 장소는 정했고 물품은 아직">${esc(UI.draft['wl-' + x.id] || '')}</textarea></label><label>다음 점검일<input id="wn-${esc(x.id)}" type="date" value="${esc(UI.draft['wn-' + x.id] ?? (x.chk > ymd() ? x.chk : ''))}"></label>${btn('wLog', '점검 기록 남기기', 'btn', `data-id="${esc(x.id)}"`)}</div>`)}
  ${lg.length ? fold('w-logs', `<b>점검 기록</b> <small>${lg.length}건, 마지막 ${md(lg[0].d)}</small>`, `<div>${lg.map(l => `<div class="item"><p class="grow"><small>${kd(l.d)} · ${esc(l.st || '')}</small><br>${esc(l.text)}</p>${btn('wLogDel', '지우기', 'link danger', `data-id="${esc(l.id)}"`)}</div>`).join('')}</div>`) : ''}<div class="row">${acts('work', x)}</div></div>` : ''}</div>`;
};
function orgBox() {
  const l = items('org'), ed = UI.edit?.k === 'org', open = UI.og || ed;
  return `<section class="card" id="orgs"><header><h2>조직·종목·회의 이름</h2>${btn('ogOpen', open ? '닫기' : '고치기', 'link')}</header>${open ? form('org') + ORGK.map(k => { const g = orgs(k).filter(x => x.kind === k); return g.length ? `<h3>${k}</h3><div>${g.map(x => `<div class="item"><p class="grow">${esc(x.name)}${x.who || x.memo ? ` <small>${esc([x.who, x.memo].filter(Boolean).join(', '))}</small>` : ''}</p>${acts('org', x)}</div>`).join('')}</div>` : ''; }).join('') : `<p class="dim">${l.length ? esc(ORGK.flatMap(k => orgs(k).filter(x => x.kind === k).map(x => x.name)).join(', ')) : '관리할 조직과 종목, 자주 하는 회의 이름을 적어 두면 업무와 회의록을 나눠 볼 수 있습니다.'}</p>`}</section>`;
}
const dutyAll = o => (o.duty || '').split('\n').map(s => s.trim()).filter(Boolean), duty = o => dutyAll(o).filter(s => s[0] !== '#'); // '# 이름' 줄은 묶음 제목
function dutyView(o) {
  const G = [['', []]]; let i = 0; dutyAll(o).forEach(s => { if (s[0] === '#') G.push([s.replace(/^#+\s*/, ''), []]); else G.at(-1)[1].push([s, i++]); });
  return G.filter(g => g[1].length).map(([h, l]) => { const v = `<div>${l.map(([t, n]) => { const m = t.match(/^(.{1,30}?)\s*[:：]\s+(.+)$/); return `<div class="item"><p class="grow">${m ? `<b>${esc(m[1])}</b><br><small>${esc(m[2])}</small>` : esc(t)}</p>${btn('dutyGo', '업무로 적기', 'link', `data-n="${n}"`)}</div>`; }).join('')}</div>`; return h ? fold('d-' + h, `<b>${esc(h)}</b> <small>${l.length}가지</small>`, v) : v; }).join('');
}
// 업무판의 조직·종목 순서. 목록, 이름 줄, 옆으로 넘기기가 모두 이 순서를 쓴다
const wCats = () => { const K = new Map(orgs().map(x => [x.name, x.kind])), C = [...new Set([...K.keys(), ...works().map(wOf), ...items('reg').map(wOf)])]; return [['조직', C.filter(c => K.get(c) === '조직')], ['종목', C.filter(c => K.get(c) === '종목')], ['그 밖', C.filter(c => !K.get(c))]]; };
const wAll = () => wCats().flatMap(x => x[1]);
const wNext = n => { const L = wAll(), i = L.indexOf(UI.wo); return i < 0 ? '' : L[i + n] || ''; };
const wHash = c => 'log-work' + (c ? '/' + encodeURIComponent(c) : '');
// 업무판의 글자를 한꺼번에 바꾸기: 이름은 다른 기록과 이어져 있어 건드리지 않고 내용만 바꾼다. 띄어쓰기가 달라도 찾는다
const SWF = { org: ['duty', 'ref', 'memo'], work: ['title', 'memo'], reg: ['title', 'memo'] };
const swRe = () => { const a = (UI.draft.sw1 || '').replace(/\s+/g, ''); return a ? new RegExp([...a].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[ \\t]*'), 'g') : null; };
function swHits() {
  const re = swRe(), out = []; if (!re) return out;
  for (const k in SWF) for (const x of items(k)) for (const n of SWF[k]) for (const m of String(x[n] || '').matchAll(re)) out.push({ k, id: x.id, n, at: k === 'org' ? x.name : wOf(x), t: x[n].slice(0, m.index).split('\n').at(-1).slice(-12) + '\u0001' + m[0] + '\u0002' + x[n].slice(m.index + m[0].length).split('\n')[0].slice(0, 16) });
  return out;
}
function swList() {
  const h = swHits(), b = (UI.draft.sw2 || '').trim(); if (!swRe()) return '';
  return h.length ? `${h.slice(0, 8).map(x => `<p><small>${esc(x.at)}</small><br>${esc(x.t).replace('\u0001', '<mark>').replace('\u0002', '</mark>')}</p>`).join('')}${h.length > 8 ? `<small>그 밖에 ${h.length - 8}곳</small>` : ''}${b ? btn('swGo', `${h.length}곳 바꾸기`, 'btn') : '<small>바꿀 말을 적으면 바꾸기 버튼이 나옵니다.</small>'}` : '<small>업무판에 그 글자가 없습니다.</small>';
}
const swBox = () => `<section class="card">${fold('w-swap', '<b>글자 한꺼번에 바꾸기</b>', `<div class="stack" style="gap:10px"><input id="sw1" aria-label="지금 글자" placeholder="지금 글자" value="${esc(UI.draft.sw1 || '')}"><input id="sw2" aria-label="바꿀 글자" placeholder="바꿀 글자" value="${esc(UI.draft.sw2 || '')}"><div id="swl" class="stack" style="gap:8px">${swList()}</div></div>`)}</section>`;
function vWork() {
  const W = works(), need = wNeed(), rn = regNeed(), rAll = regs(), re = UI.edit?.k === 'reg', ra = UI.addK === 'reg', ed = UI.edit?.k === 'work', open = UI.addK === 'work', n = f => W.filter(f).length, F = UI.wo;
  const oCard = c => { const l = W.filter(x => wOf(x) === c), o = items('org').find(x => x.name === c), g = rAll.filter(x => wOf(x) === c), k = l.filter(wOpen).length, a = l.filter(wLate).length + g.filter(x => x.late).length, b = l.filter(wChk).length, h = l.filter(x => x.st === '막힘').length; return `<button data-a="wo" data-k="${esc(c)}"><b>${esc(c)}</b><small>${o?.who === EMPTY ? '<i class="tag off">공석</i>' : esc(o?.who || (o ? o.kind : ''))}</small>${o?.memo ? `<small>${esc(o.memo)}</small>` : ''}<span>${k ? `진행 ${k}` : g.length ? '' : l.length ? '모두 끝냄' : '업무 없음'}${g.length ? `${k ? ' · ' : ''}정기 ${g.length}` : ''}</span>${(t => t ? `<small class="nx">${esc(t)}</small>` : '')((l.find(wOpen) || [...g].sort((x, y) => x.due.localeCompare(y.due))[0])?.title)}${a || b || h ? `<span class="danger">${[a && `지연 ${a}`, b && `점검 ${b}`, h && `막힘 ${h}`].filter(Boolean).join(' · ')}</span>` : ''}</button>`; };
  const add = open || ed ? `<section class="card"><h2>${ed ? '업무 고치기' : '새 업무'}</h2>${form('work')}${ed ? '' : btn('addK', '닫기')}</section>` : re || ra ? `<section class="card"><h2>${re ? '정기 업무 고치기' : '새 정기 업무'}</h2>${form('reg')}${re ? '' : btn('addK', '닫기')}</section>` : `<div class="row">${btn('addK', '+ 업무', 'btn grow', 'data-k="work"')}${btn('addK', '+ 정기 업무', 'btn2 grow', 'data-k="reg"')}</div>`;
  if (F) {
    const o = items('org').find(x => x.name === F), l = W.filter(x => wOf(x) === F), a = l.filter(wOpen), z = l.filter(x => !wOpen(x));
    const L = wAll();
    return `<div class="wnav">${btn('wo', '목록', 'pill', 'data-k="" aria-label="업무판 목록으로"')}<div id="wtabs" role="group" aria-label="조직과 종목">${L.map(c => `<button data-a="wo" data-k="${esc(c)}" aria-pressed="${c === F}">${esc(c)}</button>`).join('')}</div></div>
    <div class="stack" data-slide>${o?.who ? `<p>${o.who === EMPTY ? '<i class="tag off">공석</i>' : '담당 ' + esc(o.who)}</p>` : ''}${o?.memo ? `<p class="dim">${esc(o.memo)}</p>` : ''}${o?.duty ? `<section class="card">${fold('w-duty', `<b>맡은 업무</b> <small>${duty(o).length}가지</small>`, dutyView(o), !a.length)}</section>` : ''}${o?.ref ? `<section class="card">${fold('w-ref', '<b>참고 메모</b>', `<p style="white-space:pre-wrap">${esc(o.ref)}</p>${btn('refEd', '고치기', 'link', `data-id="${esc(o.id)}"`)}`)}</section>` : ''}${add}${regBox(rAll.filter(x => wOf(x) === F))}<section class="card"><h2>하고 있는 일 <small>${a.length}건</small></h2><div>${a.map(x => wRow(x)).join('') || none('남은 업무가 없습니다.')}</div></section>${z.length ? `<section class="card">${fold('w-done', `<b>끝낸 일</b> <small>${z.length}건</small>`, `<div>${z.sort((x, y) => (y.done || '').localeCompare(x.done || '')).slice(0, 50).map(x => wRow(x)).join('')}</div>`)}</section>` : ''}</div>`;
  }
  return `<section class="stats">${[['진행 중', n(wOpen)], ['마감 지남', n(wLate) + rn.filter(x => x.late).length], ['점검할 일', n(wChk)], ['막힌 일', n(x => x.st === '막힘')]].map(([t, v]) => `<div><span>${t}</span><b>${v}건</b></div>`).join('')}</section>${add}
  <section class="card"><h2>오늘 챙길 업무 <small>${need.length + rn.length}건</small></h2><div>${rn.slice(0, 5).map(x => regRow(x)).join('')}${rn.length > 5 ? fold('r-need', `나머지 정기 업무 ${rn.length - 5}건`, rn.slice(5).map(x => regRow(x)).join('')) : ''}${need.slice(0, 5).map(x => wRow(x, 1)).join('')}${need.length > 5 ? fold('w-need', `나머지 ${need.length - 5}건`, need.slice(5).map(x => wRow(x, 1)).join('')) : ''}${need.length + rn.length ? '' : none(W.length ? '마감이 지났거나 점검할 업무가 없습니다.' : '업무를 적으면 마감과 점검일에 맞춰 여기에 모아 보여 드립니다.')}</div></section>
  ${wCats().map(([t, l]) => { const z = W.filter(x => wOpen(x) && l.includes(wOf(x))).length; return l.length ? fold('w-' + t, `<h2>${t} <small>${l.length}곳${z ? `, 진행 ${z}건` : ''}</small></h2>`, `<div class="ogs">${l.map(oCard).join('')}</div>`, true, 'big1') : ''; }).join('')}${orgBox()}${W.length || orgs().length || rAll.length ? swBox() : ''}`;
}
const meets = () => [...Store.ids('mtg-').flatMap(id => items(id).map(x => ({ ...x, k: 'meet' }))), ...Store.ids('jot-').flatMap(id => items(id).map(x => ({ ...x, k: 'jot', kind: '메모' })))].sort((a, b) => !!b.pin - !!a.pin || b.d.localeCompare(a.d) || b.id.localeCompare(a.id));
const mAttr = x => `data-id="${esc(x.id)}" data-k="${x.k}" data-d="${esc(x.d)}"`;
function meetList() {
  const q = (UI.draft.mq || '').trim().toLowerCase(), all = meets(), l = all.filter(x => (!UI.mk || x.kind === UI.mk) && (!q || [x.title, x.text, x.dec, x.task, x.who, x.kind, x.d].join(' ').toLowerCase().includes(q)));
  const N = UI.mAll ? 500 : 10;
  return l.slice(0, N).map(x => `<div class="wi"><button class="wh" data-a="mo" data-id="${esc(x.id)}" aria-expanded="${UI.mo === x.id}"><span class="row wrap">${x.pin ? '<i class="tag warm">고정</i>' : ''}<i class="tag">${esc(x.kind)}</i><small>${kd(x.d)}</small></span><b>${esc(x.title)}</b>${UI.mo === x.id ? '' : `<small>${esc((x.dec || x.text || '').slice(0, 70))}</small>`}</button>${UI.mo === x.id ? meetOne(x) : ''}</div>`).join('') + (l.length > N ? btn('mAll', `더 보기 (${l.length - N}건)`) : '') || none(all.length ? '찾는 기록이 없습니다.' : '회의록이나 메모를 적으면 여기에 모입니다.');
}
function meetOne(x) {
  const sec = (h, t) => t ? `<div><h3>${h}</h3><p style="white-space:pre-wrap">${esc(t)}</p></div>` : '';
  return `<div class="stack wd">${x.who ? `<p><small>참석자</small> ${esc(x.who)}</p>` : ''}${x.k === 'jot' ? `<p style="white-space:pre-wrap">${esc(x.text)}</p>` : sec('내용', x.text) + sec('결정한 것', x.dec) + sec('할 일', x.task)}${UI.ex?.id === x.id ? exView() : btn('exGo', '일정·할일·업무 뽑기', 'btn', mAttr(x))}<div class="row wrapr">${btn('mPin', x.pin ? '고정 풀기' : '맨 위에 고정', 'link', mAttr(x))}${btn('mCopy', '글 복사', 'link', mAttr(x))}${acts(x.k, x)}</div></div>`;
}
function vMeet() {
  const ed = /^(meet|jot)$/.test(UI.edit?.k) ? UI.edit.k : '', k = ed || (/^(meet|jot)$/.test(UI.addK) ? UI.addK : ''), ks = [...new Set(['회의록', ...orgs('회의').map(x => x.name), ...meets().map(x => x.kind), '메모'])];
  return `${k ? `<section class="card"><h2>${k === 'meet' ? '회의록' : '메모'} ${ed ? '고치기' : '적기'}</h2>${form(k)}${ed ? '' : btn('addK', '닫기') + '<small>닫아도 적던 글은 이 기기에 남아 있습니다.</small>'}</section>` : `<div class="row">${btn('addK', '+ 회의록', 'btn grow', 'data-k="meet"')}${btn('addK', '+ 메모', 'btn grow', 'data-k="jot"')}</div>`}
  <section class="card"><input id="mq" type="search" placeholder="제목, 내용, 참석자로 찾기" aria-label="회의록과 메모 찾기" value="${esc(UI.draft.mq || '')}"><div class="chips"><button data-a="mk" data-k="" aria-pressed="${!UI.mk}">전체</button>${ks.map(c => `<button data-a="mk" data-k="${esc(c)}" aria-pressed="${UI.mk === c}">${esc(c)}</button>`).join('')}</div><div id="ml">${meetList()}</div></section>${orgBox()}`;
}
/* 회의 내용에서 일정, 할일, 업무, 결정을 찾는다. 기기 안에서 규칙으로만 읽고, 확인한 것만 넣는다 */
const ROLE = '(?:부장|차장|과장|팀장|총무|서기|회계|감독|코치|회장|단장|위원장|위원|간사|대리|선생님?|님)';
function readMeet(m) {
  const out = [], names = orgs().map(x => x.name).sort((a, b) => b.length - a.length), done = /(예약|준비|확인|점검|연락|제출|작성|보고|정리|섭외|구매|구입|신청|공지|전달|취합|마련|파악|발송|배포|모집|안내|등록|결제|답사|하기|할\s*것|해야\s*함|해야\s*한다|요망|바람|부탁|해\s*주세요|합시다)[\s.!)]*$/;
  const HEAD = /^[^가-힣\w]*(?:\d+[.)]\s*)?(할\s*일|해야\s*할\s*일|업무|업무\s*지시|지시\s*사항|지시|조치\s*사항|과제|숙제|결정\s*사항|결정한\s*것|결정|의결\s*사항|일정|다음\s*일정)\s*(?:[:：]\s*(.*))?$/;
  const clean = s => s.replace(/^[\s\-–—•·●○■□▶*✔✓☑,.]+|^\d{1,2}[.)]\s+/g, '').replace(/[\s,.;]+$/, '').trim();
  function add1(s, mode) {
    s = clean(s); if (s.length < 2) return;
    if (mode === 'dec' || (mode !== 'task' && /(하기로\s*(함|했|하였|결정)|(으로|로)\s*(결정|확정)|의결|가결|통과)/.test(s))) { if (mode !== 'dec') out.push({ k: '결정', title: s }); if (mode !== 'dec' && !readDay(s)) return; }
    const e = readDay(s), by = /(까지|마감|기한)/.test(s), org = names.find(n => s.includes(n)) || ''; let who = '', t = s, w;
    if (w = t.match(/\(?\s*담당(?:자)?\s*[:：]?\s*([가-힣]{1,4}(?:\s?[가-힣]{1,4})?)\s*\)?/)) { who = w[1].trim(); t = t.replace(w[0], ' '); }
    else if (w = t.match(new RegExp('(^|[\\s,(])([가-힣]{1,4}\\s?' + ROLE + ')(이|가|은|는|께서|에게|께|\\s*[:：])\\s*'))) { who = w[2]; t = t.replace(w[0], ' '); }
    const isTask = mode === 'task' || who || (done.test(s) && !(e && e.s)) || (by && !(e && e.s));
    if (e && !(isTask && (by || !e.s)) && mode !== 'task') { out.push({ k: '일정', title: e.title, d: e.d, s: e.s, e: e.e, place: e.place, rep: e.rep }); return; }
    if (!isTask) return;
    if (e) { const r = readDay(t); if (r) t = r.title; }
    t = clean(t.replace(/\s*(까지|마감)(?![가-힣])/g, ' ').replace(/\s+/g, ' ')) || s;
    out.push({ k: who || org ? '업무' : '할일', title: t, d: e ? e.d : '', who, org });
  }
  const readDay = s => { try { const l = readEvents(s, m.d, m.d).filter(x => !x.no && x.title !== '제목 없는 일정'); return l[0]; } catch (e) { return null; } };
  const split = s => { // 쉼표나 마침표로 이어진 말을 나누되, 날짜만 있는 토막은 뒤와 붙인다
    const p = s.split(/(?<=[^\d]),\s*|;\s*|(?<=[가-힣)]\.)\s+/), r = []; let hold = '';
    p.forEach((x, i) => { const y = hold + x; const bare = i < p.length - 1 && !readDay(y) && /\d/.test(y) && !/[가-힣]{3,}/.test(y.replace(/오전|오후|저녁|아침|요일/g, '')); hold = bare ? y + ' ' : ''; if (!bare) r.push(y); }); return r;
  };
  let mode = '';
  for (const par of (m.text || '').replace(/\r/g, '').split(/\n\s*\n/)) {
    mode = ''; const L = par.split('\n').map(s => s.trim()).filter(Boolean);
    if (L.some(s => /^[^가-힣\w]*(일\s*시|날\s*짜|일\s*자)\s*[:：]/.test(s))) { try { readEvents(par, m.d, m.d).filter(x => !x.no && x.d !== m.d).forEach(x => out.push({ k: '일정', ...x })); } catch (e) {} continue; }
    for (const s of L) {
      const h = s.match(HEAD); if (h) { mode = /결정|의결/.test(h[1]) ? 'decs' : /일정/.test(h[1]) ? 'ev' : 'task'; if (!h[2]) continue; }
      const v = h ? h[2] : s;
      if (mode === 'decs') out.push({ k: '결정', title: clean(v) }); else (mode === 'task' ? v.split(/;\s*/) : split(v)).forEach(x => add1(x, mode === 'task' ? 'task' : ''));
      if (h && h[2]) mode = '';
    }
  }
  (m.task || '').split('\n').forEach(s => add1(s, 'task')); (m.dec || '').split('\n').forEach(s => add1(s, 'dec'));
  const seen = new Set(), has = (doc, x, n) => items(doc).some(y => y.title === x.title && (y[n] || '') === (x.d || ''));
  return out.filter(x => x.title && !(x.k === '결정' && (m.dec || '').includes(x.title)) && !seen.has(x.k + x.title) && seen.add(x.k + x.title)).slice(0, 80).map(x => { const dup = has('event', x, 'd') || has('todo', x, 'due') || has('work', x, 'due'); return { d: '', s: '', e: '', place: '', rep: '없음', who: '', org: '', ...x, dup, on: !dup }; });
}
function exView() {
  const l = UI.ex.l, n = l.filter(x => x.on).length, I = (i, f, t, v, lab, at = '') => `<label>${lab}<input data-x="${i}" data-f="${f}" type="${t}" value="${esc(v)}" ${at}></label>`;
  return `<div class="stack exv" id="exv"><h3>찾은 것 ${l.length}건</h3>${l.length ? '<small>맞는 것만 체크하고, 틀린 곳은 고친 다음 넣으세요.</small>' : none('날짜나 "할 일:" 처럼 적힌 것을 찾지 못했습니다. 회의록을 고쳐 "할 일" 칸에 한 줄에 하나씩 적으면 모두 찾습니다.')}${l.map((x, i) => `<div class="exi"><div class="row"><button class="chk" data-a="exOn" data-n="${i}" aria-pressed="${x.on}"><span><i class="tag">${x.k}</i> <b>${esc(x.title)}</b><small>${esc([x.dup && '이미 있습니다', x.d && kd(x.d) + (x.k === '일정' ? '' : '까지'), x.k === '일정' && x.s, x.k === '업무' && x.org, x.k === '업무' && x.who].filter(Boolean).join(' · '))}</small></span></button>${btn('exEd', UI.ex.ed === i ? '접기' : '고치기', 'link', `data-n="${i}"`)}</div>${UI.ex.ed === i ? `<div class="exg"><label>종류<select data-x="${i}" data-f="k">${['일정', '할일', '업무', '결정'].map(k => `<option ${k === x.k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>${x.k === '결정' ? '' : I(i, 'd', 'date', x.d, x.k === '일정' ? '날짜' : '마감')}${x.k === '일정' ? I(i, 's', 'time', x.s, '시작') : ''}${x.k === '업무' ? `<label>조직·종목<select data-x="${i}" data-f="org">${orgOpt(x.org).map(o => `<option value="${esc(o)}" ${o === x.org ? 'selected' : ''}>${esc(o) || ETC}</option>`).join('')}</select></label>` + I(i, 'who', 'text', x.who, '담당자') : ''}<label class="full">제목<input data-x="${i}" data-f="title" value="${esc(x.title)}"></label></div>` : ''}</div>`).join('')}<div class="row">${l.length ? btn('exAdd', `${n}건 넣기`, 'btn grow', n ? '' : 'disabled') : ''}${btn('exEnd', '닫기')}</div></div>`;
}
const KEEP = 'myday.draft', keepDraft = () => { try { const o = Object.fromEntries(Object.entries(UI.draft).filter(([k, v]) => v && /-(meet|jot)-/.test(k))); Object.keys(o).length ? localStorage.setItem(KEEP, JSON.stringify(o)) : localStorage.removeItem(KEEP); } catch (e) {} }; // 길게 쓰던 회의록은 앱이 꺼져도 남긴다(이 기기에만)
const dropDraft = () => { Object.keys(UI.draft).filter(k => UI.edit && k.endsWith('-' + UI.edit.x.id)).forEach(k => delete UI.draft[k]); keepDraft(); };

/* ---------- 틀 ---------- */
function top() {
  const h = new Date().getHours(), t = ymd(), st = Store.status(), hi = h < 5 ? '고요한 새벽이에요.' : h < 12 ? '좋은 아침이에요.' : h < 18 ? '좋은 오후예요.' : '좋은 저녁이에요.';
  const rt = routines(t), left = rt.filter(r => !r.done).length;
  const sync = st.note || (window.PWA && Sync.warn()) || (st.mode === 'loading' ? '저장된 기록을 불러오는 중입니다.' : '');
  $('#top').innerHTML = (sync ? `<p id="sync">${esc(sync)}</p>` : '') + (UI.tab !== 'today' ? '' : `<div><div class="row sp"><div><p class="now">${toD(t).getFullYear()}년 ${kd(t)}</p><h1>${hi}</h1></div>${on('routine') ? `<p class="due">오늘 루틴<b>${left ? left + '개 남음' : '모두 완료'}</b></p>` : ''}</div>
  <div class="row sp wrap" style="margin-top:14px"><div class="seg">${[['day', '금일'], ['week', '주간'], ['month', '월간']].map(([k, l]) => `<button data-a="scope" data-k="${k}" aria-pressed="${UI.scope === k}" style="padding:0 16px">${l}</button>`).join('')}</div><div class="row">${btn('calAdd', '+ 할일', 'btn', 'data-k="todo"')}${btn('go', '설정', 'pill', 'data-r="manage"')}</div></div></div>`);
}
const VIEW = { today: vToday, bible: vBible, memorize: vMem, notes: vNotes, log: vLog, cal: vCal, health: vCal, stat: vStat, manage: vSet };
function render() {
  const a = document.activeElement, id = a && a.id, ss = id && a.selectionStart;
  document.documentElement.style.setProperty('--fs', set().fs); document.documentElement.classList.toggle('big-text', set().fs > 1.1);
  const wx = $('#wtabs')?.scrollLeft; top(); $('#view').innerHTML = VIEW[UI.tab]();
  const wt = $('#wtabs'); if (wt) { const c = wt.querySelector('[aria-pressed=true]'); wt.scrollLeft = wx ?? 0; if (UI.wt !== UI.wo && c) wt.scrollLeft = c.offsetLeft - (wt.clientWidth - c.offsetWidth) / 2; } UI.wt = wt ? UI.wo : null;
  $('#nav').innerHTML = [['today', '오늘'], ['bible', '성경'], ['cal', '다이어리'], ['health', '건강'], ['stat', '통계'], ['manage', '설정']].map(([k, l]) => `<button data-a="go" data-r="${k}" ${UI.tab === k || (UI.tab === 'log' && home(UI.topic) === k) || (k === 'bible' && /^(memorize|notes)$/.test(UI.tab)) ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${l}</button>`).join('');
  if (id) { const e = document.getElementById(id); if (e && e !== document.activeElement) { e.focus({ preventScroll: true }); try { e.setSelectionRange(ss, ss); } catch (x) {} } }
  draw(); if (playing) mark(playing.list[playing.i]?.key);
}
function draw() { document.querySelectorAll('svg.chart').forEach(draw1); }
function draw1(g) { // 하루가 점 하나. 기간을 받으면 그 기간 전체를 가로 눈금으로 쓴다
  const D = g.dataset, l = D.a0 ? wts().filter(x => inR(x.d, [D.a0, D.b0])) : wts().slice(-30); if (!l.length || !g.clientWidth) return;
  const W = g.clientWidth, H = g.clientHeight || 190, k = l.map(x => x.kg), step = [.5, 1, 2, 5, 10, 20, 50].find(s => (Math.max(...k) - Math.min(...k)) / s <= 3) || 100;
  let lo = Math.floor(Math.min(...k) / step) * step, hi = Math.ceil(Math.max(...k) / step) * step; if (lo === hi) { lo -= step; hi += step; }
  const a = D.a0 || l[0].d, b = D.b0 || l.at(-1).d, n = gap(a, b), L = 46, Rt = 14, T = 30, B = 28;
  const X = d => n ? L + 6 + gap(a, d) / n * (W - L - Rt - 6) : (L + W - Rt) / 2, Y = v => T + (hi - v) / (hi - lo) * (H - T - B), P = l.map(x => [X(x.d), Y(x.kg)]);
  const grid = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => +(lo + i * step).toFixed(1));
  const tick = [...new Set(n > 45 ? [a, b] : (W < 300 ? [0, 2, 4] : [0, 1, 2, 3, 4]).map(i => add(a, Math.round(n * i / 4))))];
  const s = P[+g.dataset.on] ? +g.dataset.on : l.length - 1, tx = `${md(l[s].d)} ${l[s].kg}kg`;
  g.setAttribute('viewBox', `0 0 ${W} ${H}`); g._p = P;
  g.innerHTML = grid.map(v => `<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')
    + tick.map((d, i) => `<text x="${X(d)}" y="${H - 6}" text-anchor="${tick.length > 1 && i === tick.length - 1 ? 'end' : 'middle'}">${n > 45 ? d.slice(2, 7).replace('-', '.') : n > 7 && D.a0 ? +d.slice(8) + '일' : +d.slice(5, 7) + '/' + +d.slice(8)}</text>`).join('')
    + (P.length > 1 ? `<polyline points="${P.map(p => p.join()).join(' ')}" fill="none" stroke="var(--teal)" stroke-width="2" stroke-linejoin="round" opacity=".55"/>` : '')
    + P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === s ? 7 : P.length > 40 ? 3 : 5}" fill="var(--teal)" stroke="var(--card)" stroke-width="2"/>`).join('')
    + `<text class="on" x="${W}" y="14" text-anchor="end">${tx}</text>`;
}
function near(e) { const g = e.target.closest?.('svg.chart'); if (!g?._p) return; const x = e.clientX - g.getBoundingClientRect().left; let m = 0; g._p.forEach((p, i) => { if (Math.abs(p[0] - x) < Math.abs(g._p[m][0] - x)) m = i; }); if (g.dataset.on !== String(m)) { g.dataset.on = m; draw1(g); } }
document.addEventListener('click', near); document.addEventListener('pointermove', near);
let tm; function toast(s, undo) { const e = $('#toast'); e.innerHTML = `<span>${esc(s)}</span>${undo ? '<button data-a="undo">되돌리기</button>' : ''}`; UI.undo = undo; e.className = 'on'; clearTimeout(tm); tm = setTimeout(() => e.className = '', undo ? 7000 : 2600); }
function route(r) { if (location.hash === '#' + r) return apply(); location.hash = r; }
// 화면마다 번호를 붙여, 뒤로 가면 그 화면에서 보던 자리로 돌아간다
const SC = {}, newI = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
try { history.scrollRestoration = 'manual'; } catch (e) {}
function apply() {
  const r = location.hash.slice(1) || 'today', [h, sub] = r.split('/'), [a, b] = h.split('-'), was = UI.cur, wo = UI.wo, y = scrollY;
  let i = history.state?.i; if (!i) { i = newI(); history.replaceState({ ...history.state, i }, ''); }
  const moved = i !== UI.hi; if (moved && UI.hi) SC[UI.hi] = y; UI.hi = i;
  UI.tab = VIEW[a] ? a : 'today'; if (a === 'log' && TOPICS[b]) UI.topic = b === 'jot' ? 'meet' : b === 'org' || b === 'reg' ? 'work' : b;
  if (a === 'cal') UI.cf = CALS.cal.includes(sub) ? sub : '';
  UI.wo = ''; if (r.startsWith('log-work/')) try { UI.wo = decodeURIComponent(r.slice(9)); } catch (e) {}
  UI.cur = UI.tab + (UI.tab === 'log' ? UI.topic : UI.tab === 'cal' ? UI.cf : '');
  if (was !== UI.cur) { UI.edit = null; endCopy(); if (!CALS[a]) UI.addK = null; stopTalk(); } else if (wo !== UI.wo) UI.edit = UI.addK = null;
  render(); const to = UI.to && document.querySelector(UI.to), n = $('.wnav'); UI.to = '';
  if (to) return to.scrollIntoView({ block: 'center' });
  if (moved) scrollTo(0, SC[i] ?? (was === UI.cur && UI.wo && n && y > 0 ? Math.max(0, n.offsetTop - 8) : 0));
  else if (wo !== UI.wo) scrollTo(0, UI.wo && n ? Math.min(y, Math.max(0, n.offsetTop - 8)) : 0); // 옆 분과로 넘기면 이름 줄이 맨 위
}
const saveNote = n => Store.patch('note-' + uid(), { d: ymd(), ts: Date.now(), ...n });
const A = {
  go: d => { if (d.r === 'log-work' && UI.wo) return A.wo({ k: '' }); route(d.r); }, retry: () => render(), scope: d => { UI.scope = d.k; render(); },
  refresh, bar: () => {}, sv: d => { UI.sv = d.k; render(); }, sf: d => { UI.sf = d.k; render(); scrollTo(0, 0); }, calStat: d => { UI.sf = d.k || UI.cf; UI.sd = UI.cd; UI.sv = UI.cv === 'week' ? 'week' : 'month'; route('stat'); },
  sMove: d => { UI.sd = statR(+d.n)[0]; render(); },
  cv: d => { UI.cv = d.k; UI.edit = UI.addK = null; CALS[UI.tab] ? render() : route(diaR(UI.topic)); }, cf: d => { endCopy(); UI.edit = UI.addK = null; if (d.k === 'work' && UI.tab === 'log' && UI.wo) return A.wo({ k: '' }); route(diaR(d.k)); },
  cd: d => { // 날짜를 누르면 그날 목록까지 내려가고, 뒤로 가면 달력의 보던 자리로 돌아온다
    UI.cd = d.d; delete UI.draft['copy-event-d']; UI.edit = UI.addK = null; render();
    const e = $('#dayhead'); if (d.t || !e || e.getBoundingClientRect().top < innerHeight * .6) return;
    if (!history.state?.day) { SC[UI.hi] = scrollY; UI.hi = newI(); history.pushState({ i: UI.hi, day: 1 }, ''); }
    e.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
  },
  dg: d => { const g = DG.find(x => x[0] === d.k), at = UI.tab === 'cal' ? cf() : UI.topic; if (g[2].includes(at)) return A.cf({ k: at }); A.cf({ k: g[2].includes(DL[d.k]) ? DL[d.k] : g[2][0] || '' }); },
  cMove: d => { slideIn(+d.n); const n = +d.n; delete UI.draft['copy-event-d']; UI.edit = UI.addK = null; if (UI.cv === 'month') { const x = toD(UI.cd), l = new Date(x.getFullYear(), x.getMonth() + n + 1, 0).getDate(); UI.cd = ymd(new Date(x.getFullYear(), x.getMonth() + n, Math.min(x.getDate(), l))); } else UI.cd = add(UI.cd, UI.cv === 'week' ? n * 7 : n); render(); },
  copyEv: d => { endCopy(); UI.edit = UI.addK = null; UI.copy = { k: 'event', x: find('event', d.id) }; render(); document.querySelector('[data-form=event]')?.scrollIntoView({ block: 'center' }); },
  pick1: () => { UI.pick = !UI.pick; delete UI.draft.pq; render(); },
  load: d => { endCopy(); UI.pick = false; delete UI.draft.pq; UI.edit = UI.addK = null; UI.copy = { k: 'event', load: true, x: { ...find('event', d.id), rep: '없음' } }; render(); document.querySelector('[data-form=event]')?.scrollIntoView({ block: 'center' }); },
  pasteEv: d => { const on = !UI.paste; endCopy(); UI.edit = null; UI.paste = on; if (d.k) UI.addK = 'event'; else if (!on) { UI.addK = null; delete UI.draft.pt; } render(); const e = $('#pt'); if (e) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'center' }); } },
  ptTog: d => { UI.ptOff[d.n] = !ptOffOf(pasteList($('.paste').dataset.pd), d.n); $('#ptv').innerHTML = pasteView($('.paste').dataset.pd); },
  ptRec: () => { const s = UI.draft.pt; delete UI.draft.pt; endCopy(); route('manage'); setTimeout(() => restore(s), 80); },
  ptAdd: () => {
    const a = pasteList($('.paste').dataset.pd), l = a.filter((x, i) => !ptOffOf(a, i)), P = {}, put = (doc, x) => (P[doc] ??= {})[uid()] = x; if (!l.length) return;
    l.forEach(({ k, title, d, s, e, rep, place, memo, raw }) => k === '일정' ? put('event', { title, d, s, e, rep, place, memo, sh: '' }) : k === '할일' ? put('todo', { title, due: d, imp: '보통', sh: '' }) : put('jot-' + d.slice(0, 7), { title: title.slice(0, 40), d, text: [raw, memo].filter(Boolean).join('\n') }));
    delete UI.draft.pt; endCopy(); UI.addK = null; UI.cd = l.map(x => x.d).sort()[0]; if (UI.tab === 'cal' && UI.cf && (UI.cf !== 'event' || l.some(x => x.k !== '일정'))) { UI.cf = ''; UI.cur = 'cal'; history.replaceState(history.state, '', '#cal'); }
    for (const doc in P) Store.patch(doc, { i: P[doc] });
    toast(l.length > 1 ? PK.map(k => [k, l.filter(x => x.k === k).length]).filter(x => x[1]).map(([k, n]) => `${k} ${n}건`).join(', ') + '을 넣었습니다.' : `${md(l[0].d)}에 넣었습니다.`, () => { for (const doc in P) Store.patch(doc, { i: Object.fromEntries(Object.keys(P[doc]).map(k => [k, null])) }); });
  },
  many: () => { $('#toast').className = ''; UI.many = UI.many ? null : new Set(); UI.edit = null; if (UI.many && !(UI.tab === 'log' && UI.topic === 'event')) return route('log-event'); render(); },
  mnTog: d => { UI.many.has(d.id) ? UI.many.delete(d.id) : UI.many.add(d.id); render(); }, mnAll: d => { const g = manyGroups()[d.n][1], all = g.every(x => UI.many.has(x.id)); g.forEach(x => all ? UI.many.delete(x.id) : UI.many.add(x.id)); render(); },
  mnGo: d => {
    const l = items('event').filter(x => UI.many.has(x.id)), P = {}; if (!l.length) return;
    const was = Object.fromEntries(l.map(({ id, ...x }) => [id, x]));
    if (d.k !== '지우기') l.forEach(x => (P[d.k === '할일' ? 'todo' : 'jot-' + x.d.slice(0, 7)] ??= {})[uid()] = d.k === '할일' ? { title: x.title, due: x.d, imp: '보통', sh: '' } : { title: x.title.slice(0, 40), d: x.d, text: [x.title, x.s, x.place, x.memo].filter(Boolean).join('\n') });
    UI.many = null; for (const doc in P) Store.patch(doc, { i: P[doc] }); Store.patch('event', { i: Object.fromEntries(l.map(x => [x.id, null])) });
    toast(d.k === '지우기' ? `일정 ${l.length}건을 지웠습니다.` : `${l.length}건을 ${d.k}로 옮겼습니다.`, () => { Store.patch('event', { i: was }); for (const doc in P) Store.patch(doc, { i: Object.fromEntries(Object.keys(P[doc]).map(k => [k, null])) }); });
  },
  endCopy: () => { endCopy(); UI.addK = null; render(); },
  addK: d => { endCopy(); UI.edit = null; UI.addK = d.k || null; render(); const f = document.querySelector(`[data-form=${d.k || 'x'}]`); if (f && d.k) f.scrollIntoView({ block: 'center' }); },
  dGo: d => { Object.assign(UI, { cd: d.d, cv: 'day', addK: null }); route(diaR('todo')); },
  calAdd: d => { Object.assign(UI, { cd: ymd(), cv: 'day', cf: d.k, addK: d.k }); route(home(d.k) === 'cal' ? diaR(d.k) : home(d.k)); }, calTopic: d => { Object.assign(UI, { cd: ymd(), cv: 'month', cf: d.k, addK: null }); route(home(d.k) === 'cal' ? diaR(d.k) : home(d.k)); },
  openCh: d => { UI.found = null; openCh(+d.b, +d.c); },
  readChk: d => { const k = d.b + '-' + d.c, was = readMap()[k]; Store.patch(readDoc(), { c: { [k]: was ? null : ymd() } }); toast(was ? '읽음 표시를 지웠습니다.' : refName(+d.b, +d.c) + ' 읽음'); },
  step: d => { const i = CH.findIndex(x => x[0] === UI.b && x[1] === UI.c) + +d.n; CH[i] ? openCh(...CH[i]) : toast('마지막입니다.'); },
  pick: d => { const v = +d.v, s = UI.sel; UI.sel = s.includes(v) ? s.filter(x => x !== v) : [...s, v].sort((a, b) => a - b); render(); }, unpick: () => { UI.sel = []; UI.nt = false; render(); },
  pickAll: () => { UI.sel = vAll(); render(); }, ntOpen: () => { UI.nt = true; render(); $('#nt')?.focus(); }, vCopy: () => copy(vShare()),
  vSend: async () => { const text = vShare(); if (!navigator.share) return copy(text); try { await navigator.share({ text }); } catch (e) { if (e.name !== 'AbortError') copy(text); } },
  fs: d => { Store.patch('settings', { fs: +d.n }); render(); },
  font: d => Store.patch('settings', { font: Math.max(15, Math.min(30, set().font + d.n * 2)) }),
  hear: () => talk(cache[UI.b][UI.c].map((text, i) => ({ text, key: i + 1 })).filter(x => !isGap(x.text))), stop: () => { stopTalk(); render(); },
  closeFound: () => { UI.found = null; render(); },
  saveNote: () => { const t = $('#nt').value.trim(); if (!t) return toast('느낀 점을 적어 주세요.'); const s = UI.sel, n = { b: UI.b, c: UI.c, vs: s, ref: refName(UI.b, UI.c, s.length > 1 ? s.join(', ') : s[0]), text: t }; delete UI.draft.nt; UI.nt = false; UI.sel = []; saveNote(n); toast('묵상을 저장했습니다.'); },
  saveFree: () => { const t = $('#nn').value.trim(), r = $('#nr').value.trim(); if (!t) return toast('느낀 점을 적어 주세요.'); delete UI.draft.nn; delete UI.draft.nr; saveNote({ ref: r, text: t }); toast('묵상을 저장했습니다.'); },
  editNote: d => { UI.editNote = d.id; delete UI.draft.ne; render(); scrollTo(0, 0); }, cancelNote: () => { UI.editNote = null; render(); },
  saveEditNote: () => { const t = $('#ne').value.trim(), id = UI.editNote; if (!t) return toast('느낀 점을 적어 주세요.'); UI.editNote = null; delete UI.draft.ne; Store.patch(id, { text: t }); toast('고쳤습니다.'); },
  delNote: d => { Store.patch(d.id, { del: true }); toast('묵상을 지웠습니다.', () => Store.patch(d.id, { del: false })); },
  goMem: () => { const m = memo(), l = [...m.due, ...m.next]; if (!l.length) return A.extra(); book(65).then(() => startMem(l)).catch(() => toast('본문을 불러오지 못했습니다.')); },
  extra: () => { const l = memo().fresh.slice(0, set().per); if (l.length) book(65).then(() => startMem(l)).catch(() => toast('본문을 불러오지 못했습니다.')); else route('memorize'); },
  quit: () => { stopTalk(); UI.q = null; render(); }, stage: d => { stopTalk(); UI.stage = +d.n; UI.open = new Set(); UI.shown = null; UI.score = null; render(); },
  hide: d => { UI.hide = +d.n; UI.open = new Set(); render(); }, peek: d => { UI.open.add(+d.n); render(); },
  hearV: d => { const [c, v] = cur(); talk(Array.from({ length: +d.n }, () => ({ text: rvText(c, v) }))); },
  hearC: () => talk(cache[65][UI.mc - 1].map((text, i) => ({ text, key: i + 1 }))), mc: d => { stopTalk(); UI.mc = UI.mc === +d.n ? null : +d.n; render(); }, prac: d => startMem([[UI.mc, +d.v]]),
  check: () => { const a = $('#mt').value.trim(), t = rvText(...cur()); if (a) [UI.shown, UI.score] = compare(t, a); else UI.shown = true; render(); },
  grade: d => {
    const [c, v] = cur(), k = c + '-' + v, t = ymd(), o = mem()[k], ok = +d.n, l = ok ? Math.min(7, (o?.l || 0) + 1) : Math.max(1, (o?.l || 1) - 2);
    if (!ok && !(o?.l > 0)) { fresh1(); return render(); }
    const early = ok && o?.l > 0 && o.due > t; // 복습 날 전에 연습한 것은 간격을 늘리지 않는다
    fresh1(); UI.q.i++; if (UI.q.i >= UI.q.list.length) { UI.q = null; toast('오늘 암송을 마쳤습니다.'); } else if (mem()[cur().join('-')]?.l > 0) UI.stage = 4;
    Store.patch('mem', { v: { [k]: early ? { at: t } : { l, due: add(t, STEP[l]), at: t, ...(o?.on ? {} : { on: t }) } } }); scrollTo(0, 0);
  },
  edit: d => { endCopy(); UI.edit = { k: d.k, x: find(d.k, d.id, d.d) }; render(); document.querySelector(`[data-form=${d.k}]`)?.scrollIntoView({ block: /^(meet|jot|work|reg)$/.test(d.k) ? 'start' : 'center' }); }, cancelEdit: () => { if (/^(meet|jot)$/.test(UI.edit?.k)) dropDraft(); UI.edit = null; render(); },
  del: d => { const x = find(d.k, d.id, d.d); if (!x) return;
    if (d.k === 'fixed') { const m = ymd().slice(0, 7), { id, ...o } = x; if (UI.edit?.x.id === id) UI.edit = null; Store.patch('fixed', { i: { [id]: x.from < m ? { to: prevM(m) } : null } }); return toast(x.from < m ? '이번 달부터 빠집니다. 지난달까지의 기록은 남습니다.' : '지웠습니다.', () => Store.patch('fixed', { i: { [id]: o } })); } const { id, ...o } = x, doc = FORMS[d.k].doc(x); if (UI.edit?.x.id === id) UI.edit = null; Store.patch(doc, { i: { [id]: null } }); toast('지웠습니다.', () => Store.patch(doc, { i: { [id]: o } })); },
  undo: () => { const u = UI.undo; $('#toast').className = ''; if (u) u(); },
  todoChk: d => Store.patch('todo', { i: { [d.id]: { done: find('todo', d.id).done ? null : ymd() } } }),
  exChk: d => {
    if (d.d > ymd()) return toast('아직 오지 않은 날입니다.');
    const l = items('ex-' + d.d.slice(0, 4)).filter(x => x.d === d.d); if (l.some(x => !isCk(x))) return toast('적은 종목이 있어 체크되어 있습니다. 종목을 지우면 풀립니다.');
    Store.patch('ex-' + d.d.slice(0, 4), { i: { ['ck-' + d.d]: l.length ? null : { d: d.d, name: '운동', min: '', sets: '', memo: '' } } });
    if (!l.length) toast(`${+d.d.slice(5, 7)}월에 ${exOn(monR(d.d))}일 운동했습니다.`);
  },
  rtChk: d => { const r = routines(d.d).find(x => x.id === d.id); if (d.id === 'ex' && !rlog(d.d).ex) return A.exChk(d); if (r.auto && AUTO[r.id][1](d.d)) return toast('기록이 있어 자동으로 체크됐습니다.'); Store.patch('rlog-' + d.d.slice(0, 7), { d: { [d.d]: { [d.id]: r.done ? null : 1 } } }); },
  rtOff: d => Store.patch('routine', { off: { [d.id]: (Store.get('routine').off || {})[d.id] ? null : 1 } }),
  month: d => { const [y, m] = UI.month.split('-').map(Number); UI.month = ymd(new Date(y, m - 1 + +d.n, 1)).slice(0, 7); render(); },
  flip: d => { UI.flip = d.id; render(); }, stu: d => { const x = find('study', d.id), l = +d.n ? Math.min(7, (x.l || 0) + 1) : 0; UI.flip = null; Store.patch('study', { i: { [d.id]: { l, due: add(ymd(), l ? STEP[l] : 1) } } }); },
  plan: () => { UI.plan = !UI.plan; render(); }, goPlan: () => { UI.plan = true; route('bible'); },
  from: () => { Store.patch('settings', { rb: UI.b, rc: UI.c }); toast(`${refName(UI.b, UI.c)}부터 읽습니다.`); },
  topic: d => Store.patch('settings', { hide: { [d.k]: on(d.k) } }), round: () => Store.patch('settings', { round: (set().round || 1) + 1, goal: add(ymd(), 365) }),
  clip: async () => { let s = ''; try { s = await navigator.clipboard.readText(); } catch (e) { return toast('복사한 글을 읽지 못했습니다. 아래 칸에 직접 붙여 넣어 주세요.'); } if (!s.trim()) return toast('복사한 글이 없습니다.'); restore(s); },
  impTog: d => { const x = UI.imp.l[d.n]; x.on = !x.on; render(); }, impEnd: () => { UI.imp = null; render(); },
  impAll: d => { const g = UI.imp.l.filter(x => x.k === d.k), on = !g.some(x => x.on); g.forEach(x => { x.on = on && x.st !== 'same'; }); render(); },
  impAdd: () => {
    const l = UI.imp.l.filter(x => x.on), put = (f) => { const P = {}; l.forEach(x => { (P[FORMS[x.k].doc(x.x)] ??= { i: {} }).i[x.id] = f(x); }); Object.entries(P).forEach(([id, p]) => Store.patch(id, p)); };
    if (!l.length) return; UI.imp = null; put(x => x.x);
    toast(`기록 ${l.length}건을 넣었습니다.`, () => put(x => { if (!x.was) return null; const { id, ...o } = x.was; return o; }));
  },
  payOpen: () => { UI.pay = !UI.pay; delete UI.draft.np; render(); }, payDel: d => { const old = pays(); Store.patch('settings', { pays: old.filter((_, i) => i !== +d.n) }); toast('결제수단을 뺐습니다.', () => Store.patch('settings', { pays: old })); },
  payAdd: () => { const v = $('#np').value.trim(); if (!v) return toast('결제수단 이름을 적어 주세요.'); if (pays().includes(v)) return toast('이미 있는 결제수단입니다.'); delete UI.draft.np; Store.patch('settings', { pays: [...pays(), v] }); toast('더했습니다.'); },
  fixMove: () => {
    const l = fixLoose(), add1 = {}, gone = {}, back = {}; if (!l.length) return;
    l.forEach(({ x, doc }) => { const { id, ...o } = x, f = toFix(x); if (!fixSame(f) && !Object.values(add1).some(y => y.name === f.name && y.amt === f.amt)) add1[uid()] = f; (gone[doc] ??= { i: {} }).i[id] = null; (back[doc] ??= { i: {} }).i[id] = o; });
    Store.patch('fixed', { i: add1 }); Object.entries(gone).forEach(([k, v]) => Store.patch(k, v));
    toast(`고정지출 ${l.length}건을 옮겼습니다.`, () => { Store.patch('fixed', { i: Object.fromEntries(Object.keys(add1).map(k => [k, null])) }); Object.entries(back).forEach(([k, v]) => Store.patch(k, v)); });
  },
  wk: d => { UI.wk = UI.wk === d.id ? null : d.id; render(); }, wo: d => { // 분과에 들어갈 때만 기록을 하나 쌓는다. 그래서 뒤로 가기는 몇 곳을 넘겨 봤든 목록으로 돌아간다
    if (d.k === UI.wo) return; const u = '#' + wHash(d.k);
    if (!d.k) { if (history.state?.wl) return history.back(); history.replaceState(null, '', u); } else if (UI.wo) history.replaceState(history.state, '', u); else history.pushState({ wl: 1, i: newI() }, '', u);
    apply();
  },
  woMove: d => { const c = wNext(+d.n); if (!c) return; A.wo({ k: c }); slideIn(+d.n); }, ogOpen: () => { UI.og = !(UI.og || UI.edit?.k === 'org'); if (UI.edit?.k === 'org') UI.edit = null; render(); },
  wGo: d => { const x = find('work', d.id), c = wOf(x); if (x.st === '완료') FD['w-done'] = true; UI.wk = d.id; UI.to = `[data-a=wk][data-id="${CSS.escape(d.id)}"]`; route(wHash(c)); },
  rGo: d => { const x = find('reg', d.id); FD['r-' + (x.cat || '')] = true; UI.rg = d.id; UI.to = `[data-a=rg][data-id="${CSS.escape(d.id)}"]`; route(wHash(wOf(x))); }, mGo: d => { UI.mk = ''; delete UI.draft.mq; UI.mo = d.id; route('log-meet'); },
  wDone: d => A.wSt({ id: d.id, k: find('work', d.id).st === '완료' ? '진행 중' : '완료' }),
  wSt: d => { const x = find('work', d.id), was = { st: x.st, done: x.done || null, o: x.o || '' }; if (x.st === d.k) return; Store.patch('work', { i: { [d.id]: { st: d.k, done: d.k === '완료' ? ymd() : null, ...(d.k === '지시함' && !x.o ? { o: ymd() } : {}) } } }); toast(`"${d.k}"(으)로 바꿨습니다.`, () => Store.patch('work', { i: { [d.id]: was } })); },
  wLog: d => { const t = $('#wl-' + CSS.escape(d.id)).value.trim(), n = $('#wn-' + CSS.escape(d.id)).value, x = find('work', d.id), again = x.chk && x.chk <= ymd(); if (!t) return toast('점검한 내용을 적어 주세요.'); delete UI.draft['wl-' + d.id]; delete UI.draft['wn-' + d.id];
    Store.patch('wlog', { i: { [uid()]: { w: d.id, d: ymd(), ts: Date.now(), text: t, st: x.st } } }); Store.patch('work', { i: { [d.id]: { chk: n || (again ? '' : x.chk || ''), ...(x.st === '점검' ? { st: '진행 중' } : {}) } } }); toast(n ? `점검을 남겼습니다. 다음 점검은 ${md(n)}입니다.` : '점검을 남겼습니다.'); },
  wLogDel: d => { const { id, ...o } = items('wlog').find(x => x.id === d.id); Store.patch('wlog', { i: { [id]: null } }); toast('점검 기록을 지웠습니다.', () => Store.patch('wlog', { i: { [id]: o } })); },
  rg: d => { UI.rg = UI.rg === d.id ? null : d.id; render(); },
  regChk: d => { const x = items('reg').find(y => y.id === d.id), doc = regDoc(d.d), k = regKey(x, d.d), was = Store.get(doc).i?.[k] || null, put = v => Store.patch(doc, { i: { [k]: v } }); put(was ? null : { d: ymd() }); toast(was ? '체크를 풀었습니다.' : `"${x.title}" 끝냈습니다. 다음 마감은 ${md(regNext(x, d.d < ymd() ? ymd() : add(d.d, 1)))}입니다.`, () => put(was)); },
  refEd: d => { history.replaceState(null, '', '#log-work'); UI.wo = ''; A.edit({ k: 'org', id: d.id }); },
  dutyGo: d => { const o = items('org').find(x => x.name === UI.wo); UI.edit = null; UI.addK = 'work'; const m = duty(o)[d.n].match(/^(.{1,30}?)\s*[:：]\s+(.+)$/); UI.draft['f-work-title'] = m ? m[1] : duty(o)[d.n]; if (m) UI.draft['f-work-memo'] = m[2]; else delete UI.draft['f-work-memo']; render(); document.querySelector('[data-form=work]')?.scrollIntoView({ block: 'center' }); },
  mAll: () => { UI.mAll = true; render(); }, mk: d => { UI.mk = d.k; render(); }, mo: d => { UI.mo = UI.mo === d.id ? null : d.id; UI.ex = null; render(); },
  mPin: d => { const x = find(d.k, d.id, d.d); Store.patch(FORMS[d.k].doc(x), { i: { [d.id]: { pin: x.pin ? null : 1 } } }); },
  swGo: () => {
    const re = swRe(), b = (UI.draft.sw2 || '').trim(), h = swHits(), was = {}, now = {}; if (!b || !h.length) return;
    for (const { k, id, n } of h) { const v = String(find(k, id)[n]); ((was[k] ??= {})[id] ??= {})[n] = v; ((now[k] ??= {})[id] ??= {})[n] = v.replace(re, () => b); }
    const put = P => { for (const k in P) Store.patch(k, { i: P[k] }); render(); };
    delete UI.draft.sw1; delete UI.draft.sw2; put(now); toast(`${h.length}곳을 바꿨습니다.`, () => put(was));
  },
  mCopy: d => { const x = find(d.k, d.id, d.d); copy([`${x.title} (${kd(x.d)})`, x.kind && `회의: ${x.kind}`, x.who && `참석자: ${x.who}`, x.text && (d.k === 'meet' ? '\n내용\n' : '\n') + x.text, x.dec && '\n결정한 것\n' + x.dec, x.task && '\n할 일\n' + x.task].filter(Boolean).join('\n')); },
  exGo: d => { UI.ex = { id: d.id, k: d.k, d: d.d, l: readMeet(find(d.k, d.id, d.d)) }; render(); $('#exv')?.scrollIntoView({ block: 'start' }); }, exEd: d => { UI.ex.ed = UI.ex.ed === +d.n ? null : +d.n; render(); }, exEnd: () => { UI.ex = null; render(); }, exOn: d => { const x = UI.ex.l[d.n]; x.on = !x.on; render(); },
  exAdd: () => {
    const l = UI.ex.l.filter(x => x.on), m = find(UI.ex.k, UI.ex.id, UI.ex.d), doc = FORMS[UI.ex.k].doc(m), P = { event: {}, todo: {}, work: {} }; if (!l.length) return;
    if (l.some(x => !x.title.trim())) return toast('제목이 빈 것이 있습니다.'); if (l.some(x => x.k === '일정' && !x.d)) return toast('일정에는 날짜가 있어야 합니다.');
    const dec = l.filter(x => x.k === '결정').map(x => x.title.trim());
    l.forEach(x => { const title = x.title.trim(), who = x.who.trim(); if (x.k === '일정') P.event[uid()] = { title, d: x.d, s: x.s || '', e: x.e > x.s ? x.e : '', rep: x.rep || '없음', place: x.place || '', sh: '' }; else if (x.k === '할일') P.todo[uid()] = { title, due: x.d, imp: '보통', sh: '' }; else if (x.k === '업무') P.work[uid()] = { title, org: x.org, who, st: who ? '지시함' : ST[0], o: who ? m.d : '', due: x.d, chk: '', memo: '', src: m.id, done: null }; });
    const put = f => Object.entries(P).forEach(([k, o]) => Object.keys(o).length && Store.patch(k, { i: f(o) })), old = m.dec || ''; UI.ex = null; put(o => o);
    if (dec.length) Store.patch(doc, { i: { [m.id]: doc[0] === 'm' ? { dec: [old, ...dec].filter(Boolean).join('\n') } : { text: m.text + '\n\n결정한 것\n' + dec.join('\n') } } });
    toast(`${l.length}건을 넣었습니다.`, () => { put(o => Object.fromEntries(Object.keys(o).map(k => [k, null]))); if (dec.length) Store.patch(doc, { i: { [m.id]: doc[0] === 'm' ? { dec: old } : { text: m.text } } }); });
  },
  syncNow: () => Sync.now(), syncOut: () => Sync.logout(), syncJoin: () => Sync.join(), syncNew: () => signIn('create'), syncPw: () => signIn('forgot'), syncBak: () => saveFile(Sync.before(), '합치기전'),
  copyAll: () => copy(dump()), copyWeek: () => copy(weekText()), saveFile, paste: () => restore($('#s-paste').value), noTip: () => { UI.noTip = true; render(); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b.dataset); if (b?.dataset.a === 'bar') showBar(b); });
// 달력 밀어서 넘기기: 손가락을 따라 움직이고, 충분히 밀면 앞뒤 기간으로 바뀐다. 위아래 스크롤은 브라우저가 맡는다(touch-action: pan-y)
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const slides = () => document.querySelectorAll('#view [data-slide]');
const slideIn = n => requestAnimationFrame(() => { if (!calm()) slides().forEach(e => e.animate?.([{ transform: `translateX(${n * 45}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' })); });
let sw = null, swEnd = 0;
document.addEventListener('pointerdown', e => {
  sw = null; const z = e.target.closest?.('[data-slide],.slh'); if (!z || e.pointerType === 'mouse' || !e.isPrimary || e.clientX < 20) return; // 왼쪽 끝은 아이폰의 뒤로 가기 자리
  if (e.target.closest('input,textarea,select,svg.chart') || ((UI.cv === 'day' || UI.tab === 'log') && document.querySelector('#view [data-form],#view .paste'))) return; // 적는 중에는 넘기지 않는다
  sw = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, on: false };
});
document.addEventListener('pointermove', e => {
  if (!sw || e.pointerId !== sw.id) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if (!sw.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return sw = null; if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return; sw.on = true; }
  sw.dx = dx; slides().forEach(s => { s.style.transform = `translateX(${dx}px)`; s.style.opacity = Math.max(.35, 1 - Math.abs(dx) / innerWidth); });
});
function swipeEnd(e) {
  const s = sw; if (!s || e.pointerId !== s.id) return; sw = null; if (!s.on) return; swEnd = Date.now();
  const l = [...slides()], far = Math.abs(s.dx), go = e.type === 'pointerup' && (far > Math.min(90, innerWidth * .2) || (far > 24 && far / Math.max(1, e.timeStamp - s.t) > .4));
  const n = s.dx < 0 ? 1 : -1, wk = UI.tab === 'log';
  if (go && !wk) return A.cMove({ n });
  if (go && wNext(n)) return A.woMove({ n }); if (go && n < 0) return A.wo({ k: '' }); // 첫 분과에서 더 밀면 목록
  l.forEach(x => { const f = x.style.transform; x.style.transform = x.style.opacity = ''; if (!calm()) x.animate?.([{ transform: f }, { transform: 'none' }], { duration: 160, easing: 'ease-out' }); });
}
document.addEventListener('pointerup', swipeEnd); document.addEventListener('pointercancel', swipeEnd);
document.addEventListener('click', e => { if (Date.now() - swEnd < 350 && e.target.closest('[data-slide],.slh')) { e.stopPropagation(); e.preventDefault(); } }, true); // 민 다음 날짜가 눌리지 않게
function showBar(b) { const p = b.closest('.plot'); p.querySelector('.cap').textContent = b.dataset.t; p.querySelectorAll('.bars .on').forEach(x => x.classList.remove('on')); b.classList.add('on'); }
document.addEventListener('pointerover', e => { const b = e.pointerType === 'mouse' && e.target.closest('.bars button'); if (b) showBar(b); });
document.addEventListener('focusin', e => { const b = e.target.closest?.('.bars button'); if (b) showBar(b); });
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target; if ('sync' in f.dataset) signIn('login'); else if ('search' in f.dataset) search($('#q').value); else submit(f); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'pq') e.preventDefault(); });
document.addEventListener('input', e => { const t = e.target; if (t.dataset.x && UI.ex) { UI.ex.l[t.dataset.x][t.dataset.f] = t.value; if (t.dataset.f === 'k') render(); return; } if (t.dataset.ptk) { UI.ptOff['k' + t.dataset.ptk] = t.value; delete UI.ptOff[t.dataset.ptk]; $('#ptv').innerHTML = pasteView($('.paste').dataset.pd); return; } if (!t.id || t.type === 'file' || t.dataset.set || /^sel/.test(t.id)) return; UI.draft[t.id] = t.value; keep(); if (/-(meet|jot)-/.test(t.id)) keepDraft(); if (t.dataset.n === 'rep' && t.closest('[data-form=reg]')) render(); if (t.id === 'mq') $('#ml').innerHTML = meetList(); if (t.id === 'sw1' || t.id === 'sw2') $('#swl').innerHTML = swList(); if (t.id === 'nq' || t.id === 'pq') render(); if (t.id === 'pt') { UI.ptOff = {}; $('#ptv').innerHTML = pasteView($('.paste').dataset.pd); } });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'selB') openCh(+t.value, 0); else if (t.id === 'selC') openCh(UI.b, +t.value);
  else if (t.id === 's-file') { if (t.files[0]) t.files[0].text().then(restore); }
  else if (t.dataset.set) { const k = t.dataset.set; if (!t.value) return; if (k === 'goal' && t.value < ymd()) return toast('오늘 이후 날짜를 골라 주세요.'); Store.patch('settings', { [k]: k === 'goal' ? t.value : +t.value, ...(k === 'rb' ? { rc: 0 } : k === 'rc' ? { rb: startAt()[0] } : {}) }); toast('바꿨습니다.'); }
});
addEventListener('popstate', apply); addEventListener('hashchange', () => { if (!history.state?.i) apply(); });
let day0 = ymd(); setInterval(() => { if (ymd() !== day0) { day0 = ymd(); soft(); } }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && ymd() !== day0) { day0 = ymd(); soft(); } });
const ro = new ResizeObserver(() => draw()); ro.observe($('#view'));
let wait = false; // 글을 쓰는 동안에는 화면을 다시 그리지 않는다
const typing = () => /^(TEXTAREA|INPUT|SELECT)$/.test(document.activeElement?.tagName || '');
function soft() { if (typing()) wait = true; else render(); }
document.addEventListener('focusout', () => setTimeout(() => { if (wait && !typing()) { wait = false; render(); } }, 250));
function keep() { window.claude?.hot?.snapshot?.(() => ({ draft: UI.draft, b: UI.b, c: UI.c, sel: UI.sel })); }
try { if (window.PWA) Object.assign(UI.draft, JSON.parse(localStorage.getItem(KEEP)) || {}); } catch (e) {}
function boot(s) { if (s?.draft) { UI.draft = s.draft; UI.b = s.b ?? 65; UI.c = s.c ?? 0; UI.sel = s.sel || []; } apply(); keep(); Store.start(w => w === 'sync' ? drawSync() : w === 'status' ? (typing() || top()) : w === 'remote' ? soft() : render()); }
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
if (window.PWA) Sync.start();
// 설치형 앱: 처음 켠 뒤 성경 66권을 미리 받아 인터넷 없이도 읽게 한다
async function keepBible() {
  try {
    const c = await caches.open('myday-v1'), have = (await c.keys()).filter(r => r.url.includes('/data/')).length;
    if (have < 66) for (const [n] of BOOKS) await fetch(PWA.data + encodeURIComponent(n) + '.json');
  } catch (e) {}
}
async function refresh() { // 설정의 새로고침 버튼: 앱 파일을 모두 새로 받은 뒤 다시 연다. 기록과 성경 본문은 건드리지 않는다
  const b = $('[data-a=refresh]'); if (b) { b.disabled = true; b.textContent = '새로 받는 중입니다'; }
  try {
    if (navigator.onLine === false) throw 0;
    const got = async f => { const r = await fetch(f, { cache: 'reload' }); if (!r.ok) throw r; return r; };
    const h = await (await got('./')).text(), l = [...h.matchAll(/(?:src|href)="([\w.-]+\.(?:js|css)(?:\?v=\d+)?)"/g)].map(m => m[1]);
    await Promise.all(['index.html', ...l].map(got));
    await navigator.serviceWorker?.getRegistration?.().then(r => r?.update()).catch(() => {});
    sessionStorage.done = JSON.stringify(UI.draft); location.reload();
  } catch (e) { render(); toast('새로 받지 못했습니다. 인터넷 연결을 확인해 주세요.'); }
}
if (window.PWA && sessionStorage.done) { try { Object.assign(UI.draft, JSON.parse(sessionStorage.done)); } catch (e) {} delete sessionStorage.done; render(); toast(`최신 화면입니다. 버전 ${window.PWA.v}`); }
async function fresh() { // 새로 고친 앱이 올라와 있으면 바꾼다. 적던 글이 있으면 다음에 한다
  try {
    const m = (await (await fetch('index.html', { cache: 'no-store' })).text()).match(/v: (\d+)/), v = m && +m[1];
    const busy = Object.values(UI.draft).some(Boolean) || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || playing;
    if (v > window.PWA.v && !busy && sessionStorage.fresh !== String(v)) { sessionStorage.fresh = v; location.reload(); }
  } catch (e) {}
}
if (window.PWA) { fresh(); document.addEventListener('visibilitychange', () => { if (!document.hidden) fresh(); }); }
if (window.PWA && navigator.serviceWorker) {
  const mine = () => /\/day\/sw\.js$/.test(navigator.serviceWorker.controller?.scriptURL || '');
  if (mine()) keepBible(); else navigator.serviceWorker.addEventListener('controllerchange', () => mine() && keepBible());
}
}
