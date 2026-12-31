// =====================================================================
//  IL MOTORE DI NINJA RABBIT: le regole che valgono per tutti i livelli.
//  Ogni file con il nome di un boss (es. Gufo.html) contiene solo il suo livello e poi carica questo.
// =====================================================================
// ---------- La pausa (tasto P): l'orologio del gioco si ferma ----------
const oraVera = performance.now.bind(performance);
let inPausa = false, inizioPausa = 0, tempoFermo = 0;
performance.now = () => (inPausa ? inizioPausa : oraVera()) - tempoFermo;
function mettiPausa() { if (!inPausa) { inizioPausa = oraVera(); inPausa = true; for (const k in tasti) tasti[k] = false; tocco.giu = false; } }
function riprendi() { if (inPausa) { tempoFermo += oraVera() - inizioPausa; inPausa = false; } }
let accovacciato = false, padGiu = false;   // freccia giù tenuta a terra: il coniglio si abbassa
const tocco = { attivo: false, sx: 0, giu: false };      // comandi da telefono (schermo.js); sx: -1 sinistra, 1 destra
const testoTocco = x => !tocco.attivo ? x : x.replace('Premi INVIO o clicca', 'Tocca per riprovare').replace(/Premi (INVIO( \(o A\))?|P)/, 'Tocca');
const canvas = document.getElementById('gioco');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;



// ---------- Suoni ----------
let audio;
function tono(f1, f2, durata, tipo, vol, ritardo) {
  if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  const t0 = audio.currentTime + (ritardo || 0);
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f1, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + durata);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + durata);
  o.connect(g); g.connect(audio.destination); o.start(t0); o.stop(t0 + durata);
}
const suonoSalto = () => tono(400, 800, 0.12, 'triangle', 0.15);
const suonoLancio = () => tono(1000, 500, 0.1, 'square', 0.08);
const suonoColpo = () => tono(300, 900, 0.2, 'triangle', 0.2);
const suonoDanno = () => tono(200, 60, 0.4, 'sawtooth', 0.2);
const suonoScelta = () => tono(600, 900, 0.1, 'triangle', 0.12);
const suonoVittoria = () => [523, 659, 784, 1046].forEach((f, i) => tono(f, 0, 0.25, 'triangle', 0.2, i*0.12));
const suonoTeletrasporto = () => tono(200, 1800, 0.9, 'sine', 0.2);
const suonoSconfitta = () => [400, 300, 200, 120].forEach((f, i) => tono(f, 0, 0.3, 'sawtooth', 0.15, i*0.2));

// ---------- Musica di sottofondo (sintetizzata dal browser, nessun file!) ----------
// Ogni tema ha 16 "passi" che si ripetono. I numeri sono le note (come i tasti di un pianoforte), 0 = pausa.
const nota_hz = n => 440 * Math.pow(2, (n - 69) / 12);
const MUSICHE = {
  luna:    { bpm: 81, melTipo: 'sine', volMel: 0.075, melLunga: 1.8, bassoTipo: 'triangle', volBasso: 0.11, bassoLungo: 11, batteria: false,   // Sonata al chiaro di luna (Beethoven)
             mel:   [56, 61, 64, 56, 61, 64, 56, 61, 64, 56, 61, 64, 56, 61, 64, 56, 61, 64, 56, 61, 64, 56, 61, 64, 57, 61, 64, 57, 61, 64, 57, 61, 64, 57, 61, 64, 56, 60, 63, 56, 60, 63, 56, 60, 63, 56, 60, 63],
             basso: [49, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 47, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 45, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 44, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  bosco:   { bpm: 100, melTipo: 'triangle', volMel: 0.08, melLunga: 1.8, bassoTipo: 'sine', volBasso: 0.12, bassoLungo: 3.5, batteria: false,
             mel:   [69,0,72,0, 74,0,76,74, 72,0,69,0, 67,0,69,0],
             basso: [45,0,0,0, 52,0,0,0, 43,0,0,0, 50,0,0,0] },
  neve:    { bpm: 78,  melTipo: 'sine', volMel: 0.09, melLunga: 3, bassoTipo: 'triangle', volBasso: 0.10, bassoLungo: 7, batteria: false,
             mel:   [74,0,0,78, 0,81,0,0, 79,0,76,0, 74,0,0,0],
             basso: [38,0,0,0, 0,0,0,0, 43,0,0,0, 0,0,0,0] },
  nuvole:  { bpm: 96, melTipo: 'sine', volMel: 0.085, melLunga: 2.2, bassoTipo: 'triangle', volBasso: 0.09, bassoLungo: 4, batteria: false,
             mel:   [76,0,79,0, 84,0,79,0, 77,0,81,0, 86,0,81,0],
             basso: [48,0,0,0, 0,0,0,0, 53,0,0,0, 0,0,0,0] },
  spazio:  { bpm: 110, melTipo: 'sine', volMel: 0.07, melLunga: 1.6, bassoTipo: 'sawtooth', volBasso: 0.05, bassoLungo: 3, batteria: false,
             mel:   [69,0,76,0, 81,0,76,0, 67,0,74,0, 79,0,74,0],
             basso: [33,0,0,0, 33,0,0,0, 31,0,0,0, 31,0,0,0] },
  fabbrica:{ bpm: 124, melTipo: 'square', volMel: 0.04, melLunga: 0.45, bassoTipo: 'triangle', volBasso: 0.1, bassoLungo: 1.2, batteria: false,
             mel:   [67,72,76,72, 67,72,76,0, 65,69,72,69, 65,69,72,0],
             basso: [48,0,55,0, 48,0,55,0, 41,0,48,0, 41,0,48,0] },
  miniera: { bpm: 100, melTipo: 'sine', volMel: 0.09, melLunga: 2.2, bassoTipo: 'triangle', volBasso: 0.1, bassoLungo: 3, batteria: false,
             mel:   [74,0,0,81, 0,0,77,0, 72,0,0,79, 0,0,76,0],
             basso: [38,0,0,0, 0,0,38,0, 36,0,0,0, 0,0,43,0] },
  caramelle:{ bpm: 132, melTipo: 'triangle', volMel: 0.08, melLunga: 0.9, bassoTipo: 'sine', volBasso: 0.1, bassoLungo: 2, batteria: false,
             mel:   [79,0,76,79, 84,0,0,83, 81,0,77,81, 86,0,0,84],
             basso: [48,0,0,0, 55,0,0,0, 53,0,0,0, 55,0,0,0] },
  pirati:  { bpm: 150, melTipo: 'square', volMel: 0.045, melLunga: 0.9, bassoTipo: 'triangle', volBasso: 0.1, bassoLungo: 2, batteria: false,
             mel:   [62,0,65, 69,0,65, 62,0,65, 67,0,0,  64,0,67, 70,0,67, 64,0,67, 69,0,0],
             basso: [38,0,0, 45,0,0, 38,0,0, 45,0,0,  43,0,0, 50,0,0, 43,0,0, 45,0,0] },
  castello:{ bpm: 150, melTipo: 'triangle', volMel: 0.07, melLunga: 1.4, bassoTipo: 'sine', volBasso: 0.11, bassoLungo: 2, batteria: false,
             mel:   [69,0,72, 76,0,72, 69,0,67, 64,0,0,  69,0,72, 77,0,76, 74,0,72, 71,0,0],
             basso: [33,0,0, 40,0,0, 33,0,0, 40,0,0,  38,0,0, 41,0,0, 40,0,0, 32,0,0] },
  guerra:  { bpm: 108, melTipo: 'square', volMel: 0.045, melLunga: 0.7, bassoTipo: 'sawtooth', volBasso: 0.07, bassoLungo: 1, batteria: true,
             mel:   [57,0,57,60, 0,57,0,64, 62,0,62,60, 0,57,0,55],
             basso: [33,0,33,0, 33,0,45,0, 38,0,38,0, 31,0,43,0] },
  futuro:  { bpm: 126, melTipo: 'square', volMel: 0.05, melLunga: 0.5, bassoTipo: 'sawtooth', volBasso: 0.07, bassoLungo: 1, batteria: true,
             mel:   [69,0,72,0, 76,0,72,0, 69,0,72,0, 79,0,76,0],
             basso: [33,0,33,45, 33,0,33,45, 36,0,36,48, 31,0,31,43] },
  deserto: { bpm: 96,  melTipo: 'triangle', volMel: 0.09, melLunga: 1.2, bassoTipo: 'sine', volBasso: 0.12, bassoLungo: 3, batteria: false,
             mel:   [62,0,63,0, 66,67,0,66, 63,0,62,0, 58,0,62,0],
             basso: [38,0,0,0, 38,0,45,0, 38,0,0,0, 36,0,43,0] },
  mare:    { bpm: 90,  melTipo: 'sine', volMel: 0.08, melLunga: 1.4, bassoTipo: 'triangle', volBasso: 0.10, bassoLungo: 4, batteria: false,
             mel:   [72,0,76,0, 79,0,76,0, 74,0,77,0, 81,0,77,0],
             basso: [36,0,0,0, 43,0,0,0, 38,0,0,0, 41,0,0,0] },
  vulcano: { bpm: 118, melTipo: 'square', volMel: 0.04, melLunga: 1.2, bassoTipo: 'sawtooth', volBasso: 0.06, bassoLungo: 0.9, batteria: true,
             mel:   [64,0,64,65, 0,64,0,67, 0,65,0,64, 62,0,64,0],
             basso: [40,40,0,40, 43,0,41,0, 40,40,0,40, 45,0,43,41] }
};
let ultimoTema = '';
let musicaAttiva = true, musicaTema = 'bosco', musicaStep = 0, musicaProssima = 0, musicaTimer = null, rumore = null;

function audioPronto() {
  if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state !== 'running') audio.resume();
  return audio;
}
function suonaNota(freq, quando, durata, tipo, vol) {
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = tipo; o.frequency.setValueAtTime(freq, quando);
  g.gain.setValueAtTime(0.0001, quando);
  g.gain.exponentialRampToValueAtTime(vol, quando + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, quando + durata);
  o.connect(g); g.connect(audio.destination); o.start(quando); o.stop(quando + durata + 0.05);
}
function colpoBatteria(quando, tipo) {
  if (tipo === 'cassa') {                                        // BUM: un tono che scende
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(140, quando); o.frequency.exponentialRampToValueAtTime(45, quando + 0.15);
    g.gain.setValueAtTime(0.18, quando); g.gain.exponentialRampToValueAtTime(0.0001, quando + 0.18);
    o.connect(g); g.connect(audio.destination); o.start(quando); o.stop(quando + 0.2);
  } else {                                                       // tss: un soffio di rumore
    if (!rumore) {
      rumore = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.2), audio.sampleRate);
      const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    s.buffer = rumore; f.type = 'highpass'; f.frequency.value = 6000;
    g.gain.setValueAtTime(0.06, quando); g.gain.exponentialRampToValueAtTime(0.0001, quando + 0.05);
    s.connect(f); f.connect(g); g.connect(audio.destination); s.start(quando); s.stop(quando + 0.06);
  }
}
function pianificaMusica() {
  const suona = stato === 'gioco' || stato === 'titolo' || stato === 'scelta' || stato === 'livelli' || stato === 'armadio' || stato === 'storia';   // musica anche nel titolo e nei menu
  if (!musicaAttiva || !suona || inPausa) { musicaProssima = 0; return; }
  audioPronto();
  const nomeTema = stato === 'gioco' ? musicaTema : 'luna';           // nel titolo e nei menu suona la Sonata al chiaro di luna
  if (nomeTema !== ultimoTema) { ultimoTema = nomeTema; musicaStep = 0; musicaProssima = 0; }
  const m = MUSICHE[nomeTema], intenso = stato === 'gioco' && boss && boss.attivo;               // con il boss la musica accelera
  const durataStep = 60 / (m.bpm * (intenso ? 1.25 : 1)) / 2;
  if (!musicaProssima || musicaProssima < audio.currentTime) musicaProssima = audio.currentTime + 0.05;
  while (musicaProssima < audio.currentTime + 0.3) {
    const i = musicaStep % m.mel.length;
    if (m.mel[i])   suonaNota(nota_hz(m.mel[i]), musicaProssima, durataStep * m.melLunga, m.melTipo, m.volMel);
    if (m.basso[i]) suonaNota(nota_hz(m.basso[i]), musicaProssima, durataStep * m.bassoLungo, m.bassoTipo, m.volBasso);
    if (m.batteria || intenso) {
      if (i % 4 === 0) colpoBatteria(musicaProssima, 'cassa');
      if (i % 2 === 1) colpoBatteria(musicaProssima, 'tss');
    }
    musicaProssima += durataStep; musicaStep++;
  }
}
// il browser fa partire i suoni solo dopo un tasto premuto o un clic: li sblocchiamo al primo
['keydown', 'pointerdown', 'mousedown', 'touchstart', 'touchend', 'click'].forEach(ev => window.addEventListener(ev, () => audioPronto(), true));
function temaMusica(sc) { return sc.nuovo ? 'caramelle' : sc.parco ? 'caramelle' : sc.scuola ? 'fabbrica' : sc.festa ? 'caramelle' : sc.nuvole ? 'nuvole' : sc.spazio ? 'spazio' : sc.fabbrica ? 'fabbrica' : sc.miniera ? 'miniera' : sc.caramelle ? 'caramelle' : sc.pirati ? 'pirati' : sc.castello ? 'castello' : sc.guerra ? 'guerra' : sc.futuro ? 'futuro' : sc.deserto ? 'deserto' : sc.mare ? 'mare' : sc.vulcano ? 'vulcano' : sc.inverno ? 'neve' : 'bosco'; }
function avviaMusica(tema) {
  musicaTema = tema; musicaStep = 0; musicaProssima = 0;
  if (!musicaTimer) musicaTimer = setInterval(pianificaMusica, 100);
}
function toggleMusica() {
  musicaAttiva = !musicaAttiva; musicaProssima = 0;
  msg = 'Musica ' + (musicaAttiva ? 'accesa' : 'spenta'); msgFino = performance.now() + 1200;
}

// ---------- Stato ----------
// stato: titolo, scelta, gioco, passaggio, vinto, perso
let stato = 'titolo';
let modo = 'tastiera';            // come gioca il giocatore: 'tastiera' oppure 'controller'
let sceltaIdx = 0;                // 0 = tastiera, 1 = controller (nella schermata di scelta)
// il livello precedente ci passa il modo scelto (tastiera o controller) nell'indirizzo della pagina
const modoDaUrl = new URLSearchParams(location.search).get('modo');
const modoFissato = modoDaUrl === 'tastiera' || modoDaUrl === 'controller';
if (modoFissato) modo = modoDaUrl;
let tele0 = 0, teleParti = false;   // teletrasporto verso il livello successivo
let scenario = 0, piatt = SCENARI[0].piattaforme;
let px, py, vx = 0, vy, onGround, airOk, coyote, dir, vite, invincibileFino;
let nemici, boss, fase, shuriken, piume, palle, msg = '', msgFino = 0, avvio = 0, ultimoLancio = 0;
const tasti = {};

// ---------- Punti e salvataggio (il gioco si ricorda a che livello sei arrivato) ----------
const NUM_LIVELLI = 32;            // livello nuovo? aumenta questo numero e aggiungi nome e colore nel menu
const ULTIMO_LIVELLO = LIVELLO_NUM === NUM_LIVELLI;
// i file dei livelli, in ordine (il gioco comincia da Gufo.html). Livello nuovo? Aggiungi il nome in fondo.
const FILE_LIVELLI = ["Gufo", "Yeti", "Drago", "Piovra", "Cammello", "Robot gigante", "Mago cattivo", "Fantasma Re", "Capitano Pirata", "Strega dei Dolciumi", "Golem di Cristallo", "Orso di Peluche", "Gorilla Spaziale", "Re delle Nuvole", "Alberto15", "Pagey", "Boing", "Tigre Zampona", "Pinguino Gelato", "Dottor Provetta", "Nonna Zucca", "Capitan Bolla", "Portiere Gigante", "Cactus Pungi", "Mummia Benda", "Ragno Otto", "Balena Bua", "Toast Tostato", "Calzino Perduto", "Semaforo Matto", "Signor Tic Tac", "Imperatore Ombra"];
const fileLivello = n => FILE_LIVELLI[n - 1] + '.html';
const PROSSIMO_LIVELLO = fileLivello(LIVELLO_NUM + 1);
let progressi = { completati: 0, punti: Array(NUM_LIVELLI).fill(0) };   // completati = quanti livelli hai finito; punti = record di ogni livello
let punteggio = 0, livelloSel = 0;
function unisci(j) {
  if (!progressi.stelle) progressi.stelle = [];
  for (let i = 0; i < NUM_LIVELLI; i++) progressi.stelle[i] = (progressi.stelle[i] || 0) | ((j.stelle && j.stelle[i]) || 0);                                    // tiene sempre il valore pi\u00f9 alto
  progressi.completati = Math.max(progressi.completati, j.completati || 0);
  for (let i = 0; i < NUM_LIVELLI; i++) progressi.punti[i] = Math.max(progressi.punti[i], (j.punti && j.punti[i]) || 0);
}
function caricaProgressi() {
  try { const j = JSON.parse(localStorage.getItem('ninjaRabbit') || 'null'); if (j) unisci(j); } catch (e) {}
  const q = new URLSearchParams(location.search);       // il livello precedente ci passa i progressi nell'indirizzo
  unisci({ stelle: (q.get('s') || '').split('').map(Number) });
  unisci({ completati: +q.get('c') || 0, punti: Array.from({ length: NUM_LIVELLI }, (_, i) => +q.get('p' + (i + 1)) || 0) });
}
function salvaProgressi() { try { localStorage.setItem('ninjaRabbit', JSON.stringify(progressi)); } catch (e) {} }
function parametriProgressi() {
  return 'v=' + vestiti.join('') + '&s=' + progressi.stelle.join('') + '&modo=' + modo + '&c=' + progressi.completati + progressi.punti.map((p, i) => '&p' + (i + 1) + '=' + p).join('');
}
function registraPunteggio() {
  progressi.punti[LIVELLO_NUM - 1] = Math.max(progressi.punti[LIVELLO_NUM - 1], punteggio);
  salvaProgressi();
}
function haProgressi() { return progressi.completati > 0 || progressi.punti.some(p => p > 0); }
function iniziaOMenu() {                                // nel livello 1: se hai gi\u00e0 giocato, scegli il livello
  if (LIVELLO_NUM === 1 && haProgressi()) { stato = 'livelli'; livelloSel = Math.min(progressi.completati, NUM_LIVELLI - 1); }
  else caricaScenario(0);
}
const PER_PAGINA = 7;                                    // quanti livelli si vedono insieme: gli altri si trovano scorrendo in gi\u00f9
const NUM_PAGINE = Math.ceil(NUM_LIVELLI / PER_PAGINA);
function paginaCorrente() { return Math.floor(livelloSel / PER_PAGINA); }
function cambiaPagina(d) {
  const np = paginaCorrente() + d;
  if (np < 0 || np >= NUM_PAGINE) return;
  livelloSel = Math.min(np * PER_PAGINA + (livelloSel % PER_PAGINA), NUM_LIVELLI - 1); suonoScelta();
}
// ---------- Traguardi: ogni pagina di 7 livelli finita d\u00e0 un titolo ninja ----------
const TRAGUARDI = ['Ninja', 'Maestro Ninja', 'Campione Ninja', 'Leggenda Ninja', 'Gran Maestro Ninja', 'Re dei Ninja', 'Ninja Supremo'];
function nomeTraguardo(p) { return TRAGUARDI[p] || ('Ninja Supremo ' + (p - TRAGUARDI.length + 2)); }
function paginaFinita(p) { return (p + 1) * PER_PAGINA <= NUM_LIVELLI && progressi.completati >= (p + 1) * PER_PAGINA; }
function disegnaBannerTraguardo() {                                    // appare quando finisci l'ultimo livello di una pagina
  const p = LIVELLO_NUM / PER_PAGINA - 1;
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 22px Arial';
  ctx.shadowColor = '#ff9d00'; ctx.shadowBlur = 14;
  ctx.fillText('\u2605 Nuovo traguardo: ' + nomeTraguardo(p).toUpperCase() + '! \u2605', W/2, 108); ctx.shadowBlur = 0;
  ctx.textAlign = 'left';
}
const SU_RECT = { x: 12, y: 98, w: 70, h: 28 }, GIU_RECT = { x: W/2 - 70, y: 424, w: 140, h: 28 };
function cambiaLivello(d) { livelloSel = (livelloSel + d + NUM_LIVELLI) % NUM_LIVELLI; suonoScelta(); }
function avviaLivelloSelezionato() {
  const n = livelloSel + 1;
  if (n > progressi.completati + 1) { suonoDanno(); msg = 'Prima completa il livello ' + (n - 1) + '!'; msgFino = performance.now() + 1500; return; }
  if (n === 1) caricaScenario(0);
  else location.href = fileLivello(n) + '?' + parametriProgressi();
}
// la grande X rossa: salva e torna al titolo
const X_RECT = { x: W - 52, y: 8, w: 44, h: 44 };
function mostraX() { return !(LIVELLO_NUM === 1 && (stato === 'titolo' || stato === 'scelta' || stato === 'livelli')); }
function esci() {
  riprendi();
  registraPunteggio();
  if (LIVELLO_NUM === 1) { stato = 'titolo'; msg = ''; }
  else location.href = fileLivello(1) + '?' + parametriProgressi();
}

function hpNemico(tipo) { return tipo === 'banda' ? 2 : tipo === 'pallone' ? PALLONE_HP : tipo === 'libro' ? LIBRO_HP : tipo === 'forno' ? FORNO_HP : tipo === 'serpente' ? SERPENTE_HP : tipo === 'slime' ? SLIME_HP : tipo === 'granchio' ? GRANCHIO_HP : tipo === 'scorpione' ? SCORPIONE_HP : tipo === 'robot' ? ROBOT_HP : tipo === 'soldato' ? SOLDATO_HP : tipo === 'fantasma' ? FANTASMA_HP : tipo === 'pirata' ? PIRATA_HP : tipo === 'biscotto' ? BISCOTTO_HP : tipo === 'pipistrello' ? PIPISTRELLO_HP : tipo === 'soldatino' ? SOLDATINO_HP : tipo === 'alieno' ? ALIENO_HP : tipo === 'uccellino' ? UCCELLINO_HP : PUPAZZO_HP; }
function dimNemico(sn) {
  if (sn.tipo === 'banda') return { mezza: 14, alto: 30 };
  if (sn.tipo === 'pallone') return { mezza: 13, alto: 28 };
  if (sn.tipo === 'libro') return { mezza: 15, alto: 30 };
  if (sn.tipo === 'forno') return { mezza: 15, alto: 32 };
  if (sn.tipo === 'serpente') return { mezza: 15, alto: 12 };
  if (sn.tipo === 'slime') return { mezza: 13, alto: 20 };
  if (sn.tipo === 'granchio') return { mezza: 17, alto: 16 };
  if (sn.tipo === 'scorpione') return { mezza: 17, alto: 18 };
  if (sn.tipo === 'robot') return { mezza: 16, alto: 34 };
  if (sn.tipo === 'soldato') return { mezza: 14, alto: 38 };
  if (sn.tipo === 'fantasma') return { mezza: 15, alto: 40 };
  if (sn.tipo === 'pirata') return { mezza: 14, alto: 38 };
  if (sn.tipo === 'biscotto') return { mezza: 15, alto: 32 };
  if (sn.tipo === 'pipistrello') return { mezza: 16, alto: 34 };
  if (sn.tipo === 'soldatino') return { mezza: 12, alto: 40 };
  if (sn.tipo === 'alieno') return { mezza: 14, alto: 38 };
  if (sn.tipo === 'uccellino') return { mezza: 13, alto: 30 };
  return { mezza: 14, alto: 34 };
}

let ondata = 1, inDialogo = false, dialogoInizio = 0, memoriaSalto = 0;
function creaOndata(t) {
  const sc = SCENARI[scenario];
  const quanti = Math.min(3, QUANTI_MINIONS - (ondata - 1) * 3);
  return sc.nemiciDef.slice(0, quanti).map(d => ({
    ...d, tipo: sc.nemico, x: d.min + Math.random()*(d.max - d.min), dir: Math.random() < 0.5 ? 1 : -1,
    hp: hpNemico(sc.nemico), flash: 0, h: 0, vh: 0, prossimoSalto: t + 800 + Math.random()*1200, fermoFino: 0, prossimaSosta: t + 2000 + Math.random()*2000
  }));
}
let cuoriCaduti = [], ultimaOndataCuore = 0;
let storiaVista = false;
function disegnaStoria() {
  ctx.fillStyle = '#0b140e'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 36px Arial'; ctx.fillText('La storia', W/2, 110);
  ctx.fillStyle = '#ffffff'; ctx.font = '19px Arial'; STORIA.forEach((frase, i) => ctx.fillText(frase, W/2, 200 + i*44));
  ctx.fillStyle = '#9bd66b'; ctx.font = 'bold 18px Arial'; ctx.fillText(testoTocco('Premi INVIO per combattere'), W/2, 400); ctx.textAlign = 'left';
}
function caricaScenario(n) {
  scenario = n; const sc = SCENARI[n]; piatt = sc.piattaforme;
  tempoInizio = performance.now(); cuoriPersi = 0; prossimoBattito = 0; scintille = []; scossaFino = 0; cuoriCaduti = []; ultimaOndataCuore = 0;
  px = 60; py = 440 - PH; vy = 0; onGround = true; airOk = true; coyote = 0; dir = 1; accovacciato = false;
  vite = VITE_MAX; invincibileFino = 0; punteggio = 0;
  shuriken = []; piume = []; palle = []; colpoAlto = null; prossimoColpoAlto = 0;
  const t = performance.now();
  nemici = []; ondata = 1; inDialogo = true; dialogoInizio = t; memoriaSalto = 0;
  boss = { tipo: sc.boss, x: sc.boss === 'gufo' ? 320 : W + 50, y: sc.boss === 'gufo' ? 90 : 440,
           hp: sc.bossHp, hpMax: sc.bossHp, flashFino: 0, attivo: false, fase: 'volo', tx: 320, wx: 320, wy: 120,
           entrato: false, dir: -1, prossimoPicchio: 0, prossimaPiuma: 0, prossimaPalla: 0 };
  if (sc.boss === 'drago') { boss.x = 320; boss.y = -40; boss.wx = 320; boss.wy = DRAGO_ENTRA; }
  if (sc.boss === 'piovra') { boss.x = 320; boss.y = -60; boss.wx = 320; boss.wy = PIOVRA_ENTRA; }
  if (sc.boss === 'cammello') { boss.x = W + 60; boss.y = 440; }
  if (sc.boss === 'robot') { boss.x = W + 60; boss.y = 440; }
  if (sc.boss === 'mago') { boss.x = W - 90; boss.y = 440; boss.vis = false; }
  if (sc.boss === 're') { boss.x = 320; boss.y = 370; boss.vis = false; boss.alfa = 0; }
  if (sc.boss === 'capitano') { boss.x = W + 80; boss.y = 440; boss.colpi = 0; }
  if (sc.boss === 'strega') { boss.x = W + 80; boss.y = 440; boss.colpi = 0; }
  if (sc.boss === 'golem') { boss.x = W + 80; boss.y = 440; boss.colpi = 0; boss.avvisi = []; }
  if (sc.boss === 'orso') { boss.x = W + 80; boss.y = 440; boss.colpi = 0; }
  if (sc.boss === 'gorilla') { boss.x = W + 80; boss.y = 440; boss.colpi = 0; boss.salto = null; }
  if (sc.boss === 'nuovo') preparaNuovo(t);
  if (sc.boss === 'alberto') preparaAlberto(t);
  if (sc.boss === 'pagey') preparaPagey(t);
  if (sc.boss === 'boing') preparaBoing(t);
  if (sc.boss === 'nuvola') { boss.x = W + 80; boss.y = 360; boss.wx = W - 120; boss.wy = 360; boss.colpi = 0; boss.fulmini = []; }
  fase = 'nemici';
  msg = 'Livello ' + LIVELLO_NUM + ': ' + sc.nome; msgFino = performance.now() + 2500;
  stato = 'gioco'; avvio = performance.now();
  avviaMusica(temaMusica(sc));
  if (LIVELLO_NUM === 1 && !storiaVista && typeof STORIA !== 'undefined') stato = 'storia';   // la storia, prima di cominciare
}

// ---------- Avanzare tra le schermate ----------
function avanza() {
  if (stato === 'storia') { storiaVista = true; caricaScenario(0); return; }
  if (stato === 'gioco' && inDialogo) { dialogoInizio = -1e9; return; }
  if (stato === 'titolo') { if (modoFissato || tocco.attivo) iniziaOMenu(); else { stato = 'scelta'; sceltaIdx = modo === 'controller' ? 1 : 0; } }
  else if (stato === 'scelta') { modo = sceltaIdx === 1 ? 'controller' : 'tastiera'; suonoScelta(); iniziaOMenu(); }
  else if (stato === 'livelli') avviaLivelloSelezionato();
  else if (stato === 'passaggio') { stato = 'teletrasporto'; tele0 = performance.now(); teleParti = false; suonoTeletrasporto(); }
  else if (stato === 'perso') caricaScenario(scenario);
  else if (stato === 'vinto') { if (LIVELLO_NUM === 1) stato = 'titolo'; else esci(); }
}
function cambiaScelta() { sceltaIdx = 1 - sceltaIdx; suonoScelta(); }
function controllerTrovato() {
  const lista = navigator.getGamepads ? navigator.getGamepads() : [];
  return Array.from(lista).find(g => g && g.connected) || null;
}

window.addEventListener('keydown', e => {
  if (e.key.startsWith('Arrow')) e.preventDefault();
  if ((e.key === 'p' || e.key === 'P') && !e.repeat && stato === 'gioco') { if (inPausa) riprendi(); else mettiPausa(); return; }
  if (inPausa && !['Escape', 'r', 'R', 'm', 'M'].includes(e.key)) return;
  if (stato === 'armadio') {
    if (e.key === 'ArrowUp') rigaArmadio = (rigaArmadio + ARMADIO.length - 1) % ARMADIO.length;
    if (e.key === 'ArrowDown') rigaArmadio = (rigaArmadio + 1) % ARMADIO.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') cambiaVestito(rigaArmadio, e.key === 'ArrowLeft' ? -1 : 1);
    if (!e.repeat && ['Enter', 'Escape', 'a', 'A'].includes(e.key)) chiudiArmadio();
    return;
  }
  if ((e.key === 'a' || e.key === 'A') && !e.repeat && (stato === 'titolo' || stato === 'livelli')) { apriArmadio(); return; }
  if ((e.key === 'm' || e.key === 'M') && !e.repeat) { toggleMusica(); return; }
  if (e.key === 'Escape' && mostraX()) { esci(); return; }
  if ((e.key === 'r' || e.key === 'R') && !e.repeat && stato === 'gioco') { ricomincia(); return; }
  if (e.key === 'Enter' && !e.repeat) { avanza(); return; }
  if (stato === 'scelta' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.repeat) { cambiaScelta(); return; }
  if (stato === 'livelli' && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && !e.repeat) { cambiaPagina(e.key === 'ArrowDown' ? 1 : -1); return; }
  if (stato === 'livelli' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.repeat) { cambiaLivello(e.key === 'ArrowLeft' ? -1 : 1); return; }
  if (stato === 'gioco' && modo === 'tastiera') {
    tasti[e.key] = true;
    if (e.key === 'ArrowUp' && !e.repeat) salta();
    if (e.key === '0' && !e.repeat) lancia(tasti['ArrowDown']);     // con ↓ tenuta, in salto, va in giù
  }
});
canvas.addEventListener('wheel', e => { if (stato === 'livelli') { e.preventDefault(); cambiaPagina(e.deltaY > 0 ? 1 : -1); } }, { passive: false });
window.addEventListener('keyup', e => tasti[e.key] = false);
canvas.addEventListener('click', e => {
  const rc = canvas.getBoundingClientRect(), mx = (e.clientX - rc.left) * W / rc.width, my = (e.clientY - rc.top) * H / rc.height;
  if (inPausa && !(mx > X_RECT.x && my < X_RECT.y + X_RECT.h + 14)) { riprendi(); return; }
  if (stato === 'armadio') {
    const i = Math.floor((my - 250) / 55);
    if (my >= 250 && i < ARMADIO.length && mx >= 100 && mx <= 540) cambiaVestito(i, mx < W/2 ? -1 : 1); else if (my > 420) chiudiArmadio();
    return;
  }
  const r = ARMADIO_RECT;
  if ((stato === 'titolo' || stato === 'livelli') && mx > r.x && mx < r.x + r.w && my > r.y && my < r.y + r.h) { apriArmadio(); return; }
  if (stato === 'gioco' && !tocco.attivo && mx > RIP_RECT.x - 4 && mx < RIP_RECT.x + RIP_RECT.w + 4 && my > RIP_RECT.y && my < RIP_RECT.y + RIP_RECT.h + 14) { ricomincia(); return; }
  if (mostraX() && !tocco.attivo && mx > X_RECT.x && mx < X_RECT.x + X_RECT.w && my > X_RECT.y && my < X_RECT.y + X_RECT.h + 14) { esci(); return; }
  if (stato === 'scelta') { if (my > 170 && my < 320) { sceltaIdx = mx < W/2 ? 0 : 1; avanza(); } }
  else if (stato === 'livelli') {
    if (mx > GIU_RECT.x && mx < GIU_RECT.x + GIU_RECT.w && my > GIU_RECT.y && my < GIU_RECT.y + GIU_RECT.h) { cambiaPagina(1); return; }
    if (mx > SU_RECT.x && mx < SU_RECT.x + SU_RECT.w && my > SU_RECT.y && my < SU_RECT.y + SU_RECT.h) { cambiaPagina(-1); return; }
    const k = paginaCorrente() * PER_PAGINA + Math.floor((mx - 5) / 90); if (my > 150 && my < 340 && mx >= 5 && k < Math.min(NUM_LIVELLI, (paginaCorrente() + 1) * PER_PAGINA) && (mx - 5) % 90 < 84) { livelloSel = k; avanza(); } }
  else if (stato !== 'gioco' || inDialogo) avanza();     // un tocco salta anche il dialogo
});

// ---------- Controller (gamepad) ----------
// RT = lancia lo shuriken, A = salta, levetta sinistra o croce direzionale = cammina, A o START = conferma
let pad = { sx: 0 };
let padPrev = { salto: false, lancio: false, conferma: false, sx: 0 };
function leggiController() {
  const gp = controllerTrovato();
  if (!gp) { padGiu = false; pad = { sx: 0 }; padPrev = { salto: false, lancio: false, conferma: false, sx: 0 }; return; }
  const b = i => gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5);
  let sx = gp.axes[0] || 0;
  if (Math.abs(sx) < 0.3) sx = 0;
  if (b(14)) sx = -1;
  if (b(15)) sx = 1;
  const salto = b(0) || b(12), lancio = b(7), conferma = b(0) || b(9), musicaBtn = b(3);
  if (musicaBtn && !padPrev.musica) toggleMusica();
  const ripBtn = b(2);                                   // tasto X del controller = ricomincia il livello
  if (ripBtn && !padPrev.rip && stato === 'gioco') ricomincia();
  const esciBtn = b(8);                                  // tasto Back/Select = la X
  if (esciBtn && !padPrev.esci && mostraX()) esci();
  if (stato === 'gioco') {
    if (modo === 'controller') {
      if (salto && !padPrev.salto) salta();
      padGiu = b(13) || (gp.axes[1] || 0) > 0.5;
      if (lancio && !padPrev.lancio) lancia(padGiu);
    }
  } else {
    if (stato === 'scelta' && sx !== 0 && padPrev.sx === 0) cambiaScelta();
    if (stato === 'livelli' && sx !== 0 && padPrev.sx === 0) cambiaLivello(sx);
    if (stato === 'livelli' && b(13) && !padPrev.giu) cambiaPagina(1);
    if (stato === 'livelli' && b(12) && !padPrev.su) cambiaPagina(-1);
    if (conferma && !padPrev.conferma) avanza();
  }
  padPrev = { salto, lancio, conferma, sx, musica: musicaBtn, esci: esciBtn, rip: ripBtn, giu: b(13), su: b(12) };
  pad = { sx: (stato === 'gioco' && modo === 'controller') ? sx : 0 };
}

// ---------- Azioni del coniglio ----------
function salta() {
  if (stato !== 'gioco') return;
  const staAtterrando = !onGround && vy > 0 && piatt.some(p => sopra(p) && p.y - (py + PH) >= 0 && p.y - (py + PH) < 30);
  if (onGround || coyote > 0) { vy = -SALTO; onGround = false; coyote = 0; memoriaSalto = 0; suonoSalto(); }
  else if (staAtterrando || !airOk) memoriaSalto = BUFFER_SALTO;           // me lo ricordo per l'atterraggio
  else if (airOk) { vy = -SALTO * 0.85; airOk = false; suonoSalto(); }
}
function lancia(giu) {                       // giu = true: in salto lo shuriken va in basso
  if (stato !== 'gioco') return;
  giu = giu && !onGround;
  const adesso = performance.now();
  if (adesso - ultimoLancio < 350) return;
  ultimoLancio = adesso;
  if (giu) shuriken.push({ x: px + PW/2, y: py + PH, vx: 0, vy: 8, x0: px + PW/2, y0: py + PH });
  else shuriken.push({ x: px + PW/2 + dir*14, y: accovacciato ? py + PH - 7 : py + PH/2 - 4, vx: dir * 7, x0: px + PW/2 });
  suonoLancio();
}

