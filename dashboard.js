/* Gráfico e indicadores do dashboard — Tarefa 2 (Gabriel Diogo).

   Uso:
     atualizarDashboard({ tempoMs: 1250, x: 0.37, y: -0.13, z: 8.08, distanciaCm: null });

   Campos da amostra:
     tempoMs      tempo da leitura em ms (eixo horizontal do gráfico)
     x, y, z      aceleração em m/s²
     distanciaCm  distância em cm, ou null quando não há leitura
     direcao      (opcional) direção calculada pela integração, ex.: 'Direita' ou 'Esquerda / Frente'
     centro       (opcional) centro calibrado { x, y }; sem ele, a primeira amostra vira o centro
     naBase       (opcional) true / false / null, calculado pela integração
     base         (opcional) texto livre do estado da base (usado pelos dados simulados)
     origem       (opcional) origem das leituras reais, ex.: 'USB'
     simulado     (opcional) true para identificar dados simulados na tela
     cenario      (opcional) nome do trecho, desenhado no gráfico (modo de teste)

   Depende apenas dos IDs do visual (dashboard.html / dashboard.css):
     estado-leituras, sensor-x, sensor-y, sensor-z, sensor-distancia,
     sensor-direcao, sensor-base e grafico-sensor.

   No jogo (index.html), as amostras chegam pelo evento 'voo:leitura'
   publicado pela integração (docs/integracao-dashboard.md). */

