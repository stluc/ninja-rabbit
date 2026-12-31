// Telefono e tablet: pulsanti da toccare e gioco adattato allo schermo.
// Basato sul lavoro di Carlo. Va caricato dopo motore.js. Sul computer non cambia niente.
(function () {
  document.head.insertAdjacentHTML('beforeend', `<style>
  html { touch-action: manipulation; -webkit-text-size-adjust: 100%; }
  /* computer: il gioco riempie la finestra, senza deformarsi */
  body:not(.tocco) { margin: 0; overflow: hidden; }
  body:not(.tocco) #gioco { width: min(100vw - 6px, (100vh - 6px) * 4 / 3); height: auto; }
  #comandi, #croce, #azioni, #menu { display: none; }
  .tocco { --tasto: clamp(62px, 19vmin, 96px); --col: clamp(112px, 16vw, 160px); box-sizing: border-box; height: 100vh; height: 100dvh; margin: 0; overflow: hidden; display: grid;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
  .tocco #comandi { display: contents; }
  .tocco #menu, .tocco #croce, .tocco #azioni { display: flex; touch-action: none; }
  .tocco #azioni { flex-wrap: wrap; justify-content: flex-end; }
  #azioni #giu { border-color: #4dc3ff; }
  .tocco #gioco { grid-area: gioco; aspect-ratio: 4 / 3; border: 0; border-radius: 0; box-shadow: 0 0 0 2px #9bd66b; }
  #menu { grid-area: menu; gap: 8px; justify-content: center; }
  #croce { grid-area: croce; }
  #azioni { grid-area: azioni; gap: 14px; }
  .tocco:not([data-stato="gioco"]) #croce, .tocco:not([data-stato="gioco"]) #azioni { visibility: hidden; }
  #comandi button { box-sizing: border-box; padding: 0; color: #fff; background: rgba(255,255,255,0.13); border: 2px solid rgba(255,255,255,0.4);
    font: bold 12px Arial, sans-serif; display: flex; flex-direction: column; align-items: center; justify-content: center; touch-action: none; }
  #comandi button[hidden] { display: none; }
  #menu button { width: 44px; height: 44px; border-radius: 12px; font-size: 20px; }
  #comandi .spento { opacity: 0.45; }
  #croce button { width: var(--tasto); height: calc(var(--tasto) * 1.2); font-size: 30px; }
  #croce button:first-child { border-radius: 18px 0 0 18px; }
  #croce button:last-child { border-radius: 0 18px 18px 0; }
  #azioni button { width: var(--tasto); height: var(--tasto); border-radius: 50%; }
  #comandi .premuto { background: rgba(255,255,255,0.42); }
  @media (orientation: portrait) {
    .tocco { grid-template: "gioco gioco" auto "menu menu" auto "croce azioni" 1fr / 1fr 1fr; }
    .tocco #gioco { width: min(100vw, (100dvh - 200px) * 4 / 3); justify-self: center; }
    .tocco #menu { margin-top: 12px; }
    .tocco #croce { place-self: end start; margin: 0 0 24px 8px; }
    .tocco #azioni { place-self: end; margin: 0 8px 24px 0; max-width: calc(2 * var(--tasto) + 14px); }
  }
  /* telefono sdraiato: il gioco è alto quanto lo schermo, senza deformarsi; i pulsanti stanno nelle fasce ai lati */
  @media (orientation: landscape) {
    .tocco { --tasto: clamp(52px, 17vmin, 80px); --fascia: max(0px, (100vw - 100vh * 4 / 3) / 2); padding: 0; }
    @supports (height: 100dvh) { .tocco { --fascia: max(0px, (100vw - 100dvh * 4 / 3) / 2); } }
    .tocco #gioco { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(100vw, 100vh * 4 / 3); width: min(100vw, 100dvh * 4 / 3); height: auto; box-shadow: 0 0 0 1px #9bd66b; }
    .tocco #menu, .tocco #croce, .tocco #azioni { position: fixed; z-index: 1; }
    .tocco #menu { top: calc(env(safe-area-inset-top) + 8px); right: calc(env(safe-area-inset-right) + 6px); gap: 6px; flex-wrap: wrap; justify-content: flex-end; width: max(120px, var(--fascia) - 12px); }
    .tocco #menu button { width: 36px; height: 36px; }
    .tocco #croce { left: calc(env(safe-area-inset-left) + 6px); bottom: calc(env(safe-area-inset-bottom) + 10px); }
    .tocco #croce button { width: clamp(46px, var(--fascia) / 2 - 8px, var(--tasto)); }
    .tocco #azioni { right: calc(env(safe-area-inset-right) + 6px); bottom: calc(env(safe-area-inset-bottom) + 10px); flex-wrap: wrap-reverse; width: calc(2 * var(--tasto) + 8px); gap: 8px; }
    /* se le fasce sono strette i pulsanti finiscono un po' sopra il gioco: restano trasparenti */
    .tocco #croce button, .tocco #azioni button { background: rgba(255,255,255,0.08); text-shadow: 0 0 3px #000; }
    .tocco #croce button.premuto, .tocco #azioni button.premuto { background: rgba(255,255,255,0.42); }
  }
  #avviso { position: fixed; z-index: 2; left: 50%; top: 40%; transform: translate(-50%, -50%); width: min(80vw, 380px); padding: 14px; border-radius: 10px;
    background: rgba(0,0,0,0.9); border: 2px solid #9bd66b; color: #fff; font: 15px/1.4 Arial, sans-serif; text-align: center; }
  #avviso[hidden] { display: none; }
  </style>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="comandi">
    <div id="menu"><button id="esci" aria-label="Esci">✕</button><button id="riparti" aria-label="Ricomincia">↻</button><button id="pausa" aria-label="Pausa">II</button><button id="musica" aria-label="Musica">♪</button><button id="intero" aria-label="Schermo intero">⛶</button></div>
    <div id="croce"><button aria-label="Sinistra">◀</button><button aria-label="Destra">▶</button></div>
    <div id="azioni"><button id="lancia">✦<span>LANCIA</span></button><button id="salta">▲<span>SALTA</span></button><button id="giu">▼<span>GIÙ</span></button></div>
  </div><p id="avviso" hidden></p>`);

  // quando il gioco è grande il disegno ha più puntini, così resta nitido
  function nitido() {
    const scala = Math.max(1, Math.min(3, canvas.clientWidth * (window.devicePixelRatio || 1) / W));
    const larghezza = Math.round(W * scala);
    if (canvas.width === larghezza) return;
    canvas.width = larghezza; canvas.height = Math.round(H * scala);
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    disegna(performance.now());                          // cambiare misura cancella il disegno
  }
  new ResizeObserver(nitido).observe(canvas);

  const el = id => document.getElementById(id);
  function usaTocco(si) {
    if (tocco.attivo === si) return;
    tocco.attivo = si; tocco.sx = 0;
    document.body.classList.toggle('tocco', si);
  }
  usaTocco(matchMedia('(hover: none) and (pointer: coarse)').matches);
  window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') usaTocco(true); }, true);
  window.addEventListener('keydown', () => usaTocco(false), true);

  // ---------- Schermo intero ----------
  // Il browser lo permette solo quando giri il telefono o quando tocchi. iPhone non lo permette alle pagine web.
  const radice = document.documentElement, chiedi = radice.requestFullscreen || radice.webkitRequestFullscreen;
  const inIntero = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const comeApp = navigator.standalone || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches;   // aperto dall'icona
  const sdraiato = matchMedia('(orientation: landscape)');
  let nonVoglio = sessionStorage.getItem('niente-intero') === '1';             // chi esce col pulsante non viene rimesso dentro
  const scegli = no => { nonVoglio = no; sessionStorage.setItem('niente-intero', no ? '1' : '0'); };
  function intero() {
    if (!chiedi || comeApp || inIntero()) return;
    try { const r = chiedi.call(radice, { navigationUI: 'hide' }); if (r) r.catch(() => {}); } catch (e) {}
  }
  sdraiato.addEventListener('change', e => { if (e.matches && tocco.attivo) { scegli(false); intero(); } });
  // cambiando livello la pagina è nuova e lo schermo intero si perde: torna al primo tocco
  window.addEventListener('pointerup', e => { if (e.pointerType === 'touch' && sdraiato.matches && !nonVoglio && !e.target.closest('#intero')) intero(); }, true);
  el('intero').hidden = !!comeApp;
  el('intero').addEventListener('click', () => {
    if (inIntero()) { scegli(true); (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    if (chiedi) { scegli(false); intero(); return; }
    const a = el('avviso');
    a.textContent = 'Su iPhone: tocca Condividi e poi "Aggiungi alla schermata Home". Apri il gioco dalla nuova icona.';
    a.hidden = false; setTimeout(() => a.hidden = true, 6000);
  });

  // il dito può scivolare da una freccia all'altra senza staccarsi
  const croce = el('croce'), [sinistra, destra] = croce.children;
  let dito = null;
  const cammina = sx => { tocco.sx = sx; sinistra.classList.toggle('premuto', sx < 0); destra.classList.toggle('premuto', sx > 0); };
  const segui = e => { const r = croce.getBoundingClientRect(); cammina(e.clientX < r.left + r.width / 2 ? -1 : 1); };
  croce.addEventListener('pointerdown', e => { dito = e.pointerId; croce.setPointerCapture(dito); segui(e); });
  croce.addEventListener('pointermove', e => { if (e.pointerId === dito) segui(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev =>
    croce.addEventListener(ev, e => { if (e.pointerId === dito) { dito = null; cammina(0); } }));

  for (const [id, azione] of [['salta', salta], ['lancia', () => lancia(tocco.giu)], ['giu', () => { tocco.giu = true; if (!onGround) lancia(true); }]]) {
    const b = el(id);
    b.addEventListener('pointerdown', () => { b.classList.add('premuto'); if (inPausa) riprendi(); else azione(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => { b.classList.remove('premuto'); if (id === 'giu') tocco.giu = false; }));
  }
  el('esci').addEventListener('click', () => esci());
  el('riparti').addEventListener('click', () => { riprendi(); ricomincia(); });
  el('pausa').addEventListener('click', () => { if (inPausa) riprendi(); else if (stato === 'gioco') mettiPausa(); });
  el('musica').addEventListener('click', () => toggleMusica());
  document.addEventListener('contextmenu', e => { if (tocco.attivo) e.preventDefault(); });
  // se si cambia app o scheda, il gioco va in pausa da solo
  document.addEventListener('visibilitychange', () => { if (document.hidden && tocco.attivo && stato === 'gioco') { cammina(0); mettiPausa(); } });

  (function aggiorna() {
    if (document.body.dataset.stato !== stato) document.body.dataset.stato = stato;
    el('esci').hidden = !mostraX();
    el('riparti').hidden = el('pausa').hidden = stato !== 'gioco';
    el('musica').classList.toggle('spento', !musicaAttiva);
    requestAnimationFrame(aggiorna);
  })();
})();