const centroY = () => py + PH/2 + (accovacciato ? 10 : 0);   // abbassato, i colpi alti passano sopra
function sopra(p) { return px + PW > p.x + 2 && px < p.x + p.w - 2; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

// ---------- Le tre stelline: 1 = hai vinto, 2 = nessun cuore perso, 4 = sei stato veloce ----------
const TEMPO_STELLA = 40 + LIVELLO_NUM * 5 + Math.ceil(LIVELLO_NUM / 3) * 4;   // secondi per la stella della velocit\u00e0
let tempoInizio = 0, cuoriPersi = 0, stelleOra = 0, secondiOra = 0;
function assegnaStelle() {
  secondiOra = Math.round((performance.now() - tempoInizio) / 1000);
  stelleOra = 1 | (cuoriPersi === 0 ? 2 : 0) | (secondiOra <= TEMPO_STELLA ? 4 : 0);
  progressi.stelle[LIVELLO_NUM - 1] |= stelleOra;
  suonoStelle(stelleOra);
}
function suonoCuore() {                                 // due note dolci che salgono
  tono(523, 784, 0.12, 'sine', 0.18, 0); tono(784, 1175, 0.22, 'sine', 0.18, 0.11);
}
function suonoStelle(stelle) {                          // un "din" per ogni stella vinta
  [0, 1, 2].filter(i => stelle & (1 << i)).forEach((s, i) => tono(1047 + i*262, 1047 + i*262, 0.25, 'triangle', 0.16, 0.7 + i*0.3));
}
// ---------- Scintille e scossa ----------
let scintille = [], scossaFino = 0;
let fermoFino = 0, lampo = null;      // quando colpisci il boss: un attimo di fermo immagine e un lampo
function scoppia(x, y, quante) {
  const ora = performance.now();
  scintille = scintille.filter(s => ora - s.t0 < s.vita);
  for (let i = 0; i < quante; i++) {
    const a = Math.random()*Math.PI*2, v = 0.05 + Math.random()*0.16;
    scintille.push({ x, y, vx: Math.cos(a)*v, vy: Math.sin(a)*v - 0.08, t0: ora, vita: 350 + Math.random()*300, colore: ['#ffd23f', '#ff8a1f', '#ffffff'][i % 3] });
  }
}
// ---------- Il colpo alto: tutti i boss, anche quelli dei livelli nuovi ----------
// Prima lampeggia l'avviso sul bordo, poi il colpo vola all'altezza della testa: abbassati (o saltalo).
const Y_COLPO_ALTO = 414, AVVISO_COLPO = 900, VEL_COLPO_ALTO = 6;
const PRIMO_COLPO_ALTO = 6000, OGNI_COLPO_ALTO = Math.max(5000, 8000 - LIVELLO_NUM * 100);
let colpoAlto = null, prossimoColpoAlto = 0;          // prossimoColpoAlto = 0: l'orologio deve ancora partire
function aggiornaColpoAlto(t) {
  if (!boss.attivo || boss.hp <= 0 || inDialogo) { colpoAlto = null; prossimoColpoAlto = 0; return; }
  if (!prossimoColpoAlto) prossimoColpoAlto = t + PRIMO_COLPO_ALTO;
  const c = colpoAlto;
  if (!c) {
    if (t < prossimoColpoAlto) return;
    const daDestra = px + PW/2 < W/2;                  // arriva dal lato più lontano, così fai in tempo
    colpoAlto = { x: daDestra ? W + 10 : -10, vx: daDestra ? -VEL_COLPO_ALTO : VEL_COLPO_ALTO, parte: t + AVVISO_COLPO };
    tono(880, 880, 0.12, 'square', 0.1, 0); tono(880, 880, 0.12, 'square', 0.1, 0.25);
    return;
  }
  if (t < c.parte) return;
  c.x += c.vx;
  if (Math.abs(c.x - (px + PW/2)) < 14 && !accovacciato && py < Y_COLPO_ALTO + 6 && py + PH > Y_COLPO_ALTO - 6)
    hurt(t, 'Ahi! Il colpo alto! Abbassati con ↓');
  if (c.x < -20 || c.x > W + 20) { colpoAlto = null; prossimoColpoAlto = t + OGNI_COLPO_ALTO; }
}
function disegnaColpoAlto(t) {
  const c = colpoAlto;
  if (!c || stato !== 'gioco') return;
  if (t < c.parte) {                                    // avviso sul bordo, da dove arriverà
    const x = c.vx < 0 ? W - 34 : 34, acceso = Math.floor(t / 150) % 2 === 0;
    ctx.fillStyle = acceso ? '#ff3b30' : '#ffd23f'; ctx.beginPath(); ctx.arc(x, Y_COLPO_ALTO, 16, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.font = 'bold 22px Arial'; ctx.textAlign = 'center'; ctx.fillText('!', x, Y_COLPO_ALTO + 8);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.lineWidth = 4; ctx.font = 'bold 15px Arial';
    ctx.strokeText('GIÙ!', x, Y_COLPO_ALTO - 24); ctx.fillText('GIÙ!', x, Y_COLPO_ALTO - 24); ctx.textAlign = 'left';
    return;
  }
  const coda = c.vx < 0 ? 1 : -1;
  ctx.fillStyle = 'rgba(255,138,31,0.5)'; ctx.beginPath(); ctx.moveTo(c.x, Y_COLPO_ALTO - 7); ctx.lineTo(c.x + coda * 34, Y_COLPO_ALTO); ctx.lineTo(c.x, Y_COLPO_ALTO + 7); ctx.fill();
  ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(c.x, Y_COLPO_ALTO, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(c.x, Y_COLPO_ALTO, 4, 0, 7); ctx.fill();
}
function disegnaScintille(t) {
  for (const s of scintille) {
    const e = t - s.t0; if (e < 0 || e > s.vita) continue;
    ctx.globalAlpha = 1 - e/s.vita; ctx.fillStyle = s.colore;
    ctx.fillRect(s.x + s.vx*e - 2, s.y + s.vy*e + 0.0002*e*e - 2, 4, 4);
  }
  ctx.globalAlpha = 1;
  if (lampo && t < lampo.fino) {                    // il lampo del colpo, piccolo per non dare fastidio agli occhi
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.arc(lampo.x, lampo.y, 18, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(lampo.x, lampo.y, Math.max(1, 26 + (110 - (lampo.fino - t)) * 0.2), 0, 7); ctx.stroke();
  }
}
const FIN_DI_VITA = 1;                   // con quanti cuori (o meno) i bordi diventano rossi
const OGNI_BATTITO = 900;                // millisecondi tra un "tum-tum" e l'altro
let prossimoBattito = 0, ultimoBattito = -1e9;
function suonoBattito() {                                // tum... tum
  tono(120, 55, 0.14, 'sine', 0.45, 0); tono(100, 45, 0.16, 'sine', 0.32, 0.17);
}
const RABBIA = 1.25;                     // quanto \u00e8 pi\u00f9 veloce il boss arrabbiato
let salvoPerUnPelo = false;
function nomeBossOra() { return SCENARI[scenario].nomeBoss; }
function bossArrabbiato() { return boss.attivo && boss.hp > 0 && boss.hp <= boss.hpMax / 2 && !['alberto', 'boing'].includes(boss.tipo); }
function disegnaPericolo(t) {                            // bordi rossi che battono come un cuore
  const forza = 0.45 + 0.45 * Math.max(0, 1 - (t - ultimoBattito) / 400), s = 90;   // il rosso batte insieme al suono
  [[0, 0, 0, s, 0, 0, W, s], [0, H, 0, H - s, 0, H - s, W, s], [0, 0, s, 0, 0, 0, s, H], [W, 0, W - s, 0, W - s, 0, s, H]].forEach(([x0, y0, x1, y1, rx, ry, rw, rh]) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(220,0,0,' + forza + ')'); g.addColorStop(1, 'rgba(220,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);
  });
}
function disegnaStella(x, y, r, piena) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI/2 + i*Math.PI/5, q = i % 2 ? r*0.45 : r; ctx.lineTo(x + Math.cos(a)*q, y + Math.sin(a)*q); }
  ctx.closePath(); ctx.fillStyle = piena ? '#ffd23f' : '#3a3a3a'; ctx.fill(); ctx.strokeStyle = '#c99a10'; ctx.lineWidth = 1.5; ctx.stroke();
}
function hurt(t, testo) {
  if (t < invincibileFino) return;
  cuoriPersi++;
  vite--; invincibileFino = t + PAUSA_DANNO; suonoDanno();
  msg = testo || 'Ahi!'; msgFino = performance.now() + 1200;
  if (vite <= 0) { stato = 'perso'; suonoSconfitta(); registraPunteggio(); }
}

// ---------- Il gufo con il mantello ----------
function aggiornaGufo(t) {
  const g = boss;
  if (g.fase === 'volo') {
    const dx = g.wx - g.x, dy = g.wy - g.y, d = Math.hypot(dx, dy);
    if (d < 8) { g.wx = 40 + Math.random()*560; g.wy = 70 + Math.random()*270; }
    else { g.x += dx/d * VEL_GUFO; g.y += dy/d * VEL_GUFO; }
    if (t > g.prossimoPicchio) { g.fase = 'picchia'; g.tx = px + PW/2; }
    if (t > g.prossimaPiuma) {
      piume.push({ x: g.x + (Math.random()-0.5)*40, y: g.y + 20, vy: 2.5 });
      g.prossimaPiuma = t + 1500 + Math.random()*900;
    }
  } else if (g.fase === 'picchia') {
    g.x += (g.tx - g.x) * 0.03; g.y += 2.5;
    if (g.y >= 330) g.fase = 'risale';
  } else if (g.fase === 'risale') {
    g.y -= 1.8;
    if (g.y <= 90) { g.fase = 'volo'; g.prossimoPicchio = t + 3800; }
  }
  if (dist(g.x, g.y, px + PW/2, centroY()) < 34) hurt(t, 'Ahi! Ti ha colpito il gufo!');
}

// ---------- Lo yeti ----------
const YETI_ALTEZZA = 78, YETI_MEZZA = 28;
function aggiornaYeti(t) {
  const b = boss, centro = px + PW/2;
  if (!b.entrato) {
    b.x -= VEL_YETI * 1.5; b.dir = -1;
    if (b.x <= W - 50) b.entrato = true;
  } else {
    b.dir = centro < b.x ? -1 : 1;
    if (Math.abs(centro - b.x) > 60) b.x += b.dir * VEL_YETI;     // si avvicina ma si ferma a distanza
    b.x = Math.max(YETI_MEZZA, Math.min(W - YETI_MEZZA, b.x));
    if (t > b.prossimaPalla) {                                    // lancia una palla di neve verso di te
      const lx = b.x + b.dir*20, ly = 440 - 60;
      palle.push({ x: lx, y: ly, vx: Math.max(-4, Math.min(4, (centro - lx) / 66)), vy: -4.5 });
      b.prossimaPalla = t + 2400 + Math.random()*600;
    }
  }
  if (Math.abs(centro - b.x) < YETI_MEZZA + 10 && py + PH > 440 - YETI_ALTEZZA + 2) hurt(t, 'Ahi! Ti ha colpito lo yeti!');
}

// ---------- Il Re delle Nuvole ----------
function aggiornaReNuvole(t) {
  const b = boss, centro = px + PW/2;
  const dx = b.wx - b.x, dy = b.wy - b.y, d = Math.hypot(dx, dy);
  if (d < 8) { b.wx = 80 + Math.random()*(W - 160); b.wy = 345 + Math.random()*45; }
  else { b.x += dx/d * VEL_RE; b.y += dy/d * VEL_RE; }
  b.dir = centro < b.x ? -1 : 1;
  if (!b.fulmini) b.fulmini = [];
  if (t > b.prossimaPalla) {                                              // chiama i fulmini: appare prima un avviso, poi cade
    const offs = b.colpi % 3 === 2 ? [-110, 0, 110] : [0];                // ogni tre colpi: tre fulmini
    offs.forEach((o, i) => b.fulmini.push({ x: Math.max(30, Math.min(W - 30, centro + o)), t0: t + 900 + i*250, fine: t + 1150 + i*250, creato: t }));
    b.colpi++; b.prossimaPalla = t + 2700 + Math.random()*700 + (offs.length > 1 ? 600 : 0);
  }
  for (const f of b.fulmini) if (t >= f.t0 && t <= f.fine && Math.abs(centro - f.x) < 16) hurt(t, 'Ahi! Un fulmine del Re delle Nuvole!');
  b.fulmini = b.fulmini.filter(f => t < f.fine + 100);
  if (dist(b.x, b.y, centro, centroY()) < 46) hurt(t, 'Ahi! Ti ha toccato il Re delle Nuvole!');
}

// ---------- Il Gorilla Spaziale ----------
function aggiornaGorilla(t) {
  const b = boss, centro = px + PW/2;
  if (!b.entrato) { b.x -= 1.1 * TURBO; b.dir = -1; if (b.x <= W - 90) b.entrato = true; }
  else if (b.salto) {                                                  // balzo col jetpack: sale e ricade dove eri tu
    const p = Math.min(1, (t - b.salto.t0) / b.salto.dur);
    b.x = b.salto.x0 + (b.salto.x1 - b.salto.x0) * p; b.y = 440 - 190 * 4 * p * (1 - p);
    if (p >= 1) {
      b.y = 440; b.x = b.salto.x1; b.salto = null; b.botta = t;
      palle.push({ x: b.x - 34, y: 428, vx: -3.2, vy: 0, onda: true });
      palle.push({ x: b.x + 34, y: 428, vx: 3.2, vy: 0, onda: true });
      b.prossimaPalla = t + 1800 + Math.random()*600;
    }
  } else {
    b.dir = centro < b.x ? -1 : 1;
    const d = Math.abs(centro - b.x);
    if (d > 300) b.x += b.dir * VEL_GORILLA;
    else if (d < 170) b.x -= b.dir * VEL_GORILLA;
    b.x = Math.max(80, Math.min(W - 80, b.x));
    if (!b.mira && t > b.prossimaPalla) { b.mira = t + 800; b.balzo = b.colpi % 3 === 2; }      // si batte i pugni sul petto
    if (b.mira && t > b.mira) {
      if (b.balzo) b.salto = { t0: t, dur: 1200, x0: b.x, x1: Math.max(80, Math.min(W - 80, centro)) };
      else {
        const lx = b.x + b.dir*36, ly = 340;
        palle.push({ x: lx, y: ly, vx: Math.max(-4.5, Math.min(4.5, (centro - lx) / 63)), vy: -3.5, meteora: true });
        b.prossimaPalla = t + 2400 + Math.random()*700;
      }
      b.colpi++; b.mira = 0;
    }
  }
  if (Math.abs(centro - b.x) < 40 && py + PH > b.y - 120 && py < b.y) hurt(t, 'Ahi! Ti ha colpito il Gorilla Spaziale!');
}

// ---------- L'Orso di Peluche gigante ----------
const COL_PALLE = ['#ff4d6d', '#4dc3ff', '#ffd23f', '#4cd964'];
function aggiornaOrso(t) {
  const b = boss, centro = px + PW/2;
  if (!b.entrato) { b.x -= 1.1 * TURBO; b.dir = -1; if (b.x <= W - 90) b.entrato = true; }
  else {
    b.dir = centro < b.x ? -1 : 1;
    const d = Math.abs(centro - b.x);
    if (d > 300) b.x += b.dir * VEL_ORSO;
    else if (d < 170) b.x -= b.dir * VEL_ORSO;
    b.x = Math.max(80, Math.min(W - 80, b.x));
    if (!b.mira && t > b.prossimaPalla) { b.mira = t + 800; b.pesta = b.colpi % 3 === 2; }      // alza le braccia
    if (b.mira && t > b.mira) {
      if (b.pesta) {                                                                             // ogni tre colpi: batte i piedi e partono due onde per terra
        b.botta = t;
        palle.push({ x: b.x - 34, y: 428, vx: -3.2, vy: 0, onda: true });
        palle.push({ x: b.x + 34, y: 428, vx: 3.2, vy: 0, onda: true });
      } else {                                                                                   // lancia una palla che rimbalza
        palle.push({ x: b.x + b.dir*40, y: 350, vx: b.dir * 2.6, vy: -2.5, rimb: 3, giocattolo: true, col: COL_PALLE[Math.floor(Math.random()*4)] });
      }
      b.colpi++; b.mira = 0; b.prossimaPalla = t + 2400 + Math.random()*700;
    }
  }
  if (Math.abs(centro - b.x) < 40 && py + PH > 440 - 110) hurt(t, "Ahi! Ti ha colpito l'Orso di Peluche!");
}

// ---------- Il Golem di Cristallo ----------
const CRISTALLI = ['#4de8ff', '#b98cff', '#ff7ad9', '#7dffb0'];
function aggiornaGolem(t) {
  const b = boss, centro = px + PW/2;
  if (!b.entrato) { b.x -= 1.1 * TURBO; b.dir = -1; if (b.x <= W - 90) b.entrato = true; }
  else {
    b.dir = centro < b.x ? -1 : 1;
    const d = Math.abs(centro - b.x);
    if (d > 300) b.x += b.dir * VEL_GOLEM;
    else if (d < 170) b.x -= b.dir * VEL_GOLEM;
    b.x = Math.max(70, Math.min(W - 70, b.x));
    if (!b.mira && t > b.prossimaPalla) {                                // il cuore di cristallo si illumina
      b.mira = t + 800; b.cadute = b.colpi % 3 === 2;
      if (b.cadute) b.avvisi = [-80, 0, 80].map(dx => ({ x: Math.max(30, Math.min(W - 30, centro + dx)) }));   // segni per terra: da l\u00ec cadranno i cristalli
    }
    if (b.mira && t > b.mira) {
      if (b.cadute) {
        for (const a of b.avvisi) palle.push({ x: a.x, y: -10, vx: 0, vy: 4, cristallo: true, col: CRISTALLI[Math.floor(Math.random()*4)] });
        b.avvisi = [];
      } else {
        const lx = b.x + b.dir*40, ly = 350;
        palle.push({ x: lx, y: ly, vx: Math.max(-4.5, Math.min(4.5, (centro - lx) / 63)), vy: -3.5, cristallo: true, col: CRISTALLI[Math.floor(Math.random()*4)] });
      }
      b.colpi++; b.mira = 0; b.prossimaPalla = t + 2300 + Math.random()*700;
    }
  }
  if (Math.abs(centro - b.x) < 38 && py + PH > 440 - 120) hurt(t, 'Ahi! Ti ha colpito il Golem di Cristallo!');
}

// ---------- La Strega dei Dolciumi ----------
const GUSTI = ['#ff8fc7', '#8b5a3c', '#8df0c8', '#ffe27a'];             // fragola, cioccolato, menta, limone
function aggiornaStrega(t) {
  const b = boss, centro = px + PW/2;
  if (!b.entrato) { b.x -= 1.2 * TURBO; b.dir = -1; if (b.x <= W - 90) b.entrato = true; }
  else {
    b.dir = centro < b.x ? -1 : 1;
    const d = Math.abs(centro - b.x);
    if (d > 300) b.x += b.dir * VEL_STREGA;
    else if (d < 170) b.x -= b.dir * VEL_STREGA;
    b.x = Math.max(70, Math.min(W - 70, b.x));
    if (!b.mira && t > b.prossimaPalla) { b.mira = t + 700; b.pioggia = b.colpi % 3 === 2; }   // la bacchetta si illumina
    if (b.mira && t > b.mira) {
      if (b.pioggia) {                                                    // ogni tre colpi: pioggia di caramelle dall'alto
        for (const dx of [-80, 0, 80]) palle.push({ x: Math.max(30, Math.min(W - 30, centro + dx)), y: -10, vx: 0, vy: 1, dolce: true, col: GUSTI[Math.floor(Math.random()*GUSTI.length)] });
      } else {
        const lx = b.x + b.dir*46, ly = 340;
        palle.push({ x: lx, y: ly, vx: Math.max(-4.5, Math.min(4.5, (centro - lx) / 66)), vy: -3, dolce: true, col: GUSTI[Math.floor(Math.random()*GUSTI.length)] });
      }
      b.colpi++; b.mira = 0; b.prossimaPalla = t + 2300 + Math.random()*700;
    }
  }
  if (Math.abs(centro - b.x) < 34 && py + PH > 440 - 110) hurt(t, 'Ahi! Ti ha colpito la Strega dei Dolciumi!');
}

// ---------- Il Capitano Pirata col cannone ----------
function aggiornaCapitano(t) {
  const b = boss, centro = px + PW/2;
  if (!b.entrato) { b.x -= 1.2 * TURBO; b.dir = -1; if (b.x <= W - 100) b.entrato = true; }
  else {
    b.dir = centro < b.x ? -1 : 1;
    const d = Math.abs(centro - b.x);
    if (d > 300) b.x += b.dir * VEL_CAPITANO;
    else if (d < 180) b.x -= b.dir * VEL_CAPITANO;
    b.x = Math.max(95, Math.min(W - 95, b.x));
    if (!b.mira && t > b.prossimaPalla) b.mira = t + 700;                // accende la miccia
    if (b.mira && t > b.mira) {                                           // BUM!
      const lx = b.x + b.dir*70, ly = 392, vx = Math.max(-4, Math.min(4, (centro - lx) / 66));
      palle.push({ x: lx, y: ly, vx, vy: -4.5, cannone: true });
      if (b.colpi % 3 === 2) palle.push({ x: lx, y: ly, vx: vx * 0.6, vy: -5.2, cannone: true });   // ogni tanto due palle
      b.colpi++; b.rinculo = t; b.mira = 0; b.prossimaPalla = t + 2400 + Math.random()*700;
    }
  }
  if (Math.abs(centro - b.x) < 40 && py + PH > 440 - 90) hurt(t, 'Ahi! Ti ha colpito il Capitano Pirata!');
}

// ---------- Il Fantasma Re ----------
function aggiornaRe(t) {
  const b = boss, centro = px + PW/2;
  b.alfa += ((b.vis ? 1 : 0) - b.alfa) * 0.08;                         // appare e svanisce piano piano
  if (!b.vis) {
    if (t > b.rivisFino) {
      b.vis = true; b.finoVis = t + 4200; b.mira = 0; b.prossimaPalla = t + 1100;
      for (let k = 0; k < 30; k++) { b.x = 90 + Math.random()*(W - 180); if (Math.abs(b.x - centro) > 150) break; }
      b.y = 365 + Math.random()*35;
    }
    return;
  }
  if (t > b.finoVis) { b.vis = false; b.rivisFino = t + 1500; b.mira = 0; return; }
  b.dir = centro < b.x ? -1 : 1;
  b.x += b.dir * 0.35 * TURBO; b.x = Math.max(60, Math.min(W - 60, b.x));
  if (!b.mira && t > b.prossimaPalla) b.mira = t + 600;                // la corona si illumina, poi lancia 3 fiammelle
  if (b.mira && t > b.mira) {
    const ox = b.x + b.dir*16, oy = b.y, base = Math.atan2((py + PH/2) - oy, centro - ox);
    for (const da of [-0.4, 0, 0.4]) palle.push({ x: ox, y: oy, vx: Math.cos(base + da) * 2.3, vy: Math.sin(base + da) * 2.3, spettro: true });
    b.mira = 0; b.prossimaPalla = t + 2100 + Math.random()*700;
  }
  if (b.alfa > 0.6 && dist(b.x, b.y, centro, centroY()) < 34) hurt(t, 'Uh! Ti ha toccato il Fantasma Re!');
}

// ---------- Il mago cattivo ----------
function aggiornaMago(t) {
  const b = boss, centro = px + PW/2;
  if (!b.vis) {                                                     // e' sparito: ricompare tra poco
    if (t > b.rivisFino) { b.vis = true; b.visDa = t; b.prossimoTp = t + 3500 + Math.random()*1500; b.prossimaPalla = Math.max(b.prossimaPalla, t + 900); b.mira = 0; }
    return;
  }
  b.dir = centro < b.x ? -1 : 1;
  if (t > b.prossimoTp) {                                           // si teletrasporta lontano da te
    b.puffX = b.x; b.puffT = t; b.vis = false; b.rivisFino = t + 800; b.mira = 0;
    let nx = b.x;
    for (let k = 0; k < 30; k++) { nx = 70 + Math.random()*(W - 140); if (Math.abs(nx - centro) > 170) break; }
    b.x = nx; return;
  }
  if (!b.mira && t > b.prossimaPalla) b.mira = t + 650;             // il bastone si illumina, poi lancia
  if (b.mira && t > b.mira) {
    const ox = b.x + b.dir*30, oy = 344, ddx = centro - ox, ddy = (py + PH/2) - oy, dd = Math.hypot(ddx, ddy) || 1;
    palle.push({ x: ox, y: oy, vx: ddx/dd * 2.7, vy: ddy/dd * 2.7, magia: true });
    b.mira = 0; b.prossimaPalla = t + 1900 + Math.random()*900;
  }
  if (Math.abs(centro - b.x) < 30 && py + PH > 440 - 90) hurt(t, 'Ahi! Ti ha colpito il mago cattivo!');
}

// ---------- Il robot gigante ----------
function aggiornaRobot(t) {
  const b = boss, centro = px + PW/2;
  if (!b.entrato) { b.x -= VEL_GIGANTE * 1.5; b.dir = -1; if (b.x <= W - 80) b.entrato = true; }
  else {
    b.dir = centro < b.x ? -1 : 1;
    const d = Math.abs(centro - b.x);
    if (d > 300) b.x += b.dir * VEL_GIGANTE;
    else if (d < 170) b.x -= b.dir * VEL_GIGANTE;
    b.x = Math.max(70, Math.min(W - 70, b.x));
    if (!b.mira && t > b.prossimaPalla) { b.mira = t + 800; b.alto = Math.random() < 0.5; }   // prima si mette in mira
    if (b.mira && t > b.mira) {                                                                // poi spara il laser
      palle.push({ x: b.x + b.dir*56, y: b.alto ? 396 : 428, vx: b.dir*5.5, vy: 0, laser: true });
      b.mira = 0; b.prossimaPalla = t + 2300 + Math.random()*700;
    }
  }
  if (Math.abs(centro - b.x) < 46 && py + PH > 440 - 110) hurt(t, 'Ahi! Ti ha colpito il robot gigante!');
}

// ---------- Il cammello che sputa ----------
function aggiornaCammello(t) {
  const b = boss, centro = px + PW/2;
  if (!b.entrato) { b.x -= VEL_CAMMELLO * 1.5; b.dir = -1; if (b.x <= W - 70) b.entrato = true; }
  else {
    b.dir = centro < b.x ? -1 : 1;
    const d = Math.abs(centro - b.x);
    if (d > 260) b.x += b.dir * VEL_CAMMELLO;               // se sei lontano si avvicina
    else if (d < 150) b.x -= b.dir * VEL_CAMMELLO;          // se ti avvicini troppo si allontana
    b.x = Math.max(60, Math.min(W - 60, b.x));
    if (t > b.prossimaPalla) {                              // sputa una palla di saliva verso di te
      const lx = b.x + b.dir*44, ly = 440 - 80;
      palle.push({ x: lx, y: ly, vx: Math.max(-4.5, Math.min(4.5, (centro - lx) / 54)), vy: -3, sputo: true });
      b.prossimaPalla = t + 2300 + Math.random()*800;
    }
  }
  if (Math.abs(centro - b.x) < 52 && py + PH > 440 - 90 + 2) hurt(t, 'Ahi! Ti ha colpito il cammello!');
}

// ---------- La piovra gigante ----------
function aggiornaPiovra(t) {
  const b = boss, centro = px + PW/2;
  if (b.fase === 'volo') {                                    // nuota lentamente per l'acqua
    const dx = b.wx - b.x, dy = b.wy - b.y, d = Math.hypot(dx, dy);
    if (d < 8) { b.wx = 70 + Math.random()*500; b.wy = PIOVRA_ALTO + Math.random()*PIOVRA_SPAZIO; }
    else { b.x += dx/d * VEL_PIOVRA; b.y += dy/d * VEL_PIOVRA; }
    if (t > b.prossimoPicchio) { b.fase = 'picchia'; b.tx = centro; }
    if (t > b.prossimaPalla) {                                // spruzza una nuvola d'inchiostro verso di te
      const ddx = centro - b.x, ddy = (py + PH/2) - (b.y + 20), dd = Math.hypot(ddx, ddy) || 1;
      palle.push({ x: b.x, y: b.y + 20, vx: ddx/dd * 2.2, vy: ddy/dd * 2.2, inchiostro: true });
      b.prossimaPalla = t + 2600 + Math.random()*900;
    }
  } else if (b.fase === 'picchia') {                          // si tuffa verso di te
    b.x += (b.tx - b.x) * 0.03; b.y += 2.2;
    if (b.y >= 330) b.fase = 'risale';
  } else {
    b.y -= 1.6;
    if (b.y <= PIOVRA_RISALE) { b.fase = 'volo'; b.prossimoPicchio = t + 5500; }
  }
  b.dir = centro < b.x ? -1 : 1;
  if (dist(b.x, b.y, centro, centroY()) < 46) hurt(t, 'Ahi! Ti ha colpito la piovra!');
}

// ---------- Il drago ----------
function aggiornaDrago(t) {
  const b = boss, centro = px + PW/2;
  const dx = b.wx - b.x, dy = b.wy - b.y, d = Math.hypot(dx, dy);
  if (d < 8) { b.wx = 60 + Math.random()*520; b.wy = DRAGO_ALTO + Math.random()*110; }
  else { b.x += dx/d * VEL_DRAGO; b.y += dy/d * VEL_DRAGO; }
  b.dir = centro < b.x ? -1 : 1;
  if (t > b.prossimaPalla) {                                  // sputa una palla di fuoco verso di te
    const ox = b.x + b.dir*30, oy = b.y + 6;
    const ddx = centro - ox, ddy = (py + PH/2) - oy, dd = Math.hypot(ddx, ddy) || 1;
    palle.push({ x: ox, y: oy, vx: ddx/dd * VEL_FUOCO, vy: ddy/dd * VEL_FUOCO, fuoco: true });
    b.prossimaPalla = t + 2200 + Math.random()*900;
  }
  if (dist(b.x, b.y, centro, centroY()) < 38) hurt(t, 'Ahi! Ti ha colpito il drago!');
}

// ---------- Alberto15 ----------
function preparaAlberto(t) {
  Object.assign(boss, { x: W + 80, y: 440, vy: 0, wx: W - 130, colpi: 0, cappelli: [], prossimaPalla: t + 2500, prossimoSalto: t + 4000 });
}
function aggiornaAlberto(t) {
  const b = boss, centro = px + PW/2;
  if (Math.abs(b.wx - b.x) < 4) b.wx = 70 + Math.random()*(W - 140);          // cammina di qua e di l\u00e0
  else b.x += Math.sign(b.wx - b.x) * VEL_ALBERTO;
  if (b.y >= 440 && t > b.prossimoSalto) { b.vy = -SALTO_ALBERTO; b.prossimoSalto = t + 3500 + Math.random()*1500; }
  b.y += b.vy; b.vy += 0.4;
  if (b.y >= 440) { b.y = 440; b.vy = 0; }
  b.dir = centro < b.x ? -1 : 1;
  if (t > b.prossimaPalla && b.x < W - 20) {                                  // lancia il cappello (ogni 3 volte: tre cappelli)
    const hx = b.x, hy = b.y - 100, a = Math.atan2(py + PH/2 - hy, centro - hx);
    (b.colpi % 3 === 2 ? [-0.35, 0, 0.35] : [0]).forEach(o => b.cappelli.push({ x: hx, y: hy, vx: Math.cos(a + o)*VEL_CAPPELLO, vy: Math.sin(a + o)*VEL_CAPPELLO }));
    b.colpi++; b.prossimaPalla = t + PAUSA_CAPPELLO;
  }
  for (const c of b.cappelli) {
    c.x += c.vx; c.y += c.vy;
    if (dist(c.x, c.y, centro, centroY()) < 18) { c.preso = true; hurt(t, 'Ahi! Il cappello di Alberto15!'); }
  }
  b.cappelli = b.cappelli.filter(c => !c.preso && c.x > -30 && c.x < W + 30 && c.y > -30 && c.y < 460);
  if (Math.abs(centro - b.x) < 30 && py + PH > b.y - 100 && py < b.y) hurt(t, 'Ahi! Ti ha toccato Alberto15!');
}
function disegnaAlberto(t) {
  const b = boss;
  ctx.save(); ctx.imageSmoothingEnabled = false;                              // i pixel restano netti
  if (b.flashFino > t) ctx.globalAlpha = 0.45;                                // lampeggia quando lo colpisci
  ctx.drawImage(ALBERTO_IMG, 6, 4, 18, 23, b.x - 45, b.y - 115, 90, 115);
  ctx.fillStyle = '#111';                                                     // la scritta ALBERTO in pixel
  const LETTERE = { A: '010101111101101', L: '100100100100111', B: '110101110101110', E: '111100110100111', R: '110101110110101', T: '111010010010010', O: '111101101101111' };
  [...'ALBERTO'].forEach((l, n) => [...LETTERE[l]].forEach((v, i) => { if (v === '1') ctx.fillRect(b.x + 48 + (i % 3)*3, b.y - 125 + n*18 + Math.floor(i/3)*3, 3, 3); }));
  ctx.restore();
  for (const c of b.cappelli || []) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(t/90);
    ctx.fillStyle = '#000'; ctx.strokeStyle = '#ffa500'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(12, 10); ctx.lineTo(-12, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
function disegnaSfondoFesta(t) {                              // la grande cucina
  ctx.fillStyle = '#f3e3c3'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#d9c39a'; ctx.lineWidth = 2;                             // piastrelle
  for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = '#7a4a26'; ctx.fillRect(30, 80, 170, 12); ctx.fillRect(440, 80, 170, 12);          // mensole
  [[50, '#d62828'], [95, '#2f6fd6'], [145, '#4caf50'], [460, '#ff9f1c'], [515, '#8e44ad'], [565, '#d62828']].forEach(([x, c]) => {
    ctx.fillStyle = c; ctx.fillRect(x, 50, 30, 30); ctx.fillStyle = '#555'; ctx.fillRect(x - 3, 46, 36, 5); });     // pentole
  ctx.fillStyle = '#8a3b22'; ctx.fillRect(250, 270, 150, 170); ctx.beginPath(); ctx.arc(325, 270, 75, Math.PI, 0); ctx.fill();   // forno gigante
  ctx.fillRect(305, 120, 40, 90);
  ctx.fillStyle = '#2a1810'; ctx.fillRect(280, 320, 90, 70); ctx.beginPath(); ctx.arc(325, 320, 45, Math.PI, 0); ctx.fill();
  for (let i = 0; i < 5; i++) { const h = 30 + Math.sin(t/120 + i*2)*10; ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff7a1f';
    ctx.beginPath(); ctx.moveTo(283 + i*17, 390); ctx.lineTo(291 + i*17, 390 - h); ctx.lineTo(299 + i*17, 390); ctx.fill(); }
  ctx.fillStyle = 'rgba(40,20,10,0.35)'; ctx.fillRect(0, 0, W, 44);            // fascia scura per leggere i punti
}
// ---------- Pagey ----------
function preparaPagey(t) {
  Object.assign(boss, { x: W + 80, y: 380, wx: W - 130, wy: 380, colpi: 0, aerei: [], prossimaPalla: t + 2200 });
}
function aggiornaPagey(t) {
  const b = boss, centro = px + PW/2;
  const dx = b.wx - b.x, dy = b.wy - b.y, d = Math.hypot(dx, dy);
  if (d < 6) { b.wx = 80 + Math.random()*(W - 160); b.wy = 320 + Math.random()*120; }   // svolazza come un foglio
  else { b.x += dx/d * VEL_PAGEY; b.y += dy/d * VEL_PAGEY; }
  b.dir = centro < b.x ? -1 : 1;
  if (t > b.prossimaPalla && b.x < W - 20) {                                  // lancia aeroplanini (ogni 3 volte: tre)
    const hx = b.x, hy = b.y - 55, a = Math.atan2(py + PH/2 - hy, centro - hx);
    (b.colpi % 3 === 2 ? [-0.35, 0, 0.35] : [0]).forEach(o => b.aerei.push({ x: hx, y: hy, vx: Math.cos(a + o)*VEL_AEREO, vy: Math.sin(a + o)*VEL_AEREO }));
    b.colpi++; b.prossimaPalla = t + PAUSA_AEREO;
  }
  for (const c of b.aerei) {
    c.x += c.vx; c.y += c.vy;
    if (dist(c.x, c.y, centro, centroY()) < 17) { c.preso = true; hurt(t, 'Ahi! Un aeroplanino di Pagey!'); }
  }
  b.aerei = b.aerei.filter(c => !c.preso && c.x > -30 && c.x < W + 30 && c.y > -30 && c.y < 460);
  if (Math.abs(centro - b.x) < 36 && py + PH > b.y - 95 && py < b.y) hurt(t, 'Ahi! Ti ha toccato Pagey!');
}
function disegnaPagey(t) {
  const b = boss, x = b.x - 51, y = b.y - 108;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  if (b.flashFino > t) ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#ffffff';                                                  // il foglio bianco dietro al disegno
  [[4,10,1],[3,14,2],[2,15,3],[1,16,4],[0,16,5],[0,16,9],[0,16,10],[0,15,11],[0,14,14],[0,14,15],[1,13,16]].forEach(([a, z, r]) => ctx.fillRect(x + a*6, y + r*6, (z - a + 1)*6, 6));
  ctx.fillRect(x, y + 36, 90, 54);
  ctx.drawImage(PAGEY_IMG, 12, 5, 17, 18, x, y, 102, 108);
  ctx.restore();
  for (const c of b.aerei || []) {                                            // aeroplanini di carta
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(c.vy, c.vx));
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-11, -9); ctx.lineTo(-5, 0); ctx.lineTo(-11, 9); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-5, 0); ctx.stroke();
    ctx.restore();
  }
}
function disegnaSfondoScuola(t) {                                  // l'aula
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(150, 90, 340, 190);                 // lavagna
  ctx.fillStyle = '#1f5c3f'; ctx.fillRect(160, 100, 320, 170);
  ctx.fillStyle = '#e8f5e8'; ctx.textAlign = 'center'; ctx.font = 'bold 28px Arial'; ctx.fillText('2 + 2 = 4', 320, 150); ctx.font = '22px Arial'; ctx.fillText('A B C D E F', 320, 200); ctx.textAlign = 'left';
  [30, 540].forEach(x => { ctx.fillStyle = '#fff'; ctx.fillRect(x, 100, 70, 100); ctx.fillStyle = '#8fd3ff'; ctx.fillRect(x + 5, 105, 60, 90); ctx.fillStyle = '#fff'; ctx.fillRect(x + 33, 100, 4, 100); ctx.fillRect(x, 148, 70, 4); });   // finestre
  ctx.fillStyle = '#c9a46a'; ctx.fillRect(0, 395, W, 45);                     // zoccolo di legno
  ctx.fillStyle = 'rgba(40,30,10,0.45)'; ctx.fillRect(0, 0, W, 66);           // fascia scura per leggere i punti
}
// ---------- Boing, il pupazzo a molla ----------
function preparaBoing(t) {
  Object.assign(boss, { x: W - 90, y: -60, vx: 0, vy: 0, aTerra: false, salti: 0, onde: [], prossimoSalto: 0 });
}
function aggiornaBoing(t) {
  const b = boss, centro = px + PW/2;
  b.dir = centro < b.x ? -1 : 1;
  if (!b.aTerra) {                                                   // in aria
    b.x = Math.max(50, Math.min(W - 50, b.x + b.vx)); b.y += b.vy; b.vy += 0.35;
    if (b.y >= 440) {                                                // atterra: due onde sul pavimento (saltale!)
      b.y = 440; b.aTerra = true; b.prossimoSalto = t + PAUSA_BOING;
      b.onde.push({ x: b.x, v: -2.4 * TURBO }, { x: b.x, v: 2.4 * TURBO });
    }
  } else if (t > b.prossimoSalto) {                                  // salta verso il ninja
    b.salti++; b.aTerra = false; b.vy = -(b.salti % 3 === 0 ? SALTO_BOING + 3 : SALTO_BOING);
    b.vx = (centro - b.x) / (2 * -b.vy / 0.35);
  }
  for (const o of b.onde) {
    o.x += o.v;
    if (Math.abs(centro - o.x) < 14 && py + PH > 424) hurt(t, "Ahi! L'onda di Boing! Saltala!");
  }
  b.onde = b.onde.filter(o => o.x > -20 && o.x < W + 20);
  if (Math.abs(centro - b.x) < 34 && py + PH > b.y - 100 && py < b.y) hurt(t, 'Ahi! Boing ti \u00e8 saltato addosso!');
}
function disegnaBoing(t) {
  const b = boss, x = b.x, y = b.y, lampo = b.flashFino > t, molla = b.aTerra ? 26 + Math.sin(t/120)*4 : 40;
  for (const o of b.onde || []) { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(o.x - 12, 440); ctx.lineTo(o.x, 422); ctx.lineTo(o.x + 12, 440); ctx.fill(); }
  ctx.fillStyle = lampo ? '#fff' : '#7b3fbf'; ctx.fillRect(x - 32, y - 40, 64, 40);                       // scatola
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 32, y - 40, 64, 6); ctx.fillRect(x - 5, y - 40, 10, 40);
  ctx.strokeStyle = '#8a96a8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - 40);                 // molla
  for (let i = 1; i <= 5; i++) ctx.lineTo(x + (i % 2 ? 12 : -12), y - 40 - molla*i/5);
  ctx.stroke();
  const hy = y - 40 - molla - 22;
  ctx.fillStyle = lampo ? '#fff' : '#7ddc5a'; ctx.beginPath(); ctx.arc(x, hy, 26, 0, 7); ctx.fill();      // testa
  ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.moveTo(x - 22, hy - 14); ctx.lineTo(x, hy - 48); ctx.lineTo(x + 22, hy - 14); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, hy - 49, 6, 0, 7); ctx.fill();                   // pon pon
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 9, hy - 4, 7, 0, 7); ctx.arc(x + 9, hy - 4, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(x - 9 + b.dir*3, hy - 3, 3, 0, 7); ctx.arc(x + 9 + b.dir*3, hy - 3, 3, 0, 7); ctx.fill();
  ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, hy + 7, 10, 0.2, Math.PI - 0.2); ctx.stroke();
}
function disegnaSfondoParco(t) {                                   // il parco giochi
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7ec8ff'); g.addColorStop(1, '#e6f7ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#d6457a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(320, 220, 130, 0, 7); ctx.stroke();   // ruota panoramica
  for (let i = 0; i < 8; i++) { const a = t/2500 + i*Math.PI/4, cx = 320 + Math.cos(a)*130, cy = 220 + Math.sin(a)*130;
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(320, 220); ctx.lineTo(cx, cy); ctx.stroke(); ctx.fillStyle = i % 2 ? '#ffd23f' : '#4dc3ff'; ctx.fillRect(cx - 11, cy - 6, 22, 18); }
  ctx.lineWidth = 8; ctx.strokeStyle = '#8a96a8'; ctx.beginPath(); ctx.moveTo(250, 440); ctx.lineTo(320, 220); ctx.lineTo(390, 440); ctx.stroke();
  ctx.strokeStyle = '#ff8a1f'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(520, 260); ctx.quadraticCurveTo(560, 420, 630, 430); ctx.stroke();   // scivolo
  ctx.fillStyle = '#3fa34d'; for (let x = 0; x < W + 40; x += 60) { ctx.beginPath(); ctx.arc(x, 440, 34, Math.PI, 0); ctx.fill(); }   // cespugli
  ctx.fillStyle = 'rgba(10,30,60,0.4)'; ctx.fillRect(0, 0, W, 66);           // fascia scura per leggere i punti
}
// ========== I BOSS DAL LIVELLO 18: come si muovono e attaccano lo dice MONDO nel file del livello ==========
function cerchio(x, y, r, colore) { ctx.fillStyle = colore; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
function ovale(x, y, rx, ry, colore) { ctx.fillStyle = colore; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }
function arco(x, y, r, colore) { ctx.fillStyle = colore; ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.fill(); }
function rett(x, y, w, h, colore) { ctx.fillStyle = colore; ctx.fillRect(x, y, w, h); }
function tri(colore, p) { ctx.fillStyle = colore; ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); }
function occhi(x, y, sep, r, d) { for (const k of [-1, 1]) { cerchio(x + k*sep, y, r, '#fff'); cerchio(x + k*sep + d*r*0.4, y, r*0.5, '#000'); } }

