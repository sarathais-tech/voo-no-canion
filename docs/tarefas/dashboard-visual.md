# Visual do dashboard

Abra o repositório no VS Code, crie uma branch para sua tarefa e abra um pull request para a main. No PR, explique como testar e o que depende da integração. O jogo abre pelo `index.html` e pode ser testado com setas e espaço.

1. Monte uma prévia em HTML e CSS com cartões de X, Y e Z (m/s²), distância (cm), direção reconhecida e estado da base.
2. Reserve espaço para um gráfico e posicione o painel para caber ao lado do jogo.
3. Combine os IDs com quem programar o gráfico. Sugestões: `sensor-x`, `sensor-y`, `sensor-z`, `sensor-distancia`, `sensor-direcao`, `sensor-base` e `grafico-sensor`.
4. Use valores de exemplo e confira se “Sem leitura” e os outros estados cabem sem cortar texto.

**Entrega:** prévia HTML e CSS que abrem no navegador, com os IDs acordados. Issue #1.

Se usar IA, forneça este guia e peça ajuda apenas com esta entrega. Revise as mudanças e execute o teste antes de abrir o PR.

## Arquivos e integração

Entregue `dashboard.html` como prévia e `dashboard.css` com seletores limitados à seção do painel. Na versão integrada, Sara inclui a seção no `index.html`. Defina os IDs antes de começar o gráfico. Identifique as unidades junto dos valores. Preveja os estados “Aguardando leituras”, “Dados simulados” e “Sem leituras do sensor”. A ausência de distância aparece como “Sem leitura”, separada de “Fora da base”.

## Teste de aceitação

Abra a prévia no navegador. Confira os valores de exemplo X = 0,37, Y = −0,13 e Z = 8,08 m/s², além de um exemplo de 18 cm. Confira a leitura em uma janela estreita e ao lado do jogo. Passe à pessoa do gráfico a lista final dos IDs e inclua uma captura no PR.
