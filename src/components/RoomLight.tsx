'use client'

import { useEffect, useRef } from 'react'
import { preload } from 'react-dom'
import { getPosition } from 'suncalc'
import { clamp, clearWeather, createRainMask, fetchRoomWeather, manila, paintWeather, type RoomWeather } from './roomWeather'

const skyOutline =
  'M879 53H899V131H856Z M911 53H1028V131H911Z M1043 53H1145V131H1043Z M1158 53H1179L1198 131H1158Z ' +
  'M853 144H1028V259H1000V235H979V256H963V218H938V253H931V237H898V220L886 201L857 190L880 166L844 170Z ' +
  'M1043 144H1202L1223 199L1186 196L1210 223L1170 254L1156 166L1142 254H1125V236H1096V257H1043Z'
const roomImageUrl = '/assets/room-day.png'

// All drawing coordinates refer to the full panorama, including the side walls.
function paint(ctx: CanvasRenderingContext2D, image: HTMLImageElement, now: Date, panes: Path2D, weather: RoomWeather) {
  const { altitude, azimuth } = getPosition(now, manila.latitude, manila.longitude)
  const degrees = altitude * 180 / Math.PI
  const daylight = clamp((degrees + 6) / 24)
  const twilight = clamp(1 - Math.abs(degrees - 2) / 14)
  const night = 1 - clamp((degrees + 12) / 12)
  const lamp = 1 - clamp((degrees + 6) / 5.167)
  // Project the east-west component onto the window, with east on the left.
  const west = Math.sin(azimuth) * Math.cos(altitude)
  const sunX = Math.round(1016 + west * 118)
  const sunY = Math.round(229 - Math.sin(altitude) * 151)
  const overcast = Math.max(weather.cloudCover, weather.rain)
  const directLight = 1 - overcast * 0.95
  const strength = clamp((degrees + 0.833) / 6) * directLight

  // Carry the window light into the foreground, leaving the text controls legible.
  const room = ctx.canvas.parentElement
  room?.style.setProperty('--pet-light', String(0.68 + daylight * 0.32 - overcast * daylight * 0.13))
  room?.style.setProperty('--pet-shadow', `${Math.round(-west * strength * 9)}%`)

  ctx.drawImage(image, 0, 0, 2024, 778)
  ctx.fillStyle = `rgba(10, 12, 54, ${0.64 * (1 - daylight)})`
  ctx.fillRect(0, 0, 2024, 778)
  ctx.fillStyle = `rgba(255, 97, 30, ${0.16 * twilight})`
  ctx.fillRect(0, 0, 2024, 778)
  ctx.fillStyle = `rgba(36, 44, 71, ${overcast * 0.25 * daylight})`
  ctx.fillRect(0, 0, 2024, 778)

  function glow(x: number, y: number, radius: number, color: string, intensity: number) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius)
    light.addColorStop(0, color)
    light.addColorStop(1, 'transparent')
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = intensity
    ctx.fillStyle = light
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    ctx.restore()
  }

  // Keep the sky behind the curtains, palm trees, skyline and window bars.
  ctx.save()
  ctx.clip(panes)
  const sky = ctx.createLinearGradient(0, 48, 0, 260)
  sky.addColorStop(0, '#101343')
  sky.addColorStop(1, '#594381')
  ctx.globalAlpha = night
  ctx.fillStyle = sky
  ctx.fillRect(790, 48, 460, 230)
  ctx.globalAlpha = night * directLight
  ctx.fillStyle = '#fff5de'
  for (let index = 0; index < 68; index++) {
    ctx.fillRect(830 + (index * 137) % 389, 52 + (index * index * 19) % 191, 2, 2)
  }
  const horizon = ctx.createLinearGradient(0, 48, 0, 260)
  horizon.addColorStop(0, '#544497')
  horizon.addColorStop(0.55, '#ec688d')
  horizon.addColorStop(1, '#ffb552')
  ctx.globalAlpha = twilight * 0.9
  ctx.fillStyle = horizon
  ctx.fillRect(790, 48, 460, 230)
  ctx.globalAlpha = overcast * 0.62
  ctx.fillStyle = '#66758c'
  ctx.fillRect(790, 48, 460, 230)
  glow(sunX, sunY, 102, '#ffcb65', (1 - night) * directLight)
  if (degrees > -0.833) {
    ctx.globalAlpha = directLight
    ctx.fillStyle = '#fffbd3'
    for (let y = -16; y <= 16; y += 2) {
      const half = Math.round(Math.sqrt(17 ** 2 - y ** 2))
      ctx.fillRect(sunX - half, sunY + y, half * 2, 2)
    }
  }
  ctx.restore()

  // The window projects a band of light across the floor. Its bars cast
  // longer shadows away from the sun as it approaches the horizon.
  const reach = 1 - Math.sin(altitude)
  function cast(x: number, y: number, width: number, depth: number, color: string) {
    const offset = -west * depth * 2.6
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + width, y)
    ctx.lineTo(x + width + offset, y + depth)
    ctx.lineTo(x + offset, y + depth)
    ctx.fill()
  }
  ctx.save()
  ctx.globalAlpha = strength
  const floorX = 807 - west * 112
  for (const offset of [0, 110, 220, 330]) {
    cast(floorX + offset, 698, 98, 32 + reach * 67, 'rgba(255,202,110,.32)')
  }
  for (const [x, y, width] of [[654, 480, 60], [1238, 485, 101], [1440, 481, 42]]) {
    cast(x, y, width, 5 + reach * 13, 'rgba(27,13,47,.48)')
  }
  cast(578, 701, 150, 16 + reach * 58, 'rgba(27,13,47,.42)')
  ctx.restore()

  glow(967, 378, 180, '#418aff', 0.42 * (1 - daylight))
  glow(740, 374, 116, '#ff8e25', lamp)
  ctx.save()
  ctx.translate(775, 482)
  ctx.scale(1, 0.19)
  glow(0, 0, 135, '#ffb83d', lamp)
  ctx.restore()
  ctx.save()
  ctx.globalAlpha = lamp
  ctx.fillStyle = '#fff6ba'
  ctx.beginPath()
  ctx.ellipse(741, 371, 36, 7, -0.25, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
  return daylight
}

