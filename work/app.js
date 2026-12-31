// 화면. 주소(#이름/번호) 하나가 화면 하나이고, 뒤로 가면 보던 자리와 펼친 칸이 그대로 있다.
{
const J = (k, or) => { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch (e) { return or; } };
const V = J('workapp.ui', {}), keep = () => { try { localStorage.setItem('workapp.ui', JSON.stringify(V)); } catch (e) {} }; // 고른 탭과 펼친 칸은 기기마다 기억한다
V.f ??= {};
const swap = h => { UI.swap = true; location.replace(h); };
const UI = { f: {}, top: {}, sp: 0, q: '', cal: ymd().slice(0, 7), day: ymd(), pick: '', ex: null, imp: null, seed: null, qn: 0, em: '', pw: '' };
const v = (k, or) => V[k] ?? or;

/* ---------- 부품 ---------- */
const CH = '<svg class="ch" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M5 2l5 5-5 5"/></svg>';
const btn = (a, t, c = 'b2', d = '') => `<button type="button" class="${c}" data-a="${a}" ${d}>${t}</button>`;
const go = (h, t, c = '') => `<a class="${c}" href="#${h}">${t}</a>`;
const tag = (t, c = '') => `<i class="tag ${c}">${t}</i>`;
const box = (h, b, n = '', c = '') => `<section class="box ${c}">${h ? `<h2>${h}<span>${n}</span></h2>` : ''}${b}</section>`;
const fold = (id, h, n, b, op = true, c = '') => `<details class="box ${c}" data-f="${id}" ${V.f[id] ?? op ? 'open' : ''}><summary>${CH}<b>${h}</b><span>${n}</span></summary>${b}</details>`;
const seg = (k, L, cur) => `<div class="seg" role="group">${L.map(([id, t]) => `<button type="button" data-a="seg" data-k="${k}" data-v="${id}" aria-pressed="${cur === id}">${t}</button>`).join('')}</div>`;
const link = (h, t, m = '', n = '') => `<a class="ln" href="#${h}"><span>${t}${m ? `<small>${m}</small>` : ''}</span>${n === '' ? '' : `<em>${n}</em>`}${CH}</a>`;
const card = (h, t, m, n = '', c = '') => `<a class="box card ${c}" href="#${h}"><span>${t}<small>${m}</small></span>${n}${CH}</a>`;
const none = t => `<p class="none">${t}</p>`;
const top = (h, sub = '', r = '', bk = '') => `<header>${bk ? `<button type="button" class="bk" data-a="back" data-h="${bk}">‹ 뒤로</button>` : ''}<div class="hd"><div><h1>${h}</h1>${sub ? `<p>${sub}</p>` : ''}</div>${r}</div></header>`;
const plus = (h, t) => go(h, '+ ' + t, 'add');
const inp = (k, l, at = '', or = '') => `<label class="in">${l}<input data-b="${k}" value="${esc(UI.f[k] ?? or)}" ${at}></label>`;
const area = (k, l, at = '') => `<label class="in">${l}<textarea data-b="${k}" ${at}>${esc(UI.f[k] ?? '')}</textarea></label>`;
const chips = (k, L, on) => `<div class="chips">${L.map(([id, t]) => `<button type="button" data-a="chip" data-k="${k}" data-v="${esc(id)}" aria-pressed="${on(id)}">${esc(t)}</button>`).join('')}</div>`;
const whenT = (due, t = ymd()) => !due ? '' : due === t ? '오늘' : due < t ? `<b class="warn">${gap(due, t)}일 지남</b>` : gap(t, due) < 7 ? +due.slice(8) + '일 ' + dw(due) : md(due);
const row = ({ x, due }, hide) => { const s = st(x, due).s; return `<div class="row ${s ? 'done' : ''}"><label class="ck"><input type="checkbox" data-a="chk" data-id="${x.id}" data-d="${due}" ${s ? 'checked' : ''} aria-label="${esc(x.t)}"></label><a href="#task/${x.id}/${due}"><span>${esc(x.t)}<small>${esc([hide ? '' : pns(x), x.who, x.stuck && '막힘'].filter(Boolean).join(' · '))}</small></span><em>${whenT(due)}</em></a></div>`; };
const cyc = (a, id, s, d = '') => `<button type="button" class="cy s${s}" data-a="${a}" data-id="${id}" data-d="${d}">${S3[s]}</button>`;
const anyB = x => all('task').some(y => y.src === x.id && !y.s) ? tag('할 일에 있음', 'a') : btn('make', '이번에 있음', 'cy s1', `data-id="${x.id}"`);
const line = (x, due, sub = '') => { if (x.rep === 'any') return `<div class="row"><a href="#task/${x.id}"><span>${esc(x.t)}<small>${esc(x.memo || x.who || '')}</small></span></a>${anyB(x)}</div>`; const s = st(x, due).s; return `<div class="row"><a href="#task/${x.id}/${due}"><span>${esc(x.t)}<small>${[sub, !s && due && due < ymd() ? `<b class="warn">${gap(due, ymd())}일 지남</b>` : due ? md(due) + ' ' + dw(due) : '', esc(x.who || ''), x.stuck ? '막힘' : ''].filter(Boolean).join(' · ')}</small></span></a>${cyc('cyc', x.id, s, due)}</div>`; };
const list = (l, f = row, or = '없습니다') => l.length ? l.map(x => f(x)).join('') : none(or);
let tt; function toast(t, undo) { const e = $('#toast'); e.innerHTML = `<span>${esc(t)}</span>${undo ? '<button type="button">되돌리기</button>' : ''}`; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => { e.className = ''; }, undo ? 6000 : 2600); if (undo) e.querySelector('button').onclick = () => { e.className = ''; undo(); }; }
const placeChips = k => chips(k, [['', '공통'], ...places().map(p => [p.id, p.n])], id => id ? (UI.f[k] || []).includes(id) : !(UI.f[k] || []).length);
const lvSeg = () => `<div class="seg">${['a', 'b', 'c'].map(k => `<button type="button" data-a="chip" data-k="lv" data-v="${k}" aria-pressed="${(UI.f.lv || 'c') === k}">${esc(lv(k))}</button>`).join('')}</div>`;

