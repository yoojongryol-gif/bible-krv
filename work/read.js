// 회의 글에서 일정, 업무, 결정을 찾는다. 기기 안에서 규칙으로만 읽고, 사용자가 확인한 것만 넣는다
const ROLE = '(?:부장|차장|과장|팀장|총무|서기|회계|감독|코치|회장|단장|위원장|위원|간사|대리|선생님?|님)';
function readMeet(text, base) {
  const out = [], names = places().map(x => [x.id, x.n, x.k]).sort((a, b) => b[1].length - a[1].length);
  const done = /(예약|준비|확인|점검|연락|제출|작성|보고|정리|섭외|구매|구입|신청|공지|전달|취합|마련|파악|발송|배포|모집|안내|등록|결제|답사|쓰기|받기|내기|잡기|하기|할\s*것|해야\s*함|해야\s*한다|요망|바람|부탁|해\s*주세요|합시다)[\s.!)]*$/;
  const HEAD = /^[^가-힣\w]*(?:\d+[.)]\s*)?(할\s*일|해야\s*할\s*일|업무|업무\s*지시|지시\s*사항|지시|조치\s*사항|과제|숙제|결정\s*사항|결정한\s*것|결정|의결\s*사항|일정|다음\s*일정)\s*(?:[:：]\s*(.*))?$/;
  const clean = s => s.replace(/^[\s\-–—•·●○■□▶*✔✓☑,.]+|^\d{1,2}[.)]\s+/g, '').replace(/[\s,.;]+$/, '').trim();
  const soft = s => clean(s.replace(/\s*(?:하|쓰|받|내|잡|열|맡|정하|만들|보내|올리)?기로\s*(?:함|했음|했다|했습니다|하였음|결정함?)[\s.]*$/, m => /^\s*하기로/.test(m) ? '' : m.replace(/기로[\s\S]*$/, '기')).replace(/(?:을|를)$/, ''));
  const readDay = s => { try { return readEvents(s, base, base).filter(x => !x.no && x.title !== '제목 없는 일정')[0] || null; } catch (e) { return null; } };
  function add1(s, mode) {
    s = clean(s); if (s.length < 2) return; const e = readDay(s), by = /(까지|마감|기한)/.test(s), pl = names.find(n => s.includes(n[1])); let who = '', t = s, w;
    if (w = t.match(/\(?\s*담당(?:자)?\s*[:：]?\s*([가-힣]{1,4}(?:\s?[가-힣]{1,4})?)\s*\)?/)) { who = w[1].trim(); t = t.replace(w[0], ' '); }
    else if (w = t.match(new RegExp('(^|[\\s,(])([가-힣]{1,4}\\s?' + ROLE + ')(이|가|은|는|께서|에게|께|\\s*[:：])\\s*'))) { who = w[2]; t = t.replace(w[0], ' '); }
    else if (pl && (w = t.match(new RegExp(pl[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(이|가|은|는|에서|\\s*[:：])\\s*')))) t = t.replace(w[0], ' ');
    const will = /기로\s*(함|했|하였|결정)/.test(s), isTask = mode === 'task' || who || (done.test(s) && !(e && e.s)) || (by && !(e && e.s)) || (will && !e);
    if (e && mode !== 'task' && !(isTask && (by || !e.s))) return void out.push({ k: '일정', t: soft(e.title).replace(/(?:은|는)$/, '') || e.title, d: e.d, s: e.s, e: e.e, pl: e.place, rep: e.rep, p: pl ? [pl[0]] : [] });
    if (!isTask) return; if (e) { const r = readDay(t), z = r && r.place ? t.indexOf(r.place) : -1; if (r) t = z > 0 && done.test(s) ? r.title + ' ' + (/장소\s*$/.test(t.slice(0, z)) ? '장소 ' : '') + r.place : r.title; } // '장소 예약'처럼 할 일인데 장소로 읽힌 말은 제목에 되돌린다
    t = soft(t.replace(/\s*(까지|마감)(?![가-힣])/g, ' ').replace(/\s+/g, ' ')) || s;
    if (pl && pl[2] === 'div' && t.startsWith(pl[1] + ' ') && t.length > pl[1].length + 3) t = t.slice(pl[1].length + 1); // 맡는 곳으로 따로 적으니 제목에서는 뺀다
    out.push({ k: '업무', t, d: e ? e.d : '', who, p: pl ? [pl[0]] : [] });
  }
  const split = s => { // 쉼표나 마침표로 이어진 말을 나누되, 날짜만 있는 토막은 뒤와 붙인다
    const p = s.split(/(?<=[^\d]),\s*|;\s*|(?<=[가-힣)]\.)\s+/), r = []; let hold = '';
    p.forEach((x, i) => { const y = hold + x, bare = i < p.length - 1 && !readDay(y) && /\d/.test(y) && !/[가-힣]{3,}/.test(y.replace(/오전|오후|저녁|아침|요일/g, '')); hold = bare ? y + ' ' : ''; if (!bare) r.push(y); }); return r;
  };
  for (const par of text.replace(/\r/g, '').split(/\n\s*\n/)) {
    let mode = ''; const L = par.split('\n').map(s => s.trim()).filter(Boolean);
    if (L.some(s => /^[^가-힣\w]*(일\s*시|날\s*짜|일\s*자)\s*[:：]/.test(s))) { try { readEvents(par, base, base).filter(x => !x.no).forEach(x => out.push({ k: '일정', t: x.title, d: x.d, s: x.s, e: x.e, pl: x.place, rep: x.rep, p: [] })); } catch (e) {} continue; }
    for (const s of L) {
      const h = s.match(HEAD); if (h) { mode = /결정|의결/.test(h[1]) ? 'dec' : /일정/.test(h[1]) ? 'ev' : 'task'; if (!h[2]) continue; }
      const v = h ? h[2] : s; (mode === 'task' ? v.split(/;\s*/) : split(v)).forEach(x => add1(x, mode)); if (h && h[2]) mode = '';
    }
  }
  const seen = new Set();
  return out.filter(x => x.t && !seen.has(x.k + x.t) && seen.add(x.k + x.t)).slice(0, 60).map(x => {
    const dup = x.k === '일정' ? all('evt').some(y => y.t === x.t && y.d === x.d) : all('task').some(y => y.t === x.t && (y.due || '') === x.d);
    return { s: '', e: '', pl: '', rep: '없음', who: '', ...x, dup, on: !dup };
  });
}
