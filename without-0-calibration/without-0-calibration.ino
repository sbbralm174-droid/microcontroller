#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>

const char* ssid = "Knitting_Textille";
const char* password = "Texkn@#$321";

const char* serverURL = "https://andon-microcontroller-project.vercel.app/api/esp32-data";

const int NUM_SENSORS = 3;

int sensorPins[NUM_SENSORS] = {34, 35, 32};

String deviceIds[NUM_SENSORS] = {
  "ESP32-ACS712-1-5-1",
  "ESP32-ACS712-1-5-2",
  "ESP32-ACS712-1-5-3"
};

// 30A sensor sensitivity
float sensitivity = 0.066;     

// Noise ignore
float noiseThreshold = 0.20;

// No calibration
float zeroOffset[NUM_SENSORS] = {1.65, 1.65, 1.65};

bool lastStatus[NUM_SENSORS] = {false};
unsigned long lastChangeTime[NUM_SENSORS] = {0};
unsigned long lastStatusDuration[NUM_SENSORS] = {0}; // Stores duration of last state

// WiFi reconnect variables
unsigned long lastReconnectAttempt = 0;
const unsigned long RECONNECT_INTERVAL = 10000; // 10 seconds
const int MAX_RECONNECT_ATTEMPTS = 20;

// ====================== WIFI RECONNECT FUNCTION ======================
void reconnectWiFi() {
  static int reconnectAttempts = 0;
  
  if (WiFi.status() == WL_CONNECTED) {
    reconnectAttempts = 0;
    return;
  }
  
  Serial.println("\n📡 WiFi Disconnected! Attempting to reconnect...");
  
  WiFi.disconnect();
  delay(1000);
  WiFi.begin(ssid, password);
  
  unsigned long startAttemptTime = millis();
  
  while (WiFi.status() != WL_CONNECTED && millis() - startAttemptTime < 10000) {
    Serial.print(".");
    delay(500);
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✅ WiFi Reconnected!");
    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());
    reconnectAttempts = 0;
  } else {
    reconnectAttempts++;
    Serial.printf("\n❌ Reconnect attempt %d/%d failed\n", 
                  reconnectAttempts, MAX_RECONNECT_ATTEMPTS);
    
    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      Serial.println("⚠️ Maximum reconnect attempts reached. Restarting ESP32...");
      ESP.restart();
    }
  }
}

// ====================== CHECK WIFI FUNCTION ======================
void checkWiFi() {
  static unsigned long lastCheck = 0;
  unsigned long currentMillis = millis();
  
  // Check WiFi status periodically or immediately if disconnected
  if (WiFi.status() != WL_CONNECTED) {
    if (currentMillis - lastReconnectAttempt >= RECONNECT_INTERVAL) {
      lastReconnectAttempt = currentMillis;
      reconnectWiFi();
    }
  }
  
  // Periodic status check (every 30 seconds when connected)
  if (WiFi.status() == WL_CONNECTED && currentMillis - lastCheck >= 30000) {
    lastCheck = currentMillis;
    Serial.printf("📶 WiFi Strength: %d dBm\n", WiFi.RSSI());
  }
}

// ====================== AC RMS FUNCTION ======================
float readACCurrent(int index) {
  const int samples = 1000;
  float sumSq = 0;

  for (int i = 0; i < samples; i++) {
    int raw = analogRead(sensorPins[index]);
    float voltage = raw * (3.3 / 4095.0);

    float current = (voltage - zeroOffset[index]) / sensitivity;
    sumSq += current * current;

    delayMicroseconds(50);
  }

  float rms = sqrt(sumSq / samples);
  if (rms < noiseThreshold) rms = 0;

  return rms;
}

// ====================== POST WITH RETRY (5 times) ======================
bool sendDataWithRetry(String jsonData) {
  // Check WiFi before attempting to send
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("⚠️ WiFi not connected. Skipping data send.");
    return false;
  }

  for (int attempt = 1; attempt <= 5; attempt++) {
    WiFiClientSecure client;
    client.setInsecure();
    client.setTimeout(15000);

    HTTPClient http;
    http.begin(client, serverURL);
    http.addHeader("Content-Type", "application/json");

    Serial.printf("📡 Attempt %d/5 → Sending data...\n", attempt);

    int code = http.POST(jsonData);

    if (code > 0) {
      Serial.printf("✅ Success (Code %d)\n", code);
      Serial.println(http.getString());
      http.end();
      return true;
    }

    Serial.printf("❌ Failed (Code %d)\n", code);
    http.end();

    delay(1000);  // Wait before retry
    
    // Check WiFi again before next attempt
    if (WiFi.status() != WL_CONNECTED) {
      Serial.println("⚠️ WiFi lost during retry. Aborting send.");
      break;
    }
  }

  Serial.println("🚨 All 5 attempts FAILED!");
  return false;
}

