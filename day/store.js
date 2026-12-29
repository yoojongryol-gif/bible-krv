// 저장소: 계정(db)에 저장하고, 계정에 닿지 못하면 이 기기(localStorage)에 저장한다.
// 문서 하나하나는 "바뀐 부분만" 합쳐 저장하고, 지운 항목은 null 로 남긴다.
// 계정에 아직 올라가지 않은 변경은 'myday.v1.out' 에 남겨 두었다가, 계정이 연결되면 올린다.
// 계정 연결 전부터 이 기기에 있던 기록은 처음 연결될 때 한 번, 계정에 없는 부분만 채워 넣는다.
// 계정에 이미 있는 값은 덮어쓰지 않고, 옮기기 전 기록은 'myday.v1.backup' 에 그대로 남긴다.
// 계정은 두 가지: claude.ai 에서 열면 Claude 계정(db), 홈 화면 앱(window.PWA)에서는 Firebase 이메일 로그인
// (마이플래너·하루기록과 같은 프로젝트, 경로 users/{uid}/myday/{문서})
const Store = (() => {
  const LS = 'myday.v1', OUT = LS + '.out', BK = LS + '.backup', MV = LS + '.moved', FBK = LS + '.fb';
  let docs = {}, remote = new Set(), pend = {}, busy = {}, col = null, out = {}, unsub = null, timer = 0;
  let mode = 'loading', note = '', warn = '', onChange = () => {}, mirrorT = 0, synced = false, movedNow = 0;
  const inflight = {};
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const clone = x => JSON.parse(JSON.stringify(x));
  function merge(a, b) {
    const o = isObj(a) ? { ...a } : {};
    for (const k in b) o[k] = isObj(b[k]) ? merge(o[k], b[k]) : b[k];
    return o;
  }
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  // 있는 값은 그대로 두고, 없는 칸만 채우는 조각. 채울 것이 없으면 undefined
  function fill(have, add) {
    if (!isObj(add)) return undefined;
    const o = {}; let any = false;
    for (const k in add) {
      const a = add[k], h = isObj(have) ? have[k] : undefined;
      if (h === undefined) { if (a !== null && a !== undefined) { o[k] = clone(a); any = true; } }
      else if (isObj(h) && isObj(a)) { const sub = fill(h, a); if (sub) { o[k] = sub; any = true; } }
    }
    return any ? o : undefined;
  }
  function saveLocal() {
    warn = lsSet(LS, docs) ? '' : '이 기기에 저장하지 못했습니다. 저장 공간을 확인해 주세요.';
  }
  // 계정에 연결된 동안에는 이 기기에도 사본을 둔다. 다음에 계정에 닿지 못해도 최근 기록이 보이게
  function mirror() { if (!synced) return; clearTimeout(mirrorT); mirrorT = setTimeout(() => lsSet(LS, docs), 800); }
  const hasClaude = () => !!(window.claude && window.claude.use);
  const canCloud = () => hasClaude() || !!(window.PWA && lsGet(FBK));
  function addOut(id, p) { if (!canCloud()) return; out[id] = merge(out[id], p); lsSet(OUT, out); }
  function clearOut(id) { if (id in out) { delete out[id]; lsSet(OUT, out); } }
  async function flush(id) {
    if (busy[id] || !pend[id] || mode !== 'cloud') return;
    busy[id] = true;
    const p = pend[id]; pend[id] = null;
    inflight[id] = p;
    try {
      const ref = col.doc(id);
      if (remote.has(id)) await ref.update(clone(p)); else await ref.set(clone(docs[id]));
      remote.add(id); inflight[id] = null; note = '';
    } catch (e) {
      inflight[id] = null;
      pend[id] = merge(p, pend[id] || {});
      const c = e && e.code, full = c === 'quota_exceeded' || c === 'resource-exhausted', dead = /^(revoked|not_granted|permission-denied|unauthenticated)$/.test(c || '');
      note = full ? '저장 공간이 가득 찼습니다. 오래된 기록을 정리해 주세요.'
        : dead ? deadText(c) : '저장하지 못한 기록이 있습니다. 잠시 뒤 다시 시도합니다.';
      if (dead) { mode = 'dead'; saveLocal(); }
      if (e && e.code === 'invalid_argument') remote.has(id) ? remote.delete(id) : remote.add(id);
      if (!full && !dead) setTimeout(() => flush(id), 4000 + Math.random() * 3000);
      busy[id] = false; onChange(); return;
    }
    busy[id] = false;
    if (pend[id]) flush(id); else clearOut(id);
    onChange('status');
  }
  function patch(id, p) {
    docs = { ...docs, [id]: merge(docs[id], p) };
    addOut(id, p);
    if (mode === 'cloud') { pend[id] = merge(pend[id] || {}, p); flush(id); mirror(); }
    else if (mode === 'loading') pend[id] = merge(pend[id] || {}, p);
    else saveLocal();
    onChange();
  }
  // 다른 곳에서 가져온 기록: 이미 있는 값은 두고 빠진 것만 더한다
  function add(id, d) { const f = fill(docs[id], d); if (f) patch(id, f); return !!f; }
  const deadText = c => c === 'permission-denied' ? '동기화 서버 규칙이 나의 하루를 아직 허용하지 않습니다. 기록은 이 기기에 남겨 두고, 규칙이 열리면 올립니다.'
    : '계정 저장 연결이 끊겼습니다. 이 기기에 남겨 두었다가 다음에 열 때 올립니다.';
  function goLocal(why) {
    mode = 'local'; note = why;
    const base = lsGet(LS);
    docs = merge(merge(isObj(base) ? base : {}, out), docs);
    saveLocal();
    onChange();
  }
  // 계정이 처음 확실히 응답했을 때: 이 기기에만 있던 기록을 채워 넣고, 올리지 못한 변경을 올린다
  function connect(cloud) {
    if (!lsGet(MV)) {
      let n = 0;
      const legacy = lsGet(LS);
      if (isObj(legacy) && Object.keys(legacy).length) lsSet(BK, { at: new Date().toISOString(), data: legacy });
      if (isObj(legacy)) for (const id in legacy) {
        const f = fill(cloud[id], legacy[id]);
        if (f) { out[id] = merge(f, out[id] || {}); n++; }
      }
      lsSet(OUT, out);
      lsSet(MV, { at: new Date().toISOString(), n });
      movedNow = n;
    }
    for (const id in out) if (out[id]) pend[id] = merge(pend[id] || {}, out[id]);
    synced = true;
  }
  // 계정(Claude 또는 Firebase)의 문서 모음을 구독한다. 처음 확실한 응답이 오면 이 기기 기록을 합쳐 올린다
  function listen(c) {
    col = c; clearTimeout(timer);
    timer = setTimeout(() => { if (mode !== 'cloud') { note = '아직 저장된 기록을 불러오지 못했습니다. 계속 연결하고 있습니다.'; onChange(); } }, 10000);
    unsub = col.onSnapshot(s => {
      const live = !s.metadata.fromCache, first = live && mode !== 'cloud';
      const cloud = {};
      s.docs.forEach(d => { cloud[d.id] = d.data(); });
      if (first) connect(cloud);
      if (!live && mode !== 'cloud' && mode !== 'loading') return; // 이 기기 기록을 보고 있는 동안 확인 안 된 사본으로 덮지 않는다
      const next = { ...cloud };
      for (const id of Object.keys(docs)) if (!(id in next) && (pend[id] || inflight[id])) next[id] = docs[id];
      for (const id in pend) if (pend[id] && !(id in next)) next[id] = {};
      for (const id in next) { if (inflight[id]) next[id] = merge(next[id], inflight[id]); if (pend[id]) next[id] = merge(next[id], pend[id]); }
      docs = next;
      if (live) {
        s.docs.forEach(d => { if (!d.metadata.hasPendingWrites) remote.add(d.id); });
        clearTimeout(timer);
        if (mode !== 'cloud') { mode = 'cloud'; note = ''; }
        Object.keys(pend).forEach(flush);
        mirror();
      }
      if (first && movedNow) onChange('moved'); else onChange('remote');
    }, e => { clearTimeout(timer); mode = 'dead'; note = deadText(e && e.code); saveLocal(); onChange(); });
  }
  function stopListen() { clearTimeout(timer); if (unsub) { try { unsub(); } catch (e) {} } unsub = null; col = null; synced = false; remote = new Set(); pend = {}; }
  async function start(cb) {
    onChange = cb;
    const o = lsGet(OUT); out = isObj(o) ? o : {};
    if (!hasClaude()) { goLocal(''); if (window.PWA && lsGet(FBK)) FB.load().catch(() => {}); return; }
    let db = null, uid = null;
    try {
      const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]);
      db = d; uid = u ? await u.id() : null;
    } catch (e) {}
    if (!db || !uid) return goLocal('계정에 연결하지 못해 이 기기에만 저장하고 있습니다.');
    listen(db.collection('data/users/' + uid));
  }
  // 홈 화면 앱용 Firebase (마이플래너와 같은 프로젝트·이메일 로그인). 웹 설정값은 공개용이고, 보안은 서버 규칙(본인 uid만)이 맡는다
  const FB = (() => {
    const CFG = { apiKey: 'AIzaSyA0SBhPmEha0SV5RqR-73HoGLXJgkt-QN4', authDomain: 'my-planner-tongshin2.firebaseapp.com', projectId: 'my-planner-tongshin2', storageBucket: 'my-planner-tongshin2.firebasestorage.app', messagingSenderId: '1094106178290', appId: '1:1094106178290:web:368afab633e695dc86a66b' };
    const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
    let M = null, auth = null, db = null, loading = null;
    const st = { user: null, busy: false, err: '' };
    async function load() {
      if (M) return M;
      if (loading) return loading;
      loading = (async () => {
        const [A, U, F] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
        const m = Object.assign({}, A, U, F), app = m.initializeApp(CFG, 'myday');
        auth = m.initializeAuth(app, { persistence: [m.indexedDBLocalPersistence, m.browserLocalPersistence] });
        db = m.initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: m.memoryLocalCache(), experimentalAutoDetectLongPolling: true });
        M = m; m.onAuthStateChanged(auth, onAuth);
        return m;
      })();
      loading.catch(() => { loading = null; st.err = '동기화 기능을 불러오지 못했습니다. 인터넷이 연결되면 다시 시도합니다.'; note = st.err; onChange(); });
      return loading;
    }
    function onAuth(u) {
      stopListen();
      st.user = u ? { uid: u.uid, email: u.email } : null;
      if (!u) { if (mode !== 'local') goLocal(''); else onChange(); return; }
      lsSet(FBK, 1); st.err = '';
      const C = M.collection(db, 'users', u.uid, 'myday');
      listen({
        doc: id => { const ref = M.doc(C, id); return { set: d => M.setDoc(ref, d, { merge: true }), update: d => M.setDoc(ref, d, { merge: true }) }; }, // 늘 합쳐 쓰기: 다른 기기가 막 만든 문서를 덮지 않게
        onSnapshot: (next, err) => M.onSnapshot(C, { includeMetadataChanges: true }, next, err)
      });
      onChange();
    }
    const why = e => {
      const c = (e && e.code) || '';
      return /invalid-credential|wrong-password|user-not-found|invalid-login/.test(c) ? '이메일 또는 비밀번호가 맞지 않습니다.'
        : /invalid-email/.test(c) ? '이메일 주소 형식을 확인해 주세요.' : /email-already-in-use/.test(c) ? '이미 있는 계정입니다. 로그인을 눌러 주세요.'
        : /weak-password/.test(c) ? '비밀번호를 6자 이상으로 정해 주세요.' : /too-many-requests/.test(c) ? '시도가 많아 잠시 막혔습니다. 조금 뒤 다시 해 주세요.'
        : /network/.test(c) ? '인터넷 연결을 확인해 주세요.' : '로그인하지 못했습니다. 잠시 뒤 다시 해 주세요.';
    };
    return {
      st, load,
      async signIn(email, pw, create) {
        st.busy = true; st.err = ''; onChange('status');
        try {
          await load();
          lsSet(FBK, 1);
          if (create) await M.createUserWithEmailAndPassword(auth, email, pw); else await M.signInWithEmailAndPassword(auth, email, pw);
        } catch (e) { st.err = why(e); if (!st.user) { try { localStorage.removeItem(FBK); } catch (x) {} } throw e; }
        finally { st.busy = false; onChange('status'); }
      },
      async signOut() {
        stopListen(); try { localStorage.removeItem(FBK); } catch (e) {}
        if (M && auth) { try { await M.signOut(auth); } catch (e) {} }
        st.user = null; goLocal('');
      }
    };
  })();
  if (window.PWA) addEventListener('online', () => { if (lsGet(FBK) && !FB.st.user) FB.load().catch(() => {}); });
  return {
    start, patch, add, fb: FB,
    get: id => docs[id] || {},
    ids: pre => Object.keys(docs).filter(k => k.startsWith(pre)),
    all: () => docs,
    ready: () => mode !== 'loading',
    moved: () => movedNow,
    info: () => lsGet(MV),
    status: () => ({ mode, note: warn || note, unsent: Object.keys(out).length, saving: Object.values(pend).some(Boolean) || Object.values(inflight).some(Boolean) })
  };
})();