/* ---------- 화면 ---------- */
const SC = {
  home() {
    const t = ymd(), T = tiles(t), k = v('tile', 'day'), L = T[k], NM = { late: '늦은 일', day: '오늘 할 일', week: '이번 주 할 일', mon: '한 달 안에 할 일' };
    const P = pend(t), tr = tours().find(x => tourOn(x) && x.d >= t) || tours().filter(tourOn).at(-1), K = KINDS()[0], A = K && rate(sess('', K.id, span('m', 0)));
    const N = all('ntc').filter(ntOpen), C = coming(20, t, 31), pl = places().filter(p => p.k !== 'clu');
    return top('홈', `${t.slice(0, 4)}년 ${md(t)} ${dw(t)}요일`, plus('add', '업무')) + `<main class="cols board"><div>${devCard()}${box(`${+t.slice(5, 7)}월`, `<div class="month mini7">${month(t.slice(0, 7), 'hday')}</div>`, go('cal', '크게 보기', 'lk'), 'calb')}
    <div class="tiles">${[['late', '늦음'], ['day', '오늘'], ['week', '이번 주'], ['mon', '한 달']].map(([id, n]) => `<button type="button" data-a="seg" data-k="tile" data-v="${id}" aria-pressed="${k === id}" class="${id === 'late' && T.late.length ? 'warn' : ''}"><b>${T[id].length}</b>${n}</button>`).join('')}</div>
    ${box(NM[k], '<div class="todo">' + list(L.slice(0, V.more ? 999 : 8), row, { late: '늦은 일이 없습니다', day: '오늘 할 일이 없습니다' }[k]) + '</div>' + (L.length > 8 ? btn('more', V.more ? '접기' : `나머지 ${L.length - 8}건 보기`, 'lk') : ''))}</div>
    <div>${box('다가오는 일정', C.length ? (V.evx ? C : C.slice(0, 5)).map(x => evRow(x, 1)).join('') + (C.length > 5 ? btn('seg', V.evx ? '접기' : `나머지 ${C.length - 5}건 보기`, 'lk', `data-k="evx" data-v="${V.evx ? '' : 1}"`) : '') : `<div class="row none">한 달 안에 없습니다${btn('newEv', '일정 추가', 'lk')}</div>`, C.length ? btn('newEv', '+ 일정', 'lk') : '', 'evs')}
    ${tr || A != null ? `<div class="two">${tr ? go('tour/' + tr.id, `<small>${esc(tr.t)}</small><b>${tr.d ? tr.d === t ? 'D-DAY' : tr.d > t ? 'D-' + gap(t, tr.d) : '끝남' : '날짜 전'}</b><small>${stage(tr).now}</small>`, 'box') : ''}${A != null ? btn('goAtt', `<small>${esc(K.n)} 출석</small><b>${A}%</b><small>${+t.slice(5, 7)}월 · 전체 종목</small>`, 'box att') : ''}</div>` : ''}
    ${N.slice(0, 3).map(x => { const n = ntT(x.id).filter(y => !y.s).length; return card('notice/' + x.id, tag('공문', 'a') + ' ' + esc(x.t), [n ? `남은 일 ${n}건` : '남은 일 없음', x.due && md(x.due) + '까지'].filter(Boolean).join(' · '), '', 'blue'); }).join('')}
    ${pl.length ? box('과와 종목', `<div class="grid2">${pl.map(p => { const l = left(p.id, P); return `<a href="#place/${p.id}">${esc(p.n)}<b class="${l.some(i => i.due && i.due < t) ? 'warn' : l.length ? '' : 'zero'}">${l.length}</b></a>`; }).join('')}</div>`, '남은 일') : ''}</div></main>`;
  },
  org() {
    const t = ymd(), P = pend(t), Q = quarter(), ql = Q.l.filter(x => x.on && x.s < 2).length;
    const cnt = l => { const n = l.filter(i => i.due && i.due < t).length; return (n ? tag('늦음 ' + n, 'w') : '') + (l.length || ''); };
    const up = k => { const N = all('ntc').filter(x => x.lv === k && ntOpen(x)), l = P.filter(i => i.x.lv === k), E = all('ntc').filter(x => x.lv === k && x.end); return fold('lv' + k, esc(lv(k)), N.length + l.length || '', N.map(x => link('notice/' + x.id, tag('공문', 'a') + ' ' + esc(x.t), [x.due && '답할 기한 ' + md(x.due), `남은 일 ${ntT(x.id).filter(y => !y.s).length}건`].filter(Boolean).join(' · '))).join('') + l.map(i => row(i, 1)).join('') + (E.length ? link('all/ntc', '끝난 공문', '', E.length) : '') + go('notice/new/' + k, '+ 공문', 'dash'), false); };
    const pl = p => { const l = left(p.id, P); return `<details class="sub" data-f="p${p.id}" ${V.f['p' + p.id] ? 'open' : ''}><summary>${CH}<b>${esc(p.n)}</b><span>${cnt(l)}</span></summary><div>${list(l, i => row(i, 1), '남은 일이 없습니다')}${go('place/' + p.id, '전체 보기', 'lk')}</div></details>`; };
    const grp = (k, h, sub) => { const l = places(k); return fold('g' + k, `${h} <small>${sub}</small>`, '', l.length ? l.map(pl).join('') : `${none('아직 없습니다')}${go('setup', '설정에서 추가', 'lk')}`); };
    const cm = left('', P), clu = places('clu'), cl = [...new Set(clu.map(x => x.g || ''))];
    return top('업무', '', plus('add', '업무')) + `<main class="cols orgs"><div class="ga">${card('all', '모아 보기', '업무, 회의록, 공문을 각각 한곳에서')}${up('a')}${up('b')}</div><h2 class="gh">${esc(lv('c'))}</h2><div class="gb">${grp('div', '분과', '행정')}</div><div class="gc">${grp('spo', '종목', '실무')}</div><div class="gd">
    ${fold('com', '공통', cnt(cm), list(cm, i => row(i, 1), '남은 일이 없습니다'), false)}
    ${fold('clu', '동아리', clu.length || '', cl.map(g => (g ? `<h3>${esc(g)}</h3>` : '') + clu.filter(x => (x.g || '') === g).map(pl).join('')).join('') || none('설정에서 추가할 수 있습니다'), false)}
    ${card('quarter', `${Q.k.slice(-1)}분기 점검`, ql ? ql + '곳 남음' : '모두 점검함', '', 'blue')}${card('setup', '설정', '과와 종목, 계정, 백업, 기록 가져오기')}</div></main>`;
  },
  place(id) {
    const p = one('place', id); if (!p) return gone(); const spo = p.k !== 'div', tabs = spo ? [['now', '현황'], ['todo', '할 일'], ...(p.k === 'spo' ? [['att', '출석']] : [])] : [['now', '현황'], ['todo', '평소'], ['tour', '대회'], ['meet', '회의']];
    const tb = tabs.some(x => x[0] === v('pt' + p.k)) ? v('pt' + p.k) : 'now', k = { div: '행정', spo: '실무', clu: p.g || '동아리' }[p.k];
    const body = { now: () => nowTab(p), todo: () => todoTab(p, spo), tour: () => tourTab(p), meet: () => { const l = all('meet').filter(x => at(x, id)).sort((a, b) => b.d.localeCompare(a.d)); return box('', list(l, mLine, '아직 회의록이 없습니다')) + go('meet/new/' + id, '+ 회의록', 'dash'); }, att: () => attTab(p) }[tb]();
    return top(esc(p.n), esc([k, p.who && '담당 ' + p.who].filter(Boolean).join(' · ')), plus('add/' + id, '업무'), 'org') + `<main>${seg('pt' + p.k, tabs, tb)}${body}</main>`;
  },
  all(tab) {
    const k = tab === 'ntc' ? (V.at = 'ntc') : v('at', 'task');
    return top('모아 보기', '', '', 'org') + `<main><input id="q" type="search" placeholder="제목으로 찾기" aria-label="찾기" value="${esc(UI.q)}">${seg('at', [['task', '업무'], ['meet', '회의록'], ['ntc', '공문']], k)}<div id="found">${found(k)}</div></main>`;
  },
  task(id, due) {
    const x = one('task', id); if (!x) return gone(); due = x.rep ? due || due1(x) : x.due || ''; const s = st(x, due), N = all('note').filter(n => n.k === id).sort((a, b) => b.at - a.at);
    const src = [x.nt && one('ntc', x.nt) && link('notice/' + x.nt, esc(one('ntc', x.nt).t), '공문'), x.ev && one('tour', x.ev) && link('tour/' + x.ev, esc(one('tour', x.ev).t), '대회'), x.mt && one('meet', x.mt) && link('meet/' + x.mt, esc(one('meet', x.mt).t), '회의록')].filter(Boolean).join('');
    const kv = [['마감', x.rep === 'any' ? '' : due ? kd(due) : '날짜 없음'], ['되풀이', repT(x)], ['담당', x.who], ['한 날', s.d1 && kd(s.d1)], ['점검한 날', s.d2 && kd(s.d2)], ['막힘', x.stuck]].filter(y => y[1]);
    const hist = x.rep ? all('log').filter(l => l.k === id && l.s).sort((a, b) => b.due.localeCompare(a.due)).slice(0, 6) : [];
    return top(esc(x.t), esc(pns(x)), go('add/edit/' + id, '고치기', 'add ghost'), 'org') + `<main>${x.rep === 'any' ? box('', `<div class="row"><span>있을 때만 하는 일<small>누르면 이번 할 일로 들어갑니다</small></span>${anyB(x)}</div>`) : `<div class="seg">${S3.map((n, i) => `<button type="button" data-a="setS" data-id="${id}" data-d="${due}" data-v="${i}" aria-pressed="${(s.s || 0) === i}">${n}</button>`).join('')}</div>`}
    ${box('', kv.map(([a, b]) => `<p class="kv"><span>${a}</span>${esc(b)}</p>`).join('') + (x.memo ? `<p class="memo">${esc(x.memo)}</p>` : ''))}${src ? box('근거', src) : ''}
    ${box('점검 기록', `<div class="mini"><input data-b="note" value="${esc(UI.f.note || '')}" placeholder="예: 두 곳에서 받음" aria-label="점검 기록">${btn('note', '남기기', 'b1', `data-id="${id}"`)}</div>${N.map(n => `<div class="row"><span>${esc(n.x)}<small>${kd(n.d)}</small></span>${btn('delNote', '지우기', 'lk dim', `data-id="${n.id}"`)}</div>`).join('')}`, N.length || '')}
    ${hist.length ? box('지난 마감', hist.map(l => `<p class="kv"><span>${md(l.due)}</span>${S3[l.s]}</p>`).join('')) : ''}
    <div class="two">${btn('stuck', x.stuck ? '막힘 풀기' : '막힘으로 표시', 'b2', `data-id="${id}"`)}${btn('delTask', '업무 지우기', 'b2 dim', `data-id="${id}"`)}</div></main>`;
  },
  add(mode, id) {
    const F = UI.f, ed = mode === 'edit', rep = F.rep || '', dd = [['0', '오늘', ymd()], ['1', '내일', add(ymd(), 1)], ['s', '이번 주', sat(ymd())], ['', '날짜 없음', '']], custom = F.pickd || (F.due && !dd.some(x => x[2] === F.due));
    return top(ed ? '업무 고치기' : '업무 넣기', '', '', 'home') + `<main class="narrow">${box('무슨 일인가요', `<input data-b="t" value="${esc(F.t || '')}" placeholder="예: 장소 예약" aria-label="업무 제목">`)}${box('맡는 곳', placeChips('p'), '여러 곳 가능')}
    ${box('되풀이', chips('rep', [['', '한 번만'], ...REP], x => rep === x))}
    ${rep === 'day' || rep === 'any' ? '' : box(rep ? '언제' : '언제까지', rep === 'week' ? chips('wd', [...DOW].map((d, i) => [i, d]), i => +(F.wd ?? 5) === i) : rep ? `<div class="two">${rep === 'year' ? inp('mon', '몇 월', 'type="number" inputmode="numeric" min="1" max="12"', 12) : ''}${inp('dom', '며칠 (말일은 31)', 'type="number" inputmode="numeric" min="1" max="31"', 31)}</div>` : `<div class="chips">${dd.map(x => `<button type="button" data-a="due" data-v="${x[2]}" aria-pressed="${!custom && (F.due || '') === x[2]}">${x[1]}</button>`).join('')}<button type="button" data-a="pickd" aria-pressed="${!!custom}">날짜 고르기</button></div>${custom ? inp('due', '날짜', 'type="date"') : ''}`)}
    ${box('담당자', `<input data-b="who" value="${esc(F.who || '')}" placeholder="비워 두면 나중에 정함" aria-label="담당자">`)}${fold('addmore', '더 적기', '', `<div class="stack">${lvSeg()}${area('memo', '메모')}</div>`, false)}${btn('saveTask', ed ? '저장' : '넣기', 'b1 full', `data-id="${ed ? id : ''}"`)}</main>`;
  },
  cal() {
    const m = UI.cal, wk = v('cw', '1') === '1', PL = [...places('spo'), ...places('div'), ...places('clu')], cp = UI.cp = PL.some(p => p.id === UI.cp) ? UI.cp : '', g = month(m, 'day', UI.day, cp);
    const d = UI.day, D = onDay(d, wk, cp);
    return top(`${m.slice(0, 4)}년 ${+m.slice(5)}월`, '', btn('newEv', '+ 일정', 'add')) + `<main class="cols cal"><div>${UI.evf ? evForm() : ''}<div class="mv">${btn('mon', '‹', 'b2', 'data-n="-1" aria-label="이전 달"')}${btn('mon', '오늘', 'b2', 'data-n="0"')}${btn('mon', '›', 'b2', 'data-n="1" aria-label="다음 달"')}<label class="sw"><input type="checkbox" data-a="cw" ${wk ? 'checked' : ''}>업무도 보기</label></div>
    <div class="lg">${['a', 'b', 'c'].map(k => `<span class="lv${k}">${esc(lv(k))}</span>`).join('')}<select data-a="cp" aria-label="종목이나 과만 보기"><option value="">모든 종목과 과</option>${PL.map(p => `<option value="${p.id}" ${cp === p.id ? 'selected' : ''}>${esc(p.n)}</option>`).join('')}</select></div><div class="month">${g}</div></div><div>${box(kd(d) + (xhol(d) ? ` <small class="sun">${esc(xhol(d))}</small>` : ''), D.map(x => evRow(x)).join('') || none('일정이 없습니다'))}</div></main>`;
  },
  tour(id) {
    const t = ymd(), L = tours().filter(tourOn), old = tours().filter(x => x.end).reverse();
    if (id === 'new' || id === 'edit') return tourForm(id === 'edit' && UI.arg[1]);
    const x = id ? one('tour', id) : L.find(y => y.d >= t) || L.at(-1), past = old.length ? fold('told', '지난 대회', old.length + '건', old.map(y => link('tour/' + y.id, esc(y.t), y.d ? kd(y.d) : '')).join(''), false) : '';
    if (!x) return top('대회', '', plus('tour/new', '대회')) + `<main class="narrow">${box('', none('준비하는 대회가 없습니다. 대회를 넣으면 기획안부터 결과 보고까지 순서대로 보입니다.'))}${past}</main>`;
    const S = stage(x), T = evT(x.id), cm = T.filter(y => !(y.p || []).length).length, D = papers(x.id);
    const act = { 1: ['기획안을 다 썼으면 눌러 주세요.', btn('tStep', '기획안 다 썼음', 'b1 full', `data-id="${x.id}" data-k="plan"`)], 2: ['<b>준비 업무는 아직 잠겨 있습니다.</b><br>승인 날짜를 적으면 준비 업무가 마감일과 함께 한 번에 생깁니다.', inp('okd', '승인된 날', 'type="date"', t) + btn('tOk', '승인됨으로 표시', 'b1 full', `data-id="${x.id}"`)], 5: ['결과 보고를 내면 대회를 마칩니다.', btn('tStep', '결과 보고 냈음', 'b1 full', `data-id="${x.id}" data-k="end"`)] }[S.n];
    return top(esc(x.t), esc([lv(x.lv || 'c'), x.p && pn(x.p), x.d ? kd(x.d) : '날짜 전', x.pl].filter(Boolean).join(' · ')), plus('tour/new', '대회'), id ? 'tour' : '') + `<main class="narrow">${L.length > 1 ? `<div class="chips">${L.map(y => go('tour/' + y.id, esc(y.t), 'chip' + (y.id === x.id ? ' on' : ''))).join('')}</div>` : ''}
    <ol class="box steps">${S.l.map(([a, b], i) => `<li class="${x.end || i + 1 < S.n ? 'ok' : i + 1 === S.n ? 'on' : ''}"><i>${i + 1}</i><span>${a}<small>${b}</small></span></li>`).join('')}</ol>${act && !x.end ? `<section class="box stack"><p>${act[0]}</p>${act[1]}</section>` : ''}
    ${x.ok ? card('share/' + x.id, '업무 분장', T.length ? `일 ${T.length}개를 과별로 나누기` : '할 일을 넣고 과별로 나누기', cm ? tag(cm + '개 남음', 'w') : '') : ''}${card('papers/' + x.id, '대회 서류', '과별로 보기', `<em>${D.length}개</em>`)}
    ${past}<div class="two">${go('tour/edit/' + x.id, '대회 고치기', 'b2')}${x.end ? btn('tStep', '다시 열기', 'b2', `data-id="${x.id}" data-k="reopen"`) : btn('delTour', '대회 지우기', 'b2 dim', `data-id="${x.id}"`)}</div></main>`;
  },
  share(id) {
    const x = one('tour', id); if (!x) return gone(); const T = evT(id), n = T.filter(y => !(y.p || []).length).length, k = v('sv', 'cut'), by = [...places().map(p => [p.id, p.n]), ['', '공통']].map(([pid, nm]) => [pid, nm, T.filter(y => pid ? at(y, pid) : !(y.p || []).length)]).filter(y => y[2].length);
    return top('업무 분장', esc(x.t), '', 'tour/' + id) + `<main class="narrow">${T.length ? box('', `<p class="prog"><b>${n ? n + '개가 아직 공통 업무입니다' : '모두 나눴습니다'}</b><span>${T.length - n}/${T.length}</span></p><div class="bar"><i style="width:${(T.length - n) / T.length * 100}%"></i></div>`) : ''}${seg('sv', [['cut', '나누기'], ['by', '과별로 보기']], k)}
    ${k === 'cut' ? box('', list(T, y => { const o = UI.pick === y.id; return `<div class="row"><a href="#task/${y.id}"><span>${esc(y.t)}<small>${[offT(y.off), y.due && md(y.due)].filter(Boolean).join(' · ')}</small></span></a>${btn('pick', (y.p || []).length ? esc(y.p.map(pn).join(', ')) : '나누기', 'cy ' + ((y.p || []).length ? 's1' : 'sw'), `data-id="${y.id}" aria-expanded="${o}"`)}</div>${o ? `<div class="pick">${[...places('div'), ...places('spo')].map(p => btn('give', esc(p.n), '', `data-id="${y.id}" data-p="${p.id}" aria-pressed="${at(y, p.id)}"`)).join('')}${(y.p || []).length ? btn('give', '공통으로', '', `data-id="${y.id}" data-p=""`) : ''}</div>` : ''}`; }, '아직 할 일이 없습니다. 아래에서 넣어 주세요.'))
      : by.map(([pid, nm, l]) => fold('by' + pid, esc(nm), l.length + '개', l.map(y => line(y, y.due || '')).join('') + btn('copyP', '할 일 복사', 'lk', `data-id="${id}" data-p="${pid}"`))).join('')}
    ${box('할 일 더하기', `<div class="stack">${inp('st', '할 일', 'placeholder="예: 안내판 만들기"')}${inp('so', '대회 며칠 전까지', 'type="number" inputmode="numeric" placeholder="예: 7, 비우면 날짜 없음"')}${btn('addShare', '더하기', 'b1 full', `data-id="${id}"`)}</div>`)}${T.length ? btn('tpl', '이 목록을 다음 대회의 기본으로 쓰기', 'lk', `data-id="${id}"`) : ''}</main>`;
  },
  papers(id) {
    const x = one('tour', id); if (!x) return gone(); const D = papers(id), k = v('pv', 'by'), r = y => `<div class="row"><span>${esc(y.t)}<small>${esc([y.w, y.off != null && x.d ? md(add(x.d, y.off)) : ''].filter(Boolean).join(' · '))}</small></span>${cyc('pap', y.id, y.s || 0)}${UI.edp ? btn('delPap', '지우기', 'lk dim', `data-id="${y.id}"`) : ''}</div>`;
    const G = k === 'by' ? [['', '총괄'], ...places('div').map(p => [p.id, p.n]), ...places('spo').map(p => [p.id, p.n])].map(([pid, n]) => [n, D.filter(y => (y.p || '') === pid)]) : [...new Set(D.map(y => (y.w || '그 밖').split(' · ')[0]))].map(w => [w, D.filter(y => (y.w || '그 밖').split(' · ')[0] === w)]);
    return top('대회 서류', esc(x.t), '', 'tour/' + id) + `<main class="narrow">${seg('pv', [['by', '과별'], ['ord', '순서별']], k)}${G.filter(g => g[1].length).map(([n, l]) => fold('pp' + n, esc(n), l.length + '개', l.map(r).join(''))).join('') || box('', none('아직 서류가 없습니다'))}
    ${fold('padd', '서류 더하기', '', `<div class="stack">${inp('pt', '서류 이름')}${inp('pw', '언제', 'placeholder="예: 준비"')}${chips('pp', [['', '총괄'], ...places('div').map(p => [p.id, p.n])], i => (UI.f.pp || '') === i)}${btn('addPap', '더하기', 'b1 full', `data-id="${id}"`)}</div>`, false)}${D.length ? btn('edp', UI.edp ? '지우기 닫기' : '서류 지우기', 'lk dim') : ''}</main>`;
  },
  meets() {
    const l = all('meet').sort((a, b) => b.d.localeCompare(a.d) || (b.s || '').localeCompare(a.s || '')), t = ymd(), a = l.filter(x => x.d > t).reverse(), b = l.filter(x => x.d <= t);
    return top('회의', '', plus('meet/new', '회의')) + `<main class="narrow">${a.length ? fold('mnext', '다가오는 회의', a.length + '건', a.map(mLine).join('')) : ''}${fold('mpast', '회의록', b.length + '건', b.length ? b.map(mLine).join('') : none('회의를 시작할 때 + 회의를 누르고 바로 적으세요'))}</main>`;
  },
  meet(id) {
    const x = one('meet', id); if (!x) return gone(); const T = mtT(id), A = x.ag || [], ed = UI.edm;
    return top(esc(x.t), esc([kd(x.d), hm(x.s), x.pl].filter(Boolean).join(' · ')), btn('edm', ed ? '닫기' : '고치기', 'add ghost'), 'meets') + `<main class="narrow">${ed ? `<section class="box stack">${mf(x, 't', '회의 이름')}<div class="two">${mf(x, 'd', '날짜', 'type="date"')}${mf(x, 's', '시간', 'type="time"')}</div>${mf(x, 'pl', '장소')}<div><p class="lb">어디 회의인가요</p><div class="chips">${[{ id: '', n: '공통' }, ...places()].map(p => `<button type="button" data-a="mp" data-id="${id}" data-p="${p.id}" aria-pressed="${p.id ? at(x, p.id) : !(x.p || []).length}">${esc(p.n)}</button>`).join('')}</div></div>${btn('delMeet', '회의록 지우기', 'b2 dim', `data-id="${id}"`)}</section>` : ''}
    ${box('참석', `<div class="ppl">${(x.who || []).map((w, i) => `<button type="button" data-a="mw" data-id="${id}" data-n="${i}" aria-pressed="${!!w.on}">${esc(w.n)}<small>${w.on ? '참석' : '불참'}</small></button>`).join('')}</div><div class="mini"><input data-b="mwn" value="${esc(UI.f.mwn || '')}" placeholder="이름 (쉼표로 여러 명)" aria-label="참석자 이름">${btn('mwAdd', '넣기', 'b1', `data-id="${id}"`)}</div>`, (x.who || []).length ? (x.who.filter(w => w.on).length + '명') : '')}
    ${A.map((a, i) => `<section class="box ag"><div class="agt"><span>안건 ${i + 1}.</span><input data-m="${id}" data-n="${i}" data-k="t" value="${esc(a.t)}" placeholder="안건 이름" aria-label="안건 ${i + 1} 이름"></div><textarea data-m="${id}" data-n="${i}" data-k="x" rows="4" placeholder="나눈 이야기와 정한 것" aria-label="안건 ${i + 1} 내용">${esc(a.x)}</textarea>${A.length > 1 && !a.t && !a.x ? btn('agDel', '이 안건 빼기', 'lk dim', `data-id="${id}" data-n="${i}"`) : ''}</section>`).join('')}
    ${btn('agAdd', '+ 안건', 'dash', `data-id="${id}"`)}${btn('pull', '업무와 일정 뽑기', 'b1 full', `data-id="${id}"`)}${T.length ? fold('mt' + id, '이 회의에서 나온 업무', `${T.filter(y => y.s).length}/${T.length}`, T.map(y => line(y, due1(y), esc(pns(y)))).join('')) : ''}<div class="two">${btn('copyM', '회의록 복사', 'b2', `data-id="${id}"`)}</div><p class="hint">쓰는 대로 저장됩니다. 따로 적어 둔 글이 있으면 칸에 붙여 넣어도 됩니다.</p></main>`;
  },
  pull(id) {
    const x = one('meet', id); if (!x) return gone(); if (UI.ex?.id !== id) UI.ex = { id, l: readMeet((x.ag || []).map(a => a.x).join('\n\n'), x.d), o: -1 };
    const L = UI.ex.l, n = L.filter(y => y.on).length, ip = (i, k, ty, lb) => `<label class="in">${lb}<input type="${ty}" data-x="${i}" data-k="${k}" value="${esc(L[i][k] || '')}"></label>`;
    return top('업무와 일정 뽑기', esc(`${x.t} · ${kd(x.d)}`), '', 'meet/' + id) + `<main class="narrow">${fold('pulltxt', '회의록', '', `<p class="memo">${esc((x.ag || []).map(a => [a.t, a.x].filter(Boolean).join('\n')).join('\n\n'))}</p>`, false)}${box(`찾은 것 ${L.length}개`, (L.length ? L.map((y, i) => `<div class="row"><label class="ck"><input type="checkbox" data-a="exOn" data-n="${i}" ${y.on ? 'checked' : ''} aria-label="${esc(y.t)}"></label><button type="button" class="txt" data-a="exOpen" data-n="${i}"><span>${esc(y.t)}<small>${esc([y.dup && '이미 있음', y.d ? md(y.d) : '날짜 없음', hm(y.s), y.k === '업무' && ((y.p || []).map(pn).join(', ') || '공통'), y.who && '담당 ' + y.who].filter(Boolean).join(' · '))}</small></span></button>${tag(y.k, y.k === '업무' ? 'a' : 'g')}</div>${UI.ex.o === i ? `<div class="stack exf">${ip(i, 't', 'text', '제목')}<div class="seg">${['업무', '일정'].map(k => `<button type="button" data-a="exK" data-n="${i}" data-v="${k}" aria-pressed="${y.k === k}">${k}</button>`).join('')}</div><div class="two">${ip(i, 'd', 'date', '날짜')}${y.k === '일정' ? ip(i, 's', 'time', '시간') : ip(i, 'who', 'text', '담당자')}</div>${y.k === '업무' ? `<div class="chips">${[{ id: '', n: '공통' }, ...places()].map(p => `<button type="button" data-a="exP" data-n="${i}" data-p="${p.id}" aria-pressed="${p.id ? (y.p || []).includes(p.id) : !(y.p || []).length}">${esc(p.n)}</button>`).join('')}</div>` : ''}</div>` : ''}`).join('') : none('날짜나 할 일을 찾지 못했습니다. "1월 20일까지 장소 예약"처럼 적으면 찾습니다.')) + (L.length ? btn('exSave', `고른 것 ${n}개 넣기`, 'b1 full', n ? '' : 'disabled') : ''))}<p class="hint">고른 것만 들어갑니다. 제목을 누르면 날짜와 맡는 곳을 고칠 수 있습니다.</p></main>`;
  },
  notice(id, k) {
    if (id === 'new' || id === 'edit') return ntForm(id === 'edit' && k);
    const x = one('ntc', id); if (!x) return gone(); const T = ntT(id), kind = y => { const p = (y.p || [])[0] && one('place', y.p[0]); return !p ? '공통' : p.k === 'div' ? '행정 · 분과' : p.k === 'spo' ? '실무 · 종목' : '동아리'; }, dn = T.filter(y => y.s).length;
    const S = [...(x.lv === 'a' ? [[lv('a'), x.d ? md(x.d) + ' 공문 나옴' : '공문 나옴', 1]] : []), [lv('b'), x.db ? md(x.db) + ' 내려옴' : '내려온 날을 적지 않음', !!x.db], [lv('c'), T.length ? `업무 ${T.length}건 가운데 ${dn}건 끝냄` : '업무 없음', !!x.end]], cur = S.findIndex(s => !s[2]);
    return top(esc(x.t), ['공문', x.due && '답할 기한 ' + md(x.due), x.end && '끝남'].filter(Boolean).join(' · '), go('notice/edit/' + id, '고치기', 'add ghost'), 'org') + `<main class="narrow"><ol class="box steps">${S.map(([a, b, ok], i) => `<li class="${ok ? 'ok' : i === cur ? 'on' : ''}"><i>${i + 1}</i><span>${esc(a)}<small>${b}</small></span></li>`).join('')}</ol>${x.lv === 'a' && !x.db && !x.end ? btn('ntDown', '오늘 내려옴으로 표시', 'b2', `data-id="${id}"`) : ''}
    ${['행정 · 분과', '실무 · 종목', '동아리', '공통'].map(g => { const l = T.filter(y => kind(y) === g); return l.length ? fold('nt' + g, g, l.length + '건', l.map(y => row({ x: y, due: due1(y) })).join('')) : ''; }).join('')}
    ${box('할 일 더하기', `<div class="stack"><input data-b="nt1" value="${esc(UI.f.nt1 || '')}" placeholder="할 일" aria-label="할 일">${placeChips('ntp')}${inp('ntd', '언제까지', 'type="date"', x.due || '')}${btn('ntAdd', '더하기', 'b1 full', `data-id="${id}"`)}</div>`)}
    ${btn('ntEnd', x.end ? '다시 열기' : '공문 끝내기', 'b2', `data-id="${id}"`)}<p class="hint">공문 본문은 넣지 않고 제목, 날짜, 할 일만 적습니다.</p></main>`;
  },
  quarter() {
    const Q = quarter(UI.qn), r = x => `<div class="row"><a href="#place/${x.p.id}"><span>${esc(x.p.n)}<small>${[x.tot && `${x.ok}/${x.tot} 끝냄`, x.miss.length && '남은 것: ' + esc(x.miss.join(', ')), x.a && `${esc(KINDS()[0].n)} ${x.a}번, 평균 ${x.ar}%`].filter(Boolean).join(' · ') || '월간 업무 없음'}</small></span></a>${x.on ? cyc('qc', x.p.id, x.s, Q.k) : ''}</div>`;
    return top(`${Q.k.slice(-1)}분기 점검`, `${Q.r[2].slice(0, 5)} ${+Q.r[0].slice(5, 7)}~${+Q.r[1].slice(5, 7)}월 월간 업무`, '', 'org') + `<main class="narrow"><div class="mv">${btn('qn', '‹ 이전 분기', 'b2', 'data-n="-1"')}${UI.qn < 0 ? btn('qn', '다음 분기 ›', 'b2', 'data-n="1"') : ''}</div>${[['div', '분과'], ['spo', '종목']].map(([k, n]) => { const l = Q.l.filter(x => x.p.k === k); return l.length ? fold('q' + k, n, l.length + '곳', l.map(r).join('')) : ''; }).join('')}</main>`;
  },
  setup() {
    const kind = (k, n, w) => { const l = places(k, 1); return fold('s' + k, n, l.filter(x => !x.hide).length, l.map((p, i) => UI.edpl === p.id ? `<div class="stack exf">${inp('pn', '이름')}${inp('pwho', '담당자')}${k === 'clu' ? inp('pg', '묶음', 'placeholder="예: 청년"') : ''}${area('pmemo', '맡은 업무 (한 줄에 하나)')}${btn('savePl', '저장', 'b1 full', `data-id="${p.id}"`)}</div>` : `<div class="row ${p.hide ? 'off' : ''}"><button type="button" class="txt" data-a="edPl" data-id="${p.id}"><span>${esc(p.n)}<small>${esc([p.g, p.who && '담당 ' + p.who].filter(Boolean).join(' · ') || '눌러서 고치기')}</small></span></button>${i ? btn('upPl', '↑', 'cy s0 up', `data-id="${p.id}" aria-label="${esc(p.n)} 위로"`) : ''}${btn('hidePl', p.hide ? '다시 보이기' : '숨기기', 'cy s0', `data-id="${p.id}"`)}</div>`).join('') + `<div class="mini"><input data-b="new${k}" value="${esc(UI.f['new' + k] || '')}" placeholder="새 ${w} 이름" aria-label="새 ${w} 이름">${btn('addPl', '+ ' + w, 'b1', `data-k="${k}"`)}</div>`, k === 'spo'); };
    const S = Sync.state(), L = cfg('lv') || {};
    return top('설정', '', '', 'org') + `<main class="cols"><div>${login(S)}${named() ? '' : seedBox()}${kind('spo', '종목', '종목')}${kind('div', '과', '과')}${kind('clu', '동아리', '동아리')}</div><div>
    ${box('기록', `<div class="row"><span>기록 가져오기<small>나의 하루에서. 원래 기록은 그대로 둡니다</small></span>${go('import', '고르기', 'cy s1')}</div><div class="row"><span>백업<small>${cfg('bak') ? '마지막 백업 ' + md(cfg('bak').d) : '마지막 백업 없음'}</small></span>${btn('backup', '내려받기', 'cy s1')}</div><div class="row"><span>백업 되살리기<small>없어진 기록만 다시 채웁니다</small></span><label class="cy s1">고르기<input type="file" data-a="restore" accept=".json,application/json" hidden></label></div>`)}
    ${fold('snm', '단계 이름', '', `<div class="stack">${['a', 'b', 'c'].map((k, i) => inp('lv' + k, ['위 단계 (공문이 처음 나오는 곳)', '가운데 단계', '우리'][i], '', L[k] || '')).join('')}${btn('saveLv', '저장', 'b1 full')}</div>`, !L.c)}
    ${fold('shol', '임시공휴일', all('holx').length || '', all('holx').sort((a, b) => a.d.localeCompare(b.d)).map(x => `<div class="row"><span>${esc(x.n)}<small>${kd(x.d)}</small></span>${btn('delHol', '빼기', 'cy s0', `data-id="${x.id}"`)}</div>`).join('') + `<div class="stack">${inp('hd', '날짜', 'type="date"')}${inp('hn', '이름', 'placeholder="임시공휴일"')}${btn('addHol', '더하기', 'b1 full')}</div>`, false)}
    ${box('함께 쓸 사람', '<p class="none">지금은 혼자 사용합니다. 사람을 더하는 기능은 필요할 때 엽니다.</p>')}<p class="hint">숨긴 과와 종목의 기록은 지워지지 않습니다. 버전 ${WORK.v}</p></div></main>`;
  },
  import() {
    const I = UI.imp, G = { org: '과와 종목', work: '업무', reg: '정기 업무', meet: '회의록', evt: '일정', todo: '할일' };
    return top('나의 하루에서 가져오기', '원래 기록은 읽기만 하고 고치지 않습니다', '', 'setup') + `<main class="narrow">${!I ? box('어디에서 가져올까요', `<div class="stack">${localStorage.getItem('myday.v1') ? btn('impLocal', '이 기기의 나의 하루에서', 'b1 full') : ''}${Sync.state().user ? btn('impAcc', '로그인한 계정에서', 'b1 full') : ''}<label class="b2 full">나의 하루 백업 파일에서<input type="file" data-a="impFile" accept=".json,application/json" hidden></label>${Sync.state().user ? '' : '<p class="hint">설정에서 나의 하루와 같은 계정으로 로그인하면 파일 없이 가져올 수 있습니다.</p>'}</div>`)
      : I.done ? box('가져왔습니다', `<table><tr><th></th><th>나의 하루</th><th>새 앱</th></tr>${I.done.map(([k, a, b]) => `<tr><td>${G[k]}</td><td>${a}</td><td class="${a === b ? 'okc' : 'warn'}">${b}</td></tr>`).join('')}</table><p class="none">두 숫자가 같으면 모두 들어왔습니다. 나의 하루의 기록은 그대로 있습니다.</p>${go('all', '모아 보기에서 확인', 'b1 full')}`)
      : box('무엇을 가져올까요', Object.keys(G).filter(k => I.l[k].length).map(k => `<div class="row"><label class="ck"><input type="checkbox" data-a="impOn" data-k="${k}" ${I.on[k] ? 'checked' : ''} aria-label="${G[k]}"></label><span>${G[k]}<small>${esc(k === 'org' ? I.mk.length ? '새로 생기는 곳: ' + I.mk.join(', ') : '모두 이미 있는 이름' : I.l[k].slice(0, 2).map(y => y.title).join(', '))}</small></span><em>${I.l[k].length}건</em></div>`).join('') + (Object.values(I.l).some(l => l.length) ? btn('impGo', '가져오기', 'b1 full') : none('가져올 업무 기록이 없습니다')) + btn('impNo', '다른 곳에서 고르기', 'lk'))}</main>`;
  },
  first() {
    return top('업무창', '처음 한 번만 정하면 됩니다') + `<main class="narrow">${login(Sync.state(), '이미 쓰던 기록이 있으면 로그인하세요')}${seedBox()}${btn('blank', '빈 화면으로 시작하기', 'lk')}</main>`;
  },
  seed() {
    const s = UI.seed; if (!s) return SC.home(); const n = k => Object.entries(s.data).filter(([d]) => d.startsWith(k + '-')).reduce((a, [, x]) => a + Object.keys(x.i || {}).length, 0), P = Object.values(s.data['place-all']?.i || {});
    return top('처음 설정 넣기', '이름은 이 기기와 내 계정에만 저장됩니다') + `<main class="narrow">${box('들어갈 것', [['과', P.filter(p => p.k === 'div').map(p => p.n).join(', ')], ['종목', P.filter(p => p.k === 'spo').map(p => p.n).join(', ')], ['동아리', P.filter(p => p.k === 'clu').map(p => p.n).join(', ')], ['업무', n('task') ? '되풀이 업무 ' + n('task') + '개' : ''], ['대회', s.data['cfg-all']?.i?.tpl ? `기본 할 일 ${s.data['cfg-all'].i.tpl.w.length}개, 서류 ${s.data['cfg-all'].i.tpl.d.length}개` : '']].filter(x => x[1]).map(([a, b]) => `<p class="kv"><span>${a}</span>${esc(b)}</p>`).join(''))}${btn('seedGo', '넣고 시작하기', 'b1 full')}<p class="hint">이미 적어 둔 기록은 바뀌지 않고, 없는 것만 들어갑니다.</p></main>`;
  }
};
const gone = () => top('찾을 수 없습니다', '', '', 'home') + `<main>${box('', none('지워졌거나 아직 이 기기에 오지 않은 기록입니다'))}</main>`;

