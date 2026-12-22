import { useLayoutEffect, useRef } from 'react'
import { ball, bedPose, bowl, dog, headFacing, shadow, type BedPose, type Gait } from './puppyArt'
import { clamp } from './roomWeather'

export type Game = 'feed' | 'fetch'
type Layout = { bowlX: number, toyX: number, scale: number }
const bed = 280
const cushion = 76
const floor = 110
const catchX = 72
const mouth = 27
// Hold each pose briefly to retain the stepped sprite motion.
const frameDuration = 55

function ease(p: number) {
  return p * p * (3 - 2 * p)
}

function arc(p: number) {
  return 4 * p * (1 - p)
}

// The same clock drives the feet, ground contact, props and shadows.
// Position is measured in scene pixels, independent of the browser frame rate.
function paint(ctx: CanvasRenderingContext2D, strip: HTMLImageElement, layout: Layout, game: Game | null, time: number, hover: string) {
  const { bowlX, toyX, scale } = layout
  const feeding = game === 'feed'
  const target = feeding ? bowlX - mouth : catchX
  const distance = Math.abs(target - bed)
  const direction = feeding ? 1 : -1
  const go = feeding ? 520 : 900
  const turn = go + (feeding ? 1800 : 300)
  const back = turn + 560
  const dropX = toyX - mouth
  const approach = back + (feeding ? 540 : 780)
  const release = approach + 310
  const climb = release + 180
  const arrive = feeding ? approach : climb + 480
  const settleAt = arrive + (feeding ? 260 : 620)
  const end = settleAt + 400
  const phase = (start: number, duration: number) => clamp((time - start) / duration)
  const radius = 10 * scale
  const ground = floor - radius
  let ballX = toyX
  let ballY = ground
  let food = 1
  let x = bed
  let y = cushion
  let lift = 0
  const gait: Gait = { time, pace: 0, stride: 0, facing: 0, dip: 0, crouch: 0, carry: false, rest: 0 }

  if (game) {
    const depart = feeding ? 100 : 190
    const rise = ease(phase(0, depart))
    const outward = phase(depart, go - depart)
    const returning = phase(back, approach - back)
    const climbing = phase(climb, arrive - climb || 1)
    const turning = phase(turn, back - turn)
    const bedTurn = phase(arrive, settleAt - arrive)
    const settle = ease(phase(settleAt, end - settleAt))
    const walkingBack = time >= back && time < approach
    const climbingBed = !feeding && time >= climb && time < arrive
    const moving = time < go || walkingBack || climbingBed
    const progress = climbingBed ? climbing : time < back ? outward : returning
    const returnX = feeding ? bed : dropX
    x = time < back
      ? bed + (target - bed) * outward
      : target + (returnX - target) * returning + (bed - returnX) * ease(climbing)

    // Push off the pillow and land on the boards. On the return trip
    // compress the legs at takeoff and again as the paws meet the cushion.
    const stepOff = phase(depart, 310)
    const stepOn = phase(feeding ? arrive - 290 : climb, feeding ? 290 : arrive - climb)
    y += (floor - cushion) * (ease(stepOff) - ease(stepOn))
    lift = arc(stepOff) * 10 + arc(stepOn) * 17
    const pivot = !feeding && bedTurn > 0 ? bedTurn : turning
    const heading = ease(clamp((pivot - .09) / .82))
    const initialFacing = bedTurn > 0 ? 1 : direction
    gait.facing = initialFacing * ease(phase(feeding ? 120 : 0, 140)) * (1 - 2 * heading)
    if (pivot > 0 && pivot < 1) {
      const offsetY = arc(pivot) * (bedTurn > 0 ? 1 : 3)
      const offsetX = Math.sin(pivot * Math.PI * 2) * initialFacing * 4
      x += offsetX
      y += offsetY
      gait.pivot = { progress: pivot, initialFacing, offsetX, offsetY }
    }
    gait.facing *= 1 - settle
    gait.rest = 1 - rise + settle
    gait.crouch = 5 * arc(phase(410, 150)) + 5 * arc(phase(arrive, 170)) + 12 * gait.rest
    if (moving) {
      const strideLength = feeding ? 38 : 62
      const strideDistance = climbingBed ? bed - dropX : walkingBack ? Math.abs(returnX - target) : distance
      gait.stride = strideDistance * progress / strideLength
      gait.pace = strideLength * Math.min(1, progress * 8, (1 - progress) * 8)
      if (!feeding) lift += Math.max(0, Math.sin(gait.stride * Math.PI * 2)) * 3
    }
    if (feeding) {
      const bites = phase(go, turn - go)
      const lower = ease(phase(go - 35, 265)) * (1 - ease(phase(turn - 270, 270)))
      gait.dip = lower * (.91 - .13 * Math.cos(bites * Math.PI * 10) - (scale - 1) * .5)
      food = 1 - .9 * ease(bites) + .9 * settle
    } else {
      const toss = phase(-260, 760)
      const bounce = phase(500, 260)
      const roll = phase(760, 140)
      const drop = ease(phase(release, 160))
      const pickup = ease(phase(go, 190))
      const lowerForDrop = ease(phase(approach, release - approach))
      gait.dip = pickup * (1 - ease(phase(turn - 90, 210))) +
        lowerForDrop * (1 - ease(phase(release, climb - release)))
      gait.carry = time >= go + 190 && time < release
      if (time < go + 190) {
        ballX += (catchX - mouth - toyX) * (.83 * toss + .14 * bounce + .03 * roll)
        ballY -= arc(toss) * 65 + arc(bounce) * 17
      } else if (gait.carry) {
        ballX = x + gait.facing * 21 + headFacing(gait) * 6
        ballY = y - lift - 31 + gait.dip * 22 + gait.crouch +
          Math.sin(gait.stride * Math.PI * 4) * gait.pace * .036
      } else {
        ballX = toyX
        ballY = floor - 9 + (ground - floor + 9) * drop
      }
    }
  }

  ctx.setTransform(ctx.canvas.width / 500, 0, 0, ctx.canvas.height / 120, 0, 0)
  ctx.clearRect(0, 0, 500, 120)
  const highlight = (prop: string) => { ctx.filter = hover === prop && !game ? 'brightness(1.27)' : 'none' }
  highlight('feed')
  bowl(ctx, bowlX, floor, scale, false, food)
  ctx.filter = 'none'
  if (game && time >= 0) {
    shadow(ctx, x, y, 32, lift)
    dog(ctx, strip, x, y - lift, gait)
  }
  highlight('feed')
  bowl(ctx, bowlX, floor, scale, true, food)
  highlight('fetch')
  if (!gait.carry) shadow(ctx, ballX, floor, radius, ground - ballY)
  ball(ctx, ballX, ballY, (ballX - toyX) / radius, scale)
  ctx.filter = 'none'
  return time >= end
}

