/* Partida no dashboard — Tarefa 2 (Gabriel Diogo).

   Mostra a partida ao vivo e guarda um resumo da última partida, com linha do
   tempo, para apresentar depois de jogar.

   Escuta dois eventos publicados pelo jogo (index.html):
     'voo:partida'  { tipo, tempoMs, modo, fase, tempoJogoS, pontos, acertos, disparos,
                      vidas, resgate, aviao: { x, y }, resultado? }
                    tipo: 'inicio' | 'quadro' | 'disparo' | 'acerto' | 'dano' | 'resgate' | 'fim'
     'voo:leitura'  amostra do controle (a mesma usada pelo gráfico de sensores)

   Depende de dashboard.js (usa Dashboard.comando para a conversão do jogo). */

(function () {
  'use strict';

  const DURACAO_S = 45;
  const MODOS = { escolta: 'Escolta', arcade: 'Arcade' };
  const FASES = { pronta: 'Pronta', jogando: 'Em voo', fim: 'Encerrada' };
  const TEXTO_EVENTO = {
    inicio: d => `Decolagem · ${MODOS[d.modo] || d.modo}`,
    acerto: () => 'Drone derrubado · +100',
    dano: d => `Avião atingido · ${d.vidas} ${d.vidas === 1 ? 'vida' : 'vidas'}`,
    resgate: d => `Resgate atingido · ${d.resgate}/3`,
    fim: d => d.resultado || 'Fim da partida',
  };
  const CORES = { aviao: '#ffb27a', controle: '#ff6fae', acerto: '#5ef5df', dano: '#ff5a5a', resgate: '#ffb27a', disparo: '#c9a6d6' };

  const $ = id => document.getElementById(id);
  let partida = null;      // partida em andamento ou última encerrada
  let el = {};
  let linhaTempo, ltCtx, desenhoPendente = false;

  /* ---------- montagem do HTML ---------- */

  function montar() {
    const painel = $('dashboard');
    if (!painel || $('partida')) return;

    const bloco = document.createElement('div');
    bloco.className = 'partida';
    bloco.id = 'partida';
    bloco.dataset.fase = 'pronta';
    bloco.innerHTML = `
      <div class="partida-topo">
        <span class="rotulo">Partida</span>
        <span class="partida-modo" id="partida-modo">—</span>
        <span class="partida-fase" id="partida-fase">Pronta</span>
      </div>
      <div class="partida-numeros">
        <div><span class="rotulo">Tempo</span><b id="partida-tempo">45 s</b></div>
        <div><span class="rotulo">Pontos</span><b id="partida-pontos">0</b></div>
        <div><span class="rotulo">Vidas</span><b id="partida-vidas" class="icones">■■■</b></div>
        <div id="partida-resgate-caixa"><span class="rotulo">Resgate</span><b id="partida-resgate" class="icones">■■■</b></div>
      </div>
      <div class="partida-tempo-barra"><i id="partida-progresso"></i></div>
      <div class="partida-linha">
        <span>Disparos <b id="partida-disparos">0</b></span>
        <span>Acertos <b id="partida-acertos">0</b></span>
        <span>Precisão <b id="partida-precisao">—</b></span>
      </div>
      <ol class="partida-eventos" id="partida-eventos" aria-live="polite">
        <li class="vazio">Clique em Jogar / Reiniciar para começar.</li>
      </ol>`;
    const cartoes = painel.querySelector('.cartoes');
    painel.insertBefore(bloco, cartoes);

    const resumo = document.createElement('div');
    resumo.className = 'resumo';
    resumo.id = 'resumo-partida';
    resumo.hidden = true;
    resumo.innerHTML = `
      <div class="resumo-topo">
        <h3 id="resumo-titulo">Partida em andamento</h3>
        <span class="resumo-resultado" id="resumo-resultado"></span>
      </div>
      <div class="resumo-numeros">
        <div><span class="rotulo">Duração</span><b id="resumo-duracao">—</b></div>
        <div><span class="rotulo">Pontos</span><b id="resumo-pontos">—</b></div>
        <div><span class="rotulo">Precisão</span><b id="resumo-precisao">—</b></div>
        <div><span class="rotulo">Danos</span><b id="resumo-danos">—</b></div>
      </div>
      <div class="resumo-controle" id="resumo-controle"></div>
      <div class="resumo-legenda">
        <span><i style="background:${CORES.aviao}"></i>Posição do avião</span>
        <span><i style="background:${CORES.controle}"></i>Comando do controle</span>
        <span><em style="color:${CORES.acerto}">◆</em>Acerto</span>
        <span><em style="color:${CORES.dano}">✕</em>Dano</span>
      </div>
      <canvas id="resumo-linha-tempo" role="img"
        aria-label="Linha do tempo da partida: posição do avião, comando do controle e eventos"></canvas>`;
    painel.append(resumo);

    for (const id of ['partida-modo', 'partida-fase', 'partida-tempo', 'partida-pontos', 'partida-vidas',
      'partida-resgate', 'partida-resgate-caixa', 'partida-progresso', 'partida-disparos', 'partida-acertos',
      'partida-precisao', 'partida-eventos', 'resumo-titulo', 'resumo-resultado', 'resumo-duracao',
      'resumo-pontos', 'resumo-precisao', 'resumo-danos', 'resumo-controle']) el[id] = $(id);
    el.bloco = bloco;
    el.resumo = resumo;
    linhaTempo = $('resumo-linha-tempo');
    ltCtx = linhaTempo.getContext('2d');
    if ('ResizeObserver' in window) new ResizeObserver(agendarDesenho).observe(resumo);
  }

  /* ---------- estado da partida ---------- */

  function novaPartida(d) {
    return {
      modo: d.modo, inicioMs: d.tempoMs, ultimo: d, fase: 'jogando',
      danos: 0, resgatesPerdidos: 0, resultado: null, duracaoS: 0,
      eventos: [],        // { t, tipo, texto }
      posicoes: [],       // { t, v } posição lateral do avião, −1 (esq) a 1 (dir)
      leituras: [],       // { t, v } comando lateral do controle, −1 a 1
    };
  }

  const segundos = (p, tempoMs) => Math.max(0, (tempoMs - p.inicioMs) / 1000);
  const formatarS = s => `${s.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s`;
  const icones = (n, total = 3) => '■'.repeat(Math.max(0, n)) + '□'.repeat(Math.max(0, total - n));
  const precisao = d => (d.disparos ? `${Math.round((d.acertos / d.disparos) * 100)}%` : '—');

  function receberPartida(d) {
    if (!d || !d.tipo) return;
    montar();
    if (!el.bloco) return;

    if (d.tipo === 'inicio' || !partida) partida = novaPartida(d);
    const p = partida;
    p.ultimo = d;
    const t = segundos(p, d.tempoMs);

    if (d.aviao && Number.isFinite(d.aviao.x)) p.posicoes.push({ t, v: Math.max(-1, Math.min(1, (d.aviao.x - 160) / 150)) });
    if (d.tipo === 'dano') p.danos++;
    if (d.tipo === 'resgate') p.resgatesPerdidos++;
    if (d.tipo !== 'quadro') p.eventos.push({ t, tipo: d.tipo, texto: TEXTO_EVENTO[d.tipo]?.(d) || '' });
    if (d.tipo === 'fim') {
      p.fase = 'fim';
      p.resultado = d.resultado || 'Fim da partida';
      p.duracaoS = Number.isFinite(d.tempoJogoS) ? d.tempoJogoS : t;
    } else {
      p.duracaoS = Number.isFinite(d.tempoJogoS) ? d.tempoJogoS : t;
    }

    renderizar();
  }

  function receberLeitura(a) {
    const p = partida;
    if (!p || p.fase !== 'jogando' || !a || !Number.isFinite(a.y) || !Number.isFinite(a.tempoMs)) return;
    if (a.tempoMs < p.inicioMs) return;
    const cy = a.centro && Number.isFinite(a.centro.y) ? a.centro.y : (p.centroY ??= a.y);
    p.leituras.push({ t: segundos(p, a.tempoMs), v: window.Dashboard ? Dashboard.comando(a.y - cy) : 0, origem: a.origem, simulado: a.simulado });
    agendarDesenho();
  }

  /* ---------- tela ---------- */

  function renderizar() {
    const p = partida;
    if (!p) return;
    const d = p.ultimo;

    el.bloco.dataset.fase = p.fase;
    el['partida-modo'].textContent = MODOS[d.modo] || d.modo || '—';
    el['partida-fase'].textContent = p.fase === 'fim' ? p.resultado : FASES.jogando;

    const restante = Math.max(0, Math.ceil(DURACAO_S - (d.tempoJogoS || 0)));
    el['partida-tempo'].textContent = `${restante} s`;
    el['partida-progresso'].style.width = `${Math.min(100, ((d.tempoJogoS || 0) / DURACAO_S) * 100)}%`;
    el['partida-pontos'].textContent = String(d.pontos ?? 0);
    el['partida-vidas'].textContent = icones(d.vidas ?? 0);
    el['partida-resgate-caixa'].hidden = d.resgate === null || d.resgate === undefined;
    el['partida-resgate'].textContent = icones(d.resgate ?? 0);
    el['partida-disparos'].textContent = String(d.disparos ?? 0);
    el['partida-acertos'].textContent = String(d.acertos ?? 0);
    el['partida-precisao'].textContent = precisao(d);

    // Últimos acontecimentos (os disparos ficam só na contagem e no gráfico).
    const recentes = p.eventos.filter(e => e.tipo !== 'disparo').slice(-4).reverse();
    el['partida-eventos'].replaceChildren(...recentes.map(e => {
      const li = document.createElement('li');
      li.dataset.tipo = e.tipo;
      const tempo = document.createElement('span');
      tempo.className = 'evento-tempo';
      tempo.textContent = formatarS(Math.round(e.t * 10) / 10);
      li.append(tempo, document.createTextNode(` ${e.texto}`));
      return li;
    }));

    // Resumo: aparece desde a decolagem e fica na tela depois do fim.
    el.resumo.hidden = false;
    el['resumo-titulo'].textContent = p.fase === 'fim' ? 'Resumo da última partida' : 'Partida em andamento';
    el['resumo-resultado'].textContent = p.fase === 'fim' ? p.resultado : '';
    el['resumo-resultado'].dataset.resultado = /concluída|esgotado/i.test(p.resultado || '') ? 'vitoria' : 'derrota';
    el['resumo-duracao'].textContent = formatarS(Math.round(p.duracaoS * 10) / 10);
    el['resumo-pontos'].textContent = String(d.pontos ?? 0);
    comNota(el['resumo-precisao'], precisao(d), d.disparos ? `${d.acertos} de ${d.disparos}` : 'sem disparos');
    comNota(el['resumo-danos'], String(p.danos), d.resgate === null || d.resgate === undefined
      ? 'no avião' : `resgate ${p.resgatesPerdidos}`);
    el['resumo-controle'].textContent = resumoControle(p);
    agendarDesenho();
  }

  function comNota(alvo, valor, nota) {
    const small = document.createElement('small');
    small.textContent = nota;
    alvo.replaceChildren(document.createTextNode(valor), small);
  }

  function resumoControle(p) {
    if (!p.leituras.length) return 'Jogada no teclado · sem leituras do controle nesta partida.';
    const n = p.leituras.length;
    const esq = p.leituras.filter(l => l.v < 0).length, dir = p.leituras.filter(l => l.v > 0).length;
    const pct = k => `${Math.round((k / n) * 100)}%`;
    const pico = Math.max(...p.leituras.map(l => Math.abs(l.v)));
    const origem = p.leituras.some(l => l.simulado) ? 'Controle simulado' : `Controle ${p.leituras[n - 1].origem || ''}`.trim();
    return `${origem} · ${n} ${n === 1 ? 'leitura' : 'leituras'} · virando ← ${pct(esq)} · centro ${pct(n - esq - dir)} · → ${pct(dir)} · pico ${Math.round(pico * 100)}%`;
  }

  /* ---------- linha do tempo ---------- */

  function agendarDesenho() {
    if (desenhoPendente) return;
    desenhoPendente = true;
    requestAnimationFrame(() => { desenhoPendente = false; desenharLinhaTempo(); });
  }

  function desenharLinhaTempo() {
    const p = partida;
    if (!p || !linhaTempo) return;
    el['resumo-controle'].textContent = resumoControle(p);

    const dpr = window.devicePixelRatio || 1;
    const larg = linhaTempo.clientWidth || 300, alt = linhaTempo.clientHeight || 120;
    if (linhaTempo.width !== Math.round(larg * dpr) || linhaTempo.height !== Math.round(alt * dpr)) {
      linhaTempo.width = Math.round(larg * dpr);
      linhaTempo.height = Math.round(alt * dpr);
    }
    const g = ltCtx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, larg, alt);

    const m = { esq: 26, dir: 6, topo: 12, base: 16 };
    const w = larg - m.esq - m.dir, h = alt - m.topo - m.base;
    // Durante o voo mostra os 45 s; depois do fim, aproxima na duração real.
    const total = p.fase === 'fim' ? Math.max(10, Math.ceil(p.duracaoS / 5) * 5) : Math.max(DURACAO_S, p.duracaoS);
    const px = t => m.esq + (t / total) * w;
    const py = v => m.topo + (1 - (v + 1) / 2) * h;

    // Grade: a cada 5 s e as faixas Esq / Centro / Dir.
    g.font = '9px monospace';
    g.lineWidth = 1;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    for (let t = 0; t <= total; t += 5) {
      const x = Math.round(px(t)) + 0.5;
      g.strokeStyle = '#2c2036';
      g.beginPath(); g.moveTo(x, m.topo); g.lineTo(x, m.topo + h); g.stroke();
      if (t % (total > 20 ? 15 : 5) === 0) { g.fillStyle = '#8f76a0'; g.fillText(`${t}s`, Math.min(Math.max(x, m.esq + 8), m.esq + w - 8), m.topo + h + 4); }
    }
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    for (const [v, nome] of [[1, 'DIR'], [0, '0'], [-1, 'ESQ']]) {
      const y = Math.round(py(v)) + 0.5;
      g.strokeStyle = v === 0 ? '#5a4468' : '#2c2036';
      g.beginPath(); g.moveTo(m.esq, y); g.lineTo(m.esq + w, y); g.stroke();
      g.fillStyle = '#8f76a0';
      g.fillText(nome, m.esq - 3, Math.min(Math.max(y, m.topo + 4), m.topo + h - 4));
    }
    g.strokeStyle = '#4a3656';
    g.strokeRect(m.esq + 0.5, m.topo + 0.5, w - 1, h - 1);

    // Tempo já jogado (fundo levemente mais claro).
    g.fillStyle = 'rgba(94, 245, 223, .05)';
    g.fillRect(m.esq, m.topo, px(p.duracaoS) - m.esq, h);

    const linha = (pontos, cor, largura) => {
      if (pontos.length < 2) return;
      g.strokeStyle = cor;
      g.lineWidth = largura;
      g.lineJoin = 'round';
      g.beginPath();
      pontos.forEach((pt, i) => (i ? g.lineTo(px(pt.t), py(pt.v)) : g.moveTo(px(pt.t), py(pt.v))));
      g.stroke();
    };
    linha(p.leituras, 'rgba(255, 111, 174, .85)', 1.5);
    linha(p.posicoes, CORES.aviao, 2);

    // Eventos.
    for (const e of p.eventos) {
      const x = Math.round(px(e.t));
      if (e.tipo === 'disparo') { g.fillStyle = CORES.disparo; g.fillRect(x - 1, m.topo + h - 6, 2, 5); }
      else if (e.tipo === 'acerto') {
        g.fillStyle = CORES.acerto;
        g.beginPath(); g.moveTo(x, m.topo + 1); g.lineTo(x + 4, m.topo + 5); g.lineTo(x, m.topo + 9); g.lineTo(x - 4, m.topo + 5); g.fill();
      } else if (e.tipo === 'dano' || e.tipo === 'resgate') {
        const y = m.topo + h / 2;
        g.strokeStyle = e.tipo === 'dano' ? CORES.dano : CORES.resgate;
        g.lineWidth = 2;
        g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke();
      } else if (e.tipo === 'fim') {
        g.fillStyle = '#fff0cf';
        g.fillRect(x, m.topo, 1, h);
      }
    }
  }

  /* ---------- ligação ---------- */

  window.addEventListener('voo:partida', ({ detail }) => receberPartida(detail));
  window.addEventListener('voo:leitura', ({ detail }) => receberLeitura(detail));
  window.DashboardPartida = {
    partida: () => partida && JSON.parse(JSON.stringify(partida)),
    limpar() {
      partida = null;
      if (!el.bloco) return;
      el.bloco.dataset.fase = 'pronta';
      el['partida-fase'].textContent = FASES.pronta;
      el['partida-modo'].textContent = '—';
      el.resumo.hidden = true;
    },
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar);
  else montar();
})();
