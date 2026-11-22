# Testes e demonstração

Abra o repositório no VS Code, crie uma branch para sua tarefa e abra um pull request para a main. No PR, explique como testar e o que depende da integração. O jogo abre pelo `index.html` e pode ser testado com setas e espaço.

1. Abra o jogo e teste setas, disparo com espaço e reinício.
2. Registre em `docs/testes.md` os passos, resultado esperado, resultado observado e evidência de cada teste.
3. Quando o painel estiver pronto, confira com dados simulados: Y sobe à direita, X diminui para a frente e distância indisponível mostra “Sem leitura”.
4. Prepare um roteiro com o controle físico: repouso, direita, disparo, encaixar e retirar da base. Marque esses testes como pendentes até executá-los com o hardware.

**Entrega:** registro reproduzível e roteiro curto para apresentar. Issue #3.

Se usar IA, forneça este guia e peça ajuda apenas com esta entrega. Revise as mudanças e execute o teste antes de abrir o PR.

## Primeiros cenários

| Cenário | Ação | Resultado esperado |
|---|---|---|
| Teclado | Inicie a partida e use as setas | O avião responde nas direções acionadas |
| Disparo | Durante a partida, aperte espaço uma vez | Um disparo aparece |
| Reinício | Dispare e clique em Jogar / Reiniciar | A partida e os contadores reiniciam |
| Distância ausente | Envie uma amostra com distanciaCm igual a null | O painel mostra “Sem leitura” |
| Sessão com hardware | Conecte, calibre, incline e aperte o botão | O painel e o jogo reagem ao controle |

Registre também a versão testada, o navegador e a origem das leituras. Use “Passou”, “Falhou” ou “Pendente” em cada caso. Anexe ao PR evidências do que executou. Para uma falha, inclua os passos para reproduzir e a diferença entre o esperado e o observado.
