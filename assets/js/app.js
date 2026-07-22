/* =========================================================
   SoftPés — Palmilha Soft
   Integração direta com o checkout Yampi (loja ortopes3)
   ========================================================= */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     1) CONFIGURAÇÃO YAMPI
     ---------------------------------------------------------
     BASE  = link de compra direta da sua loja Yampi
     SKUS  = token de cada variação (Yampi › Produtos › SKU › Link de compra)
     A URL final fica:  BASE + TOKEN + "?quantity=N"
     O desconto progressivo dos kits é aplicado pela própria Yampi.
     --------------------------------------------------------- */
  var YAMPI = {
    base: 'https://seguro.ortopes.com.br/r/',
    skus: {
      M: { token: '2B7MK84EKS', label: '( M ) 33-38 - Recortável', short: 'Tam. M (33-38)' },
      G: { token: '1BBBHN7FF4', label: '( G ) 39-44 - Recortável', short: 'Tam. G (39-44)' }
    }
  };

  /* kits — preços exatamente como na loja */
  var KITS = [
    { qty: 1, name: '1 Par',   price:  97.90, old: 199.90, tag: null,             tagClass: '' },
    { qty: 2, name: '2 Pares', price: 137.88, old: 399.80, tag: 'Mais vendido',   tagClass: 'tag--hot' },
    { qty: 3, name: '3 Pares', price: 179.45, old: 599.70, tag: null,             tagClass: '' },
    { qty: 4, name: '4 Pares', price: 199.87, old: 799.60, tag: 'Maior economia', tagClass: 'tag--eco' }
  ];

  var state = { size: 'M', kit: 1 };  /* kit = índice em KITS (0..3) — começa no "2 pares" */

  /* ---------- helpers ---------- */
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var brl = function (n) { return 'R$ ' + n.toFixed(2).replace('.', ','); };

  /* respeita quem pediu menos animação no sistema */
  var menosMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Repassa utm_*, gclid, fbclid e afins para o checkout (rastreamento de campanha) */
  function trackingParams() {
    var keep = /^(utm_|gclid|fbclid|ttclid|sck|src|ref)/i;
    var out = [];
    new URLSearchParams(location.search).forEach(function (v, k) {
      if (keep.test(k)) out.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
    });
    return out;
  }

  /** Monta a URL de checkout da Yampi para o SKU + quantidade selecionados. */
  function checkoutURL() {
    var sku = YAMPI.skus[state.size];
    var params = ['quantity=' + KITS[state.kit].qty].concat(trackingParams());
    return YAMPI.base + sku.token + '?' + params.join('&');
  }

  /* =========================================================
     2) GALERIA
     ========================================================= */
  var GALLERY = [
    { src: 'assets/img/p1.webp', alt: 'Palmilha Soft — par completo' },
    { src: 'assets/img/p2.webp', alt: 'Palmilha Soft — principais benefícios' },
    { src: 'assets/img/p3.webp', alt: 'Palmilha Soft — tecnologia anti-impacto' },
    { src: 'assets/img/p4.webp', alt: 'Palmilha Soft — alívio das dores' },
    { src: 'assets/img/p5.webp', alt: 'Palmilha Soft — apoio para fascite plantar' }
  ];
  var gIndex = 0;

  function buildGallery() {
    var thumbs = $('#thumbs');
    if (!thumbs) return;
    thumbs.innerHTML = GALLERY.map(function (g, i) {
      return '<button type="button" class="' + (i === 0 ? 'is-active' : '') + '" data-i="' + i + '" aria-label="Ver imagem ' + (i + 1) + '">' +
             '<img src="' + g.src + '" alt="" loading="lazy"></button>';
    }).join('');
    thumbs.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) showImage(+b.dataset.i);
    });
    $$('.gallery__nav').forEach(function (b) {
      b.addEventListener('click', function () { showImage(gIndex + (+b.dataset.g)); });
    });
  }

  function showImage(i) {
    gIndex = (i + GALLERY.length) % GALLERY.length;
    var main = $('#gMain');
    main.style.opacity = '0';
    setTimeout(function () {
      main.src = GALLERY[gIndex].src;
      main.alt = GALLERY[gIndex].alt;
      main.style.opacity = '1';
    }, 140);
    $$('#thumbs button').forEach(function (b, k) { b.classList.toggle('is-active', k === gIndex); });
  }

  /* --- lupa: a imagem segue o cursor --- */
  function galleryZoom() {
    var stage = $('#zoomStage');
    if (!stage) return;
    var img = $('#gMain');
    var touch = window.matchMedia('(hover:none)').matches;

    if (!touch) {
      stage.addEventListener('mouseenter', function () { stage.classList.add('is-zoom'); });
      stage.addEventListener('mouseleave', function () {
        stage.classList.remove('is-zoom');
        img.style.transformOrigin = 'center center';
      });
      stage.addEventListener('mousemove', function (e) {
        if (!stage.classList.contains('is-zoom')) return;
        var r = stage.getBoundingClientRect();
        var x = ((e.clientX - r.left) / r.width) * 100;
        var y = ((e.clientY - r.top) / r.height) * 100;
        img.style.transformOrigin = x + '% ' + y + '%';
      });
    }

    /* clique = tela cheia */
    stage.addEventListener('click', function (e) {
      if (e.target.closest('.gallery__nav')) return;
      openLightbox(GALLERY.map(function (g) {
        return { type: 'img', src: g.src, cap: '<b>Palmilha Soft</b> · ' + g.alt };
      }), gIndex);
    });
  }

  /* =========================================================
     3) BUYBOX (tamanho + kit + preço + botões)
     ========================================================= */
  function buildKits() {
    var box = $('#kits');
    if (!box) return;
    box.innerHTML = KITS.map(function (k, i) {
      var unit = k.price / k.qty;
      var off  = Math.round((1 - k.price / k.old) * 100);
      return '' +
        '<button type="button" class="kit' + (i === state.kit ? ' is-on' : '') + '" data-k="' + i + '">' +
          '<span class="kit__radio"></span>' +
          '<span>' +
            '<span class="kit__name">' + k.name +
              (k.tag ? ' <span class="tag ' + k.tagClass + '">' + k.tag + '</span>' : '') +
            '</span>' +
            '<span class="kit__unit">' + (k.qty > 1 ? '<b>' + brl(unit) + '</b> por par · ' : '') + off + '% de desconto</span>' +
          '</span>' +
          '<span class="kit__prices">' +
            '<span class="kit__now">' + brl(k.price) + '</span><br>' +
            '<span class="kit__was">' + brl(k.old) + '</span>' +
          '</span>' +
        '</button>';
    }).join('');

    box.addEventListener('click', function (e) {
      var b = e.target.closest('.kit');
      if (!b) return;
      state.kit = +b.dataset.k;
      $$('.kit', box).forEach(function (x, i) { x.classList.toggle('is-on', i === state.kit); });
      render();
    });
  }

  function bindSizes() {
    var box = $('#sizes');
    if (!box) return;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('.size');
      if (!b) return;
      state.size = b.dataset.size;
      $$('.size', box).forEach(function (x) { x.classList.toggle('is-on', x === b); });
      render();
    });
  }

  function render() {
    var k = KITS[state.kit];
    var off = Math.round((1 - k.price / k.old) * 100);
    var url = checkoutURL();

    $('#pNow').textContent  = brl(k.price);
    $('#pWas').textContent  = brl(k.old);
    $('#pOff').textContent  = off + '% OFF';
    $('#pInst').textContent = (k.qty > 1 ? 'Sai por ' + brl(k.price / k.qty) + ' cada par · ' : '') +
                              'Cartão de crédito ou PIX';
    $('#badgeOff').textContent = '−' + off + '% HOJE';

    $('#btnBuy').setAttribute('href', url);
    $('#sBuy').setAttribute('href', url);
    $('#sNow').textContent  = brl(k.price);
    $('#sInfo').textContent = k.name.toLowerCase() + ' · ' + YAMPI.skus[state.size].short;
  }

  /* =========================================================
     4) MARQUEE
     ========================================================= */
  function buildMarquee() {
    var row = $('#marquee');
    if (!row) return;
    var items = [
      { i: 'assets/img/mark-1.webp', t: 'Mais conforto = mais qualidade de vida' },
      { i: 'assets/img/mark-2.webp', t: 'Cuidado completo para seus pés' },
      { i: 'assets/img/mark-3.webp', t: 'Não negociamos qualidade' },
      { i: 'assets/img/mark-4.webp', t: 'Agilidade, praticidade e garantia' }
    ];
    /* Sem loading="lazy" aqui de propósito: a faixa é bem mais larga que a tela
       e os itens entram em cena por uma animação CSS. O navegador só avalia
       imagem lazy contra a viewport e NÃO reavalia por causa de transform, então
       tudo que começa fora da tela nunca carregaria. São 4 ícones (~35 KB). */
    var html = items.map(function (x) {
      return '<span class="marquee__i"><img src="' + x.i + '" alt="" width="28" height="28">' + x.t + '</span>';
    }).join('');
    row.innerHTML = html + html + html + html;   /* duplicado para o loop contínuo */
  }

  /* =========================================================
     5) DEPOIMENTOS COM FOTO (UGC)
     ========================================================= */
  var REVIEWS = [
    { img: 'rev-maria.webp',   who: 'Maria, 37 anos',    t: 'Achei que fosse só mais uma palmilha comum da internet, mas me surpreendi muito. O conforto é absurdo. Coloquei no tênis e parecia que meu pé estava finalmente em um SPA, de tão confortável que ficou o tênis.' },
    { img: 'rev-carla31.webp', who: 'Carla, 31 anos',    t: 'Sou técnica de enfermagem e vivo correndo no hospital. Já chegava em casa mancando de tanta dor. A SoftPés me surpreendeu, a palmilha reduziu MUITO o impacto. A entrega foi super rápida. Hoje levo até um par extra na mochila.' },
    { img: 'rev-carla52.webp', who: 'Carla, 52 anos',    t: 'Tenho fascite plantar e minhas manhãs eram horríveis. Eu levantava da cama e parecia que estava pisando em agulhas. Já tinha tentado várias palmilhas de farmácia e nenhuma ajudou. A Palmilha Soft foi a primeira que senti diferença de verdade.' },
    { img: 'rev-mariana.webp', who: 'Mariana, 34 anos',  t: 'Trabalho em farmácia e fico praticamente o dia inteiro em pé. Eu chegava em casa com os pés queimando e uma dor absurda no calcanhar. A sensação ao pisar mudou muito, parece que diminui bastante o impacto. Termino o expediente muito mais confortável.' },
    { img: 'rev-katia.webp',   who: 'Katia, 36 anos',    t: 'Tenho esporão no calcanhar e qualquer caminhada já virava um sofrimento. Minha filha comprou a Palmilha Soft para mim e eu gostei muito mais do que imaginava. O material é macio, confortável e realmente ajuda a aliviar o impacto ao andar.' },
    { img: 'rev-livia.webp',   who: 'Lívia, 33 anos',    t: 'Achei que seria só mais uma propaganda da internet, mas me surpreendi bastante. A palmilha é muito confortável e não deixa o tênis apertado igual outras que já comprei. Uso o dia inteiro no trabalho e sinto menos dores no fim do dia.' },
    { img: 'rev-solange.webp', who: 'Solange, 51 anos',  t: 'Eu acordava com muita dor no calcanhar e achava que era normal por causa da idade. Depois de usar a Palmilha Soft percebi o quanto o impacto do calçado influencia. Me ajudou bastante no conforto do dia a dia.' },
    { img: 'rev-fabio.webp',   who: 'Fábio, 38 anos',    t: 'Sempre gostei de caminhar, mas depois que comecei a ganhar peso passei a sentir muita dor nos pés e no joelho. Comprei a Palmilha Soft para testar e hoje uso em todos os meus tênis. Me ajudou muito na sensação de impacto ao caminhar.' },
    { img: 'rev-roberta.webp', who: 'Roberta, 28 anos',  t: 'A primeira coisa que percebi foi como ela deixa a pisada mais macia. Parece simples, mas isso muda completamente o dia quando você passa horas em pé. Hoje não consigo mais usar tênis sem ela.' },
    { img: 'rev-sofia.webp',   who: 'Sofia, 34 anos',    t: 'Meu problema não era constante, mas sempre que eu saía ou caminhava mais sentia dor no pé e muito cansaço. Depois da Palmilha Soft percebi muito mais conforto no dia a dia, principalmente em tênis mais duros.' },
    { img: 'rev-rita.webp',    who: 'Rita, 45 anos',     t: 'Sofria muito com fascite plantar, principalmente de manhã quando levantava da cama. A Palmilha Soft ajudou muito a aliviar aquela dor forte ao pisar.' }
  ];

  var STAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.3 6.8.8-5 4.7 1.3 6.8L12 17.3 6 20.6l1.3-6.8-5-4.7 6.8-.8z"/></svg>';

  /* carrossel em loop infinito: o conteúdo é duplicado e a faixa
     desliza -50%, então a emenda nunca aparece */
  function buildReviews() {
    var track = $('#revTrack');
    var rail = $('#revRail');
    if (!track) return;

    /* Mesmo motivo da faixa de selos: a trilha tem ~6300px e os cards entram
       por animação CSS. Com loading="lazy" só o primeiro card carregava e os
       outros deslizavam vazios — era isso que sumia no celular.
       São 11 fotos de ~63 KB, então carregar direto sai barato. */
    var card = function (r, i) {
      return '' +
        '<article class="rev" data-rev="' + i + '">' +
          '<img src="assets/img/' + r.img + '" alt="Foto enviada por ' + r.who + '" width="300" height="375" decoding="async">' +
          '<div class="rev__b">' +
            '<div class="rev__top">' +
              '<span class="rev__who">' + r.who + '</span>' +
              '<span class="rev__stars">' + STAR + STAR + STAR + STAR + STAR + '</span>' +
            '</div>' +
            '<p class="rev__t">' + r.t + '</p>' +
            '<span class="rev__ok">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>' +
              'Recomendo este produto' +
            '</span>' +
          '</div>' +
        '</article>';
    };

    var once = REVIEWS.map(card).join('');
    track.innerHTML = once + once;   /* 2 cópias = loop perfeito com translateX(-50%) */

    track.addEventListener('click', function (e) {
      var c = e.target.closest('.rev');
      if (!c) return;
      openLightbox(REVIEWS.map(function (r) {
        return { type: 'img', src: 'assets/img/' + r.img, cap: '<b>' + r.who + '</b> — ' + r.t };
      }), +c.dataset.rev);
    });

    /* pausa ao tocar (mobile) */
    rail.addEventListener('touchstart', function () { rail.classList.add('is-paused'); }, { passive: true });
    rail.addEventListener('touchend', function () {
      setTimeout(function () { rail.classList.remove('is-paused'); }, 2500);
    }, { passive: true });
  }

  /* =========================================================
     5b) VÍDEOS DA LOJA — carrossel infinito + player
     ========================================================= */
  var VIDEOS = [
    { f: 'video-1.mp4',          t: 'Chegou em casa',        s: 'Unboxing da Palmilha Soft' },
    { f: 'video-2.mp4',          t: 'Teste no tênis',        s: 'Como fica no calçado do dia a dia' },
    { f: 'video-3.mp4',          t: 'Flexibilidade real',    s: 'Dobra, torce e volta ao formato' },
    { f: 'video-4.mp4',          t: 'Amortecimento',         s: 'Tecnologia anti-impacto de perto' },
    { f: 'video-5.mp4',          t: 'Quem usa aprova',       s: 'Relato de cliente' },
    { f: 'video-6.mp4',          t: 'Dia inteiro em pé',     s: 'Rotina de trabalho com a palmilha' },
    { f: 'video-7.mp4',          t: 'Primeira impressão',    s: 'Abrindo a embalagem' },
    { f: 'video-8.mp4',          t: 'Encaixe perfeito',      s: 'Colocando no tênis' },
    { f: 'video-9.mp4',          t: 'Textura e material',    s: 'Detalhe do acabamento' },
    { f: 'video-10.mp4',         t: 'Antes e depois',        s: 'A diferença no conforto' },
    { f: 'video-principal.mp4',  t: 'Palmilha Soft',         s: 'Conheça o produto' }
  ];

  function buildVideos() {
    var track = $('#vidTrack');
    var rail = $('#vidRail');
    if (!track) return;

    var card = function (v, i) {
      return '' +
        '<div class="vcard" data-vid="' + i + '">' +
          '<video muted loop playsinline preload="metadata" src="assets/video/' + v.f + '#t=0.3"></video>' +
          '<span class="vcard__sound">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>' +
          '</span>' +
          '<span class="vcard__play">' +
            '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>' +
          '</span>' +
          '<span class="vcard__tag">' + v.t + '<span>' + v.s + '</span></span>' +
        '</div>';
    };

    var once = VIDEOS.map(card).join('');
    track.innerHTML = once + once;

    /* Prévia sem som ao passar o mouse.
       mouseover/mouseout também disparam ao mover o cursor ENTRE os filhos do
       mesmo card — sem checar o relatedTarget o vídeo pausava e reiniciava a
       cada movimento, causando engasgo. */
    track.addEventListener('mouseover', function (e) {
      var c = e.target.closest('.vcard');
      if (!c || (e.relatedTarget && c.contains(e.relatedTarget))) return;
      var v = $('video', c);
      if (v && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    });
    track.addEventListener('mouseout', function (e) {
      var c = e.target.closest('.vcard');
      if (!c || (e.relatedTarget && c.contains(e.relatedTarget))) return;   /* ainda dentro do card */
      var v = $('video', c);
      if (v) { v.pause(); v.currentTime = 0.3; }
    });

    /* clique = tela cheia com som */
    track.addEventListener('click', function (e) {
      var c = e.target.closest('.vcard');
      if (!c) return;
      openLightbox(VIDEOS.map(function (v) {
        return { type: 'video', src: 'assets/video/' + v.f, cap: '<b>' + v.t + '</b> — ' + v.s };
      }), +c.dataset.vid);
    });

    rail.addEventListener('touchstart', function () { rail.classList.add('is-paused'); }, { passive: true });
    rail.addEventListener('touchend', function () {
      setTimeout(function () { rail.classList.remove('is-paused'); }, 2500);
    }, { passive: true });
  }

  /* =========================================================
     5c) LIGHTBOX (imagens e vídeos)
     ========================================================= */
  var lbItems = [], lbIndex = 0, lbVoltarPara = null;

  function openLightbox(items, index) {
    lbItems = items || [];
    lbIndex = index || 0;
    if (!lbItems.length) return;
    lbVoltarPara = document.activeElement;          /* para devolver o foco ao fechar */
    var lb = $('#lb');
    lb.classList.add('is-on');
    lb.removeAttribute('aria-hidden');
    document.body.classList.add('lb-open');
    renderLightbox();
    $('#lbClose').focus();
  }

  function closeLightbox() {
    var lb = $('#lb');
    lb.classList.remove('is-on');
    lb.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lb-open');
    $('#lbStage').innerHTML = '';                   /* interrompe o vídeo */
    if (lbVoltarPara && lbVoltarPara.focus) lbVoltarPara.focus();
    lbVoltarPara = null;
  }

  function renderLightbox() {
    var it = lbItems[lbIndex];
    var stage = $('#lbStage');
    stage.innerHTML = it.type === 'video'
      ? '<video src="' + it.src + '" controls autoplay playsinline preload="auto"></video>'
      : '<img src="' + it.src + '" alt="">';
    $('#lbCap').innerHTML = (it.cap || '') +
      '<br><span style="opacity:.6;font-size:12.5px">' + (lbIndex + 1) + ' de ' + lbItems.length + '</span>';
    var single = lbItems.length < 2;
    $$('.lb__nav').forEach(function (b) { b.style.display = single ? 'none' : 'grid'; });
  }

  function stepLightbox(d) {
    lbIndex = (lbIndex + d + lbItems.length) % lbItems.length;
    renderLightbox();
  }

  function bindLightbox() {
    var lb = $('#lb');
    if (!lb) return;
    $('#lbClose').addEventListener('click', closeLightbox);
    $$('[data-lb]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); stepLightbox(+b.dataset.lb); });
    });
    lb.addEventListener('click', function (e) {
      if (e.target === lb || e.target.id === 'lbStage') closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-on')) return;
      if (e.key === 'Escape') { closeLightbox(); return; }
      if (e.key === 'ArrowLeft') { stepLightbox(-1); return; }
      if (e.key === 'ArrowRight') { stepLightbox(1); return; }

      /* prende o Tab dentro do lightbox enquanto ele estiver aberto */
      if (e.key !== 'Tab') return;
      var foco = $$('button, [href], video[controls]', lb)
                 .filter(function (el) { return el.offsetParent !== null; });
      if (!foco.length) return;
      var primeiro = foco[0], ultimo = foco[foco.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    });
  }

  /* passos e instagram também abrem em tela cheia */
  function bindImageZoom() {
    var steps = $$('.step img');
    $$('.step').forEach(function (s, i) {
      s.addEventListener('click', function () {
        openLightbox(steps.map(function (img) {
          return { type: 'img', src: img.getAttribute('src'), cap: '<b>Como usar a Palmilha Soft</b>' };
        }), i);
      });
    });
    /* os cards do Instagram são <button>: abrem a foto ampliada.
       O link de verdade para o perfil fica no botão abaixo da grade. */
    var insta = $$('.insta__grid button');
    insta.forEach(function (b, i) {
      b.addEventListener('click', function () {
        openLightbox(insta.map(function (x) {
          return { type: 'img', src: $('img', x).getAttribute('src'), cap: '<b>Momento Softpés</b> — @softpes' };
        }), i);
      });
    });
  }

  /* =========================================================
     5d) MAPA DA DOR — clique na região do pé
     ========================================================= */
  var ZONAS = {
    dedos: {
      zona: 'Entre os dedos',
      nome: 'Neuroma de Morton',
      icone: '<path d="M13 2L3 14h9l-1 8 10-12h-9z"/>',
      desc: 'Espessamento do tecido ao redor de um nervo no antepé, geralmente entre os dedos, o que causa dor, queimação e formigamento.',
      sintomas: [
        'Queimação ou choque na base dos dedos',
        'Formigamento e dormência nos dedos',
        'Sensação de ter uma pedra dentro do sapato',
        'Piora com calçado apertado ou salto'
      ],
      ajuda: 'O sistema de amortecimento <b>reduz a pressão sobre os metatarsos</b>, aliviando a compressão sobre o nervo a cada passo.'
    },
    metatarso: {
      zona: 'Base dos dedos',
      nome: 'Metatarsalgia',
      icone: '<circle cx="12" cy="12" r="9"/><path d="M12 8v4l3 2"/>',
      desc: 'Dor na parte da frente do pé, na região abaixo dos dedos, causada pela sobrecarga excessiva nessa área.',
      sintomas: [
        'Dor tipo pontada ao apoiar o pé',
        'Sensação de caminhar sobre pedras',
        'Piora depois de horas em pé ou caminhando',
        'Calosidade na sola, abaixo dos dedos'
      ],
      ajuda: 'A estrutura da palmilha <b>distribui o peso por toda a planta</b> em vez de concentrar a carga no antepé.'
    },
    arco: {
      zona: 'Sola e arco',
      nome: 'Fascite Plantar',
      icone: '<path d="M4 18s2-9 8-9 8 9 8 9"/><path d="M12 3v3"/><circle cx="12" cy="18" r="2.5"/>',
      desc: 'Condição inflamatória dolorosa que afeta a fáscia plantar, um tecido espesso na sola do pé que liga o osso do calcanhar aos dedos.',
      sintomas: [
        'Dor forte nos primeiros passos da manhã',
        'Ardência ou fisgada ao longo da sola',
        'Piora ao levantar depois de ficar sentado',
        'Incômodo ao andar descalço'
      ],
      ajuda: 'O <b>apoio do arco</b> diminui a tensão sobre a fáscia e o amortecimento absorve o impacto que a inflama.'
    },
    calcanhar: {
      zona: 'Calcanhar',
      nome: 'Esporão de Calcâneo',
      icone: '<path d="M3 20h18"/><path d="M7 20V9l5-5 5 5v11"/><path d="M12 4v6"/>',
      desc: 'Crescimento ósseo em forma de ponta no osso do calcanhar (calcâneo), geralmente causado por estresse excessivo na fáscia plantar.',
      sintomas: [
        'Dor aguda e localizada no calcanhar',
        'Piora ao pisar em piso duro',
        'Dor logo nos primeiros passos do dia',
        'Sensação de espinho ao apoiar o pé'
      ],
      ajuda: 'A <b>concha do calcanhar</b> amortece exatamente o ponto onde o impacto se concentra ao pisar.'
    }
  };

  function painMap() {
    var wrap = $('#painmap');
    var panel = $('#pmPanel');
    if (!wrap || !panel) return;

    var intro = '' +
      '<div class="pm-card pm-card--intro">' +
        '<div class="pm-card__ic">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M9 11.5V5a1.8 1.8 0 013.6 0v6"/><path d="M12.6 11V9.2a1.8 1.8 0 013.6 0V12"/>' +
          '<path d="M16.2 11.4v-1a1.8 1.8 0 013.6 0V16a5 5 0 01-5 5h-2a5 5 0 01-4.4-2.6l-2.6-4.7a1.8 1.8 0 013.1-1.8L9 13.6"/></svg>' +
        '</div>' +
        '<h3>Onde dói no seu pé?</h3>' +
        '<p>Toque em um dos pontos marcados no desenho  ou use os botões abaixo dele  para ver qual problema costuma causar dor naquela região.</p>' +
      '</div>';

    function card(k) {
      var z = ZONAS[k];
      return '' +
        '<article class="pm-card">' +
          '<div class="pm-card__top">' +
            '<div class="pm-card__ic">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + z.icone + '</svg>' +
            '</div>' +
            '<div>' +
              '<span class="pm-card__zona">' + z.zona + '</span>' +
              '<h3>' + z.nome + '</h3>' +
            '</div>' +
          '</div>' +
          '<p class="pm-card__desc">' + z.desc + '</p>' +
          '<div class="pm-card__block">' +
            '<div class="pm-card__lbl">Sinais mais comuns</div>' +
            '<ul class="pm-card__sint">' + z.sintomas.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ul>' +
          '</div>' +
          '<div class="pm-card__help">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4.5 8-11V5l-8-3-8 3v6c0 6.5 8 11 8 11z"/><path d="M9 12l2 2 4-4"/></svg>' +
            '<p><b>Como a Palmilha Soft ajuda:</b> ' + z.ajuda + '</p>' +
          '</div>' +
          '<a href="#hero" class="btn btn--buy"><span class="btn__shine"></span>QUERO ALIVIAR ESSA DOR</a>' +
        '</article>';
    }

    function pick(k) {
      if (!ZONAS[k]) return;
      panel.innerHTML = card(k);
      wrap.classList.add('has-pick');
      $$('.pm-hot', wrap).forEach(function (g) {
        var on = g.dataset.zone === k;
        g.classList.toggle('is-on', on);
        g.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      $$('#pmChips button').forEach(function (b) {
        b.classList.toggle('is-on', b.dataset.zone === k);
      });

      /* no celular o painel fica abaixo do pé — leva o resultado até a tela */
      if (window.matchMedia('(max-width:1080px)').matches) {
        var r = panel.getBoundingClientRect();
        if (r.top > window.innerHeight - 120 || r.bottom < 120) {
          panel.scrollIntoView(menosMovimento ? { block: 'center' } : { behavior: 'smooth', block: 'center' });
        }
      }
    }

    panel.innerHTML = intro;

    /* os pontos e os atalhos já são <button>, então o clique basta */
    wrap.addEventListener('click', function (e) {
      var t = e.target.closest('[data-zone]');
      if (t && t.dataset.zone) pick(t.dataset.zone);
    });
  }

  /* =========================================================
     6) FAQ
     ========================================================= */
  var FAQ = [
    {
      q: 'Serve em qualquer calçado?',
      a: '<b>Sim.</b> A Palmilha Soft serve para praticamente qualquer tipo de calçado e foi desenvolvida para se adaptar facilmente ao uso diário. Está disponível em dois tamanhos: <b>M (33 ao 38)</b> e <b>G (39 ao 44)</b>.<br><br>Além disso, a palmilha possui linha de recorte na parte traseira, permitindo o ajuste preciso ao tamanho do calçado, sem perder o conforto ou o amortecimento.'
    },
    {
      q: 'Precisa cortar para ajustar?',
      a: '<b>Não obrigatoriamente.</b> A Palmilha Soft já vem pronta para uso, mas conta com linhas de recorte na parte traseira para quem deseja um ajuste mais preciso ao calçado.<ul><li>Se o tamanho encaixar bem no calçado, não é necessário cortar.</li><li>Caso o calçado seja mais justo ou tenha formato diferente, basta recortar seguindo as linhas indicadas.</li></ul>'
    },
    {
      q: 'Quanto tempo dura?',
      a: 'A Palmilha Soft possui durabilidade estimada de <b>12 a 24 meses</b>, dependendo da frequência de uso e dos cuidados no dia a dia. Para garantir maior vida útil:<ul><li>Nunca utilizar a palmilha úmida ou molhada</li><li>Usar sempre em calçados adequados, com espaço interno compatível</li><li>Evitar exposição prolongada ao sol ou calor excessivo</li><li>Realizar a limpeza apenas à mão, com sabão neutro</li></ul>'
    },
    {
      q: 'Posso usar todos os dias?',
      a: '<b>Sim.</b> Ela foi desenvolvida para uso contínuo, inclusive por quem passa muitas horas em pé, caminha com frequência, trabalha em movimento ou busca mais conforto no dia a dia.<br><br>O material é flexível, respirável e com sistema de amortecimento, o que permite o uso diário sem causar desconforto. Para melhores resultados, utilize sempre em calçados adequados e secos.'
    },
    {
      q: 'Ajuda em casos de dor no calcanhar ou fascite?',
      a: '<b>Sim.</b> A Palmilha Soft foi desenvolvida com sistema de amortecimento e tecnologia anti-impacto, que auxiliam na redução da pressão na região do calcanhar e da sola do pé — áreas mais afetadas nesses casos. Além disso, a palmilha:<ul><li>Ajuda a absorver o impacto ao caminhar</li><li>Contribui para melhor distribuição do peso corporal</li><li>Reduz o desconforto causado por fascite plantar, esporão e sobrecarga diária</li></ul>'
    },
    {
      q: 'Serve para usar em botas ou calçados fechados?',
      a: '<b>Sim.</b> Ela possui design fino, flexível e adaptável, o que facilita o encaixe em botas, sapatos fechados, calçados de trabalho e tênis do dia a dia.<br><br>Para melhor ajuste, verifique o espaço interno do calçado e, se necessário, ajuste a palmilha pelas linhas de recorte.'
    },
    {
      q: 'Preciso tirar a palmilha original do calçado?',
      a: '<b>Não é obrigatório.</b><ul><li>Se o calçado for muito justo ou apertado, recomendamos retirar a palmilha original antes de colocar a Palmilha Soft, garantindo melhor encaixe.</li><li>Se você testar e o calçado ficar confortável, a Palmilha Soft pode ser usada sobre a palmilha original, sem problemas.</li></ul>O mais importante é que o calçado não fique apertado.'
    },
    {
      q: 'É possível lavar a palmilha?',
      a: '<b>Sim</b>, desde que seja feita da forma correta:<ul><li>Lavar à mão, com água fria e sabão neutro</li><li>Não utilizar máquina de lavar</li><li>Não torcer</li><li>Secar à sombra, em local arejado</li></ul><b>Importante:</b> nunca utilize a palmilha úmida ou molhada dentro do calçado.'
    }
  ];

  function buildFAQ() {
    var list = $('#faqList');
    if (!list) return;
    list.innerHTML = FAQ.map(function (f, i) {
      return '' +
        '<div class="faq__i">' +
          '<button class="faq__q" type="button" aria-expanded="false" aria-controls="faq-' + i + '">' +
            f.q + '<span>+</span>' +
          '</button>' +
          '<div class="faq__a" id="faq-' + i + '"><div>' + f.a + '</div></div>' +
        '</div>';
    }).join('');

    list.addEventListener('click', function (e) {
      var btn = e.target.closest('.faq__q');
      if (!btn) return;
      var item = btn.parentElement;
      var body = $('.faq__a', item);
      var open = item.classList.contains('is-open');

      $$('.faq__i', list).forEach(function (x) {
        x.classList.remove('is-open');
        $('.faq__a', x).style.maxHeight = null;
        $('.faq__q', x).setAttribute('aria-expanded', 'false');
      });

      if (!open) {
        item.classList.add('is-open');
        body.style.maxHeight = body.scrollHeight + 'px';
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  /* =========================================================
     7) TOPBAR ROTATIVA
     ========================================================= */
  function rotateTopbar() {
    var items = $$('#topbar .topbar__item');
    if (items.length < 2) return;
    var i = 0;
    setInterval(function () {
      items[i].classList.remove('is-on');
      i = (i + 1) % items.length;
      items[i].classList.add('is-on');
    }, 3800);
  }

  /* =========================================================
     8) SCROLL: header, barra fixa, animações, dials, gifs
     ========================================================= */
  function scrollFX() {
    var header = $('#header');
    var bar = $('#stickybar');
    var hero = $('#hero');
    var prog = $('#progressBar');
    var top = $('#toTop');

    function onScroll() {
      var y = window.scrollY;
      header.classList.toggle('is-stuck', y > 8);

      if (bar && hero) bar.classList.toggle('is-on', hero.getBoundingClientRect().bottom < 60);
      if (top) top.classList.toggle('is-on', y > 900);

      if (prog) {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        prog.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (top) top.addEventListener('click', function () {
      window.scrollTo(menosMovimento ? { top: 0 } : { top: 0, behavior: 'smooth' });
    });
  }

  /* menu do topo destaca a seção que está na tela */
  function scrollSpy() {
    var links = $$('#nav a[href^="#"]');
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) {
      var s = document.querySelector(a.getAttribute('href'));
      if (s) map[s.id] = a;
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('is-active'); });
        if (map[en.target.id]) map[en.target.id].classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { io.observe(document.getElementById(id)); });
  }

  function reveal() {
    var alvos = $$('.rise');
    var mostrarTudo = function () { alvos.forEach(function (el) { el.classList.add('is-in'); }); };

    if (!('IntersectionObserver' in window)) { mostrarTudo(); return; }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    alvos.forEach(function (el) { io.observe(el); });

    /* Rede de segurança: se em 3s nada tiver sido revelado, o observer não está
       funcionando neste navegador — mostra tudo em vez de deixar a página vazia. */
    setTimeout(function () {
      if (!document.querySelector('.rise.is-in')) mostrarTudo();
    }, 3000);
  }

  function dials() {
    var els = $$('.dial');
    if (!els.length) return;
    var run = function (d) {
      var v = +d.dataset.v;
      var circle = $('.fgc', d);
      var num = $('.dial__n', d);
      var C = 2 * Math.PI * 60;                 /* r = 60 */
      circle.style.strokeDasharray = C;
      circle.style.strokeDashoffset = C - (C * v / 100);
      var n = 0;
      var step = Math.max(1, Math.round(v / 40));
      var t = setInterval(function () {
        n += step;
        if (n >= v) { n = v; clearInterval(t); }
        num.textContent = n + '%';
      }, 28);
    };
    if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: .5 });
    els.forEach(function (d) { io.observe(d); });
  }

  /* As animações dos benefícios são MP4 com poster.
     O poster (JPG leve) aparece na hora e continua visível mesmo sem JS.
     preload="metadata" baixa só o cabeçalho; o vídeo toca quando o card entra na tela
     e pausa ao sair — nada de 4 vídeos rodando juntos gastando bateria.

     Antes eram WebP animados: o de "anti-impacto" tinha 220 quadros e o de
     "flexível" 137, e o celular não dava conta de decodificar — ficavam em
     branco. Em MP4 o mesmo conteúdo saiu de 11 MB para 130 KB. */
  function videosBeneficio() {
    var vids = $$('.ben__vid');
    if (!vids.length) return;

    /* Chamar play() já dispara o download sozinho, mesmo com preload="none".
       Mexer no preload e chamar play() no mesmo instante fazia o navegador
       abortar o carregamento (AbortError) e o vídeo nunca começava. */
    var tocar = function (v) {
      var p = v.play();
      if (p && p.catch) p.catch(function () {});   /* se o navegador barrar, fica o poster */
    };

    if (!('IntersectionObserver' in window)) { vids.forEach(tocar); return; }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) tocar(en.target);
        else en.target.pause();
      });
    }, { threshold: .25 });
    vids.forEach(function (v) { io.observe(v); });
  }

  /* menu mobile de verdade — antes o botão só rolava até o topo e não havia
     como chegar nas seções pelo celular, já que o menu fica escondido */
  function burger() {
    var b = $('#burger');
    var nav = $('#nav');
    if (!b || !nav) return;

    function fechar() {
      nav.classList.remove('is-open');
      b.classList.remove('is-open');
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-label', 'Abrir menu');
    }
    function abrir() {
      nav.classList.add('is-open');
      b.classList.add('is-open');
      b.setAttribute('aria-expanded', 'true');
      b.setAttribute('aria-label', 'Fechar menu');
    }

    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (nav.classList.contains('is-open')) fechar(); else abrir();
    });
    nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') fechar(); });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && e.target !== b) fechar();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { fechar(); b.focus(); }
    });
  }

  /* o max-height do FAQ é calculado em pixels; ao girar ou redimensionar a tela
     o texto reflui e o valor antigo cortava o conteúdo */
  function faqResize() {
    var t;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        var aberto = $('.faq__i.is-open');
        if (!aberto) return;
        var corpo = $('.faq__a', aberto);
        corpo.style.maxHeight = corpo.scrollHeight + 'px';
      }, 150);
    });
  }

  /* =========================================================
     INIT
     ========================================================= */
  document.addEventListener('DOMContentLoaded', function () {
    buildGallery();
    galleryZoom();
    buildKits();
    bindSizes();
    buildMarquee();
    buildVideos();
    buildReviews();
    painMap();
    buildFAQ();
    bindLightbox();
    bindImageZoom();
    render();
    rotateTopbar();
    scrollFX();
    scrollSpy();
    reveal();
    dials();
    burger();
    faqResize();
    videosBeneficio();
  });
})();
