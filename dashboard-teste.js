/* Modo de teste do dashboard — Tarefa 2 (Gabriel Diogo).
   Apenas para a prévia (dashboard.html). TODOS os dados daqui são SIMULADOS
   e chegam ao painel com `simulado: true`. Na integração, este arquivo não entra. */

(function () {
  'use strict';

  // Sequência do guia (docs/tarefas/dashboard-grafico.md).
  const SEQUENCIA = [
    { tempoMs: 0,    x: 0.37,  y: -0.13, z: 8.08, distanciaCm: null, cenario: 'Repouso', direcao: 'Repouso' },
    { tempoMs: 1000, x: 3.90,  y: 6.63,  z: 4.75, distanciaCm: null, cenario: 'Direita', direcao: 'Direita' },
    { tempoMs: 2000, x: -4.90, y: 0.25,  z: 6.45, distanciaCm: null, cenario: 'Frente',  direcao: 'Frente' },
    { tempoMs: 3000, x: 0.37,  y: -0.13, z: 8.08, distanciaCm: 18,   cenario: 'Distância', direcao: 'Repouso', base: 'Na base (simulado)' },
  ];

  const $ = id => document.getElementById(id);
  let envio = null;
  const enviar = a => atualizarDashboard({ ...a, simulado: true });

  function parar(msg = 'Envio parado. Em 1 s o painel mostra “Sem leituras do sensor”.') {
    clearInterval(envio);
    envio = null;
    aviso(msg);
  }

  function aviso(texto) { $('teste-aviso').textContent = texto; }

  /* Reproduz a sequência como um sensor real: uma amostra a cada 100 ms,
     segurando cada cenário por 1 s. Nos instantes da tabela os valores são exatos. */
  function reproduzirSequencia() {
    parar('');
    Dashboard.limpar();
    let t = 0;
    aviso('Reproduzindo: repouso → direita → frente → distância simulada…');
    envio = setInterval(() => {
      const base = SEQUENCIA[Math.min(3, Math.floor(t / 1000))];
      const exato = t % 1000 === 0;
      const ruido = () => (exato ? 0 : (Math.random() - 0.5) * 0.12);
      enviar({ ...base, tempoMs: t, x: base.x + ruido(), y: base.y + ruido(), z: base.z + ruido() });
      t += 100;
      if (t >= 4000) parar('Sequência concluída. Aguarde 1 s: o estado muda para “Sem leituras do sensor”.');
    }, 100);
  }

  function enviar12000() {
    parar('');
    if (!Dashboard.amostrasNaJanela().length) SEQUENCIA.forEach(enviar);
    enviar({ tempoMs: 12000, x: 0.37, y: -0.13, z: 8.08, distanciaCm: null, cenario: '12 s', direcao: 'Repouso' });
    const tempos = Dashboard.amostrasNaJanela().map(a => a.tempoMs);
    aviso(`Na janela: ${tempos.join(', ')} ms. As anteriores a 2000 ms saíram.`);
  }

  const CENTRO = { x: 0.37, y: -0.13 };
  const publicar = detail => window.dispatchEvent(new CustomEvent('voo:leitura', { detail: { ...detail, simulado: true } }));

  /* Pilotagem simulada contínua (amostra a cada 50 ms, como o jogo pede ao ESP32).
     Passa pelo mesmo evento 'voo:leitura' que o jogo usa na integração. */
  function simulacaoContinua() {
    parar('');
    Dashboard.limpar();
    const t0 = performance.now();
    aviso('Simulação contínua em andamento (dados simulados).');
    envio = setInterval(() => {
      const t = performance.now() - t0;
      const s = t / 1000;
      const y = 6.5 * Math.sin(s * 0.9) + (Math.random() - 0.5) * 0.3;
      const x = -4.5 * Math.max(0, Math.sin(s * 0.45 + 1)) + (Math.random() - 0.5) * 0.3;
      const z = Math.sqrt(Math.max(0, 9.81 ** 2 - x * x - y * y)) * 0.85;
      const lado = y - CENTRO.y > 0.55 ? 'Direita' : y - CENTRO.y < -0.55 ? 'Esquerda' : '';
      const frente = x - CENTRO.x < -0.55 ? 'Frente' : x - CENTRO.x > 0.55 ? 'Trás' : '';
      const direcao = [lado, frente].filter(Boolean).join(' / ') || 'Centro';
      const naBase = Math.sin(s * 0.3) > 0.4;
      publicar({
        tempoMs: Math.round(t), x, y, z, centro: CENTRO,
        distanciaCm: naBase ? 17 + Math.random() * 2 : null,
        direcao,
        base: naBase ? 'Na base (simulado)' : undefined,
      });
    }, 50);
  }

  /* Partida simulada de 20 s: o mesmo que o jogo publica (voo:partida) + leituras do controle.
     Termina em "Fim de jogo" após três danos. */
  function simularPartida() {
    parar('');
    Dashboard.limpar();
    const t0 = performance.now();
    const estado = { modo: 'escolta', fase: 'playing', pontos: 0, acertos: 0, disparos: 0, vidas: 3, resgate: 3 };
    const danos = [7.5, 13, 19.2], acertos = [2.4, 4.1, 6.8, 9.9, 11.6, 15.3, 17.8];
    let proximoDisparo = 1, proximoQuadro = 0;
    const partida = (tipo, s, extra = {}) => window.dispatchEvent(new CustomEvent('voo:partida', {
      detail: { tipo, tempoMs: t0 + s * 1000, tempoJogoS: s, ...estado, aviao: { x: 160 + 120 * Math.sin(s * 0.8), y: 148 }, simulado: true, ...extra },
    }));
    partida('inicio', 0);
    aviso('Partida simulada em andamento (dados simulados).');
    envio = setInterval(() => {
      const s = (performance.now() - t0) / 1000;
      const y = CENTRO.y + 5.2 * Math.sin(s * 0.8) + (Math.random() - 0.5) * 0.3;
      const x = CENTRO.x - 1.5 * Math.max(0, Math.sin(s * 0.5)) + (Math.random() - 0.5) * 0.3;
      const lado = y - CENTRO.y > 0.55 ? 'Direita' : y - CENTRO.y < -0.55 ? 'Esquerda' : '';
      publicar({ tempoMs: performance.now(), x, y, z: 7.8, centro: CENTRO, direcao: lado || 'Centro', distanciaCm: null, naBase: null });
      if (s >= proximoQuadro) { proximoQuadro = s + 0.25; partida('quadro', s); }
      if (s >= proximoDisparo) { proximoDisparo = s + 0.8 + Math.random() * 0.8; estado.disparos++; partida('disparo', s); }
      if (acertos.length && s >= acertos[0]) { acertos.shift(); estado.acertos++; estado.pontos += 100; partida('acerto', s); }
      if (danos.length && s >= danos[0]) { danos.shift(); estado.vidas--; partida('dano', s); }
      if (estado.vidas <= 0) {
        estado.fase = 'done';
        partida('fim', s, { resultado: 'Fim de jogo' });
        parar('Partida simulada encerrada. O resumo fica no painel para apresentar.');
      }
    }, 50);
  }

  /* ---------- testes de aceitação ---------- */

  const texto = id => $(id).textContent.replace(/\s+/g, ' ').trim();
  const esperar = ms => new Promise(r => setTimeout(r, ms));

  async function rodarTestes() {
    parar('Rodando testes de aceitação…');
    const lista = $('teste-resultados');
    lista.replaceChildren();
    let ok = 0, total = 0;
    const checar = (nome, cond, detalhe = '') => {
      total++; if (cond) ok++;
      const li = document.createElement('li');
      li.className = cond ? 'passou' : 'falhou';
      li.textContent = `${cond ? 'Passou' : 'Falhou'} · ${nome}${detalhe ? ` (${detalhe})` : ''}`;
      lista.append(li);
    };

    // 1. Sequência: onde X e Y mudam.
    Dashboard.limpar();
    enviar(SEQUENCIA[0]);
    checar('Repouso: X = 0,37 · Y = −0,13 · Z = 8,08', texto('sensor-x') === '0,37 m/s²' && texto('sensor-y') === '−0,13 m/s²' && texto('sensor-z') === '8,08 m/s²', `${texto('sensor-x')} | ${texto('sensor-y')}`);
    checar('Distância null mostra “Sem leitura”', texto('sensor-distancia') === 'Sem leitura');
    checar('Estado mostra “Dados simulados”', texto('estado-leituras') === 'Dados simulados');
    enviar(SEQUENCIA[1]);
    checar('Direita: Y aumenta (6,63)', texto('sensor-y') === '6,63 m/s²', texto('sensor-y'));
    enviar(SEQUENCIA[2]);
    checar('Frente: X diminui (−4,90)', texto('sensor-x') === '−4,90 m/s²', texto('sensor-x'));
    enviar(SEQUENCIA[3]);
    checar('Distância simulada: 18 cm', texto('sensor-distancia') === '18 cm', texto('sensor-distancia'));

    // 2. Janela de 10 s.
    enviar({ tempoMs: 12000, x: 0.37, y: -0.13, z: 8.08, distanciaCm: null });
    const tempos = Dashboard.amostrasNaJanela().map(a => a.tempoMs);
    checar('Amostra em 12000 ms remove as anteriores a 2000 ms', tempos.every(t => t >= 2000) && tempos.join() === '2000,3000,12000', `janela: ${tempos.join(', ')}`);

    // 3. Ausência de leituras com o relógio rodando.
    await esperar(500);
    checar('Após 0,5 s sem amostras ainda não acusa ausência', Dashboard.estado() !== 'sem-sensor');
    await esperar(700);
    checar('Após 1 s sem amostras mostra “Sem leituras do sensor”', texto('estado-leituras') === 'Sem leituras do sensor', texto('estado-leituras'));

    // 4. Contrato da integração: evento 'voo:leitura' (docs/integracao-dashboard.md).
    Dashboard.limpar();
    publicar({ tempoMs: 1250, x: 0.37, y: 3.70, z: 8.08, centro: CENTRO, direcao: 'Direita', distanciaCm: null, naBase: null, origem: 'USB' });
    checar('Evento voo:leitura atualiza Y e a direção', texto('sensor-y') === '3,70 m/s²' && texto('sensor-direcao') === '→ Direita', `${texto('sensor-y')} | ${texto('sensor-direcao')}`);
    // (3,70 − (−0,13) − 0,55) / 3,8 ≈ 86 %
    checar('Comando lateral segue a conversão do jogo (Dir 86%)', texto('comando-lateral-valor') === 'Dir 86%', texto('comando-lateral-valor'));

    // 5. Partida: eventos do jogo (voo:partida) e resumo da última partida.
    Dashboard.limpar();
    const t0 = performance.now();
    const base = { modo: 'escolta', pontos: 0, acertos: 0, disparos: 0, vidas: 3, resgate: 3, aviao: { x: 160, y: 148 } };
    const jogo = (tipo, s, extra) => window.dispatchEvent(new CustomEvent('voo:partida', { detail: { ...base, tipo, tempoMs: t0 + s * 1000, tempoJogoS: s, ...extra } }));
    jogo('inicio', 0);
    checar('Início da partida mostra “Em voo” e 45 s', texto('partida-fase') === 'Em voo' && texto('partida-tempo') === '45 s', `${texto('partida-fase')} | ${texto('partida-tempo')}`);
    publicar({ tempoMs: t0 + 500, x: 0.37, y: 3.70, z: 8.08, centro: CENTRO, direcao: 'Direita', distanciaCm: null, naBase: null });
    jogo('disparo', 1, { disparos: 1 });
    jogo('disparo', 2, { disparos: 2 });
    jogo('acerto', 2.5, { disparos: 2, acertos: 1, pontos: 100 });
    checar('Acerto soma 100 pontos e precisão 50%', texto('partida-pontos') === '100' && texto('partida-precisao') === '50%', `${texto('partida-pontos')} | ${texto('partida-precisao')}`);
    jogo('dano', 3, { disparos: 2, acertos: 1, pontos: 100, vidas: 2 });
    checar('Dano tira uma vida (■■□)', texto('partida-vidas') === '■■□', texto('partida-vidas'));
    jogo('fim', 30, { disparos: 2, acertos: 1, pontos: 100, vidas: 0, resultado: 'Fim de jogo' });
    checar('Fim mostra o resumo da última partida', texto('resumo-titulo') === 'Resumo da última partida' && texto('resumo-resultado') === 'Fim de jogo' && !$('resumo-partida').hidden, `${texto('resumo-titulo')} | ${texto('resumo-resultado')}`);
    checar('Resumo guarda o controle usado na partida', texto('resumo-controle').startsWith('Controle simulado · 1 leitura'), texto('resumo-controle'));
    checar('Resumo continua na tela depois do fim', DashboardPartida.partida()?.fase === 'fim' && texto('resumo-pontos') === '100');

    aviso(`${ok} de ${total} verificações passaram.`);
    $('teste-resumo').textContent = `${ok}/${total}`;
    $('teste-resumo').dataset.ok = ok === total;
  }

  $('teste-sequencia').onclick = reproduzirSequencia;
  $('teste-12000').onclick = enviar12000;
  $('teste-continuo').onclick = simulacaoContinua;
  $('teste-partida').onclick = simularPartida;
  $('teste-parar').onclick = () => envio ? parar() : aviso('Nenhum envio em andamento.');
  $('teste-limpar').onclick = () => { parar(''); Dashboard.limpar(); DashboardPartida.limpar(); aviso('Painel limpo. Aguardando leituras.'); };
  $('teste-aceitacao').onclick = rodarTestes;

  window.DashboardTeste = { SEQUENCIA, reproduzirSequencia, rodarTestes };
  if (new URLSearchParams(location.search).has('testes')) addEventListener('load', rodarTestes);
})();
