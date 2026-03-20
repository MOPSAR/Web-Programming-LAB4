const refreshBtn = document.getElementById('refreshBtn');
const cityForm = document.getElementById('cityForm');
const cityInput = document.getElementById('cityInput');
const suggestions = document.getElementById('suggestions');
const formError = document.getElementById('formError');
const mainStatus = document.getElementById('mainStatus');
const mainWeatherCard = document.getElementById('mainWeatherCard');
const citiesList = document.getElementById('citiesList');

const STORAGE_KEY = 'weather-app-state';

const appState = {
  mainLocation: null,
  extraCities: [],
};

function getDayLabel(index) {
  if (index === 0) return 'Сегодня';
  if (index === 1) return 'Завтра';
  return 'День ' + (index + 1);
}

function createForecastMarkup(forecast) {
  return forecast
    .map((day, index) => {
      return `
        <div class="forecast-day">
          <p class="forecast-label">${getDayLabel(index)}</p>
          <p class="forecast-temp">${day.temp}°C</p>
          <p class="forecast-text">${day.description}</p>
        </div>
      `;
    })
    .join('');
}

function renderMainWeather() {
  if (!appState.mainLocation) {
    mainStatus.textContent = 'Нет данных';
    mainWeatherCard.innerHTML = `
      <div class="weather-card__top">
        <h3 class="weather-location">Текущее местоположение</h3>
        <p class="weather-description">Разрешите доступ к геолокации или введите город вручную</p>
      </div>
      <div class="forecast-list">
        <div class="forecast-day placeholder">Сегодня</div>
        <div class="forecast-day placeholder">Завтра</div>
        <div class="forecast-day placeholder">Послезавтра</div>
      </div>
    `;
    return;
  }

  const { title, description, forecast } = appState.mainLocation;

  mainStatus.textContent = 'Данные загружены';
  mainWeatherCard.innerHTML = `
    <div class="weather-card__top">
      <h3 class="weather-location">${title}</h3>
      <p class="weather-description">${description}</p>
    </div>
    <div class="forecast-list">
      ${createForecastMarkup(forecast)}
    </div>
  `;
}

function renderExtraCities() {
  if (!appState.extraCities.length) {
    citiesList.innerHTML = `
      <article class="city-card empty-card">
        <p>Пока нет добавленных городов</p>
      </article>
    `;
    return;
  }

  citiesList.innerHTML = appState.extraCities
    .map((city) => {
      return `
        <article class="city-card">
          <div class="city-card__head">
            <h3 class="city-name">${city.title}</h3>
            <button class="remove-btn" type="button" data-city-id="${city.id}">
              Удалить
            </button>
          </div>
          <p class="weather-description">${city.description}</p>
          <div class="forecast-list">
            ${createForecastMarkup(city.forecast)}
          </div>
        </article>
      `;
    })
    .join('');
}

function setMainLoading(text = 'Получаем прогноз погоды...') {
  mainStatus.textContent = 'Загрузка...';
  mainWeatherCard.innerHTML = `
    <div class="weather-card__top">
      <h3 class="weather-location">Текущее местоположение</h3>
      <p class="weather-description">${text}</p>
    </div>
    <div class="forecast-list">
      <div class="forecast-day placeholder">Загрузка...</div>
      <div class="forecast-day placeholder">Загрузка...</div>
      <div class="forecast-day placeholder">Загрузка...</div>
    </div>
  `;
}

function setMainError(message) {
  mainStatus.textContent = 'Ошибка';
  mainWeatherCard.innerHTML = `
    <div class="weather-card__top">
      <h3 class="weather-location">Текущее местоположение</h3>
      <p class="weather-description">${message}</p>
    </div>
    <div class="forecast-list">
      <div class="forecast-day placeholder">—</div>
      <div class="forecast-day placeholder">—</div>
      <div class="forecast-day placeholder">—</div>
    </div>
  `;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
}

function loadState() {
  const rawState = localStorage.getItem(STORAGE_KEY);

  if (!rawState) return false;

  try {
    const parsedState = JSON.parse(rawState);

    appState.mainLocation = parsedState.mainLocation || null;
    appState.extraCities = parsedState.extraCities || [];

    return true;
  } catch (error) {
    console.error('Failed to parse saved state:', error);
    return false;
  }
}

function getFakeForecastByCoords(lat, lon) {
  const baseTemp = Math.round((Math.abs(lat) + Math.abs(lon)) % 15) + 5;

  return [
    { temp: baseTemp, description: 'Облачно' },
    { temp: baseTemp - 1, description: 'Небольшой дождь' },
    { temp: baseTemp - 2, description: 'Пасмурно' },
  ];
}

function fetchWeatherByCoords(lat, lon) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        title: 'Текущее местоположение',
        description: `Координаты: ${lat.toFixed(2)}, ${lon.toFixed(2)}`,
        forecast: getFakeForecastByCoords(lat, lon),
        coords: { lat, lon },
        source: 'geolocation',
      });
    }, 700);
  });
}

function requestGeolocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Геолокация не поддерживается вашим браузером'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        });
      },
      () => {
        reject(new Error('Доступ к геолокации отклонён'));
      }
    );
  });
}

async function initMainLocation() {
  try {
    setMainLoading('Запрашиваем доступ к геолокации...');

    const coords = await requestGeolocation();
    const weatherData = await fetchWeatherByCoords(coords.lat, coords.lon);

    appState.mainLocation = weatherData;
    saveState();
    renderMainWeather();
  } catch (error) {
    console.error(error);
    setMainError('Не удалось получить геолокацию. Введите город вручную.');
  }
}

function initApp() {
  const hasSavedState = loadState();

  renderMainWeather();
  renderExtraCities();

  if (hasSavedState && appState.mainLocation) {
    return;
  }

  initMainLocation();
}

refreshBtn.addEventListener('click', () => {
  if (appState.mainLocation?.coords) {
    initMainLocation();
    return;
  }

  renderMainWeather();
});

citiesList.addEventListener('click', (event) => {
  const removeBtn = event.target.closest('.remove-btn');

  if (!removeBtn) return;

  const cityId = Number(removeBtn.dataset.cityId);
  appState.extraCities = appState.extraCities.filter((city) => city.id !== cityId);
  saveState();
  renderExtraCities();
});

cityForm.addEventListener('submit', (event) => {
  event.preventDefault();
  formError.textContent = 'Ручное добавление города подключим на следующем шаге';
});

initApp();