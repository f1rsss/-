module.exports = {
  API_KEY: process.env.API_KEY || '', // Open-Meteo не требует ключ
  API_HOST: process.env.API_HOST || 'api.open-meteo.com',
  BASE_URL: process.env.BASE_URL || 'https://api.open-meteo.com/v1/forecast',
  FORECAST_DAYS: Number(process.env.FORECAST_DAYS) || 5,
  TIMEOUT: Number(process.env.TIMEOUT) || 10000,
};