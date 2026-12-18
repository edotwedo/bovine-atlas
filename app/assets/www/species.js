// Species switcher: Beef and a schematic Chicken cuts model; Pork and Lamb & Goat are outlined as "coming soon"
// so students can see the plan. Outlines use the standard US primal breakdowns (NAMP / USDA) and point at the
// UFCW 367 course weeks that will feed each one's class quiz.
(function () {
  const SPECIES = {
    pork: { name: 'Pork', animal: 'pig', weeks: 'Course weeks 38–45 (Pork overview, Shoulder & Picnic, Rib/Loin/Belly, Leg, Further processed, By-products)',
      primals: [['Shoulder: Boston butt', 'Pork butt, blade steaks, coppa'], ['Shoulder: Picnic', 'Picnic roast, arm steak, hock'],
        ['Loin', 'Chops, back ribs, tenderloin, Canadian bacon'], ['Belly / Side', 'Bacon, spareribs, St. Louis ribs'],
        ['Leg (Ham)', 'Fresh ham, cured ham, cutlets'], ['Other', 'Jowl, feet, hocks, fatback']] },
    lamb: { name: 'Lamb & Goat', animal: 'lamb and goat', weeks: 'Course weeks 48–49 (Lamb cuts & grading, Lamb processing)',
      primals: [['Shoulder', 'Square-cut shoulder, blade and arm chops, neck slices'], ['Rack (Rib)', 'Rack of lamb, rib chops, Frenched rack'],
        ['Loin', 'Loin chops, saddle, tenderloin'], ['Leg', 'Leg roast, sirloin chops, shank'],
        ['Breast & Foreshank', 'Riblets, Denver ribs, braising shanks']], note: 'Goat uses the same five primals, on a leaner, smaller frame.' },
    chicken: { name: 'Chicken', animal: 'chicken', weeks: 'Course week 18 (Turkey) and poultry merchandising',
      primals: [['Breast', 'Boneless breast, split breast, tenderloin'], ['Wing', 'Drumette, flat, tip'],
        ['Thigh', 'Bone-in, boneless'], ['Drumstick', 'Drumstick, leg quarter'], ['Back & Giblets', 'Back, neck, heart, liver, gizzard']] },
  };
  const bar = document.createElement('div');
  bar.id = 'species';
  bar.innerHTML = `<button class="on" data-sp="beef">Beef</button>` +
    Object.entries(SPECIES).map(([k, v]) => `<button data-sp="${k}">${v.name}${k === 'chicken' ? '<i>Preview</i>' : '<i>soon</i>'}</button>`).join('');
  document.querySelector('#top .bar').after(bar);
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-sp]'); if (!b) return;
    if (b.dataset.sp === 'chicken' && window.chickenAtlas) {
      window.chickenAtlas.activate(SPECIES.chicken);
      for (const button of bar.children) button.classList.toggle('on', button === b);
      return;
    }
    const wasChicken = window.chickenAtlas && window.chickenAtlas.active;
    if (window.chickenAtlas) window.chickenAtlas.deactivate();
    for (const button of bar.children) button.classList.toggle('on', button.dataset.sp === 'beef');
    if (b.dataset.sp === 'beef') { if (!wasChicken) sheet.classList.remove('open'); return; }
    const s = SPECIES[b.dataset.sp];
    window.quizStop && window.quizStop();
    sheetBody.innerHTML = `<div class="h"><div><div class="ttl">${s.name}: coming soon</div><div class="lat">${s.weeks}</div></div>
      <button class="x" data-act="close">✕</button></div>
      <p class="sp-note">A full 3D ${s.animal} with the same anatomy, primals, cuts and class quiz as the beef. Planned primals:</p>
      <ol class="sp-list">${s.primals.map(([p, c]) => `<li><b>${p}</b><span>${c}</span></li>`).join('')}</ol>
      ${s.note ? `<p class="sp-note">${s.note}</p>` : ''}`;
    openSheet(false);
  });
})();