function preparaNuovo(t) {
  Object.assign(boss, { x: W + 70, y: MONDO.movimento === 'vola' ? 340 : 440, vy: 0, wx: W - 130, wy: 340, colpi: [], volte: 0, prossimaPalla: t + 2500, prossimoSalto: t + 3000 });
}
function aggiornaNuovo(t) {
  const b = boss, centro = px + PW/2, mov = MONDO.movimento;
  b.dir = centro < b.x ? -1 : 1;
  if (mov === 'vola') {                                              // svolazza, abbastanza in basso da colpirlo
    const dx = b.wx - b.x, dy = b.wy - b.y, d = Math.hypot(dx, dy);
    if (d < 6) { b.wx = 80 + Math.random()*(W - 160); b.wy = 300 + Math.random()*140; }
    else { b.x += dx/d * VEL_BOSS; b.y += dy/d * VEL_BOSS; }
  } else {
    if (Math.abs(b.wx - b.x) < 4) b.wx = 70 + Math.random()*(W - 140);
    else b.x += Math.sign(b.wx - b.x) * VEL_BOSS;
    if (mov === 'salta') {
      if (b.y >= 440 && t > b.prossimoSalto) { b.vy = -9; b.prossimoSalto = t + 2600 + Math.random()*1200; }
      b.y += b.vy; b.vy += 0.4; if (b.y >= 440) { b.y = 440; b.vy = 0; }
    }
  }
  if (t > b.prossimaPalla && b.x < W - 20) {
    b.volte++; b.prossimaPalla = t + PAUSA_BOSS;
    const hx = b.x, hy = b.y - 60, a = Math.atan2(py + PH/2 - hy, centro - hx), v = VEL_COLPO;
    const tira = (ang, g) => b.colpi.push({ x: hx, y: hy, vx: Math.cos(ang)*v, vy: Math.sin(ang)*v, g: g || 0 });
    if (MONDO.attacco === 'mira') tira(a);
    else if (MONDO.attacco === 'ventaglio') { if (b.volte % 3 === 0) [-0.35, 0, 0.35].forEach(o => tira(a + o)); else tira(a); }
    else if (MONDO.attacco === 'rimbalzo') b.colpi.push({ x: hx, y: hy, vx: b.dir*v*0.8, vy: -3, g: 0.18, rimbalzi: 3 });
    else if (MONDO.attacco === 'onde') [-1, 1].forEach(k => b.colpi.push({ x: b.x, y: 426, vx: k*v, vy: 0, g: 0 }));
    else [0, b.volte % 3 === 0 ? -110 : null, b.volte % 3 === 0 ? 110 : null].forEach(o => { if (o !== null) b.colpi.push({ x: Math.max(30, Math.min(W - 30, centro + o)), y: -20, vx: 0, vy: 0, g: 0, parte: t + 900 }); });   // pioggia: prima un avviso
  }
  for (const c of b.colpi) {
    if (c.parte) { if (t < c.parte) continue; c.vy = v_pioggia(); }
    c.vy += c.g; c.x += c.vx; c.y += c.vy;
    if (c.rimbalzi > 0 && c.y > 428 && c.vy > 0) { c.y = 428; c.vy = -c.vy * 0.85; c.rimbalzi--; }
    if (dist(c.x, c.y, centro, centroY()) < 17) { c.preso = true; hurt(t, 'Ahi! Ti ha colpito ' + nomeBossOra() + '!'); }
  }
  b.colpi = b.colpi.filter(c => !c.preso && c.x > -30 && c.x < W + 30 && c.y > -40 && c.y < 460);
  if (Math.abs(centro - b.x) < 36 && py + PH > b.y - 95 && py < b.y) hurt(t, 'Ahi! Ti ha toccato ' + nomeBossOra() + '!');
}
function v_pioggia() { return VEL_COLPO * 1.3; }
function disegnaNuovo(t) {
  const b = boss, lampo = b.flashFino > t, c = colore => lampo ? '#ffffff' : colore;
  for (const q of b.colpi || []) {
    if (q.parte && t < q.parte) { ctx.fillStyle = 'rgba(255,230,80,' + (0.4 + 0.3*Math.sin(t/60)) + ')'; ctx.beginPath(); ctx.ellipse(q.x, 438, 20, 6, 0, 0, 7); ctx.fill(); rett(q.x - 2, 20, 4, 24, '#ffe14d'); rett(q.x - 2, 48, 4, 5, '#ffe14d'); continue; }
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.g || q.parte ? t/150 : Math.atan2(q.vy, q.vx)); MONDO.colpo(t); ctx.restore();
  }
  ctx.save(); ctx.translate(b.x, b.y); MONDO.boss(t, b.dir, c); ctx.restore();
}
function disegnaPiccolo(sn, t) {
  const bianco = sn.flash > t;
  ctx.save(); ctx.translate(sn.x, sn.y - (sn.h || 0)); MONDO.piccolo(t, sn.dir, colore => bianco ? '#ffffff' : colore); ctx.restore();
}

function aggiorna(t) {
  leggiController();
  if (stato === 'teletrasporto' && !teleParti && t - tele0 > 1600) { teleParti = true; salvaProgressi(); location.href = PROSSIMO_LIVELLO + '?' + parametriProgressi(); }
  if (stato !== 'gioco') return;

  if (boss.attivo && boss.hp > 0) {
    const arrabbiato = bossArrabbiato(), xPrima = boss.x;
    const attese = ['prossimaPalla', 'prossimaPiuma', 'prossimoPicchio'], prima = attese.map(a => boss[a]);
    if (boss.tipo === 'nuovo') aggiornaNuovo(t); else if (boss.tipo === 'gufo') aggiornaGufo(t); else if (boss.tipo === 'drago') aggiornaDrago(t); else if (boss.tipo === 'piovra') aggiornaPiovra(t); else if (boss.tipo === 'cammello') aggiornaCammello(t); else if (boss.tipo === 'robot') aggiornaRobot(t); else if (boss.tipo === 'mago') aggiornaMago(t); else if (boss.tipo === 're') aggiornaRe(t); else if (boss.tipo === 'capitano') aggiornaCapitano(t); else if (boss.tipo === 'strega') aggiornaStrega(t); else if (boss.tipo === 'golem') aggiornaGolem(t); else if (boss.tipo === 'orso') aggiornaOrso(t); else if (boss.tipo === 'gorilla') aggiornaGorilla(t); else if (boss.tipo === 'nuvola') aggiornaReNuvole(t); else if (boss.tipo === 'alberto') aggiornaAlberto(t); else if (boss.tipo === 'pagey') aggiornaPagey(t); else if (boss.tipo === 'boing') aggiornaBoing(t); else aggiornaYeti(t);
    if (!['alberto', 'pagey', 'boing', 'nuovo'].includes(boss.tipo))        // questi tre hanno già la loro pausa
      attese.forEach((a, i) => { if (boss[a] !== prima[i] && boss[a] > t) boss[a] = t + (boss[a] - t) / TURBO; });
    if (arrabbiato) {                                                  // attacca e cammina pi\u00f9 in fretta
      attese.forEach((a, i) => { if (boss[a] !== prima[i] && boss[a] > t) boss[a] = t + (boss[a] - t) / RABBIA; });
      if (boss.tipo !== 'boing' && Math.abs(boss.x - xPrima) < 10) boss.x += (boss.x - xPrima) * (RABBIA - 1);
    }
  }
  if (stato !== 'gioco') return;

  // nemici a terra: serpenti, pupazzi di neve e slime
  nemici.forEach(sn => {
    if (sn.tipo === 'serpente') sn.x += sn.dir * VEL_SERPENTE;
    else if (sn.tipo === 'granchio') sn.x += sn.dir * VEL_GRANCHIO;
    else if (sn.tipo === 'robot') sn.x += sn.dir * VEL_ROBOT;
    else if (sn.tipo === 'soldato') sn.x += sn.dir * VEL_SOLDATO;
    else if (sn.tipo === 'fantasma') sn.x += sn.dir * VEL_FANTASMA;
    else if (sn.tipo === 'pirata') sn.x += sn.dir * VEL_PIRATA;
    else if (sn.tipo === 'pallone') { sn.x += sn.dir * VEL_PALLONE; sn.h = Math.abs(Math.sin(t/320 + sn.min)) * 40; }   // rimbalza
    else if (sn.tipo === 'banda') sn.x += sn.dir * VEL_PICCOLO;
    else if (sn.tipo === 'libro') sn.x += sn.dir * VEL_LIBRO;
    else if (sn.tipo === 'forno') sn.x += sn.dir * VEL_FORNO;
    else if (sn.tipo === 'biscotto') sn.x += sn.dir * VEL_BISCOTTO;
    else if (sn.tipo === 'pipistrello') sn.x += sn.dir * VEL_PIPISTRELLO;
    else if (sn.tipo === 'soldatino') sn.x += sn.dir * VEL_SOLDATINO;
    else if (sn.tipo === 'alieno') sn.x += sn.dir * VEL_ALIENO;
    else if (sn.tipo === 'uccellino') sn.x += sn.dir * VEL_UCCELLINO;
    else if (sn.tipo === 'scorpione') {                      // lo scorpione scatta in avanti a intervalli
      if (t > sn.prossimaSosta) { sn.scattoFino = t + 400; sn.prossimaSosta = t + 1500 + Math.random()*800; }
      if (t < (sn.scattoFino || 0)) sn.x += sn.dir * VEL_SCORPIONE;
    }
    else if (sn.tipo === 'slime') {
      if (sn.h > 0 || sn.vh !== 0) {                          // sta saltando
        sn.x += sn.dir * VEL_SLIME; sn.h += sn.vh; sn.vh -= 0.28;
        if (sn.h <= 0) { sn.h = 0; sn.vh = 0; sn.prossimoSalto = t + 900 + Math.random()*900; }
      } else if (t > sn.prossimoSalto) { sn.vh = 4.8; sn.h = 0.01; }
    } else {
      if (t > sn.prossimaSosta) { sn.fermoFino = t + 1200; sn.prossimaSosta = t + 3500 + Math.random()*2000; }   // ogni tanto si ferma
      if (t > sn.fermoFino) sn.x += sn.dir * VEL_PUPAZZO;
    }
    if (sn.x < sn.min) { sn.x = sn.min; sn.dir = 1; }
    if (sn.x > sn.max) { sn.x = sn.max; sn.dir = -1; }
    const { mezza, alto } = dimNemico(sn), base = sn.y - sn.h;
    if (px + PW > sn.x - mezza && px < sn.x + mezza && py + PH > base - alto && py < base)
      hurt(t, sn.tipo === 'banda' ? 'Ahi! Un minion ti ha colpito!' : sn.tipo === 'pallone' ? 'Ahi! Una pallonata!' : sn.tipo === 'libro' ? 'Ahi! Un libro ti ha dato una botta!' : sn.tipo === 'forno' ? 'Ahi! Un forno ti ha scottato!' : sn.tipo === 'serpente' ? 'Ahi! Ti ha morso un serpente!' : sn.tipo === 'uccellino' ? 'Ahi! Un uccellino ti ha beccato!' : sn.tipo === 'alieno' ? 'Zap! Ti ha colpito un alieno!' : sn.tipo === 'soldatino' ? 'Ahi! Ti ha colpito un soldatino di latta!' : sn.tipo === 'pipistrello' ? 'Ahi! Ti ha morso un pipistrello!' : sn.tipo === 'biscotto' ? 'Ahi! Ti ha morso un biscotto cattivo!' : sn.tipo === 'pirata' ? 'Ahi! Ti ha colpito un pirata!' : sn.tipo === 'fantasma' ? 'Uh! Un fantasma ti ha spaventato!' : sn.tipo === 'soldato' ? 'Ahi! Ti ha colpito un soldato!' : sn.tipo === 'robot' ? 'Ahi! Ti ha colpito un robot!' : sn.tipo === 'scorpione' ? 'Ahi! Ti ha punto uno scorpione!' : sn.tipo === 'granchio' ? 'Ahi! Ti ha pizzicato un granchio!' : sn.tipo === 'slime' ? 'Ahi! Ti ha colpito uno slime!' : 'Ahi! Ti ha colpito un pupazzo di neve!');
  });
  if (stato !== 'gioco') return;


  let ax = 0;
  if (modo === 'tastiera') { if (tasti['ArrowLeft']) ax -= SPD; if (tasti['ArrowRight']) ax += SPD; }
  else { if (pad.sx < 0) ax -= SPD; if (pad.sx > 0) ax += SPD; }
  if (tocco.sx) ax = tocco.sx * SPD;
  if (ax) dir = ax > 0 ? 1 : -1;
  accovacciato = onGround && (tocco.giu || (modo === 'tastiera' ? !!tasti['ArrowDown'] : padGiu));
  if (accovacciato) ax = 0;                  // da abbassato ci si gira ma non si cammina
  vx = ax;
  px = Math.max(0, Math.min(W - PW, px + ax));

  // in piedi: controlla che il terreno ci sia ancora
  if (onGround && !piatt.some(p => sopra(p) && Math.abs(py + PH - p.y) < 3)) { onGround = false; vy = 0; }
  if (onGround) coyote = COYOTE; else if (coyote > 0) coyote--;

  // caduta e atterraggio
  if (!onGround) {
    vy = Math.min(vy + G, MAXV);
    const sotto = py + PH;
    py += vy;
    for (const p of piatt) {
      if (vy >= 0 && sotto <= p.y + 2 && py + PH >= p.y && sopra(p)) { py = p.y - PH; vy = 0; onGround = true; airOk = true; break; }
    }
  }

  if (memoriaSalto > 0) { memoriaSalto--; if (onGround) { coyote = COYOTE; salta(); } }

  if (vite <= FIN_DI_VITA && t >= prossimoBattito) { suonoBattito(); ultimoBattito = t; prossimoBattito = t + OGNI_BATTITO; }

  aggiornaColpoAlto(t);
  if (stato !== 'gioco') return;

  for (const c of cuoriCaduti) {
    c.y = Math.min(422, c.y + 2);                                              // scende piano fino a terra
    if (vite < VITE_MAX && Math.abs(c.x - (px + PW/2)) < 22 && Math.abs(c.y - (py + PH/2)) < 28) { vite = Math.min(VITE_MAX, vite + CUORE_VITE); c.preso = true; suonoCuore(); }
  }
  cuoriCaduti = cuoriCaduti.filter(c => !c.preso);

  // shuriken
  shuriken.forEach(s => { s.x += s.vx; s.y += s.vy || 0; });
  shuriken = shuriken.filter(s => s.x > -20 && s.x < W + 20 && !(Math.abs(s.x - s.x0) > GITTATA) && !(s.vy && (s.y - s.y0 > GITTATA || s.y > 450)));
  for (const s of shuriken) {
    if (boss.attivo && boss.hp > 0) {
      const colpitoBoss = boss.tipo === 'nuovo'
        ? Math.abs(s.x - boss.x) < 44 && s.y > boss.y - 110 && s.y < boss.y
        : (boss.tipo === 'gufo' || boss.tipo === 'drago' || boss.tipo === 'piovra')
        ? dist(s.x, s.y, boss.x, boss.y) < (boss.tipo === 'piovra' ? 48 : boss.tipo === 'drago' ? 40 : 34)
        : boss.tipo === 'boing'
          ? Math.abs(s.x - boss.x) < 36 && s.y > boss.y - 130 && s.y < boss.y
          : boss.tipo === 'pagey'
          ? Math.abs(s.x - boss.x) < 46 && s.y > boss.y - 108 && s.y < boss.y
          : boss.tipo === 'alberto'
          ? Math.abs(s.x - boss.x) < 40 && s.y > boss.y - 115 && s.y < boss.y
          : boss.tipo === 'nuvola'
          ? dist(s.x, s.y, boss.x, boss.y) < 60
          : boss.tipo === 'gorilla'
          ? Math.abs(s.x - boss.x) < 48 && s.y > boss.y - 150 && s.y < boss.y
          : boss.tipo === 'orso'
          ? Math.abs(s.x - boss.x) < 46 && s.y > 440 - 150 && s.y < 440
          : boss.tipo === 'golem'
          ? Math.abs(s.x - boss.x) < 42 && s.y > 440 - 150 && s.y < 440
          : boss.tipo === 'strega'
          ? Math.abs(s.x - boss.x) < 38 && s.y > 440 - 200 && s.y < 440
          : boss.tipo === 'capitano'
          ? Math.abs(s.x - boss.x) < 46 && s.y > 440 - 100 && s.y < 440
          : boss.tipo === 're'
          ? boss.vis && boss.alfa > 0.6 && dist(s.x, s.y, boss.x, boss.y) < RE_BERSAGLIO
          : boss.tipo === 'mago'
          ? boss.vis && Math.abs(s.x - boss.x) < 32 && s.y > 440 - 140 && s.y < 440
          : boss.tipo === 'robot'
          ? Math.abs(s.x - boss.x) < 44 && s.y > 440 - 140 && s.y < 440
          : boss.tipo === 'cammello'
          ? Math.abs(s.x - boss.x) < 48 && s.y > 440 - 92 && s.y < 440
          : Math.abs(s.x - boss.x) < YETI_MEZZA + 4 && s.y > 440 - YETI_ALTEZZA && s.y < 440;
      if (colpitoBoss) {
        s.colpito = true; boss.hp--; boss.flashFino = t + 150; suonoColpo(); punteggio += 50;
        if (boss.hp === Math.floor(boss.hpMax / 2) && !['alberto', 'boing'].includes(boss.tipo)) { msg = nomeBossOra() + ' si arrabbia!'; msgFino = performance.now() + 1800; suonoSconfitta(); }
        scossaFino = t + 160; scoppia(s.x, s.y, boss.hp <= 0 ? 60 : 8);
        lampo = { x: s.x, y: s.y, fino: t + 110 };
        if (boss.hp > 0) fermoFino = oraVera() + FERMO_COLPO;
        if (boss.hp <= 0) {
          suonoVittoria();
          punteggio += 500 + vite * 100;          // premio per il boss + 100 per ogni cuore rimasto
          progressi.completati = Math.max(progressi.completati, LIVELLO_NUM); assegnaStelle(); registraPunteggio();
          salvoPerUnPelo = vite === 1;
          vite = VITE_MAX;                       // il coniglio viene curato
          stato = ULTIMO_LIVELLO ? 'vinto' : 'passaggio';
          return;
        }
      }
    }
  }
  for (const s of shuriken) {
    for (const sn of nemici) {
      const alto = dimNemico(sn).alto;
      if (!s.colpito && dist(s.x, s.y, sn.x, sn.y - sn.h - alto/2) < alto/2 + 12) { s.colpito = true; sn.hp--; sn.flash = t + 150; suonoColpo(); }
    }
  }
  shuriken = shuriken.filter(s => !s.colpito);
  for (const sn of nemici) if (sn.hp <= 0) scoppia(sn.x, sn.y - (sn.h || 0) - 16, 16);   // scintille!
  { const prima = nemici.length; nemici = nemici.filter(sn => sn.hp > 0); punteggio += (prima - nemici.length) * 100; }

  // quando i nemici sono finiti, arriva il boss
  // il cuore che cade dopo le ondate
  if (LIVELLO_NUM >= CUORE_DAL_LIVELLO && fase === 'nemici' && !inDialogo && nemici.length === 0 && ondata % CUORE_OGNI === 0 && ultimaOndataCuore !== ondata) {
    ultimaOndataCuore = ondata; cuoriCaduti.push({ x: 60 + Math.random()*(W - 120), y: -20 });
    msg = 'Arriva un cuore!'; msgFino = performance.now() + 1500;
  }
  if (fase === 'nemici' && inDialogo) {
    if (t - dialogoInizio >= DURATA_FRASE * 2) { inDialogo = false; nemici = creaOndata(t); invincibileFino = t + 1000; }
  } else if (fase === 'nemici' && nemici.length === 0 && ondata < ONDATE) { ondata++; inDialogo = true; dialogoInizio = t; }
  if (fase === 'nemici' && !inDialogo && nemici.length === 0) {
    fase = 'boss'; boss.attivo = true;
    if (boss.tipo === 'gufo') { boss.x = 320; boss.y = -30; boss.prossimoPicchio = t + 3500; boss.prossimaPiuma = t + 2500; }
    else if (boss.tipo === 'drago') { boss.x = 320; boss.y = -40; boss.prossimaPalla = t + 3000; }
    else if (boss.tipo === 'piovra') { boss.x = 320; boss.y = -60; boss.fase = 'volo'; boss.prossimaPalla = t + 3000; boss.prossimoPicchio = t + 5000; }
    else if (boss.tipo === 'cammello') { boss.x = W + 60; boss.entrato = false; boss.prossimaPalla = t + 3000; }
    else if (boss.tipo === 'robot') { boss.x = W + 70; boss.entrato = false; boss.mira = 0; boss.prossimaPalla = t + 3200; }
    else if (boss.tipo === 'nuvola') { boss.x = W + 80; boss.y = 360; boss.wx = W - 120; boss.wy = 360; boss.colpi = 0; boss.fulmini = []; boss.prossimaPalla = t + 3000; }
    else if (boss.tipo === 'alberto') preparaAlberto(t);
    else if (boss.tipo === 'nuovo') preparaNuovo(t);
    else if (boss.tipo === 'boing') preparaBoing(t);
    else if (boss.tipo === 'pagey') preparaPagey(t);
    else if (boss.tipo === 'gorilla') { boss.x = W + 80; boss.y = 440; boss.entrato = false; boss.mira = 0; boss.colpi = 0; boss.salto = null; boss.prossimaPalla = t + 3200; }
    else if (boss.tipo === 'orso') { boss.x = W + 80; boss.entrato = false; boss.mira = 0; boss.colpi = 0; boss.prossimaPalla = t + 3200; }
    else if (boss.tipo === 'golem') { boss.x = W + 80; boss.entrato = false; boss.mira = 0; boss.colpi = 0; boss.avvisi = []; boss.prossimaPalla = t + 3200; }
    else if (boss.tipo === 'strega') { boss.x = W + 80; boss.entrato = false; boss.mira = 0; boss.colpi = 0; boss.prossimaPalla = t + 3200; }
    else if (boss.tipo === 'capitano') { boss.x = W + 80; boss.entrato = false; boss.mira = 0; boss.colpi = 0; boss.prossimaPalla = t + 3200; }
    else if (boss.tipo === 're') { boss.x = 320; boss.y = 370; boss.vis = false; boss.alfa = 0; boss.rivisFino = t + 700; boss.mira = 0; boss.prossimaPalla = t + 3200; }
    else if (boss.tipo === 'mago') { boss.x = W - 90; boss.vis = false; boss.rivisFino = t + 700; boss.puffX = boss.x; boss.puffT = t; boss.mira = 0; boss.prossimaPalla = t + 3200; boss.prossimoTp = 0; boss.entrato = true; }
    else { boss.x = W + 50; boss.prossimaPalla = t + 3000; }
    avviaMusica('boss');
    msg = SCENARI[scenario].messaggioBoss; msgFino = performance.now() + 2000;
  }

  // piume e palle di neve
  piume.forEach(p => p.y += p.vy);
  piume = piume.filter(p => p.y < H + 20);
  for (const p of piume) if (dist(p.x, p.y, px + PW/2, centroY()) < 16) { p.colpita = true; hurt(t, 'Ahi! Ti ha colpito una piuma!'); }
  piume = piume.filter(p => !p.colpita);

  palle.forEach(b => { b.x += b.vx; b.y += b.vy; if (!b.fuoco && !b.inchiostro && !b.laser && !b.magia && !b.spettro && !b.onda) b.vy += 0.15;
    if (b.rimb > 0 && b.y > 428 && b.vy > 0) { b.vy = -b.vy * 0.85; b.y = 428; b.rimb--; }          // le palle rimbalzano per terra
  });
  palle = palle.filter(b => b.y < 450 && b.x > -20 && b.x < W + 20);
  for (const b of palle) if (dist(b.x, b.y, px + PW/2, centroY()) < 16) { b.colpita = true; hurt(t, b.meteora ? 'Ahi! Un meteorite!' : b.onda ? "Ahi! L'onda d'urto del gorilla!" : b.giocattolo ? 'Ahi! Una palla gigante!' : b.cristallo ? 'Ahi! Una scheggia di cristallo!' : b.dolce ? 'Ahi! Una caramella stregata!' : b.cannone ? 'Ahi! Una palla di cannone!' : b.spettro ? 'Uh! Una fiammella del Fantasma Re!' : b.magia ? 'Ahi! Una magia del mago cattivo!' : b.laser ? 'Ahi! Il raggio laser del robot!' : b.sputo ? 'Ahi! Il cammello ti ha sputato addosso!' : b.inchiostro ? "Ahi! Una nuvola d'inchiostro!" : b.fuoco ? 'Ahi! Una palla di fuoco!' : 'Ahi! Una palla di neve!'); }
  palle = palle.filter(b => !b.colpita);
}

