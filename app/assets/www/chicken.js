'use strict';
/* Schematic dressed chicken: shared scene, loft helpers and camera controls.
   x = neck end, y = breast-up, z = left side. Regions are teaching shapes,
   not a muscle atlas or validated cutting planes. Retail names come from species.js. */
(function () {
  const parts = [
    { id: 'breast', name: 'Breast', color: '#e0a091', note: 'The paired breast portions sit either side of the breastbone.' },
    { id: 'wing', name: 'Wing', color: '#cfac69', note: 'Each wing has a drumette, a flat and a tip. All three segments share one region color.' },
    { id: 'thigh', name: 'Thigh', color: '#b96758', note: 'The upper leg portion joins the body at the hip.' },
    { id: 'drumstick', name: 'Drumstick', color: '#d7bd9c', note: 'The lower leg portion joins the thigh. A leg quarter includes both thigh and drumstick, with a portion of back.' },
    { id: 'back', name: 'Back', color: '#8e889f', note: 'Rotate below the bird to see the back. Neck and giblets are listed together in the species outline; internal giblets are not modeled.' },
  ];
  const bird = new THREE.Group();
  bird.name = 'Chicken carcass'; bird.visible = false; scene.add(bird);
  const surfaces = [];
  const picker = new THREE.Raycaster(), pointer = new THREE.Vector2();
  let active = false, built = false, outline = null, selected = null, saved = null, regions = false;

  const skinCanvas = document.createElement('canvas'); skinCanvas.width = skinCanvas.height = 256;
  const skinContext = skinCanvas.getContext('2d');
  skinContext.fillStyle = '#faf7ef'; skinContext.fillRect(0, 0, 256, 256);
  let seed = 73;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 3500; i++) {
    skinContext.fillStyle = `rgba(135,112,76,${0.025 + random() * 0.07})`;
    skinContext.beginPath(); skinContext.ellipse(random() * 256, random() * 256, 0.5 + random(), 0.5 + random(), 0, 0, Math.PI * 2); skinContext.fill();
  }
  const skinTexture = new THREE.CanvasTexture(skinCanvas);
  skinTexture.wrapS = skinTexture.wrapT = THREE.RepeatWrapping; skinTexture.repeat.set(2, 2);
  function surface(part, geometry, side) {
    if (!geometry.attributes.uv) {
      const p = geometry.attributes.position, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i); uv[i * 2 + 1] = p.getZ(i); }
      geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    const mesh = new THREE.Mesh(geometry, mat(parts[part].color, { roughness: 0.68, map: skinTexture, bumpMap: skinTexture, bumpScale: 0.002 }));
    mesh.userData = { chickenPart: part, side: side || 'midline' };
    if (side === 'right') mesh.scale.z = -1;
    bird.add(mesh); surfaces.push(mesh); return mesh;
  }
  function pair(part, pts, width, height, options) {
    const geometry = tube(pts, width, height, Object.assign({ seg: 32, rad: 24 }, options));
    surface(part, geometry, 'left'); surface(part, geometry, 'right');
  }
  function build() {
    if (built) return;
    built = true;
    // One continuous oval, split at its equator so breast/back share a smooth seam.
    const body = new THREE.SphereGeometry(1, 64, 48);
    const pos = body.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const taper = 1 - 0.14 * Math.max(0, x);
      pos.setXYZ(i, x * 0.62 - 0.03,
        0.43 + y * (y > 0 ? 0.34 : 0.22) + 0.035 * Math.max(0, y) * Math.exp(-z * z / 0.035),
        z * 0.39 * taper);
    }
    body.computeVertexNormals();
    for (const part of [0, 4]) {
      const indices = [];
      for (let i = 0; i < body.index.count; i += 3) {
        const triangle = [body.index.getX(i), body.index.getX(i + 1), body.index.getX(i + 2)];
        const upper = triangle.reduce((sum, n) => sum + pos.getY(n), 0) / 3 > 0.43;
        if (upper === (part === 0)) indices.push(...triangle);
      }
      const half = body.clone(); half.setIndex(indices); surface(part, half);
    }
    body.dispose();
    // Neck opening stays close to the shoulders instead of projecting like a head.
    surface(4, tube([[0.43, 0.43, 0], [0.58, 0.45, 0]], 0.10, 0.085, { env: 'rod' }));
    // Folded wings hug the breast, with the narrow tips tucked beneath it.
    pair(1, [[0.30, 0.48, 0.28], [0.12, 0.40, 0.39], [-0.08, 0.32, 0.39]],
      t => 0.075 + 0.03 * Math.sin(Math.PI * t), t => 0.065 + 0.025 * Math.sin(Math.PI * t));
    pair(1, [[-0.08, 0.32, 0.39], [0.04, 0.28, 0.39], [0.22, 0.26, 0.32]],
      t => 0.06 - 0.02 * t, t => 0.055 - 0.015 * t);
    pair(1, [[0.22, 0.26, 0.32], [0.32, 0.264, 0.26]],
      t => 0.045 * (1 - t) + 0.008, t => 0.04 * (1 - t) + 0.008);
    for (const side of ['left', 'right']) {
      const elbow = new THREE.SphereGeometry(1, 20, 16);
      elbow.scale(0.075, 0.07, 0.07); elbow.translate(-0.08, 0.32, 0.39);
      surface(1, elbow, side);
    }
    // Compact thighs overlap the body; drumsticks bend toward each other at the tail.
    pair(2, [[-0.26, 0.40, 0.23], [-0.43, 0.40, 0.34], [-0.60, 0.41, 0.36]],
      t => 0.13 + 0.055 * Math.sin(Math.PI * t), t => 0.13 + 0.055 * Math.sin(Math.PI * t));
    pair(3, [[-0.55, 0.42, 0.36], [-0.73, 0.47, 0.32], [-0.95, 0.52, 0.18]],
      t => 0.035 + 0.11 * Math.pow(Math.sin(Math.PI * (t * 0.65 + 0.35)), 1.4),
      t => 0.035 + 0.11 * Math.pow(Math.sin(Math.PI * (t * 0.65 + 0.35)), 1.4));
    for (const side of ['left', 'right']) {
      const knob = new THREE.SphereGeometry(1, 20, 16);
      knob.scale(0.048, 0.046, 0.06); knob.translate(-0.96, 0.52, 0.18);
      surface(3, knob, side);
    }
  }

  const style = document.createElement('style');
  style.textContent = `
    body.chicken-active #modes, body.chicken-active #layers,
    body.chicken-active #labels, body.chicken-active #btnIndex,
    body.chicken-active #btnInfo { display: none !important; }
    #chickenParts { display:none; gap:6px; flex-wrap:wrap; }
    body.chicken-active #chickenParts { display:flex; }
    #chickenParts button { border:1px solid var(--c); border-radius:10px; background:#1b1f28e8;
      padding:8px 10px; font-size:13px; display:flex; align-items:center; gap:7px; }
    #chickenParts button[aria-pressed=true] { background:var(--c); color:#14171c; }
    .chicken-cuts { padding-left:20px; margin:14px 0; line-height:1.8; font-size:15px; }
    .chicken-caption { color:var(--mut); font-size:12px; line-height:1.5; margin:10px 0 0; }
    body.chicken-active #sheet.compact { max-height:28%; }
    @media (min-width:1000px) { body.chicken-active #sheet.compact { max-height:calc(100dvh - 32px); } }
  `;
  document.head.appendChild(style);
  const buttons = document.createElement('div'); buttons.id = 'chickenParts';
  buttons.setAttribute('aria-label', 'Chicken regions');
  buttons.innerHTML = '<button data-chicken-regions style="--c:#d8c8a6" aria-pressed="false">Regions</button>' + parts.map((p, i) => `<button data-chicken-part="${i}" style="--c:${p.color}" aria-pressed="false"><span class="dot" aria-hidden="true"></span>${p.name}</button>`).join('');
  $('#top').appendChild(buttons);
  buttons.addEventListener('click', e => {
    if (active && e.target.closest('[data-chicken-regions]')) { regions = !regions; selectPart(selected); return; }
    const button = e.target.closest('[data-chicken-part]');
    if (active && button) selectPart(Number(button.dataset.chickenPart));
  });

  function selectPart(index) {
    selected = index;
    for (const mesh of surfaces) {
      const chosen = index !== null && mesh.userData.chickenPart === index;
      mesh.material.color.set(chosen || regions ? parts[mesh.userData.chickenPart].color : '#c4b18d');
      const transparent = index !== null && !chosen;
      if (mesh.material.transparent !== transparent) { mesh.material.transparent = transparent; mesh.material.needsUpdate = true; }
      mesh.material.opacity = index !== null && !chosen ? 0.25 : 1;
      mesh.material.depthWrite = !mesh.material.transparent;
      mesh.material.emissive.set(chosen ? parts[index].color : '#000000');
      mesh.material.emissiveIntensity = chosen ? 0.12 : 0;
    }
    for (const button of buttons.querySelectorAll('[data-chicken-part]')) button.setAttribute('aria-pressed', String(Number(button.dataset.chickenPart) === index));
    buttons.querySelector('[data-chicken-regions]').setAttribute('aria-pressed', String(regions));
    if (index === null) {
      sheetBody.innerHTML = `<div class="h"><div><div class="ttl">Chicken cuts</div><div class="lat">Five regions · whole dressed bird</div></div></div>
        <p class="rule">Tap the bird or choose a region above to see retail cuts.</p>
        <p class="chicken-caption">Drag to rotate · pinch or scroll to zoom. The breast faces up; rotate underneath to see the back.</p>
        <p class="chicken-caption">Cream skin view · use Regions to show cut colors. Shapes and cut boundaries are schematic.</p>`;
      openSheet(true); return;
    }
    const part = parts[index], [label, cuts] = outline.primals[index];
    sheetBody.innerHTML = `<div class="h"><div><div class="ttl"><span class="dot" style="--c:${part.color}"></span>${esc(part.name)}</div><div class="lat">Chicken · ${esc(label)}</div></div>
      <button class="x" data-chicken-close aria-label="Close chicken detail">✕</button></div>
      <div class="row"><span class="badge" style="--c:${part.color}">Retail cuts</span><span class="meta">${index === 4 ? 'Back and associated items' : 'Left and right sides'}</span></div>
      <ul class="chicken-cuts">${cuts.split(', ').map(cut => `<li>${esc(cut.charAt(0).toUpperCase() + cut.slice(1))}</li>`).join('')}</ul>
      <p class="rule">${esc(part.note)}</p><p class="chicken-caption">Schematic regions · approximate boundaries. ${index === 4 ? 'Heart, liver and gizzard are listed only; they are not shown on the back.' : 'Both sides highlight together.'}</p>`;
    openSheet(false);
  }
  sheetBody.addEventListener('click', e => { if (active && e.target.closest('[data-chicken-close]')) selectPart(null); });

  function home() {
    camAnim = null;
    // Fit into the free area between the top controls and phone's bottom sheet.
    const portrait = canvas.clientWidth < canvas.clientHeight;
    const target = V3(-0.16, portrait ? 0.47 : 0.45, 0);
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    const distance = Math.max(2.05 / (2 * Math.tan(hfov / 2)), 1.8 / (2 * Math.tan(vfov / 2))) * 1.16;
    camera.position.copy(target).addScaledVector(V3(-0.72, 1.15, 1.35).normalize(), distance);
    controls.target.copy(target); controls.maxDistance = distance * 2; controls.update();
  }
  $('#btnHome').addEventListener('click', e => {
    if (!active) return;
    e.stopImmediatePropagation(); home();
  }, true);
  window.addEventListener('resize', () => { if (active) home(); });
  const beefBack = window.handleBack;
  window.handleBack = () => {
    if (!active) return beefBack();
    if (selected !== null) { selectPart(null); return true; }
    return false;
  };

  window.chickenAtlas = {
    get active() { return active; },
    activate(species) {
      if (active) { selectPart(null); return; }
      if (state.quiz) { window.quizStop(); setMode('anatomy'); }
      build(); outline = species;
      saved = { pos: camera.position.clone(), target: controls.target.clone(), maxDistance: controls.maxDistance,
        title: document.title, brand: $('.brand small').textContent };
      camAnim = null; active = true; root.visible = false; bird.visible = true;
      $('#panel').classList.remove('open');
      document.body.classList.add('chicken-active');
      document.title = 'Meat Cutter Atlas · Chicken'; $('.brand small').textContent = 'Chicken · regions and retail cuts';
      home(); selectPart(null);
    },
    deactivate() {
      if (!active) return;
      active = false; bird.visible = false; root.visible = true; camAnim = null;
      document.body.classList.remove('chicken-active');
      document.title = saved.title; $('.brand small').textContent = saved.brand;
      if (state.cut) selectCut(state.cut.name);
      else if (state.primalSel) selectPrimal(state.primalSel);
      else if (state.sel) select(state.sel);
      else showHome();
      camAnim = null;
      camera.position.copy(saved.pos); controls.target.copy(saved.target); controls.maxDistance = saved.maxDistance; controls.update();
    },
    tap(clientX, clientY) {
      if (!active) return false;
      const rect = canvas.getBoundingClientRect();
      pointer.set((clientX - rect.left) / rect.width * 2 - 1, -(clientY - rect.top) / rect.height * 2 + 1);
      picker.setFromCamera(pointer, camera);
      const hits = picker.intersectObjects(surfaces, false);
      selectPart(hits.length ? hits[0].object.userData.chickenPart : null);
      return true;
    },
  };
})();