export default function RoomLight({ onRainChange }: { onRainChange: (raining: boolean) => void }) {
  preload(roomImageUrl, { as: 'image', fetchPriority: 'high' })
  const canvas = useRef<HTMLCanvasElement>(null)
  const atmosphere = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    const weatherCtx = atmosphere.current?.getContext('2d')
    if (!ctx || !weatherCtx) return
    const image = new Image()
    const skyPanes = new Path2D(skyOutline)
    const windowPanes = createRainMask()
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const controller = new AbortController()
    let weather = clearWeather
    let daylight = 1
    let frame = 0
    let lastFrame = 0
    let seconds = 0
    let fetching = false

    function drawWeather() {
      if (weatherCtx) paintWeather(weatherCtx, skyPanes, windowPanes, weather, reducedMotion.matches ? 0 : seconds, daylight)
    }

    function animate(timestamp: number) {
      if (!lastFrame || timestamp - lastFrame >= 30) {
        seconds += lastFrame ? (timestamp - lastFrame) / 1000 : 0
        lastFrame = timestamp
        drawWeather()
      }
      frame = window.requestAnimationFrame(animate)
    }

    function refresh() {
      if (!ctx || !image.naturalWidth) return
      daylight = paint(ctx, image, new Date(), skyPanes, weather)
      window.cancelAnimationFrame(frame)
      lastFrame = 0
      drawWeather()
      if (!document.hidden && !reducedMotion.matches && (weather.cloudCover > 0 || weather.rain > 0)) {
        frame = window.requestAnimationFrame(animate)
      }
    }

    async function refreshWeather() {
      if (fetching || document.hidden) return
      fetching = true
      try {
        const current = await fetchRoomWeather(controller.signal)
        if (!controller.signal.aborted) {
          weather = current
          onRainChange(current.rain > 0)
          refresh()
        }
      } catch {
        // Keep the most recent weather and let the solar clock keep running.
      } finally {
        fetching = false
      }
    }

    function visibilityChanged() {
      refresh()
      void refreshWeather()
    }

    image.onload = refresh
    image.src = roomImageUrl
    const timer = window.setInterval(refresh, 30000)
    const weatherTimer = window.setInterval(refreshWeather, 15 * 60 * 1000)
    void refreshWeather()
    document.addEventListener('visibilitychange', visibilityChanged)
    reducedMotion.addEventListener('change', refresh)
    return () => {
      image.onload = null
      controller.abort()
      window.clearInterval(timer)
      window.clearInterval(weatherTimer)
      window.cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', visibilityChanged)
      reducedMotion.removeEventListener('change', refresh)
    }
  }, [onRainChange])

  return <>
    <canvas ref={canvas} className="art" width={2024} height={778}
      role="img" aria-label="A pixel-art workspace overlooking the city, lit according to the time and weather in Manila." />
    <canvas ref={atmosphere} className="weather-window" width={500} height={375} aria-hidden="true" />
  </>
}
