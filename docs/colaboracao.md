# Voo no Cânion

Projeto de Sistemas Ubíquos com ESP32-S3, MPU-6050 e botão físico. A versão inicial usa USB e ainda contém a missão de escolta. A próxima versão da partida será definida pela Sara.

## Como testar

Abra `index.html` no Chrome ou Edge. Clique em **Jogar / Reiniciar**. As setas movem o avião e Espaço dispara.

Para usar o ESP32 com o firmware de bancada, feche o Monitor Serial, apoie o controle deitado e clique em **Conectar por USB**. Após registrar o centro, inicie a partida.

## Divisão

- Sara: montagem, jogo e integração das leituras reais.
- Pessoa 2: estrutura e visual do dashboard.
- Pessoa 3: gráfico e interpretação das leituras.
- Pessoa 4: testes e evidências.

Cada pessoa trabalha em uma branch e abre um pull request. O jogo lê a USB uma vez e encaminha as amostras ao dashboard. Para desenvolver sem hardware, use amostras simuladas identificadas na tela.

Formato sugerido da amostra: `{ tempoMs: 1250, x: 0.37, y: -0.13, z: 8.08, distanciaCm: null }`. Os eixos são medidos em m/s². A distância fica indisponível enquanto o HC-SR04 não estiver integrado.
