const WEATHER_API_KEY = "67b1ec37311666efb72f8e30c78448dd";
const TMDB_API_KEY    = "0489085a7069a7c0af026c19045cc7aa";
const LASTFM_API_KEY = "9a2fee36f162b8a3479ad8139aabe026";

const MOOD_META = {
  happy:     { emoji: '😄', lastfmTag: 'happy',       tmdbGenres: [35, 10751] },
  sad:       { emoji: '😢', lastfmTag: 'sad',          tmdbGenres: [18, 10749] },
  chill:     { emoji: '😌', lastfmTag: 'chill',        tmdbGenres: [36, 99]    },
  energetic: { emoji: '⚡', lastfmTag: 'energetic',    tmdbGenres: [28, 12]    },
  romantic:  { emoji: '💕', lastfmTag: 'romantic',     tmdbGenres: [10749, 18] },
  anxious:   { emoji: '😰', lastfmTag: 'melancholic',  tmdbGenres: [53, 9648]  },
  focused:   { emoji: '🎯', lastfmTag: 'instrumental', tmdbGenres: [878, 53]   },
  nostalgic: { emoji: '🌙', lastfmTag: 'nostalgic',    tmdbGenres: [10751, 16] },
};

const WEATHER_THEMES = {
  sunny:    { blob1: '#FFD580,#FFAA00', blob2: '#FFF3B0,#FFD580', blob3: '#FFF8DC,#FFE680', bg: '#fffdf0', accent: '#f5a623', label: 'Sunny' },
  cloudy:   { blob1: '#B0C4DE,#778899', blob2: '#D3D3D3,#B0C4DE', blob3: '#E8E8E8,#D0D0D0', bg: '#f5f5f8', accent: '#7a8fa6', label: 'Cloudy' },
  rainy:    { blob1: '#74b9d4,#3a7bd5', blob2: '#a8d8ea,#74b9d4', blob3: '#cce8f4,#a8d8ea', bg: '#f0f7ff', accent: '#3a7bd5', label: 'Rainy' },
  stormy:   { blob1: '#5c5c8a,#2c2c54', blob2: '#8888aa,#5c5c8a', blob3: '#aaaacc,#8888aa', bg: '#f0f0f8', accent: '#5c5c8a', label: 'Stormy' },
  snowy:    { blob1: '#d4f1f9,#a9d8e5', blob2: '#e8f8fd,#d4f1f9', blob3: '#f5fdff,#e8f8fd', bg: '#f5fdff', accent: '#5bafd6', label: 'Snowy' },
  foggy:    { blob1: '#c9c9c9,#a0a0a0', blob2: '#dedede,#c9c9c9', blob3: '#ebebeb,#dedede', bg: '#f8f8f8', accent: '#888888', label: 'Foggy'  },
  night:    { blob1: '#2c1654,#12022f', blob2: '#4a2080,#2c1654', blob3: '#7b50aa,#4a2080', bg: '#0e0620', accent: '#a67ce6', label: 'Clear Night' },
  default:  { blob1: '#ffb3d1,#ff80b5', blob2: '#e9d5ff,#fbcfe8', blob3: '#ffd6e0,#fce7f3', bg: '#fff5f9', accent: '#e8306e', label: '' },
};

let currentMood     = null;
let currentLang     = { lang: 'en', lastfmTag: '', tmdb: 'en' };
let currentSong     = null;
let currentMovie    = null;
let songHistory     = [];
let movieHistory    = [];
let currentWeatherTheme = 'default';

