# Exportação de leituras (opção extra)

Abra o repositório no VS Code, crie uma branch para sua tarefa e abra um pull request para a main. No PR, explique como testar e o que depende da integração. O jogo abre pelo `index.html` e pode ser testado com setas e espaço.

Amostra JavaScript: `{ tempoMs: 1250, x: 0.37, y: -0.13, z: 8.08, distanciaCm: null }`. Tempo em ms, aceleração em m/s², distância em cm. `null` significa sem leitura. Identifique dados simulados na tela ou no arquivo.

1. Crie uma prévia com um botão “Exportar leituras” e uma lista de amostras simuladas.
2. Gere um CSV com cabeçalho `tempoMs,x,y,z,distanciaCm` e uma linha por amostra. Deixe a distância vazia quando for `null`.
3. Faça o botão baixar `leituras-simuladas.csv` e confira o arquivo em uma planilha ou editor de texto.
4. Separe a função que recebe a lista de amostras para a Sara conectá-la às leituras reais depois.

**Entrega:** botão funcional na prévia e instruções para testar o download. Esta é uma alternativa às três tarefas iniciais.

Se usar IA, forneça este guia e peça ajuda apenas com esta entrega. Revise as mudanças e execute o teste antes de abrir o PR.
