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
  origem: 'USB' // ou 'Wi-Fi'
}
```

O tempo é monotônico, em milissegundos desde a abertura da página. Os eixos estão em m/s². Use `#grafico-sensor` para renderizar os últimos dez segundos. A calibração, os cartões e o estado da conexão já são responsabilidade da integração. A distância e o estado da base ficam indisponíveis enquanto o HC-SR04 estiver pendente. O gráfico pode ser desenvolvido em arquivo separado e testado com amostras simuladas identificadas como tal. Para testar a integração ou abrir um PR empilhado, use a branch `integracao-controle-dashboard`. Após o merge, use a `main`.

## Teste no controle físico

- USB: com o firmware USB, abra `index.html` no Chrome ou Edge, feche o Monitor Serial e use **Conectar por USB**. Confirme X/Y/Z, calibração e disparo.
- Wi-Fi: grave [controle_voo_wifi.ino](../firmware/controle_voo_wifi/controle_voo_wifi.ino) no ESP32-S3 com Adafruit MPU6050. A montagem usa SDA 4, SCL 5 e botão no GPIO 6 para GND. Mantenha a placa alimentada por USB durante o primeiro teste.
- Conecte o notebook a `VooNoCanion-Teste` com a senha `canion123`. Abra `http://192.168.4.1/sensor` para confirmar as leituras e o contador. Abra o `index.html` local no Chrome ou Edge e use **Conectar por Wi-Fi**. Se o navegador pedir permissão para rede local, permita o acesso para este teste.
- Calibre com o controle parado. Inicie uma partida, incline e aperte o botão. Desligue o controle e confira se o avião deixa de receber comandos físicos e o painel indica a falta de leituras.
