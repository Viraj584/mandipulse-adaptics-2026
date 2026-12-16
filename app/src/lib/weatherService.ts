import { ORIGIN_HUBS } from '../data/corridorData';
import type { OriginHubId, WeatherState } from '../types/mandipulse';

export function getOfflineWeatherFallback(hubId: OriginHubId): WeatherState {
  const hub = ORIGIN_HUBS[hubId];
  return {
    hubId,
    hubName: hub.name,
    tempC: hub.defaultTempC,
    humidityPct: hub.defaultHumidityPct,
    source: 'offline-fallback',
    forecastNote: 'Summer peak benchmark (Open-Meteo unavailable)',
    rainShockProbPct: hubId === 'satara' ? 45 : 22,
    updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export async function fetchLiveHubWeather(hubId: OriginHubId): Promise<WeatherState> {
  const hub = ORIGIN_HUBS[hubId];
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 4000);

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${hub.lat}&longitude=${hub.lon}` +
      `&current=temperature_2m,relative_humidity_2m&hourly=precipitation_probability&forecast_days=2&timezone=auto`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      current?: { temperature_2m?: number; relative_humidity_2m?: number };
      hourly?: { precipitation_probability?: number[] };
    };
    const tempC = Math.round(data.current?.temperature_2m ?? hub.defaultTempC);
    const humidityPct = Math.round(data.current?.relative_humidity_2m ?? hub.defaultHumidityPct);
    const probs = data.hourly?.precipitation_probability ?? [];
    const maxRain = probs.length > 0 ? Math.max(...probs.slice(0, 48)) : 20;

    return {
      hubId,
      hubName: hub.name,
      tempC,
      humidityPct,
      source: 'open-meteo-live',
      forecastNote:
        maxRain >= 55
          ? `Rain risk ${maxRain}% in 48h — arrival squeeze likely`
          : `Clear corridor (${maxRain}% rain prob, next 48h)`,
      rainShockProbPct: maxRain,
      updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  } catch {
    return getOfflineWeatherFallback(hubId);
  } finally {
    window.clearTimeout(timeoutId);
  }
}