// ---------- Disegno: sfondi ----------
function disegnaSfondoBosco(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1d3b2a'); g.addColorStop(1, '#3a6b3e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f4f1c8'; ctx.beginPath(); ctx.arc(468, 92, 26, 0, 7); ctx.fill();
  ctx.fillStyle = '#14291c';
  for (let i = 0; i < 9; i++) {
    const x = i*75 + 20;
    ctx.fillRect(x, 260 - (i%3)*20, 14, 200);
    ctx.beginPath(); ctx.arc(x + 7, 250 - (i%3)*20, 40, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffe98a';
  for (let i = 0; i < 12; i++) {
    const x = (i*53 + t*0.02*(i%3+1)) % W, y = 150 + (i*37)%250 + Math.sin(t/400 + i)*8;
    ctx.globalAlpha = 0.5 + Math.sin(t/200 + i)*0.4;
    ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function disegnaSfondoNeve(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#7fb2dc'); g.addColorStop(1, '#e8f4ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff6d6'; ctx.beginPath(); ctx.arc(110, 80, 24, 0, 7); ctx.fill();   // sole pallido
  // montagne con la cima innevata
  const monti = [[0, 150, 340], [180, 90, 380], [380, 170, 300], [520, 110, 360]];
  monti.forEach(([x, larg, alt]) => {
    const cima = H - alt - 100;
    ctx.fillStyle = '#6e8fb3';
    ctx.beginPath(); ctx.moveTo(x - larg, 440); ctx.lineTo(x + larg/3, cima); ctx.lineTo(x + larg*2, 440); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(x + larg/3, cima); ctx.lineTo(x + larg/3 - 34, cima + 56); ctx.lineTo(x + larg/3 - 10, cima + 46);
    ctx.lineTo(x + larg/3 + 6, cima + 62); ctx.lineTo(x + larg/3 + 30, cima + 48); ctx.lineTo(x + larg/3 + 42, cima + 60); ctx.closePath(); ctx.fill();
  });
  // pini
  ctx.fillStyle = '#2f5d4a';
  for (let i = 0; i < 8; i++) {
    const x = 30 + i*85, a = 330 + (i%3)*14;
    ctx.beginPath(); ctx.moveTo(x, a); ctx.lineTo(x - 18, a + 55); ctx.lineTo(x + 18, a + 55); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, a + 25); ctx.lineTo(x - 24, a + 85); ctx.lineTo(x + 24, a + 85); ctx.fill();
  }
  // neve che cade
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i++) {
    const v = 1 + i % 3;
    const x = (i*97 + Math.sin(t/900 + i)*14 + t*0.01*v) % W, y = (i*53 + t*0.04*v) % H;
    ctx.globalAlpha = 0.6 + (i % 4) * 0.1;
    ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * 0.7, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function disegnaSfondoVulcano(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2a0a12'); g.addColorStop(0.6, '#8a2a14'); g.addColorStop(1, '#e8641c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#3a1818';                                       // montagne lontane
  ctx.beginPath(); ctx.moveTo(0, 440); ctx.lineTo(0, 300); ctx.lineTo(80, 240); ctx.lineTo(170, 320); ctx.lineTo(260, 440); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b1a1a';                                       // il vulcano con il cratere che brilla
  ctx.beginPath(); ctx.moveTo(250, 440); ctx.lineTo(420, 150); ctx.lineTo(520, 150); ctx.lineTo(700, 440); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.ellipse(470, 150, 50, 12, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ff7a1a'; ctx.lineWidth = 3;                  // rivoli di lava
  ctx.beginPath(); ctx.moveTo(450, 155); ctx.lineTo(430, 250); ctx.lineTo(400, 330); ctx.moveTo(490, 156); ctx.lineTo(515, 260); ctx.lineTo(560, 350); ctx.stroke();
  ctx.fillStyle = 'rgba(80,60,60,0.5)';                            // fumo
  for (let i = 0; i < 5; i++) { const y = 130 - i*28 - ((t*0.03) % 28); ctx.beginPath(); ctx.arc(470 + Math.sin(t/700 + i)*14 + i*8, y, 18 + i*6, 0, 7); ctx.fill(); }
  for (let i = 0; i < 40; i++) {                                   // scintille che salgono
    const v = 1 + i % 3, x = ((i*61 + Math.sin(t/600 + i)*20) % W + W) % W, y = H - ((i*47 + t*0.05*v) % H);
    ctx.globalAlpha = 0.4 + (i % 4)*0.15; ctx.fillStyle = i % 2 ? '#ffd27a' : '#ff8a3d';
    ctx.beginPath(); ctx.arc(x, y, 1.5 + (i % 3)*0.6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function disegnaSfondoMare(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1b78b8'); g.addColorStop(0.55, '#0b3f6e'); g.addColorStop(1, '#06223f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';                                    // raggi di luce dall'alto
  for (let i = 0; i < 5; i++) {
    const x = 60 + i*140 + Math.sin(t/2500 + i)*20;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 50, 0); ctx.lineTo(x + 110, 440); ctx.lineTo(x - 30, 440); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(8,40,70,0.6)';                                         // pesci lontani
  for (let i = 0; i < 4; i++) {
    const x = ((i*190 + t*0.02*(1 + i%2)) % (W + 80)) - 40, y = 110 + i*70 + Math.sin(t/700 + i)*10;
    ctx.beginPath(); ctx.ellipse(x, y, 16, 7, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 14, y); ctx.lineTo(x - 26, y - 7); ctx.lineTo(x - 26, y + 7); ctx.fill();
  }
  for (let i = 0; i < 9; i++) {                                                // alghe che ondeggiano
    const x = 20 + i*75 + (i % 2)*20, alt = 70 + (i*37) % 60;
    ctx.strokeStyle = i % 2 ? '#1f8f5a' : '#2bb673'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 440);
    for (let k = 1; k <= 6; k++) ctx.lineTo(x + Math.sin(t/600 + i + k*0.7) * (3 + k*1.6), 440 - alt*k/6);
    ctx.stroke(); ctx.lineCap = 'butt';
  }
  ctx.fillStyle = 'rgba(255,255,255,0.45)';                                    // bolle che salgono
  for (let i = 0; i < 30; i++) {
    const v = 1 + i % 3, x = ((i*83 + Math.sin(t/500 + i)*12) % W + W) % W, y = H - ((i*61 + t*0.03*v) % H);
    ctx.beginPath(); ctx.arc(x, y, 1.5 + (i % 3)*1.2, 0, 7); ctx.fill();
  }
}

function disegnaSfondoNuvole(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fb8ff'); g.addColorStop(0.7, '#c9ecff'); g.addColorStop(1, '#f2fbff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff6b0'; ctx.shadowColor = '#fff6b0'; ctx.shadowBlur = 40; ctx.beginPath(); ctx.arc(90, 80, 38, 0, 7); ctx.fill(); ctx.shadowBlur = 0;   // sole
  const arc = ['#ff5a5a', '#ff9a3d', '#ffe14d', '#6bd66b', '#4dc3ff', '#6a6aff', '#b06aff'];                                                          // arcobaleno
  ctx.lineWidth = 9; arc.forEach((c, i) => { ctx.strokeStyle = c; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(470, 380, 250 - i*9, Math.PI, 0); ctx.stroke(); }); ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffffff';                                                                                                                          // castello tra le nuvole
  ctx.fillRect(280, 250, 150, 110); ctx.fillRect(264, 220, 36, 140); ctx.fillRect(410, 220, 36, 140); ctx.fillRect(330, 190, 50, 170);
  const punta = (cx, w, y0) => { ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(cx - w, y0); ctx.lineTo(cx, y0 - 34); ctx.lineTo(cx + w, y0); ctx.fill(); };
  punta(282, 24, 220); punta(428, 24, 220); punta(355, 32, 190);
  ctx.fillStyle = '#9fd8ff'; for (const [wx, wy] of [[345, 215], [345, 250], [290, 250], [410, 250], [300, 300], [395, 300]]) ctx.fillRect(wx, wy, 8, 14);
  ctx.fillStyle = '#ff7ab8'; ctx.fillRect(354, 140, 2, 20); ctx.beginPath(); ctx.moveTo(356, 140); ctx.lineTo(372, 146 + Math.sin(t/200)*2); ctx.lineTo(356, 152); ctx.fill();
  const nuv = (cx, cy, s0, a) => { ctx.fillStyle = 'rgba(255,255,255,' + a + ')'; ctx.beginPath(); ctx.arc(cx, cy, 22*s0, 0, 7); ctx.arc(cx + 26*s0, cy + 5*s0, 18*s0, 0, 7); ctx.arc(cx - 26*s0, cy + 6*s0, 16*s0, 0, 7); ctx.arc(cx + 8*s0, cy - 12*s0, 18*s0, 0, 7); ctx.fill(); };
  for (let i = 0; i < 5; i++) nuv(((i*190 + t*0.012*(1 + i % 3)) % (W + 240)) - 120, 60 + (i*67) % 250, 1 + (i % 3)*0.3, 0.9);
  ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 12; i++) { const a = 0.3 + 0.7*Math.abs(Math.sin(t/300 + i*1.9)); ctx.globalAlpha = a; ctx.fillRect((i*83) % W, 40 + (i*47) % 330, 3, 3); } ctx.globalAlpha = 1;   // stelline magiche
}

function disegnaSfondoSpazio(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#04030f'); g.addColorStop(1, '#14143a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { ctx.globalAlpha = 0.35 + 0.65*Math.abs(Math.sin(t/600 + i*2.3)); ctx.fillRect((i*89) % W, (i*53) % 400, i % 5 ? 1.5 : 2.5, i % 5 ? 1.5 : 2.5); } ctx.globalAlpha = 1;
  const pg = ctx.createRadialGradient(150, 210, 10, 150, 230, 110); pg.addColorStop(0, '#6fd0ff'); pg.addColorStop(0.6, '#2f6fd6'); pg.addColorStop(1, '#10285a');   // pianeta
  ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(150, 230, 100, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(80,220,120,0.65)'; ctx.beginPath(); ctx.ellipse(120, 205, 30, 18, -0.4, 0, 7); ctx.ellipse(185, 260, 26, 14, 0.5, 0, 7); ctx.ellipse(110, 270, 18, 9, 0.2, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(150, 230, 118, 26, -0.3, 0, 7); ctx.stroke();
  ctx.fillStyle = '#d9d2c4'; ctx.beginPath(); ctx.arc(520, 90, 28, 0, 7); ctx.fill(); ctx.fillStyle = '#bdb5a5'; ctx.beginPath(); ctx.arc(510, 82, 6, 0, 7); ctx.arc(532, 100, 8, 0, 7); ctx.fill();   // luna
  ctx.fillStyle = '#2a2f4d';                                                                           // moduli della stazione in lontananza
  ctx.fillRect(330, 300, 200, 26); ctx.fillRect(400, 250, 30, 130); ctx.fillRect(470, 270, 120, 18);
  ctx.fillStyle = '#3d4570'; ctx.fillRect(330, 300, 200, 5); ctx.fillRect(250, 330, 90, 10);
  ctx.fillStyle = '#4dc3ff'; for (let x = 340; x < 520; x += 22) ctx.fillRect(x, 309, 10, 8);
  ctx.fillStyle = '#1d2240'; ctx.fillRect(560, 230, 6, 70); ctx.beginPath(); ctx.moveTo(540, 230); ctx.lineTo(586, 230); ctx.lineTo(563, 212); ctx.fill();   // antenna
  const sx = ((t*0.07) % (W + 200)) - 100, sy = 150 + Math.sin(t/900)*10;                              // astronave che passa
  ctx.fillStyle = '#c9d2e0'; ctx.beginPath(); ctx.moveTo(sx + 26, sy); ctx.lineTo(sx - 14, sy - 9); ctx.lineTo(sx - 14, sy + 9); ctx.fill();
  ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(sx - 14, sy - 4); ctx.lineTo(sx - 30 - Math.random()*8, sy); ctx.lineTo(sx - 14, sy + 4); ctx.fill();
  const fs = (t*0.15) % 1400; if (fs < 160) { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - fs/160) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(500 - fs*1.5, 20 + fs*0.5); ctx.lineTo(530 - fs*1.5, 10 + fs*0.5); ctx.stroke(); }   // stella cadente
}

function disegnaSfondoFabbrica(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#2b2f6b'); g.addColorStop(1, '#5a4a8f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const ingranaggio = (cx, cy, R, denti, col, vel) => {                                               // ingranaggi che girano
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * vel); ctx.fillStyle = col;
    ctx.beginPath(); for (let i = 0; i < denti*2; i++) { const a = i*Math.PI/denti, rr = i % 2 ? R : R + 9; ctx.lineTo(Math.cos(a)*rr, Math.sin(a)*rr); } ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(0, 0, R*0.5, 0, 7); ctx.fill(); ctx.restore();
  };
  ingranaggio(90, 110, 50, 10, 'rgba(255,200,60,0.55)', 0.0006); ingranaggio(172, 140, 30, 7, 'rgba(255,100,100,0.55)', -0.001);
  ingranaggio(330, 90, 60, 12, 'rgba(80,220,200,0.45)', 0.0005); ingranaggio(450, 130, 34, 8, 'rgba(255,200,60,0.5)', -0.0009);
  ingranaggio(560, 100, 46, 9, 'rgba(255,120,200,0.5)', 0.0006); ingranaggio(610, 190, 26, 6, 'rgba(120,200,255,0.5)', -0.0012);
  ctx.fillStyle = '#34305c'; ctx.fillRect(0, 300, W, 18);                                              // nastro trasportatore dietro
  ctx.fillStyle = '#ffd23f'; for (let x = -((t*0.05) % 40); x < W; x += 40) ctx.fillRect(x, 304, 20, 4);
  const cols = ['#ff4d6d', '#4dc3ff', '#ffd23f', '#4cd964', '#b98cff'];                                 // scatole e giocattoli sul nastro
  for (let i = 0; i < 6; i++) { const x = ((i*130 + t*0.05) % (W + 80)) - 40; ctx.fillStyle = cols[i % 5]; ctx.fillRect(x, 270, 28, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x + 12, 270, 4, 30); ctx.fillRect(x, 282, 28, 4); }
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 20px Arial';                                             // cubi con le lettere
  const cubo = (x, y, c, l) => { ctx.fillStyle = c; ctx.fillRect(x, y, 40, 40); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, 40, 40); ctx.fillStyle = '#fff'; ctx.fillText(l, x + 12, y + 28); };
  cubo(10, 400, '#ff4d6d', 'A'); cubo(50, 400, '#4dc3ff', 'B'); cubo(30, 360, '#ffd23f', 'C'); cubo(560, 400, '#4cd964', 'G'); cubo(600, 400, '#b98cff', 'I'); cubo(580, 360, '#ff9f1c', 'O');
  for (const lx of [160, 480]) { ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, 40); ctx.stroke();   // lampade
    ctx.shadowColor = '#ffe9a0'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(lx, 48, 12, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
  ctx.fillStyle = '#ff4d6d'; for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 20, 14); ctx.lineTo(x + 40, 0); ctx.fillStyle = cols[(x/40) % 5]; ctx.fill(); }   // bandierine
}

function disegnaSfondoMiniera(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#120d22'); g.addColorStop(0.6, '#2a1d3f'); g.addColorStop(1, '#3d2a4f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#0b0716';                                                                          // stalattiti
  for (let x = 0; x < W; x += 46) { const h = 28 + ((x*7) % 40); ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 46, 0); ctx.lineTo(x + 23, h); ctx.fill(); }
  const gruppo = (cx, cy, s0, i0) => {                                                                // gruppi di cristalli sulle pareti
    for (let k = 0; k < 4; k++) {
      const i = (i0 + k) % 4, h = (22 + k*9) * s0, w = (7 + (k % 2)*3) * s0, ox = (k - 1.5) * 12 * s0;
      ctx.shadowColor = CRISTALLI[i]; ctx.shadowBlur = 10 + 4*Math.sin(t/500 + cx + k);
      ctx.fillStyle = CRISTALLI[i]; ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.moveTo(cx + ox - w, cy); ctx.lineTo(cx + ox, cy - h); ctx.lineTo(cx + ox + w, cy); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  };
  gruppo(70, 430, 1.4, 0); gruppo(190, 200, 1, 1); gruppo(330, 430, 1.2, 2); gruppo(450, 170, 1.1, 3); gruppo(580, 430, 1.5, 1); gruppo(620, 260, 0.9, 2);
  ctx.fillStyle = '#4a3220';                                                                          // travi di sostegno
  for (const bx of [120, 520]) { ctx.fillRect(bx, 40, 14, 400); ctx.fillRect(bx - 40, 40, 94, 14); ctx.fillRect(bx - 30, 60, 8, 40); }
  for (const lx of [127, 527]) {                                                                      // lanterne appese
    const sw = Math.sin(t/700 + lx) * 3;
    ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(lx + 30, 54); ctx.lineTo(lx + 30 + sw, 92); ctx.stroke();
    ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 24; ctx.fillStyle = '#ffd27a'; ctx.fillRect(lx + 22 + sw, 92, 16, 18); ctx.shadowBlur = 0;
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(lx + 20 + sw, 90, 20, 4); ctx.fillRect(lx + 20 + sw, 108, 20, 4);
  }
  ctx.fillStyle = '#fff'; for (let i = 0; i < 18; i++) { const a = 0.3 + 0.7*Math.abs(Math.sin(t/400 + i*1.7)); ctx.globalAlpha = a; ctx.fillRect((i*79) % W, 60 + (i*53) % 340, 2, 2); } ctx.globalAlpha = 1;   // luccichii
}

function disegnaSfondoCaramelle(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffc6ea'); g.addColorStop(0.6, '#d8d0ff'); g.addColorStop(1, '#bfeaff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';                                                            // nuvole di zucchero filato
  for (let i = 0; i < 3; i++) { const cx = ((i*240 + t*0.012*(1 + i)) % (W + 200)) - 100, cy = 70 + i*45;
    ctx.beginPath(); ctx.arc(cx, cy, 22, 0, 7); ctx.arc(cx + 26, cy + 4, 18, 0, 7); ctx.arc(cx - 26, cy + 6, 16, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#b8f2d6'; ctx.beginPath(); ctx.ellipse(110, 450, 190, 90, 0, 0, 7); ctx.fill();   // colline di glassa
  ctx.fillStyle = '#ffb3da'; ctx.beginPath(); ctx.ellipse(360, 460, 230, 105, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#d9c2ff'; ctx.beginPath(); ctx.ellipse(590, 450, 190, 85, 0, 0, 7); ctx.fill();
  const lecca = (x, y, r0, c1, c2, vel) => {                                                           // lecca-lecca giganti
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y, 6, 440 - y);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * vel);
    ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(0, 0, r0, 0, 7); ctx.fill();
    ctx.strokeStyle = c2; ctx.lineWidth = r0/5; ctx.beginPath();
    for (let a = 0; a < 12.5; a += 0.2) ctx.lineTo(Math.cos(a)*a/12.5*(r0 - 3), Math.sin(a)*a/12.5*(r0 - 3));
    ctx.stroke(); ctx.restore();
  };
  lecca(80, 240, 40, '#ff5fa8', '#ffffff', 0.0004); lecca(330, 280, 30, '#6bd6ff', '#ffffff', -0.0005);
  lecca(560, 250, 38, '#ffd23f', '#ff7a1a', 0.0003);
  const bastone = (x, h) => {                                                                          // bastoncini di zucchero
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, 440); ctx.lineTo(x, 440 - h); ctx.arc(x + 14, 440 - h, 14, Math.PI, 0.3 * Math.PI, true); ctx.stroke();
    ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 9; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(x, 440); ctx.lineTo(x, 440 - h); ctx.stroke(); ctx.setLineDash([]); ctx.lineCap = 'butt';
  };
  bastone(190, 100); bastone(450, 120); bastone(612, 80);
  const cols = ['#ff4d6d', '#ffd23f', '#4dc3ff', '#9b59ff', '#4cd964'];                               // codette che cadono
  for (let i = 0; i < 30; i++) { ctx.fillStyle = cols[i % 5]; ctx.fillRect((i*67 + Math.sin(t/700 + i)*8) % W, ((t*0.03*(1 + i % 3) + i*31) % 440), 5, 2); }
}

function disegnaSfondoPirati(t) {
  const g = ctx.createLinearGradient(0, 0, 0, 300);
  g.addColorStop(0, '#3fa7e8'); g.addColorStop(1, '#bfe9ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffe27a'; ctx.shadowColor = '#fff2a8'; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(110, 80, 34, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';                                                            // nuvole
  for (let i = 0; i < 3; i++) { const cx = ((i*250 + t*0.01*(1 + i)) % (W + 200)) - 100, cy = 60 + i*40;
    ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.arc(cx + 22, cy + 4, 16, 0, 7); ctx.arc(cx - 22, cy + 6, 14, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#1b84c9'; ctx.fillRect(0, 300, W, 140);                                           // mare
  ctx.fillStyle = '#35a3e8'; ctx.fillRect(0, 300, W, 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) { const x = (i*73 + t*0.03) % W, y = 320 + (i*29) % 100; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 4, x + 16, y); ctx.stroke(); }
  const nx = 380 + Math.sin(t/900)*6, ny = 300 + Math.sin(t/700)*2;                                  // nave pirata
  ctx.fillStyle = '#4a2c14'; ctx.beginPath(); ctx.moveTo(nx - 60, ny - 20); ctx.lineTo(nx + 64, ny - 20); ctx.lineTo(nx + 44, ny + 14); ctx.lineTo(nx - 44, ny + 14); ctx.fill();
  ctx.fillStyle = '#6b3f1d'; ctx.fillRect(nx - 60, ny - 22, 124, 5);
  ctx.fillStyle = '#3a2410'; ctx.fillRect(nx - 2, ny - 100, 4, 80);
  ctx.fillStyle = '#f3ead2'; ctx.beginPath(); ctx.moveTo(nx + 3, ny - 98); ctx.quadraticCurveTo(nx + 40, ny - 70, nx + 3, ny - 36); ctx.fill();
  ctx.beginPath(); ctx.moveTo(nx - 3, ny - 98); ctx.quadraticCurveTo(nx - 36, ny - 70, nx - 3, ny - 36); ctx.fill();
  ctx.fillStyle = '#111'; ctx.fillRect(nx + 3, ny - 108, 22, 12); ctx.fillStyle = '#fff'; ctx.fillRect(nx + 11, ny - 105, 4, 3);   // bandiera col teschio
  ctx.fillStyle = '#f0d9a0'; ctx.fillRect(0, 436, W, 10);                                             // spiaggia
  const palma = (px0, alt) => {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(px0, 440); ctx.quadraticCurveTo(px0 + 14, 440 - alt/2, px0 + 6, 440 - alt); ctx.stroke();
    ctx.strokeStyle = '#2f9a45'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (const a of [-2.6, -2.0, -1.2, -0.5, 0.2]) { const s = Math.sin(t/600 + px0)*0.06; ctx.beginPath(); ctx.moveTo(px0 + 6, 440 - alt);
      ctx.quadraticCurveTo(px0 + 6 + Math.cos(a + s)*30, 440 - alt - 22 + Math.sin(a)*8, px0 + 6 + Math.cos(a + s)*50, 440 - alt + Math.sin(a + 1.2)*22); ctx.stroke(); }
    ctx.lineCap = 'butt'; ctx.fillStyle = '#6b4a22'; ctx.beginPath(); ctx.arc(px0 + 3, 440 - alt + 6, 4, 0, 7); ctx.arc(px0 + 11, 440 - alt + 7, 4, 0, 7); ctx.fill();
  };
  palma(46, 130); palma(584, 150);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;                                                        // gabbiani
  for (let i = 0; i < 3; i++) { const x = ((t*0.04*(1 + i*0.3) + i*220) % (W + 60)) - 30, y = 120 + i*28 + Math.sin(t/300 + i)*6, a = Math.sin(t/120 + i)*4;
    ctx.beginPath(); ctx.moveTo(x - 9, y + a); ctx.quadraticCurveTo(x - 4, y - 5, x, y); ctx.quadraticCurveTo(x + 4, y - 5, x + 9, y + a); ctx.stroke(); }
}

function disegnaSfondoCastello(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#080718'); g.addColorStop(0.6, '#221845'); g.addColorStop(1, '#3a2a5e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; for (let i = 0; i < 35; i++) ctx.fillRect((i*89) % W, (i*47) % 190, 1.5, 1.5);
  ctx.shadowColor = '#fff6c8'; ctx.shadowBlur = 30; ctx.fillStyle = '#fff4c2'; ctx.beginPath(); ctx.arc(520, 90, 38, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#e0d7a8'; ctx.beginPath(); ctx.arc(508, 80, 6, 0, 7); ctx.arc(532, 102, 8, 0, 7); ctx.fill();
  ctx.fillStyle = '#15102c';                                                                          // il castello
  ctx.fillRect(170, 250, 300, 190); ctx.fillRect(150, 190, 50, 250); ctx.fillRect(440, 190, 50, 250); ctx.fillRect(285, 150, 70, 290);
  const torre = (cx, y0, w) => { ctx.beginPath(); ctx.moveTo(cx - w/2 - 6, y0); ctx.lineTo(cx, y0 - 44); ctx.lineTo(cx + w/2 + 6, y0); ctx.fill(); };
  torre(175, 190, 50); torre(465, 190, 50); torre(320, 150, 70);
  for (let x = 170; x < 470; x += 24) if (x < 285 || x > 340) ctx.fillRect(x, 238, 14, 12);        // merli
  ctx.fillStyle = '#ffd96b';                                                                          // finestre accese
  for (const [wx, wy] of [[168, 215], [458, 215], [310, 180], [310, 230], [200, 290], [250, 290], [380, 290], [430, 290], [310, 300]]) {
    if (Math.sin(t/700 + wx) > -0.8) ctx.fillRect(wx, wy, 9, 16);
  }
  ctx.fillStyle = '#0a0818'; ctx.beginPath(); ctx.moveTo(300, 440); ctx.lineTo(300, 395); ctx.arc(320, 395, 20, Math.PI, 0); ctx.lineTo(340, 440); ctx.fill();   // portone
  ctx.fillStyle = '#0a0818';                                                                          // pipistrelli
  for (let i = 0; i < 4; i++) {
    const x = ((t*0.05*(1 + i*0.3) + i*170) % (W + 60)) - 30, y = 60 + i*38 + Math.sin(t/200 + i)*10, a = Math.sin(t/60 + i)*6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 8, y - 8 + a, x - 14, y + 2); ctx.quadraticCurveTo(x - 7, y, x, y + 3);
    ctx.quadraticCurveTo(x + 7, y, x + 14, y + 2); ctx.quadraticCurveTo(x + 8, y - 8 + a, x, y); ctx.fill();
  }
  ctx.fillStyle = '#2a2040';                                                                          // lapidi
  for (const lx of [80, 560, 600]) { ctx.beginPath(); ctx.arc(lx, 420, 11, Math.PI, 0); ctx.lineTo(lx + 11, 440); ctx.lineTo(lx - 11, 440); ctx.fill(); }
  ctx.fillStyle = 'rgba(190,170,255,0.10)';                                                           // nebbia
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(((i*130 + t*0.02*(1 + i % 2)) % (W + 160)) - 80, 420 + (i % 3)*6, 110, 20, 0, 0, 7); ctx.fill(); }
}

function disegnaSfondoGuerra(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3d3a48'); g.addColorStop(0.5, '#a8683a'); g.addColorStop(1, '#e3ad66');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,120,60,0.55)'; ctx.beginPath(); ctx.arc(470, 250, 50, 0, 7); ctx.fill();   // sole rosso tra il fumo
  const rudere = (x, larg, alt) => {                                                                // case diroccate
    ctx.fillStyle = '#2b2830'; ctx.beginPath(); ctx.moveTo(x, 440); ctx.lineTo(x, 440 - alt); ctx.lineTo(x + larg*0.3, 440 - alt + 14);
    ctx.lineTo(x + larg*0.5, 440 - alt - 8); ctx.lineTo(x + larg*0.8, 440 - alt + 20); ctx.lineTo(x + larg, 440 - alt + 6); ctx.lineTo(x + larg, 440); ctx.fill();
    ctx.fillStyle = '#e3ad66'; for (let yy = 440 - alt + 30; yy < 420; yy += 26) for (let xx = x + 10; xx < x + larg - 14; xx += 22) ctx.fillRect(xx, yy, 9, 12);
  };
  rudere(0, 90, 190); rudere(110, 70, 140); rudere(200, 100, 230); rudere(330, 80, 160); rudere(430, 110, 200); rudere(560, 80, 150);
  for (let i = 0; i < 3; i++) {                                                                     // colonne di fumo
    const bx = 150 + i*190;
    for (let k = 0; k < 7; k++) {
      const fase = ((t/40 + k*22 + i*50) % 150) / 150, y = 300 - fase*230, x = bx + Math.sin(fase*6 + i)*18 + fase*40;
      ctx.fillStyle = 'rgba(40,38,46,' + (0.55*(1 - fase)) + ')'; ctx.beginPath(); ctx.arc(x, y, 14 + fase*26, 0, 7); ctx.fill();
    }
  }
  ctx.fillStyle = '#6b5236'; ctx.fillRect(0, 436, W, 8);
  ctx.fillStyle = '#b89a62';                                                                          // sacchetti di sabbia
  for (const sx of [50, 566]) for (let k = 0; k < 3; k++) for (let m = 0; m <= 2 - k; m++) { ctx.beginPath(); ctx.ellipse(sx + k*12 + m*24, 430 - k*9, 12, 5, 0, 0, 7); ctx.fill(); }
  ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 2; ctx.beginPath();                                    // filo spinato
  for (let x = 250; x <= 400; x += 12) { ctx.moveTo(x, 428 + ((x/12) % 2 ? 5 : -5)); ctx.lineTo(x + 12, 428 + ((x/12) % 2 ? -5 : 5)); }
  ctx.stroke();
  ctx.fillStyle = '#ffb347';                                                                          // scintille
  for (let i = 0; i < 25; i++) { const y = 440 - ((t*0.04*(1 + i % 3) + i*37) % 360), x = (i*83 + Math.sin(t/500 + i)*10) % W; ctx.fillRect(x, y, 2, 2); }
}

function disegnaSfondoFuturo(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0620'); g.addColorStop(0.6, '#2a1060'); g.addColorStop(1, '#5a1a7a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff'; for (let i = 0; i < 40; i++) ctx.fillRect((i*97) % W, (i*53) % 200, 1.5, 1.5);   // stelle
  ctx.shadowColor = '#ff9bf5'; ctx.shadowBlur = 30; ctx.fillStyle = '#ffd6fb'; ctx.beginPath(); ctx.arc(110, 90, 34, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  const grat = (x, larg, alt, col) => {                                                    // grattacieli
    ctx.fillStyle = col; ctx.fillRect(x, 440 - alt, larg, alt);
    for (let yy = 440 - alt + 10; yy < 430; yy += 14) for (let xx = x + 6; xx < x + larg - 6; xx += 12)
      if (((xx*7 + yy*3) | 0) % 5 !== 0) { ctx.fillStyle = ((xx + yy) | 0) % 3 ? '#ffe98a' : '#7ff3ff'; ctx.fillRect(xx, yy, 5, 7); }
  };
  grat(10, 70, 200, '#17103a'); grat(90, 50, 280, '#1d1450'); grat(150, 80, 170, '#17103a'); grat(240, 60, 250, '#1d1450');
  grat(310, 90, 320, '#17103a'); grat(410, 60, 210, '#1d1450'); grat(480, 70, 270, '#17103a'); grat(560, 80, 190, '#1d1450');
  ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2; ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 8;     // neon in cima ai palazzi
  ctx.beginPath(); ctx.moveTo(310, 120); ctx.lineTo(400, 120); ctx.stroke();
  ctx.strokeStyle = '#ff4df0'; ctx.beginPath(); ctx.moveTo(90, 160); ctx.lineTo(140, 160); ctx.stroke(); ctx.shadowBlur = 0;
  for (let i = 0; i < 3; i++) {                                                            // auto volanti
    const x = ((t*0.06*(1 + i*0.4) + i*230) % (W + 80)) - 40, y = 70 + i*45;
    ctx.fillStyle = '#e8eef5'; ctx.fillRect(x, y, 22, 6); ctx.fillStyle = '#ff4d4d'; ctx.fillRect(x - 3, y + 1, 3, 3);
  }
}

function disegnaSfondoDeserto(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f2a24a'); g.addColorStop(0.55, '#fbd48a'); g.addColorStop(1, '#fde9b8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.shadowColor = '#fff2c4'; ctx.shadowBlur = 40; ctx.fillStyle = '#fff6d6';                  // sole grande
  ctx.beginPath(); ctx.arc(520, 95, 46, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  const pir = (cx, larg, alt) => {                                                               // piramidi
    ctx.fillStyle = '#d9a257'; ctx.beginPath(); ctx.moveTo(cx - larg/2, 440); ctx.lineTo(cx, 440 - alt); ctx.lineTo(cx, 440); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b57e3a'; ctx.beginPath(); ctx.moveTo(cx, 440 - alt); ctx.lineTo(cx + larg/2, 440); ctx.lineTo(cx, 440); ctx.closePath(); ctx.fill();
  };
  pir(120, 200, 140); pir(330, 300, 210); pir(540, 160, 110);
  ctx.fillStyle = '#e8bb70';                                                                      // dune
  ctx.beginPath(); ctx.ellipse(80, 446, 160, 40, 0, 0, 7); ctx.ellipse(380, 450, 260, 45, 0, 0, 7); ctx.ellipse(600, 446, 170, 38, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3f8a3f'; ctx.lineWidth = 7; ctx.lineCap = 'round';                         // cactus
  for (const cx of [38, 606]) {
    ctx.beginPath(); ctx.moveTo(cx, 440); ctx.lineTo(cx, 385); ctx.moveTo(cx, 415); ctx.lineTo(cx - 14, 415); ctx.lineTo(cx - 14, 398);
    ctx.moveTo(cx, 405); ctx.lineTo(cx + 13, 405); ctx.lineTo(cx + 13, 390); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.fillStyle = 'rgba(255,240,200,0.55)';                                                       // sabbia portata dal vento
  for (let i = 0; i < 40; i++) {
    const x = ((i*71 + t*0.08*(1 + i % 3)) % (W + 40)) - 20, y = 120 + (i*43) % 300 + Math.sin(t/400 + i)*6;
    ctx.fillRect(x, y, 2 + (i % 3), 1.5);
  }
}

function disegnaSfondoScenario(t) {
  const sc = SCENARI[scenario];
  if (sc.nuovo) disegnaSfondoNuovo(t); else if (sc.parco) disegnaSfondoParco(t); else if (sc.scuola) disegnaSfondoScuola(t); else if (sc.festa) disegnaSfondoFesta(t); else if (sc.nuvole) disegnaSfondoNuvole(t); else if (sc.spazio) disegnaSfondoSpazio(t); else if (sc.fabbrica) disegnaSfondoFabbrica(t); else if (sc.miniera) disegnaSfondoMiniera(t); else if (sc.caramelle) disegnaSfondoCaramelle(t); else if (sc.pirati) disegnaSfondoPirati(t); else if (sc.castello) disegnaSfondoCastello(t); else if (sc.guerra) disegnaSfondoGuerra(t); else if (sc.futuro) disegnaSfondoFuturo(t); else if (sc.deserto) disegnaSfondoDeserto(t); else if (sc.mare) disegnaSfondoMare(t); else if (sc.vulcano) disegnaSfondoVulcano(t); else if (sc.inverno) disegnaSfondoNeve(t); else disegnaSfondoBosco(t);
}

function disegnaSfondoNuovo(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, MONDO.cielo[0]); g.addColorStop(1, MONDO.cielo[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); MONDO.sfondo(t); ctx.restore();
  rett(0, 0, W, 66, 'rgba(0,0,0,0.4)');                                        // fascia scura per leggere i punti
}
function disegnaPiattaforma(p) {
  if (SCENARI[scenario].nuovo) { rett(p.x, p.y, p.w, p.suolo ? H - p.y : 12, p.suolo ? MONDO.terra : MONDO.asse); rett(p.x, p.y, p.w, 4, p.suolo ? MONDO.asse : 'rgba(255,255,255,0.5)'); return; }
  const inverno = SCENARI[scenario].inverno;
  if (SCENARI[scenario].parco) {                                    // prato e altalene di legno
    ctx.fillStyle = p.suolo ? '#5cbf4a' : '#c0642f'; ctx.fillRect(p.x, p.y, p.w, p.suolo ? H - p.y : 12);
    ctx.fillStyle = p.suolo ? '#8ee070' : '#ffd23f'; ctx.fillRect(p.x, p.y, p.w, 4);
    return;
  }
  if (SCENARI[scenario].scuola) {                                   // pavimento e banchi
    ctx.fillStyle = '#a8713c'; ctx.fillRect(p.x, p.y, p.w, p.suolo ? H - p.y : 12);
    ctx.fillStyle = '#d9a066'; ctx.fillRect(p.x, p.y, p.w, 4);
    if (!p.suolo) { ctx.fillStyle = '#777'; ctx.fillRect(p.x + 6, p.y + 12, 4, 14); ctx.fillRect(p.x + p.w - 10, p.y + 12, 4, 14); }
    return;
  }
  if (SCENARI[scenario].festa) {                                    // assi di legno della cucina
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(p.x, p.y, p.w, p.suolo ? H - p.y : 14);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(p.x, p.y, p.w, 4);
    return;
  }
  if (SCENARI[scenario].nuvole) {
    if (p.suolo) {                                                  // pavimento di nuvola
      ctx.fillStyle = '#d7ecfb'; ctx.fillRect(p.x, p.y + 8, p.w, H - p.y);
      ctx.fillStyle = '#ffffff'; for (let x = p.x; x < p.x + p.w + 30; x += 30) { ctx.beginPath(); ctx.arc(x, p.y + 8, 16 + ((x*7) % 6), Math.PI, 0); ctx.fill(); }
      ctx.fillRect(p.x, p.y + 6, p.w, 8);
      ctx.fillStyle = '#bcdcf2'; for (let x = p.x + 20; x < p.x + p.w; x += 70) { ctx.beginPath(); ctx.ellipse(x, p.y + 28, 24, 5, 0, 0, 7); ctx.fill(); }
      return;
    }
    ctx.fillStyle = '#e6f3fc'; ctx.beginPath(); ctx.ellipse(p.x + p.w/2, p.y + 10, p.w/2 + 6, 9, 0, 0, 7); ctx.fill();     // nuvolette
    ctx.fillStyle = '#ffffff'; for (let x = p.x + 6; x < p.x + p.w - 4; x += 24) { ctx.beginPath(); ctx.arc(x + 8, p.y + 4, 11, Math.PI, 0); ctx.fill(); }
    ctx.fillRect(p.x + 2, p.y + 3, p.w - 4, 8);
    return;
  }
  if (SCENARI[scenario].spazio) {
    if (p.suolo) {                                                  // pavimento metallico della stazione
      ctx.fillStyle = '#2b3150'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = '#4dc3ff'; ctx.fillRect(p.x, p.y, p.w, 3);
      ctx.strokeStyle = '#1b2038'; ctx.lineWidth = 2; for (let x = p.x; x < p.x + p.w; x += 64) ctx.strokeRect(x, p.y + 6, 64, 34);
      ctx.fillStyle = '#6a7298'; for (let x = p.x + 8; x < p.x + p.w; x += 64) { ctx.fillRect(x, p.y + 12, 3, 3); ctx.fillRect(x + 48, p.y + 12, 3, 3); }
      ctx.fillStyle = '#ffd23f'; for (let x = p.x + 20; x < p.x + p.w; x += 128) ctx.fillRect(x, p.y + 22, 24, 4);
      return;
    }
    ctx.shadowColor = '#4dc3ff'; ctx.shadowBlur = 12; ctx.fillStyle = 'rgba(77,195,255,0.55)'; ctx.fillRect(p.x + 6, p.y + 14, p.w - 12, 3); ctx.shadowBlur = 0;   // piattaforma antigravit\u00e0
    ctx.fillStyle = '#8a96a8'; ctx.fillRect(p.x, p.y, p.w, 14); ctx.fillStyle = '#c3ccdb'; ctx.fillRect(p.x, p.y, p.w, 4);
    ctx.fillStyle = '#4a5470'; for (let x = p.x + 12; x < p.x + p.w; x += 24) ctx.fillRect(x, p.y + 6, 10, 3);
    return;
  }
  if (SCENARI[scenario].fabbrica) {
    if (p.suolo) {                                                  // nastro trasportatore che scorre
      ctx.fillStyle = '#3a3a44'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(p.x, p.y, p.w, 4);
      ctx.fillStyle = '#222'; for (let x = p.x - ((performance.now()*0.04) % 30); x < p.x + p.w; x += 30) { ctx.beginPath(); ctx.moveTo(x, p.y + 6); ctx.lineTo(x + 14, p.y + 6); ctx.lineTo(x + 24, p.y + 22); ctx.lineTo(x + 10, p.y + 22); ctx.fill(); }
      ctx.fillStyle = '#ffd23f'; for (let x = p.x + 6; x < p.x + p.w; x += 80) ctx.fillRect(x, p.y + 30, 24, 3);
      return;
    }
    const cs = ['#ff4d6d', '#4dc3ff', '#ffd23f', '#4cd964', '#b98cff'], lett = ['A', 'B', 'C', 'D', 'E'];   // cubi dei giocattoli
    ctx.font = 'bold 12px Arial';
    for (let x = p.x, k = 0; x < p.x + p.w; x += 24, k++) {
      const w = Math.min(24, p.x + p.w - x), c = cs[(Math.floor(p.x/10) + k) % 5];
      ctx.fillStyle = c; ctx.fillRect(x, p.y, w, 16); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, p.y + 0.5, w - 1, 15);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; if (w >= 20) ctx.fillText(lett[(Math.floor(p.x/10) + k) % 5], x + 7, p.y + 13);
    }
    return;
  }
  if (SCENARI[scenario].miniera) {
    if (p.suolo) {                                                  // roccia con i binari del carrello
      ctx.fillStyle = '#35294a'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = '#4a3b66'; ctx.fillRect(p.x, p.y, p.w, 5);
      ctx.fillStyle = '#5a3d22'; for (let x = p.x + 6; x < p.x + p.w; x += 26) ctx.fillRect(x, p.y + 8, 14, 5);   // traversine
      ctx.fillStyle = '#9aa0b0'; ctx.fillRect(p.x, p.y + 7, p.w, 3);
      return;
    }
    ctx.fillStyle = '#5a4b7a'; ctx.fillRect(p.x, p.y, p.w, 16);                                   // roccia con cristallini
    ctx.fillStyle = '#7a69a3'; ctx.fillRect(p.x, p.y, p.w, 4);
    for (let x = p.x + 14, k = 0; x < p.x + p.w - 8; x += 30, k++) {
      ctx.fillStyle = CRISTALLI[k % 4]; ctx.beginPath(); ctx.moveTo(x - 4, p.y); ctx.lineTo(x, p.y - 8 - (k % 2)*3); ctx.lineTo(x + 4, p.y); ctx.fill();
    }
    return;
  }
  if (SCENARI[scenario].caramelle) {
    if (p.suolo) {                                                  // cioccolato con glassa rosa
      ctx.fillStyle = '#5a3320'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.strokeStyle = '#3f2214'; ctx.lineWidth = 2; for (let x = p.x; x < p.x + p.w; x += 40) { ctx.strokeRect(x, p.y + 12, 40, 28); }
      ctx.fillStyle = '#ff8ec7'; ctx.fillRect(p.x, p.y, p.w, 9);
      for (let x = p.x + 10; x < p.x + p.w; x += 34) { ctx.beginPath(); ctx.arc(x, p.y + 9, 5, 0, 7); ctx.fill(); }
      return;
    }
    const cs = ['#ff6fa8', '#6bd6ff', '#ffd23f', '#8df05a'], c1 = cs[Math.floor(p.x / 10 + p.y / 10) % 4];   // caramelle gommose colorate
    ctx.fillStyle = c1; ctx.fillRect(p.x, p.y, p.w, 16);
    ctx.beginPath(); ctx.arc(p.x, p.y + 8, 8, 0, 7); ctx.arc(p.x + p.w, p.y + 8, 8, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(p.x, p.y + 1, p.w, 4);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; for (let x = p.x + 14; x < p.x + p.w; x += 22) { ctx.beginPath(); ctx.moveTo(x, p.y + 16); ctx.lineTo(x + 8, p.y + 4); ctx.stroke(); }
    return;
  }
  if (SCENARI[scenario].pirati) {
    if (p.suolo) {                                                  // sabbia della spiaggia
      ctx.fillStyle = '#e8cd8f'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = '#f6e3b0'; ctx.fillRect(p.x, p.y, p.w, 7);
      ctx.fillStyle = '#d2b373'; for (let x = p.x + 20; x < p.x + p.w; x += 70) { ctx.beginPath(); ctx.ellipse(x, p.y + 20, 6, 3, 0, 0, 7); ctx.fill(); }
      return;
    }
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(p.x, p.y, p.w, 16);                                   // assi di legno della nave
    ctx.fillStyle = '#b57e41'; ctx.fillRect(p.x, p.y, p.w, 4);
    ctx.strokeStyle = '#5a3818'; ctx.lineWidth = 2; for (let x = p.x + 26; x < p.x + p.w; x += 26) { ctx.beginPath(); ctx.moveTo(x, p.y + 4); ctx.lineTo(x, p.y + 16); ctx.stroke(); }
    ctx.fillStyle = '#c9b37a'; ctx.fillRect(p.x, p.y + 12, p.w, 2);                                // corda
    return;
  }
  if (SCENARI[scenario].castello) {
    if (p.suolo) {                                                  // pavimento di pietra del castello
      ctx.fillStyle = '#2e2a44'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = '#6a5fa0'; ctx.fillRect(p.x, p.y, p.w, 4);
      ctx.strokeStyle = '#1c1830'; ctx.lineWidth = 2;
      for (let x = p.x; x < p.x + p.w; x += 48) { ctx.strokeRect(x, p.y + 8, 48, 18); ctx.strokeRect(x + 24, p.y + 26, 48, 18); }
      return;
    }
    ctx.fillStyle = '#58527a'; ctx.fillRect(p.x, p.y, p.w, 16);                                   // lastre di pietra
    ctx.fillStyle = '#8a82b8'; ctx.fillRect(p.x, p.y, p.w, 4);
    ctx.strokeStyle = '#2f2a4a'; ctx.lineWidth = 2; for (let x = p.x + 30; x < p.x + p.w; x += 30) { ctx.beginPath(); ctx.moveTo(x, p.y + 4); ctx.lineTo(x, p.y + 16); ctx.stroke(); }
    return;
  }
  if (SCENARI[scenario].guerra) {
    if (p.suolo) {                                                  // terra battuta con crateri
      ctx.fillStyle = '#5a4630'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = '#7a6240'; ctx.fillRect(p.x, p.y, p.w, 6);
      ctx.fillStyle = '#3f3122'; for (let x = p.x + 40; x < p.x + p.w; x += 110) { ctx.beginPath(); ctx.ellipse(x, p.y + 20, 22, 6, 0, 0, 7); ctx.fill(); }
      return;
    }
    ctx.fillStyle = '#a07840'; ctx.fillRect(p.x, p.y, p.w, 16);                                   // casse di legno
    ctx.fillStyle = '#c79a5a'; ctx.fillRect(p.x, p.y, p.w, 4);
    ctx.strokeStyle = '#6b4a22'; ctx.lineWidth = 2;
    for (let x = p.x; x < p.x + p.w; x += 24) { ctx.strokeRect(x + 1, p.y + 1, Math.min(22, p.x + p.w - x - 2), 14); }
    return;
  }
  if (SCENARI[scenario].futuro) {
    if (p.suolo) {                                                  // strada metallica con luci
      ctx.fillStyle = '#2b2f45'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = '#00e5ff'; ctx.fillRect(p.x, p.y, p.w, 3);
      ctx.fillStyle = '#ffd23f'; for (let x = p.x + 20; x < p.x + p.w; x += 60) ctx.fillRect(x, p.y + 16, 24, 3);
      return;
    }
    ctx.fillStyle = '#3d4466'; ctx.fillRect(p.x, p.y, p.w, 14);
    ctx.fillStyle = '#ff4df0'; ctx.shadowColor = '#ff4df0'; ctx.shadowBlur = 8; ctx.fillRect(p.x, p.y, p.w, 3); ctx.shadowBlur = 0;
    ctx.fillStyle = '#232844'; for (let x = p.x + 16; x < p.x + p.w; x += 24) ctx.fillRect(x, p.y + 5, 8, 6);
    return;
  }
  if (SCENARI[scenario].deserto) {
    if (p.suolo) {                                                  // sabbia del deserto
      ctx.fillStyle = '#e0b066'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = '#f3d08a'; ctx.fillRect(p.x, p.y, p.w, 8);
      ctx.fillStyle = '#c99850'; for (let x = p.x + 12; x < p.x + p.w; x += 30) ctx.fillRect(x, p.y + 16, 7, 3);
      return;
    }
    ctx.fillStyle = '#d8a85a'; ctx.fillRect(p.x, p.y, p.w, 16);   // blocchi di arenaria
    ctx.fillStyle = '#f0c878'; ctx.fillRect(p.x, p.y, p.w, 4);
    ctx.fillStyle = '#b08040'; for (let x = p.x + 22; x < p.x + p.w; x += 28) ctx.fillRect(x, p.y + 4, 2, 12);
    return;
  }
  if (SCENARI[scenario].mare) {
    if (p.suolo) {                                                  // fondale sabbioso
      ctx.fillStyle = '#c9b377'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = '#ecdc9e'; ctx.fillRect(p.x, p.y, p.w, 8);
      ctx.fillStyle = '#b09a5e'; for (let x = p.x + 10; x < p.x + p.w; x += 34) ctx.fillRect(x, p.y + 16, 6, 3);
      return;
    }
    ctx.fillStyle = '#d9577a'; ctx.fillRect(p.x, p.y, p.w, 16);   // blocchi di corallo
    ctx.fillStyle = '#ff8fa8'; ctx.fillRect(p.x, p.y, p.w, 4);
    ctx.fillStyle = '#ff8fa8'; for (let x = p.x + 10; x < p.x + p.w - 6; x += 22) { ctx.beginPath(); ctx.arc(x, p.y, 5, Math.PI, 0); ctx.fill(); }
    return;
  }
  if (SCENARI[scenario].vulcano) {
    if (p.suolo) {
      ctx.fillStyle = '#3a2626'; ctx.fillRect(p.x, p.y, p.w, H - p.y);
      ctx.fillStyle = '#ff6a1a'; ctx.fillRect(p.x, p.y, p.w, 5);
      ctx.fillStyle = '#ffb347'; ctx.fillRect(p.x, p.y, p.w, 2);
      return;
    }
    ctx.fillStyle = '#4a3535'; ctx.fillRect(p.x, p.y, p.w, 16);     // blocchi di roccia vulcanica
    ctx.fillStyle = '#ff8a3d'; ctx.fillRect(p.x, p.y, p.w, 3);
    ctx.fillStyle = '#2e2020'; for (let x = p.x + 18; x < p.x + p.w - 6; x += 26) ctx.fillRect(x, p.y + 6, 12, 3);
    return;
  }
  if (p.suolo) {
    if (inverno) { ctx.fillStyle = '#c9dcec'; ctx.fillRect(p.x, p.y, p.w, H - p.y); ctx.fillStyle = '#ffffff'; ctx.fillRect(p.x, p.y, p.w, 10); }
    else { ctx.fillStyle = '#6b4f32'; ctx.fillRect(p.x, p.y, p.w, H - p.y); ctx.fillStyle = '#4caf50'; ctx.fillRect(p.x, p.y, p.w, 8); }
    return;
  }
  if (inverno) {                       // blocchi di ghiaccio
    ctx.fillStyle = '#a9dcf5'; ctx.fillRect(p.x, p.y, p.w, 16);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(p.x, p.y, p.w, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let x = p.x + 12; x < p.x + p.w - 6; x += 30) ctx.fillRect(x, p.y + 8, 10, 3);
    return;
  }
  ctx.fillStyle = '#8c8577'; ctx.fillRect(p.x, p.y, p.w, 16);       // pietra del tempio
  ctx.fillStyle = '#b5ae9d'; ctx.fillRect(p.x, p.y, p.w, 3);
  ctx.strokeStyle = '#5c574c'; ctx.lineWidth = 1;
  for (let x = p.x + 20; x < p.x + p.w; x += 26) { ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x, p.y + 16); ctx.stroke(); }
}

// ---------- Disegno: personaggi ----------
// ---------- I vestiti del coniglio ninja: cambiano a ogni livello, in base all'ambiente ----------
function tenutaConiglio() {
  const sc = SCENARI[scenario];
  return sc.nuovo ? 'nuovo' : sc.parco ? 'parco' : sc.scuola ? 'scuola' : sc.festa ? 'festa' : sc.nuvole ? 'nuvole' : sc.spazio ? 'spazio' : sc.fabbrica ? 'fabbrica' : sc.miniera ? 'miniera' : sc.caramelle ? 'caramelle' : sc.pirati ? 'pirati' : sc.castello ? 'castello'
       : sc.guerra ? 'guerra' : sc.futuro ? 'futuro' : sc.deserto ? 'deserto' : sc.mare ? 'mare' : sc.vulcano ? 'vulcano' : sc.inverno ? 'neve' : 'bosco';
}
const TENUTE = {
  parco:     { corpo: '#ff8a1f', sciarpa: '#4dc3ff', stivali: '#2f8f3a' },
  scuola:    { corpo: '#2f55b0', sciarpa: '#ffd23f', stivali: '#d62828' },
  festa:     { corpo: '#ffffff', sciarpa: '#e53935', stivali: '#2b2b3a' },
  bosco:     { corpo: '#fbfbfb', sciarpa: '#e53935', stivali: '#e9e9e9' },
  neve:      { corpo: '#2f6fd6', sciarpa: '#ffc83d', stivali: '#6b4423', grande: true },
  vulcano:   { corpo: '#c0392b', sciarpa: '#ff8a1f', stivali: '#2a2a2a' },
  mare:      { corpo: '#1f6fa8', sciarpa: '#4dc3ff', stivali: '#ffd23f' },
  deserto:   { corpo: '#d9b26a', sciarpa: '#f4e8c8', stivali: '#8a5a2b' },
  futuro:    { corpo: '#2a2f55', sciarpa: '#ff4df0', stivali: '#00e5ff' },
  guerra:    { corpo: '#5b7a3a', sciarpa: '#b8a86a', stivali: '#2a2118' },
  castello:  { corpo: '#4a2c7a', sciarpa: '#c9b8ff', stivali: '#1f1633' },
  pirati:    { corpo: '#f4f4f4', sciarpa: '#d62828', stivali: '#5a3818' },
  caramelle: { corpo: '#ff9fd1', sciarpa: '#ff3b5c', stivali: '#ffffff' },
  miniera:   { corpo: '#ff8a1f', sciarpa: '#ffd23f', stivali: '#5a3d22' },
  fabbrica:  { corpo: '#d62828', sciarpa: '#ffd23f', stivali: '#1f4fa8' },
  nuvole:    { corpo: '#a9dcff', sciarpa: '#ff7ab8', stivali: '#ffffff' },
  spazio:    { corpo: '#e6ecf5', sciarpa: '#e53935', stivali: '#8a96a8' }
};

function disegnaConiglio(x, y, t) {
  const tn = tenutaConiglio(), T = TENUTE[tn], inAria = !onGround, cx = x + PW/2, grande = !!T.grande;
  if (tn === 'castello') {                                                       // mantello che svolazza (dietro)
    ctx.fillStyle = '#2c1650'; ctx.beginPath(); ctx.moveTo(cx - dir*3, y + 12);
    ctx.lineTo(cx - dir*24, y + 22 + Math.sin(t/110)*3); ctx.lineTo(cx - dir*20, y + 34 + Math.sin(t/110 + 1)*2); ctx.lineTo(cx - dir*2, y + 28); ctx.closePath(); ctx.fill();
  }
  // orecchie
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#b8b8b8'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(cx - 4, y - 6, 3, 9, -0.15, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx + 4, y - 6, 3, 9, 0.15, 0, 7); ctx.fill(); ctx.stroke();
  if (tn === 'mare') { ctx.fillStyle = '#8a96a8'; ctx.fillRect(cx - dir*14, y + 10, 6, 14); ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - dir*14, y + 10, 6, 3); }   // bombola
  if (tn === 'spazio') { ctx.fillStyle = '#8a96a8'; ctx.fillRect(cx - dir*14, y + 10, 6, 14); ctx.fillStyle = '#ff8a1f'; ctx.fillRect(cx - dir*14, y + 10, 6, 3); }   // zaino
  if (tn === 'nuvole') {                                                         // ali bianche sulla schiena
    const b = Math.sin(t/120) * 3;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#cfe6f7'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx - dir*11, y + 12 + b*0.3, 5, 11, -dir*0.7 - b*0.05, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx - dir*14, y + 19 + b*0.3, 4, 8, -dir*1.0 - b*0.05, 0, 7); ctx.fill(); ctx.stroke();
  }
  // corpo
  ctx.fillStyle = T.corpo; ctx.strokeStyle = '#b8b8b8';
  ctx.beginPath(); ctx.ellipse(cx, y + 17, grande ? 12 : 11, grande ? 12 : 11, 0, 0, 7); ctx.fill(); ctx.stroke();
  const clip = () => { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, y + 17, 10.5, 10.5, 0, 0, 7); ctx.clip(); };
  if (tn === 'neve') { ctx.strokeStyle = '#d9e8ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, y + 11); ctx.lineTo(cx, y + 28); ctx.stroke();
                       ctx.strokeStyle = '#1d4a99'; ctx.beginPath(); ctx.moveTo(cx - 9, y + 20); ctx.lineTo(cx + 9, y + 20); ctx.stroke(); }
  else if (tn === 'vulcano') { ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - 11, y + 19, 22, 3); ctx.fillRect(cx - 11, y + 24, 22, 2); ctx.fillStyle = '#7a1f14'; ctx.fillRect(cx - 3, y + 12, 6, 5); }
  else if (tn === 'mare') { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 7, y + 11); ctx.lineTo(cx - 7, y + 27); ctx.moveTo(cx + 7, y + 11); ctx.lineTo(cx + 7, y + 27); ctx.stroke(); }
  else if (tn === 'deserto') { ctx.fillStyle = '#8a5a2b'; ctx.fillRect(cx - 11, y + 20, 22, 3); ctx.fillStyle = '#f4e8c8'; ctx.fillRect(cx - 11, y + 23, 22, 4); }
  else if (tn === 'futuro') { clip(); ctx.strokeStyle = '#00e5ff'; ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 6; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 11, y + 20); ctx.lineTo(cx + 11, y + 20); ctx.moveTo(cx, y + 20); ctx.lineTo(cx, y + 28); ctx.stroke(); ctx.shadowBlur = 0; ctx.restore(); }
  else if (tn === 'guerra') { clip(); ctx.fillStyle = '#3a4f24'; ctx.beginPath(); ctx.ellipse(cx - 5, y + 14, 4, 3, 0, 0, 7); ctx.ellipse(cx + 5, y + 22, 4, 3, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#7a6a3a'; ctx.beginPath(); ctx.ellipse(cx + 5, y + 14, 3, 2.5, 0, 0, 7); ctx.ellipse(cx - 4, y + 24, 3, 2.5, 0, 0, 7); ctx.fill(); ctx.restore(); ctx.fillStyle = '#1a1a1a'; ctx.fillRect(cx - 11, y + 20, 22, 2); }
  else if (tn === 'castello') { ctx.fillStyle = '#e8e8f0'; ctx.beginPath(); ctx.arc(cx, y + 15, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#4a2c7a'; ctx.beginPath(); ctx.arc(cx + 1.2, y + 14.5, 2.5, 0, 7); ctx.fill(); }
  else if (tn === 'pirati') { clip(); ctx.fillStyle = '#1f4fa8'; for (let yy = y + 8; yy < y + 28; yy += 5) ctx.fillRect(cx - 12, yy, 24, 2.5); ctx.restore(); ctx.fillStyle = '#5a3818'; ctx.fillRect(cx - 11, y + 21, 22, 3); ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - 2, y + 21, 4, 3); }
  else if (tn === 'caramelle') { ctx.fillStyle = '#ffffff'; for (const [dx, dy] of [[-6, 12], [4, 13], [-2, 19], [7, 21], [-7, 25], [2, 26]]) { ctx.beginPath(); ctx.arc(cx + dx, y + dy, 1.8, 0, 7); ctx.fill(); } }
  else if (tn === 'miniera') { ctx.fillStyle = '#e8e8e8'; ctx.fillRect(cx - 11, y + 17, 22, 3); ctx.fillRect(cx - 11, y + 23, 22, 3); }
  else if (tn === 'fabbrica') { ctx.fillStyle = '#1f4fa8'; ctx.fillRect(cx - 8, y + 17, 16, 12); ctx.fillRect(cx - 8, y + 10, 3, 8); ctx.fillRect(cx + 5, y + 10, 3, 8); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(cx - 6.5, y + 18, 1.5, 0, 7); ctx.arc(cx + 6.5, y + 18, 1.5, 0, 7); ctx.fill(); }
  else if (tn === 'spazio') { ctx.fillStyle = '#ff8a1f'; ctx.fillRect(cx - 11, y + 19, 22, 3); ctx.fillStyle = '#4dc3ff'; ctx.fillRect(cx - 4, y + 13, 8, 5); }
  if (tn === 'nuvole') {                                                         // cintura dorata e stellina
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - 11, y + 20, 22, 3);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx - 5, y + 14, 2, 0, 7); ctx.arc(cx + 1, y + 26, 1.6, 0, 7); ctx.fill();
  }
  if (tn === 'parco') {                                                          // palloncino legato e maglietta a righe
    const bx = cx - dir*18, by = y - 8 + Math.sin(t/250)*3;
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx - dir*6, y + 18); ctx.lineTo(bx, by + 9); ctx.stroke();
    ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.ellipse(bx, by, 7, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 10, y + 17, 20, 2); ctx.fillRect(cx - 9, y + 22, 18, 2);
  }
  if (tn === 'scuola') {                                                         // zaino rosso, colletto e bretelle
    ctx.fillStyle = '#d62828'; ctx.fillRect(cx - dir*15 - 4, y + 11, 8, 15); ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - dir*15 - 4, y + 18, 8, 2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 5, y + 15, 10, 3); ctx.fillStyle = '#d62828'; ctx.fillRect(cx - 8, y + 17, 3, 9); ctx.fillRect(cx + 5, y + 17, 3, 9);
  }
  if (tn === 'festa') {                                                          // giacca da cuoco con i bottoni e grembiule
    ctx.fillStyle = '#2b2b3a'; for (const yy of [15, 19]) { ctx.fillRect(cx - 4, y + yy, 2, 2); ctx.fillRect(cx + 2, y + yy, 2, 2); }
    ctx.fillStyle = '#e53935'; ctx.fillRect(cx - 9, y + 22, 18, 4);
  }
  // testa
  ctx.fillStyle = '#fbfbfb'
; ctx.strokeStyle = '#b8b8b8'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, y + 7, 9, 0, 7); ctx.fill(); ctx.stroke();
  // maschera ninja
  ctx.fillStyle = '#1b1b24'; ctx.fillRect(cx - 9, y + 4, 18, 5);
  ctx.fillStyle = '#ff7aa2'; ctx.fillRect(cx + (dir > 0 ? 1 : -5), y + 5, 3, 2);
  // sciarpa che svolazza
  ctx.fillStyle = T.sciarpa;
  ctx.beginPath(); ctx.moveTo(cx - dir*5, y + 14);
  ctx.lineTo(cx - dir*(grande ? 22 : 18), y + 12 + Math.sin(t/90)*3); ctx.lineTo(cx - dir*(grande ? 20 : 16), y + (grande ? 20 : 18) + Math.sin(t/90 + 1)*2);
  ctx.lineTo(cx - dir*4, y + 20); ctx.closePath(); ctx.fill();
  if (tn === 'caramelle') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(cx - dir*10, y + 13.5 + Math.sin(t/90)*1.5); ctx.lineTo(cx - dir*13, y + 13 + Math.sin(t/90)*2); ctx.lineTo(cx - dir*12, y + 19 + Math.sin(t/90 + 1)); ctx.lineTo(cx - dir*9, y + 18); ctx.closePath(); ctx.fill(); }
  if (tn === 'neve') { ctx.fillStyle = '#e07b00'; ctx.fillRect(cx - 10, y + 13, 20, 3); }
  // cappelli e accessori della testa
  if (tn === 'parco') {                                                            // fascia colorata con stella
    ctx.fillStyle = '#2f8f3a'; ctx.fillRect(cx - 9, y, 18, 4); ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - 2, y - 1, 5, 5);
  } else if (tn === 'scuola') {                                                           // occhiali tondi e berretto
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx - 4, y + 6.5, 3.2, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx + 4, y + 6.5, 3.2, 0, 7); ctx.stroke();
    ctx.fillStyle = '#d62828'; ctx.beginPath(); ctx.arc(cx, y + 3, 9, Math.PI, 0); ctx.fill(); ctx.fillRect(cx + (dir > 0 ? 2 : -14), y + 1, 12, 3);
  } else if (tn === 'festa') {                                                            // cappello da cuoco
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8a96a8'; ctx.lineWidth = 1;
    for (const [dx, dy, r] of [[-6, -6, 5], [6, -6, 5], [0, -9, 6.5]]) { ctx.beginPath(); ctx.arc(cx + dx, y + dy, r, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.fillRect(cx - 8, y - 6, 16, 9); ctx.strokeRect(cx - 8, y - 1, 16, 4);
  } else if (tn === 'neve') {
    ctx.fillStyle = '#d63a3a'; ctx.beginPath(); ctx.arc(cx, y + 6, 9.8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 10, y + 2, 20, 3); ctx.beginPath(); ctx.arc(cx, y - 4, 3.2, 0, 7); ctx.fill();
  } else if (tn === 'vulcano') {                                                   // occhialoni ignifughi sulla fronte
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(cx - 10, y + 1, 20, 2.5);
    ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.arc(cx - 4, y + 1.5, 3.3, 0, 7); ctx.arc(cx + 4, y + 1.5, 3.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.arc(cx - 4, y + 1.5, 2, 0, 7); ctx.arc(cx + 4, y + 1.5, 2, 0, 7); ctx.fill();
  } else if (tn === 'mare') {                                                      // maschera da sub e boccaglio
    ctx.strokeStyle = '#4dc3ff'; ctx.lineWidth = 2; ctx.strokeRect(cx - 9, y + 2, 18, 8);
    ctx.fillStyle = 'rgba(180,230,255,0.45)'; ctx.fillRect(cx - 9, y + 2, 18, 8);
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx + dir*8, y + 5); ctx.lineTo(cx + dir*11, y - 8); ctx.stroke();
  } else if (tn === 'deserto') {                                                   // turbante
    ctx.fillStyle = '#f4e8c8'; ctx.beginPath(); ctx.arc(cx, y + 6, 9.8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#d9b26a'; ctx.fillRect(cx - 10, y + 2, 20, 3);
    ctx.fillStyle = '#f4e8c8'; ctx.beginPath(); ctx.moveTo(cx - dir*9, y + 1); ctx.lineTo(cx - dir*16, y + 8 + Math.sin(t/100)*2); ctx.lineTo(cx - dir*8, y + 6); ctx.closePath(); ctx.fill();
  } else if (tn === 'futuro') {                                                    // visiera al neon
    ctx.fillStyle = '#00e5ff'; ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 8; ctx.fillRect(cx - 9, y + 5, 18, 3); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, y + 6, 9.8, Math.PI, 0); ctx.stroke();
  } else if (tn === 'guerra') {                                                    // elmetto
    ctx.fillStyle = '#44602b'; ctx.beginPath(); ctx.arc(cx, y + 6, 10, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - 11, y + 4, 22, 2.5);
    ctx.fillStyle = '#2d3f1c'; ctx.fillRect(cx - 10, y + 1, 20, 1.5);
  } else if (tn === 'castello') {                                                  // cappuccio da cacciatore di fantasmi
    ctx.fillStyle = '#2c1650'; ctx.beginPath(); ctx.arc(cx, y + 6, 10, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - 10, y + 2, 20, 3);
    ctx.fillStyle = '#c9b8ff'; ctx.fillRect(cx - 10, y + 4, 20, 1.2);
  } else if (tn === 'pirati') {                                                    // bandana
    ctx.fillStyle = '#d62828'; ctx.beginPath(); ctx.arc(cx, y + 6, 9.8, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - 10, y + 2, 20, 3);
    ctx.fillStyle = '#ffffff'; for (const dx of [-5, 0, 5]) ctx.fillRect(cx + dx, y - 1, 1.5, 1.5);
    ctx.fillStyle = '#d62828'; ctx.beginPath(); ctx.moveTo(cx - dir*9, y + 3); ctx.lineTo(cx - dir*17, y + 8 + Math.sin(t/100)*2); ctx.lineTo(cx - dir*9, y + 7); ctx.closePath(); ctx.fill();
  } else if (tn === 'caramelle') {                                                 // berretto rosa con ciliegina
    ctx.fillStyle = '#ff5fa8'; ctx.beginPath(); ctx.arc(cx, y + 6, 9.8, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - 10, y + 2, 20, 3);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 10, y + 3, 20, 1.5);
    ctx.fillStyle = '#d9285a'; ctx.beginPath(); ctx.arc(cx, y - 4, 3, 0, 7); ctx.fill();
  } else if (tn === 'miniera') {                                                   // casco da minatore con lampada
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(cx, y + 6, 10, Math.PI, 0); ctx.fill(); ctx.fillRect(cx - 11.5, y + 3.5, 23, 2.5);
    ctx.fillStyle = '#fffbe0'; ctx.shadowColor = '#fff2a0'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(cx + dir*3, y - 1, 2.8, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  } else if (tn === 'fabbrica') {                                                  // berretto con l'elica
    ctx.fillStyle = '#4dc3ff'; ctx.beginPath(); ctx.arc(cx, y + 6, 9.8, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - 10, y + 2, 20, 3);
    ctx.save(); ctx.translate(cx, y - 3); ctx.fillStyle = '#ff4d6d'; ctx.fillRect(-1, 0, 2, 3);
    ctx.rotate(t/55); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-8, -1, 16, 2.2); ctx.restore();
  }
  if (tn === 'nuvole') {                                                         // fascia d'oro con alette
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - 10, y + 1, 20, 2.5);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(cx - 11, y + 2, 4, 2, -0.5, 0, 7); ctx.ellipse(cx + 11, y + 2, 4, 2, 0.5, 0, 7); ctx.fill();
  }
  // zampe
  ctx.fillStyle = T.stivali;
  const lung = tn === 'mare' ? 3 : 0;                                              // pinne
  if (inAria) { ctx.fillRect(cx - 7 - lung, y + 26, 5 + lung, 4); ctx.fillRect(cx + 2, y + 25, 5 + lung, 4); }
  else { const s = Math.sin(t/80) * (Math.abs(vx) > 0 ? 2 : 0); ctx.fillRect(cx - 7 + s - lung, y + 26, 5 + lung, 4); ctx.fillRect(cx + 2 - s, y + 26, 5 + lung, 4); }
  if (tn === 'nuovo') { MONDO.cappello(cx, y, dir); }
  if (tn === 'spazio') {                                                           // casco di vetro
    ctx.fillStyle = 'rgba(160,220,255,0.28)'; ctx.strokeStyle = 'rgba(220,245,255,0.95)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, y + 7, 12.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, y + 7, 9.5, Math.PI*1.15, Math.PI*1.45); ctx.stroke();
    ctx.fillStyle = '#e6ecf5'; ctx.fillRect(cx - 9, y + 16, 18, 3);
  }
}

