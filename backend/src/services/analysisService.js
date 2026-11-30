/**
 * Algoritma Analisis Kondisi Lingkungan Internal WeatherSense
 * Murni mengolah data sensor lokal (DHT11 Suhu & Kelembapan, LDR ADC 0-4095)
 * TANPA Weather API eksternal dan TANPA klaim prakiraan hujan meteorologis.
 */

export const MAX_ADC = 4095;

export const INTERNAL_ANALYSIS_DISCLAIMER =
  'Hasil analisis ini adalah indikasi kondisi lingkungan lokal yang dihitung oleh algoritma internal dari sensor DHT11 (suhu & kelembapan) dan sensor LDR (intensitas cahaya relatif ADC). Sistem tidak memiliki sensor hujan maupun integrasi Weather API eksternal sehingga bukan prakiraan cuaca meteorologis resmi.';

export function classifyLight(lightRaw, thresholds = { lightDarkThreshold: 900, lightBrightThreshold: 2800 }) {
  const clamped = Math.max(0, Math.min(MAX_ADC, Math.round(Number(lightRaw) || 0)));
  const lightPercent = Number(((clamped / MAX_ADC) * 100).toFixed(1));

  const darkTh = Number(thresholds?.lightDarkThreshold ?? 900);
  const brightTh = Number(thresholds?.lightBrightThreshold ?? 2800);
  const dimTh = Math.round(darkTh + (brightTh - darkTh) * 0.35);
  const veryBrightTh = Math.min(MAX_ADC, Math.round(brightTh + (MAX_ADC - brightTh) * 0.55));

  let lightCategory = 'Terang Sedang';
  if (clamped < darkTh * 0.55) {
    lightCategory = 'Gelap / Malam';
  } else if (clamped < darkTh) {
    lightCategory = 'Redup';
  } else if (clamped < dimTh) {
    lightCategory = 'Teduh / Cahaya Rendah';
  } else if (clamped < brightTh) {
    lightCategory = 'Cerah Sedang';
  } else if (clamped < veryBrightTh) {
    lightCategory = 'Cerah Terang';
  } else {
    lightCategory = 'Sangat Terang';
  }

  return {
    lightRaw: clamped,
    lightPercent,
    lightCategory,
  };
}

/**
 * Perkiraan titik embun (Dew Point) menggunakan aproksimasi Magnus-Tetens dari T (°C) & RH (%)
 */
export function estimateDewPoint(temperature, humidity) {
  const a = 17.27;
  const b = 237.7;
  const rh = Math.max(1, Math.min(100, humidity));
  const alpha = (a * temperature) / (b + temperature) + Math.log(rh / 100);
  return Number(((b * alpha) / (a - alpha)).toFixed(1));
}

/**
 * Indeks kenyamanan termal internal sederhana (0 - 100) berdasarkan rentang nyaman tropis (22-28°C, 45-70% RH)
 */
export function computeComfortIndex(temperature, humidity) {
  const tempPenalty = temperature < 22 ? (22 - temperature) * 4.5 : temperature > 28 ? (temperature - 28) * 6 : 0;
  const humPenalty = humidity < 45 ? (45 - humidity) * 1.1 : humidity > 70 ? (humidity - 70) * 1.4 : 0;
  return Math.max(10, Math.min(100, Math.round(100 - tempPenalty - humPenalty)));
}

export function classifyEnvironmentPoint(temperature, humidity, lightRaw, thresholds) {
  const { lightCategory } = classifyLight(lightRaw, thresholds);
  const darkTh = Number(thresholds?.lightDarkThreshold ?? 900);
  const brightTh = Number(thresholds?.lightBrightThreshold ?? 2800);

  if (lightRaw < darkTh * 0.65) {
    if (humidity >= 82) return 'Gelap & Lembap Tinggi';
    if (temperature <= 24) return 'Malam Sejuk & Tenang';
    return 'Pencahayaan Sangat Rendah';
  }

  if (temperature >= 33 && lightRaw >= brightTh) {
    return humidity >= 70 ? 'Panas, Terik & Gerah' : 'Panas & Cahaya Terik';
  }

  if (humidity >= 82 && lightRaw < brightTh * 0.72) {
    return 'Lembap & Teduh (Indikasi Berawan)';
  }

  if (humidity >= 85) {
    return 'Kelembapan Tinggi — Potensi Pengembunan';
  }

  if (temperature >= 29 && lightRaw >= brightTh * 0.78) {
    return 'Cerah & Hangat';
  }

  if (temperature >= 22 && temperature <= 28.5 && humidity >= 45 && humidity <= 75) {
    return lightCategory.includes('Cerah') ? 'Cerah & Nyaman' : 'Sejuk & Nyaman';
  }

  if (temperature > 28.5 && humidity < 50) {
    return 'Hangat & Udara Cenderung Kering';
  }

  return 'Kondisi Lingkungan Stabil';
}

