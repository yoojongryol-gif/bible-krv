// 계정 동기화(설치형 앱 전용). 기록은 언제나 이 기기에 먼저 저장하고, 로그인하면 계정 저장소와 합친다.
// 항목마다 고친 시각을 두어 나중에 고친 쪽이 남는다. 지운 항목은 "지움(null)"으로 남아 다시 살아나지 않는다.
// 저장 자리: users/<내 계정>/items/workapp__<문서 이름>. 나의 하루와 같은 계정을 쓰지만 기록은 따로 둔다.
// 나의 하루의 기록은 '가져오기'를 눌렀을 때 읽기만 하고, 고치거나 지우지 않는다.
const Sync = (() => {
  const CFG = { apiKey: 'AIzaSyA0SBhPmEha0SV5RqR-73HoGLXJgkt-QN4', authDomain: 'my-planner-tongshin2.firebaseapp.com', projectId: 'my-planner-tongshin2', storageBucket: 'my-planner-tongshin2.firebasestorage.app', messagingSenderId: '1094106178290', appId: '1:1094106178290:web:368afab633e695dc86a66b' };
  const EMU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && window.WORK_EMU; // 시험용 서버는 개발 컴퓨터에서만
  const META = 'workapp.sync', BEFORE = 'workapp.before', K = 'workapp', MAX = 1000000;
  let M = null, app, auth, db, loading = null, user = null, unsub = null, live = false, tick = null, wait = null, hid = 0, lp = false, gen = 0, bad = 0;
  let lost = '', R = {}, sending = false, again = false, big = '', S = { err: '', msg: '', busy: false, other: false };
  let meta = {}; try { meta = JSON.parse(localStorage.getItem(META)) || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem(META, JSON.stringify(meta)); } catch (e) {} };
  const show = o => { Object.assign(S, o); Store.ping(); };
  const limit = (p, ms) => Promise.race([p, new Promise((_, n) => setTimeout(() => n({ code: 'timeout' }), ms))]);
  const TXT = {
    'auth/invalid-credential': '이메일이나 비밀번호가 맞지 않습니다.', 'auth/invalid-login-credentials': '이메일이나 비밀번호가 맞지 않습니다.', 'auth/wrong-password': '비밀번호가 맞지 않습니다.', 'auth/user-not-found': '이 이메일로 만든 계정이 없습니다.',
    'auth/email-already-in-use': '이미 있는 계정입니다. 로그인을 눌러 주세요.', 'auth/weak-password': '비밀번호는 6자 이상이어야 합니다.', 'auth/invalid-email': '이메일 주소를 확인해 주세요.', 'auth/missing-password': '비밀번호를 적어 주세요.', 'auth/missing-email': '이메일을 적어 주세요.',
    'auth/network-request-failed': '인터넷에 연결되지 않았습니다.', 'auth/too-many-requests': '여러 번 시도해 잠시 막혔습니다. 몇 분 뒤 다시 해 주세요.', 'auth/user-disabled': '사용이 중지된 계정입니다.', 'auth/operation-not-allowed': '이메일 로그인이 꺼져 있습니다.',
    'permission-denied': '계정 저장소가 저장을 허락하지 않았습니다.', unauthenticated: '로그인이 풀렸습니다. 다시 로그인해 주세요.', unavailable: '계정 저장소에 연결하지 못했습니다.', timeout: '계정 저장소가 답하지 않습니다.', 'resource-exhausted': '오늘 쓸 수 있는 저장 횟수를 넘었습니다. 내일 다시 됩니다.', load: '로그인 기능을 불러오지 못했습니다. 인터넷 연결을 확인해 주세요.', full: '저장 공간이 모자라 합치기 전 기록을 남겨 두지 못했습니다. 백업 파일을 저장한 뒤 안 쓰는 기록을 정리해 주세요.'
  };
  const code = e => String((e && e.code) || (e && e.name) || 'unknown').replace(/^firestore\//, '');
  const text = e => (TXT[code(e)] || '계정 저장소와 맞추지 못했습니다.') + ` (${code(e)})`;
  const hard = e => /permission-denied|unauthenticated|resource-exhausted/.test(code(e));

  function openDb() {
    db = M.initializeFirestore(app, { localCache: M.memoryLocalCache(), ...(lp ? { experimentalForceLongPolling: true } : { experimentalAutoDetectLongPolling: true }) });
    if (EMU) M.connectFirestoreEmulator(db, '127.0.0.1', 8085);
  }
  async function load() {
    return loading ??= (async () => {
      const l = await Promise.all(['app', 'auth', 'firestore'].map(n => import(`../day/fb/10.12.2/firebase-${n}.js`)));
      M = Object.assign({}, ...l); app = M.initializeApp(EMU ? { ...CFG, projectId: 'demo-work' } : CFG, 'workapp'); // 이름을 따로 주어 나의 하루의 로그인과 섞이지 않게 한다
      auth = M.initializeAuth(app, { persistence: [M.indexedDBLocalPersistence, M.browserLocalPersistence] });
      if (EMU) M.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      auth.languageCode = 'ko'; openDb();
      M.onAuthStateChanged(auth, u => { u ? enter(u) : leave(); });
    })().catch(e => { loading = null; throw M ? e : { code: 'load' }; });
  }
  function enter(u) {
    user = u;
    if (meta.uid && meta.uid !== u.uid) return show({ other: true, err: '', msg: '' }); // 다른 계정이면 묻고 나서 합친다
    if (!meta.uid) { // 처음 합치기 전에 이 기기 기록을 그대로 한 벌 남긴다
      try { if (Object.keys(Store.all()).length) localStorage.setItem(BEFORE, JSON.stringify({ app: 'workapp', version: 1, exported: new Date().toISOString().slice(0, 10), data: Store.all() })); } catch (e) { M.signOut(auth); return show({ err: text({ code: 'full' }) }); }
    }
    meta = { ...meta, uid: u.uid, on: true }; save(); show({ other: false, err: '', msg: '' }); listen();
  }
  function stop() { gen++; unsub?.(); unsub = null; live = false; clearTimeout(tick); clearTimeout(wait); }
  function leave() { const was = meta.on && user === null; user = null; stop(); R = {}; show({ other: false, ...(was ? { err: text({ code: 'unauthenticated' }) } : {}) }); }
  const docId = id => K + '__' + encodeURIComponent(id);

  // 문서 하나를 받은 내용과 합친다. 돌려주는 값은 합친 뒤의 글
  function take(id, v) { let o; try { o = JSON.parse(v); } catch (e) { lost = id; return false; } if (lost === id) lost = ''; return Store.mix(id, o); }
  function listen() {
    if (!user || S.other) return; stop(); const g = gen; R = {};
    wait = setTimeout(() => { if (g === gen && !live) fail({ code: 'timeout' }); }, 15000);
    try {
      unsub = M.onSnapshot(M.query(M.collection(db, 'users', user.uid, 'items'), M.where('k', '==', K)), { includeMetadataChanges: true }, s => {
        if (g !== gen) return; let ch = false;
        s.docs.forEach(d => { const x = d.data(); if (typeof x.v !== 'string' || typeof x.id !== 'string' || R[x.id] === x.v) return; R[x.id] = x.v; if (take(x.id, x.v)) ch = true; });
        if (ch) Store.keepMix();
        if (!s.metadata.fromCache && !live) { live = true; bad = 0; clearTimeout(wait); if (S.err) S.err = ''; }
        if (live) { done(); push(); }
      }, e => { if (g === gen) fail(e); });
    } catch (e) { fail(e); }
  }
  function done() { meta.at = Date.now(); save(); show({}); }
  function fail(e) { // 기록은 기기에 있으니 잠시 뒤 다시 잇는다
    stop(); const off = navigator.onLine === false; show({ err: off || (!bad && !hard(e)) ? '' : text(e), msg: '' }); // 앱을 내렸다 올리면 연결이 한 번 끊기곤 하니 첫 번은 조용히 다시 잇는다
    if (/timeout|unavailable/.test(code(e)) && !off) lp = !lp;
    if (!hard(e)) renew(); const g = gen; tick = setTimeout(() => { if (g === gen) listen(); }, hard(e) ? 600000 : bad++ ? 60000 : 2000);
  }
  function renew() { const old = db; try { M.terminate(old).then(() => {}, () => {}); openDb(); } catch (e) {} }
  let pt = null; const later = () => { clearTimeout(pt); pt = setTimeout(push, 1200); };
  async function push() {
    if (!live) return; if (sending) { again = true; return; } sending = true; again = false; clearTimeout(pt); big = '';
    const g = gen, uidNow = user.uid;
    try {
      for (const id of Object.keys(Store.all())) {
        if (g !== gen) break;
        const now = Store.pack(id); if (!now || now === R[id]) continue;
        if (new Blob([now]).size > MAX) { big = id; continue; }
        let mixed = false; const ref = M.doc(db, 'users', uidNow, 'items', docId(id));
        // 서버의 지금 내용을 읽어 합친 다음 쓴다. 다른 기기가 막 넣은 기록을 덮어쓰지 않는다
        const v = await limit(M.runTransaction(db, async t => {
          const s = await t.get(ref), x = s.exists() ? s.data() : null; if (g !== gen) throw { code: 'moved' };
          if (x && typeof x.v === 'string' && take(id, x.v)) mixed = true;
          const w = Store.pack(id); if (!x || x.v !== w) t.set(ref, { k: K, id, v: w, u: Date.now(), del: false, dv: K }); return w;
        }), 20000);
        if (mixed) Store.keepMix(); if (g !== gen) break; R[id] = v; done();
      }
      if (g === gen && big) show({ err: '기록이 너무 많아 일부를 계정에 올리지 못했습니다. 이 기기에는 그대로 있습니다. (' + big + ')' });
    } catch (e) { if (g === gen) fail(e); }
    sending = false; if (again) push(); else show({});
  }
  async function act(msg, f) {
    if (S.busy) return; S.busy = true; show({ msg, err: '' });
    try { if (navigator.onLine === false) throw { code: 'auth/network-request-failed' }; await load(); const ok = await f(); S.busy = false; show({ msg: ok || '' }); return true; }
    catch (e) { S.busy = false; show({ msg: '', err: text(e) }); return false; }
  }
  const count = () => Object.entries(R).reduce((n, [id, v]) => { if (id.startsWith('cfg-')) return n; try { return n + JSON.parse(v).filter(x => x[2]).length; } catch (e) { return n; } }, 0); // 계정에 실제로 있는 기록 수
  const waiting = () => live && Object.keys(Store.all()).some(id => { const p = Store.pack(id); return p && p !== R[id]; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { hid = Date.now(); if (live) push(); } else if (user && !S.other && (!live || Date.now() - hid > 30000)) listen(); });
  addEventListener('online', () => { if (user && !S.other) { S.err = ''; listen(); } }); addEventListener('offline', () => show({}));
  return {
    start() { if (meta.on) load().catch(e => { show({ err: navigator.onLine === false ? '' : text(e) }); setTimeout(() => Sync.start(), 60000); }); },
    login: (em, pw) => act('로그인하고 있습니다.', async () => { await M.signInWithEmailAndPassword(auth, em, pw); }),
    create: (em, pw) => act('계정을 만들고 있습니다.', async () => { await M.createUserWithEmailAndPassword(auth, em, pw); }),
    forgot: em => act('메일을 보내고 있습니다.', async () => { await M.sendPasswordResetEmail(auth, em); return '비밀번호를 다시 정하는 메일을 보냈습니다. 안 보이면 스팸함도 확인해 주세요.'; }),
    logout: () => act('로그아웃하고 있습니다.', async () => { meta.on = false; save(); stop(); await M.signOut(auth); return '로그아웃했습니다. 이 기기의 기록은 그대로 있습니다.'; }),
    join: () => { const u = user; meta = {}; enter(u); }, // 다른 계정에도 이 기기 기록을 합치기
    now: () => { if (user && !S.other) { S.err = ''; listen(); } else Sync.start(); },
    edit: () => { if (live) later(); },
    before: () => localStorage.getItem(BEFORE),
    state: () => ({ ...S, err: S.err || (lost ? '계정의 기록 일부를 읽지 못했습니다. (' + lost + ')' : ''), on: !!meta.on, email: user?.email || '', user: !!user, live, n: live ? count() : 0, at: meta.at || 0, wait: sending || waiting(), off: navigator.onLine === false }),
    // 나의 하루의 기록을 읽기만 한다. { 문서: 내용 }
    async oldApp() {
      await load(); if (!user) throw { code: 'unauthenticated' };
      const s = await limit(M.getDocs(M.query(M.collection(db, 'users', user.uid, 'items'), M.where('k', '==', 'myday'))), 20000), out = {};
      s.docs.forEach(d => { const x = d.data(); let l; try { l = JSON.parse(x.v); } catch (e) { return; } const o = out[x.id] = {};
        l.forEach(([p, , v]) => { const ks = p.split('\n'); if (ks.includes('__proto__')) return; let y = o; ks.slice(0, -1).forEach(k => { y = y[k] ??= {}; }); y[ks.at(-1)] = v; }); });
      return out;
    },
    warn: () => meta.on && /permission-denied|unauthenticated|resource-exhausted|너무 많아/.test(S.err) ? '계정 동기화가 멈췄습니다. 설정에서 확인해 주세요. 기록은 이 기기에 저장되고 있습니다.' : ''
  };
})();
