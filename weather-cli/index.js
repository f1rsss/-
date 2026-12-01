const http = require('http');
const https = require('https');
const config = require('./config');

const CITIES = {
  'москва': { lat: 55.75, lon: 37.62 },
  'санкт-петербург': { lat: 59.94, lon: 30.31 },
  'новосибирск': { lat: 55.03, lon: 82.92 },
  'екатеринбург': { lat: 56.84, lon: 60.61 },
  'казань': { lat: 55.79, lon: 49.12 },
  'нижний новгород': { lat: 56.33, lon: 44.00 },
  'самара': { lat: 53.20, lon: 50.15 },
  'омск': { lat: 54.99, lon: 73.37 },
  'ростов-на-дону': { lat: 47.23, lon: 39.72 },
  'уфа': { lat: 54.74, lon: 55.97 },
  'красноярск': { lat: 56.01, lon: 92.87 },
  'воронеж': { lat: 51.67, lon: 39.18 },
  'пермь': { lat: 58.01, lon: 56.25 },
  'волгоград': { lat: 48.71, lon: 44.51 },
  'краснодар': { lat: 45.04, lon: 38.98 },
  'сочи': { lat: 43.60, lon: 39.73 },
  'владивосток': { lat: 43.12, lon: 131.89 },
  'иркутск': { lat: 52.29, lon: 104.28 },
  'хабаровск': { lat: 48.48, lon: 135.07 },
  'мурманск': { lat: 68.97, lon: 33.08 },
};

const httpGet = (url) => {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;

    const req = client.get(url, (res) => {
      let data = '';
      res.setEncoding('utf8');

      res.on('data', (chunk) => (data += chunk));

      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error('Не удалось разобрать JSON: ' + e.message));
        }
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
    process.exit(1);
  }

  const city = CITIES[cityName];

  if (!city) {
    console.error(`Город "${cityName}" не найден в словаре.`);
    console.error('Доступные города: ' + Object.keys(CITIES).join(', '));
    process.exit(1);
  }

  try {
    console.log(`Загружаем прогноз для "${cityName}"...\n`);

    const data = await fetchForecast(city.lat, city.lon);

    console.log(`Погода: ${cityName}`);
    console.log(`Часовой пояс: ${data.timezone}\n`);

    const d = data.daily;

    for (let i = 0; i < d.time.length; i++) {
      console.log(
        `${d.time[i]}: макс ${d.temperature_2m_max[i]}°C, ` +
        `мин ${d.temperature_2m_min[i]}°C, ` +
        `осадки ${d.precipitation_sum[i]} мм, ` +
        `код погоды ${d.weather_code[i]}`
      );
    }
  } catch (err) {
    console.error('Ошибка: ' + err.message);
    process.exit(1);
  }
};

main();