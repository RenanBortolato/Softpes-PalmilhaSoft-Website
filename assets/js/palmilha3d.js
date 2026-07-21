/* =========================================================
   Palmilha Soft — modelo 3D interativo
   A malha é gerada por código (não é um arquivo .obj/.glb):
   varremos uma seção transversal fechada ao longo do
   comprimento da palmilha, com o perfil real de uma palmilha
   — calcanhar mais alto, cintura no arco e antepé fino.
   Arraste com o mouse/dedo para girar 360°.
   ========================================================= */
(function () {
  'use strict';

  var root = document.getElementById('p3d');
  if (!root || typeof THREE === 'undefined') { fail(); return; }

  var canvasBox = document.getElementById('p3dCanvas');

  /* ---------- perfis da palmilha (t = 0 calcanhar → 1 ponta) ---------- */
  var gauss = function (t, c, w) { return Math.exp(-Math.pow((t - c) / w, 2)); };
  var cap   = function (t, p) { return Math.pow(Math.max(Math.sin(Math.PI * t), 0), p); };

  function halfWidth(t) {
    var w = 3.55
          + 1.45 * gauss(t, 0.80, 0.17)    // antepé largo
          - 0.90 * gauss(t, 0.45, 0.15)    // cintura do arco
          + 0.60 * gauss(t, 0.12, 0.13);   // calcanhar
    return w * cap(t, 0.32);
  }
  function thickness(t) {
    var h = 0.60
          + 0.58 * gauss(t, 0.07, 0.16)    // amortecimento do calcanhar
          - 0.26 * gauss(t, 0.97, 0.09);   // ponta fina
    return Math.max(h, 0.12) * cap(t, 0.26);
  }
  var heelCup  = function (t) { return 0.80 * gauss(t, 0.10, 0.14); };
  var archLift = function (t) { return 0.62 * gauss(t, 0.40, 0.13); };

  /* altura da face superior, em função de t e da posição lateral u (-1..1) */
  function topHeight(t, u) {
    var h = thickness(t);
    h += heelCup(t) * u * u;                                  // borda do calcanhar sobe
    h += archLift(t) * Math.pow(Math.max(0, -u), 1.6);        // apoio do arco (lado interno)
    /* micro-relevo (as "bolhas" de massagem do produto) */
    var fade = Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.7) * (1 - u * u);
    h += 0.055 * Math.sin(u * Math.PI * 4.5) * Math.sin(t * Math.PI * 20) * fade;
    return h;
  }

  /* ---------- textura de nuvem/bolhas da sola ----------
     Bolhas espalhadas numa grade com jitter determinístico: cada célula
     ganha uma cúpula suave e, onde elas se encontram, formam aquele
     aglomerado de nuvem do produto. Sem Math.random — o modelo é sempre igual. */
  function hash(i, j) {
    var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function bubbles(t, u) {
    var GT = 24, GU = 5;                       // bolhas ao longo e através
    var ft = t * GT, fu = (u * 0.5 + 0.5) * GU;
    var it = Math.floor(ft), iu = Math.floor(fu);
    var h = 0;
    for (var a = -1; a <= 1; a++) {
      for (var b = -1; b <= 1; b++) {
        var ci = it + a, cj = iu + b;
        var dx = (ci + 0.2 + hash(ci, cj) * 0.6) - ft;
        var dy = (cj + 0.2 + hash(ci + 37, cj - 11) * 0.6) - fu;
        var raio = 0.52 + 0.34 * hash(ci - 5, cj + 3);
        var d = Math.sqrt(dx * dx + dy * dy * 1.9) / raio;
        if (d < 1) h = Math.max(h, Math.cos(d * Math.PI * 0.5));   // cúpula
      }
    }
    return h;
  }

  /* altura da face de baixo — mais encorpada que antes, com as bolhas */
  function bottomHeight(t, u) {
    var base = 0.30 + 0.16 * gauss(t, 0.08, 0.18);   // sola um pouco mais grossa no calcanhar
    var fade = 1 - Math.pow(Math.abs(u), 4);         // as bolhas se apagam só bem na borda
    return (base + 0.22 * bubbles(t, u) * fade) * cap(t, 0.26);
  }

  /* ---------- geometria varrida ---------- */
  function buildInsole() {
    /* malha densa o bastante para as bolhas da sola aparecerem */
    var N = 300;                 // anéis ao longo do comprimento
    var M = 112;                 // pontos por anel (seção transversal fechada)
    var LEN = 26;                // comprimento total
    var pos = [], idx = [];

    for (var i = 0; i <= N; i++) {
      var t = i / N;
      var y = (t - 0.5) * LEN;
      var hw = halfWidth(t);

      for (var j = 0; j < M; j++) {
        var a = (j / M) * Math.PI * 2;
        var u = Math.sin(a);
        var c = Math.cos(a);
        var z = c >= 0
          ? topHeight(t, u) * Math.pow(c, 0.55)             // face de cima, abaulada
          /* expoente baixo = sola quase plana; com 1.5 ela virava uma cúpula
             e a curvatura escondia completamente as bolhas */
          : -bottomHeight(t, u) * Math.pow(-c, 0.55);
        pos.push(hw * u, y, z);
      }
    }

    for (var i2 = 0; i2 < N; i2++) {
      for (var j2 = 0; j2 < M; j2++) {
        var a0 = i2 * M + j2;
        var a1 = i2 * M + (j2 + 1) % M;
        var b0 = a0 + M, b1 = a1 + M;
        idx.push(a0, b0, a1, a1, b0, b1);
      }
    }

    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  /* sombra de contato desenhada em canvas */
  function shadowTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 256;
    var x = c.getContext('2d');
    var gr = x.createRadialGradient(128, 128, 10, 128, 128, 126);
    gr.addColorStop(0, 'rgba(14,33,56,.42)');
    gr.addColorStop(.55, 'rgba(14,33,56,.14)');
    gr.addColorStop(1, 'rgba(14,33,56,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  /* ---------- cena ---------- */
  var renderer, scene, camera, tilt, spinner, mesh;

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) { fail(); return; }
  if (!renderer || !renderer.getContext()) { fail(); return; }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  /* sem tone mapping a soma das luzes passava de 1.0 e a peça saía branca
     chapada — as bolhas da sola desapareciam. O ACES comprime os altos. */
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.72;
  canvasBox.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(36, 1, 0.1, 400);
  camera.position.set(0, 0, 42);

  tilt = new THREE.Group();
  spinner = new THREE.Group();
  tilt.add(spinner);
  scene.add(tilt);

  mesh = new THREE.Mesh(buildInsole(), new THREE.MeshStandardMaterial({
    color: 0xDCE7F3, roughness: 0.66, metalness: 0.03
  }));
  spinner.add(mesh);

  var shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })
  );
  shadow.position.z = -3.2;
  spinner.add(shadow);

  /* Luz mais contida: com o esquema anterior a sola estourava de branco e as
     bolhas sumiam. A "sole" é rasante de propósito — é o ângulo baixo que
     revela o relevo. */
  scene.add(new THREE.HemisphereLight(0xEAF3FD, 0x24405E, 0.38));
  scene.add(new THREE.AmbientLight(0xffffff, 0.06));
  var key  = new THREE.DirectionalLight(0xffffff, 0.85); key.position.set(6, 9, 12);   scene.add(key);
  var fill = new THREE.DirectionalLight(0x9FC0E4, 0.32); fill.position.set(-8, -5, 6);  scene.add(fill);
  var sole = new THREE.DirectionalLight(0xffffff, 0.90); sole.position.set(11, 7, -4);  scene.add(sole);
  var rim  = new THREE.DirectionalLight(0xBFD8F0, 0.28); rim.position.set(0, -10, -4);  scene.add(rim);

  /* ---------- estado e controles ---------- */
  var spin = 0.6, tiltX = -1.05, spinVel = 0, tiltVel = 0;
  var auto = true, dragging = false, lastX = 0, lastY = 0, visible = true;

  tilt.rotation.x = tiltX;
  spinner.rotation.z = spin;

  var lastW = 0, lastH = 0;
  function resize() {
    var w = canvasBox.clientWidth;
    var h = canvasBox.clientHeight;
    if (!w || !h || (w === lastW && h === lastH)) return;
    lastW = w; lastH = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function pointer(e) {
    return e.touches && e.touches[0] ? e.touches[0] : e;
  }

  function down(e) {
    dragging = true;
    auto = false;
    root.classList.add('is-dragging');
    var p = pointer(e);
    lastX = p.clientX; lastY = p.clientY;
    spinVel = tiltVel = 0;
  }
  function move(e) {
    if (!dragging) return;
    var p = pointer(e);
    var dx = p.clientX - lastX, dy = p.clientY - lastY;
    lastX = p.clientX; lastY = p.clientY;
    spinVel = -dx * 0.008;
    tiltVel = -dy * 0.006;
    spin += spinVel;
    tiltX = Math.max(-3.25, Math.min(0.9, tiltX + tiltVel));
    if (e.cancelable && e.touches) e.preventDefault();
  }
  function up() {
    dragging = false;
    root.classList.remove('is-dragging');
  }

  canvasBox.addEventListener('mousedown', down);
  window.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  canvasBox.addEventListener('touchstart', down, { passive: true });
  canvasBox.addEventListener('touchmove', move, { passive: false });
  window.addEventListener('touchend', up);

  /* botões */
  var btnAuto = document.getElementById('p3dAuto');
  var btnReset = document.getElementById('p3dReset');
  if (btnAuto) btnAuto.addEventListener('click', function () {
    auto = !auto;
    btnAuto.classList.toggle('is-off', !auto);
    btnAuto.querySelector('span').textContent = auto ? 'Pausar giro' : 'Girar sozinho';
  });
  if (btnReset) btnReset.addEventListener('click', function () {
    spin = 0.6; tiltX = -1.05; spinVel = tiltVel = 0; auto = true;
    if (btnAuto) { btnAuto.classList.remove('is-off'); btnAuto.querySelector('span').textContent = 'Pausar giro'; }
  });

  /* vistas prontas */
  [].slice.call(document.querySelectorAll('[data-view]')).forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.dataset.view.split(',');
      spin = parseFloat(v[0]); tiltX = parseFloat(v[1]);
      spinVel = tiltVel = 0; auto = false;
      if (btnAuto) { btnAuto.classList.add('is-off'); btnAuto.querySelector('span').textContent = 'Girar sozinho'; }
      [].slice.call(document.querySelectorAll('[data-view]')).forEach(function (x) { x.classList.remove('is-on'); });
      b.classList.add('is-on');
    });
  });

  /* só renderiza quando a seção está na tela */
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: .05 })
      .observe(root);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('load', resize);
  /* o canvas só ganha tamanho real depois que a seção entra no layout */
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvasBox);
  resize();

  /* ---------- loop ---------- */
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    resize();

    if (!dragging) {
      if (auto) spin += 0.0055;
      spin += spinVel; spinVel *= 0.94;                        // inércia
      tiltX = Math.max(-3.25, Math.min(0.9, tiltX + tiltVel));
      tiltVel *= 0.94;
      if (Math.abs(spinVel) < 1e-4) spinVel = 0;
      if (Math.abs(tiltVel) < 1e-4) tiltVel = 0;
    }

    spinner.rotation.z = spin;
    tilt.rotation.x += (tiltX - tilt.rotation.x) * 0.16;
    shadow.rotation.z = -spin;                                  // sombra não gira junto
    renderer.render(scene, camera);
  }
  frame();

  root.classList.add('is-ready');

  /* se não houver WebGL, mostra a foto do produto no lugar */
  function fail() {
    var r = document.getElementById('p3d');
    if (r) r.classList.add('is-fallback');
  }
})();
