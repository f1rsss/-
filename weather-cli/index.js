const http = require('http');
const https = require('https');
const config = require('./config');

const CITIES = {
  'москва':          { name: 'Москва',          lat: 55.75, lon: 37.62 },
  'санкт-петербург': { name: 'Санкт-Петербург', lat: 59.94, lon: 30.31 },
  'новосибирск':     { name: 'Новосибирск',     lat: 55.03, lon: 82.92 },
  'екатеринбург':    { name: 'Екатеринбург',    lat: 56.84, lon: 60.61 },
  'казань':          { name: 'Казань',          lat: 55.79, lon: 49.12 },
  'нижний новгород': { name: 'Нижний Новгород', lat: 56.33, lon: 44.00 },
  'самара':          { name: 'Самара',          lat: 53.20, lon: 50.15 },
  'омск':            { name: 'Омск',            lat: 54.99, lon: 73.37 },
  'ростов-на-дону':  { name: 'Ростов-на-Дону',  lat: 47.23, lon: 39.72 },
  'уфа':             { name: 'Уфа',             lat: 54.74, lon: 55.97 },
  'красноярск':      { name: 'Красноярск',      lat: 56.01, lon: 92.87 },
  'воронеж':         { name: 'Воронеж',         lat: 51.67, lon: 39.18 },
  'пермь':           { name: 'Пермь',           lat: 58.01, lon: 56.25 },
  'волгоград':       { name: 'Волгоград',       lat: 48.71, lon: 44.51 },
  'краснодар':       { name: 'Краснодар',       lat: 45.04, lon: 38.98 },
  'сочи':            { name: 'Сочи',            lat: 43.60, lon: 39.73 },
  'владивосток':     { name: 'Владивосток',     lat: 43.12, lon: 131.89 },
  'иркутск':         { name: 'Иркутск',         lat: 52.29, lon: 104.28 },
  'хабаровск':       { name: 'Хабаровск',       lat: 48.48, lon: 135.07 },
  'мурманск':        { name: 'Мурманск',        lat: 68.97, lon: 33.08 },
};

const WEATHER_CODES = {
  0: 'Ясно',
  1: 'Преимущественно ясно',
  2: 'Переменная облачность',
  3: 'Пасмурно',
  45: 'Туман',
  48: 'Изморозь',
  51: 'Слабая морось',
  53: 'Морось',
  55: 'Сильная морось',
  56: 'Слабая ледяная морось',
  57: 'Ледяная морось',
  61: 'Слабый дождь',
  63: 'Дождь',
  65: 'Сильный дождь',
  66: 'Слабый ледяной дождь',
  67: 'Ледяной дождь',
  71: 'Слабый снег',
  73: 'Снег',
  75: 'Сильный снег',
  77: 'Снежная крупа',
  80: 'Слабый ливень',
  81: 'Ливень',
  82: 'Сильный ливень',
  85: 'Слабый снежный ливень',
  86: 'Сильный снежный ливень',
  95: 'Гроза',
  96: 'Гроза с градом',
  99: 'Сильная гроза с градом',
};

const httpGet = (url) => {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;

    const req = client.get(url, (res) => {
      let data = '';
      res.setEncoding('utf8');

      res.on('data', (chunk) => (data += chunk));

      res.on('end', () => {
        let parsed;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          return reject(
            new Error(
              `Не удалось разобрать JSON (HTTP ${res.statusCode}): ${e.message}. ` +
              `Начало ответа: ${data.slice(0, 200)}`
            )
          );
        }

        if (res.statusCode < 200 || res.statusCode >= 300) {
          const reason = parsed && parsed.reason ? parsed.reason : data;
          return reject(new Error(`HTTP ${res.statusCode}: ${reason}`));
        }

        resolve(parsed);
      });
    });

    req.setTimeout(config.TIMEOUT, () => {
      req.destroy(new Error('Таймаут запроса'));
    });

    req.on('error', reject);
  });
};

const fetchForecast = (lat, lon) => {
  const url =
    `${config.BASE_URL}?latitude=${lat}&longitude=${lon}` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code` +
    `&timezone=auto&forecast_days=${config.FORECAST_DAYS}`;

  return httpGet(url);
};

const main = async () => {
  const cityName = process.argv.slice(2).join(' ').trim().toLowerCase();

  if (!cityName) {
    console.error('Использование: node index.js <город>');
    console.error('Пример: node index.js Москва');
    process.exitCode = 1;
    return;
  }

  const city = CITIES[cityName];

  if (!city) {
    console.error(`Город "${cityName}" не найден в словаре.`);
    console.error('Доступные города: ' + Object.keys(CITIES).join(', '));
    process.exitCode = 1;
    return;
  }

  try {
    console.log(`Загружаем прогноз для "${city.name}"...\n`);

    const data = await fetchForecast(city.lat, city.lon);

    console.log(`Погода: ${city.name}`);
    console.log(`Часовой пояс: ${data.timezone}\n`);

    const d = data.daily;

    for (let i = 0; i < d.time.length; i++) {
      const code = d.weather_code[i];
      const desc = WEATHER_CODES[code] || `код ${code}`;

      console.log(
        `${d.time[i]}: макс ${d.temperature_2m_max[i]}°C, ` +
        `мин ${d.temperature_2m_min[i]}°C, ` +
        `осадки ${d.precipitation_sum[i]} мм, ` +
        `погода: ${desc}`
      );
    }
  } catch (err) {
    console.error('Ошибка: ' + err.message);
    process.exitCode = 1;
  }
};

main();