function disegnaGufo(t) {
  const g = boss;
  const batti = Math.sin(t/120) * 8;
  ctx.fillStyle = '#8e1b1b';
  ctx.beginPath(); ctx.moveTo(g.x - 30, g.y - 4); ctx.lineTo(g.x - 2, g.y + 34); ctx.lineTo(g.x + 2, g.y + 34); ctx.lineTo(g.x + 30, g.y - 4); ctx.lineTo(g.x, g.y + 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = g.flashFino > t ? '#ffffff' : '#6d4a2a';
  ctx.beginPath(); ctx.ellipse(g.x - 22, g.y + 4 + batti/2, 16, 7, -0.5 + batti/60, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(g.x + 22, g.y + 4 + batti/2, 16, 7, 0.5 - batti/60, 0, 7); ctx.fill();
  ctx.fillStyle = g.flashFino > t ? '#ffffff' : '#8b6239';
  ctx.beginPath(); ctx.ellipse(g.x, g.y + 6, 16, 20, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(g.x - 12, g.y - 10); ctx.lineTo(g.x - 14, g.y - 24); ctx.lineTo(g.x - 4, g.y - 14); ctx.fill();
  ctx.beginPath(); ctx.moveTo(g.x + 12, g.y - 10); ctx.lineTo(g.x + 14, g.y - 24); ctx.lineTo(g.x + 4, g.y - 14); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(g.x - 6, g.y - 2, 4, 0, 7); ctx.arc(g.x + 6, g.y - 2, 4, 0, 7); ctx.fill();
  ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(g.x - 6, g.y - 2, 1.8, 0, 7); ctx.arc(g.x + 6, g.y - 2, 1.8, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8a33d'; ctx.beginPath(); ctx.moveTo(g.x - 3, g.y + 4); ctx.lineTo(g.x + 3, g.y + 4); ctx.lineTo(g.x, g.y + 10); ctx.fill();
}

function disegnaYeti(t) {
  const b = boss, d = b.dir, lampo = b.flashFino > t;
  const pelo = lampo ? '#ffffff' : '#dbeaf7', ombra = lampo ? '#ffe0e0' : '#b6cfe6';
  const passo = Math.sin(t/200) * 3;
  ctx.fillStyle = ombra;                                         // piedi
  ctx.beginPath(); ctx.ellipse(b.x - 13 + passo, 436, 13, 6, 0, 0, 7); ctx.ellipse(b.x + 13 - passo, 436, 13, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = pelo;                                          // corpo peloso
  ctx.beginPath(); ctx.ellipse(b.x, 406, 28, 32, 0, 0, 7); ctx.fill();
  ctx.fillStyle = ombra;
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(b.x + i*10 - 4, 428); ctx.lineTo(b.x + i*10, 438); ctx.lineTo(b.x + i*10 + 4, 428); ctx.fill(); }
  ctx.fillStyle = pelo;                                          // braccia
  const alza = Math.sin(t/260) * 4;
  ctx.beginPath(); ctx.ellipse(b.x - 30, 400 + alza, 9, 22, 0.25, 0, 7); ctx.ellipse(b.x + 30, 400 - alza, 9, 22, -0.25, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x, 380, 19, 0, 7); ctx.fill();      // testa
  ctx.fillStyle = '#9ecbea'; ctx.beginPath(); ctx.ellipse(b.x + d*2, 382, 13, 11, 0, 0, 7); ctx.fill();   // faccia azzurra
  ctx.fillStyle = '#10243a';                                     // occhi
  ctx.beginPath(); ctx.arc(b.x - 5 + d*2, 379, 2.2, 0, 7); ctx.arc(b.x + 5 + d*2, 379, 2.2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#10243a'; ctx.lineWidth = 2;                // sopracciglia arrabbiate
  ctx.beginPath(); ctx.moveTo(b.x - 9 + d*2, 373); ctx.lineTo(b.x - 2 + d*2, 376); ctx.moveTo(b.x + 9 + d*2, 373); ctx.lineTo(b.x + 2 + d*2, 376); ctx.stroke();
  ctx.fillStyle = '#10243a'; ctx.fillRect(b.x - 6 + d*2, 386, 12, 5);   // bocca con le zanne
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(b.x - 5 + d*2, 386); ctx.lineTo(b.x - 3 + d*2, 390); ctx.lineTo(b.x - 1 + d*2, 386);
  ctx.moveTo(b.x + 1 + d*2, 386); ctx.lineTo(b.x + 3 + d*2, 390); ctx.lineTo(b.x + 5 + d*2, 386); ctx.fill();
}

function disegnaReNuvole(t) {
  const b = boss, d = b.dir, lampo = b.flashFino > t, carica = b.fulmini && b.fulmini.some(f => t < f.t0);
  for (const f of (b.fulmini || [])) {                                                  // avvisi e fulmini
    if (t < f.t0) {
      const pul = 0.5 + 0.5*Math.sin(t/50);
      ctx.fillStyle = 'rgba(70,70,100,0.85)'; ctx.beginPath(); ctx.ellipse(f.x - 12, 14, 22, 11, 0, 0, 7); ctx.ellipse(f.x + 12, 12, 22, 12, 0, 0, 7); ctx.ellipse(f.x, 8, 20, 12, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,230,80,' + (0.35 + 0.4*pul) + ')'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(f.x, 26); ctx.lineTo(f.x, 438); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,230,80,' + (0.3 + 0.3*pul) + ')'; ctx.beginPath(); ctx.ellipse(f.x, 438, 22, 6, 0, 0, 7); ctx.fill();
    } else if (t <= f.fine) {
      const sd = Math.floor(t/40) + f.x;
      ctx.shadowColor = '#fff7a0'; ctx.shadowBlur = 24; ctx.strokeStyle = '#fff7a0'; ctx.lineWidth = 12; ctx.globalAlpha = 0.45;
      const tr = () => { ctx.beginPath(); ctx.moveTo(f.x, 0); for (let yy = 30, k = 0; yy < 440; yy += 34, k++) ctx.lineTo(f.x + (((sd*7 + k*13) % 21) - 10), yy); ctx.lineTo(f.x, 440); ctx.stroke(); };
      tr(); ctx.globalAlpha = 1; ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; tr(); ctx.shadowBlur = 0;
    }
  }
  const x = b.x, y = b.y + Math.sin(t/300)*4;
  const nuv = lampo ? '#ffffff' : '#f4f8ff', ombra = lampo ? '#e8e8e8' : '#cfdcf0';
  ctx.fillStyle = ombra; ctx.beginPath(); ctx.arc(x - 38, y + 16, 22, 0, 7); ctx.arc(x + 38, y + 16, 22, 0, 7); ctx.arc(x, y + 24, 26, 0, 7); ctx.fill();   // base di nuvola
  ctx.fillStyle = nuv; ctx.beginPath(); ctx.arc(x - 38, y + 10, 24, 0, 7); ctx.arc(x + 38, y + 10, 24, 0, 7); ctx.arc(x - 18, y - 6, 30, 0, 7); ctx.arc(x + 18, y - 6, 30, 0, 7); ctx.arc(x, y + 14, 30, 0, 7); ctx.fill();
  ctx.fillStyle = ombra; ctx.beginPath(); ctx.moveTo(x - 24, y + 14); ctx.quadraticCurveTo(x, y + 52, x + 24, y + 14); ctx.quadraticCurveTo(x, y + 28, x - 24, y + 14); ctx.fill();   // barba
  ctx.fillStyle = nuv; ctx.beginPath(); ctx.arc(x - 12, y + 24, 9, 0, 7); ctx.arc(x + 12, y + 24, 9, 0, 7); ctx.arc(x, y + 32, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x - 12 + d*2, y - 6, 6, 8, 0, 0, 7); ctx.ellipse(x + 12 + d*2, y - 6, 6, 8, 0, 0, 7); ctx.fill();
  ctx.fillStyle = carica ? '#ff3b3b' : '#1a2a4a'; ctx.beginPath(); ctx.arc(x - 11 + d*4, y - 5, 3, 0, 7); ctx.arc(x + 13 + d*4, y - 5, 3, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1a2a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 20, y - 16); ctx.lineTo(x - 6, y - 11); ctx.moveTo(x + 20, y - 16); ctx.lineTo(x + 6, y - 11); ctx.stroke();
  ctx.fillStyle = '#1a2a4a'; ctx.beginPath(); ctx.ellipse(x + d*2, y + 8, 7, carica ? 7 : 4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = lampo ? '#ffffff' : '#ffd23f'; ctx.strokeStyle = '#c99a10'; ctx.lineWidth = 2;                       // corona
  ctx.beginPath(); ctx.moveTo(x - 22, y - 30); ctx.lineTo(x - 26, y - 52); ctx.lineTo(x - 11, y - 40); ctx.lineTo(x, y - 56); ctx.lineTo(x + 11, y - 40); ctx.lineTo(x + 26, y - 52); ctx.lineTo(x + 22, y - 30); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(x, y - 36, 3, 0, 7); ctx.fill();
  const sx = x + d*50, sy = y + (carica ? -26 : 6);                                                                    // scettro a forma di fulmine
  ctx.strokeStyle = '#c99a10'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + d*34, y + 14); ctx.lineTo(sx, sy + 12); ctx.stroke();
  ctx.fillStyle = carica ? '#fff7a0' : '#ffd23f'; if (carica) { ctx.shadowColor = '#fff7a0'; ctx.shadowBlur = 16; }
  ctx.beginPath(); ctx.moveTo(sx + 3, sy - 12); ctx.lineTo(sx - 6, sy + 2); ctx.lineTo(sx, sy + 2); ctx.lineTo(sx - 4, sy + 14); ctx.lineTo(sx + 7, sy - 2); ctx.lineTo(sx + 1, sy - 2); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
}

function disegnaGorilla(t) {
  const b = boss, d = b.dir, lampo = b.flashFino > t, mira = b.mira > 0, x = b.x, volo = !!b.salto;
  const pelo = lampo ? '#ffffff' : '#4a3f3a', pelle = lampo ? '#ffffff' : '#2c2522', tuta = lampo ? '#ffffff' : '#e6ecf5', arancio = lampo ? '#ffffff' : '#ff8a1f', metallo = lampo ? '#ffffff' : '#8a96a8';
  const botta = b.botta && t - b.botta < 250 ? Math.sin((t - b.botta)/250*Math.PI) * 6 : 0;
  ctx.save(); ctx.translate(0, b.y - 440 - botta);
  const batti = mira ? Math.sin(t/35) * 5 : 0;
  if (volo) {                                                                          // fiamme del jetpack
    ctx.fillStyle = '#ffb300'; ctx.shadowColor = '#ff7a00'; ctx.shadowBlur = 14;
    for (const dx of [-18, 18]) { ctx.beginPath(); ctx.moveTo(x - d*30 + dx*0.3 - 6, 396); ctx.lineTo(x - d*30 + dx*0.3 + 6, 396); ctx.lineTo(x - d*30 + dx*0.3, 424 + Math.random()*14); ctx.fill(); }
    ctx.shadowBlur = 0;
  }
  ctx.fillStyle = metallo; ctx.fillRect(x - d*44 - 9, 340, 18, 56); ctx.fillStyle = '#5a6578'; ctx.fillRect(x - d*44 - 9, 340, 18, 6);   // zaino jetpack
  ctx.fillStyle = tuta; ctx.fillRect(x - 28, 400, 20, 36); ctx.fillRect(x + 8, 400, 20, 36);                                          // gambe
  ctx.fillStyle = metallo; ctx.fillRect(x - 32, 430, 26, 10); ctx.fillRect(x + 6, 430, 26, 10);
  ctx.fillStyle = tuta; ctx.beginPath(); ctx.ellipse(x, 368, 46, 52, 0, 0, 7); ctx.fill();                                            // busto in tuta
  ctx.fillStyle = arancio; ctx.fillRect(x - 46, 372, 92, 9);
  ctx.fillStyle = '#4dc3ff'; ctx.fillRect(x - 14, 344, 28, 16); ctx.fillStyle = '#10243a'; ctx.fillRect(x - 11, 347, 22, 10);          // pannello sul petto
  ctx.fillStyle = mira ? '#ff4d4d' : '#4cd964'; ctx.fillRect(x - 8, 350, 5, 4); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 2, 350, 5, 4);
  const pugno = mira ? 362 + batti : 412;                                                                                              // braccia pelose con guanti
  for (const sg of [-1, 1]) {
    ctx.strokeStyle = pelo; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + sg*40, 346); ctx.lineTo(x + sg*(mira ? 22 : 58), pugno); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.fillStyle = tuta; ctx.beginPath(); ctx.arc(x + sg*(mira ? 22 : 58), pugno, 15, 0, 7); ctx.fill();
    ctx.fillStyle = arancio; ctx.fillRect(x + sg*(mira ? 22 : 58) - 13, pugno - 12, 26, 5);
  }
  ctx.fillStyle = pelo; ctx.beginPath(); ctx.arc(x + d*3, 312, 30, 0, 7); ctx.fill();                                                  // testa
  ctx.fillStyle = pelle; ctx.beginPath(); ctx.ellipse(x + d*8, 318, 20, 17, 0, 0, 7); ctx.fill();                                      // faccia
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + d*8 - 8, 311, 4.5, 0, 7); ctx.arc(x + d*8 + 8, 311, 4.5, 0, 7); ctx.fill();
  ctx.fillStyle = mira ? '#ff2d2d' : '#000'; ctx.beginPath(); ctx.arc(x + d*10 - 8, 312, 2.2, 0, 7); ctx.arc(x + d*10 + 8, 312, 2.2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + d*8 - 15, 303); ctx.lineTo(x + d*8 - 3, 308); ctx.moveTo(x + d*8 + 15, 303); ctx.lineTo(x + d*8 + 3, 308); ctx.stroke();
  ctx.fillStyle = '#7a5a4a'; ctx.beginPath(); ctx.arc(x + d*8 - 3, 320, 1.6, 0, 7); ctx.arc(x + d*8 + 3, 320, 1.6, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(x + d*8 - 8, 327, 16, 3); ctx.fillRect(x + d*8 - 6, 325, 3, 4); ctx.fillRect(x + d*8 + 3, 325, 3, 4);      // denti
  ctx.fillStyle = 'rgba(160,220,255,0.28)'; ctx.strokeStyle = 'rgba(220,245,255,0.9)'; ctx.lineWidth = 3;                                // casco di vetro
  ctx.beginPath(); ctx.arc(x + d*3, 312, 38, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + d*3, 312, 30, Math.PI*1.1, Math.PI*1.45); ctx.stroke();
  ctx.fillStyle = tuta; ctx.fillRect(x - 24, 344, 48, 8);
  ctx.restore();
}

function disegnaOrso(t) {
  const b = boss, d = b.dir, lampo = b.flashFino > t, mira = b.mira > 0, x = b.x;
  const botta = b.botta && t - b.botta < 250 ? Math.sin((t - b.botta)/250*Math.PI) * 6 : 0;
  const pelo = lampo ? '#ffffff' : '#a0673a', pancia = lampo ? '#ffffff' : '#e0b27c', scuro = lampo ? '#e8e8e8' : '#7a4a26';
  const ond = Math.sin(t/220) * 2, y0 = botta * -1 + (mira ? 0 : Math.abs(ond) * 0.5);
  ctx.save(); ctx.translate(0, y0);
  ctx.fillStyle = pelo; ctx.beginPath(); ctx.ellipse(x - 22, 430, 18, 12, 0, 0, 7); ctx.ellipse(x + 22, 430, 18, 12, 0, 0, 7); ctx.fill();            // piedi
  ctx.fillStyle = pancia; ctx.beginPath(); ctx.ellipse(x - 22, 432, 9, 6, 0, 0, 7); ctx.ellipse(x + 22, 432, 9, 6, 0, 0, 7); ctx.fill();
  ctx.fillStyle = pelo; ctx.beginPath(); ctx.ellipse(x, 380, 46, 54, 0, 0, 7); ctx.fill();                                                          // corpo
  ctx.fillStyle = pancia; ctx.beginPath(); ctx.ellipse(x, 388, 28, 36, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = scuro; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x, 360); ctx.lineTo(x, 412); ctx.stroke(); ctx.setLineDash([]);   // cucitura sulla pancia
  ctx.fillStyle = lampo ? '#ffffff' : '#e85d75'; ctx.fillRect(x - 12, 352, 24, 5); ctx.beginPath(); ctx.moveTo(x, 354); ctx.lineTo(x - 14, 346); ctx.lineTo(x - 14, 362); ctx.moveTo(x, 354); ctx.lineTo(x + 14, 346); ctx.lineTo(x + 14, 362); ctx.fill();   // fiocco
  const alza = mira ? -1 : 0.3;                                                                                                                     // braccia: in alto quando carica
  ctx.strokeStyle = pelo; ctx.lineWidth = 18; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 38, 368); ctx.lineTo(x - 56, 368 + alza*40 + (mira ? Math.sin(t/30)*3 : 0)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 38, 368); ctx.lineTo(x + 56, 368 + alza*40 + (mira ? Math.sin(t/30 + 1)*3 : 0)); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.fillStyle = lampo ? '#ffffff' : '#e85d75'; ctx.beginPath(); ctx.arc(x - 36, 384, 7, 0, 7); ctx.fill();                                      // toppa
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x - 36, 384, 7, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = pelo; ctx.beginPath(); ctx.arc(x - 26, 316, 14, 0, 7); ctx.arc(x + 26, 316, 14, 0, 7); ctx.fill();                               // orecchie
  ctx.fillStyle = pancia; ctx.beginPath(); ctx.arc(x - 26, 316, 7, 0, 7); ctx.arc(x + 26, 316, 7, 0, 7); ctx.fill();
  ctx.fillStyle = pelo; ctx.beginPath(); ctx.arc(x, 338, 34, 0, 7); ctx.fill();                                                                    // testa
  ctx.fillStyle = pancia; ctx.beginPath(); ctx.ellipse(x + d*4, 348, 17, 13, 0, 0, 7); ctx.fill();                                                  // muso
  ctx.fillStyle = '#1a1010'; ctx.beginPath(); ctx.ellipse(x + d*4, 342, 6, 4, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1a1010'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + d*4, 346); ctx.lineTo(x + d*4, 352);                                // bocca cucita
  ctx.moveTo(x + d*4 - 9, 354); ctx.quadraticCurveTo(x + d*4, 350, x + d*4 + 9, 354); ctx.stroke();
  for (const ex of [-13, 13]) {                                                                                                                      // occhi a bottone
    ctx.fillStyle = mira ? '#ff3b3b' : '#1a1010'; ctx.beginPath(); ctx.arc(x + ex + d*3, 328, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + ex + d*3 - 2, 326, 2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#1a1010'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + ex + d*3 - 3, 328); ctx.lineTo(x + ex + d*3 + 3, 328); ctx.stroke();
  }
  ctx.strokeStyle = '#1a1010'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 22, 316); ctx.lineTo(x - 6, 321); ctx.moveTo(x + 22, 316); ctx.lineTo(x + 6, 321); ctx.stroke();   // sopracciglia arrabbiate
  ctx.restore();
}

function disegnaGolem(t) {
  const b = boss, d = b.dir, lampo = b.flashFino > t, mira = b.mira > 0, x = b.x;
  if (b.avvisi) for (const a of b.avvisi) {                                                    // avvisi: i cristalli stanno per cadere qui
    const pul = 0.5 + 0.5*Math.sin(t/60);
    ctx.fillStyle = 'rgba(255,80,80,' + (0.35 + 0.35*pul) + ')'; ctx.beginPath(); ctx.ellipse(a.x, 438, 22, 6, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.4*pul) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.x - 6, 420); ctx.lineTo(a.x, 430); ctx.lineTo(a.x + 6, 420); ctx.stroke();
  }
  const roccia = lampo ? '#ffffff' : '#4b3f72', chiaro = lampo ? '#ffffff' : '#6d5ea0', scuro = lampo ? '#e8e8e8' : '#2f2650';
  const oscilla = Math.sin(t/260) * 2;
  const cristallo = (cx, cy, h, w, i) => {                                                      // cristalli che spuntano dalla schiena
    ctx.fillStyle = lampo ? '#ffffff' : CRISTALLI[i % 4]; ctx.shadowColor = CRISTALLI[i % 4]; ctx.shadowBlur = lampo ? 0 : 10;
    ctx.beginPath(); ctx.moveTo(cx - w, cy); ctx.lineTo(cx, cy - h); ctx.lineTo(cx + w, cy); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  };
  cristallo(x - d*20, 330, 46, 9, 0); cristallo(x - d*34, 342, 34, 8, 1); cristallo(x - d*6, 322, 52, 10, 2); cristallo(x + d*12, 328, 40, 8, 3);
  ctx.fillStyle = scuro; ctx.fillRect(x - 26, 398, 20, 42); ctx.fillRect(x + 6, 398, 20, 42);          // gambe
  ctx.fillStyle = chiaro; ctx.fillRect(x - 30, 428, 26, 12); ctx.fillRect(x + 4, 428, 26, 12);
  ctx.fillStyle = roccia; ctx.beginPath(); ctx.moveTo(x - 36, 340); ctx.lineTo(x + 36, 340); ctx.lineTo(x + 28, 404); ctx.lineTo(x - 28, 404); ctx.closePath(); ctx.fill();   // torso
  ctx.fillStyle = chiaro; ctx.fillRect(x - 36, 340, 72, 7);
  const cuore = mira ? 0.6 + 0.4*Math.sin(t/35) : 0.35 + 0.15*Math.sin(t/300);                   // cuore di cristallo
  ctx.shadowColor = mira ? '#ff4df0' : '#4de8ff'; ctx.shadowBlur = 8 + cuore*18;
  ctx.fillStyle = mira ? '#ff7af0' : '#4de8ff'; ctx.beginPath(); ctx.moveTo(x, 354); ctx.lineTo(x + 11, 370); ctx.lineTo(x, 388); ctx.lineTo(x - 11, 370); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = roccia;                                                                         // pugni
  ctx.fillRect(x + d*30 - 8, 350, 16, 44); ctx.fillRect(x - d*30 - 8, 350, 16, 44);
  ctx.fillStyle = scuro; ctx.beginPath(); ctx.arc(x + d*30, 400 + oscilla, 14, 0, 7); ctx.arc(x - d*30, 400 - oscilla, 14, 0, 7); ctx.fill();
  ctx.fillStyle = chiaro; ctx.beginPath(); ctx.arc(x + d*30 - 3, 396 + oscilla, 5, 0, 7); ctx.arc(x - d*30 - 3, 396 - oscilla, 5, 0, 7); ctx.fill();
  ctx.fillStyle = roccia; ctx.fillRect(x - 20, 304, 40, 38);                                       // testa
  ctx.fillStyle = chiaro; ctx.fillRect(x - 20, 304, 40, 5);
  ctx.fillStyle = mira ? '#ff3b3b' : '#4de8ff'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
  ctx.fillRect(x + d*3 - 13, 318, 9, 7); ctx.fillRect(x + d*3 + 4, 318, 9, 7); ctx.shadowBlur = 0;   // occhi luminosi
  ctx.strokeStyle = '#000'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + d*3 - 15, 313); ctx.lineTo(x + d*3 - 3, 317); ctx.moveTo(x + d*3 + 15, 313); ctx.lineTo(x + d*3 + 3, 317); ctx.stroke();
  ctx.fillStyle = scuro; ctx.fillRect(x - 10, 332, 20, 5);
}

function disegnaStrega(t) {
  const b = boss, d = b.dir, lampo = b.flashFino > t, mira = b.mira > 0;
  const x = b.x, vola = Math.sin(t/260) * 3 - 3, tr = mira ? Math.sin(t/25) * 2 : 0;
  ctx.save(); ctx.translate(tr, vola);
  const vest = lampo ? '#ffffff' : '#e84fa8', vest2 = lampo ? '#f0f0f0' : '#ffe1f3', pelle = lampo ? '#ffffff' : '#f2d6c0', cap = lampo ? '#ffffff' : '#6a2fb0';
  ctx.fillStyle = vest; ctx.beginPath(); ctx.moveTo(x - 14, 352); ctx.lineTo(x + 14, 352); ctx.lineTo(x + 36, 428); ctx.lineTo(x - 36, 428); ctx.closePath(); ctx.fill();   // vestito
  ctx.fillStyle = vest2; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x + k*7, 396); ctx.lineTo(x + k*10 - 5, 428); ctx.lineTo(x + k*10 + 5, 428); ctx.fill(); }          // balze di panna
  ctx.fillStyle = '#ffd23f'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x, 366 + k*10, 2.5, 0, 7); ctx.fill(); }
  ctx.strokeStyle = lampo ? '#ffffff' : '#ff5a5a'; ctx.lineWidth = 6; ctx.lineCap = 'butt';                                                                                     // calze a righe
  for (let k = 0; k < 4; k++) { ctx.strokeStyle = (k % 2 && !lampo) ? '#ffffff' : (lampo ? '#ffffff' : '#ff5a5a'); ctx.beginPath(); ctx.moveTo(x - 14, 428 + k*3); ctx.lineTo(x - 6, 428 + k*3); ctx.moveTo(x + 6, 428 + k*3); ctx.lineTo(x + 14, 428 + k*3); ctx.stroke(); }
  ctx.fillStyle = '#2a1445'; ctx.fillRect(x - 18, 436, 14, 6); ctx.fillRect(x + 4, 436, 14, 6);                                                                                   // scarpe
  ctx.strokeStyle = vest; ctx.lineWidth = 8; ctx.lineCap = 'round';                                                                                                              // braccia
  ctx.beginPath(); ctx.moveTo(x + d*12, 358); ctx.lineTo(x + d*34, 346); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - d*12, 358); ctx.lineTo(x - d*24, 384); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + d*30, 380); ctx.lineTo(x + d*48, 330); ctx.stroke();                                           // bacchetta-lecca-lecca
  ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 4; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(x + d*30, 380); ctx.lineTo(x + d*48, 330); ctx.stroke(); ctx.setLineDash([]);
  const wx = x + d*50, wy = 322;
  if (mira) { ctx.shadowColor = '#ff4df0'; ctx.shadowBlur = 22; }
  ctx.fillStyle = mira ? '#ff7af0' : '#6bd6ff'; ctx.beginPath(); ctx.arc(wx, wy, 11 + (mira ? Math.sin(t/40)*2 : 0), 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); for (let a = 0; a < 9; a += 0.3) ctx.lineTo(wx + Math.cos(a)*a*1.1, wy + Math.sin(a)*a*1.1); ctx.stroke();
  ctx.fillStyle = '#ff7ac8'; ctx.beginPath(); ctx.arc(x - 12, 336, 7, 0, 7); ctx.arc(x + 12, 336, 7, 0, 7); ctx.fill();                                                            // trecce rosa
  ctx.fillRect(x - 19, 336, 6, 28); ctx.fillRect(x + 13, 336, 6, 28); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 19, 362, 6, 3); ctx.fillRect(x + 13, 362, 6, 3);
  ctx.fillStyle = pelle; ctx.beginPath(); ctx.arc(x, 336, 14, 0, 7); ctx.fill();                                                                                                 // faccia
  ctx.beginPath(); ctx.moveTo(x + d*12, 338); ctx.lineTo(x + d*22, 346); ctx.lineTo(x + d*12, 346); ctx.fill();                                                                  // nasone
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x - 5 + d*3, 332, 4, 5, 0, 0, 7); ctx.ellipse(x + 6 + d*3, 332, 4, 5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = mira ? '#ff2d2d' : '#3a0f5a'; ctx.beginPath(); ctx.arc(x - 4 + d*4, 333, 2, 0, 7); ctx.arc(x + 7 + d*4, 333, 2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 11, 325); ctx.lineTo(x - 2, 328); ctx.moveTo(x + 12, 325); ctx.lineTo(x + 3, 328); ctx.stroke();      // sopracciglia
  ctx.fillStyle = '#7a1230'; ctx.beginPath(); ctx.arc(x + d*2, 342, 5, 0, Math.PI); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x + d*2 - 2, 342, 2, 3);                  // sorriso con dentino
  ctx.fillStyle = cap; ctx.beginPath(); ctx.ellipse(x, 324, 28, 7, 0, 0, 7); ctx.fill();                                                                                         // cappello
  ctx.beginPath(); ctx.moveTo(x - 17, 322); ctx.lineTo(x + 17, 322); ctx.quadraticCurveTo(x + 8, 290, x - d*14, 268); ctx.quadraticCurveTo(x - 10, 296, x - 17, 322); ctx.fill();
  ctx.fillStyle = lampo ? '#ffffff' : '#ffd23f'; ctx.fillRect(x - 17, 314, 34, 6);
  ctx.fillStyle = lampo ? '#ffffff' : '#ff7ac8'; ctx.beginPath(); ctx.arc(x - d*14, 264, 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x - d*14, 264, 3.5, 0, 6); ctx.stroke();
  ctx.restore();
}