/* ---------- 화면의 조각 ---------- */
function month(m, act, sel, pl) { // 한 달 달력. 홈과 일정 화면이 함께 쓴다
    const t = ymd(), f = m + '-01', s0 = add(f, -toD(f).getDay()), n = Math.ceil((toD(f).getDay() + eom(+m.slice(0, 4), +m.slice(5) - 1)) / 7) * 7, wk = act === 'day' && v('cw', '1') === '1'; // 홈은 바로 밑에 할 일이 있어 일정만 보인다
    let g = [...DOW].map(d => `<i class="${d === '일' ? 'sun' : ''}">${d}</i>`).join('');
    for (let i = 0; i < n; i++) { const d = add(s0, i), h = xhol(d), l = onDay(d, wk, pl); g += `<button type="button" data-a="${act}" data-d="${d}" class="${d.slice(0, 7) !== m ? 'out' : ''} ${d === t ? 'now' : ''} ${h || i % 7 === 0 ? 'sun' : ''}" aria-pressed="${d === sel}" aria-label="${kd(d)} ${esc(h)} ${esc(l.map(x => x.t).join(', '))}"><b>${+d.slice(8)}</b>${h ? `<u>${esc(h)}</u>` : ''}${l.slice(0, 6).map(x => `<span class="lv${x.lv || 't'} ${x.done ? 'done' : ''}">${esc(evN(x))}</span>`).join('')}${l.length > 6 ? `<s>+${l.length - 6}</s>` : ''}</button>`; }
    return g;
}
const repT = x => x.rep === 'any' ? '있을 때만' : x.rep === 'day' ? '상시·일일' : x.rep === 'week' ? `매주 ${DOW[x.wd ?? 5]}요일` : x.rep === 'mon' ? '매월 ' + (+x.dom === 31 || !x.dom ? '말일' : x.dom + '일') : x.rep === 'year' ? `해마다 ${x.mon || 12}월 ${x.dom || 31}일` : '';
const evN = x => x.k === 'evt' && x.p.length === 1 && !x.t.includes(pn(x.p[0])) ? pn(x.p[0]) + ' ' + x.t : x.t; // 달력 칸에는 어느 종목인지 앞에 붙인다
const evRow = (x, dd) => `<a class="row ev" ${x.k === 'evt' ? `data-a="edEv" data-id="${x.id}" href="#cal"` : `href="#${x.k}/${x.id}"`}>${dd ? `<em>${x.d === ymd() ? '오늘' : +x.d.slice(5, 7) + '/' + +x.d.slice(8) + ' ' + dw(x.d)}</em>` : ''}<span class="${x.done ? 'dim' : ''}">${esc(x.t)}<small>${esc(x.m)}</small></span>${x.lv ? tag(esc(lv(x.lv)), 'lv' + x.lv) : tag('업무')}</a>`;
const mLine = x => { const T = mtT(x.id), n = T.filter(y => y.s).length; return link('meet/' + x.id, esc(x.t), [kd(x.d), T.length ? (n === T.length ? `업무 ${n}건 모두 끝` : `업무 ${T.length}건 가운데 ${n}건 끝`) : ''].filter(Boolean).join(' · ')); };
const mf = (x, k, l, at = '') => `<label class="in">${l}<input data-m="${x.id}" data-k="${k}" value="${esc(x[k] || '')}" ${at}></label>`;
function stage(x) {
  const t = ymd(), T = evT(x.id), dn = T.filter(y => y.s).length, n = x.end ? 6 : !x.plan ? 1 : !x.ok ? 2 : x.d && t === x.d ? 4 : x.d && t > x.d ? 5 : 3, b = o => x.d ? md(add(x.d, o)) : '날짜 전';
  const l = [['기획안 작성', x.plan ? md(x.plan) + ' 끝냄' : x.pd ? md(x.pd) + '까지' : '승인 전에'], ['기획안 승인', x.ok ? md(x.ok) + ' 승인됨' : x.d ? `승인 목표 ${b(-45)} (45일 전)` : ''], ['준비', x.ok ? T.length ? `${T.length}개 가운데 ${dn}개 끝냄` : '할 일을 넣어 주세요' : '승인 뒤에 열림'], ['대회 당일', x.d ? kd(x.d) : '날짜 전'], ['결과 보고', x.end ? md(x.end) + ' 냄' : x.d ? b(3) + '까지 (3일 안)' : '']];
  return { n, l, now: ['', '기획안 쓰는 중', '기획안 승인 전', `준비 ${dn}/${T.length}`, '오늘 대회', '결과 보고 전', '끝남'][n] };
}
function perSeg() { const k = v('per', 'm'), n = UI.sp, r = span(k, n); return [r, seg('per', [['m', '한 달'], ['q', '분기'], ['h', '반기'], ['y', '1년']], k), `<div class="mv in2">${btn('sp', '‹', '', 'data-n="-1" aria-label="이전 기간"')}<b>${r[2]}</b>${btn('sp', '›', '', `data-n="1" aria-label="다음 기간" ${n >= 0 ? 'disabled' : ''}`)}</div>`]; }
function nowTab(p) {
  const t = ymd(), [r, sg, mv] = perSeg(), A = acts(p.id, r), L = left(p.id), C = coming(5, t, 60, p.id), lt = L.filter(i => i.due && i.due < t).length, wait = [];
  all('task').forEach(x => { if (at(x, p.id) && !x.rep && x.s === 1) wait.push([x, x.due || '']); }); all('log').forEach(l => { const x = l.s === 1 && l.due >= add(t, -62) && one('task', l.k); if (x && x.rep !== 'day' && at(x, p.id)) wait.push([x, l.due]); });
  const cn = Object.entries(A.reduce((o, a) => { const k = a[4] === 'a' ? a[1] : a[4] === 'm' ? '회의' : ''; if (k) o[k] = (o[k] || 0) + 1; return o; }, {})).map(([k, n]) => k + ' ' + n).join(' · '), ms = [...new Set(A.map(a => a[0].slice(0, 7)))], dn = A.filter(a => a[4] === 't' || a[4] === 'w').length;
  return `${sg}${box('', `${mv}<div class="nums"><div><b class="okc">${dn}</b>끝낸 일</div><div><b>${L.length}</b>지금 남은 일</div><div><b class="${lt ? 'warn' : ''}">${lt}</b>늦은 일</div></div>${cn ? `<p class="none">${esc(cn)}</p>` : ''}`)}
  ${box('다가오는 일정', C.map(x => evRow(x, 1)).join('') || none('두 달 안에 없습니다'), btn('newEv', '+ 일정', 'lk', `data-id="${p.id}"`), 'evs')}${L.length ? fold('nl', '남은 일', L.length + '건', L.map(i => row(i, 1)).join('')) : ''}${wait.length ? fold('nw', '점검할 일', wait.length + '건', wait.map(([x, d]) => line(x, d)).join('')) : ''}
  ${ms.map((m, i) => { const l = A.filter(a => a[0].startsWith(m)); return fold('nm' + i, +m.slice(5) + '월', l.length + '건', l.map(a => `<a class="row ev" href="#${a[3]}"><em>${+a[0].slice(8)}일</em><span>${esc(a[1])}<small>${esc(a[2])}</small></span></a>`).join(''), i < 1); }).join('') || box('', none('이 기간에 한 일이 아직 없습니다'))}${p.memo ? fold('duty', '맡은 업무', '', `<p class="memo">${esc(p.memo)}</p>`, false) : ''}`;
}
function todoTab(p, tour) {
  const T = all('task').filter(x => at(x, p.id)), one1 = T.filter(x => !x.rep && (!x.ev) && (x.s < 2 || !x.s || x.d2 === ymd())), ev = T.filter(x => x.ev && (tour) && (x.s || 0) < 2);
  const g = [...REP.map(([k, n]) => [k, n, T.filter(x => x.rep === k)]), ['one', '한 번만', one1], ['ev', '대회 준비', ev]].filter(x => x[2].length);
  return g.map(([k, n, l]) => fold('td' + k, n, l.length + '건', l.sort((a, b) => (due1(a) || '9').localeCompare(due1(b) || '9')).map(x => line(x, due1(x), x.rep && x.rep !== 'day' ? repT(x) : '')).join(''))).join('') + (g.length ? '<p class="hint">단추를 누를 때마다 할 일, 했음, 점검 끝으로 바뀝니다.</p>' : box('', none('아직 업무가 없습니다. + 업무를 눌러 넣어 주세요.')));
}
function tourTab(p) {
  const L = tours().filter(tourOn).map(x => [x, evT(x.id).filter(y => at(y, p.id)), papers(x.id).filter(y => y.p === p.id)]);
  return L.length ? L.map(([x, a, b]) => card('tour/' + x.id, tag('대회', 'a') + ' ' + esc(x.t), [x.d && kd(x.d), stage(x).now].filter(Boolean).join(' · '), '', 'blue') + (a.length ? fold('ta', '맡은 일', a.length + '건', a.map(y => line(y, y.due || '')).join('')) : '') + (b.length ? fold('tb', '맡은 서류', b.length + '개', b.map(y => `<div class="row"><span>${esc(y.t)}<small>${esc(y.w || '')}</small></span>${cyc('pap', y.id, y.s || 0)}</div>`).join('')) : '') + (a.length || b.length ? '' : box('', none('이 대회에서 맡은 것이 아직 없습니다')))).join('') : box('', none('준비하는 대회가 없습니다'));
}
function attTab(p) {
  const K = KINDS(), k = K.some(x => x.id === v('ak')) ? v('ak') : K[0].id, tb = v('av', 'chk'), M = members(p.id), sg = seg('av', [['chk', '체크'], ['who', '개인별'], ['spo', '종목별'], ['mem', '인원']], tb);
  const ks = `<div class="chips">${K.map(x => `<button type="button" data-a="seg" data-k="ak" data-v="${x.id}" aria-pressed="${k === x.id}">${esc(x.n)}</button>`).join('')}${btn('addK', '+ 추가', '')}</div>${UI.newk ? `<div class="mini box pad"><input data-b="kn" value="${esc(UI.f.kn || '')}" placeholder="예: 연습 경기" aria-label="출석 항목 이름">${btn('saveK', '넣기', 'b1')}</div>` : ''}`;
  const bar = (n, r) => `<div class="pr"><span>${n}</span><div class="bar"><i style="width:${r ? r[0] : 0}%"></i></div><b>${r ? r[0] + '%' : '-'}</b></div>`;
  if (tb === 'mem') { const off = members(p.id, 1); return sg + box(`지금 ${M.length}명`, `<div class="mini"><input data-b="mn" value="${esc(UI.f.mn || '')}" placeholder="이름 (쉼표로 여러 명)" aria-label="추가할 이름">${btn('addMem', '넣기', 'b1', `data-p="${p.id}"`)}</div>${M.map(m => `<div class="row"><span>${esc(m.n)}</span>${btn('offMem', '빼기', 'cy s0', `data-id="${m.id}"`)}</div>`).join('')}`) + (off.length ? fold('moff', '뺀 사람', off.length + '명', off.map(m => `<div class="row off"><span>${esc(m.n)}</span>${btn('offMem', '다시 넣기', 'cy s1', `data-id="${m.id}"`)}</div>`).join(''), false) : '') + '<p class="hint">빼도 지난 출석 기록은 남습니다.</p>'; }
  if (tb === 'chk') {
    const L = sess(p.id, k), d = UI.f.ad || ymd(), S = L.find(x => x.d === d), l = [...new Set([...(S?.m || []), ...M.map(m => m.id)])].map(id => one('mem', id)).filter(Boolean).sort((a, b) => a.n.localeCompare(b.n));
    return ks + sg + (l.length ? box(`${kd(d)} ${esc(kindN(k))}`, `<div class="cks">${l.map(m => `<label><input type="checkbox" data-a="att" data-id="${m.id}" data-p="${p.id}" data-k="${k}" data-d="${d}" ${S?.y?.[m.id] ? 'checked' : ''}><span>${esc(m.n)}</span></label>`).join('')}</div><div class="mv">${btn('attAll', '모두 출석', 'b2', `data-p="${p.id}" data-k="${k}" data-d="${d}"`)}${inp('ad', '', 'type="date" aria-label="날짜"', ymd())}</div>${S ? btn('delAtt', '이날 출석 지우기', 'lk dim', `data-id="${S.id}"`) : ''}`, S ? `<b class="ac">${S.m.length}명 가운데 ${came(S).length}명</b>` : '') : box('', `${none('먼저 인원을 넣어 주세요')}${btn('seg', '인원 넣기', 'b1 full', 'data-k="av" data-v="mem"')}`)) + (L.length ? fold('ahist', '지난 출석', L.length + '번', L.slice(0, 30).map(x => `<button type="button" class="ln" data-a="attDay" data-d="${x.d}"><span>${kd(x.d)}</span><em>${came(x).length}/${x.m.length}명</em>${CH}</button>`).join(''), false) : '');
  }
  const [r, per, mv] = perSeg();
  if (tb === 'who') { const L = sess(p.id, k, r), ids = [...new Set(L.flatMap(x => x.m))].map(id => one('mem', id)).filter(Boolean).sort((a, b) => a.n.localeCompare(b.n)), a = rate(L); return ks + sg + per + box('', mv + (L.length ? `<p class="prog"><b>평균 ${a}%</b><span>${L.length}번 · 한 번에 ${Math.round(L.reduce((s, x) => s + came(x).length, 0) / L.length)}명</span></p>${ids.map(m => bar(esc(m.n), rateOf(L, m.id))).join('')}` : none('이 기간의 출석이 없습니다'))); }
  return ks + sg + per + box('', mv + places('spo').map(q => { const a = rate(sess(q.id, k, r)); return bar(esc(q.n), a == null ? null : [a]); }).join('') + ((a => a == null ? '' : `<p class="prog"><b>전체 평균 ${a}%</b></p>`)(rate(sess('', k, r)))));
}
function found(k) {
  const q = UI.q.trim().toLowerCase(), hit = s => !q || String(s || '').toLowerCase().includes(q), t = ymd();
  if (k === 'meet') { const l = all('meet').filter(x => hit([x.t, ...(x.ag || []).flatMap(a => [a.t, a.x])].join(' '))).sort((a, b) => b.d.localeCompare(a.d)), ms = [...new Set(l.map(x => x.d.slice(0, 7)))]; return ms.map((m, i) => fold('fm' + m, `${m.slice(0, 4)}년 ${+m.slice(5)}월`, l.filter(x => x.d.startsWith(m)).length, l.filter(x => x.d.startsWith(m)).map(mLine).join(''), i < 2 || !!q)).join('') || box('', none('회의록이 없습니다')); }
  if (k === 'ntc') { const l = all('ntc').filter(x => hit(x.t)).sort((a, b) => (b.d || b.db || '').localeCompare(a.d || a.db || '')), f = x => link('notice/' + x.id, esc(x.t), [lv(x.lv), x.due && '답할 기한 ' + md(x.due), `남은 일 ${ntT(x.id).filter(y => !y.s).length}건`].filter(Boolean).join(' · ')), a = l.filter(ntOpen), b = l.filter(x => x.end); return (a.length ? fold('fn1', '진행 중', a.length, a.map(f).join('')) : '') + (b.length ? fold('fn2', '끝난 공문', b.length, b.map(f).join(''), !!q) : '') + (l.length ? '' : box('', none('공문이 없습니다'))) + go('notice/new/a', '+ 공문', 'dash'); }
  const P = pend(t).filter(i => hit(i.x.t + ' ' + pns(i.x) + ' ' + (i.x.who || ''))), G = [], e = sat(t), put1 = (n, l, op, c) => l.length && G.push(fold('ft' + n, n, l.length, l.map(i => row(i)).join(''), op || !!q, c));
  put1('늦음', P.filter(i => i.due && i.due < t), true, 'late'); put1('이번 주', P.filter(i => i.due >= t && i.due <= e), true);
  for (let i = 0, a = add(e, 1); i < 4; i++, a = add(a, 7)) { const z = add(a, 6); put1(`${md(a)}~${a.slice(5, 7) === z.slice(5, 7) ? +z.slice(8) + '일' : md(z)}`, P.filter(y => y.due >= a && y.due <= z), i < 1); }
  put1('그 뒤', P.filter(i => i.due > add(e, 28)), false); put1('날짜 없음', P.filter(i => !i.due), false);
  const D = [...all('task').filter(x => !x.rep && x.s).map(x => [x, x.due || '', x.d1]), ...all('log').filter(l => l.s).map(l => [one('task', l.k), l.due, l.d1]).filter(y => y[0] && y[0].rep !== 'day')].filter(y => hit(y[0].t)).sort((a, b) => (b[2] || '').localeCompare(a[2] || ''));
  if (D.length) G.push(fold('ftd', '끝낸 일', D.length, D.slice(0, 40).map(y => line(y[0], y[1], esc(pns(y[0])))).join('') + (D.length > 40 ? none('최근 40건만 보입니다. 찾기로 더 볼 수 있습니다.') : ''), !!q)); return G.join('') || box('', none(q ? '찾는 업무가 없습니다' : '업무가 없습니다'));
}
const evForm = () => `<section class="box stack"><h2>${UI.f.eid ? '일정 고치기' : '일정 넣기'}<span>${btn('evNo', '닫기', 'lk')}</span></h2>${inp('et', '일정', 'placeholder="예: 훈련"')}<div><p class="lb">종목이나 과 (여러 곳 가능)</p>${chips('evp', [['', '공통'], ...[...places('spo'), ...places('div'), ...places('clu')].map(p => [p.id, p.n])], id => id ? (UI.f.evp || []).includes(id) : !(UI.f.evp || []).length)}</div>${lvSeg()}<div class="two">${inp('ed', '날짜', 'type="date"')}${inp('es', '시간', 'type="time"')}</div>${fold('evm', '더 적기', '', `<div class="stack">${inp('epl', '장소')}${inp('ee', '끝나는 날', 'type="date"')}${chips('er', ['없음', '매주', '매월', '매년'].map(x => [x, x === '없음' ? '한 번만' : x]), x => (UI.f.er || '없음') === x)}</div>`, false, 'flat')}${btn('evSave', '저장', 'b1 full')}${UI.f.eid ? btn('evDel', '일정 지우기', 'lk dim') : ''}</section>`;
const tourForm = id => top(id ? '대회 고치기' : '대회 넣기', '', '', 'tour') + `<main class="narrow"><section class="box stack">${inp('t', '대회 이름')}${inp('d', '대회 날짜', 'type="date"')}${inp('pl', '장소')}${inp('pd', '기획안을 언제까지 쓸까요', 'type="date"')}<div><p class="lb">여는 곳</p>${lvSeg()}</div><div><p class="lb">종목</p>${chips('sp', [['', '여러 종목'], ...places('spo').map(p => [p.id, p.n])], i => (UI.f.sp || '') === i)}</div>${btn('saveTour', id ? '저장' : '넣기', 'b1 full', `data-id="${id || ''}"`)}</section>${id ? '<p class="hint">대회 날짜를 바꾸면 아직 안 한 일의 마감일도 함께 옮깁니다.</p>' : ''}</main>`;
const ntForm = id => top(id ? '공문 고치기' : '공문 넣기', '', '', 'org') + `<main class="narrow"><section class="box stack">${inp('t', '제목')}<div><p class="lb">나온 곳</p><div class="seg">${['a', 'b'].map(k => `<button type="button" data-a="chip" data-k="lv" data-v="${k}" aria-pressed="${UI.f.lv === k}">${esc(lv(k))}</button>`).join('')}</div></div>${UI.f.lv === 'a' ? inp('d', '공문이 나온 날', 'type="date"') : ''}${inp('db', '우리에게 내려온 날', 'type="date"')}${inp('due', '답할 기한', 'type="date"')}${id ? '' : area('tasks', '할 일 (한 줄에 하나, 맡는 곳 이름을 적으면 알아서 나눕니다)', 'rows="4"')}${btn('saveNt', id ? '저장' : '넣기', 'b1 full', `data-id="${id || ''}"`)}${id ? btn('delNt', '공문 지우기', 'lk dim', `data-id="${id}"`) : ''}</section><p class="hint">공문 본문은 넣지 않고 제목, 날짜, 할 일만 적습니다.</p></main>`;
const named = () => { const L = cfg('lv') || {}; return !!(L.a || L.b || L.c); }; // 이 기기에 처음 설정이 들어왔는가
const seedBox = () => `<section class="box stack"><p><b>처음 설정 넣기</b><br>이름, 과, 종목, 기본 업무를 한 번에 넣습니다. 받은 설정 링크를 복사해 붙여 넣으세요.</p><div class="mini"><input data-b="sl" value="${esc(UI.f.sl || '')}" placeholder="설정 링크" aria-label="설정 링크" autocomplete="off">${btn('seedPaste', '넣기', 'b1')}</div><label class="lk">설정 파일로 넣기<input type="file" data-a="seedFile" accept=".json,application/json" hidden></label></section>`;
const devCard = () => { // 이 기기가 다른 기기와 맞춰지지 않았으면 홈 맨 위에 알린다
  const S = Sync.state(), c = (t, m) => card('setup', t, m, '', 'blue');
  if (named()) return S.on ? '' : c('이 기기는 로그인 전입니다', '로그인하면 휴대폰과 컴퓨터의 기록이 같아집니다');
  if (!S.on) return c('이 기기에는 설정이 없습니다', '로그인하거나 설정 링크를 넣어 주세요');
  return S.live ? c('계정에 아직 설정이 없습니다', '쓰던 기기의 업무창에서도 로그인하거나 설정 링크를 넣어 주세요') : c('계정과 연결하는 중입니다', S.err ? esc(S.err) : '잠시만 기다려 주세요');
};
function login(S, h = '') {
  const m = S.err ? `<p class="warn">${esc(S.err)}</p>` : S.msg ? `<p class="none">${esc(S.msg)}</p>` : '';
  if (S.other) return box('다른 계정입니다', `<p class="none">이 기기의 기록을 이 계정에도 합칠까요?</p><div class="two">${btn('sJoin', '합치기', 'b1')}${btn('sOut', '로그아웃', 'b2')}</div>`);
  if (S.user) return box('계정', `<div class="row"><span>${esc(S.email)}<small>${S.off ? '인터넷이 없어 이 기기에만 저장 중' : S.err ? '맞추지 못함' : S.wait ? '올리는 중' : S.live ? named() || S.n ? `계정과 맞춰짐 · 기록 ${S.n}건` : '연결됨 · 계정에 아직 기록이 없습니다' : '연결하는 중'}</small></span>${btn('sOut', '로그아웃', 'cy s0')}</div>${m}${S.err ? btn('sNow', '다시 맞추기', 'lk') : ''}${S.live && !S.wait && !named() ? '<p class="none">과와 종목이 들어 있는 기기의 업무창에서도 같은 메일로 로그인해 주세요. 그러면 여기에도 나타납니다.</p>' : ''}`);
  return box(h || '계정', `<div class="stack">${h ? '' : '<p class="none">로그인하면 휴대폰과 PC에서 같은 기록을 봅니다. 나의 하루와 같은 계정을 써도 기록은 따로 저장됩니다.</p>'}<label class="in">이메일<input id="em" type="email" autocomplete="username" value="${esc(UI.em)}"></label><label class="in">비밀번호<input id="pw" type="password" autocomplete="current-password" value="${esc(UI.pw)}"></label>${m}${btn('sIn', S.busy ? '잠시만요' : '로그인', 'b1 full', S.busy ? 'disabled' : '')}<div class="two">${btn('sNew', '계정 만들기', 'lk')}${btn('sForgot', '비밀번호 찾기', 'lk')}</div></div>`);
}

