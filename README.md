# Voo no Cânion

Jogo de avião em pixel art com um controle físico baseado em ESP32-S3. Incline o controle para pilotar e aperte o botão para disparar.

Projeto acadêmico de Sistemas Ubíquos.

## Como jogar

1. Clone ou baixe este repositório.
2. Abra o arquivo [`index.html`](index.html) no Chrome ou Edge.
3. Clique em **Jogar / Reiniciar**.

| Ação | Teclado | Controle físico |
| --- | --- | --- |
| Pilotar | Setas | Inclinar o controle |
| Disparar | Barra de espaço | Botão físico |

O protótipo inclui uma missão de escolta. Para jogar com o controle, use o ESP32 com o firmware de bancada gravado, conecte pela USB e feche o Monitor Serial. Apoie o controle deitado, clique em **Conectar por USB**, selecione a porta do ESP32 e inicie a partida após o registro do centro. Use **Calibrar centro** se precisar refazer a referência.

## Hardware e dados

| Componente | Função | Estado |
| --- | --- | --- |
| ESP32-S3 | Enviar as leituras e os comandos do controle ao jogo | Testado pela USB |
| MPU-6050 | Medir a aceleração nos eixos X, Y e Z para interpretar a inclinação | Testado no jogo |
| Botão físico | Acionar o disparo | Testado no jogo |
| HC-SR04 | Medir a distância até o alvo da base de calibração | Integração pendente |

O painel em desenvolvimento vai mostrar as leituras dos sensores ao lado do jogo. Na montagem testada, inclinar o controle para a direita aumenta Y e vira o avião nessa direção. Essa leitura pode ser acompanhada no gráfico durante a demonstração.

## Tarefas do grupo

| Tarefa | Guia | Acompanhamento |
| --- | --- | --- |
| Visual do dashboard em HTML e CSS | [Guia do visual](docs/tarefas/dashboard-visual.md) | [Tarefa 1](https://github.com/sarathais-tech/voo-no-canion/issues/1) · Victor |
| Gráfico e indicadores em JavaScript | [Guia do gráfico](docs/tarefas/dashboard-grafico.md) | [Tarefa 2](https://github.com/sarathais-tech/voo-no-canion/issues/2) · Gabriel Diogo |
| Testes e roteiro de demonstração | [Guia de testes](docs/tarefas/testes-demonstracao.md) | [Tarefa 3](https://github.com/sarathais-tech/voo-no-canion/issues/3) · Gabriel Penha |
| Exportação de leituras em CSV | [Guia do CSV](docs/tarefas/exportar-csv.md) | Opção extra |

Sara cuida da montagem do controle, do jogo e da integração. As tarefas do painel e a exportação podem começar com dados simulados. Os testes iniciais do jogo podem ser feitos pelo teclado.

Cada pessoa trabalha em sua branch e abre um pull request para a `main`, com uma descrição do que fez e de como testar. Consulte o [guia de colaboração](docs/colaboracao.md) para ver a divisão e o formato das leituras.