function disegnaCapitano(t) {
  const b = boss, d = b.dir, x = b.x, lampo = b.flashFino > t, mira = b.mira > 0;
  const rinc = b.rinculo && t - b.rinculo < 200 ? -d*6*(1 - (t - b.rinculo)/200) : 0;
  // il cannone sul carretto
  const cx = x + d*52 + rinc;
  ctx.fillStyle = '#5a3a1c'; ctx.fillRect(cx - 18, 418, 36, 8);
  ctx.save(); ctx.translate(cx, 412); ctx.rotate(d > 0 ? -0.55 : Math.PI + 0.55);
  ctx.fillStyle = lampo ? '#ffffff' : '#2a2a32'; ctx.fillRect(-6, -8, 46, 16); ctx.fillRect(34, -11, 10, 22);
  ctx.restore();
  ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.arc(cx - 8, 430, 10, 0, 7); ctx.arc(cx + 10, 430, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#a07840'; ctx.beginPath(); ctx.arc(cx - 8, 430, 3, 0, 7); ctx.arc(cx + 10, 430, 3, 0, 7); ctx.fill();
  if (mira) {                                                                     // miccia accesa
    const mx = cx - d*4, my = 396;
    ctx.fillStyle = '#ffb300'; ctx.shadowColor = '#ff7a00'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(mx, my, 3 + Math.random()*3, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }
  // il capitano
  const gambe = Math.sin(t/200) * 3;
  ctx.fillStyle = '#2b1a10'; ctx.fillRect(x - 16 + gambe/2, 410, 12, 24); ctx.fillRect(x + 4, 418, 7, 20);       // gamba e gamba di legno
  ctx.fillStyle = '#6b4a2a'; ctx.fillRect(x + 4, 418, 7, 20);
  ctx.fillStyle = '#111'; ctx.fillRect(x - 20 + gambe/2, 430, 18, 8);
  ctx.fillStyle = lampo ? '#ffffff' : '#b3262d'; ctx.fillRect(x - 22, 350, 44, 64);                              // giacca rossa
  ctx.fillStyle = lampo ? '#ffffff' : '#7d1a1f'; ctx.fillRect(x - 22, 350, 6, 64); ctx.fillRect(x + 16, 350, 6, 64);
  ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, 362 + i*14, 2.5, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#222'; ctx.fillRect(x - 22, 398, 44, 6); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 4, 397, 8, 8);   // cintura
  ctx.strokeStyle = lampo ? '#ffffff' : '#b3262d'; ctx.lineWidth = 9; ctx.lineCap = 'round';                      // braccio verso il cannone
  ctx.beginPath(); ctx.moveTo(x + d*14, 362); ctx.lineTo(x + d*34, 382); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - d*14, 362); ctx.lineTo(x - d*26, 388); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.strokeStyle = '#c0c0c8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - d*26, 388); ctx.lineTo(x - d*34, 372); ctx.stroke();   // uncino
  ctx.beginPath(); ctx.arc(x - d*37, 370, 4, 0.5, 4); ctx.stroke();
  ctx.fillStyle = lampo ? '#ffffff' : '#f2c9a0'; ctx.beginPath(); ctx.arc(x, 336, 14, 0, 7); ctx.fill();         // testa
  ctx.fillStyle = lampo ? '#ffffff' : '#111'; ctx.beginPath(); ctx.moveTo(x - 13, 338); ctx.lineTo(x + 13, 338); ctx.lineTo(x + 8, 356); ctx.lineTo(x - 8, 356); ctx.closePath(); ctx.fill();   // barba nera
  ctx.fillStyle = '#000'; ctx.fillRect(x + d*5 - 3, 330, 6, 6);                                                    // benda sull'occhio
  ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - d*10, 322); ctx.lineTo(x + d*12, 332); ctx.stroke();
  ctx.fillStyle = mira ? '#ff3b3b' : '#fff'; ctx.fillRect(x - d*4 - 2, 332, 4, 3);
  ctx.fillStyle = lampo ? '#ffffff' : '#1a1a22';                                                                   // cappello a tricorno
  ctx.beginPath(); ctx.moveTo(x - 26, 326); ctx.lineTo(x - 14, 306); ctx.lineTo(x + 14, 306); ctx.lineTo(x + 26, 326); ctx.lineTo(x, 320); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, 313, 4, 0, 7); ctx.fill(); ctx.fillRect(x - 5, 316, 10, 2);   // teschio
}

function disegnaRe(t) {
  const b = boss; if (b.alfa < 0.03) return;
  const x = b.x, y = b.y + Math.sin(t/300)*4, d = b.dir, lampo = b.flashFino > t, mira = b.mira > 0;
  ctx.save(); ctx.globalAlpha = b.alfa * 0.9;
  ctx.fillStyle = lampo ? '#ffffff' : '#9a3fd0';                                                  // mantello
  ctx.beginPath(); ctx.moveTo(x - 36, y + 46); ctx.lineTo(x - 26, y - 12); ctx.lineTo(x + 26, y - 12); ctx.lineTo(x + 36, y + 46); ctx.fill();
  ctx.fillStyle = lampo ? '#ffffff' : '#d8f4ff';                                                  // corpo del fantasma
  ctx.beginPath(); ctx.arc(x, y - 4, 28, Math.PI, 0); ctx.lineTo(x + 28, y + 42);
  for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(x + 28 - i*11.2 - 5.6, y + 54 + Math.sin(t/150 + i)*4, x + 28 - (i + 1)*11.2, y + 42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0c1a2e'; ctx.beginPath(); ctx.ellipse(x - 10 + d*3, y - 6, 5, 8, 0, 0, 7); ctx.ellipse(x + 10 + d*3, y - 6, 5, 8, 0, 0, 7); ctx.fill();   // occhi
  ctx.fillStyle = mira ? '#ff4d4d' : '#7fe8ff'; ctx.fillRect(x - 11 + d*3, y - 8, 3, 3); ctx.fillRect(x + 9 + d*3, y - 8, 3, 3);
  ctx.fillStyle = '#0c1a2e'; ctx.beginPath(); ctx.ellipse(x + d*3, y + 14, 8, 6 + Math.sin(t/200)*2, 0, 0, 7); ctx.fill();                      // bocca
  ctx.strokeStyle = '#0c1a2e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 17 + d*3, y - 17); ctx.lineTo(x - 5 + d*3, y - 13); ctx.moveTo(x + 17 + d*3, y - 17); ctx.lineTo(x + 5 + d*3, y - 13); ctx.stroke();
  ctx.shadowColor = mira ? '#ff4df0' : '#ffd23f'; ctx.shadowBlur = mira ? 20 : 6;
  ctx.fillStyle = lampo ? '#ffffff' : '#ffd23f';                                                  // corona
  ctx.beginPath(); ctx.moveTo(x - 20, y - 26); ctx.lineTo(x - 22, y - 44); ctx.lineTo(x - 10, y - 34); ctx.lineTo(x, y - 48); ctx.lineTo(x + 10, y - 34); ctx.lineTo(x + 22, y - 44); ctx.lineTo(x + 20, y - 26); ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0; ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(x, y - 32, 3, 0, 7); ctx.fill();
  ctx.restore();
}

function disegnaMago(t) {
  const b = boss, d = b.dir, lampo = b.flashFino > t;
  if (b.puffT && t - b.puffT < 500) {                                // nuvoletta di fumo quando sparisce / arriva
    const q = (t - b.puffT) / 500;
    ctx.fillStyle = 'rgba(200,150,255,' + (0.7 * (1 - q)) + ')';
    for (let i = 0; i < 6; i++) { const a = i*1.05; ctx.beginPath(); ctx.arc(b.puffX + Math.cos(a)*q*34, 400 + Math.sin(a)*q*30, 12 + q*10, 0, 7); ctx.fill(); }
  }
  if (!b.vis) return;
  const x = b.x, vola = Math.sin(t/250)*3 - 3, mira = b.mira > 0;
  ctx.globalAlpha = Math.min(1, (t - (b.visDa || 0)) / 300);
  const veste = lampo ? '#ffffff' : '#4a1b8c', chiaro = lampo ? '#ffffff' : '#7a3fd0', pelle = lampo ? '#ffffff' : '#f2c9a0';
  ctx.save(); ctx.translate(0, vola);
  ctx.strokeStyle = '#6b3f1d'; ctx.lineWidth = 4; ctx.lineCap = 'round';                // bastone
  ctx.beginPath(); ctx.moveTo(x + d*30, 436); ctx.lineTo(x + d*30, 350); ctx.stroke(); ctx.lineCap = 'butt';
  const pul = mira ? 1 + Math.sin(t/40)*0.3 : 1;
  ctx.shadowColor = mira ? '#ff4df0' : '#9b6bff'; ctx.shadowBlur = mira ? 22 : 10;
  ctx.fillStyle = mira ? '#ff7af0' : '#b79cff'; ctx.beginPath(); ctx.arc(x + d*30, 344, 8*pul, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = veste; ctx.beginPath();                                                // tunica
  ctx.moveTo(x - 26, 436); ctx.lineTo(x - 13, 372); ctx.lineTo(x + 13, 372); ctx.lineTo(x + 26, 436); ctx.closePath(); ctx.fill();
  ctx.fillStyle = chiaro; ctx.fillRect(x - 24, 424, 48, 5);
  ctx.fillStyle = '#ffd23f'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(x + i*11, 396 + Math.abs(i)*6, 2.5, 0, 7); ctx.fill(); }   // bottoni/stelline
  ctx.strokeStyle = veste; ctx.lineWidth = 8; ctx.lineCap = 'round';                     // braccio con il bastone
  ctx.beginPath(); ctx.moveTo(x + d*8, 380); ctx.lineTo(x + d*30, 392); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.fillStyle = pelle; ctx.beginPath(); ctx.arc(x, 358, 12, 0, 7); ctx.fill();         // faccia
  ctx.fillStyle = lampo ? '#ffffff' : '#e8e8f0'; ctx.beginPath();                         // barba
  ctx.moveTo(x - 10, 362); ctx.lineTo(x + 10, 362); ctx.lineTo(x, 384); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mira ? '#ff3b3b' : '#ffe14d'; ctx.fillRect(x + d*4 - 5, 354, 4, 3); ctx.fillRect(x + d*4 + 1, 354, 4, 3);   // occhi cattivi
  ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + d*4 - 7, 351); ctx.lineTo(x + d*4 - 1, 353); ctx.moveTo(x + d*4 + 7, 351); ctx.lineTo(x + d*4 + 1, 353); ctx.stroke();
  ctx.fillStyle = veste; ctx.beginPath();                                                // cappello a punta
  ctx.moveTo(x - 20, 350); ctx.lineTo(x + 20, 350); ctx.lineTo(x + 10, 340); ctx.quadraticCurveTo(x + 6, 318, x - d*14, 308); ctx.quadraticCurveTo(x - 6, 326, x - 10, 340); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 12, 342, 24, 4);
  ctx.beginPath(); ctx.arc(x + 1, 330, 2.2, 0, 7); ctx.fill();
  ctx.restore(); ctx.globalAlpha = 1;
}

function disegnaRobot(t) {
  const b = boss, d = b.dir, lampo = b.flashFino > t, x = b.x;
  const metallo = lampo ? '#ffffff' : '#7f8fa6', scuro = lampo ? '#e8eef5' : '#4b5a70', chiaro = lampo ? '#ffffff' : '#a9b8cc';
  const mirando = b.mira > 0, yl = b.alto ? 396 : 428;
  const passo = Math.sin(t/200) * 3;
  ctx.fillStyle = scuro;                                                                  // gambe e piedi
  ctx.fillRect(x - 28, 400, 20, 30 + passo/2); ctx.fillRect(x + 8, 400, 20, 30 - passo/2);
  ctx.fillRect(x - 34, 428, 30, 12); ctx.fillRect(x + 4, 428, 30, 12);
  ctx.fillStyle = metallo; ctx.fillRect(x - 36, 328, 72, 78);                              // torace
  ctx.fillStyle = chiaro; ctx.fillRect(x - 36, 328, 72, 6);
  ctx.fillStyle = scuro; ctx.fillRect(x - 24, 344, 48, 28);                                // pannello
  ctx.fillStyle = lampo ? '#ffffff' : (Math.sin(t/150) > 0 ? '#00e5ff' : '#0090a8'); ctx.fillRect(x - 18, 350, 14, 8);
  ctx.fillStyle = lampo ? '#ffffff' : '#ffd23f'; ctx.fillRect(x + 2, 350, 14, 8);
  ctx.fillStyle = lampo ? '#ffffff' : '#ff4d4d'; ctx.fillRect(x - 18, 362, 36, 4);
  ctx.fillStyle = metallo; ctx.fillRect(x - 22, 292, 44, 36);                              // testa
  ctx.fillStyle = chiaro; ctx.fillRect(x - 22, 292, 44, 4);
  ctx.strokeStyle = scuro; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 292); ctx.lineTo(x, 276); ctx.stroke();   // antenna
  ctx.fillStyle = (Math.sin(t/120) > 0) ? '#ff4d4d' : '#ffd0d0'; ctx.beginPath(); ctx.arc(x, 274, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#10151f'; ctx.fillRect(x + d*2 - 17, 303, 34, 14);                      // visiera
  ctx.fillStyle = mirando ? '#ff2d2d' : '#00e5ff';
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10; ctx.fillRect(x + d*8 - 5, 306, 10, 8); ctx.shadowBlur = 0;
  ctx.fillStyle = metallo; ctx.fillRect(x - d*50 - 7, 336, 14, 44);                        // braccio dietro
  ctx.strokeStyle = scuro; ctx.lineWidth = 12; ctx.lineCap = 'round';                      // braccio-cannone
  const ay = mirando ? yl : 392;
  ctx.beginPath(); ctx.moveTo(x + d*30, 340); ctx.lineTo(x + d*50, (340 + ay)/2 + 14); ctx.lineTo(x + d*58, ay); ctx.stroke();
  ctx.lineCap = 'butt';
  if (mirando) {                                                                          // linea rossa: dove arriver\u00e0 il laser
    ctx.strokeStyle = 'rgba(255,60,60,' + (0.35 + 0.35*Math.sin(t/60)) + ')'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(x + d*64, yl); ctx.lineTo(d > 0 ? W : 0, yl); ctx.stroke(); ctx.setLineDash([]);
  }
}

function disegnaCammello(t) {
  const b = boss, d = b.dir, lampo = b.flashFino > t;
  const pelo = lampo ? '#ffffff' : '#c9944a', scuro = lampo ? '#ffe9d0' : '#a87634';
  const manca = b.prossimaPalla - t, gonfio = manca > 0 && manca < 500;      // prima di sputare gonfia le guance
  const passo = Math.sin(t/180) * 4;
  ctx.strokeStyle = scuro; ctx.lineWidth = 8; ctx.lineCap = 'round';          // gambe
  [[-26, 1], [-12, -1], [12, 1], [26, -1]].forEach(([dx, sgn]) => { ctx.beginPath(); ctx.moveTo(b.x + dx, 415); ctx.lineTo(b.x + dx + sgn*passo, 438); ctx.stroke(); });
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b.x - d*38, 396); ctx.quadraticCurveTo(b.x - d*52, 405, b.x - d*48, 424 + Math.sin(t/200)*3); ctx.stroke();   // coda
  ctx.lineCap = 'butt';
  ctx.fillStyle = pelo; ctx.beginPath(); ctx.ellipse(b.x, 402, 40, 22, 0, 0, 7); ctx.fill();   // corpo
  ctx.beginPath(); ctx.arc(b.x - 14, 386, 13, Math.PI, 0); ctx.fill();                          // le due gobbe
  ctx.beginPath(); ctx.arc(b.x + 14, 386, 13, Math.PI, 0); ctx.fill();
  ctx.fillStyle = lampo ? '#ffd0d0' : '#c0392b'; ctx.fillRect(b.x - 16, 388, 32, 9);            // coperta rossa con bordo dorato
  ctx.fillStyle = '#f5c542'; ctx.fillRect(b.x - 16, 396, 32, 2);
  const hx = b.x + d*44, hy = 362 - (gonfio ? 8 : 0);
  ctx.strokeStyle = pelo; ctx.lineWidth = 16; ctx.lineCap = 'round';                            // collo
  ctx.beginPath(); ctx.moveTo(b.x + d*30, 392); ctx.quadraticCurveTo(b.x + d*44, 380, hx, hy); ctx.stroke(); ctx.lineCap = 'butt';
  const gu = gonfio ? 4 : 0;
  ctx.fillStyle = pelo; ctx.beginPath(); ctx.ellipse(hx + d*6, hy, 17 + gu, 12 + gu, 0, 0, 7); ctx.fill();   // testa
  ctx.fillStyle = scuro; ctx.beginPath(); ctx.ellipse(hx + d*20, hy + 4, 9, 7, 0, 0, 7); ctx.fill();         // muso
  ctx.beginPath(); ctx.ellipse(hx - d*4, hy - 13, 4, 7, 0, 0, 7); ctx.fill();                               // orecchio
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(hx + d*6, hy - 4, 3.8, 0, 7); ctx.fill();
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(hx + d*7, hy - 4, 1.8, 0, 7); ctx.fill();
  ctx.strokeStyle = '#000'; ctx.lineWidth = 2;                                                  // sopracciglio arrabbiato
  ctx.beginPath(); ctx.moveTo(hx + d*1, hy - 11); ctx.lineTo(hx + d*11, hy - 8); ctx.stroke();
  if (gonfio) { ctx.fillStyle = 'rgba(200,230,90,0.9)'; ctx.beginPath(); ctx.arc(hx + d*26, hy + 8, 4 + (500 - manca)/90, 0, 7); ctx.fill(); }
}

