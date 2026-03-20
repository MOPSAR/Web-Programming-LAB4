const refreshBtn = document.getElementById('refreshBtn');
const cityForm = document.getElementById('cityForm');
const cityInput = document.getElementById('cityInput');
const suggestions = document.getElementById('suggestions');
const formError = document.getElementById('formError');
const mainStatus = document.getElementById('mainStatus');
const mainWeatherCard = document.getElementById('mainWeatherCard');
const citiesList = document.getElementById('citiesList');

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
        <p class="weather-description">Данные о погоде пока не получены</p>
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

function setMainLoading() {
  mainStatus.textContent = 'Загрузка...';
  mainWeatherCard.innerHTML = `
    <div class="weather-card__top">
      <h3 class="weather-location">Текущее местоположение</h3>
      <p class="weather-description">Получаем прогноз погоды...</p>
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

function initDemoData() {
  appState.mainLocation = {
    title: 'Текущее местоположение',
    description: 'Пример отображения прогноза на 3 дня',
    forecast: [
      { temp: 12, description: 'Облачно' },
      { temp: 10, description: 'Небольшой дождь' },
      { temp: 9, description: 'Пасмурно' },
    ],
  };

  appState.extraCities = [
    {
      id: 1,
      title: 'Москва',
      description: 'Тестовая карточка дополнительного города',
      forecast: [
        { temp: 8, description: 'Ясно' },
        { temp: 7, description: 'Облачно' },
        { temp: 6, description: 'Дождь' },
      ],
    },
  ];
}

function initApp() {
  initDemoData();
  renderMainWeather();
  renderExtraCities();
}

refreshBtn.addEventListener('click', () => {
  setMainLoading();

  setTimeout(() => {
    renderMainWeather();
  }, 500);
});

citiesList.addEventListener('click', (event) => {
  const removeBtn = event.target.closest('.remove-btn');

  if (!removeBtn) return;

  const cityId = Number(removeBtn.dataset.cityId);
  appState.extraCities = appState.extraCities.filter((city) => city.id !== cityId);
  renderExtraCities();
});

cityForm.addEventListener('submit', (event) => {
  event.preventDefault();
  formError.textContent = 'Добавление города подключим на следующем шаге';
});

initApp();