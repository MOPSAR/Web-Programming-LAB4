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
  selectedCity: null,
  citySuggestions: [],
};

let debounceTimer = null;

function formatDayName(index) {
  if (index === 0) return 'Сегодня';
  if (index === 1) return 'Завтра';
  return 'Послезавтра';
}

function formatDateLabel(dateString) {
  const date = new Date(dateString);

  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  });
}

function getWeatherDescription(code) {
  const weatherCodes = {
    0: 'Ясно',
    1: 'Преимущественно ясно',
    2: 'Переменная облачность',
    3: 'Пасмурно',
    45: 'Туман',
    48: 'Иней',
    51: 'Слабая морось',
    53: 'Морось',
    55: 'Сильная морось',
    56: 'Ледяная морось',
    57: 'Сильная ледяная морось',
    61: 'Слабый дождь',
    63: 'Дождь',
    65: 'Сильный дождь',
    66: 'Ледяной дождь',
    67: 'Сильный ледяной дождь',
    71: 'Слабый снег',
    73: 'Снег',
    75: 'Сильный снег',
    77: 'Снежные зёрна',
    80: 'Кратковременный дождь',
    81: 'Ливень',
    82: 'Сильный ливень',
    85: 'Слабый снегопад',
    86: 'Сильный снегопад',
    95: 'Гроза',
    96: 'Гроза с градом',
    99: 'Сильная гроза с градом',
  };

  return weatherCodes[code] || 'Неизвестно';
}

function createPlaceholderForecastMarkup() {
  return `
    <div class="forecast-day placeholder">
      <p class="forecast-label">Сегодня</p>
      <p class="forecast-temp">—</p>
      <p class="forecast-text">Нет данных</p>
    </div>
    <div class="forecast-day placeholder">
      <p class="forecast-label">Завтра</p>
      <p class="forecast-temp">—</p>
      <p class="forecast-text">Нет данных</p>
    </div>
    <div class="forecast-day placeholder">
      <p class="forecast-label">Послезавтра</p>
      <p class="forecast-temp">—</p>
      <p class="forecast-text">Нет данных</p>
    </div>
  `;
}

function createLoadingForecastMarkup() {
  return `
    <div class="forecast-day placeholder">
      <p class="forecast-label">Сегодня</p>
      <p class="forecast-temp">...</p>
      <p class="forecast-text">Загрузка...</p>
    </div>
    <div class="forecast-day placeholder">
      <p class="forecast-label">Завтра</p>
      <p class="forecast-temp">...</p>
      <p class="forecast-text">Загрузка...</p>
    </div>
    <div class="forecast-day placeholder">
      <p class="forecast-label">Послезавтра</p>
      <p class="forecast-temp">...</p>
      <p class="forecast-text">Загрузка...</p>
    </div>
  `;
}

function createErrorForecastMarkup() {
  return `
    <div class="forecast-day placeholder">
      <p class="forecast-label">Сегодня</p>
      <p class="forecast-temp">—</p>
      <p class="forecast-text">Ошибка</p>
    </div>
    <div class="forecast-day placeholder">
      <p class="forecast-label">Завтра</p>
      <p class="forecast-temp">—</p>
      <p class="forecast-text">Ошибка</p>
    </div>
    <div class="forecast-day placeholder">
      <p class="forecast-label">Послезавтра</p>
      <p class="forecast-temp">—</p>
      <p class="forecast-text">Ошибка</p>
    </div>
  `;
}

function createForecastMarkup(forecast) {
  return forecast
    .map((day, index) => {
      return `
        <div class="forecast-day">
          <p class="forecast-label">${formatDayName(index)}</p>
          <p class="forecast-date">${formatDateLabel(day.date)}</p>
          <p class="forecast-temp">${day.temp}°C</p>
          <p class="forecast-text">${day.description}</p>
        </div>
      `;
    })
    .join('');
}