function disegnaPiovra(t) {
  const b = boss, lampo = b.flashFino > t;
  const corpo = lampo ? '#ffffff' : '#a64bd6', chiaro = lampo ? '#ffffff' : '#d99bff';
  ctx.strokeStyle = corpo; ctx.lineWidth = 11; ctx.lineCap = 'round';                // 8 tentacoli che ondeggiano
  for (let i = 0; i < 8; i++) {
    const ox = b.x + (i - 3.5) * 10;
    ctx.beginPath(); ctx.moveTo(ox, b.y + 22);
    for (let k = 1; k <= 8; k++) { const f = k/8; ctx.lineTo(ox + Math.sin(t/260 + i*0.9 + f*4) * (5 + f*9) + (i - 3.5) * f * 6, b.y + 22 + f * 40); }
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.fillStyle = corpo; ctx.beginPath(); ctx.ellipse(b.x, b.y - 6, 40, 36, 0, 0, 7); ctx.fill();   // testa
  ctx.fillStyle = chiaro;                                                              // macchie
  ctx.beginPath(); ctx.arc(b.x - 22, b.y - 22, 5, 0, 7); ctx.arc(b.x + 20, b.y - 26, 4, 0, 7); ctx.arc(b.x + 4, b.y - 34, 3.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(b.x - 15, b.y - 2, 9, 11, 0, 0, 7); ctx.ellipse(b.x + 15, b.y - 2, 9, 11, 0, 0, 7); ctx.fill();   // occhi
  ctx.fillStyle = '#220033'; ctx.beginPath(); ctx.arc(b.x - 15 + b.dir*3, b.y, 4.5, 0, 7); ctx.arc(b.x + 15 + b.dir*3, b.y, 4.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#220033'; ctx.lineWidth = 4;                                      // sopracciglia arrabbiate
  ctx.beginPath(); ctx.moveTo(b.x - 26, b.y - 17); ctx.lineTo(b.x - 8, b.y - 10); ctx.moveTo(b.x + 26, b.y - 17); ctx.lineTo(b.x + 8, b.y - 10); ctx.stroke();
  ctx.beginPath(); ctx.arc(b.x, b.y + 16, 8, 1.15 * Math.PI, 1.85 * Math.PI); ctx.stroke();   // bocca
  const manca = b.prossimaPalla - t;                                                   // si gonfia un attimo prima dell'inchiostro
  if (manca > 0 && manca < 500) { ctx.fillStyle = 'rgba(60,20,100,0.6)'; ctx.beginPath(); ctx.arc(b.x, b.y + 20, 6 + (500 - manca)/60, 0, 7); ctx.fill(); }
}

function disegnaDrago(t) {
  const b = boss, d = b.dir, lampo = b.flashFino > t;
  const corpo = lampo ? '#ffffff' : '#3da34a', ventre = lampo ? '#ffe0e0' : '#e8d27a', ala = lampo ? '#ffd0d0' : '#c0392b';
  const batti = Math.sin(t/110) * 14;
  ctx.strokeStyle = corpo; ctx.lineWidth = 9; ctx.lineCap = 'round';                // coda
  ctx.beginPath(); ctx.moveTo(b.x - d*18, b.y + 10);
  ctx.quadraticCurveTo(b.x - d*45, b.y + 30 + Math.sin(t/200)*6, b.x - d*62, b.y + 8); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.fillStyle = ala;                                                              // ali
  ctx.beginPath(); ctx.moveTo(b.x - 4, b.y - 4); ctx.lineTo(b.x - 34, b.y - 30 - batti); ctx.lineTo(b.x - 18, b.y - 2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(b.x + 4, b.y - 4); ctx.lineTo(b.x + 34, b.y - 30 - batti); ctx.lineTo(b.x + 18, b.y - 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = corpo; ctx.beginPath(); ctx.ellipse(b.x, b.y + 8, 24, 18, 0, 0, 7); ctx.fill();          // corpo
  ctx.fillStyle = ventre; ctx.beginPath(); ctx.ellipse(b.x + d*4, b.y + 14, 14, 10, 0, 0, 7); ctx.fill();
  const hx = b.x + d*26, hy = b.y - 4;                                              // testa
  ctx.fillStyle = corpo; ctx.beginPath(); ctx.ellipse(hx, hy, 15, 11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f2e6c8';                                                        // corna
  ctx.beginPath(); ctx.moveTo(hx - 6, hy - 8); ctx.lineTo(hx - 10, hy - 20); ctx.lineTo(hx - 1, hy - 10); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hx + 4, hy - 9); ctx.lineTo(hx + 4 + d*2, hy - 21); ctx.lineTo(hx + 10, hy - 9); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(hx + d*4, hy - 3, 3.5, 0, 7); ctx.fill();               // occhio
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(hx + d*5, hy - 3, 1.5, 0, 7); ctx.fill();
  const manca = b.prossimaPalla - t;                                                // la bocca brilla prima di sputare
  if (manca > 0 && manca < 500) { ctx.fillStyle = 'rgba(255,160,40,0.85)'; ctx.beginPath(); ctx.arc(hx + d*14, hy + 3, 5 + (500 - manca)/80, 0, 7); ctx.fill(); }
}

function disegnaNemico(sn, t) {
  const bianco = sn.flash > t;
  if (sn.tipo === 'banda') { disegnaPiccolo(sn, t); return; }
  if (sn.tipo === 'pallone') {                                     // pallone matto
    const x = sn.x, y = sn.y - (sn.h || 0) - 14;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, sn.y - 2, 11, 3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = bianco ? '#fff' : '#ff4d4d'; ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 9, sn.x/12, sn.x/12 + 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 7, y - 5, 5, 5); ctx.fillRect(x + 2, y - 5, 5, 5);
    ctx.fillStyle = '#000'; ctx.fillRect(x - 5, y - 3, 2, 2); ctx.fillRect(x + 3, y - 3, 2, 2); ctx.fillRect(x - 5, y + 4, 10, 2);
    return;
  }
  if (sn.tipo === 'libro') {                                       // libro arrabbiato con le gambe
    const x = sn.x, y = sn.y, passo = Math.sin(sn.x*0.3)*3, i = Math.round((sn.min || 0) / 180) % 3;
    ctx.fillStyle = '#222'; ctx.fillRect(x - 9, y - 5, 5, 5 - Math.max(0, passo)); ctx.fillRect(x + 4, y - 5, 5, 5 + Math.min(0, passo));
    ctx.fillStyle = bianco ? '#fff' : ['#d62828', '#2f6fd6', '#3f9b46'][i]; ctx.fillRect(x - 14, y - 30, 28, 26);
    ctx.fillStyle = '#fff8e0'; ctx.fillRect(x + (sn.dir > 0 ? -14 : 9), y - 28, 5, 22);              // pagine
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 8, y - 24, 6, 6); ctx.fillRect(x + 2, y - 24, 6, 6);    // occhi
    ctx.fillStyle = '#000'; ctx.fillRect(x - 6, y - 22, 3, 3); ctx.fillRect(x + 3, y - 22, 3, 3);
    ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 10, y - 27); ctx.lineTo(x - 1, y - 23); ctx.moveTo(x + 10, y - 27); ctx.lineTo(x + 1, y - 23); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.fillRect(x - 6, y - 13, 12, 3);
    return;
  }
  if (sn.tipo === 'forno') {                                       // forno arrabbiato con le gambe
    const x = sn.x, y = sn.y, passo = Math.sin(sn.x*0.3)*3;
    ctx.fillStyle = '#222'; ctx.fillRect(x - 11, y - 5, 6, 5 - Math.max(0, passo)); ctx.fillRect(x + 5, y - 5, 6, 5 + Math.min(0, passo));
    ctx.fillStyle = bianco ? '#fff' : '#b8c0cc'; ctx.fillRect(x - 15, y - 32, 30, 28);
    ctx.fillStyle = '#333'; ctx.fillRect(x - 12, y - 18, 24, 12);                                     // sportello
    ctx.fillStyle = Math.floor(t/150) % 2 ? '#ff7a1f' : '#ffd23f';                                    // fuoco dentro
    ctx.beginPath(); ctx.moveTo(x - 10, y - 7); ctx.lineTo(x - 6, y - 15); ctx.lineTo(x - 2, y - 9); ctx.lineTo(x + 2, y - 16); ctx.lineTo(x + 6, y - 9); ctx.lineTo(x + 10, y - 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 10, y - 29, 7, 6); ctx.fillRect(x + 3, y - 29, 7, 6);    // occhi
    ctx.fillStyle = '#000'; const g = sn.dir > 0 ? 3 : 0; ctx.fillRect(x - 9 + g, y - 27, 3, 3); ctx.fillRect(x + 4 + g, y - 27, 3, 3);
    ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 11, y - 31); ctx.lineTo(x - 2, y - 28); ctx.moveTo(x + 11, y - 31); ctx.lineTo(x + 2, y - 28); ctx.stroke();
    return;
  }
  if (sn.tipo === 'serpente') {
    const col = bianco ? '#ffffff' : '#3fa34d';
    ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = -14; i <= 14; i += 2) {
      const yy = sn.y - 7 + Math.sin(t/120 + i*0.35)*3;
      if (i === -14) ctx.moveTo(sn.x + i, yy); else ctx.lineTo(sn.x + i, yy);
    }
    ctx.stroke(); ctx.lineCap = 'butt';
    const hx = sn.x + sn.dir*15;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(hx, sn.y - 8, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + sn.dir*2, sn.y - 10, 2, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(hx + sn.dir*2.5, sn.y - 10, 1, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e53935'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(hx + sn.dir*6, sn.y - 8); ctx.lineTo(hx + sn.dir*11, sn.y - 8 + Math.sin(t/60)*1.5); ctx.stroke();
    return;
  }
  if (sn.tipo === 'uccellino') {                                   // uccellino blu arrabbiato
    const hop = Math.abs(Math.sin(sn.x*0.15)) * 5, y0 = sn.y - 14 - hop, dd = sn.dir, col = bianco ? '#ffffff' : '#4da6ff', chiaro = bianco ? '#ffffff' : '#bfe0ff';
    const ali = Math.sin(t/60 + sn.x) * 5;
    ctx.strokeStyle = '#ff9a1f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sn.x - 3, y0 + 8); ctx.lineTo(sn.x - 3, sn.y); ctx.moveTo(sn.x + 3, y0 + 8); ctx.lineTo(sn.x + 3, sn.y); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(sn.x - dd*9, y0 + 2); ctx.lineTo(sn.x - dd*20, y0 - 2 + ali*0.5); ctx.lineTo(sn.x - dd*8, y0 + 8); ctx.fill();     // coda
    ctx.beginPath(); ctx.ellipse(sn.x, y0, 12, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = chiaro; ctx.beginPath(); ctx.ellipse(sn.x + dd*2, y0 + 4, 8, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = bianco ? '#f0f0f0' : '#2f7fd6'; ctx.beginPath(); ctx.ellipse(sn.x - dd*3, y0 + 1, 7, 4 + Math.abs(ali)*0.4, -0.4 - ali*0.05, 0, 7); ctx.fill();           // ala che sbatte
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sn.x, y0 - 10); ctx.lineTo(sn.x - 2, y0 - 16); ctx.moveTo(sn.x + 3, y0 - 10); ctx.lineTo(sn.x + 5, y0 - 15); ctx.stroke();   // ciuffo
    ctx.fillStyle = '#ff9a1f'; ctx.beginPath(); ctx.moveTo(sn.x + dd*10, y0 - 3); ctx.lineTo(sn.x + dd*18, y0); ctx.lineTo(sn.x + dd*10, y0 + 3); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sn.x + dd*4, y0 - 4, 3.2, 0, 7); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sn.x + dd*5, y0 - 4, 1.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(sn.x + dd*1, y0 - 9); ctx.lineTo(sn.x + dd*8, y0 - 6); ctx.stroke();
    return;
  }
  if (sn.tipo === 'alieno') {                                      // omino verde con tre occhi
    const col = bianco ? '#ffffff' : '#6bdc5a', scuro = bianco ? '#e8e8e8' : '#3fa535', y0 = sn.y - 6 + Math.sin(t/200 + sn.x)*2, g = Math.sin(sn.x*0.3) * 3, dd = sn.dir;
    ctx.strokeStyle = scuro; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sn.x - 4, y0 - 8); ctx.lineTo(sn.x - 6 + g, y0 + 6); ctx.moveTo(sn.x + 4, y0 - 8); ctx.lineTo(sn.x + 6 - g, y0 + 6); ctx.stroke();       // gambe
    ctx.beginPath(); ctx.moveTo(sn.x - 7, y0 - 18); ctx.lineTo(sn.x - 14, y0 - 10 + g); ctx.moveTo(sn.x + 7, y0 - 18); ctx.lineTo(sn.x + 14, y0 - 10 - g); ctx.stroke(); ctx.lineCap = 'butt';   // braccia
    ctx.fillStyle = bianco ? '#ffffff' : '#9a7bd8'; ctx.beginPath(); ctx.ellipse(sn.x, y0 - 14, 9, 11, 0, 0, 7); ctx.fill();                                                    // tutina
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(sn.x, y0 - 32, 15, 14, 0, 0, 7); ctx.fill();                                                                            // testona
    ctx.fillStyle = '#10201a'; ctx.beginPath(); ctx.ellipse(sn.x - 7 + dd, y0 - 33, 3.5, 5, 0.3, 0, 7); ctx.ellipse(sn.x + 7 + dd, y0 - 33, 3.5, 5, -0.3, 0, 7); ctx.ellipse(sn.x + dd*1.5, y0 - 37, 2.5, 3.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(sn.x - 8 + dd, y0 - 35, 1.5, 2); ctx.fillRect(sn.x + 6 + dd, y0 - 35, 1.5, 2);
    ctx.strokeStyle = '#10201a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sn.x - 4, y0 - 25); ctx.quadraticCurveTo(sn.x, y0 - 22, sn.x + 4, y0 - 25); ctx.stroke();
    ctx.strokeStyle = scuro; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sn.x - 5, y0 - 45); ctx.lineTo(sn.x - 9, y0 - 54); ctx.moveTo(sn.x + 5, y0 - 45); ctx.lineTo(sn.x + 9, y0 - 54); ctx.stroke();   // antenne
    ctx.fillStyle = '#ff5a5a'; ctx.beginPath(); ctx.arc(sn.x - 9, y0 - 55, 2.8, 0, 7); ctx.arc(sn.x + 9, y0 - 55, 2.8, 0, 7); ctx.fill();
    return;
  }
  if (sn.tipo === 'soldatino') {                                   // soldatino di latta con la chiavetta
    const dd = sn.dir, rigido = Math.floor(sn.x/8) % 2 ? 3 : -3;
    const giacca = bianco ? '#ffffff' : '#d62828', pant = bianco ? '#ffffff' : '#1f4fa8', metallo = bianco ? '#ffffff' : '#c9d2dc';
    ctx.fillStyle = '#111'; ctx.fillRect(sn.x - 9 + rigido, sn.y - 7, 8, 7); ctx.fillRect(sn.x + 1 - rigido, sn.y - 7, 8, 7);
    ctx.fillStyle = pant; ctx.fillRect(sn.x - 8 + rigido, sn.y - 20, 7, 14); ctx.fillRect(sn.x + 1 - rigido, sn.y - 20, 7, 14);
    ctx.fillStyle = giacca; ctx.fillRect(sn.x - 10, sn.y - 36, 20, 17);
    ctx.fillStyle = '#ffd23f'; for (let k = 0; k < 3; k++) ctx.fillRect(sn.x - 2 + dd*2, sn.y - 34 + k*5, 3, 3);
    ctx.fillStyle = '#fff'; ctx.fillRect(sn.x - 10, sn.y - 26, 20, 2);
    ctx.fillStyle = metallo; ctx.fillRect(sn.x + dd*8, sn.y - 30, dd*10, 3);                                  // fucile di latta
    ctx.fillStyle = metallo; ctx.beginPath(); ctx.arc(sn.x, sn.y - 42, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#f08080'; ctx.beginPath(); ctx.arc(sn.x + dd*3, sn.y - 40, 2, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.fillRect(sn.x + dd*2 - 1, sn.y - 44, 2, 2);
    ctx.fillStyle = bianco ? '#ffffff' : '#1a1a1a'; ctx.fillRect(sn.x - 7, sn.y - 56, 14, 11); ctx.fillRect(sn.x - 9, sn.y - 47, 18, 3);     // cappello alto
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(sn.x - 3, sn.y - 52, 6, 3);
    ctx.save(); ctx.translate(sn.x - dd*11, sn.y - 28); ctx.rotate(t/160);                                    // chiavetta a molla sulla schiena
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-1.5, -6, 3, 12); ctx.beginPath(); ctx.arc(0, -7, 3.5, 0, 7); ctx.arc(0, 7, 3.5, 0, 7); ctx.fill(); ctx.restore();
    return;
  }
  if (sn.tipo === 'pipistrello') {                                 // pipistrello che sbatte le ali
    const y0 = sn.y - 20 + Math.sin(t/220 + sn.x*0.1)*6, dd = sn.dir, ali = Math.sin(t/70 + sn.x) * 12;
    const col = bianco ? '#ffffff' : '#3c2a5c', ala = bianco ? '#ffffff' : '#52387e';
    ctx.fillStyle = ala;
    ctx.beginPath(); ctx.moveTo(sn.x - 5, y0 - 2); ctx.quadraticCurveTo(sn.x - 20, y0 - 14 - ali, sn.x - 32, y0 - 4 - ali*0.5); ctx.quadraticCurveTo(sn.x - 24, y0 + 2, sn.x - 20, y0 + 4); ctx.quadraticCurveTo(sn.x - 14, y0, sn.x - 8, y0 + 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sn.x + 5, y0 - 2); ctx.quadraticCurveTo(sn.x + 20, y0 - 14 - ali, sn.x + 32, y0 - 4 - ali*0.5); ctx.quadraticCurveTo(sn.x + 24, y0 + 2, sn.x + 20, y0 + 4); ctx.quadraticCurveTo(sn.x + 14, y0, sn.x + 8, y0 + 4); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(sn.x, y0, 9, 11, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sn.x - 8, y0 - 8); ctx.lineTo(sn.x - 6, y0 - 18); ctx.lineTo(sn.x - 1, y0 - 10); ctx.moveTo(sn.x + 8, y0 - 8); ctx.lineTo(sn.x + 6, y0 - 18); ctx.lineTo(sn.x + 1, y0 - 10); ctx.fill();
    ctx.fillStyle = '#ff3b3b'; ctx.beginPath(); ctx.arc(sn.x - 3.5 + dd*1.5, y0 - 3, 2.2, 0, 7); ctx.arc(sn.x + 3.5 + dd*1.5, y0 - 3, 2.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(sn.x - 3, y0 + 3); ctx.lineTo(sn.x - 1.5, y0 + 8); ctx.lineTo(sn.x, y0 + 3); ctx.moveTo(sn.x + 3, y0 + 3); ctx.lineTo(sn.x + 1.5, y0 + 8); ctx.lineTo(sn.x, y0 + 3); ctx.fill();
    return;
  }
  if (sn.tipo === 'biscotto') {                                    // biscotto cattivo con gocce di cioccolato
    const col = bianco ? '#ffffff' : '#d9a05b', bordo = bianco ? '#e8e8e8' : '#a8742f', g = Math.sin(sn.x*0.3) * 3, cy = sn.y - 19;
    ctx.fillStyle = '#6b3a1a'; ctx.fillRect(sn.x - 8 + g, sn.y - 5, 6, 5); ctx.fillRect(sn.x + 2 - g, sn.y - 5, 6, 5);    // piedini
    ctx.fillStyle = col; ctx.strokeStyle = bordo; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sn.x, cy, 15, 0, 7); ctx.fill(); ctx.stroke();
    if (!bianco) { ctx.fillStyle = '#4a2511'; for (const [cx2, cy2] of [[-8, -9], [7, -8], [-3, 8], [9, 4], [-11, 2]]) { ctx.beginPath(); ctx.arc(sn.x + cx2, cy + cy2, 2.3, 0, 7); ctx.fill(); } }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sn.x - 5 + sn.dir*2, cy - 3, 3.6, 0, 7); ctx.arc(sn.x + 5 + sn.dir*2, cy - 3, 3.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sn.x - 5 + sn.dir*3, cy - 3, 1.6, 0, 7); ctx.arc(sn.x + 5 + sn.dir*3, cy - 3, 1.6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sn.x - 9, cy - 9); ctx.lineTo(sn.x - 2, cy - 6); ctx.moveTo(sn.x + 9, cy - 9); ctx.lineTo(sn.x + 2, cy - 6); ctx.stroke();
    ctx.fillStyle = '#5a1a1a'; ctx.beginPath(); ctx.arc(sn.x + sn.dir*1, cy + 6, 5, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(sn.x - 3 + sn.dir*1, cy + 6, 2, 2); ctx.fillRect(sn.x + 1 + sn.dir*1, cy + 6, 2, 2);
    return;
  }
  if (sn.tipo === 'pirata') {                                      // pirata con la sciabola
    const pelle = bianco ? '#ffffff' : '#f2c9a0', dd = sn.dir, g = Math.sin(sn.x*0.25) * 3;
    ctx.fillStyle = '#2b1a10'; ctx.fillRect(sn.x - 8, sn.y - 8, 7, 8); ctx.fillRect(sn.x + 1, sn.y - 8, 7, 8);
    ctx.fillStyle = bianco ? '#ffffff' : '#2d3e6b'; ctx.fillRect(sn.x - 7 + g/2, sn.y - 20, 6, 12); ctx.fillRect(sn.x + 1 - g/2, sn.y - 20, 6, 12);   // pantaloni
    ctx.fillStyle = bianco ? '#ffffff' : '#f4f4f4'; ctx.fillRect(sn.x - 9, sn.y - 34, 18, 16);                       // maglia a righe
    if (!bianco) { ctx.fillStyle = '#1f4fa8'; for (let yy = sn.y - 32; yy < sn.y - 18; yy += 5) ctx.fillRect(sn.x - 9, yy, 18, 2.5); }
    ctx.fillStyle = '#6b3a1a'; ctx.fillRect(sn.x - 9, sn.y - 22, 18, 3);
    ctx.strokeStyle = '#c0c0c8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sn.x + dd*8, sn.y - 28); ctx.quadraticCurveTo(sn.x + dd*24, sn.y - 40, sn.x + dd*22, sn.y - 52); ctx.stroke();   // sciabola
    ctx.fillStyle = pelle; ctx.beginPath(); ctx.arc(sn.x, sn.y - 40, 7, 0, 7); ctx.fill();
    ctx.fillStyle = bianco ? '#ffffff' : '#d62828'; ctx.beginPath(); ctx.arc(sn.x, sn.y - 43, 8, Math.PI, 0); ctx.fill(); ctx.fillRect(sn.x - 8, sn.y - 44, 16, 3);   // bandana
    ctx.fillRect(sn.x - dd*8 - 2, sn.y - 44, 4, 8);
    ctx.fillStyle = '#000'; ctx.fillRect(sn.x + dd*3 - 2, sn.y - 41, 4, 4);                                            // benda
    ctx.fillStyle = '#111'; ctx.fillRect(sn.x - 5, sn.y - 36, 10, 3);                                                  // barba
    return;
  }
  if (sn.tipo === 'fantasma') {                                    // fantasmino che fluttua
    const f = Math.sin(t/300 + sn.x*0.1) * 4, y0 = sn.y - 8 + f, dd = sn.dir;
    ctx.fillStyle = bianco ? '#ffffff' : 'rgba(225,240,255,0.92)';
    ctx.beginPath(); ctx.arc(sn.x, y0 - 28, 14, Math.PI, 0); ctx.lineTo(sn.x + 14, y0);
    for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(sn.x + 14 - i*7 - 3.5, y0 + 7 + Math.sin(t/120 + i)*2, sn.x + 14 - (i + 1)*7, y0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#10243a'; ctx.beginPath(); ctx.ellipse(sn.x - 5 + dd*2, y0 - 27, 2.5, 4, 0, 0, 7); ctx.ellipse(sn.x + 5 + dd*2, y0 - 27, 2.5, 4, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sn.x + dd*2, y0 - 17, 3, 3.5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = bianco ? '#ffffff' : 'rgba(225,240,255,0.92)';
    ctx.beginPath(); ctx.ellipse(sn.x - 15, y0 - 16 + Math.sin(t/200)*2, 4, 2.5, 0.5, 0, 7); ctx.ellipse(sn.x + 15, y0 - 16 - Math.sin(t/200)*2, 4, 2.5, -0.5, 0, 7); ctx.fill();
    return;
  }
  if (sn.tipo === 'soldato') {                                     // soldatino col fucile giocattolo
    const div = bianco ? '#ffffff' : '#5b7a3a', elmo = bianco ? '#ffffff' : '#44602b', pelle = bianco ? '#ffffff' : '#f2c9a0', dd = sn.dir;
    const g = Math.sin(sn.x*0.25) * 3;
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(sn.x - 8, sn.y - 6, 7, 6 + (g > 0 ? 0 : 0)); ctx.fillRect(sn.x + 1, sn.y - 6, 7, 6);   // stivali
    ctx.fillStyle = bianco ? '#ffffff' : '#4a5f31'; ctx.fillRect(sn.x - 7 + g/2, sn.y - 18, 6, 12); ctx.fillRect(sn.x + 1 - g/2, sn.y - 18, 6, 12);   // gambe
    ctx.fillStyle = div; ctx.fillRect(sn.x - 9, sn.y - 32, 18, 16);                                                                 // giubba
    ctx.fillStyle = '#3a2a1a'; ctx.fillRect(sn.x - 9, sn.y - 20, 18, 3);
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(sn.x + dd*4 - 1, sn.y - 27, dd*16, 3);                                                  // fucile
    ctx.fillStyle = pelle; ctx.beginPath(); ctx.arc(sn.x, sn.y - 38, 7, 0, 7); ctx.fill();                                           // faccia
    ctx.fillStyle = elmo; ctx.beginPath(); ctx.arc(sn.x, sn.y - 40, 8.5, Math.PI, 0); ctx.fill(); ctx.fillRect(sn.x - 10, sn.y - 41, 20, 3);   // elmetto
    ctx.fillStyle = '#000'; ctx.fillRect(sn.x + dd*3 - 1, sn.y - 39, 2, 2);
    return;
  }
  if (sn.tipo === 'robot') {                                       // robottino a cingoli
    const col = bianco ? '#ffffff' : '#8aa0b8', scuro = bianco ? '#e8eef5' : '#4b5a70', dd = sn.dir;
    ctx.fillStyle = scuro; ctx.fillRect(sn.x - 16, sn.y - 8, 32, 8);
    ctx.fillStyle = '#222'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(sn.x - 12 + i*8, sn.y - 4, 3.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = col; ctx.fillRect(sn.x - 13, sn.y - 24, 26, 16);
    ctx.fillStyle = scuro; ctx.fillRect(sn.x - 9, sn.y - 21, 12, 8);
    ctx.fillRect(sn.x - 10, sn.y - 34, 20, 10);
    ctx.fillStyle = '#ff4d4d'; ctx.fillRect(sn.x + dd*3 - 3, sn.y - 31, 6, 4);
    ctx.strokeStyle = scuro; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sn.x, sn.y - 34); ctx.lineTo(sn.x, sn.y - 40); ctx.stroke();
    ctx.fillStyle = '#00e5ff'; ctx.beginPath(); ctx.arc(sn.x, sn.y - 41, 2.5, 0, 7); ctx.fill();
    return;
  }
  if (sn.tipo === 'scorpione') {                                   // scorpione con la coda alzata
    const col = bianco ? '#ffffff' : '#b5651d', scuro = bianco ? '#ffe0c0' : '#7a3f0a', dd = sn.dir, z = Math.sin(t/60 + sn.x*0.2) * 2;
    ctx.strokeStyle = scuro; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const x0 = sn.x - 8 + i*5; ctx.beginPath(); ctx.moveTo(x0, sn.y - 6); ctx.lineTo(x0 + (i % 2 ? -3 : 3) + z*(i % 2 ? 1 : -1), sn.y); ctx.stroke(); }
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.lineCap = 'round';                         // coda
    ctx.beginPath(); ctx.moveTo(sn.x - dd*8, sn.y - 8); ctx.quadraticCurveTo(sn.x - dd*22, sn.y - 14, sn.x - dd*17, sn.y - 26);
    ctx.quadraticCurveTo(sn.x - dd*14, sn.y - 32, sn.x - dd*9, sn.y - 28); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.fillStyle = '#d9432b'; ctx.beginPath(); ctx.moveTo(sn.x - dd*9, sn.y - 28); ctx.lineTo(sn.x - dd*5, sn.y - 25); ctx.lineTo(sn.x - dd*8, sn.y - 22); ctx.fill();   // pungiglione
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(sn.x, sn.y - 8, 12, 6, 0, 0, 7); ctx.fill();     // corpo
    ctx.strokeStyle = col; ctx.lineWidth = 3;                                                          // chele
    ctx.beginPath(); ctx.moveTo(sn.x + dd*9, sn.y - 10); ctx.lineTo(sn.x + dd*15, sn.y - 13); ctx.moveTo(sn.x + dd*9, sn.y - 6); ctx.lineTo(sn.x + dd*15, sn.y - 4); ctx.stroke();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(sn.x + dd*17, sn.y - 13, 4, 0, 7); ctx.arc(sn.x + dd*17, sn.y - 4, 4, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sn.x + dd*6, sn.y - 11, 1.2, 0, 7); ctx.fill();
    return;
  }
  if (sn.tipo === 'granchio') {                                    // granchio rosso che cammina di lato
    const col = bianco ? '#ffffff' : '#e8452c', zampa = Math.sin(t/90 + sn.x*0.1) * 2;
    ctx.strokeStyle = col; ctx.lineWidth = 2;
    for (let k = -1; k <= 1; k += 2) for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(sn.x + k*6, sn.y - 6);
      ctx.lineTo(sn.x + k*(13 + i*2), sn.y - 3 + (i % 2 ? zampa : -zampa)); ctx.lineTo(sn.x + k*(15 + i*2), sn.y); ctx.stroke();
    }
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(sn.x, sn.y - 8, 14, 8, 0, 0, 7); ctx.fill();   // guscio
    const alza = Math.sin(t/200) * 3;
    for (const k of [-1, 1]) {                                                                        // le due chele
      const cx = sn.x + k*18, cy = sn.y - 17 + (k > 0 ? alza : -alza);
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sn.x + k*11, sn.y - 9); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#7a1f12'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + k*1, cy - 6); ctx.lineTo(cx + k*5, cy - 3); ctx.fill();
    }
    ctx.strokeStyle = col; ctx.lineWidth = 1.5;                                                       // occhi sui gambi
    ctx.beginPath(); ctx.moveTo(sn.x - 4, sn.y - 14); ctx.lineTo(sn.x - 4, sn.y - 19); ctx.moveTo(sn.x + 4, sn.y - 14); ctx.lineTo(sn.x + 4, sn.y - 19); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sn.x - 4, sn.y - 20, 2.5, 0, 7); ctx.arc(sn.x + 4, sn.y - 20, 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sn.x - 4 + sn.dir*0.8, sn.y - 20, 1.2, 0, 7); ctx.arc(sn.x + 4 + sn.dir*0.8, sn.y - 20, 1.2, 0, 7); ctx.fill();
    return;
  }
  if (sn.tipo === 'slime') {                                       // slime verde che saltella
    const yy = sn.y - sn.h, squash = sn.h > 0 ? 1.12 : 1 + Math.sin(t/200)*0.04;
    ctx.fillStyle = bianco ? '#ffffff' : '#63d84f'; ctx.strokeStyle = '#2f8f2a'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(sn.x, yy - 9, 14 / squash, 10 * squash, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sn.x - 4.5, yy - 11, 3.2, 0, 7); ctx.arc(sn.x + 4.5, yy - 11, 3.2, 0, 7); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(sn.x - 4.5 + sn.dir*1.2, yy - 11, 1.5, 0, 7); ctx.arc(sn.x + 4.5 + sn.dir*1.2, yy - 11, 1.5, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.ellipse(sn.x - 6, yy - 16, 3.5, 2, -0.5, 0, 7); ctx.fill();
    return;
  }
  // pupazzo di neve: tre palle, cappello e naso a carota
  const neve = bianco ? '#ffd9d9' : '#ffffff', bordo = '#9db8cf';
  ctx.fillStyle = neve; ctx.strokeStyle = bordo; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(sn.x, sn.y - 9, 10, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(sn.x, sn.y - 22, 8, 0, 7); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(sn.x, sn.y - 33, 6.5, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#222'; ctx.fillRect(sn.x - 7, sn.y - 44, 14, 6); ctx.fillRect(sn.x - 10, sn.y - 39, 20, 2.5);   // cappello
  ctx.beginPath(); ctx.arc(sn.x - 2.5 + sn.dir*1.5, sn.y - 34, 1, 0, 7); ctx.arc(sn.x + 2.5 + sn.dir*1.5, sn.y - 34, 1, 0, 7); ctx.fill();   // occhi
  ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(sn.x + sn.dir*3, sn.y - 32); ctx.lineTo(sn.x + sn.dir*11, sn.y - 30); ctx.lineTo(sn.x + sn.dir*3, sn.y - 29); ctx.fill();   // carota
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(sn.x, sn.y - 22, 1, 0, 7); ctx.arc(sn.x, sn.y - 17, 1, 0, 7); ctx.fill();   // bottoni
}

function disegnaShuriken(x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(t/60);
  ctx.fillStyle = '#e0e8ec'; ctx.strokeStyle = '#546e7a'; ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI/2;
    ctx.lineTo(Math.cos(a)*9, Math.sin(a)*9);
    ctx.lineTo(Math.cos(a + Math.PI/4)*3, Math.sin(a + Math.PI/4)*3);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
}

function disegnaCuore(x, y, colore) {
  ctx.fillStyle = colore;
  ctx.beginPath(); ctx.moveTo(x, y + 6);
  ctx.bezierCurveTo(x - 12, y - 4, x - 5, y - 12, x, y - 5);
  ctx.bezierCurveTo(x + 5, y - 12, x + 12, y - 4, x, y + 6); ctx.fill();
}

// ---------- Effetto di teletrasporto ----------
function disegnaTeletrasporto(t) {
  const k = Math.min(1, (t - tele0) / 1600);
  const cx = px + PW/2, cy = py + PH/2;
  for (let i = 0; i < 4; i++) {
    const rr = ((k * 3 + i * 0.25) % 1) * 140 + 10;
    ctx.strokeStyle = 'rgba(160,230,255,' + (1 - rr/150) + ')'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(200,240,255,' + (0.35 + k*0.4) + ')';           // raggio di luce dall'alto
  ctx.fillRect(cx - 18*(1 - k*0.5), 0, 36*(1 - k*0.5), cy + 20);
  ctx.fillStyle = 'rgba(255,255,255,' + Math.max(0, (k - 0.55) / 0.45) + ')';   // lo schermo si illumina
  ctx.fillRect(0, 0, W, H);
}

// ---------- Disegno: schermata di gioco ----------
function disegnaMondo(t) {
  const sc = SCENARI[scenario];
  disegnaSfondoScenario(t);
  piatt.forEach(disegnaPiattaforma);
  piume.forEach(p => {
    ctx.fillStyle = '#f0e6d2'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 4, 8, Math.sin(t/200 + p.x)*0.6, 0, 7); ctx.fill();
  });
  palle.forEach(b => {
    if (b.meteora) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(t/110 + b.x);
      ctx.fillStyle = '#7a6f6a'; ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-5, -12); ctx.lineTo(7, -10); ctx.lineTo(13, -1); ctx.lineTo(8, 10); ctx.lineTo(-4, 12); ctx.lineTo(-13, 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5a504c'; ctx.beginPath(); ctx.arc(-3, -2, 3.5, 0, 7); ctx.arc(5, 5, 2.5, 0, 7); ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,170,60,0.5)'; ctx.beginPath(); ctx.arc(b.x - b.vx*3, b.y - b.vy*3, 6, 0, 7); ctx.arc(b.x - b.vx*6, b.y - b.vy*6, 4, 0, 7); ctx.fill();
    } else if (b.onda) {
      ctx.strokeStyle = 'rgba(255,225,140,0.95)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(b.x, 440, 17, Math.PI*1.05, Math.PI*1.95); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, 440, 10, Math.PI*1.1, Math.PI*1.9); ctx.stroke();
    } else if (b.giocattolo) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.x/12);
      ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 12, -0.5, 0.5); ctx.lineTo(0, 0); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 12, Math.PI - 0.5, Math.PI + 0.5); ctx.lineTo(0, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.stroke();
      ctx.restore();
    } else if (b.cristallo) {
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI/2);
      ctx.shadowColor = b.col; ctx.shadowBlur = 12; ctx.fillStyle = b.col;
      ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(8, 0); ctx.lineTo(0, 12); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(8, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (b.dolce) {                                                       // caramella incartata
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(t/150 + b.x);
      ctx.fillStyle = b.col; ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(-17, -9); ctx.lineTo(-17, 9); ctx.lineTo(-8, 6); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, -6); ctx.lineTo(17, -9); ctx.lineTo(17, 9); ctx.lineTo(8, 6); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 6, 0.3, 2.4); ctx.stroke();
      ctx.restore();
    } else if (b.cannone) {
      ctx.fillStyle = 'rgba(150,150,150,0.35)'; ctx.beginPath(); ctx.arc(b.x - b.vx*3, b.y - b.vy*3, 7, 0, 7); ctx.arc(b.x - b.vx*6, b.y - b.vy*6, 5, 0, 7); ctx.fill();   // fumo
      ctx.fillStyle = '#1c1c22'; ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#5a5a68'; ctx.beginPath(); ctx.arc(b.x - 3, b.y - 3, 3.5, 0, 7); ctx.fill();
    } else if (b.spettro) {
      const p = 1 + Math.sin(t/70 + b.x)*0.15;
      ctx.shadowColor = '#7fe8ff'; ctx.shadowBlur = 16; ctx.fillStyle = 'rgba(160,240,255,0.9)';
      ctx.beginPath(); ctx.arc(b.x, b.y, 9*p, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x - 2, b.y - 2, 4*p, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#10243a'; ctx.fillRect(b.x - 4, b.y - 1, 2, 3); ctx.fillRect(b.x + 1, b.y - 1, 2, 3);
    } else if (b.magia) {
      const p = 1 + Math.sin(t/60 + b.x)*0.15;
      ctx.shadowColor = '#d56bff'; ctx.shadowBlur = 16; ctx.fillStyle = '#7a1fd1';
      ctx.beginPath(); ctx.arc(b.x, b.y, 10*p, 0, 7); ctx.fill();
      ctx.fillStyle = '#e9b8ff'; ctx.beginPath(); ctx.arc(b.x - 2, b.y - 2, 5*p, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffe9ff'; for (let i = 0; i < 4; i++) { const a = t/120 + i*1.57; ctx.fillRect(b.x + Math.cos(a)*15 - 1.5, b.y + Math.sin(a)*15 - 1.5, 3, 3); }
    } else if (b.laser) {
      const dd = Math.sign(b.vx);
      ctx.shadowColor = '#ff2d2d'; ctx.shadowBlur = 14; ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x - dd*18, b.y); ctx.lineTo(b.x + dd*14, b.y); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x - dd*14, b.y); ctx.lineTo(b.x + dd*10, b.y); ctx.stroke();
      ctx.shadowBlur = 0; ctx.lineCap = 'butt';
    } else if (b.sputo) {
      ctx.fillStyle = '#c8e04a'; ctx.strokeStyle = '#8aa01e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(b.x - 3, b.y - 3, 2.5, 0, 7); ctx.fill();
    } else if (b.inchiostro) {
      ctx.fillStyle = '#2a0f4a'; ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#6a3ba8'; ctx.beginPath(); ctx.arc(b.x - 3, b.y - 3, 4, 0, 7); ctx.fill();
    } else if (b.fuoco) {
      ctx.shadowColor = '#ff7a1a'; ctx.shadowBlur = 14; ctx.fillStyle = '#ff9a1f';
      ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#9db8cf'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, 7); ctx.fill(); ctx.stroke();
    }
  });
  disegnaCartelli();
  nemici.forEach(sn => disegnaNemicoVestito(sn, t));
  ctx.save(); if (bossArrabbiato()) ctx.filter = 'sepia(1) saturate(7) hue-rotate(-50deg)';   // rosso di rabbia
  if (boss.attivo && boss.hp > 0) { if (boss.tipo === 'nuovo') disegnaNuovo(t); else if (boss.tipo === 'gufo') disegnaGufo(t); else if (boss.tipo === 'drago') disegnaDrago(t); else if (boss.tipo === 'piovra') disegnaPiovra(t); else if (boss.tipo === 'cammello') disegnaCammello(t); else if (boss.tipo === 'robot') disegnaRobot(t); else if (boss.tipo === 'mago') disegnaMago(t); else if (boss.tipo === 're') disegnaRe(t); else if (boss.tipo === 'capitano') disegnaCapitano(t); else if (boss.tipo === 'strega') disegnaStrega(t); else if (boss.tipo === 'golem') disegnaGolem(t); else if (boss.tipo === 'orso') disegnaOrso(t); else if (boss.tipo === 'gorilla') disegnaGorilla(t); else if (boss.tipo === 'nuvola') disegnaReNuvole(t); else if (boss.tipo === 'alberto') disegnaAlberto(t); else if (boss.tipo === 'pagey') disegnaPagey(t); else if (boss.tipo === 'boing') disegnaBoing(t); else disegnaYeti(t); }
  ctx.restore();
  shuriken.forEach(s => disegnaShuriken(s.x, s.y, t));
  if (!(t < invincibileFino && Math.floor(t/100) % 2)) {
    ctx.save();
    if (accovacciato) { ctx.translate(px + PW/2, py + PH); ctx.scale(1.15, 0.65); ctx.translate(-px - PW/2, -py - PH); }
    disegnaConiglio(px, py, t); ctx.restore();
  }
}

