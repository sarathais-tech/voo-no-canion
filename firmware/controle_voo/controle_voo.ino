#include <Wire.h>
#include <Adafruit_MPU6050.h>

constexpr int PINO_BOTAO = 6;
constexpr int PINO_SDA = 4;
constexpr int PINO_SCL = 5;
constexpr unsigned long TEMPO_DEBOUNCE_MS = 25;

Adafruit_MPU6050 mpu;
bool mpuEncontrado = false;

int ultimaLeituraBotao = HIGH;
int estadoEstavelBotao = HIGH;
unsigned long instanteMudanca = 0;

void setup()
{
  Serial.begin(115200);
  pinMode(PINO_BOTAO, INPUT_PULLUP);

  Wire.begin(PINO_SDA, PINO_SCL);
  mpuEncontrado = mpu.begin(0x68, &Wire) || mpu.begin(0x69, &Wire);
}

void loop()
{
  const int leitura = digitalRead(PINO_BOTAO);
  const unsigned long agora = millis();

  if (leitura != ultimaLeituraBotao)
  {
    ultimaLeituraBotao = leitura;
    instanteMudanca = agora;
  }

  if (leitura != estadoEstavelBotao &&
      agora - instanteMudanca >= TEMPO_DEBOUNCE_MS)
  {
    estadoEstavelBotao = leitura;

    if (estadoEstavelBotao == LOW)
    {
      Serial.println("DISPARO");
    }
  }

  if (Serial.available() > 0)
  {
    const char comando = Serial.read();

    if (comando == 'b')
    {
      Serial.println(digitalRead(PINO_BOTAO) == LOW
                         ? "Botao: GPIO 6 em LOW"
                         : "Botao: GPIO 6 em HIGH");
    }

    if (comando == 'm')
    {
      if (mpuEncontrado)
      {
        sensors_event_t aceleracao, giro, temperatura;
        mpu.getEvent(&aceleracao, &giro, &temperatura);

        Serial.printf("X: %.2f  Y: %.2f  Z: %.2f m/s²\n",
                      aceleracao.acceleration.x,
                      aceleracao.acceleration.y,
                      aceleracao.acceleration.z);
      }
      else
      {
        Serial.println("MPU-6050 nao encontrado.");
      }
    }
  }
}