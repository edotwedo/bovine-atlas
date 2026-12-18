// Quiz mode (Paul-53, 12-17): drill primals and cuts for class. Every question and answer comes from data.js
// (PRIMALS, CUTS, structure names): no new facts. Three kinds:
//   tap    "Tap the Chuck" on the 3D carcass (labels hidden)
//   primal "Which primal is the Tri-tip from?"  4 choices
//   muscle "Which muscle is the Flat iron made from?"  4 choices (cuts made from one muscle only)
// A miss lights up the right answer on the cow. Score and best streak are kept on the phone.
(function () {
  const Q_PRIMALS = Object.keys(PRIMALS).filter(k => PRIMALS[k].label);
  const ONE_MUSCLE = CUTS.filter(c => c.muscles.length === 1 && S[c.muscles[0]]);
  const MUSCLE_SIDS = [...new Set(CUTS.flatMap(c => c.muscles))].filter(sid => S[sid] && !/muscles/i.test(S[sid].name));
  const store = (() => { try { return JSON.parse(localStorage.getItem('ba-quiz') || '{}'); } catch { return {}; } })();
  const q = { mode: store.mode || 'mix', on: false, cur: null, right: 0, asked: 0, streak: 0, best: store.best || 0, locked: false, recent: [] };

  const saveStore = () => { try { localStorage.setItem('ba-quiz', JSON.stringify({ best: q.best, mode: q.mode })); } catch {} };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const shortName = (n) => n.split(' / ')[0].replace(/\s*\(.*\)$/, '');

  function choices(answer, pool, n = 4) {
    return shuffle([answer, ...shuffle(pool.filter(x => x !== answer)).slice(0, n - 1)]);
  }

  function nextQuestion() {
    const kinds = q.mode === 'class' ? ['course'] : ['tap', 'primal', 'muscle', 'course', 'course'];
    let cur;
    for (let tries = 0; tries < 12; tries++) {
      const kind = pick(kinds);
      if (kind === 'tap') { const p = pick(Q_PRIMALS); cur = { kind, key: 'tap:' + p, answer: p }; }
      else if (kind === 'primal') { const c = pick(CUTS); cur = { kind, key: 'p:' + c.name, cut: c, answer: c.primal, options: choices(c.primal, Q_PRIMALS) }; }
      else if (kind === 'course') {
        const i = Math.floor(Math.random() * COURSE.length), e = COURSE[i];
        if (e.kind === 'cprimal') cur = { kind: 'cprimal', key: 'c' + i, e, answer: e.a, options: choices(e.a, Q_PRIMALS) };
        else cur = { kind: 'course', key: 'c' + i, e, answer: e.a, options: shuffle([e.a, ...e.w]) };
      }
      else { const c = pick(ONE_MUSCLE); cur = { kind, key: 'm:' + c.name, cut: c, answer: c.muscles[0], options: choices(c.muscles[0], MUSCLE_SIDS) }; }
      if (!q.recent.includes(cur.key)) break;
    }
    q.recent = [cur.key, ...q.recent].slice(0, 12);
    q.cur = cur; q.locked = false;
    state.primalSel = null; state.sel = null; applyLook();
    render();
  }

  function scoreLine() {
    return `<div class="qscore"><span>${q.right} / ${q.asked}</span><span>Streak ${q.streak}</span><span>Best ${q.best}</span></div>`;
  }

  function render(feedback) {
    const c = q.cur;
    let ask = '', opts = '';
    if (c.kind === 'tap') ask = `Tap the <b>${esc(PRIMALS[c.answer].name)}</b> on the carcass`;
    if (c.kind === 'primal') ask = `Which primal is the <b>${esc(shortName(c.cut.name))}</b> cut from?`;
    if (c.kind === 'muscle') ask = `Which muscle is the <b>${esc(shortName(c.cut.name))}</b> made from?`;
    if (c.kind === 'course' || c.kind === 'cprimal') ask = c.e.q;
    if (c.options) {
      opts = `<div class="qopts">${c.options.map(o => {
        const label = c.kind === 'course' ? o : (c.kind === 'primal' || c.kind === 'cprimal') ? PRIMALS[o].name : S[o].name;
        const cls = feedback ? (o === c.answer ? ' good' : o === feedback.picked ? ' bad' : '') : '';
        return `<button class="qopt${cls}" data-q="${esc(o)}"${feedback ? ' disabled' : ''}>${esc(label)}</button>`;
      }).join('')}</div>`;
    }
    const fb = feedback ? `<div class="qfb ${feedback.ok ? 'good' : 'bad'}">${feedback.ok ? 'Correct' : 'Not quite'}: ${feedback.text}</div>
      <button class="qnext" data-act="qnext">Next question</button>` : '';
    sheetBody.innerHTML = `
      <div class="h"><div><div class="ttl">Quiz</div><div class="lat">${c.e ? 'From class: ' + esc(c.e.src) : 'From this app\'s cited data'}</div></div>
        <button class="x" data-act="qquit">✕</button></div>
      <div class="qmode"><button data-act="qmode" data-m="class" class="${q.mode === 'class' ? 'on' : ''}">Class docs only</button><button data-act="qmode" data-m="mix" class="${q.mode !== 'class' ? 'on' : ''}">Mix with 3D</button></div>
      ${scoreLine()}
      <p class="qask">${ask}</p>${opts}${fb}`;
    openSheet(c.kind === 'tap' && !feedback);
  }

  function answer(picked) {
    if (q.locked) return;
    q.locked = true;
    const c = q.cur, ok = picked === c.answer;
    q.asked++; if (ok) { q.right++; q.streak++; } else q.streak = 0;
    if (q.streak > q.best) { q.best = q.streak; saveStore(); }
    let text;
    if (c.kind === 'tap') {
      text = ok ? `that's the ${PRIMALS[c.answer].name}.` : `you tapped the ${PRIMALS[picked]?.name || 'head or feet'}. The ${PRIMALS[c.answer].name} is lit up.`;
      state.primalSel = c.answer; applyLook();
    } else if (c.kind === 'primal') {
      text = `the ${esc(shortName(c.cut.name))} comes from the ${esc(PRIMALS[c.answer].name)}.`;
      state.primalSel = c.answer; applyLook();
    } else if (c.kind === 'course' || c.kind === 'cprimal') {
      const ans = c.kind === 'cprimal' ? PRIMALS[c.answer].name : c.answer;
      text = `${ans}.`;
      if (c.e.primal) { state.primalSel = c.e.primal; applyLook(); }
    } else {
      text = `the ${esc(shortName(c.cut.name))} is the ${esc(S[c.answer].name)}${c.cut.note ? '. ' + esc(c.cut.note) : '.'}`;
      state.sel = c.answer; applyLook(); focusOn([c.answer]);
    }
    render({ ok, picked, text });
  }

  function start() {
    q.on = true; state.quiz = true;
    setMode('primals', true);
    document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.id === 'quizBtn'));
    updateLabels();
    nextQuestion();
  }

  function stop() {
    q.on = false; state.quiz = false;
    setMode('primals');
  }

  // Hook from app.js onTap: in quiz mode a tap on the carcass is an answer, not a selection.
  window.quizTap = (hit) => {
    if (!q.on) return false;
    if (q.cur?.kind !== 'tap' || q.locked) return true;
    if (!hit) return true;
    const ud = hit.object.userData;
    if (ud.layer !== 'skin' && ud.layer !== 'fat') return true;
    answer(primalAt(hit.point.x, hit.point.y, hit.point.z, ud.region));
    return true;
  };
  window.quizStop = () => { if (q.on) { q.on = false; state.quiz = false; } };

  document.getElementById('quizBtn').addEventListener('click', start);
  sheetBody.addEventListener('click', (e) => {
    if (!q.on) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.q) { e.stopPropagation(); answer(b.dataset.q); }
    else if (b.dataset.act === 'qnext') { e.stopPropagation(); nextQuestion(); }
    else if (b.dataset.act === 'qquit') { e.stopPropagation(); stop(); }
    else if (b.dataset.act === 'qmode') { e.stopPropagation(); q.mode = b.dataset.m; saveStore(); nextQuestion(); }
  }, true);

  // test hook: #quiz=1 starts the quiz
  if (/[#&]quiz=1/.test(location.hash)) setTimeout(start, 300);
})();
