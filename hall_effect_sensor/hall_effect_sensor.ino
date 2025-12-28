const byte hallPin = 15;
volatile unsigned long pulseCount = 0;

unsigned long lastMillis = 0;
unsigned long lastPulse = 0;

void IRAM_ATTR countPulse() {
  pulseCount++;
}

void setup() {
  Serial.begin(115200);
  pinMode(hallPin, INPUT_PULLUP);

  attachInterrupt(digitalPinToInterrupt(hallPin), countPulse, FALLING);

  Serial.println("Pulse Counting Started...");
}

void loop() {

  if (millis() - lastMillis >= 1000) { // 1 second passed
    unsigned long pulsesThisSecond = pulseCount - lastPulse;
    lastPulse = pulseCount;
    lastMillis = millis();

    float rpm = pulsesThisSecond * 60; // 1 pulse = 1 revolution

    Serial.print("Pulses/sec: ");
    Serial.print(pulsesThisSecond);

    Serial.print("\tRPM: ");
    Serial.println(rpm);
  }
}