/* ---------- 단추 ---------- */
const nav = h => { location.hash = h; }, F = () => UI.f, val = k => String(UI.f[k] ?? '').trim();
const goBack = h => { if (UI.depth > 0) history.back(); else swap('#' + (h || 'home')); };
const copy = async t => { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } toast('복사했습니다'); };
const names = s => [...new Set(String(s || '').split(/[,\n、]+/).map(x => x.trim()).filter(Boolean))];
function undoS(x, d, s) { const was = { ...st(x, d) }; setS(x, d, s); toast(S3[s] === '할 일' ? '할 일로 되돌렸습니다' : S3[s] + (s === 1 ? '으로 바꿨습니다' : '으로 표시했습니다'), () => x.rep ? put('log', logId(x, d), { k: x.id, due: d, s: was.s || 0, d1: was.d1 || '', d2: was.d2 || '' }, d) : put('task', x.id, { s: was.s || 0, d1: was.d1 || '', d2: was.d2 || '' })); }
const agSet = (id, f) => { const x = one('meet', id), ag = (x.ag || []).map(a => ({ ...a })); f(ag); put('meet', id, { ag }); };
const A = {
  goAtt: () => { const p = places('spo')[0]; if (!p) return; V.ptspo = 'att'; V.av = 'spo'; keep(); nav('place/' + p.id); }, back: d => goBack(d.h), more: () => { V.more = !V.more; draw(); },
  seg: d => { V[d.k] = d.v; keep(); if (d.k === 'per') UI.sp = 0; if (d.k === 'tile') V.more = false; draw(); },
  chk: (d, e) => { const x = one('task', d.id); undoS(x, d.d, e.checked ? 1 : 0); }, cyc: d => { const x = one('task', d.id); setS(x, d.d, ((st(x, d.d).s || 0) + 1) % 3); }, setS: d => setS(one('task', d.id), d.d, +d.v),
  chip: d => { const f = F(), k = d.k; if (k === 'p' || k === 'ntp' || k === 'evp') { const l = f[k] || []; f[k] = !d.v ? [] : l.includes(d.v) ? l.filter(x => x !== d.v) : [...l, d.v]; } else f[k] = d.v; draw(); },
  make: d => { const x = one('task', d.id), t = ymd(), due = x.wd == null ? t : add(t, (x.wd - toD(t).getDay() + 7) % 7), id = put('task', uid(), { t: x.t, p: x.p || [], who: x.who || '', memo: x.memo || '', lv: x.lv || 'c', rep: '', due, s: 0, src: x.id, from: t }); toast(`${md(due)}까지 할 일로 넣었습니다`, () => del('task', id)); },
  due: d => { F().due = d.v; F().pickd = false; draw(); }, pickd: () => { F().pickd = true; F().due ||= ymd(); draw(); $('[data-b=due]')?.focus(); },
  saveTask: d => { const f = F(), t = val('t'); if (!t) return toast('무슨 일인지 적어 주세요'); const rep = f.rep || '', clamp = (n, a, b, or) => Math.min(b, Math.max(a, parseInt(n, 10) || or));
    const o = { t, p: f.p || [], lv: f.lv || 'c', rep, due: rep ? '' : f.due || '', who: val('who'), memo: val('memo'), ...(rep === 'week' ? { wd: +(f.wd ?? 5) } : {}), ...(rep === 'mon' || rep === 'year' ? { dom: clamp(f.dom, 1, 31, 31) } : {}), ...(rep === 'year' ? { mon: clamp(f.mon, 1, 12, 12) } : {}) };
    const was = d.id && one('task', d.id); if (!was) o.s = 0; if (!was || (rep && !was.rep)) o.from = ymd(); put('task', d.id || uid(), o); toast(d.id ? '저장했습니다' : '넣었습니다'); goBack(); },
  delTask: d => { const x = del('task', d.id); goBack(); toast('업무를 지웠습니다', () => back('task', x)); }, stuck: d => put('task', d.id, { stuck: one('task', d.id).stuck ? '' : '막힘' }),
  note: d => { if (!val('note')) return toast('점검한 내용을 적어 주세요'); put('note', uid(), { k: d.id, d: ymd(), at: Date.now(), x: val('note') }); F().note = ''; draw(); }, delNote: d => { const x = del('note', d.id); toast('기록을 지웠습니다', () => back('note', x)); },
  sp: d => { UI.sp += +d.n; draw(); }, qn: d => { UI.qn = Math.min(0, UI.qn + +d.n); draw(); }, qc: d => { const k = d.id + '_' + d.d; put('qc', k, { s: ((one('qc', k)?.s || 0) + 1) % 3, d: ymd() }); },
  hday: d => { UI.day = d.d; UI.cal = d.d.slice(0, 7); nav('cal'); }, day: d => { UI.day = d.d; UI.cal = d.d.slice(0, 7); if (UI.evf && !F().eid) F().ed = d.d; draw(); }, mon: d => { if (d.n === '0') { UI.cal = ymd().slice(0, 7); UI.day = ymd(); } else { const f = toD(UI.cal + '-01'); UI.cal = ymd(new Date(f.getFullYear(), f.getMonth() + +d.n, 1)).slice(0, 7); } draw(); }, cw: (d, e) => { V.cw = e.checked ? '1' : '0'; keep(); draw(); },
  cp: (d, e) => { UI.cp = e.value; draw(); },
  newEv: d => { const p = d.id || UI.r === 'cal' && UI.cp, f = { ed: UI.day, lv: 'c', evp: p ? [p] : [] }; UI.evf = f; if (UI.r === 'cal') { UI.f = f; draw(); $('[data-b=et]')?.focus(); } else nav('cal'); }, evNo: () => { UI.evf = null; draw(); },
  edEv: (d, e, ev) => { ev.preventDefault(); const x = one('evt', d.id); UI.day = x.d; UI.cal = x.d.slice(0, 7); UI.evf = { eid: x.id, et: x.t, ed: x.d, es: x.s, ee: x.e, epl: x.pl, er: x.rep, evp: x.p || [], lv: x.lv || 'c' }; if (UI.r === 'cal') { UI.f = UI.evf; draw(); $('main').scrollTop = 0; } else nav('cal'); },
  evSave: () => { const f = F(); if (!val('et')) return toast('일정 이름을 적어 주세요'); if (!f.ed) return toast('날짜를 골라 주세요'); put('evt', f.eid || uid(), { t: val('et'), d: f.ed, s: f.es || '', e: f.ee > f.ed ? f.ee : '', pl: val('epl'), rep: f.er || '없음', lv: f.lv || 'c', p: f.evp || [] }, f.ed); if (UI.cp && !(f.evp || []).includes(UI.cp)) UI.cp = ''; UI.evf = null; UI.day = f.ed; UI.cal = f.ed.slice(0, 7); UI.f = {}; draw(); toast('일정을 저장했습니다'); }, evDel: () => { const x = del('evt', F().eid); UI.evf = null; UI.f = {}; draw(); toast('일정을 지웠습니다', () => back('evt', x)); },
  saveTour: d => { const f = F(); if (!val('t')) return toast('대회 이름을 적어 주세요'); const id = d.id || uid(), was = d.id && one('tour', id); put('tour', id, { t: val('t'), d: f.d || '', pl: val('pl'), pd: f.pd || '', lv: f.lv || 'c', p: f.sp || '' });
    if (!was) { const P = (cfg('tpl')?.d || []).map((y, i) => [docOf('pap'), id + 'd' + i, { ev: id, no: i, t: y.t, p: y.p || '', w: y.w || '', ...(y.off != null ? { off: y.off } : {}), s: 0 }]); if (P.length) Store.many(P); }
    else if (was.d !== f.d) evT(id).filter(y => y.off != null && !y.s).forEach(y => put('task', y.id, { due: f.d ? add(f.d, y.off) : '' }));
    toast(was ? '저장했습니다' : '대회를 넣었습니다'); swap('#tour/' + id); },
  delTour: d => { const T = evT(d.id), D = papers(d.id), x = del('tour', d.id); Store.many([...T, ...D].map(y => [y.doc, y.id, null])); nav('tour'); toast('대회를 지웠습니다', () => { back('tour', x); Store.many([...T, ...D].map(({ id, doc, ...o }) => [doc, id, o])); }); },
  tStep: d => { const x = one('tour', d.id), k = d.k; if (k === 'reopen') put('tour', d.id, { end: '' }); else { put('tour', d.id, { [k]: ymd() }); toast(k === 'plan' ? '기획안을 끝냈습니다' : '대회를 마쳤습니다. 지난 대회에 있습니다.', () => put('tour', d.id, { [k]: x[k] || '' })); } },
  tOk: d => { const x = one('tour', d.id), ok = F().okd || ymd(), L = (cfg('tpl')?.w || []).map((y, i) => [docOf('task'), x.id + 'w' + i, { t: y.t, p: y.p ? [y.p] : [], ev: x.id, no: i, off: y.off ?? null, due: y.off != null && x.d ? add(x.d, y.off) : '', s: 0, lv: 'c', rep: '', from: ymd() }]);
    put('tour', d.id, { ok }); if (L.length) Store.many(L); toast(L.length ? `승인했습니다. 준비 업무 ${L.length}개가 생겼습니다.` : '승인했습니다', () => { put('tour', d.id, { ok: '' }); Store.many(L.map(y => [y[0], y[1], null])); }); },
  pick: d => { UI.pick = UI.pick === d.id ? '' : d.id; draw(); }, give: d => { const x = one('task', d.id); UI.pick = ''; put('task', d.id, { p: !d.p || at(x, d.p) ? [] : [d.p] }); draw(); },
  addShare: d => { if (!val('st')) return toast('할 일을 적어 주세요'); const x = one('tour', d.id), n = val('so'), off = n === '' ? null : -Math.abs(+n); put('task', uid(), { t: val('st'), p: [], ev: d.id, no: evT(d.id).length, off, due: off != null && x.d ? add(x.d, off) : '', s: 0, lv: 'c', rep: '', from: ymd() }); F().st = F().so = ''; draw(); toast('공통 업무로 넣었습니다'); },
  copyP: d => { const x = one('tour', d.id), T = evT(d.id).filter(y => d.p ? at(y, d.p) : !(y.p || []).length); copy(`[${d.p ? pn(d.p) : '공통'}] ${x.t}${x.d ? ' (' + md(x.d) + ')' : ''}\n` + T.map(y => `- ${y.t}${y.due ? ` (${md(y.due)}까지)` : ''}${y.s ? ' 끝냄' : ''}`).join('\n')); },
  tpl: d => { const was = cfg('tpl'); setCfg('tpl', { w: evT(d.id).map(y => ({ t: y.t, off: y.off ?? null, p: y.p?.[0] || '' })), d: papers(d.id).map(y => ({ t: y.t, w: y.w || '', off: y.off ?? null, p: y.p || '' })) }); toast('다음 대회부터 이 목록으로 시작합니다', () => setCfg('tpl', was || null)); },
  pap: d => { const x = one('pap', d.id), s = ((x.s || 0) + 1) % 3; put('pap', d.id, { s, d1: s ? x.d1 || ymd() : '' }); }, addPap: d => { if (!val('pt')) return toast('서류 이름을 적어 주세요'); put('pap', uid(), { ev: d.id, no: papers(d.id).length, t: val('pt'), w: val('pw') || '준비', p: F().pp || '', s: 0 }); F().pt = ''; draw(); }, edp: () => { UI.edp = !UI.edp; draw(); }, delPap: d => { const x = del('pap', d.id); toast('서류를 지웠습니다', () => back('pap', x)); },
  edm: () => { UI.edm = !UI.edm; draw(); }, mp: d => { const x = one('meet', d.id), l = x.p || []; put('meet', d.id, { p: !d.p ? [] : l.includes(d.p) ? l.filter(y => y !== d.p) : [...l, d.p] }); }, mw: d => put('meet', d.id, { who: one('meet', d.id).who.map((w, i) => i === +d.n ? { ...w, on: w.on ? 0 : 1 } : w) }),
  mwAdd: d => { const l = names(F().mwn), x = one('meet', d.id); if (!l.length) return toast('이름을 적어 주세요'); F().mwn = ''; put('meet', d.id, { who: [...(x.who || []), ...l.filter(n => !(x.who || []).some(w => w.n === n)).map(n => ({ n, on: 1 }))] }); draw(); },
  agAdd: d => { flushM(); agSet(d.id, a => a.push({ t: '', x: '' })); [...document.querySelectorAll('.agt input')].at(-1)?.focus(); }, agDel: d => agSet(d.id, a => a.splice(+d.n, 1)), delMeet: d => { const x = del('meet', d.id); UI.edm = false; goBack('meets'); toast('회의록을 지웠습니다', () => back('meet', x)); },
  copyM: d => { flushM(); const x = one('meet', d.id); copy([`${x.t} (${kd(x.d)})`, x.who?.length && '참석: ' + x.who.filter(w => w.on).map(w => w.n).join(', '), ...(x.ag || []).map((a, i) => `\n${i + 1}. ${a.t}\n${a.x}`)].filter(Boolean).join('\n')); },
  pull: d => { flushM(); UI.ex = null; nav('pull/' + d.id); }, exOn: (d, e) => { UI.ex.l[d.n].on = e.checked; draw(); }, exOpen: d => { UI.ex.o = UI.ex.o === +d.n ? -1 : +d.n; draw(); }, exK: d => { UI.ex.l[d.n].k = d.v; draw(); }, exP: d => { const y = UI.ex.l[d.n], l = y.p || []; y.p = !d.p ? [] : l.includes(d.p) ? l.filter(z => z !== d.p) : [...l, d.p]; draw(); },
  exSave: () => { const m = UI.ex.id, L = UI.ex.l.filter(y => y.on && y.t.trim()); if (L.some(y => y.k === '일정' && !y.d)) return toast('날짜가 없는 일정이 있습니다. 제목을 눌러 날짜를 골라 주세요.');
    const R = L.map(y => y.k === '일정' ? [docOf('evt', y.d), uid(), { t: y.t.trim(), d: y.d, s: y.s || '', e: '', pl: y.pl || '', rep: y.rep || '없음', lv: 'c', mt: m }] : [docOf('task'), uid(), { t: y.t.trim(), due: y.d || '', p: y.p || [], who: y.who || '', s: 0, lv: 'c', rep: '', mt: m, memo: '', from: ymd() }]);
    Store.many(R); UI.ex = null; goBack(); toast(`${R.length}개를 넣었습니다`, () => Store.many(R.map(y => [y[0], y[1], null]))); },
  saveNt: d => { const f = F(); if (!val('t')) return toast('제목을 적어 주세요'); const id = d.id || uid(); put('ntc', id, { t: val('t'), lv: f.lv || 'a', d: f.lv === 'b' ? '' : f.d || '', db: f.db || '', due: f.due || '' });
    const R = val('tasks').split('\n').map(s => s.trim()).filter(Boolean).map(s => { const y = readMeet('할 일: ' + s, ymd())[0]; return [docOf('task'), uid(), { t: y?.t || s, due: y?.d || f.due || '', p: y?.p || [], who: y?.who || '', s: 0, lv: 'c', rep: '', nt: id, memo: '', from: ymd() }]; }); if (R.length) Store.many(R); toast('저장했습니다'); swap('#notice/' + id); },
  ntAdd: d => { if (!val('nt1')) return toast('할 일을 적어 주세요'); const x = one('ntc', d.id); put('task', uid(), { t: val('nt1'), p: F().ntp || [], due: F().ntd ?? x.due ?? '', s: 0, lv: 'c', rep: '', nt: d.id, from: ymd() }); F().nt1 = ''; draw(); },
  ntDown: d => { put('ntc', d.id, { db: ymd() }); toast('내려온 날을 적었습니다', () => put('ntc', d.id, { db: '' })); },
  ntEnd: d => { const x = one('ntc', d.id), n = ntT(d.id).filter(y => !y.s).length; put('ntc', d.id, { end: x.end ? '' : ymd() }); toast(x.end ? '다시 열었습니다' : n ? `공문을 끝냈습니다. 남은 일 ${n}건은 업무에 그대로 있습니다.` : '공문을 끝냈습니다', () => put('ntc', d.id, { end: x.end || '' })); },
  delNt: d => { const x = del('ntc', d.id); nav('org'); toast('공문을 지웠습니다. 할 일은 남아 있습니다.', () => back('ntc', x)); },
  addK: () => { UI.newk = !UI.newk; draw(); $('[data-b=kn]')?.focus(); }, saveK: () => { if (!val('kn')) return toast('이름을 적어 주세요'); const id = uid(); setCfg('att', { l: [...KINDS(), { id, n: val('kn') }] }); V.ak = id; keep(); UI.newk = false; F().kn = ''; draw(); },
  addMem: d => { const l = names(F().mn), have = all('mem').filter(x => x.p === d.p); if (!l.length) return toast('이름을 적어 주세요'); let n = 0; l.forEach(s => { const h = have.find(x => x.n === s); if (!h) { put('mem', uid(), { n: s, p: d.p }); n++; } else if (h.off) { put('mem', h.id, { off: 0 }); n++; } }); F().mn = ''; draw(); toast(n ? `${n}명을 넣었습니다` : '이미 있는 이름입니다. 같은 이름이면 구분되게 적어 주세요.'); }, offMem: d => put('mem', d.id, { off: one('mem', d.id).off ? 0 : 1 }),
  att: d => { const id = d.p + '_' + d.k + '_' + d.d, S = one('att', id), m = S?.m || members(d.p).map(x => x.id); put('att', id, { p: d.p, k: d.k, d: d.d, m: m.includes(d.id) ? m : [...m, d.id], y: { [d.id]: S?.y?.[d.id] ? 0 : 1 } }, d.d); },
  attAll: d => { const id = d.p + '_' + d.k + '_' + d.d, m = [...new Set([...(one('att', id)?.m || []), ...members(d.p).map(x => x.id)])]; put('att', id, { p: d.p, k: d.k, d: d.d, m, y: Object.fromEntries(m.map(x => [x, 1])) }, d.d); }, delAtt: d => { const x = del('att', d.id); toast('이날 출석을 지웠습니다', () => back('att', x)); }, attDay: d => { F().ad = d.d; draw(); $('main').scrollTop = 0; },
  addPl: d => { const l = names(F()['new' + d.k]); if (!l.length) return toast('이름을 적어 주세요'); l.forEach((n, i) => put('place', uid(), { n, k: d.k, no: 100 + places(d.k, 1).length + i })); F()['new' + d.k] = ''; draw(); toast('추가했습니다'); }, hidePl: d => { const x = one('place', d.id); put('place', d.id, { hide: x.hide ? 0 : 1 }); },
  upPl: d => { const x = one('place', d.id), l = places(x.k, 1), i = l.findIndex(p => p.id === d.id); if (i < 1) return; [l[i - 1], l[i]] = [l[i], l[i - 1]]; Store.many(l.map(({ id, doc, ...p }, n) => [doc, id, { ...p, no: n + 1 }])); },
  edPl: d => { const x = one('place', d.id); UI.edpl = d.id; Object.assign(F(), { pn: x.n, pwho: x.who || '', pg: x.g || '', pmemo: x.memo || '' }); draw(); }, savePl: d => { if (!val('pn')) return toast('이름을 적어 주세요'); UI.edpl = ''; put('place', d.id, { n: val('pn'), who: val('pwho'), g: val('pg'), memo: val('pmemo') }); draw(); },
  saveLv: () => { const L = cfg('lv') || {}, o = {}; ['a', 'b', 'c'].forEach(k => { o[k] = (F()['lv' + k] ?? L[k] ?? '').trim(); }); if (!o.a && !o.b && !o.c) return toast('이름을 적어 주세요'); setCfg('lv', o); toast('저장했습니다'); }, addHol: () => { if (!F().hd) return toast('날짜를 골라 주세요'); put('holx', uid(), { d: F().hd, n: val('hn') || '임시공휴일' }); F().hd = F().hn = ''; draw(); }, delHol: d => del('holx', d.id),
  backup: () => { setCfg('bak', { d: ymd() }); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'workapp', version: 1, exported: ymd(), data: Store.all() })], { type: 'application/json' })); a.download = `업무창-백업-${ymd()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); },
  restore: (d, e) => readFile(e, j => { if (j.app !== 'workapp') throw 0; const l = Object.entries(j.data).flatMap(([doc, o]) => Object.entries(o.i || {}).filter(([k, x]) => x && !Store.get(doc).i?.[k]).map(([k, x]) => [doc, k, x])); const n = Store.many(l); toast(n ? `없어진 기록 ${n}개를 되살렸습니다` : '되살릴 것이 없습니다. 모두 그대로 있습니다.'); }),
  seedPaste: () => { const m = val('sl').match(/s=([\w-]+)/); if (!m) return toast('설정 링크를 붙여 넣어 주세요'); seedLink(m[1]); },
  seedFile: (d, e) => readFile(e, j => { if (j.app !== 'workapp') throw 0; UI.seed = j; swap('#seed'); }), seedGo: () => { const nm = !named() && UI.seed.data['cfg-all']?.i?.lv; Store.many(Object.entries(UI.seed.data).flatMap(([doc, o]) => Object.entries(o.i || {}).filter(([, x]) => x).map(([k, x]) => [doc, k, x])), 1); if (nm && !named()) setCfg('lv', nm); UI.seed = null; fix(); swap('#home'); toast('준비됐습니다'); }, blank: () => { Store.many([['cfg-all', 'att', { l: KINDS() }], ['cfg-all', 'go', { d: ymd() }]], 1); swap('#setup'); },
  impLocal: () => { try { impRead(JSON.parse(localStorage.getItem('myday.v1'))); } catch (e) { toast('읽지 못했습니다'); } }, impAcc: async () => { toast('읽고 있습니다'); try { impRead(await Sync.oldApp()); } catch (e) { toast('계정에서 읽지 못했습니다. 잠시 뒤 다시 해 주세요.'); } }, impFile: (d, e) => readFile(e, j => { if (j.app !== '나의 하루') throw 0; impRead(j.data); }), impOn: (d, e) => { UI.imp.on[d.k] = e.checked; }, impNo: () => { UI.imp = null; draw(); }, impGo: () => impDo(),
  sIn: () => cred(Sync.login), sNew: () => cred(Sync.create), sForgot: () => { UI.em = $('#em').value.trim(); if (!UI.em) return toast('이메일을 적어 주세요'); Sync.forgot(UI.em); }, sOut: () => Sync.logout(), sNow: () => Sync.now(), sJoin: () => Sync.join()
};
const cred = async f => { UI.em = $('#em').value.trim(); UI.pw = $('#pw').value; if (!UI.em || !UI.pw) return toast('이메일과 비밀번호를 적어 주세요'); if (await f(UI.em, UI.pw)) { UI.pw = ''; draw(); } };
const readFile = async (e, f) => { const x = e.files[0]; e.value = ''; if (!x) return; try { f(JSON.parse(await x.text())); } catch (er) { toast('이 앱에서 쓰는 파일이 아닙니다'); } };

/* ---------- 나의 하루에서 가져오기: 읽기만 한다. 이미 가져온 것은 다시 넣지 않는다 ---------- */
const nk = s => String(s || '').replace(/\s/g, '').replace(/과$/, '');
function impRead(D) {
  const it = f => Object.keys(D || {}).filter(f).flatMap(k => Object.entries(D[k]?.i || {}).filter(([, x]) => x).map(([id, x]) => ({ ...x, id })));
  const l = { org: it(k => k === 'org').filter(x => x.kind !== '회의'), work: it(k => k === 'work'), reg: it(k => k === 'reg'), meet: it(k => k.startsWith('mtg-')), evt: it(k => k === 'event'), todo: it(k => k === 'todo').filter(x => !x.done) }, have = places(null, 1).map(p => nk(p.n));
  UI.imp = { D, l, wlog: it(k => k === 'wlog'), regd: it(k => k.startsWith('regd-')), mk: l.org.filter(x => !have.includes(nk(x.name))).map(x => x.name), on: { org: 1, work: 1, reg: 1, meet: 1, evt: 0, todo: 0 } }; draw();
}
function impDo() {
  const I = UI.imp, on = I.on, R = [], t = ymd(), pre = 'd_', add1 = (doc, id, x) => R.push([doc, pre + id, x]), map = {};
  places(null, 1).forEach(p => { map[nk(p.n)] = p.id; }); const P = n => n && map[nk(n)] ? [map[nk(n)]] : [];
  if (on.org) I.l.org.forEach((x, i) => { const h = map[nk(x.name)]; if (!h) { map[nk(x.name)] = pre + x.id; add1('place-all', x.id, { n: x.name, k: x.kind === '종목' ? 'spo' : 'div', who: x.who === '공석' ? '' : x.who || '', memo: x.duty || x.memo || '', no: 200 + i }); } else { const p = one('place', h); if (p && (!p.who && x.who && x.who !== '공석' || !p.memo && x.duty)) put('place', h, { who: p.who || (x.who === '공석' ? '' : x.who || ''), memo: p.memo || x.duty || '' }); } });
  if (on.work) { I.l.work.forEach(x => { const s = x.st === '완료' ? 2 : x.st === '점검' ? 1 : 0, d1 = s ? x.done || x.due || x.o || t : ''; add1('task-' + (x.o || x.due || t).slice(0, 4), x.id, { t: x.title, p: P(x.org), who: x.who || '', due: x.due || '', s, d1, d2: s === 2 ? d1 : '', lv: 'c', rep: '', stuck: x.st === '막힘' ? '막힘' : '', memo: [!P(x.org).length && x.org, x.memo].filter(Boolean).join('\n'), from: x.o || t }); }); I.wlog.forEach(x => add1('note-' + x.d.slice(0, 4), x.id, { k: pre + x.w, d: x.d, at: x.ts || 0, x: x.text })); }
  if (on.reg) { I.l.reg.forEach(x => { const rep = { 매주: 'week', 매월: 'mon', 매년: 'year' }[x.rep] || 'mon'; add1('task-' + (x.from || t).slice(0, 4), x.id, { t: x.title, p: P(x.org), rep, ...(rep === 'week' ? { wd: Math.max(0, DOW.indexOf(x.wd)) } : { dom: +x.dom || 31 }), ...(rep === 'year' ? { mon: +x.mon || 12 } : {}), due: '', s: 0, lv: 'c', memo: [!P(x.org).length && x.org, x.memo].filter(Boolean).join('\n'), from: x.from || t }); }); const ids = new Set(I.l.reg.map(x => x.id)); I.regd.forEach(x => { const due = x.id.slice(-10), k = x.id.slice(0, -11); if (ids.has(k)) add1('log-' + due.slice(0, 4), x.id, { k: pre + k, due, s: 1, d1: x.d || due, d2: '' }); }); }
  if (on.meet) I.l.meet.forEach(x => add1('meet-' + x.d.slice(0, 7), x.id, { t: x.title, d: x.d, s: '', pl: '', p: P(x.kind), who: names(x.who).map(n => ({ n, on: 1 })), ag: [['', x.text], ['정한 것', x.dec], ['할 일', x.task]].filter(a => a[1]).map(([t, y]) => ({ t, x: y })) }));
  if (on.evt) I.l.evt.forEach(x => add1('evt-' + x.d.slice(0, 4), x.id, { t: x.title, d: x.d, s: x.s || '', e: '', pl: x.place || '', rep: x.rep || '없음', lv: 'c' }));
  if (on.todo) I.l.todo.forEach(x => add1('task-' + (x.due || t).slice(0, 4), x.id, { t: x.title, p: [], due: x.due || '', s: 0, lv: 'c', rep: '', memo: '', from: t }));
  Store.many(R.filter(([doc, id]) => !(id in (Store.get(doc).i || {})))); const has = (kind, x) => !!one(kind, pre + x.id), K = { work: 'task', reg: 'task', meet: 'meet', evt: 'evt', todo: 'task' };
  I.done = Object.keys(I.l).filter(k => on[k] && I.l[k].length).map(k => [k, I.l[k].length, I.l[k].filter(x => k === 'org' ? map[nk(x.name)] && one('place', map[nk(x.name)]) : has(K[k], x)).length]); draw();
}

/* ---------- 그리기 ---------- */
const NAV = [['home', '홈', '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'], ['org', '업무', '<path d="M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4"/>'], ['cal', '일정', '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>'], ['tour', '대회', '<path d="M7 4h10v5a5 5 0 01-10 0zM12 14v4M8 20h8M7 6H4c0 3 1 4 3 4M17 6h3c0 3-1 4-3 4"/>'], ['meets', '회의', '<path d="M5 3h14v18H5zM8 8h8M8 12h8M8 16h5"/>']];
const ROOT = { home: 'home', org: 'org', place: 'org', all: 'org', task: 'org', notice: 'org', quarter: 'org', setup: 'org', import: 'org', cal: 'cal', tour: 'tour', share: 'tour', papers: 'tour', meets: 'meets', meet: 'meets', pull: 'meets' };
let wait = false;
const typing = () => { const a = document.activeElement; return a && $('#app').contains(a) && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/checkbox|file/.test(a.type))); };
function draw() {
  const a = document.activeElement, m = $('main'), y = m ? m.scrollTop : 0, key = a && $('#app').contains(a) && ['data-b', 'data-m', 'data-n', 'data-k', 'data-x', 'id'].map(k => a.getAttribute(k) != null ? `[${k}="${CSS.escape(a.getAttribute(k))}"]` : '').join(''), at = a?.selectionStart;
  const r = UI.r, need = !Object.keys(Store.all()).length && !['seed', 'setup', 'import'].includes(r), n = need ? 'first' : r;
  $('#app').innerHTML = SC[n](...UI.arg); $('#app').dataset.r = n; const m2 = $('main'); if (m2 && !m2.classList.contains('cols')) { const f = document.createElement('div'); f.className = 'flow'; f.append(...m2.childNodes); m2.append(f); solo(f); if ($('#found')) solo($('#found')); } if (m2) m2.scrollTop = y;
  if (key && typeof key === 'string' && /INPUT|TEXTAREA/.test(a.tagName)) { const e = $('#app').querySelector(a.tagName.toLowerCase() + key); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(at, at); } catch (er) {} } }
  $('#nav').hidden = n === 'first' || n === 'seed'; $('#nav').innerHTML = NAV.map(([h, t, p]) => `<a href="#${h}" ${ROOT[r] === h ? 'aria-current="page"' : ''}><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>${t}</a>`).join('');
  const w = Store.note() || Sync.warn(); $('#warn').hidden = !w; $('#warn').textContent = w; wait = false; document.querySelectorAll('textarea[data-m]').forEach(fit);
}
const solo = f => f.classList.toggle('solo', f.querySelectorAll(':scope>.box').length < 2); // 칸이 하나뿐이면 넓은 화면에서도 한 줄로 채운다
const fit = e => { e.style.height = 'auto'; e.style.height = Math.max(96, e.scrollHeight + 2) + 'px'; };
function fill() { // 화면을 열 때 양식의 처음 값
  const [a, b] = UI.arg; UI.f = {}; UI.pick = ''; UI.edp = UI.edm = UI.newk = false; UI.edpl = '';
  if (UI.r === 'add') { const x = a === 'edit' && one('task', b); UI.f = x ? { t: x.t, p: x.p || [], rep: x.rep || '', wd: x.wd, dom: x.dom, mon: x.mon, due: x.due || '', who: x.who || '', memo: x.memo || '', lv: x.lv || 'c' } : { p: a && one('place', a) ? [a] : [], due: ymd(), lv: 'c' }; }
  if (UI.r === 'tour' && a === 'edit') { const x = one('tour', b); if (x) UI.f = { t: x.t, d: x.d, pl: x.pl, pd: x.pd, lv: x.lv || 'c', sp: x.p }; }
  if (UI.r === 'notice') { const x = a === 'edit' && one('ntc', b); UI.f = x ? { t: x.t, lv: x.lv, d: x.d, db: x.db, due: x.due } : a === 'new' ? { lv: b || 'a', [b === 'b' ? 'db' : 'd']: ymd() } : {}; }
  if (UI.r === 'cal') { if (UI.evf) UI.f = UI.evf; } else UI.evf = UI.evf && UI.r === 'cal' ? UI.evf : null;
}
function route() {
  flushM(); const h = decodeURI(location.hash.slice(1)); if (h.startsWith('s=')) return seedLink(h.slice(2)); const m = $('main'); if (UI.key != null && m) UI.top[UI.key] = m.scrollTop;
  const [r, ...arg] = h.split('/'), n = history.state?.n; if (n == null) { UI.depth = UI.swap ? UI.depth ?? 0 : (UI.depth ?? -1) + 1; history.replaceState({ n: UI.depth }, ''); } else UI.depth = n; const isBack = n != null; UI.swap = false;
  if (r === 'meet' && arg[0] === 'new') { const p = arg[1] && one('place', arg[1]), last = all('meet').filter(x => p ? at(x, p.id) : !(x.p || []).length).sort((a, b) => b.d.localeCompare(a.d))[0], d = new Date(), id = put('meet', uid(), { t: (p ? p.n : lv('c')) + ' 회의', d: ymd(), s: p2(d.getHours()) + ':' + p2(d.getMinutes()), pl: last?.pl || '', p: p ? [p.id] : [], who: (last?.who || []).map(w => ({ n: w.n, on: 0 })), ag: [{ t: '', x: '' }] }); return swap('#meet/' + id); }
  UI.r = SC[r] && r !== 'first' && (r !== 'seed' || UI.seed) ? r : 'home'; UI.arg = arg; UI.key = h || 'home'; if (UI.r !== 'place') UI.sp = 0; if (UI.r === 'all' && !isBack) UI.q = ''; if (UI.r !== 'import') UI.imp = null;
  fill(); draw(); const m2 = $('main'); if (m2) m2.scrollTop = isBack ? UI.top[UI.key] || 0 : 0; scrollTo(0, 0);
}
async function seedLink(s) { // 설정 링크: 주소의 # 뒤는 서버로 보내지지 않는다
  try { const b = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), j = JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).text()); if (j.app !== 'workapp') throw 0; UI.seed = j; swap('#seed'); }
  catch (e) { swap('#home'); toast('설정 링크를 읽지 못했습니다. 설정 파일로 넣어 주세요.'); }
}
let mt, mp = null; // 회의록은 쓰는 대로 저장한다
function flushM() { clearTimeout(mt); if (!mp) return; const { id, l } = mp; mp = null; const x = one('meet', id); if (!x) return; const o = {}, ag = (x.ag || []).map(a => ({ ...a })); l.forEach(([n, k, y]) => { if (n == null) { if (y || (k !== 't' && k !== 'd')) o[k] = y; } else if (ag[n]) { ag[n][k] = y; o.ag = ag; } }); if (Object.keys(o).length) put('meet', id, o); }
let acting = false; const run = (b, e) => { flushM(); acting = true; try { A[b.dataset.a]?.(b.dataset, b, e); } finally { acting = false; } };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || b.tagName === 'SELECT' || (b.tagName === 'INPUT' && b.type === 'file') || (b.tagName === 'INPUT' && b.type === 'checkbox')) return; run(b, e); });
document.addEventListener('change', e => { const b = e.target; if (b.dataset.a) run(b, e); else if (b.dataset.b === 'ad') draw(); });
document.addEventListener('input', e => { const t = e.target, d = t.dataset; if (t.id === 'q') { UI.q = t.value; $('#found').innerHTML = found(v('at', 'task')); solo($('#found')); } else if (d.b) UI.f[d.b] = t.value; else if (d.x != null) UI.ex.l[d.x][d.k] = t.value; else if (d.m) { if (t.tagName === 'TEXTAREA') fit(t); mp ??= { id: d.m, l: [] }; mp.l = mp.l.filter(y => y[0] !== d.n || y[1] !== d.k); mp.l.push([d.n, d.k, t.value]); clearTimeout(mt); mt = setTimeout(flushM, 500); } else if (t.id === 'em') UI.em = t.value; else if (t.id === 'pw') UI.pw = t.value; });
document.addEventListener('toggle', e => { const f = e.target.dataset?.f; if (f && V.f[f] !== e.target.open) { V.f[f] = e.target.open; keep(); } }, true);
document.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.tagName === 'INPUT' && !e.target.dataset.m) { const b = e.target.closest('.mini,.stack,main')?.querySelector('.b1'); if (b && e.target.type !== 'search') { e.preventDefault(); b.click(); } } });
document.addEventListener('focusout', () => setTimeout(() => { if (wait && !typing()) draw(); }, 300));
addEventListener('hashchange', route); addEventListener('pagehide', flushM);
let seen = Date.now(); // 앱을 고친 뒤 다시 열면 새 화면으로 바꾼다
async function fresh() { if (Date.now() - seen < 600000) return; seen = Date.now(); try { const m = (await (await fetch('index.html', { cache: 'no-cache' })).text()).match(/WORK = \{ v: (\d+)/); if (m && +m[1] > WORK.v && !typing() && !['add', 'pull'].includes(UI.r)) location.reload(); } catch (e) {} }
let today = ymd(); document.addEventListener('visibilitychange', () => { if (document.hidden) return flushM(); fresh(); if (today !== ymd()) { today = ymd(); UI.day = today; UI.cal = today.slice(0, 7); if (!typing()) draw(); } });
// 처음 설정으로 넣은 기록을 한 번만 고친다. 로그인한 기기는 계정과 맞춘 뒤에 하고, 사용자가 나중에 바꾼 것은 건드리지 않는다
const FIX = {
  ord1: () => { const a = one('place', 's1'), b = one('place', 's2'); return a && b && (a.no === 7 && b.no === 8 ? [[b, { no: 7 }], [a, { no: 8 }]] : []); }, // 앞의 두 종목 차례
  any1: () => { const l = ['t4', 't5'].map(k => one('task', k)).filter(Boolean); return l.length && l.filter(x => x.rep === 'week').map(x => [x, { rep: 'any' }]); }, // 주마다 하던 두 일을 있을 때만
  ann1: () => { const a = one('task', 't6'), b = one('task', 't9'); return a && b && (a.rep === 'day' && b.rep === 'year' ? [[a, { t: b.t.split(' ')[0] + ' 자료 수집', rep: 'mon', dom: 31 }]] : []); } // 날마다 모으던 자료를 달마다
};
function fix() { const S = Sync.state(); if (S.on && (!S.live || S.wait)) return; for (const k in FIX) { const l = !cfg(k) && FIX[k](); if (l) Store.many([['cfg-all', k, { d: ymd() }], ...l.map(([{ id, doc, ...x }, v]) => [doc, id, { ...x, ...v }])], 2); } } // 2: 처음 설정(1)보다는 나중이고, 사용자가 고친 것보다는 먼저
Store.start(why => { if (!UI.r) return; if (why) fix(); if (!acting && typing()) { wait = true; return; } draw(); });
if (!Sync.state().on && !named() && JSON.stringify(cfg('att')?.l) === JSON.stringify(KINDS0)) Store.weak('cfg-all', 'att'); // 빈 화면으로 시작한 기기의 기본값이 다른 기기의 기록을 덮지 않게
UI.arg = []; fix(); route(); Sync.start();
}
