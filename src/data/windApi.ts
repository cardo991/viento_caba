/**
 * Open-Meteo wind data for Buenos Aires.
 * Free API, no key needed.
 */

const API_URL =
  'https://api.open-meteo.com/v1/forecast?latitude=-34.6037&longitude=-58.3816&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,rain,showers&wind_speed_unit=kmh';

export interface WindData {
  speed: number;         // km/h
  direction: number;     // degrees, 0=N clockwise
  temperature: number;   // °C
  weatherCode: number;   // WMO code
  rain: number;          // mm of rain
  time: string;
}

export async function fetchWind(): Promise<WindData> {
  const res = await fetch(API_URL);
  if (!res.ok) throw new Error(`Open-Meteo error: ${res.status}`);
  const json = await res.json();
  const c = json.current;
  return {
    speed: c.wind_speed_10m,
    direction: c.wind_direction_10m,
    temperature: c.temperature_2m,
    weatherCode: c.weather_code,
    rain: (c.rain ?? 0) + (c.showers ?? 0),
    time: c.time,
  };
}
