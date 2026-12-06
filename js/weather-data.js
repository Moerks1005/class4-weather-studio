(function (global) {
  'use strict';

  var WeatherStudio = (global.WeatherStudio = global.WeatherStudio || {});

  var MAX_WEATHERS_PER_DAY = 3;

  var DAYS = [
    { id: 'mon', short: 'Mon', full: 'Monday' },
    { id: 'tue', short: 'Tue', full: 'Tuesday' },
    { id: 'wed', short: 'Wed', full: 'Wednesday' },
    { id: 'thu', short: 'Thu', full: 'Thursday' },
    { id: 'fri', short: 'Fri', full: 'Friday' },
    { id: 'sat', short: 'Sat', full: 'Saturday' },
    { id: 'sun', short: 'Sun', full: 'Sunday' }
  ];

  var WEATHERS = [
    {
      id: 'sunny',
      label: 'sunny',
      sentence: 'It will be sunny.',
      emoji: '☀️',
      color: '#F59E0B',
      bg: '#FEF3C7',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<g stroke="#F59E0B" stroke-width="4.5" stroke-linecap="round">' +
        '<line x1="32" y1="6" x2="32" y2="14"/>' +
        '<line x1="32" y1="50" x2="32" y2="58"/>' +
        '<line x1="6" y1="32" x2="14" y2="32"/>' +
        '<line x1="50" y1="32" x2="58" y2="32"/>' +
        '<line x1="13.6" y1="13.6" x2="19.3" y2="19.3"/>' +
        '<line x1="44.7" y1="44.7" x2="50.4" y2="50.4"/>' +
        '<line x1="50.4" y1="13.6" x2="44.7" y2="19.3"/>' +
        '<line x1="19.3" y1="44.7" x2="13.6" y2="50.4"/>' +
        '</g>' +
        '<circle cx="32" cy="32" r="14" fill="#FBBF24" stroke="#F59E0B" stroke-width="2.5"/>' +
        '<circle cx="27" cy="27" r="4" fill="#FEF08A" opacity="0.85"/>' +
        '</svg>'
    },
    {
      id: 'partly_cloudy',
      label: 'partly cloudy',
      sentence: 'It will be partly cloudy.',
      emoji: '⛅',
      color: '#D97706',
      bg: '#FFEDD5',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<g stroke="#F59E0B" stroke-width="3.6" stroke-linecap="round">' +
        '<line x1="40" y1="6" x2="40" y2="11"/>' +
        '<line x1="54" y1="22" x2="59" y2="22"/>' +
        '<line x1="50" y1="11" x2="53.5" y2="7.5"/>' +
        '<line x1="27" y1="10" x2="30.5" y2="13.5"/>' +
        '<line x1="50" y1="32" x2="53.5" y2="35.5"/>' +
        '</g>' +
        '<circle cx="40" cy="22" r="11" fill="#FBBF24" stroke="#F59E0B" stroke-width="2.2"/>' +
        '<path d="M15 50h29a10.5 10.5 0 0 0 1.4-20.9A13.5 13.5 0 0 0 19.2 25a10.5 10.5 0 0 0-4.2 25z" fill="#F8FAFC" stroke="#64748B" stroke-width="2.6" stroke-linejoin="round"/>' +
        '</svg>'
    },
    {
      id: 'cloudy',
      label: 'cloudy',
      sentence: 'It will be cloudy.',
      emoji: '☁️',
      color: '#64748B',
      bg: '#F1F5F9',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<path d="M22 46h26a11 11 0 0 0 1.4-21.9A14 14 0 0 0 22.8 20a11 11 0 0 0-.8 26z" fill="#CBD5E1" stroke="#94A3B8" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<path d="M16 49h27a10 10 0 0 0 1.2-19.9A13 13 0 0 0 19.6 25a10 10 0 0 0-3.6 24z" fill="#F8FAFC" stroke="#64748B" stroke-width="2.5" stroke-linejoin="round"/>' +
        '</svg>'
    },
    {
      id: 'rainy',
      label: 'rainy',
      sentence: 'It will be rainy.',
      emoji: '🌧️',
      color: '#2563EB',
      bg: '#DBEAFE',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<path d="M16 39h29a10 10 0 0 0 1.5-19.9A13.5 13.5 0 0 0 20.5 15a10.5 10.5 0 0 0-4.5 24z" fill="#E2E8F0" stroke="#64748B" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<g fill="#3B82F6">' +
        '<path d="M21 44c0 0-4 6.5-4 9a4 4 0 0 0 8 0c0-2.5-4-9-4-9z"/>' +
        '<path d="M33 46c0 0-4 6.5-4 9a4 4 0 0 0 8 0c0-2.5-4-9-4-9z"/>' +
        '<path d="M45 44c0 0-4 6.5-4 9a4 4 0 0 0 8 0c0-2.5-4-9-4-9z"/>' +
        '</g>' +
        '</svg>'
    },
    {
      id: 'snowy',
      label: 'snowy',
      sentence: 'It will be snowy.',
      emoji: '❄️',
      color: '#0284C7',
      bg: '#E0F2FE',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<path d="M16 37h29a10 10 0 0 0 1.5-19.9A13.5 13.5 0 0 0 20.5 13a10.5 10.5 0 0 0-4.5 24z" fill="#F0F9FF" stroke="#38BDF8" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<g stroke="#0284C7" stroke-width="2.6" stroke-linecap="round">' +
        '<line x1="21" y1="43" x2="21" y2="55"/>' +
        '<line x1="15.8" y1="46" x2="26.2" y2="52"/>' +
        '<line x1="26.2" y1="46" x2="15.8" y2="52"/>' +
        '<line x1="34" y1="46" x2="34" y2="58"/>' +
        '<line x1="28.8" y1="49" x2="39.2" y2="55"/>' +
        '<line x1="39.2" y1="49" x2="28.8" y2="55"/>' +
        '<line x1="46" y1="42" x2="46" y2="52"/>' +
        '<line x1="41.7" y1="44.5" x2="50.3" y2="49.5"/>' +
        '<line x1="50.3" y1="44.5" x2="41.7" y2="49.5"/>' +
        '</g>' +
        '</svg>'
    },
    {
      id: 'windy',
      label: 'windy',
      sentence: 'It will be windy.',
      emoji: '💨',
      color: '#0D9488',
      bg: '#CCFBF1',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<g fill="none" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="M8 24h33a7 7 0 1 0-6.5-9.5" stroke="#14B8A6"/>' +
        '<path d="M6 34h44a7.5 7.5 0 1 1-6.5 11.2" stroke="#0D9488"/>' +
        '<path d="M12 44h20a5.5 5.5 0 1 1-4.8 8.2" stroke="#2DD4BF"/>' +
        '</g>' +
        '<circle cx="15" cy="17" r="2.5" fill="#5EEAD4"/>' +
        '<circle cx="52" cy="22" r="2.5" fill="#5EEAD4"/>' +
        '</svg>'
    },
    {
      id: 'stormy',
      label: 'stormy',
      sentence: 'It will be stormy.',
      emoji: '⛈️',
      color: '#7C3AED',
      bg: '#EDE9FE',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<path d="M15 37h31a10 10 0 0 0 1.5-19.9A13.5 13.5 0 0 0 21 13a10.5 10.5 0 0 0-6 24z" fill="#64748B" stroke="#334155" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<polygon points="34,35 23,49 31,49 27,60 42,44 34,44 39,35" fill="#FACC15" stroke="#D97706" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M18 44c0 0-2.8 4.8-2.8 6.8a2.8 2.8 0 0 0 5.6 0c0-2-2.8-6.8-2.8-6.8z" fill="#38BDF8"/>' +
        '<path d="M47 44c0 0-2.8 4.8-2.8 6.8a2.8 2.8 0 0 0 5.6 0c0-2-2.8-6.8-2.8-6.8z" fill="#38BDF8"/>' +
        '</svg>'
    },
    {
      id: 'foggy',
      label: 'foggy',
      sentence: 'It will be foggy.',
      emoji: '🌫️',
      color: '#475569',
      bg: '#E2E8F0',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<path d="M17 34h28a9 9 0 0 0 1.2-17.9A12 12 0 0 0 22.4 13a9.5 9.5 0 0 0-5.4 21z" fill="#E2E8F0" stroke="#94A3B8" stroke-width="2.5" stroke-linejoin="round"/>' +
        '<g stroke-width="4.5" stroke-linecap="round">' +
        '<line x1="10" y1="41" x2="54" y2="41" stroke="#94A3B8"/>' +
        '<line x1="14" y1="49" x2="48" y2="49" stroke="#64748B"/>' +
        '<line x1="10" y1="57" x2="52" y2="57" stroke="#CBD5E1"/>' +
        '</g>' +
        '</svg>'
    },
    {
      id: 'hot',
      label: 'hot',
      sentence: 'It will be hot.',
      emoji: '🥵',
      color: '#DC2626',
      bg: '#FEE2E2',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<rect x="24" y="8" width="12" height="34" rx="6" fill="#F8FAFC" stroke="#475569" stroke-width="2.6"/>' +
        '<circle cx="30" cy="46" r="11" fill="#F8FAFC" stroke="#475569" stroke-width="2.6"/>' +
        '<rect x="27" y="14" width="6" height="30" rx="3" fill="#EF4444"/>' +
        '<circle cx="30" cy="46" r="7.5" fill="#EF4444"/>' +
        '<g stroke="#F97316" stroke-width="3" stroke-linecap="round">' +
        '<path d="M44 16c2.5 2 2.5 5 0 7"/>' +
        '<path d="M50 13c3.2 3 3.2 9 0 12"/>' +
        '<line x1="14" y1="18" x2="18" y2="18"/>' +
        '<line x1="14" y1="26" x2="18" y2="26"/>' +
        '<line x1="14" y1="34" x2="18" y2="34"/>' +
        '</g>' +
        '</svg>'
    },
    {
      id: 'warm',
      label: 'warm',
      sentence: 'It will be warm.',
      emoji: '🌡️',
      color: '#EA580C',
      bg: '#FFEDD5',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<rect x="22" y="8" width="12" height="34" rx="6" fill="#F8FAFC" stroke="#475569" stroke-width="2.6"/>' +
        '<circle cx="28" cy="46" r="11" fill="#F8FAFC" stroke="#475569" stroke-width="2.6"/>' +
        '<rect x="25" y="24" width="6" height="20" rx="3" fill="#F97316"/>' +
        '<circle cx="28" cy="46" r="7.5" fill="#F97316"/>' +
        '<circle cx="47" cy="21" r="6.5" fill="#FBBF24" stroke="#F59E0B" stroke-width="2"/>' +
        '<g stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round">' +
        '<line x1="47" y1="9" x2="47" y2="12"/>' +
        '<line x1="47" y1="30" x2="47" y2="33"/>' +
        '<line x1="56" y1="21" x2="59" y2="21"/>' +
        '<line x1="53" y1="15" x2="55.5" y2="12.5"/>' +
        '<line x1="53" y1="27" x2="55.5" y2="29.5"/>' +
        '</g>' +
        '</svg>'
    },
    {
      id: 'cold',
      label: 'cold',
      sentence: 'It will be cold.',
      emoji: '🥶',
      color: '#0284C7',
      bg: '#E0F2FE',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<rect x="22" y="8" width="12" height="34" rx="6" fill="#F8FAFC" stroke="#475569" stroke-width="2.6"/>' +
        '<circle cx="28" cy="46" r="11" fill="#F8FAFC" stroke="#475569" stroke-width="2.6"/>' +
        '<rect x="25" y="34" width="6" height="10" rx="3" fill="#38BDF8"/>' +
        '<circle cx="28" cy="46" r="7.5" fill="#0284C7"/>' +
        '<g stroke="#0EA5E9" stroke-width="2.8" stroke-linecap="round">' +
        '<line x1="47" y1="14" x2="47" y2="30"/>' +
        '<line x1="40" y1="18" x2="54" y2="26"/>' +
        '<line x1="54" y1="18" x2="40" y2="26"/>' +
        '</g>' +
        '</svg>'
    },
    {
      id: 'frosty',
      label: 'frosty',
      sentence: 'It will be frosty.',
      emoji: '🧊',
      color: '#0369A1',
      bg: '#CFFAFE',
      svg:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">' +
        '<rect x="13" y="15" width="38" height="36" rx="8" fill="#BAE6FD" stroke="#0284C7" stroke-width="2.8"/>' +
        '<path d="M18 22h14l-5 8h-9z" fill="#E0F2FE" opacity="0.9"/>' +
        '<path d="M19 15l5 8 5-8 5 7 5-7 5 9 4-9" fill="#F0F9FF" stroke="#0284C7" stroke-width="2" stroke-linejoin="round"/>' +
        '<g stroke="#0369A1" stroke-width="2.6" stroke-linecap="round">' +
        '<line x1="32" y1="27" x2="32" y2="45"/>' +
        '<line x1="24" y1="31.5" x2="40" y2="40.5"/>' +
        '<line x1="40" y1="31.5" x2="24" y2="40.5"/>' +
        '</g>' +
        '</svg>'
    }
  ];

  var MAPS = [
    { id: 'uk', label: 'Great Britain', subtitle: 'UK', image: 'assets/map_uk.jpg' },
    { id: 'europe', label: 'Europe', subtitle: 'Europa', image: 'assets/map_europe.jpg' },
    { id: 'fantasy', label: 'Weather Island', subtitle: 'Fantasie', image: 'assets/map_fantasy.jpg' },
    { id: 'none', label: 'Week Only', subtitle: 'Nur Woche', image: null }
  ];

  var DEFAULT_FORECAST = {
    mon: ['sunny', 'warm'],
    tue: ['partly_cloudy'],
    wed: ['rainy', 'windy'],
    thu: ['cloudy'],
    fri: ['sunny', 'hot'],
    sat: ['stormy'],
    sun: ['snowy', 'cold']
  };

  var SPEECH_PHRASES = {
    greetings: [
      {
        label: 'Begrüßung A',
        display: 'Good evening and welcome to the weather report! My name is …',
        speak: 'Good evening and welcome to the weather report! My name is'
      },
      {
        label: 'Begrüßung B',
        display: "Hello everybody! Here is the weather for next week. I'm …",
        speak: "Hello everybody! Here is the weather for next week. I'm"
      }
    ],
    tips: [
      { label: 'Regen-Tipp', display: 'Take your umbrella!', speak: 'Take your umbrella!' },
      { label: 'Kälte-Tipp', display: 'Wear a warm jacket!', speak: 'Wear a warm jacket!' },
      { label: 'Sommer-Tipp', display: "Let's go swimming!", speak: "Let's go swimming!" },
      { label: 'Schnee-Tipp', display: "Let's build a snowman!", speak: "Let's build a snowman!" },
      {
        label: 'Profi-Überraschung',
        display: 'Breaking news! A big storm is coming on Friday!',
        speak: 'Breaking news! A big storm is coming on Friday!'
      }
    ],
    goodbyes: [
      {
        label: 'Verabschiedung A',
        display: "That's the weather for next week. Have a nice week! Goodbye!",
        speak: "That's the weather for next week. Have a nice week! Goodbye!"
      },
      {
        label: 'Verabschiedung B',
        display: 'Thank you for watching! See you next time. Bye-bye!',
        speak: 'Thank you for watching! See you next time. Bye-bye!'
      }
    ]
  };

  function hasWeatherId(id) {
    for (var i = 0; i < WEATHERS.length; i++) {
      if (WEATHERS[i].id === id) {
        return true;
      }
    }
    return false;
  }

  function getWeatherById(id) {
    for (var i = 0; i < WEATHERS.length; i++) {
      if (WEATHERS[i].id === id) {
        return WEATHERS[i];
      }
    }
    return WEATHERS[0];
  }

  function normalizeDayWeathers(val) {
    var list = Array.isArray(val) ? val : (typeof val === 'string' && val ? [val] : []);
    var result = [];
    for (var i = 0; i < list.length; i++) {
      var id = list[i];
      if (typeof id === 'string' && hasWeatherId(id) && result.indexOf(id) === -1) {
        result.push(id);
        if (result.length >= MAX_WEATHERS_PER_DAY) {
          break;
        }
      }
    }
    if (result.length === 0) {
      result.push('sunny');
    }
    return result;
  }

  function getWeathersForDay(forecast, dayId) {
    var raw = forecast && forecast[dayId];
    var ids = normalizeDayWeathers(raw);
    return ids.map(getWeatherById);
  }

  function formatWeatherPhrase(weatherOrList) {
    var list;
    if (Array.isArray(weatherOrList)) {
      list = weatherOrList.map(function (item) {
        return typeof item === 'string' ? getWeatherById(item) : item;
      });
    } else if (typeof weatherOrList === 'string') {
      list = [getWeatherById(weatherOrList)];
    } else if (weatherOrList && weatherOrList.label) {
      list = [weatherOrList];
    } else {
      list = [WEATHERS[0]];
    }

    if (list.length === 1) {
      return list[0].label;
    }
    if (list.length === 2) {
      return list[0].label + ' and ' + list[1].label;
    }
    return list[0].label + ', ' + list[1].label + ' and ' + list[2].label;
  }

  function getDayById(id) {
    for (var i = 0; i < DAYS.length; i++) {
      if (DAYS[i].id === id) {
        return DAYS[i];
      }
    }
    return DAYS[0];
  }

  function getMapById(id) {
    for (var i = 0; i < MAPS.length; i++) {
      if (MAPS[i].id === id) {
        return MAPS[i];
      }
    }
    return MAPS[0];
  }

  function formatForecastText(dayObj, weatherOrList, textMode) {
    var day = typeof dayObj === 'string' ? getDayById(dayObj) : (dayObj || DAYS[0]);
    var phrase = formatWeatherPhrase(weatherOrList);

    if (textMode === 'word') {
      return day.full + ' \u2013 ' + phrase;
    }
    return 'On ' + day.full + ', it will be ' + phrase + '.';
  }

  WeatherStudio.Data = {
    MAX_WEATHERS_PER_DAY: MAX_WEATHERS_PER_DAY,
    DAYS: DAYS,
    WEATHERS: WEATHERS,
    MAPS: MAPS,
    DEFAULT_FORECAST: DEFAULT_FORECAST,
    SPEECH_PHRASES: SPEECH_PHRASES,
    getWeatherById: getWeatherById,
    normalizeDayWeathers: normalizeDayWeathers,
    getWeathersForDay: getWeathersForDay,
    formatWeatherPhrase: formatWeatherPhrase,
    getDayById: getDayById,
    getMapById: getMapById,
    formatForecastText: formatForecastText
  };
})(window);