// ====================== SETUP ======================
void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("\n🔌 ESP32 Starting...");
  
  // Initialize WiFi
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);
  WiFi.setAutoReconnect(true);
  WiFi.persistent(true);
  
  Serial.print("Connecting to WiFi");
  
  unsigned long startAttemptTime = millis();
  
  while (WiFi.status() != WL_CONNECTED && millis() - startAttemptTime < 15000) {
    Serial.print(".");
    delay(500);
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n✅ WiFi Connected!");
    Serial.print("IP Address: ");
    Serial.println(WiFi.localIP());
    Serial.printf("Signal Strength: %d dBm\n", WiFi.RSSI());
  } else {
    Serial.println("\n⚠️ Could not connect in setup. Will retry in loop.");
  }
  
  // Initialize last change time for all sensors
  unsigned long currentMillis = millis();
  for (int i = 0; i < NUM_SENSORS; i++) {
    lastChangeTime[i] = currentMillis;
  }
}

// ====================== LOOP ======================
void loop() {
  unsigned long currentMillis = millis();
  
  // Check and maintain WiFi connection
  checkWiFi();
  
  // Only process sensors if WiFi is connected
  if (WiFi.status() == WL_CONNECTED) {
    for (int i = 0; i < NUM_SENSORS; i++) {
      float currentValue = readACCurrent(i);
      float currentAbs = abs(currentValue);

      bool newStatus = lastStatus[i];

      // Threshold
      if (currentAbs < 15) {
        newStatus = true;  // ON
      } else {
        newStatus = false; // OFF
      }

      // Detect change
      if (newStatus != lastStatus[i]) {
        // Calculate duration of the previous state
        unsigned long previousStateDuration = currentMillis - lastChangeTime[i];
        lastStatusDuration[i] = previousStateDuration;
        
        // Update status and change time
        bool previousStatus = lastStatus[i];
        lastStatus[i] = newStatus;
        lastChangeTime[i] = currentMillis;

        String jsonData = "{";
        jsonData += "\"deviceId\":\"" + deviceIds[i] + "\",";
        jsonData += "\"current\":" + String(currentAbs) + ",";
        jsonData += "\"status\":\"" + String(newStatus ? "ON" : "OFF") + "\",";
        
        // Add duration data based on current status
        if (newStatus) {
          // Currently sending ON status, so send previous OFF duration
          jsonData += "\"offDuration\":" + String(previousStateDuration / 1000.0, 3);
        } else {
          // Currently sending OFF status, so send previous ON duration
          jsonData += "\"onDuration\":" + String(previousStateDuration / 1000.0, 3);
        }
        
        jsonData += "}";

        // Debug print
        Serial.println("========================================");
        Serial.printf("🔄 Status Change Detected for Sensor %d\n", i + 1);
        Serial.printf("Previous Status: %s\n", previousStatus ? "ON" : "OFF");
        Serial.printf("New Status: %s\n", newStatus ? "ON" : "OFF");
        Serial.printf("Previous State Duration: %.3f seconds\n", previousStateDuration / 1000.0);
        Serial.printf("JSON Data: %s\n", jsonData.c_str());
        Serial.println("========================================");

        // Try sending with retry
        sendDataWithRetry(jsonData);
      }

      // Debug Print
      Serial.println("----------------------------------------");
      Serial.printf("Sensor %d (%s)\n", i + 1, deviceIds[i].c_str());
      Serial.printf("Current: %.3f A\n", currentAbs);
      Serial.printf("Status: %s\n", lastStatus[i] ? "ON 🟢" : "OFF 🔴");
      Serial.printf("Current state duration: %.3f seconds\n", (currentMillis - lastChangeTime[i]) / 1000.0);
      Serial.printf("Last state duration: %.3f seconds\n", lastStatusDuration[i] / 1000.0);
    }
  } else {
    // WiFi is disconnected, just read sensors without sending
    for (int i = 0; i < NUM_SENSORS; i++) {
      float currentValue = readACCurrent(i);
      float currentAbs = abs(currentValue);
      
      bool newStatus = lastStatus[i];
      
      if (currentAbs < 15) {
        newStatus = true;
      } else {
        newStatus = false;
      }
      
      // Update status locally even if WiFi is down
      if (newStatus != lastStatus[i]) {
        lastStatus[i] = newStatus;
        lastChangeTime[i] = currentMillis;
        Serial.printf("⚠️ WiFi Down - Local status change for Sensor %d: %s\n", 
                     i + 1, newStatus ? "ON" : "OFF");
      }
    }
    
    Serial.println("⚠️ WiFi Disconnected - Data not being sent to server");
  }

  delay(1000);
}