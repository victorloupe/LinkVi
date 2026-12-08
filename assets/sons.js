// Sons próprios do LinksVi, para não confundir com os avisos do celular.
// Gerados na hora (Web Audio), sem arquivo para baixar.
//   LinksViSom.novoPedido()  → "plim-plim-plom" subindo: chegou pedido de horário
//   LinksViSom.pagamento()   → "tlin-tlin" de moeda: recebimento anotado
//   LinksViSom.aprovado()    → "ti-ding" curto subindo: horário aprovado
//   LinksViSom.atendido()    → "toc" macio: marcado como atendido
//   LinksViSom.cancelado()   → duas notas descendo, baixinho: recusado/cancelado/faltou
//   LinksViSom.desfeito()    → "blup" descendo: desfez recebimento / removeu bloqueio
//   LinksViSom.salvo()       → "tic-tic" leve: salvou, bloqueou horário
//   LinksViSom.copiado()     → "tic" curtinho: copiou código ou link
//   LinksViSom.status(s)     → escolhe o som certo pela nova situação do horário
// O navegador só deixa tocar depois do primeiro toque na página: o som é
// destravado sozinho no primeiro toque/tecla.
(function () {
  var ctx = null, OFF_KEY = 'lv_som_off';
  function getCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    return ctx;
  }
  function unlock() {
    var c = getCtx();
    if (!c) return;
    if (c.state === 'suspended') c.resume().catch(function () {});
    // Um som mudo de 1 amostra termina de liberar o áudio no iPhone
    try { var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {}
  }
  ['pointerdown', 'touchend', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function once() { unlock(); window.removeEventListener(ev, once, true); }, true);
  });

  function off() { try { return localStorage.getItem(OFF_KEY) === '1'; } catch (e) { return false; } }

  // Uma nota com ataque rápido e queda suave, com um harmônico para soar "sino"
  function note(c, freq, at, dur, vol, type) {
    var o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    o2.type = 'sine'; o2.frequency.value = freq * 2.01;
    g2.gain.value = 0.18;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(c.destination);
    o.start(at); o2.start(at); o.stop(at + dur + 0.05); o2.stop(at + dur + 0.05);
  }
  function play(notes) {
    if (off()) return false;
    var c = getCtx();
    if (!c) return false;
    if (c.state === 'suspended') c.resume().catch(function () {});
    var t = c.currentTime + 0.03;
    notes.forEach(function (n) { note(c, n[0], t + n[1], n[2], n[3], n[4]); });
    return true;
  }
  function buzz(pattern) { try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {} }

  window.LinksViSom = {
    // Vibrações diferentes para cada aviso (Android)
    VIB_PEDIDO: [90, 70, 90, 70, 260],
    VIB_PAGAMENTO: [40, 50, 40],
    novoPedido: function () {
      buzz(this.VIB_PEDIDO);
      return play([
        [784, 0.00, 0.35, 0.32, 'triangle'],   // G5
        [988, 0.14, 0.35, 0.32, 'triangle'],   // B5
        [1319, 0.28, 0.75, 0.36, 'triangle']   // E6
      ]);
    },
    pagamento: function () {
      buzz(this.VIB_PAGAMENTO);
      return play([
        [1568, 0.00, 0.16, 0.22, 'square'],    // G6 curtinho
        [2093, 0.08, 0.55, 0.26, 'sine'],      // C7 brilhando
        [2637, 0.16, 0.45, 0.12, 'sine']       // E7
      ]);
    },
    aprovado: function () {
      buzz([30, 40, 70]);
      return play([
        [1047, 0.00, 0.22, 0.28, 'triangle'],  // C6
        [1568, 0.09, 0.55, 0.32, 'triangle']   // G6
      ]);
    },
    atendido: function () {
      buzz(25);
      return play([[880, 0.00, 0.28, 0.24, 'sine']]);   // A5
    },
    cancelado: function () {
      buzz(60);
      return play([
        [523, 0.00, 0.22, 0.20, 'sine'],        // C5
        [392, 0.12, 0.40, 0.20, 'sine']         // G4
      ]);
    },
    desfeito: function () {
      buzz(40);
      return play([
        [784, 0.00, 0.16, 0.20, 'triangle'],    // G5
        [587, 0.08, 0.32, 0.20, 'triangle']     // D5
      ]);
    },
    salvo: function () {
      buzz(20);
      return play([
        [1175, 0.00, 0.12, 0.20, 'sine'],       // D6
        [1760, 0.07, 0.30, 0.22, 'sine']        // A6
      ]);
    },
    copiado: function () {
      return play([[2349, 0.00, 0.09, 0.14, 'sine']]);   // D7
    },
    status: function (st) {
      if (st === 'confirmado') return this.aprovado();
      if (st === 'concluido') return this.atendido();
      if (st === 'recusado' || st === 'cancelado' || st === 'faltou') return this.cancelado();
      return false;
    },
    ligado: function () { return !off(); },
    ligar: function (on) { try { if (on) localStorage.removeItem(OFF_KEY); else localStorage.setItem(OFF_KEY, '1'); } catch (e) {} },
    unlock: unlock
  };
})();