function renderSuggestions() {
  if (!appState.citySuggestions.length) {
    suggestions.innerHTML = '';
    return;
  }

  suggestions.innerHTML = appState.citySuggestions
    .map((city, index) => {
      const region = city.admin1 ? `, ${city.admin1}` : '';
      const country = city.country ? `, ${city.country}` : '';

      return `
        <li>
          <button
            type="button"
            class="suggestion-btn"
            data-suggestion-index="${index}"
          >
            ${city.name}${region}${country}
          </button>
        </li>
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
        <p class="weather-description">
          Разрешите доступ к геолокации или введите город вручную
        </p>
      </div>
      <div class="forecast-list">
        ${createPlaceholderForecastMarkup()}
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
        <p class="empty-card__hint">Добавьте минимум два города для полной функциональности</p>
      </article>
    `;
    return;
  }

  citiesList.innerHTML = appState.extraCities
    .map((city) => {
      const forecastMarkup = city.hasError
        ? createErrorForecastMarkup()
        : createForecastMarkup(city.forecast);

      const descriptionText = city.hasError
        ? 'Не удалось обновить прогноз для этого города'
        : city.description;

      return `
        <article class="city-card">
          <div class="city-card__head">
            <div>
              <h3 class="city-name">${city.title}</h3>
              <p class="city-source">Дополнительный город</p>
            </div>
            <button class="remove-btn" type="button" data-city-id="${city.id}">
              Удалить
            </button>
          </div>
          <p class="weather-description">${descriptionText}</p>
          <div class="forecast-list">
            ${forecastMarkup}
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
      ${createLoadingForecastMarkup()}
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
      ${createErrorForecastMarkup()}
    </div>
  `;
}

function setExtraCitiesLoading() {
  if (!appState.extraCities.length) return;

  citiesList.innerHTML = appState.extraCities
    .map((city) => {
      return `
        <article class="city-card">
          <div class="city-card__head">
            <div>
              <h3 class="city-name">${city.title}</h3>
              <p class="city-source">Дополнительный город</p>
            </div>
            <button class="remove-btn" type="button" data-city-id="${city.id}">
              Удалить
            </button>
          </div>
          <p class="weather-description">Обновляем прогноз...</p>
          <div class="forecast-list">
            ${createLoadingForecastMarkup()}
          </div>
        </article>
      `;
    })
    .join('');
}

function saveState() {
  const dataToSave = {
    mainLocation: appState.mainLocation,
    extraCities: appState.extraCities,
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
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

function buildForecastFromApi(data) {
  const dates = data.daily.time.slice(0, 3);
  const maxTemps = data.daily.temperature_2m_max.slice(0, 3);
  const minTemps = data.daily.temperature_2m_min.slice(0, 3);
  const weatherCodes = data.daily.weather_code.slice(0, 3);

  return maxTemps.map((maxTemp, index) => {
    const minTemp = minTemps[index];
    const avgTemp = Math.round((maxTemp + minTemp) / 2);

    return {
      date: dates[index],
      temp: avgTemp,
      description: getWeatherDescription(weatherCodes[index]),
    };
  });
}

function buildLocationTitle(city) {
  const region = city.admin1 ? `, ${city.admin1}` : '';
  const country = city.country ? `, ${city.country}` : '';
  return `${city.name}${region}${country}`;
}

function buildLocationDescription(city) {
  const parts = [];

  if (city.admin1) {
    parts.push(city.admin1);
  }

  if (city.country) {
    parts.push(city.country);
  }

  parts.push('Прогноз на сегодня и 2 следующих дня');

  return parts.join(' • ');
}

function clearCityInput() {
  cityInput.value = '';
  appState.selectedCity = null;
  appState.citySuggestions = [];
  formError.textContent = '';
  renderSuggestions();
}

function isSameLocation(first, second) {
  return (
    first.name === second.name &&
    Number(first.latitude).toFixed(3) === Number(second.latitude).toFixed(3) &&
    Number(first.longitude).toFixed(3) === Number(second.longitude).toFixed(3)
  );
}

function hasDuplicateCity(city) {
  const isMainManualCity =
    appState.mainLocation &&
    appState.mainLocation.source === 'manual' &&
    isSameLocation(
      {
        name: appState.mainLocation.cityName,
        latitude: appState.mainLocation.latitude,
        longitude: appState.mainLocation.longitude,
      },
      city
    );

  const existsInExtra = appState.extraCities.some((extraCity) =>
    isSameLocation(
      {
        name: extraCity.cityName,
        latitude: extraCity.latitude,
        longitude: extraCity.longitude,
      },
      city
    )
  );

  return isMainManualCity || existsInExtra;
}

async function fetchWeatherByCoords(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=3`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Не удалось получить данные о погоде');
  }

  const data = await response.json();

  return {
    forecast: buildForecastFromApi(data),
    coords: { lat, lon },
  };
}

async function searchCities(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=ru&format=json`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Не удалось получить список городов');
  }

  const data = await response.json();
  return data.results || [];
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

    appState.mainLocation = {
      title: 'Текущее местоположение',
      description: 'Прогноз на сегодня и 2 следующих дня',
      forecast: weatherData.forecast,
      coords: weatherData.coords,
      source: 'geolocation',
    };

    saveState();
    renderMainWeather();
  } catch (error) {
    console.error(error);
    setMainError('Не удалось получить геолокацию. Введите город вручную.');
  }
}

async function updateManualMainLocation() {
  if (!appState.mainLocation || appState.mainLocation.source !== 'manual') {
    return;
  }

  try {
    setMainLoading('Обновляем прогноз для выбранного города...');

    const weatherData = await fetchWeatherByCoords(
      appState.mainLocation.latitude,
      appState.mainLocation.longitude
    );

    appState.mainLocation = {
      ...appState.mainLocation,
      forecast: weatherData.forecast,
      coords: weatherData.coords,
    };

    saveState();
    renderMainWeather();
  } catch (error) {
    console.error(error);
    setMainError('Не удалось обновить прогноз для выбранного города.');
  }
}

async function refreshExtraCities() {
  if (!appState.extraCities.length) return;

  setExtraCitiesLoading();

  const updatedCities = await Promise.all(
    appState.extraCities.map(async (city) => {
      try {
        const weatherData = await fetchWeatherByCoords(city.latitude, city.longitude);

        return {
          ...city,
          forecast: weatherData.forecast,
          coords: weatherData.coords,
          hasError: false,
        };
      } catch (error) {
        console.error(error);

        return {
          ...city,
          hasError: true,
        };
      }
    })
  );

  appState.extraCities = updatedCities;
  saveState();
  renderExtraCities();
}

async function refreshAllWeather() {
  refreshBtn.disabled = true;
  refreshBtn.textContent = 'Обновление...';

  try {
    if (appState.mainLocation?.source === 'geolocation') {
      await initMainLocation();
    } else if (appState.mainLocation?.source === 'manual') {
      await updateManualMainLocation();
    }

    await refreshExtraCities();
  } finally {
    refreshBtn.disabled = false;
    refreshBtn.textContent = 'Обновить';
  }
}

async function applySelectedCityAsMain(city) {
  setMainLoading('Получаем прогноз для выбранного города...');
  formError.textContent = '';

  try {
    const weatherData = await fetchWeatherByCoords(city.latitude, city.longitude);

    appState.mainLocation = {
      title: buildLocationTitle(city),
      description: buildLocationDescription(city),
      forecast: weatherData.forecast,
      coords: weatherData.coords,
      source: 'manual',
      cityName: city.name,
      latitude: city.latitude,
      longitude: city.longitude,
      country: city.country || '',
      admin1: city.admin1 || '',
    };

    saveState();
    renderMainWeather();
    clearCityInput();
  } catch (error) {
    console.error(error);
    setMainError('Не удалось загрузить погоду для выбранного города.');
  }
}

async function addSelectedCityToList(city) {
  formError.textContent = '';

  if (hasDuplicateCity(city)) {
    formError.textContent = 'Этот город уже добавлен.';
    return;
  }

  try {
    const weatherData = await fetchWeatherByCoords(city.latitude, city.longitude);

    const cityCard = {
      id: Date.now(),
      title: buildLocationTitle(city),
      description: buildLocationDescription(city),
      forecast: weatherData.forecast,
      coords: weatherData.coords,
      cityName: city.name,
      latitude: city.latitude,
      longitude: city.longitude,
      country: city.country || '',
      admin1: city.admin1 || '',
      source: 'extra',
      hasError: false,
    };

    appState.extraCities.push(cityCard);
    saveState();
    renderExtraCities();
    clearCityInput();
  } catch (error) {
    console.error(error);
    formError.textContent = 'Не удалось загрузить погоду для дополнительного города.';
  }
}

function initApp() {
  const hasSavedState = loadState();

  renderMainWeather();
  renderExtraCities();
  renderSuggestions();

  if (hasSavedState && appState.mainLocation) {
    return;
  }

  initMainLocation();
}

refreshBtn.addEventListener('click', async () => {
  await refreshAllWeather();
});

citiesList.addEventListener('click', (event) => {
  const removeBtn = event.target.closest('.remove-btn');

  if (!removeBtn) return;

  const cityId = Number(removeBtn.dataset.cityId);
  appState.extraCities = appState.extraCities.filter((city) => city.id !== cityId);
  saveState();
  renderExtraCities();
});

suggestions.addEventListener('click', (event) => {
  const button = event.target.closest('.suggestion-btn');

  if (!button) return;

  const index = Number(button.dataset.suggestionIndex);
  const selectedCity = appState.citySuggestions[index];

  if (!selectedCity) return;

  appState.selectedCity = selectedCity;
  cityInput.value = buildLocationTitle(selectedCity);
  formError.textContent = '';
  appState.citySuggestions = [];
  renderSuggestions();
});

cityInput.addEventListener('input', () => {
  const value = cityInput.value.trim();

  appState.selectedCity = null;
  formError.textContent = '';

  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  if (value.length < 2) {
    appState.citySuggestions = [];
    renderSuggestions();
    return;
  }

  debounceTimer = setTimeout(async () => {
    try {
      const cities = await searchCities(value);
      appState.citySuggestions = cities;
      renderSuggestions();

      if (!cities.length) {
        formError.textContent = 'Город не найден. Выберите существующий вариант из списка.';
      }
    } catch (error) {
      console.error(error);
      appState.citySuggestions = [];
      renderSuggestions();
      formError.textContent = 'Не удалось загрузить подсказки городов.';
    }
  }, 400);
});

cityForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!appState.selectedCity) {
    formError.textContent = 'Выберите существующий город из выпадающего списка.';
    return;
  }

  if (!appState.mainLocation) {
    await applySelectedCityAsMain(appState.selectedCity);
    return;
  }

  await addSelectedCityToList(appState.selectedCity);
});

initApp();