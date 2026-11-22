# Gráfico e indicadores

Abra o repositório no VS Code, crie uma branch para sua tarefa e abra um pull request para a main. No PR, explique como testar e o que depende da integração. O jogo abre pelo `index.html` e pode ser testado com setas e espaço.

Amostra JavaScript: `{ tempoMs: 1250, x: 0.37, y: -0.13, z: 8.08, distanciaCm: null }`. Tempo em ms, aceleração em m/s², distância em cm. `null` significa sem leitura. Identifique dados simulados na tela ou no arquivo.

1. Crie `atualizarDashboard(amostra)` em JavaScript e atualize os campos combinados com a pessoa do visual.
2. Guarde e mostre os últimos 10 segundos num gráfico com tempo no eixo horizontal e aceleração no vertical. Identifique as curvas.
3. Crie uma sequência simulada: repouso, direita (Y aumenta), frente (X diminui) e distância indisponível (exiba “Sem leitura”).
4. Na integração, receba da Sara a direção e o estado da base calculados pelo sistema. A faixa da base depende dos testes do HC-SR04.

**Entrega:** script e modo de teste que permitam reproduzir a sequência. Issue #2.

Se usar IA, forneça este guia e peça ajuda apenas com esta entrega. Revise as mudanças e execute o teste antes de abrir o PR.