type Props = {
  game: Game | null
  pose?: BedPose
  duration?: number
  onStart: (game: Game) => void
  onFinish: () => void
}

export default function PuppyFloor({ game, pose, duration, onStart, onFinish }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const sprites = useRef<HTMLImageElement>(null)
  const hover = useRef('')
  const redraw = useRef<() => void>(() => {})

  useLayoutEffect(() => {
    const surface = canvas.current
    const strip = sprites.current
    const layer = surface?.parentElement
    const ctx = surface?.getContext('2d')
    if (!surface || !layer || !ctx || !strip) return
    let frame = 0
    let elapsed = 0
    let last = performance.now()
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const layout = { bowlX: 0, toyX: 0, scale: 1 }

    function draw() {
      if (!ctx || !layer || !strip) return
      const time = reduced.matches ? (game === 'feed' ? 1270 : 1480) :
        Math.floor(elapsed / frameDuration) * frameDuration - 260
      const moving = String(!!game && time >= 0 && !!strip.naturalWidth)
      if (moving !== layer.dataset.moving) layer.dataset.moving = moving
      const done = paint(ctx, strip, layout, strip.naturalWidth ? game : null, time, hover.current)
      if (pose && duration && strip.naturalWidth) {
        ctx.save()
        ctx.resetTransform()
        // Align the 88 × 56 strip with the resting sprite on the pillow.
        ctx.translate(Math.round(bed * ctx.canvas.width / 500) - 44, Math.round(cushion * ctx.canvas.height / 120) - 52)
        const frameTime = Math.floor(elapsed / frameDuration) * frameDuration
        bedPose(ctx, strip, pose, reduced.matches ? .5 : clamp(frameTime / duration))
        ctx.restore()
      }
      return done
    }

    function animate(now: number) {
      if (strip?.naturalWidth) elapsed += Math.max(0, now - last)
      last = now
      if (pose) {
        draw()
        if (!duration || elapsed >= duration) return
      } else if (reduced.matches ? elapsed >= 1450 : draw()) {
        onFinish()
        return
      }
      frame = requestAnimationFrame(animate)
    }

    function resize() {
      if (!layer) return
      const rect = layer.getBoundingClientRect()
      const unit = rect.width / 500
      const small = unit < 1.35
      // On mobile the scene clips the panorama. Desktop clips at the viewport.
      const right = window.innerWidth >= 960 ? window.innerWidth :
        layer.closest('.scene')?.getBoundingClientRect().right ?? window.innerWidth
      layout.scale = small ? 1.32 : 1
      layout.toyX = small ? 205 : 216
      layout.bowlX = Math.round(Math.min(414, (right - rect.left) / unit - 28 * layout.scale))
      layer.style.setProperty('--dish', layout.bowlX / 5 + '%')
      layer.style.setProperty('--toy', layout.toyX / 5 + '%')
      draw()
    }

    function resume() {
      cancelAnimationFrame(frame)
      last = performance.now()
      draw()
      if (strip?.naturalWidth && (game || (pose && !reduced.matches)) && !document.hidden) {
        frame = requestAnimationFrame(animate)
      }
    }

    redraw.current = draw
    resize()
    resume()
    strip.addEventListener('load', resume)
    if (game) strip.addEventListener('error', onFinish)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', resume)
    reduced.addEventListener('change', resume)
    return () => {
      cancelAnimationFrame(frame)
      strip.removeEventListener('load', resume)
      strip.removeEventListener('error', onFinish)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', resume)
      reduced.removeEventListener('change', resume)
    }
  }, [game, pose, duration, onFinish])

  function highlight(prop: string) {
    hover.current = prop
    if (!game) redraw.current()
  }

  return <div className="puppy-floor">
    <img ref={sprites} src="/assets/puppy/puppy-strip.png" alt="" hidden />
    <canvas aria-hidden="true" width="432" height="104" ref={canvas} />
    {(['feed', 'fetch'] as const).map(action =>
      <button type="button" key={action} className={action} aria-disabled={!!game}
        aria-label={action === 'feed' ? 'Feed the puppy' : 'Play fetch with the puppy'}
        onPointerEnter={() => highlight(action)} onPointerLeave={() => highlight('')}
        onFocus={() => highlight(action)} onBlur={() => highlight('')}
        onClick={() => onStart(action)} />
    )}
  </div>
}
