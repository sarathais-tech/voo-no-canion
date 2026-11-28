# Testes do Voo no Cânion

## Ambiente

- Controle físico com ESP32-S3 e MPU-6050, conectado ao notebook por USB.
- Jogo e dashboard abertos no navegador.

## Resultados

| ID | Teste | Resultado esperado | Resultado observado | Status |
| --- | --- | --- | --- | --- |
| CT01 | Apoiar o controle na mesa e observar o jogo e o painel | O avião permanece parado e a direção indicada é Centro | Os valores de X, Y e Z oscilaram levemente, o painel indicou Centro e o avião ficou parado | Aprovado |
| CT02 | Testar o botão físico após soldar os jumpers | O botão aciona o disparo no jogo | O botão funcionou após a soldagem. Em uma partida posterior, o painel registrou os quatro disparos acionados pelo botão físico | Aprovado |
| CT03 | Inclinar o controle para a direita e para a esquerda durante uma partida | O avião se desloca nos dois sentidos e o gráfico registra os comandos e a posição | O resumo registrou 90 leituras via USB em 4,5 s. O gráfico mostrou comandos nos dois sentidos e o deslocamento correspondente do avião | Aprovado |
| CT04 | Apertar o botão físico quatro vezes durante uma partida no modo Arcade | O painel registra quatro disparos | Com o controle conectado por USB, o painel registrou 4 disparos, 2 acertos, 50% de precisão e 200 pontos | Aprovado |


## Evidências

- [CT01 — Controle em repouso](evidencias/ct01-repouso.png)
- [CT02 e CT04 — Botão físico e quatro disparos registrados](evidencias/ct04-disparos-usb.png)
- [CT03 — Movimento do avião pelo controle USB](evidencias/ct03-movimento-usb.png)