export function analyzeEnvironment(latestReading, recentReadings = [], thresholds = {}) {
  if (!latestReading) {
    return null;
  }

  const temp = Number(latestReading.temperature);
  const hum = Number(latestReading.humidity);
  const light = Number(latestReading.lightRaw);
  const { lightPercent, lightCategory } = classifyLight(light, thresholds);
  const dewPointApprox = estimateDewPoint(temp, hum);
  const comfortIndex = computeComfortIndex(temp, hum);

  // Hitung delta perubahan dibandingkan pembacaan sebelumnya dalam jendela ~60 menit
  const sorted = [...recentReadings].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
  );

  const latestTs = new Date(latestReading.recordedAt).getTime();
  const oneHourAgo = latestTs - 60 * 60 * 1000;
  const baseline =
    sorted.find((r) => new Date(r.recordedAt).getTime() >= oneHourAgo) || sorted[0] || latestReading;

  const deltaTemp = Number((temp - Number(baseline.temperature)).toFixed(2));
  const deltaHum = Number((hum - Number(baseline.humidity)).toFixed(1));
  const deltaLight = Math.round(light - Number(baseline.lightRaw));
  const windowMinutes = Math.max(
    1,
    Math.round((latestTs - new Date(baseline.recordedAt).getTime()) / 60000) || 1
  );

  const trends = {
    temperature: deltaTemp >= 0.4 ? 'naik' : deltaTemp <= -0.4 ? 'turun' : 'stabil',
    humidity: deltaHum >= 2.0 ? 'naik' : deltaHum <= -2.0 ? 'turun' : 'stabil',
    light: deltaLight >= 150 ? 'meningkat' : deltaLight <= -150 ? 'menurun' : 'stabil',
  };

  const condition = classifyEnvironmentPoint(temp, hum, light, thresholds);

  let level = 'optimal';
  if (condition.includes('Panas') || temp >= Number(thresholds?.tempMaxThreshold ?? 34)) {
    level = 'hot';
  } else if (condition.includes('Pengembunan') || hum >= Number(thresholds?.humidityMaxThreshold ?? 85)) {
    level = 'caution';
  } else if (condition.includes('Lembap')) {
    level = 'humid';
  } else if (condition.includes('Gelap') || condition.includes('Malam') || condition.includes('Sangat Rendah')) {
    level = 'dark';
  } else if (condition.includes('Teduh')) {
    level = 'dim';
  } else if (condition.includes('Hangat')) {
    level = 'warm';
  }

  const explanation = [
    `Suhu terukur ${temp.toFixed(1)}°C dengan tren ${trends.temperature} (${deltaTemp >= 0 ? '+' : ''}${deltaTemp.toFixed(1)}°C dalam ${windowMinutes} menit terakhir).`,
    `Kelembapan relatif berada pada ${hum.toFixed(1)}% dengan perkiraan titik embun ${dewPointApprox}°C dan tren ${trends.humidity} (${deltaHum >= 0 ? '+' : ''}${deltaHum.toFixed(1)}%).`,
    `Intensitas cahaya relatif dari ADC LDR sebesar ${light.toLocaleString('id-ID')} / 4.095 (${lightPercent}% — ${lightCategory}), dengan perubahan ${deltaLight >= 0 ? '+' : ''}${deltaLight} ADC.`,
  ];

  // Tambahkan deteksi transisi lingkungan berbasis kombinasi tren
  if (trends.light === 'menurun' && trends.humidity === 'naik' && trends.temperature === 'turun') {
    explanation.push(
      'Kombinasi penurunan intensitas cahaya dan suhu disertai kenaikan kelembapan mengindikasikan area sekitar semakin teduh/berawan atau menjelang sore.'
    );
  } else if (trends.light === 'meningkat' && trends.temperature === 'naik' && trends.humidity === 'turun') {
    explanation.push(
      'Peningkatan intensitas cahaya dan suhu disertai penurunan kelembapan menunjukkan paparan pencahayaan lingkungan yang semakin kuat.'
    );
  } else if (hum >= 82 && temp - dewPointApprox <= 3.0) {
    explanation.push(
      'Selisih suhu udara terhadap perkiraan titik embun cukup sempit, menandakan udara sangat lembap di sekitar titik pemasangan sensor.'
    );
  }

  const recommendations = [];
  if (temp >= Number(thresholds?.tempMaxThreshold ?? 34)) {
    recommendations.push('Suhu melampaui ambang batas atas — pertimbangkan peningkatan ventilasi atau peneduh area perangkat.');
  } else if (temp <= Number(thresholds?.tempMinThreshold ?? 18)) {
    recommendations.push('Suhu mendekati ambang batas bawah — pastikan sensor dan area pemantauan terlindung dari udara dingin berlebih.');
  }

  if (hum >= Number(thresholds?.humidityMaxThreshold ?? 85)) {
    recommendations.push('Kelembapan tinggi — periksa sirkulasi udara dan lindungi modul elektronik ESP32 dari kondensasi.');
  } else if (hum <= Number(thresholds?.humidityMinThreshold ?? 40)) {
    recommendations.push('Udara terpantau cukup kering — cocok untuk pengeringan, namun perhatikan kelembapan bila memantau tanaman.');
  }

  if (recommendations.length === 0) {
    recommendations.push('Seluruh parameter berada dalam rentang normal. Pemantauan berjalan stabil tanpa anomali ambang batas.');
  }

  const summary = `Indikasi lingkungan saat ini adalah "${condition}" dengan tingkat kenyamanan termal internal ${comfortIndex}/100 (${lightCategory.toLowerCase()}).`;

  return {
    condition,
    level,
    summary,
    explanation,
    recommendations,
    disclaimer: INTERNAL_ANALYSIS_DISCLAIMER,
    comfortIndex,
    dewPointApprox,
    lightLevelLabel: lightCategory,
    lightPercent,
    deltas: {
      temperature: deltaTemp,
      humidity: deltaHum,
      lightRaw: deltaLight,
      windowMinutes,
    },
    trends,
    evaluatedAt: latestReading.recordedAt,
    isSimulated: Boolean(latestReading.isSimulated),
  };
}

