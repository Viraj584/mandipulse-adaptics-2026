import { ORIGIN_HUBS } from '../data/corridorData';
import type { Lang, OriginHubId, WeatherState } from '../types/mandipulse';

function updateTime(lang: Lang): string {
  return new Date().toLocaleTimeString(`${lang}-IN`, { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function getOfflineWeatherFallback(hubId: OriginHubId, lang: Lang = 'en'): WeatherState {
  const hub = ORIGIN_HUBS[hubId];
  return {
    hubId,
    hubName: hub.names[lang],
    tempC: hub.defaultTempC,
    humidityPct: hub.defaultHumidityPct,
    source: 'offline-fallback',
    forecastNote: {
      en: 'Summer peak benchmark (Open-Meteo unavailable)',
      hi: 'ताज़ा मौसम उपलब्ध नहीं है। यहाँ गर्मी के दिनों का अनुमान दिखाया गया है।',
      mr: 'ताजे हवामान उपलब्ध नाही. इथे उन्हाळ्यातील अंदाज दाखवला आहे.',
    }[lang],
    rainShockProbPct: hubId === 'satara' ? 45 : 22,
    updatedAt: updateTime(lang),
  };
}

export async function fetchLiveHubWeather(hubId: OriginHubId, lang: Lang = 'en'): Promise<WeatherState> {
  const hub = ORIGIN_HUBS[hubId];
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 4000);

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${hub.lat}&longitude=${hub.lon}` +
      '&current=temperature_2m,relative_humidity_2m&hourly=precipitation_probability&forecast_hours=48&timezone=auto';
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return getOfflineWeatherFallback(hubId, lang);

    const data = await res.json();
    const temp = data.current?.temperature_2m;
    const humidity = data.current?.relative_humidity_2m;
    const probs = data.hourly?.precipitation_probability;
    if (!Number.isFinite(temp) || !Number.isFinite(humidity) || humidity < 0 || humidity > 100 ||
        !Array.isArray(probs)) {
      return getOfflineWeatherFallback(hubId, lang);
    }
    const rain = probs.slice(0, 48).filter(p => Number.isFinite(p) && p >= 0 && p <= 100);
    if (!rain.length) return getOfflineWeatherFallback(hubId, lang);
    const maxRain = Math.max(...rain);
    const forecastNote = maxRain >= 55 ? {
      en: `Rain risk ${maxRain}% in 48h — arrival squeeze likely`,
      hi: `अगले 48 घंटों में बारिश की संभावना ${maxRain}% है। मंडी में आवक घट सकती है।`,
      mr: `पुढील 48 तासांत पावसाची शक्यता ${maxRain}% आहे. बाजारात आवक कमी होऊ शकते.`,
    } : {
      en: `Clear corridor (${maxRain}% rain prob, next 48h)`,
      hi: `अगले 48 घंटों में बारिश की संभावना ${maxRain}% है।`,
      mr: `पुढील 48 तासांत पावसाची शक्यता ${maxRain}% आहे.`,
    };
    return {
      hubId,
      hubName: hub.names[lang],
      tempC: Math.round(temp),
      humidityPct: Math.round(humidity),
      source: 'open-meteo-live',
      forecastNote: forecastNote[lang],
      rainShockProbPct: maxRain,
      updatedAt: updateTime(lang),
    };
  } catch {
    return getOfflineWeatherFallback(hubId, lang);
  } finally {
    clearTimeout(timeoutId);
  }
}
