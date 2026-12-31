// 행사 서류의 서식. 어떤 행사에도 쓰는 일반 항목만 있고, 적은 내용은 모두 사용자의 기록(form-행사)에 저장한다.
// 칸(f): [이름, 표시, 여러 줄 여부, 자동으로 채우는 값]  표(c): 머리글, r: 처음 줄, sum: 더하는 칸, auto: 기록에서 가져온 줄
const won = s => { const t = String(s || '').replace(/[,\s]/g, ''), m = t.match(/(\d+(?:\.\d+)?)(억|만|천)?/); return m ? Math.round(+m[1] * ({ 억: 1e8, 만: 1e4, 천: 1e3 }[m[2]] || 1)) : 0; };
const num = n => n.toLocaleString('ko-KR'), rows0 = (...l) => () => l.map(t => [t, '', '']);
const formOf = (ev, k) => one('form', ev + '-' + k)?.v || {};
const ready = x => { const T = evT(x.id), L = T.length ? T : (cfg('tpl')?.w || []).map(y => ({ ...y, p: y.p ? [y.p] : [] })), o = y => y.off ?? -999; return [...L].sort((a, b) => o(a) - o(b)).map(y => [y.off == null && y.due ? md(y.due) : offT(y.off) + (x.d && y.off != null ? ` (${md(tDue(x, y.off))})` : ''), y.t, (y.p || []).map(pn).join(', ')]); };
const BASE = [['t', '행사명', 0, x => x.t], ['dt', '일시', 0, x => x.d ? x.d.slice(0, 4) + '년 ' + md(x.d) + ' ' + dw(x.d) + '요일' + (x.e > x.d ? ` ~ ${md(x.e)} ${dw(x.e)}요일` : '') + (x.s ? ' ' + hms(x) : '') : ''], ['pl', '장소', 0, x => x.pl || '']];
const FORM = {
  plan: { n: '기획안', s: [
    { h: '개요', f: [...BASE, ['aim', '목적', 1], ['who', '참가 대상과 인원'], ['host', '주최·주관·후원', 0, x => x.h ? '주관: ' + pn(x.h) : ''], ['fee', '참가비'], ['by', '작성 부서'], ['bd', '작성일']] },
    { h: '진행 방식', f: [['how', '진행 방식 (경기가 있으면 팀 수, 경기 방식, 경기 시간, 순위 결정)', 1], ['rule', '참가 자격과 규정', 1]] },
    { h: '당일 시간표', k: 'tm', c: ['시간', '내용', '담당'], r: () => ['집결과 설치', '접수', '개회', '본 행사', '시상과 폐회', '철수와 정리'].map(t => ['', t, '']) },
    { h: '운영 인력', k: 'st', c: ['역할', '인원', '담당'], r: rows0('총괄', '진행·심판', '기록', '의료·안전', '접수·물품', '주차·정리', '촬영·사회'), sum: { 1: '명' } },
    { h: '안전과 보험', f: [['sf', '안전 책임자'], ['in1', '주최자 배상책임 보험'], ['in2', '참가자 부상 치료비 보장'], ['md', '의료진과 구급차'], ['er', '가까운 응급실, 자동심장충격기 위치'], ['wx', '연기·중단 기준과 결정하는 사람', 1]] },
    { h: '배치와 물품', k: 'lay', c: ['위치', '물품과 수량', '담당'], r: rows0('본부', '의료', '음향', '시상', '참가자 대기') },
    { h: '예산', k: 'bud', c: ['항목', '산출 기준', '금액'], r: rows0('대관', '심판·강사', '시상', '현수막·인쇄', '물품', '보험', '의료', '물·음료', '식대', '장비 대여', '예비비'), sum: { 2: '원' }, f: [['inc', '수입 (참가비, 지원)']], calc: 1 },
    { h: '준비 일정', k: 'rd', c: ['기한', '업무', '담당'], r: ready, auto: 1 },
    { h: '결재 요청', f: [['ask', '승인받을 사항', 1]] }] },
  res: { n: '결과 보고서', s: [
    { h: '기본 사항', f: [...BASE, ['by', '담당 부서', 0, x => formOf(x.id, 'plan').by || ''], ['cost', '소요 경비'], ['cnt', '참석 인원 (구분별 인원만)', 1]] },
    { h: '취지와 목적', f: [['aim', '목적', 1, x => formOf(x.id, 'plan').aim || '']] },
    { h: '행사 내용', f: [['how', '진행 내용', 1]] },
    { h: '결과와 시상', k: 'win', c: ['구분', '팀·이름', '시상'], r: rows0('1위', '2위', '3위'), f: [['fb', '참가자 반응', 1], ['pr', '홍보', 1]] },
    { h: '종합평가', f: [['good', '잘된 점', 1], ['fix', '개선할 점', 1]] },
    { h: '정산', k: 'bud', c: ['항목', '계획', '실제'], r: x => (formOf(x.id, 'plan').bud || FORM.plan.s[6].r()).map(y => [y[0], y[2], '']), sum: { 1: '원', 2: '원' } },
    { h: '안전과 사고', f: [['acc', '사고와 조치 (없으면 없음)', 1]] },
    { h: '보고', f: [['rd', '보고일'], ['rp', '보고자']] }] }
};
const TBL = (h, c, r, o = {}) => ({ s: [{ h: '개요', f: BASE }, { h, k: 'l', c, r: r || (() => []), ...o }, { h: '비고', f: [['memo', '비고', 1]] }] });
const KIND = [ // 서류명으로 서식을 고른다. 위에서부터 먼저 맞는 것
  [/기획안|계획 ?보고/, 'plan'], [/결과 ?보고|정산/, 'res'],
  [/분장/, TBL('업무 분장', ['업무', '담당', '마감'], x => evT(x.id).map(y => [y.t, (y.p || []).map(pn).join(', '), y.due ? md(y.due) : '']), { auto: 1 })],
  [/명단|신청서|초청/, TBL('명단', ['소속', '이름', '비고'], () => [])],
  [/배정/, TBL('배정', ['시간', '배정 인원', '장소'], () => [])],
  [/시간표|대진|결과|기록지/, TBL('시간표와 결과', ['시간', '내용', '결과'], () => [])],
  [/배치/, TBL('배치', ['위치', '물품과 수량', '담당'], x => formOf(x.id, 'plan').lay || FORM.plan.s[5].r())],
  [/연락망/, TBL('연락망', ['역할', '이름', '연락처'], rows0('총괄', '안전', '의료', '시설'))],
  [/구입|구매|청구|예산/, TBL('내역', ['품목', '수량과 단가', '금액'], () => [], { sum: { 2: '원' } })],
  [/사고|안전/, TBL('사고 기록', ['시간과 장소', '상황', '조치'], () => [])],
  [/촬영/, TBL('촬영 계획', ['시간', '촬영 내용', '담당'], () => [])],
  [/요강|공지|안내/, { s: [{ h: '안내', f: [...BASE, ['who', '참가 대상', 0, x => formOf(x.id, 'plan').who || ''], ['fee', '참가비', 0, x => formOf(x.id, 'plan').fee || ''], ['how', '신청 방법과 마감', 1], ['rule', '참가 자격과 규정', 1, x => formOf(x.id, 'plan').rule || ''], ['ask', '문의']] }] }],
  [/./, TBL('내용', ['항목', '내용', '담당'], () => [])]
];
// 서류 하나를 여는 데 필요한 것: 저장하는 이름(기획안과 결과 보고는 행사마다 하나), 제목, 서식
function formAt(x, k) {
  const y = one('pap', k), n = FORM[k] ? k : KIND.find(([r]) => r.test(y?.t || ''))?.[1]; if (!n) return null;
  const id = typeof n === 'string' ? n : k, F = FORM[id] || n;
  return { key: x.id + '-' + id, n: /계획 ?보고/.test(y?.t) ? '행사 계획 보고서' : F.n || y.t, s: F.s, y };
}
const pad = r => { const l = r.map(y => [...y]); while (l.length < 3) l.push(['', '', '']); return l; };
const fval = (x, v, f) => v[f[0]] ?? f[3]?.(x) ?? '', frows = (x, v, s) => v[s.k] || pad(s.r(x));
const fsum = (s, R) => Object.entries(s.sum || {}).map(([j, u]) => [j, R.reduce((a, r) => a + won(r[j]), 0), u]);
const fcalc = (s, v, R) => { const n = fsum(s, R).filter(y => y[1]); if (!n.length) return ''; if (s.calc) { const a = n[0][1], b = won(v.inc); return `지출 ${num(a)}원` + (b ? ` · 수입 ${num(b)}원 · ${a > b ? `부족 ${num(a - b)}원` : `남음 ${num(b - a)}원`}` : ''); } return n.map(y => (n.length > 1 || s.c.length > 2 && s.sum[1] && s.sum[2] ? s.c[y[0]] + ' ' : '합계 ') + num(y[1]) + y[2]).join(' · '); };
// 인쇄와 복사에 넣는 것: 적은 칸과, 고친 표나 기록에서 온 표. 아무것도 적지 않았으면 빈 서식 전체
function formOut(x, F, v) {
  const bare = !Object.keys(v).length;
  return F.s.map(s => ({ h: s.h, f: (s.f || []).map(f => [f[1].replace(/ \(.*\)$/, ''), fval(x, v, f)]).filter(y => bare || String(y[1]).trim()), c: s.c, r: s.k && (bare || v[s.k] || s.auto) ? frows(x, v, s).filter(r => bare || r.some(t => String(t).trim())) : [], n: s.k ? fcalc(s, v, frows(x, v, s)) : '' })).filter(s => s.f.length || s.r.length);
}
const formTxt = (t, O) => t + '\n' + O.map((s, i) => `\n${i + 1}. ${s.h}\n` + [...(s.r.length ? [s.c.join(' / '), ...s.r.map(r => '- ' + r.filter(y => String(y).trim()).join(' / '))] : []), ...s.f.map(y => `${y[0]}: ${y[1]}`), s.r.length && s.n].filter(Boolean).join('\n')).join('\n');
const formHtml = (t, O) => { const c = 'border:1px solid #777;padding:6px 8px;text-align:left;vertical-align:top', e = y => esc(y).replace(/\n/g, '<br>') || '&nbsp;', tb = b => `<table style="border-collapse:collapse;width:100%">${b}</table>`;
  return `<h1>${esc(t)}</h1>` + O.map((s, i) => `<h2>${i + 1}. ${esc(s.h)}</h2>` + (s.r.length ? tb(`<tr>${s.c.map(y => `<th style="${c};background:#eee">${y}</th>`).join('')}</tr>` + s.r.map(r => `<tr>${r.map(y => `<td style="${c}">${e(y)}</td>`).join('')}</tr>`).join('')) + (s.n ? `<p>${s.n}</p>` : '') : '') + (s.f.length ? tb(s.f.map(y => `<tr><th style="${c};width:28%;background:#f4f4f4">${esc(y[0])}</th><td style="${c}">${e(y[1])}</td></tr>`).join('')) : '')).join(''); };