(function () {
  'use strict';

  const JANELA_MS = 10000;      // o gráfico guarda e mostra os últimos 10 s
  const AUSENCIA_MS = 1000;     // sem amostra por mais de 1 s → "Sem leituras do sensor"
  const VARIACAO_DESTAQUE = 1;  // m/s² de mudança que faz o cartão piscar

  const CORES = { x: '#5ef5df', y: '#ff6fae', z: '#ffb27a' };
  const SETAS = { direita: '→', esquerda: '←', frente: '↑', tras: '↓', 'trás': '↓', repouso: '●', centro: '●' };
  // Mesma conversão do jogo (index.html → axis): zona morta e curso até o comando máximo.
  const ZONA_MORTA = 0.55, CURSO = 3.8, LIMITE_PAD = 5;
  const RASTRO_MS = 1500;
  const comando = v => Math.sign(v) * Math.min(1, Math.max(0, (Math.abs(v) - ZONA_MORTA) / CURSO));
  const ESTADOS = {
    aguardando: 'Aguardando leituras',
    simulado: 'Dados simulados',
    ativo: 'Dados reais',
    'sem-sensor': 'Sem leituras do sensor',
  };

  const $ = id => document.getElementById(id);
  let amostras = [];
  let ultimaChegada = null;   // performance.now() da última amostra recebida
  let ultimaSimulada = false;
  let estadoAtual = 'aguardando';
  let canvas, ctx, legendaCenarios, desenhoPendente = false;
  let centro = null, origem = '';
  let pad, padCtx, barras = {};
  let marcadores = [];   // eventos da partida (disparo, acerto, dano, resgate) no relógio das leituras
  const MARCAS = {
    disparo: { cor: '#c9a6d6', forma: 'traco' },
    acerto: { cor: '#5ef5df', forma: 'losango' },
    dano: { cor: '#ff5a5a', forma: 'x' },
    resgate: { cor: '#ffb27a', forma: 'x' },
    inicio: { cor: '#fff0cf', forma: 'linha' },
    fim: { cor: '#fff0cf', forma: 'linha' },
  };

  /* ---------- formatação ---------- */

  function formatarNumero(valor) {
    const arredondado = Math.round(valor * 100) / 100 || 0; // evita "−0,00"
    return arredondado.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      .replace('-', '−');
  }

  const valido = v => typeof v === 'number' && Number.isFinite(v);

  function escreverValor(el, texto, unidade) {
    if (!el) return;
    const partes = [document.createTextNode(texto)];
    if (unidade) {
      const span = document.createElement('span');
      span.className = 'unidade';
      span.textContent = unidade;
      partes.push(document.createTextNode(' '), span);
    }
    el.replaceChildren(...partes);
    el.classList.toggle('sem-leitura', !unidade);
  }

  function destacar(el) {
    const cartao = el?.closest('.cartao');
    if (!cartao) return;
    cartao.classList.remove('mudou');
    void cartao.offsetWidth; // reinicia a animação
    cartao.classList.add('mudou');
  }

  function comSeta(texto) {
    // 'Esquerda / Frente' → '← ↑ Esquerda / Frente'
    const setas = String(texto).split('/').map(p => SETAS[p.trim().toLowerCase()]).filter(Boolean);
    return setas.length ? `${setas.join(' ')} ${texto}` : String(texto);
  }

  /* ---------- estado global ---------- */

  function definirEstado(estado) {
    estadoAtual = estado;
    const el = $('estado-leituras');
    if (!el) return;
    el.dataset.estado = estado;
    el.textContent = estado === 'ativo' && origem ? `${ESTADOS.ativo} · ${origem}` : ESTADOS[estado];
  }

  function verificarAusencia(agora = performance.now()) {
    if (ultimaChegada !== null && agora - ultimaChegada > AUSENCIA_MS && estadoAtual !== 'sem-sensor') {
      definirEstado('sem-sensor');
      atualizarComandos();
      agendarDesenho();
    }
  }

  /* ---------- função principal ---------- */

  function atualizarDashboard(amostra) {
    if (!amostra || !valido(amostra.tempoMs)) return;

    const anterior = amostras[amostras.length - 1];
    // Tempo voltou (ex.: ESP32 reiniciou): começa uma janela nova.
    if (anterior && amostra.tempoMs < anterior.tempoMs) amostras = [];

    const nova = {
      tempoMs: amostra.tempoMs,
      x: valido(amostra.x) ? amostra.x : null,
      y: valido(amostra.y) ? amostra.y : null,
      z: valido(amostra.z) ? amostra.z : null,
      distanciaCm: valido(amostra.distanciaCm) ? amostra.distanciaCm : null,
      cenario: amostra.cenario || null,
    };
    amostras.push(nova);
    const inicio = nova.tempoMs - JANELA_MS;
    while (amostras.length && amostras[0].tempoMs < inicio) amostras.shift();

    // Cartões de aceleração.
    for (const eixo of ['x', 'y', 'z']) {
      const el = $(`sensor-${eixo}`);
      const v = nova[eixo];
      escreverValor(el, v === null ? 'Sem leitura' : formatarNumero(v), v === null ? '' : 'm/s²');
      const antes = anterior?.[eixo];
      if (v !== null && valido(antes) && Math.abs(v - antes) >= VARIACAO_DESTAQUE) destacar(el);
    }

    // Distância: null aparece como "Sem leitura".
    const elDist = $('sensor-distancia');
    if (nova.distanciaCm === null) escreverValor(elDist, 'Sem leitura');
    else escreverValor(elDist, nova.distanciaCm.toLocaleString('pt-BR', { maximumFractionDigits: 1 }), 'cm');
    if ((anterior?.distanciaCm ?? null) !== nova.distanciaCm) destacar(elDist);

    // Direção e base vêm da integração (Sara).
    const elDir = $('sensor-direcao');
    if (elDir) {
      const texto = amostra.direcao ? comSeta(amostra.direcao) : '—';
      if (elDir.textContent !== texto) { elDir.textContent = texto; destacar(elDir); }
    }
    const elBase = $('sensor-base');
    if (elBase) {
      const texto = amostra.base ? String(amostra.base)
        : amostra.naBase === true ? 'Na base'
        : amostra.naBase === false ? 'Fora da base'
        : 'Sem leitura';
      if (elBase.textContent !== texto) { elBase.textContent = texto; destacar(elBase); }
    }

    // Centro calibrado: o da integração ou, como no jogo, a primeira amostra.
    if (amostra.centro && valido(amostra.centro.x) && valido(amostra.centro.y)) centro = { ...amostra.centro };
    else if (!centro && nova.x !== null && nova.y !== null) centro = { x: nova.x, y: nova.y };
    nova.cx = centro?.x ?? 0;
    nova.cy = centro?.y ?? 0;

    ultimaChegada = performance.now();
    ultimaSimulada = Boolean(amostra.simulado);
    origem = amostra.origem ? String(amostra.origem) : '';
    definirEstado(ultimaSimulada ? 'simulado' : 'ativo');
    atualizarComandos();
    agendarDesenho();
  }

  /* ---------- gráfico ---------- */

  function prepararCanvas() {
    const alvo = $('grafico-sensor');
    if (!alvo || canvas) return;
    alvo.replaceChildren();
    alvo.classList.add('com-grafico');

    const legenda = document.createElement('div');
    legenda.className = 'legenda';
    for (const eixo of ['x', 'y', 'z']) {
      const item = document.createElement('span');
      item.innerHTML = `<i style="background:${CORES[eixo]}"></i>${eixo.toUpperCase()}`;
      legenda.append(item);
    }
    const unidade = document.createElement('span');
    unidade.className = 'legenda-unidade';
    unidade.textContent = 'm/s² × s';
    legenda.append(unidade);

    canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Aceleração em X, Y e Z nos últimos 10 segundos');
    ctx = canvas.getContext('2d');
    legendaCenarios = document.createElement('div');
    legendaCenarios.className = 'legenda-cenarios';
    legendaCenarios.hidden = true;
    alvo.append(legenda, canvas, legendaCenarios);

    if ('ResizeObserver' in window) new ResizeObserver(agendarDesenho).observe(alvo);
    else addEventListener('resize', agendarDesenho);
  }

  function agendarDesenho() {
    if (desenhoPendente) return;
    desenhoPendente = true;
    requestAnimationFrame(() => { desenhoPendente = false; desenhar(); desenharInclinacao(); });
  }

  function desenhar() {
    prepararCanvas();
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const larg = canvas.clientWidth || 260;
    const alt = canvas.clientHeight || 150;
    if (canvas.width !== Math.round(larg * dpr) || canvas.height !== Math.round(alt * dpr)) {
      canvas.width = Math.round(larg * dpr);
      canvas.height = Math.round(alt * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, larg, alt);

    const m = { esq: 26, dir: 6, topo: 14, base: 16 };
    const w = larg - m.esq - m.dir;
    const h = alt - m.topo - m.base;

    // Janela de tempo: começa em 0 até completar 10 s, depois acompanha a última amostra.
    const ultimo = amostras.length ? amostras[amostras.length - 1].tempoMs : 0;
    const fim = Math.max(ultimo, JANELA_MS);
    const ini = fim - JANELA_MS;

    // Escala vertical: ±12 m/s² (cobre a gravidade), amplia se precisar.
    let lim = 12;
    for (const a of amostras) for (const e of ['x', 'y', 'z']) if (a[e] !== null) lim = Math.max(lim, Math.ceil(Math.abs(a[e]) / 4) * 4);

    const px = t => m.esq + ((t - ini) / JANELA_MS) * w;
    const py = v => m.topo + (1 - (v + lim) / (2 * lim)) * h;

    ctx.font = '9px monospace';
    ctx.textBaseline = 'middle';

    // Grade horizontal.
    const passoV = lim > 12 ? lim / 2 : 6;
    for (let v = -lim; v <= lim + 0.001; v += passoV) {
      const y = Math.round(py(v)) + 0.5;
      ctx.strokeStyle = v === 0 ? '#5a4468' : '#2c2036';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(m.esq, y); ctx.lineTo(m.esq + w, y); ctx.stroke();
      ctx.fillStyle = '#8f76a0';
      ctx.textAlign = 'right';
      ctx.fillText(String(v).replace('-', '−'), m.esq - 4, y);
    }

    // Grade vertical a cada 2 s, rotulada com o tempo da amostra.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let t = Math.ceil(ini / 2000) * 2000; t <= fim; t += 2000) {
      const x = Math.round(px(t)) + 0.5;
      ctx.strokeStyle = '#2c2036';
      ctx.beginPath(); ctx.moveTo(x, m.topo); ctx.lineTo(x, m.topo + h); ctx.stroke();
      ctx.fillStyle = '#8f76a0';
      ctx.fillText(`${t / 1000}s`, Math.min(Math.max(x, m.esq + 8), m.esq + w - 8), m.topo + h + 4);
    }

    // Moldura.
    ctx.strokeStyle = '#4a3656';
    ctx.strokeRect(m.esq + 0.5, m.topo + 0.5, w - 1, h - 1);

    if (!amostras.length) {
      ctx.fillStyle = '#c9a6d6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '11px monospace';
      ctx.fillText('Aguardando leituras', m.esq + w / 2, m.topo + h / 2);
      if (legendaCenarios) legendaCenarios.hidden = true;
      return;
    }

    ctx.save();
    ctx.beginPath(); ctx.rect(m.esq, m.topo, w, h); ctx.clip();

    // Marcas de cenário (modo de teste): mostram onde X e Y mudam.
    // Cada troca de cenário ganha um número; os nomes ficam na legenda abaixo.
    const cenarios = [];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const a of amostras) {
      if (!a.cenario || a.cenario === cenarios[cenarios.length - 1]) continue;
      cenarios.push(a.cenario);
      const x = Math.round(px(a.tempoMs)) + 0.5;
      ctx.strokeStyle = '#6d5580';
      ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(x, m.topo); ctx.lineTo(x, m.topo + h); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#6d5580';
      ctx.fillRect(x - 5, m.topo + 1, 10, 10);
      ctx.fillStyle = '#fff0cf';
      ctx.fillText(String(cenarios.length), x, m.topo + 6.5);
    }
    if (legendaCenarios) {
      legendaCenarios.textContent = cenarios.map((c, i) => `${i + 1} ${c}`).join(' · ');
      legendaCenarios.hidden = !cenarios.length;
    }

    // Curvas. Poucas amostras → também desenha os pontos.
    const comPontos = amostras.length <= 40;
    for (const eixo of ['z', 'x', 'y']) {
      ctx.strokeStyle = CORES[eixo];
      ctx.fillStyle = CORES[eixo];
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      let aberto = false;
      for (const a of amostras) {
        if (a[eixo] === null) { aberto = false; continue; }
        const x = px(a.tempoMs), y = py(a[eixo]);
        if (aberto) ctx.lineTo(x, y); else { ctx.moveTo(x, y); aberto = true; }
      }
      ctx.stroke();
      if (comPontos) for (const a of amostras) {
        if (a[eixo] === null) continue;
        ctx.fillRect(Math.round(px(a.tempoMs)) - 2, Math.round(py(a[eixo])) - 2, 4, 4);
      }
    }
    // Eventos da partida: disparos embaixo, acertos em cima, danos no meio.
    for (const mk of marcadores) {
      if (mk.tempoMs < ini || mk.tempoMs > fim) continue;
      const estilo = MARCAS[mk.tipo];
      const x = Math.round(px(mk.tempoMs));
      ctx.fillStyle = ctx.strokeStyle = estilo.cor;
      ctx.lineWidth = 2;
      if (estilo.forma === 'traco') ctx.fillRect(x - 1, m.topo + h - 7, 2, 6);
      else if (estilo.forma === 'losango') {
        ctx.beginPath();
        ctx.moveTo(x, m.topo + 2); ctx.lineTo(x + 4, m.topo + 6); ctx.lineTo(x, m.topo + 10); ctx.lineTo(x - 4, m.topo + 6);
        ctx.fill();
      } else if (estilo.forma === 'x') {
        const yy = m.topo + h / 2;
        ctx.beginPath();
        ctx.moveTo(x - 4, yy - 4); ctx.lineTo(x + 4, yy + 4); ctx.moveTo(x + 4, yy - 4); ctx.lineTo(x - 4, yy + 4);
        ctx.stroke();
      } else {
        ctx.globalAlpha = 0.5;
        ctx.fillRect(x, m.topo, 1, h);
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();

    // Etiquetas de estado sobre o gráfico.
    const etiqueta = estadoAtual === 'sem-sensor' ? 'SEM LEITURAS' : ultimaSimulada ? 'SIMULADO' : '';
    if (etiqueta) {
      ctx.font = '9px monospace';
      const tw = ctx.measureText(etiqueta).width + 8;
      ctx.fillStyle = estadoAtual === 'sem-sensor' ? '#5a4468' : '#ed4e8c';
      ctx.fillRect(m.esq + w - tw, 0, tw, 12);
      ctx.fillStyle = '#fff0cf';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(etiqueta, m.esq + w - tw / 2, 6.5);
    }
  }

  /* ---------- inclinação e comando do avião ---------- */

  function prepararInclinacao() {
    if (pad) return;
    const painel = $('dashboard');
    const grafico = painel?.querySelector('.grafico');
    if (!painel || !grafico) return;

    const bloco = document.createElement('div');
    bloco.className = 'inclinacao';
    bloco.innerHTML = `
      <div class="pad-moldura">
        <canvas id="grafico-inclinacao" role="img"
          aria-label="Inclinação do controle em relação ao centro calibrado"></canvas>
      </div>
      <div class="comandos">
        <span class="rotulo">Comando do avião</span>
        <div class="comando">
          <span class="comando-nome">Lateral</span>
          <div class="barra" id="comando-lateral"><i></i></div>
          <span class="comando-valor" id="comando-lateral-valor">—</span>
        </div>
        <div class="comando">
          <span class="comando-nome">Vertical</span>
          <div class="barra" id="comando-vertical"><i></i></div>
          <span class="comando-valor" id="comando-vertical-valor">—</span>
        </div>
        <div class="taxa">
          <span class="rotulo">Taxa</span>
          <span id="sensor-taxa">— <span class="unidade">leituras/s</span></span>
        </div>
      </div>`;
    painel.insertBefore(bloco, grafico);
    pad = bloco.querySelector('canvas');
    padCtx = pad.getContext('2d');
    for (const nome of ['lateral', 'vertical']) {
      barras[nome] = { barra: $(`comando-${nome}`).firstElementChild, valor: $(`comando-${nome}-valor`) };
    }
  }

  function escreverComando(nome, v, positivo, negativo) {
    const { barra, valor } = barras[nome];
    const pct = Math.round(Math.abs(v) * 100);
    barra.style.left = v < 0 ? `${50 - pct / 2}%` : '50%';
    barra.style.width = `${pct / 2}%`;
    barra.parentElement.classList.toggle('ativa', pct > 0);
    valor.textContent = pct === 0 ? 'centro' : `${v > 0 ? positivo : negativo} ${pct}%`;
  }

  function desenharInclinacao() {
    prepararInclinacao();
    if (!pad) return;

    const dpr = window.devicePixelRatio || 1;
    const lado = pad.clientWidth || 120;
    if (pad.width !== Math.round(lado * dpr)) {
      pad.width = pad.height = Math.round(lado * dpr);
    }
    const g = padCtx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, lado, lado);

    const meio = lado / 2, raio = lado / 2 - 12;
    const escala = v => (Math.max(-LIMITE_PAD, Math.min(LIMITE_PAD, v)) / LIMITE_PAD) * raio;

    // Grade, zona de comando máximo e zona morta.
    g.strokeStyle = '#2c2036';
    g.lineWidth = 1;
    for (let i = -2; i <= 2; i++) {
      const p = Math.round(meio + (i / 2) * raio) + 0.5;
      g.beginPath(); g.moveTo(p, meio - raio); g.lineTo(p, meio + raio); g.stroke();
      g.beginPath(); g.moveTo(meio - raio, p); g.lineTo(meio + raio, p); g.stroke();
    }
    const cheio = escala(ZONA_MORTA + CURSO);
    g.strokeStyle = '#6d5580';
    g.setLineDash([3, 3]);
    g.strokeRect(meio - cheio + 0.5, meio - cheio + 0.5, cheio * 2 - 1, cheio * 2 - 1);
    g.setLineDash([]);
    const morta = escala(ZONA_MORTA);
    g.fillStyle = '#3a2647';
    g.fillRect(meio - morta, meio - morta, morta * 2, morta * 2);

    g.font = '8px monospace';
    g.fillStyle = '#8f76a0';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('FRENTE', meio, 5);
    g.fillText('TRÁS', meio, lado - 5);
    g.save(); g.translate(5, meio); g.rotate(-Math.PI / 2); g.fillText('ESQ', 0, 0); g.restore();
    g.save(); g.translate(lado - 5, meio); g.rotate(Math.PI / 2); g.fillText('DIR', 0, 0); g.restore();

    const ultima = amostras[amostras.length - 1];
    const temXY = a => a && a.x !== null && a.y !== null;
    if (!temXY(ultima)) return;

    // Y para a direita, X diminuindo para a frente (para cima) — igual ao jogo.
    const ponto = a => [meio + escala(a.y - a.cy), meio + escala(a.x - a.cx)];
    const ausente = estadoAtual === 'sem-sensor';

    // Rastro dos últimos 1,5 s.
    const rastro = amostras.filter(a => temXY(a) && a.tempoMs >= ultima.tempoMs - RASTRO_MS);
    g.lineWidth = 2;
    for (let i = 1; i < rastro.length; i++) {
      const [x0, y0] = ponto(rastro[i - 1]), [x1, y1] = ponto(rastro[i]);
      g.strokeStyle = `rgba(94, 245, 223, ${(i / rastro.length) * 0.6})`;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }

    const [px, py] = ponto(ultima);
    g.strokeStyle = ausente ? '#6d5580' : 'rgba(94, 245, 223, .45)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(Math.round(px) + 0.5, meio - raio); g.lineTo(Math.round(px) + 0.5, meio + raio); g.stroke();
    g.beginPath(); g.moveTo(meio - raio, Math.round(py) + 0.5); g.lineTo(meio + raio, Math.round(py) + 0.5); g.stroke();
    g.fillStyle = ausente ? '#8f76a0' : '#fff0cf';
    g.fillRect(Math.round(px) - 4, Math.round(py) - 4, 8, 8);
    g.fillStyle = ausente ? '#5a4468' : '#5ef5df';
    g.fillRect(Math.round(px) - 2, Math.round(py) - 2, 4, 4);
  }

  // Barras de comando e taxa: texto do DOM, atualizado na hora (sem esperar o próximo quadro).
  function atualizarComandos() {
    prepararInclinacao();
    if (!pad) return;
    const ultima = amostras[amostras.length - 1];
    if (!ultima || ultima.x === null || ultima.y === null) {
      for (const nome in barras) {
        barras[nome].barra.style.width = '0';
        barras[nome].barra.parentElement.classList.remove('ativa');
        barras[nome].valor.textContent = '—';
      }
      escreverValor($('sensor-taxa'), '—', 'leituras/s');
      return;
    }
    escreverComando('lateral', comando(ultima.y - ultima.cy), 'Dir', 'Esq');
    escreverComando('vertical', comando(ultima.x - ultima.cx), 'Trás', 'Frente');
    // Taxa: amostras recebidas no último segundo do relógio das leituras.
    const taxa = estadoAtual === 'sem-sensor' ? 0 : amostras.filter(a => a.tempoMs > ultima.tempoMs - 1000).length;
    escreverValor($('sensor-taxa'), String(taxa), 'leituras/s');
  }

  /* ---------- utilidades para testes e integração ---------- */

  function limparDashboard() {
    amostras = [];
    ultimaChegada = null;
    ultimaSimulada = false;
    centro = null;
    origem = '';
    marcadores = [];
    for (const eixo of ['x', 'y', 'z']) escreverValor($(`sensor-${eixo}`), '—');
    escreverValor($('sensor-distancia'), 'Sem leitura');
    if ($('sensor-direcao')) $('sensor-direcao').textContent = '—';
    if ($('sensor-base')) $('sensor-base').textContent = 'Sem leitura';
    definirEstado('aguardando');
    atualizarComandos();
    agendarDesenho();
  }

  window.atualizarDashboard = atualizarDashboard;
  window.Dashboard = {
    atualizar: atualizarDashboard,
    limpar: limparDashboard,
    verificarAusencia,
    amostrasNaJanela: () => amostras.map(a => ({ ...a })),
    comando,
    estado: () => estadoAtual,
    JANELA_MS,
    AUSENCIA_MS,
  };

  // Integração: o jogo publica cada leitura do controle neste evento.
  window.addEventListener('voo:leitura', evento => atualizarDashboard(evento.detail));

  // Eventos da partida viram marcas no gráfico (mesmo relógio das leituras).
  window.addEventListener('voo:partida', ({ detail }) => {
    if (!detail || !MARCAS[detail.tipo] || !valido(detail.tempoMs)) return;
    marcadores.push({ tipo: detail.tipo, tempoMs: detail.tempoMs });
    const limite = detail.tempoMs - JANELA_MS;
    marcadores = marcadores.filter(mk => mk.tempoMs >= limite);
    agendarDesenho();
  });

  function iniciar() {
    // Não apaga amostras que já tenham chegado antes do DOM ficar pronto.
    if (!amostras.length) limparDashboard();
    setInterval(verificarAusencia, 100);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
