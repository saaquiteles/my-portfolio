export const manila = { latitude: 14.5995, longitude: 120.9842 }
export const clamp = (value: number) => Math.min(1, Math.max(0, value))
export const clearWeather = { cloudCover: 0, rain: 0, wind: 0 }

export type RoomWeather = typeof clearWeather

export async function fetchRoomWeather(signal: AbortSignal): Promise<RoomWeather> {
  const query = new URLSearchParams({
    latitude: String(manila.latitude),
    longitude: String(manila.longitude),
    timezone: 'Asia/Manila',
    current: 'cloud_cover,precipitation,wind_speed_10m,wind_direction_10m,weather_code',
  })
  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`, { signal })
  if (!response.ok) throw new Error('Weather request failed')

  const { current } = await response.json()
  const { cloud_cover, precipitation, wind_speed_10m, wind_direction_10m, weather_code } = current ?? {}
  if (![cloud_cover, precipitation, wind_speed_10m, wind_direction_10m, weather_code].every(Number.isFinite)) {
    throw new Error('Weather data is incomplete')
  }

  const wet = (weather_code >= 51 && weather_code <= 67) ||
    (weather_code >= 80 && weather_code <= 82) || weather_code >= 95
  return {
    cloudCover: clamp(cloud_cover / 100),
    rain: wet || precipitation > 0 ? 0.15 + 0.85 * clamp(precipitation / 2) : 0,
    // Meteorological wind direction is where the wind comes from.
    wind: -Math.sin(wind_direction_10m * Math.PI / 180) * wind_speed_10m,
  }
}

const wrap = (value: number, length: number) => ((value % length) + length) % length
const rainPanes =
  'M879 53H899V131H856Z M911 53H1028V131H911Z M1043 53H1145V131H1043Z M1158 53H1179L1198 131H1158Z ' +
  'M853 144H1028V306H831V344H803L816 252Z M1043 144H1202L1242 241L1216 344H1098V306H1043Z ' +
  'M1100 357H1214V393H1100Z M807 357H830V393H807Z'

export function paintWeather(
  ctx: CanvasRenderingContext2D, skyPanes: Path2D, windowPanes: Path2D,
  weather: RoomWeather, seconds: number, day: number,
) {
  ctx.clearRect(0, 0, 500, 375)
  ctx.save()
  ctx.translate(-780, -40)
  ctx.save()
  ctx.clip(skyPanes)
  const cloudCount = Math.ceil(weather.cloudCover * 8)
  for (let index = 0; index < cloudCount; index++) {
    const x = 680 + Math.round(wrap(index * 137 + seconds * (3 + weather.wind * 0.4), 650))
    const y = 57 + index * 23 % 130
    const width = 64 + index * 19 % 66
    ctx.globalAlpha = (0.2 + weather.cloudCover * 0.34) * (0.5 + day * 0.5)
    ctx.fillStyle = weather.rain ? '#73819c' : '#e1e9f9'
    ctx.fillRect(x, y + 12, width, 14)
    ctx.fillRect(x + 12, y + 5, width - 30, 17)
    ctx.fillRect(x + 26, y, width / 3, 16)
  }
  ctx.restore()

  if (weather.rain > 0) {
    ctx.clip(windowPanes)
    const slope = Math.max(-0.55, Math.min(0.55, weather.wind / 65))
    const speed = 120 + weather.rain * 150
    const count = Math.round(24 + weather.rain * 160)
    ctx.fillStyle = '#c3e0ff'
    for (let index = 0; index < count; index++) {
      const travel = seconds * (speed + index % 5 * 14)
      const x = 785 + wrap(index * 179 + travel * slope, 480)
      const y = 38 + wrap(index * 137 + travel, 375)
      const length = 5 + index % 6 + weather.rain * 10
      ctx.globalAlpha = 0.3 + index % 4 * 0.1
      // Use stepped streaks to match the room's pixel art.
      for (let step = 0; step < length; step += 3) {
        ctx.fillRect(Math.round(x + step * slope), Math.round(y + step), 2, 3)
      }
    }
  }
  ctx.restore()
}

export function createRainMask() {
  return new Path2D(rainPanes)
}
