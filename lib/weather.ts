export type DailyForecast = {
  date: string;
  tempMax: number;
  tempMin: number;
  precipitation: number;
  weatherCode: number;
};

export type WeatherData = {
  cityName: string;
  currentTemp: number;
  currentHumidity: number;
  currentWindSpeed: number;
  currentWeatherCode: number;
  daily: DailyForecast[];
};

const WEATHER_DESCRIPTIONS: Record<number, string> = {
  0: 'Açık',
  1: 'Çoğunlukla açık',
  2: 'Parçalı bulutlu',
  3: 'Kapalı',
  45: 'Sisli',
  48: 'Kırağı sisi',
  51: 'Hafif çisenti',
  53: 'Çisenti',
  55: 'Yoğun çisenti',
  61: 'Hafif yağmur',
  63: 'Yağmur',
  65: 'Kuvvetli yağmur',
  71: 'Hafif kar',
  73: 'Kar',
  75: 'Yoğun kar',
  80: 'Sağanak yağmur',
  81: 'Kuvvetli sağanak',
  82: 'Şiddetli sağanak',
  95: 'Gökgürültülü fırtına',
  96: 'Dolulu fırtına',
  99: 'Şiddetli dolulu fırtına',
};

export function weatherDescription(code: number): string {
  return WEATHER_DESCRIPTIONS[code] ?? 'Bilinmiyor';
}

export function weatherEmoji(code: number): string {
  if (code === 0) return '☀️';
  if (code <= 2) return '🌤️';
  if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️';
  if (code >= 51 && code <= 65) return '🌧️';
  if (code >= 71 && code <= 75) return '❄️';
  if (code >= 80 && code <= 82) return '🌦️';
  if (code >= 95) return '⛈️';
  return '🌡️';
}

export async function fetchWeather(latitude: number, longitude: number, cityName: string): Promise<WeatherData> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code` +
    `&timezone=auto&forecast_days=7`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Hava durumu alınamadı');
  const json = await res.json();

  const daily: DailyForecast[] = json.daily.time.map((date: string, i: number) => ({
    date,
    tempMax: json.daily.temperature_2m_max[i],
    tempMin: json.daily.temperature_2m_min[i],
    precipitation: json.daily.precipitation_sum[i],
    weatherCode: json.daily.weather_code[i],
  }));

  return {
    cityName,
    currentTemp: json.current.temperature_2m,
    currentHumidity: json.current.relative_humidity_2m,
    currentWindSpeed: json.current.wind_speed_10m,
    currentWeatherCode: json.current.weather_code,
    daily,
  };
}

export function buildFarmAdvice(data: WeatherData): string[] {
  const advice: string[] = [];
  const next3Days = data.daily.slice(0, 3);

  const frostDay = next3Days.find((d) => d.tempMin <= 2);
  if (frostDay) {
    advice.push(`❄️ Don riski: ${formatShortDate(frostDay.date)} günü minimum ${Math.round(frostDay.tempMin)}°C — hassas bitkileri örtün.`);
  }

  const heavyRainDay = next3Days.find((d) => d.precipitation >= 20);
  if (heavyRainDay) {
    advice.push(`🌧️ Kuvvetli yağış bekleniyor: ${formatShortDate(heavyRainDay.date)} günü ${Math.round(heavyRainDay.precipitation)}mm — drenajı kontrol edin.`);
  }

  const totalRainNext3 = next3Days.reduce((sum, d) => sum + d.precipitation, 0);
  const hotDay = next3Days.find((d) => d.tempMax >= 32);
  if (totalRainNext3 < 2 && hotDay) {
    advice.push('💧 Önümüzdeki 3 günde yağış beklenmiyor ve sıcaklık yüksek — sulama planlayın.');
  }

  const windyDay = next3Days.find((d) => d.weatherCode >= 95);
  if (windyDay) {
    advice.push(`⛈️ Fırtına/dolu riski: ${formatShortDate(windyDay.date)} — açık alan işlerini erteleyin.`);
  }

  if (advice.length === 0) {
    advice.push('✅ Önümüzdeki 3 günde olağandışı bir risk görünmüyor.');
  }

  return advice;
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
}
