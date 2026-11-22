# Gráfico e indicadores

Abra o repositório no VS Code, crie uma branch para sua tarefa e abra um pull request para a main. No PR, explique como testar e o que depende da integração. O jogo abre pelo `index.html` e pode ser testado com setas e espaço.

Amostra JavaScript: `{ tempoMs: 1250, x: 0.37, y: -0.13, z: 8.08, distanciaCm: null }`. Tempo em ms, aceleração em m/s², distância em cm. `null` significa sem leitura. Identifique dados simulados na tela ou no arquivo.

1. Crie `atualizarDashboard(amostra)` em JavaScript e atualize os campos combinados com a pessoa do visual.
2. Guarde e mostre os últimos 10 segundos num gráfico com tempo no eixo horizontal e aceleração no vertical. Identifique as curvas.
3. Crie uma sequência simulada: repouso, direita (Y aumenta), frente (X diminui) e distância indisponível (exiba “Sem leitura”).
4. Na integração, receba da Sara a direção e o estado da base calculados pelo sistema. A faixa da base depende dos testes do HC-SR04.

**Entrega:** script e modo de teste que permitam reproduzir a sequência. Issue #2.

Se usar IA, forneça este guia e peça ajuda apenas com esta entrega. Revise as mudanças e execute o teste antes de abrir o PR.

## Sequência de teste

| tempoMs | x | y | z | distanciaCm | Cenário |
|---:|---:|---:|---:|---:|---|
| 0 | 0.37 | -0.13 | 8.08 | null | Repouso |
| 1000 | 3.90 | 6.63 | 4.75 | null | Direita |
| 2000 | -4.90 | 0.25 | 6.45 | null | Frente |
| 3000 | 0.37 | -0.13 | 8.08 | 18 | Distância simulada |

## Teste de aceitação

Alimente a mesma função com a sequência acima e mostre onde X e Y mudam. Em seguida, envie uma amostra em 12000 ms e confira que as anteriores a 2000 ms saíram da janela do gráfico. Em um teste separado com o relógio rodando, deixe de enviar amostras e verifique o status de ausência de leituras após 1 segundo. O botão de conexão USB fica sob responsabilidade da integração. Os 18 cm são um exemplo, e o estado da base vem da integração.
