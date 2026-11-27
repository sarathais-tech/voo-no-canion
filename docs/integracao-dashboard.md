# Integração do controle e do dashboard

O dispositivo envia as leituras do MPU-6050 e os comandos do botão. O jogo usa X e Y para pilotar, exibe X, Y e Z nos cartões do Victor e publica a mesma amostra para o gráfico.

## Contrato para o Gabriel Diogo

Escute o evento no navegador:

```js
window.addEventListener('voo:leitura', ({ detail }) => {
  // Passe detail para a função que atualiza o gráfico.
});
```

Exemplo de `detail`:

```js
{
  tempoMs: 1250,
  x: 0.37, y: 3.70, z: 8.08,
  centro: { x: 0.37, y: -0.13 },
  direcao: 'Direita',
  distanciaCm: null, naBase: null,
  origem: 'USB'
}
```

O tempo é monotônico, em milissegundos desde a abertura da página. Os eixos estão em m/s². Use `#grafico-sensor` para renderizar os últimos dez segundos. A calibração, os cartões e o estado da conexão já são responsabilidade da integração. A distância e o estado da base ficam indisponíveis enquanto o HC-SR04 estiver pendente. O gráfico pode ser desenvolvido em arquivo separado e testado com amostras simuladas identificadas como tal. Para testar a integração ou abrir um PR empilhado, use a branch `integracao-controle-dashboard`. Após o merge, use a `main`.

## Teste no controle físico

- USB: com o firmware USB, abra `index.html` no Chrome ou Edge, feche o Monitor Serial e use **Conectar por USB**. Confirme X/Y/Z, calibração e disparo.