function initTheme() {
  const saved = localStorage.getItem('vc_theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}
function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('vc_theme', next);
  updateThemeIcon(next);
}
function updateThemeIcon(t) {
  const icon = document.getElementById('themeIcon');
  if (icon) icon.className = t === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
}

function applyWeatherTheme(key) {
  currentWeatherTheme = key;
  const t = WEATHER_THEMES[key] || WEATHER_THEMES.default;

  const [b1a, b1b] = t.blob1.split(',');
  const [b2a, b2b] = t.blob2.split(',');
  const [b3a, b3b] = t.blob3.split(',');

  const blob1 = document.querySelector('.blob1');
  const blob2 = document.querySelector('.blob2');
  const blob3 = document.querySelector('.blob3');

  if (blob1) blob1.style.background = `radial-gradient(circle, ${b1a}, ${b1b})`;
  if (blob2) blob2.style.background = `radial-gradient(circle, ${b2a}, ${b2b})`;
  if (blob3) blob3.style.background = `radial-gradient(circle, ${b3a}, ${b3b})`;

  document.body.style.setProperty('--weather-bg', t.bg);
  document.body.style.background = `linear-gradient(135deg, ${t.bg} 0%, var(--bg) 100%)`;

  const wCard = document.getElementById('weatherCard');
  if (wCard) {
    wCard.style.borderColor = t.accent + '66';
    wCard.style.boxShadow   = `0 8px 32px ${t.accent}22`;
  }
}

function getWeatherThemeKey(code, isNight) {
  if (isNight && (code === 800)) return 'night';
  if (code === 800 || code === 801) return 'sunny';
  if (code >= 802 && code <= 804) return 'cloudy';
  if ((code >= 300 && code < 400) || (code >= 500 && code < 504)) return 'rainy';
  if (code === 511 || (code >= 600 && code < 700)) return 'snowy';
  if (code >= 200 && code < 300) return 'stormy';
  if (code >= 700 && code < 800) return 'foggy';
  return 'default';
}

function wttrCodeToTheme(code) {
  if (code === 113) return 800;
  if ([116,119].includes(code)) return 802;
  if ([122,143].includes(code)) return 804;
  if ([176,185,263,266,281,284,293,296].includes(code)) return 300;
  if ([299,302,305,308,353,356,359].includes(code)) return 501;
  if ([200,386,389,392,395].includes(code)) return 200;
  if ([179,182,227,230,323,326,329,332,335,338,350,368,371,374,377].includes(code)) return 601;
  if ([248,260].includes(code)) return 741;
  return 800;
}

async function fetchWeather() {
  const city = document.getElementById('cityInput').value.trim();
  if (!city) { showToast('Please enter a city name 🌍'); return; }
  const resultEl = document.getElementById('weatherResult');
  resultEl.innerHTML = '<div class="spinner"></div>';

  try {
    let data, themeKey;

    if (WEATHER_API_KEY === 'YOUR_OPENWEATHERMAP_KEY') {
      const res = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
      if (!res.ok) throw new Error('not found');
      const json = await res.json();
      const cur  = json.current_condition[0];
      const code = parseInt(cur.weatherCode);
      const hour = new Date().getHours();
      const isNight = hour < 6 || hour > 20;
      themeKey = getWeatherThemeKey(wttrCodeToTheme(code), isNight);

      data = {
        temp: Math.round(cur.temp_C),
        feels: Math.round(cur.FeelsLikeC),
        description: cur.weatherDesc[0].value,
        humidity: cur.humidity,
        windKph: cur.windspeedKmph,
        city: json.nearest_area[0].areaName[0].value + ', ' + json.nearest_area[0].country[0].value,
        icon: getWeatherEmoji(code),
      };
    } else {
      const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${WEATHER_API_KEY}&units=metric`);
      if (!res.ok) throw new Error('not found');
      const json = await res.json();
      const code = json.weather[0].id;
      const isNight = json.weather[0].icon?.endsWith('n');
      themeKey = getWeatherThemeKey(code, isNight);

      data = {
        temp: Math.round(json.main.temp),
        feels: Math.round(json.main.feels_like),
        description: json.weather[0].description,
        humidity: json.main.humidity,
        windKph: Math.round(json.wind.speed * 3.6),
        city: json.name + ', ' + json.sys.country,
        icon: getWeatherEmojiFromOWM(json.weather[0].icon),
      };
    }

    applyWeatherTheme(themeKey);
    renderWeather(data, themeKey);

  } catch (e) {
    resultEl.innerHTML = `<div class="weather-placeholder"><i class="fa-solid fa-circle-exclamation"></i><p>City not found. Try again!</p></div>`;
  }
}

function getWeatherEmoji(c) {
  if (c === 113) return '☀️';
  if ([116,119].includes(c)) return '⛅';
  if ([122,143].includes(c)) return '☁️';
  if (c >= 200 && c < 300) return '⛈️';
  if (c >= 300 && c < 400) return '🌦️';
  if (c >= 500 && c < 600) return '🌧️';
  if (c >= 600 && c < 700) return '❄️';
  if (c === 741 || c === 248 || c === 260) return '🌫️';
  return '🌤️';
}
function getWeatherEmojiFromOWM(icon) {
  const map = {'01d':'☀️','01n':'🌙','02d':'⛅','02n':'⛅','03d':'☁️','03n':'☁️','04d':'☁️','04n':'☁️','09d':'🌧️','09n':'🌧️','10d':'🌦️','10n':'🌦️','11d':'⛈️','11n':'⛈️','13d':'❄️','13n':'❄️','50d':'🌫️','50n':'🌫️'};
  return map[icon] || '🌤️';
}

function renderWeather(data, themeKey) {
  const t = WEATHER_THEMES[themeKey] || WEATHER_THEMES.default;
  document.getElementById('weatherCardIcon').textContent = data.icon;
  document.getElementById('weatherResult').innerHTML = `
    <div class="weather-display">
      <div class="weather-icon-big">${data.icon}</div>
      <div class="weather-temp" style="color:${t.accent}">${data.temp}°C</div>
      <div class="weather-city">${data.city}</div>
      <div class="weather-desc">${data.description}</div>
      <div class="weather-meta">
        🌡️ Feels ${data.feels}°C &nbsp;|&nbsp; 💧 ${data.humidity}% &nbsp;|&nbsp; 💨 ${data.windKph} km/h
      </div>
      ${t.label ? `<div class="weather-theme-badge" style="background:${t.accent}22;color:${t.accent}">${t.label} vibes 🎨</div>` : ''}
    </div>`;
}

// ── MOOD ─────────────────────────────────────────
function selectMood(btn) {
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentMood  = btn.dataset.mood;
  songHistory  = [];
  movieHistory = [];
  document.getElementById('moodStatus').textContent =
    `Feeling ${MOOD_META[currentMood].emoji} ${currentMood}!`;
  logMoodHistory(currentMood);
  getSong();
  getMovie();
}

// ── LANGUAGE ─────────────────────────────────────
function selectLanguage(btn) {
  document.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentLang = {
    lang:     btn.dataset.lang,
    lastfmTag: btn.dataset.lastfm,
    tmdb:     btn.dataset.tmdb,
  };
  songHistory  = [];
  movieHistory = [];
  const flag = btn.textContent.split(' ')[0];
  const name = btn.textContent.split(' ').slice(1).join(' ');
  document.getElementById('langStatus').textContent = `${flag} ${name} selected`;
  // Re-fetch suggestions with new language if mood already selected
  if (currentMood) { getSong(); getMovie(); }
}

// ── SONGS — Last.fm ───────────────────────────────
async function getSong() {
  if (!currentMood) return;
  const contentEl = document.getElementById('songContent');
  const actionsEl = document.getElementById('songActions');
  contentEl.innerHTML = '<div class="spinner"></div>';
  actionsEl.style.display = 'none';

  try {
    if (LASTFM_API_KEY === 'YOUR_LASTFM_KEY') throw new Error('no_key');

    // Build tag: combine language tag + mood tag for non-English
    const moodTag = MOOD_META[currentMood].lastfmTag;
    const langTag = currentLang.lastfmTag;
    const tag     = langTag ? langTag : moodTag; // language overrides for specificity
    const page    = Math.floor(Math.random() * 5) + 1;

    const res = await fetch(
      `https://ws.audioscrobbler.com/2.0/?method=tag.gettoptracks&tag=${encodeURIComponent(tag)}&api_key=${LASTFM_API_KEY}&format=json&limit=50&page=${page}`
    );
    if (!res.ok) throw new Error('api');
    const data   = await res.json();
    const tracks = data?.tracks?.track;
    if (!tracks || tracks.length === 0) throw new Error('empty');

    const available = tracks.filter(t => !songHistory.includes(t.name + '__' + t.artist?.name));
    const pool = available.length > 0 ? available : tracks;
    if (available.length === 0) songHistory = [];

    const track = pool[Math.floor(Math.random() * pool.length)];
    songHistory.push(track.name + '__' + track.artist?.name);
    currentSong = { name: track.name, artist: track.artist?.name || '', genre: tag };

    const img = track.image?.find(i => i.size === 'large')?.['#text'] || '';
    const hasImg = img && !img.includes('2a96cbd8b46e442fc41c2b86b821562f'); // skip lastfm placeholder

    contentEl.innerHTML = `
      <div class="suggestion-result">
        <div class="song-info">
          ${hasImg
            ? `<img src="${img}" class="song-art" alt="${track.name}" onerror="this.style.display='none'">`
            : `<div class="art-placeholder">🎵</div>`}
          <div class="song-details">
            <div class="song-name">${track.name}</div>
            <div class="song-artist">${track.artist?.name || ''}</div>
            <span class="song-genre">${tag}</span>
            ${track.url ? `<div style="margin-top:0.4rem"><a href="${track.url}" target="_blank" class="lastfm-link">▶ View on Last.fm</a></div>` : ''}
          </div>
        </div>
      </div>`;
    actionsEl.style.display = 'flex';

  } catch (e) {
    if (e.message === 'no_key') {
      contentEl.innerHTML = `<div class="suggestion-placeholder"><i class="fa-solid fa-key"></i>
        <p>Add your <strong>Last.fm API key</strong> in app.js<br>
        <a href="https://www.last.fm/api/account/create" target="_blank" class="key-link">Get a free key →</a></p></div>`;
    } else {
      contentEl.innerHTML = `<div class="suggestion-placeholder"><i class="fa-solid fa-music"></i><p>Couldn't load songs. Try again!</p></div>`;
    }
  }
}

// ── MOVIES — TMDB ─────────────────────────────────
async function getMovie() {
  if (!currentMood) return;
  const contentEl = document.getElementById('movieContent');
  const actionsEl = document.getElementById('movieActions');
  contentEl.innerHTML = '<div class="spinner"></div>';
  actionsEl.style.display = 'none';

  try {
    if (TMDB_API_KEY === 'YOUR_TMDB_KEY') throw new Error('no_key');

    const genres   = MOOD_META[currentMood].tmdbGenres.join('|');
    const langCode = currentLang.tmdb || 'en';
    const page     = Math.floor(Math.random() * 10) + 1;

    // with_original_language filters movies produced in that language
    const res = await fetch(
      `https://api.themoviedb.org/3/discover/movie?api_key=${TMDB_API_KEY}&with_genres=${genres}&with_original_language=${langCode}&sort_by=popularity.desc&page=${page}&vote_count.gte=50`
    );
    if (!res.ok) throw new Error('api');
    const data   = await res.json();
    const movies = data.results || [];
    if (movies.length === 0) throw new Error('empty');

    const available = movies.filter(m => !movieHistory.includes(m.id));
    const pool = available.length > 0 ? available : movies;
    if (available.length === 0) movieHistory = [];

    const movie = pool[Math.floor(Math.random() * pool.length)];
    movieHistory.push(movie.id);
    currentMovie = movie;

    const poster = movie.poster_path ? `https://image.tmdb.org/t/p/w185${movie.poster_path}` : null;
    const year   = (movie.release_date || '').slice(0, 4);
    const rating = movie.vote_average ? `⭐ ${parseFloat(movie.vote_average).toFixed(1)}/10` : '';

    contentEl.innerHTML = `
      <div class="suggestion-result">
        <div class="movie-info">
          ${poster
            ? `<img src="${poster}" class="movie-poster" alt="${movie.title}" onerror="this.style.display='none'">`
            : `<div class="art-placeholder" style="width:56px;height:84px;border-radius:10px;">🎬</div>`}
          <div class="movie-details">
            <div class="movie-name">${movie.title}</div>
            <div class="movie-year">${year} ${rating}</div>
            <div class="movie-overview">${movie.overview || ''}</div>
          </div>
        </div>
      </div>`;
    actionsEl.style.display = 'flex';

  } catch (e) {
    if (e.message === 'no_key') {
      contentEl.innerHTML = `<div class="suggestion-placeholder"><i class="fa-solid fa-key"></i>
        <p>Add your <strong>TMDB API key</strong> in app.js<br>
        <a href="https://www.themoviedb.org/settings/api" target="_blank" class="key-link">Get a free key →</a></p></div>`;
    } else {
      contentEl.innerHTML = `<div class="suggestion-placeholder"><i class="fa-solid fa-film"></i><p>No results for this combination. Try another language!</p></div>`;
    }
  }
}

// ── SAVE ─────────────────────────────────────────
function saveSuggestion() {
  if (!currentSong || !currentMovie) { showToast('No suggestion to save yet!'); return; }
  const saved = getSavedVibes();
  saved.unshift({
    id: Date.now(), mood: currentMood,
    lang: currentLang.lang,
    song:  currentSong,
    movie: { title: currentMovie.title, year: (currentMovie.release_date || '').slice(0,4), rating: currentMovie.vote_average },
    date: new Date().toLocaleString(),
  });
  localStorage.setItem('vc_saved', JSON.stringify(saved));
  showToast('Saved to your collection 💕');
}
function getSavedVibes() {
  try { return JSON.parse(localStorage.getItem('vc_saved')) || []; } catch { return []; }
}

// ── SAVED PAGE ────────────────────────────────────
function loadSavedPage() {
  const saved = getSavedVibes();
  const grid  = document.getElementById('savedGrid');
  const empty = document.getElementById('emptyState');
  const count = document.getElementById('savedCount');
  count.textContent = `${saved.length} saved vibe${saved.length !== 1 ? 's' : ''}`;
  if (saved.length === 0) { grid.style.display='none'; empty.style.display='block'; return; }
  empty.style.display = 'none'; grid.style.display = 'grid';
  grid.innerHTML = saved.map(item => `
    <div class="saved-card" id="card-${item.id}">
      <div class="saved-card-header">
        <span class="saved-mood-badge">${MOOD_META[item.mood]?.emoji || '✨'} ${item.mood}</span>
        <button class="btn-delete" onclick="deleteVibe(${item.id})"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="saved-row">
        <span class="saved-row-icon">🎵</span>
        <div class="saved-row-text">
          <div class="saved-row-name">${item.song.name}</div>
          <div class="saved-row-sub">${item.song.artist}</div>
        </div>
      </div>
      <div class="saved-row">
        <span class="saved-row-icon">🎬</span>
        <div class="saved-row-text">
          <div class="saved-row-name">${item.movie.title}</div>
          <div class="saved-row-sub">${item.movie.year}${item.movie.rating ? ' · ⭐ ' + parseFloat(item.movie.rating).toFixed(1) : ''}</div>
        </div>
      </div>
      <div class="saved-date">${item.date}</div>
    </div>`).join('');
}
function deleteVibe(id) {
  localStorage.setItem('vc_saved', JSON.stringify(getSavedVibes().filter(v => v.id !== id)));
  loadSavedPage(); showToast('Removed 🗑️');
}
function clearAll() {
  if (!confirm('Clear all saved vibes?')) return;
  localStorage.removeItem('vc_saved'); loadSavedPage(); showToast('All cleared!');
}

// ── MOOD HISTORY & STATS ──────────────────────────
function logMoodHistory(mood) {
  const h = getMoodHistory();
  h.push({ mood, time: new Date().toLocaleString() });
  localStorage.setItem('vc_mood_history', JSON.stringify(h));
}
function getMoodHistory() {
  try { return JSON.parse(localStorage.getItem('vc_mood_history')) || []; } catch { return []; }
}
function loadStatsPage() {
  const history = getMoodHistory();
  const saved   = getSavedVibes();
  const counts  = {};
  history.forEach(h => { counts[h.mood] = (counts[h.mood] || 0) + 1; });
  document.getElementById('totalCheckins').textContent = history.length;
  document.getElementById('totalSaved').textContent    = saved.length;
  let topMood = null, topCount = 0;
  Object.entries(counts).forEach(([m,c]) => { if (c > topCount) { topMood=m; topCount=c; } });
  if (topMood) {
    document.getElementById('topMoodEmoji').textContent = MOOD_META[topMood]?.emoji || '—';
    document.getElementById('topMoodName').textContent  = topMood;
  }
  const today = history.filter(h => h.time.startsWith(new Date().toLocaleDateString())).pop();
  if (today) {
    document.getElementById('vibeBig').textContent = `${MOOD_META[today.mood]?.emoji||''} ${today.mood}`;
    document.getElementById('vibeSub').textContent = `Last logged at ${today.time}`;
  }
  renderBarChart(counts); renderHistoryList(history);
}
function renderBarChart(counts) {
  const el = document.getElementById('barChart');
  const empty = document.getElementById('chartEmpty');
  if (!Object.keys(counts).length) { empty.style.display='block'; return; }
  empty.style.display = 'none';
  const max = Math.max(...Object.values(counts));
  el.innerHTML = Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([mood,count]) => `
    <div class="bar-row">
      <div class="bar-label">${MOOD_META[mood]?.emoji||''} ${mood}</div>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round((count/max)*100)}%"></div></div>
      <div class="bar-count">${count}</div>
    </div>`).join('');
}
function renderHistoryList(history) {
  const el = document.getElementById('historyList');
  if (!history.length) { el.innerHTML='<p class="chart-empty">No history yet.</p>'; return; }
  el.innerHTML = [...history].reverse().slice(0,30).map(h => `
    <div class="history-item">
      <span class="history-item-emoji">${MOOD_META[h.mood]?.emoji||'✨'}</span>
      <span class="history-item-mood">${h.mood}</span>
      <span class="history-item-time">${h.time}</span>
    </div>`).join('');
}
function clearMoodHistory() {
  if (!confirm('Clear mood history?')) return;
  localStorage.removeItem('vc_mood_history'); loadStatsPage(); showToast('History cleared!');
}

// ── TOAST ────────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

// ── INIT ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  const ci = document.getElementById('cityInput');
  if (ci) ci.addEventListener('keydown', e => { if (e.key === 'Enter') fetchWeather(); });
});