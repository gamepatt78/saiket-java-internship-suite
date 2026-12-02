# Task 2: Temperature Converter

Bi-directional converter supporting Celsius, Fahrenheit, and Kelvin with physical absolute-zero validation (`< -273.15 °C`) and formula breakdown.

## Structure
- `java/com/saiket/temperature/` — `TemperatureScale`, `InvalidTemperatureException`, `TemperatureConverter`, `TemperatureConverterApp`, and `TemperatureConverterTest`.
- `web/temperature.service.js` — REST API handler (`/api/tasks/temperature/*`).
- `web/temperature.view.js` — Lazy-loaded frontend converter module.

## Compile & Run Java CLI (JDK 17+)
```bash
javac -d out java/com/saiket/temperature/*.java
java -cp out com.saiket.temperature.TemperatureConverterTest
java -cp out com.saiket.temperature.TemperatureConverterApp
```