// ---------- L'armadio: i vestiti dei nemici ----------
const ARMADIO = [                                  // puoi aggiungere nomi e disegni nuovi!
  { nome: 'Cappello', scelte: ['Nessuno', 'Da festa', 'Corona', 'Cilindro', 'Da cuoco'] },
  { nome: 'Faccia',   scelte: ['Niente', 'Occhiali da sole', 'Baffi', 'Naso da clown'] },
  { nome: 'Colore',   scelte: ['Normale', 'Matto', 'Al contrario', 'Bianco e nero', 'Oro'] }
];
const FILTRI = ['none', 'hue-rotate(100deg)', 'hue-rotate(180deg)', 'grayscale(1)', 'sepia(1) saturate(4)'];
let vestiti = [0, 0, 0], rigaArmadio = 0, primaArmadio = 'titolo';
function caricaVestiti() {
  let v = new URLSearchParams(location.search).get('v');
  if (!v) { try { v = localStorage.getItem('ninjaArmadio'); } catch (e) {} }
  if (v) vestiti = ARMADIO.map((r, i) => (+v[i] || 0) % r.scelte.length);
}
function salvaVestiti() { try { localStorage.setItem('ninjaArmadio', vestiti.join('')); } catch (e) {} }
function apriArmadio() { primaArmadio = stato; stato = 'armadio'; rigaArmadio = 0; msg = ''; suonoScelta(); }
function chiudiArmadio() { stato = primaArmadio; salvaVestiti(); suonoScelta(); }
function cambiaVestito(riga, d) { const n = ARMADIO[riga].scelte.length; rigaArmadio = riga; vestiti[riga] = (vestiti[riga] + d + n) % n; salvaVestiti(); suonoScelta(); }
// Dove sono testa, occhi e bocca di ogni nemico: [testaX, testaY, occhiX, occhiY, boccaX, boccaY, grandezza]
function puntiNemico(sn, t) {
  const x = sn.x, y = sn.y, d = sn.dir, h = sn.h || 0;
  const hop = Math.abs(Math.sin(x*0.15)) * 5, alieno = y - 6 + Math.sin(t/200 + x)*2;
  const pip = y - 20 + Math.sin(t/220 + x*0.1)*6, fan = y - 8 + Math.sin(t/300 + x*0.1)*4;
  switch (sn.tipo) {
    case 'banda':       return [x, y - 33, x, y - 20, x, y - 12, 0.8];
    case 'pallone':     return [x, y - h - 26, x, y - h - 17, x, y - h - 10, 0.75];
    case 'libro':       return [x, y - 30, x, y - 21, x, y - 13, 0.85];
    case 'forno':       return [x, y - 32, x, y - 26, x, y - 19, 0.95];
    case 'serpente':    return [x + d*15, y - 13, x + d*16, y - 10, x + d*19, y - 6, 0.5];
    case 'uccellino':   return [x, y - 24 - hop, x + d*4, y - 18 - hop, x + d*11, y - 15 - hop, 0.6];
    case 'alieno':      return [x, alieno - 44, x + d, alieno - 34, x, alieno - 24, 1];
    case 'soldatino':   return [x, y - 55, x + d*2, y - 43, x + d*2, y - 38, 0.6];
    case 'pipistrello': return [x, pip - 10, x + d*1.5, pip - 3, x, pip + 3, 0.6];
    case 'biscotto':    return [x, y - 33, x + d*2, y - 22, x + d, y - 13, 0.9];
    case 'pirata':      return [x, y - 50, x + d, y - 41, x + d, y - 36, 0.6];
    case 'fantasma':    return [x, fan - 41, x + d*2, fan - 27, x + d*2, fan - 20, 0.8];
    case 'soldato':     return [x, y - 47, x + d, y - 39, x + d, y - 34, 0.6];
    case 'robot':       return [x, y - 34, x + d*3, y - 29, x, y - 25, 0.7];
    case 'scorpione':   return [x + d*7, y - 13, x + d*6, y - 11, x + d*9, y - 6, 0.5];
    case 'granchio':    return [x, y - 22, x, y - 20, x, y - 8, 0.7];
    case 'slime':       return [x, y - h - 18, x, y - h - 11, x, y - h - 4, 0.75];
    default:            return [x, y - 43, x, y - 34, x, y - 30, 0.55];      // pupazzo di neve
  }
}
function disegnaNemicoVestito(sn, t) {
  ctx.save(); ctx.filter = FILTRI[vestiti[2]]; disegnaNemico(sn, t); ctx.restore();
  const [tx, ty, ex, ey, mx, my, k] = puntiNemico(sn, t);
  const su = (x, y, disegno) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); disegno(); ctx.restore(); };
  const forma = (colore, punti) => { ctx.fillStyle = colore; ctx.beginPath(); punti.forEach(([a, b]) => ctx.lineTo(a, b)); ctx.closePath(); ctx.fill(); };
  su(tx, ty, () => {                                                       // cappello: poggia sulla cima della testa
    if (vestiti[0] === 1) { forma('#ff4df0', [[-8, 1], [0, -18], [8, 1]]); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, -18, 3, 0, 7); ctx.fill(); }
    if (vestiti[0] === 2) { forma('#ffd23f', [[-11, 1], [-11, -12], [-5, -6], [0, -14], [5, -6], [11, -12], [11, 1]]); ctx.fillStyle = '#e53935'; ctx.fillRect(-2, -5, 4, 4); }
    if (vestiti[0] === 3) { ctx.fillStyle = '#111'; ctx.fillRect(-12, -2, 24, 4); ctx.fillRect(-7, -17, 14, 16); ctx.fillStyle = '#d62828'; ctx.fillRect(-7, -6, 14, 3); }
    if (vestiti[0] === 4) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#8a96a8'; ctx.lineWidth = 1; for (const a of [-6, 0, 6]) { ctx.beginPath(); ctx.arc(a, -10, 6, 0, 7); ctx.fill(); ctx.stroke(); } ctx.fillRect(-8, -8, 16, 9); ctx.strokeRect(-8, -3, 16, 4); }
  });
  if (vestiti[1] === 1) su(ex, ey, () => { ctx.fillStyle = '#111'; ctx.fillRect(-10, -3, 9, 6); ctx.fillRect(1, -3, 9, 6); ctx.fillRect(-2, -2, 4, 2); });
  if (vestiti[1] === 2) su(mx, my, () => {                                  // baffi: appena sopra la bocca
    ctx.fillStyle = '#3a2410'; ctx.beginPath(); ctx.moveTo(0, -5);
    ctx.quadraticCurveTo(7, -8, 12, -1); ctx.quadraticCurveTo(6, 1, 0, -2); ctx.quadraticCurveTo(-6, 1, -12, -1); ctx.quadraticCurveTo(-7, -8, 0, -5); ctx.fill(); ctx.strokeStyle = '#f4e1c1'; ctx.lineWidth = 1; ctx.stroke();
  });
  if (vestiti[1] === 3) su(mx, (ey + my)/2, () => { ctx.fillStyle = '#ff2b2b'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, 7); ctx.fill(); });
}
const ARMADIO_RECT = { x: 12, y: 10, w: 150, h: 34 };
function disegnaBottoneArmadio() {
  const r = ARMADIO_RECT;
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.strokeRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center'; ctx.fillText('\uD83D\uDC55 ARMADIO (A)', r.x + r.w/2, r.y + 22); ctx.textAlign = 'left';
}
function disegnaArmadio(t) {
  ctx.fillStyle = '#5a3818'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#8a5a2b'; ctx.fillRect(20, 20, W - 40, H - 40);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 30px Arial'; ctx.fillText('Armadio dei nemici', W/2, 62);
  ctx.fillStyle = '#f3e3c3'; ctx.fillRect(250, 80, 140, 150);                  // lo specchio con il nemico
  ctx.save(); ctx.translate(320, 215); ctx.scale(2.8, 2.8);
  disegnaNemicoVestito({ tipo: SCENARI[0].nemico, x: 0, y: 0, h: 0, vh: 0, dir: 1, flash: 0, min: 0, max: 0, hp: 1, fermoFino: 0 }, t);
  ctx.restore();
  ctx.textAlign = 'center';
  ARMADIO.forEach((r, i) => {
    const y = 250 + i*55;
    ctx.fillStyle = i === rigaArmadio ? '#1f2d1f' : '#3a2410'; ctx.fillRect(100, y, 440, 44);
    ctx.strokeStyle = i === rigaArmadio ? '#ffffff' : '#c99a10'; ctx.lineWidth = i === rigaArmadio ? 4 : 2; ctx.strokeRect(100, y, 440, 44);
    ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 22px Arial'; ctx.fillText('\u25c0', 130, y + 30); ctx.fillText('\u25b6', 510, y + 30);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 17px Arial'; ctx.fillText(r.nome + ': ' + r.scelte[vestiti[i]], W/2, y + 28);
  });
  ctx.fillStyle = '#fff'; ctx.font = '14px Arial'; ctx.fillText('Frecce = scegli    INVIO = chiudi', W/2, 438);
  ctx.textAlign = 'left';
}
function disegnaCartelli() {                                  // cartelli di aiuto, solo nel livello 1
  if (LIVELLO_NUM !== 1) return;
  const tastiera = modo === 'tastiera';
  [[110, 'CAMMINA', tocco.attivo ? '◀ ▶' : tastiera ? '\u2190 \u2192' : 'levetta'], [320, 'SALTA', tocco.attivo ? '▲ (2 volte!)' : tastiera ? '\u2191 (2 volte!)' : 'A (2 volte!)'], [530, 'LANCIA', tocco.attivo ? '✦ LANCIA' : tastiera ? 'tasto 0' : 'RT']].forEach(([x, cosa, tasto]) => {
    ctx.fillStyle = '#5a3818'; ctx.fillRect(x - 4, 215, 8, 40);
    ctx.fillStyle = '#c99a5b'; ctx.fillRect(x - 62, 170, 124, 50); ctx.strokeStyle = '#5a3818'; ctx.lineWidth = 3; ctx.strokeRect(x - 62, 170, 124, 50);
    ctx.textAlign = 'center'; ctx.fillStyle = '#2a1808'; ctx.font = 'bold 14px Arial'; ctx.fillText(cosa, x, 189); ctx.font = 'bold 16px Arial'; ctx.fillText(tasto, x, 211);
  });
  ctx.textAlign = 'left';
}
// ---------- Schermata del titolo: il nome del gioco in grande, e sotto "per start" piccolo ----------
function disegnaTitolo(t) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  const su = Math.sin(t/500) * 4;                                   // il titolo ondeggia piano
  ctx.font = 'bold 76px "Arial Black", Arial';
  ctx.lineWidth = 9; ctx.strokeStyle = '#14291c';
  ctx.strokeText('NINJA', W/2, 140 + su); ctx.strokeText('RABBIT', W/2, 218 + su);
  ctx.fillStyle = '#9bd66b'; ctx.fillText('NINJA', W/2, 140 + su);
  ctx.fillStyle = '#ffffff'; ctx.fillText('RABBIT', W/2, 218 + su);
  ctx.save(); ctx.translate(W/2 - 33, 305); ctx.scale(3, 3); disegnaConiglio(0, 0, t); ctx.restore();   // il coniglio, ingrandito
  ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t/350);                  // la scritta piccola lampeggia piano
  ctx.fillStyle = '#ffffff'; ctx.font = '18px Arial';
  ctx.fillText(testoTocco('Premi INVIO (o A) per start'), W/2, 448);
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}
function disegna(t) {
  if (stato === 'storia') { disegnaStoria(); return; }
  if (stato === 'armadio') { disegnaArmadio(t); return; }
  if (stato === 'titolo' || stato === 'scelta' || stato === 'livelli') {
    // sullo sfondo si vede il tempio, senza personaggi
    ctx.save(); scenario = 0; piatt = SCENARI[0].piattaforme;
    disegnaSfondoScenario(t); piatt.forEach(disegnaPiattaforma); ctx.restore();
    if (stato === 'titolo') { if (LIVELLO_NUM === 1) disegnaTitolo(t); else schermataTitolo(); }
    else if (stato === 'livelli') disegnaLivelli(t);
    else disegnaScelta(t);
    if (mostraX() && !tocco.attivo) disegnaX();
    if (stato !== 'scelta') disegnaBottoneArmadio();
    return;
  }

  ctx.save();
  if (stato === 'gioco' && t < scossaFino) ctx.translate(Math.sin(t*1.7)*4, Math.cos(t*2.3)*3);   // la scossa
  disegnaMondo(t);
  disegnaColpoAlto(t);
  disegnaScintille(t);
  ctx.restore();
  if (stato === 'gioco' && vite <= FIN_DI_VITA) disegnaPericolo(t);

  // cuori del coniglio
  for (let i = 0; i < VITE_MAX; i++) {                  // con tanti cuori si fanno più piccoli
    ctx.save(); ctx.translate(26 + i*Math.min(30, 230 / VITE_MAX), 24); if (VITE_MAX > 8) { const q = VITE_MAX > 14 ? 0.5 : 0.65; ctx.scale(q, q); } disegnaCuore(0, 0, i < vite ? '#ff3b5c' : '#3a2a35'); ctx.restore();
  }
  {                                                                    // barra della salute sotto i cuori
    const fr = Math.max(0, vite) / VITE_MAX, bx = 11, by = 44, bw = 150, bh = 14;
    barraSalute += (fr - barraSalute) * 0.15;                          // si svuota piano piano
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    ctx.fillStyle = '#3a2a35'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = fr > 0.6 ? '#4cd964' : fr > 0.3 ? '#ffd23f' : '#ff3b30';
    ctx.fillRect(bx, by, bw * barraSalute, bh);
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(bx, by, bw * barraSalute, 4);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'left';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 3; ctx.fillText('SALUTE ' + Math.round(fr * 100) + '%', bx + 6, by + 11); ctx.shadowBlur = 0;
  }
  const sc = SCENARI[scenario];
  ctx.textAlign = 'right';
  const colTesto = sc.inverno ? '#10243a' : '#fff';
  ctx.textAlign = 'center'; ctx.fillStyle = colTesto; ctx.font = 'bold 16px Arial';
  ctx.fillText('Punti: ' + punteggio, W/2, 24); ctx.textAlign = 'right';
  if (fase === 'nemici') {
    ctx.fillStyle = colTesto; ctx.font = 'bold 16px Arial';
    ctx.font = 'bold 14px Arial'; ctx.fillText('Ondata ' + ondata + '/' + ONDATE + '  ' + sc.nomeNemici + ': ' + (nemici.length + Math.max(0, QUANTI_MINIONS - (ondata - (inDialogo ? 1 : 0)) * 3)), W - 116, 46);
  } else {
    ctx.fillStyle = colTesto; ctx.font = 'bold 14px Arial';
    ctx.fillText(sc.nomeBoss, W - 116, 18);
    for (let i = 0; i < boss.hpMax; i++) disegnaCuore(W - 128 - (boss.hpMax - 1 - i)*Math.min(30, 330 / boss.hpMax), 40, i < boss.hp ? sc.coloreCuori : '#3a2a35');
    {                                                                  // barra della salute del boss, in basso al centro
      const fr = Math.max(0, boss.hp) / boss.hpMax, bx = 220, by = 450, bw = 200, bh = 18;
      boss.barra = (boss.barra === undefined ? 1 : boss.barra) + (fr - (boss.barra === undefined ? 1 : boss.barra)) * 0.15;
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(bx - 3, by - 3, bw + 6, bh + 6);
      ctx.fillStyle = '#3a2a35'; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = boss.flashFino > performance.now() ? '#ffffff' : sc.coloreCuori; ctx.fillRect(bx, by, bw * boss.barra, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(bx, by, bw * boss.barra, 5);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 3; ctx.fillText(sc.nomeBoss.toUpperCase() + '  ' + Math.round(fr * 100) + '%', bx + bw/2, by + 13); ctx.shadowBlur = 0;
      ctx.textAlign = 'left';
    }
  }
  ctx.textAlign = 'left';

  ctx.font = '12px Arial'; ctx.fillStyle = sc.inverno ? '#10243a' : 'rgba(255,255,255,0.8)'; ctx.textAlign = 'left';
  if (!sc.inverno) { ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; }
  const scritta = (testo, y) => { if (!sc.inverno) ctx.strokeText(testo, 10, y); ctx.fillText(testo, 10, y); };
  if (!tocco.attivo) scritta('♪ Musica: ' + (!musicaAttiva ? 'spenta' : (audio && audio.state === 'running') ? 'accesa' : 'premi un tasto per sentirla') + (modo === 'tastiera' ? ' (tasto M)' : ' (tasto Y)'), H - 10);
  if (stato === 'gioco' && !tocco.attivo) scritta(modo === 'tastiera' ? 'R = ricomincia il livello    P = pausa' : 'X = ricomincia il livello', H - 26);

  if (stato === 'gioco' && !tocco.attivo && performance.now() - avvio < 8000) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(W/2 - 230, 96, 460, 28);
    ctx.fillStyle = '#fff'; ctx.font = '14px Arial'; ctx.textAlign = 'center';
    ctx.fillText(modo === 'tastiera'
      ? 'Frecce: cammina e salta    ↓: abbassati    0: lancia    in salto ↓+0: giù'
      : 'A: salta    RT: lancia    croce ↓: abbassati    in salto ↓+RT: giù', W/2, 115);
    ctx.textAlign = 'left';
  }
  if (msg && performance.now() < msgFino) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(W/2 - 190, 62, 380, 30);
    ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 16px Arial'; ctx.textAlign = 'center';
    ctx.fillText(msg, W/2, 82); ctx.textAlign = 'left';
  }

  if (stato === 'gioco' && fase === 'nemici' && inDialogo) {               // il fumetto del dialogo
    const i = t - dialogoInizio < DURATA_FRASE ? 0 : 1, [chi, frase] = DIALOGHI[ondata === ONDATE && ONDATE > 1 ? 2 : (ondata - 1) % 2][i];
    ctx.fillStyle = '#ffffff'; ctx.fillRect(100, 100, 440, 62); ctx.strokeStyle = i ? '#ff8a1f' : '#c0392b'; ctx.lineWidth = 4; ctx.strokeRect(100, 100, 440, 62);
    ctx.textAlign = 'center'; ctx.fillStyle = i ? '#b85c00' : '#c0392b'; ctx.font = 'bold 13px Arial'; ctx.fillText(chi.toUpperCase(), W/2, 119);
    ctx.fillStyle = '#111'; ctx.font = 'bold 17px Arial'; ctx.fillText(frase, W/2, 144);
    ctx.fillStyle = '#777'; ctx.font = '10px Arial'; ctx.fillText('INVIO = salta', 505, 156);
    ctx.textAlign = 'left';
  }
  if (stato === 'gioco') for (const c of cuoriCaduti) {                       // il cuore da raccogliere, con il +2
    ctx.save(); ctx.translate(c.x, c.y + Math.sin(t/200)*3); ctx.scale(1.6, 1.6); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 12; disegnaCuore(0, 0, '#ff3b5c'); ctx.restore();
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#7a0019'; ctx.lineWidth = 3; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center'; ctx.strokeText('+' + CUORE_VITE, c.x, c.y - 16); ctx.fillText('+' + CUORE_VITE, c.x, c.y - 16); ctx.textAlign = 'left';
  }
  if (stato === 'teletrasporto') disegnaTeletrasporto(t);
  if (stato === 'passaggio') schermataPassaggio();
  if (stato === 'vinto') schermataVinto();
  if ((stato === 'passaggio' || stato === 'vinto') && LIVELLO_NUM % PER_PAGINA === 0 && progressi.completati >= LIVELLO_NUM) disegnaBannerTraguardo();
  if (stato === 'passaggio' || stato === 'vinto') {                           // le stelline vinte
    ['Vinto!', 'Nessun cuore perso', 'Veloce: ' + secondiOra + 's / ' + TEMPO_STELLA + 's'].forEach((testo, i) => {
      const x = W/2 - 160 + i*160;
      disegnaStella(x, 410, 24, stelleOra & (1 << i));
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center'; ctx.fillText(testo, x, 450);
    });
    ctx.textAlign = 'left';
  }
  if ((stato === 'passaggio' || stato === 'vinto') && salvoPerUnPelo) {       // vinto con un solo cuore
    ctx.save(); ctx.translate(W/2, 78); ctx.rotate(Math.sin(t/200)*0.05); ctx.textAlign = 'center'; ctx.font = 'bold 32px Arial';
    ctx.lineWidth = 6; ctx.strokeStyle = '#7a0019'; ctx.strokeText('SALVO PER UN PELO!', 0, 0); ctx.fillStyle = '#ffe14d'; ctx.fillText('SALVO PER UN PELO!', 0, 0); ctx.restore();
  }
  if (stato === 'perso') schermata('Ti hanno sconfitto', ['Non mollare: riprova questo livello!'], '#ff7a7a', 'Premi INVIO o clicca');
  if (mostraX() && !tocco.attivo) disegnaX();
  if (stato === 'gioco' && !tocco.attivo) disegnaRiparti();
}

function schermata(titolo, righe, colore, bottone) {
  ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = colore; ctx.font = 'bold 34px Arial';
  ctx.fillText(titolo, W/2, 150);
  ctx.fillStyle = '#fff'; ctx.font = '18px Arial';
  righe.forEach((r, i) => ctx.fillText(r, W/2, 200 + i*30));
  ctx.fillStyle = '#9bd66b'; ctx.fillRect(W/2 - 170, 320, 340, 50);
  ctx.fillStyle = '#000'; ctx.font = 'bold 18px Arial';
  ctx.fillText(testoTocco(bottone || 'Premi INVIO'), W/2, 351);
  ctx.textAlign = 'left';
}

// ---------- Il bottone per ricominciare il livello ----------
const RIP_RECT = { x: W - 106, y: 8, w: 44, h: 44 };
function ricomincia() {
  if (stato !== 'gioco') return;
  riprendi();
  suonoScelta(); caricaScenario(scenario);
  msg = 'Livello ricominciato!'; msgFino = performance.now() + 1500;
}
function disegnaRiparti() {
  const r = RIP_RECT, cx = r.x + r.w/2, cy = r.y + r.h/2;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(cx, cy, r.w/2 + 2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffb300'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, 13, -Math.PI*0.35, Math.PI*1.45); ctx.stroke();            // freccia che gira
  ctx.fillStyle = '#ffb300'; ctx.beginPath(); ctx.moveTo(cx + 17, cy - 12); ctx.lineTo(cx + 3, cy - 16); ctx.lineTo(cx + 13, cy - 3); ctx.fill();
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
  ctx.fillText('RIPARTI', cx, r.y + r.h + 13); ctx.textAlign = 'left';
}

// ---------- La grande X rossa (sempre visibile) ----------
function disegnaX() {
  const r = X_RECT, cx = r.x + r.w/2, cy = r.y + r.h/2;
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(cx, cy, r.w/2 + 2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ff2d2d'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(r.x + 9, r.y + 9); ctx.lineTo(r.x + r.w - 9, r.y + r.h - 9);
  ctx.moveTo(r.x + r.w - 9, r.y + 9); ctx.lineTo(r.x + 9, r.y + r.h - 9); ctx.stroke(); ctx.lineCap = 'butt';
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center';
  ctx.fillText('ESCI', cx, r.y + r.h + 13); ctx.textAlign = 'left';
}

// ---------- Schermata: scegli il livello ----------
function disegnaLivelli(t) {
  ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 32px Arial';
  ctx.fillText('Scegli il livello', W/2, 90);
  const nomi = [["Gufo", ""], ["Yeti", ""], ["Drago", ""], ["Piovra", ""], ["Cammello", ""], ["Robot", "gigante"], ["Mago", "cattivo"], ["Fantasma", "Re"], ["Capitano", "Pirata"], ["Strega dei", "Dolciumi"], ["Golem di", "Cristallo"], ["Orso di", "Peluche"], ["Gorilla", "Spaziale"], ["Re delle", "Nuvole"], ["Alberto15", ""], ["Pagey", ""], ["Boing", ""], ["Tigre", "Zampona"], ["Pinguino", "Gelato"], ["Dottor", "Provetta"], ["Nonna", "Zucca"], ["Capitan", "Bolla"], ["Portiere", "Gigante"], ["Cactus", "Pungi"], ["Mummia", "Benda"], ["Ragno", "Otto"], ["Balena", "Bua"], ["Toast", "Tostato"], ["Calzino", "Perduto"], ["Semaforo", "Matto"], ["Signor", "Tic Tac"], ["Imperatore", "Ombra"]];
  const colori = ['#4caf50', '#4dc3ff', '#ff8a3d', '#2fa8e0', '#e0b050', '#c04dff', '#b0b070', '#9fa8da', '#ffb347', '#ff7ac8', '#8ee8ff', '#ff9f1c', '#7aa7ff', '#9fd8ff', '#ffa500', '#ffffff', '#7ddc5a', '#ff9a1f', '#8fd3ff', '#7dff6b', '#ff7a1f', '#4dc3ff', '#ffd23f', '#6fbf4a', '#e8dcb0', '#b06aff', '#3f7fd6', '#e0a050', '#ff7ac8', '#ff4d4d', '#c99a10', '#ff2b6a'];
  const pag = paginaCorrente();
  for (let i = pag * PER_PAGINA; i < Math.min(NUM_LIVELLI, (pag + 1) * PER_PAGINA); i++) {
    const x = 5 + (i % PER_PAGINA)*90, c = x + 42, aperto = i + 1 <= progressi.completati + 1, fatto = i + 1 <= progressi.completati, sel = i === livelloSel;
    ctx.fillStyle = aperto ? '#1f2d1f' : '#222'; ctx.fillRect(x, 150, 84, 190);
    ctx.strokeStyle = sel ? '#ffffff' : (aperto ? colori[i] : '#444'); ctx.lineWidth = sel ? 5 : 2; ctx.strokeRect(x, 150, 84, 190);
    ctx.fillStyle = aperto ? colori[i] : '#666'; ctx.font = 'bold 15px Arial'; ctx.fillText('Livello ' + (i + 1), c, 180);
    ctx.fillStyle = aperto ? '#ffffff' : '#777'; ctx.font = '11px Arial';
    ctx.fillText(nomi[i][0], c, 203); ctx.fillText(nomi[i][1], c, 217);
    if (!aperto) {
      ctx.font = '34px Arial'; ctx.fillText('\uD83D\uDD12', c, 275);
      ctx.font = '12px Arial'; ctx.fillStyle = '#888'; ctx.fillText('Bloccato', c, 305);
    } else {
      ctx.font = 'bold 11px Arial';
      ctx.fillStyle = fatto ? '#7dff9b' : '#ffe14d';
      ctx.fillText(fatto ? '\u2714 Completato' : 'Da superare', c, 262);
      ctx.fillStyle = '#ffffff'; ctx.font = '11px Arial';
      ctx.fillText('Record: ' + progressi.punti[i], c, 292);
      for (let k = 0; k < 3; k++) disegnaStella(c - 22 + k*22, 320, 10, progressi.stelle[i] & (1 << k));
    }
  }
  ctx.fillStyle = '#ffffff'; ctx.font = '16px Arial';
  ctx.fillText('Frecce = scegli    INVIO (o A) = entra', W/2, 385);
  ctx.fillStyle = '#9aa89a'; ctx.font = '14px Arial';
  ctx.fillText('Punti totali: ' + progressi.punti.reduce((a, b) => a + b, 0), W/2, 415);
  {                                                                    // il traguardo di questa pagina
    ctx.textAlign = 'center'; ctx.font = 'bold 15px Arial';
    const nm = nomeTraguardo(pag).toUpperCase();
    if (paginaFinita(pag)) { ctx.fillStyle = '#ffd23f'; ctx.fillText('\u2605 Traguardo ' + nm + ': ottenuto! \u2605', W/2, 363); }
    else { ctx.fillStyle = '#8a95a0'; ctx.fillText('Traguardo ' + nm + ': finisci tutti e ' + PER_PAGINA + ' i livelli' + ((pag + 1) * PER_PAGINA > NUM_LIVELLI ? ' (altri in arrivo!)' : ''), W/2, 363); }
    ctx.textAlign = 'left';
  }
  if (NUM_PAGINE > 1) {                                                // frecce per scorrere ai livelli nuovi
    ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 14px Arial'; ctx.textAlign = 'center';
    if (pag < NUM_PAGINE - 1) ctx.fillText('\u25bc Altri livelli (freccia gi\u00f9)', W/2, 443);
    ctx.textAlign = 'left';
    if (pag > 0) ctx.fillText('\u25b2 Indietro', SU_RECT.x, 118);
    ctx.fillStyle = '#9aa89a'; ctx.font = '12px Arial'; ctx.textAlign = 'right'; ctx.fillText('Pagina ' + (pag + 1) + ' di ' + NUM_PAGINE, W - 12, 118); ctx.textAlign = 'left';
  }
  if (msg && performance.now() < msgFino) { ctx.fillStyle = '#ffb74d'; ctx.font = 'bold 16px Arial'; ctx.fillText(msg, W/2, 130); }
  ctx.textAlign = 'left';
}

// ---------- Schermata: tastiera o controller? ----------
function disegnaScelta(t) {
  ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 32px Arial';
  ctx.fillText('Come vuoi giocare?', W/2, 110);
  const opzioni = [
    { x: 70,  nome: 'TASTIERA',   righe: ['Frecce = cammina', 'Freccia su = salta', '↓ = abbassati, 0 = lancia'] },
    { x: 340, nome: 'CONTROLLER', righe: ['Levetta = cammina', 'A = salta', 'RT = lancia lo shuriken'] }
  ];
  opzioni.forEach((o, i) => {
    const scelto = i === sceltaIdx;
    ctx.fillStyle = scelto ? '#2d5a2d' : '#222a22'; ctx.fillRect(o.x, 170, 230, 150);
    ctx.strokeStyle = scelto ? '#9bd66b' : '#445544'; ctx.lineWidth = scelto ? 4 : 2; ctx.strokeRect(o.x, 170, 230, 150);
    ctx.fillStyle = scelto ? '#ffffff' : '#9aa89a'; ctx.font = 'bold 22px Arial'; ctx.fillText(o.nome, o.x + 115, 205);
    ctx.font = '16px Arial'; o.righe.forEach((r, k) => ctx.fillText(r, o.x + 115, 245 + k*28));
  });
  // stato del controller
  const gp = controllerTrovato();
  ctx.font = '15px Arial';
  ctx.fillStyle = gp ? '#7dff9b' : '#ffb74d';
  ctx.fillText(gp ? 'Controller collegato \u2714' : 'Controller non trovato: collegalo e premi un suo tasto', W/2, 350);
  ctx.fillStyle = '#fff'; ctx.font = '16px Arial';
  ctx.fillText('Scegli con le frecce (o la croce del controller) e premi INVIO (o A)', W/2, 395);
  ctx.fillStyle = '#9bd66b'; ctx.fillRect(W/2 - 100, 415, 200, 40);
  ctx.fillStyle = '#000'; ctx.font = 'bold 18px Arial'; ctx.fillText('Comincia', W/2, 442);
  ctx.textAlign = 'left';
}


MUSICHE.boss = MUSICA_BOSS;
if (typeof MONDO !== 'undefined') TENUTE.nuovo = MONDO.tenuta;

// ---------- Avvio ----------
const PASSO = 1000 / 60;
const FERMO_COLPO = 60;               // millesimi di secondo di fermo immagine: 0 per toglierlo
let ultimoFrame = 0, tempoAccumulato = PASSO;
function ciclo() {
  const vero = oraVera();
  if (ultimoFrame) tempoAccumulato += Math.min(vero - ultimoFrame, 100);
  ultimoFrame = vero;
  const t = performance.now();
  while (tempoAccumulato > PASSO - 2) { tempoAccumulato -= PASSO; if (!inPausa && vero >= fermoFino) aggiorna(t); }   // 2 ms di tolleranza
  disegna(t);
  if (inPausa) disegnaPausa();
  requestAnimationFrame(ciclo);
}
function disegnaPausa() {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffe14d'; ctx.font = 'bold 44px Arial'; ctx.fillText('PAUSA', W/2, 225);
  ctx.fillStyle = '#fff'; ctx.font = '18px Arial'; ctx.fillText(testoTocco('Premi P per continuare'), W/2, 265); ctx.textAlign = 'left';
}
caricaProgressi();
caricaScenario(0); stato = 'titolo';
avviaMusica(temaMusica(SCENARI[0]));          // la musica del livello suona gi\u00e0 nel titolo
requestAnimationFrame(ciclo);
caricaVestiti();
