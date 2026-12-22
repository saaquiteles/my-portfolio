// The foreground uses a 500 × 120 pixel grid. Local coordinates are relative
// to the paws, the centre of the ball or the foot of the bowl.
type Context = CanvasRenderingContext2D
const ink = '#100e20'
const shade = '#1c172d'
const coat = '#2b243d'
const light = '#43334e'
const rust = '#b85832'
const tan = '#eb883e'
const gold = '#ffbf69'

function shape(ctx: Context, path: string, fill: string, outline = 0) {
  const p = new Path2D(path)
  ctx.fillStyle = fill
  ctx.fill(p)
  if (outline) {
    ctx.lineWidth = outline
    ctx.strokeStyle = ink
    ctx.stroke(p)
  }
}

function oval(ctx: Context, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
  ctx.fill()
}

export function shadow(ctx: Context, x: number, y: number, width: number, lift = 0) {
  ctx.save()
  ctx.globalAlpha = 1 / (1 + lift / 25)
  oval(ctx, x + 2, y, width * 1.1, width * .21, '#1b0b314a')
  oval(ctx, x, y, width, width * .14, '#15081c99')
  ctx.restore()
}

export function ball(ctx: Context, x: number, y: number, angle: number, scale: number) {
  ctx.save()
  ctx.translate(Math.round(x), Math.round(y))
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  oval(ctx, 0, 0, 10, 10, ink)
  oval(ctx, 0, 0, 8.8, 8.8, '#598836')
  oval(ctx, -1, -1.5, 7.7, 7, '#b9df3b')
  oval(ctx, -3, -4, 4, 3, '#e5fb67')
  shape(ctx, 'M-7 -5 Q2 -2 -5 7 L-3 8 Q4 -2 -6 -7Z M6 -6 Q0 1 7 5 L8 3 Q3 1 7 -4Z', '#fff6cc')
  ctx.restore()
}

// Draw in two passes so the muzzle can dip behind the glazed rim.
export function bowl(ctx: Context, x: number, y: number, scale: number, front: boolean, food: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  if (!front) {
    shadow(ctx, 0, -1, 22)
    oval(ctx, 0, -14, 18, 5.5, ink)
    oval(ctx, 0, -14, 16.5, 4, '#8ef5da')
    oval(ctx, 0, -13, 15, 3.5, '#13415c')
    for (let i = 0; i < Math.ceil(food * 15); i++) {
      const px = (i * 5 % 7 - 3) * (i > 12 ? 2 : 3.9)
      const py = -13 - Math.floor(i / 7) * 3
      oval(ctx, px, py, 3, 2.8, '#652f28')
      oval(ctx, px, py - .7, 2.2, 1.7, i % 2 ? '#ee9645' : '#c56633')
      oval(ctx, px - .6, py - 1.4, 1, .6, gold)
    }
  } else {
    shape(ctx, 'M-17 -14 Q0 -9 17 -14 L21 -3 Q22 2 0 2 Q-22 2 -21 -3Z', '#176279', 2)
    shape(ctx, 'M-16 -13 Q0 -8 16 -13 L17 -5 Q0 1 -19 -4Z', '#32b1ae')
    shape(ctx, 'M-17 -14 Q0 -10 17 -14 L17 -12 Q0 -8 -17 -12Z M-14 -10 L-10 -9 L-11 -5 L-15 -6Z', '#a2f6db')
    shape(ctx, 'M-4 -8 Q-6 -10 -6 -7 Q-7 -4 -4 -5 H4 Q7 -4 6 -7 Q6 -10 4 -8Z', '#fff0c8')
  }
  ctx.restore()
}

export type Gait = {
  facing: number // -1 left, 0 towards the viewer, 1 right
  stride: number
  pace: number
  pivot?: { progress: number, initialFacing: number, offsetX: number, offsetY: number }
  dip: number
  crouch: number
  rest: number
  time: number
  carry: boolean
}

export function headFacing(gait: Gait) {
  if (!gait.pivot) return gait.facing
  // Look toward the exit before the shoulders finish following the paws.
  const { progress, initialFacing } = gait.pivot
  const turn = Math.max(0, Math.min(1, (progress - .04) / .76))
  return initialFacing * Math.cos(turn * Math.PI)
}

// The original strip has ten 88 × 56 frames. Draw the sprite pieces at
// native resolution. Even the moving joints use integer pixel spans.
function sprite(ctx: Context, strip: HTMLImageElement, frame: number, sx: number, sy: number,
  w: number, h: number, x: number, y: number) {
  ctx.drawImage(strip, frame * 88 + sx, sy, w, h, Math.round(x), Math.round(y), w, h)
}

function patch(ctx: Context, x: number, y: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color
  for (let i = -ry; i <= ry; i++) {
    const span = Math.round(rx * Math.sqrt(1 - (i / (ry + .25)) ** 2))
    ctx.fillRect(Math.round(x) - span, Math.round(y) + i, span * 2 + 1, 1)
  }
}

// A planted paw travels backwards relative to the torso until the toe lifts.
function leg(ctx: Context, strip: HTMLImageElement, hip: number, bodyY: number, phase: number,
  pace: number, far: boolean, rear: boolean, planted?: { x: number, y: number }) {
  const progress = phase % 1
  const swing = Math.max(0, -Math.sin(progress * Math.PI * 2))
  const reach = (progress < .5 ? .25 - progress : progress - .75) * pace
  const foot = planted?.x ?? hip + reach + (rear ? -2 : 2)
  const floor = planted?.y ?? (far ? -3 : 0) - swing * pace * .17
  const knee = hip + (foot - hip) * .48 + (rear ? 3 : -1) + swing * 2
  const ankle = floor - 6
  // Sample both axes so a tucked or sideways step still reaches the paw.
  const segments = Math.max(1, Math.ceil(Math.abs(ankle - bodyY)), Math.ceil(Math.abs(foot - hip) * 2))
  for (let segment = 0; segment <= segments; segment++) {
    const t = segment / segments
    const x = Math.round(t < .5 ? hip + (knee - hip) * t * 2 : knee + (foot - knee) * (t * 2 - 1))
    const y = Math.round(bodyY + (ankle - bodyY) * t)
    const radius = Math.round(7 - t * 2)
    ctx.fillStyle = ink
    ctx.fillRect(x - radius, y - 1, 2 * radius + 1, 3)
  }
  for (let segment = 0; segment <= segments; segment++) {
    const t = segment / segments
    const x = Math.round(t < .5 ? hip + (knee - hip) * t * 2 : knee + (foot - knee) * (t * 2 - 1))
    const y = Math.round(bodyY + (ankle - bodyY) * t)
    const radius = Math.round(5 - t * 2)
    ctx.fillStyle = far ? shade : coat
    ctx.fillRect(x - radius, y, 2 * radius + 1, 1)
  }
  patch(ctx, foot + 1, floor - 6, 7, 5, ink)
  sprite(ctx, strip, 3, 29, 41, 15, 11, foot - 6, floor - 11)
  if (far) patch(ctx, foot + 1, floor - 6, 6, 4, '#180e304c')
  // Blend the upper edge into the shoulder or hip, using the leg's own shade.
  patch(ctx, hip, bodyY - 1, 7, 5, far ? shade : coat)
}

function head(ctx: Context, strip: HTMLImageElement, happy: boolean) {
  // Follow the stepped outline under the ears where the head meets the
  // shoulders. Keep the original eyes, muzzle, collar and gold tag together.
  const frame = happy ? 4 : 3
  sprite(ctx, strip, frame, 2, 3, 51, 17, -25, -17)
  sprite(ctx, strip, frame, 2, 20, 48, 4, -25, 0)
  sprite(ctx, strip, frame, 2, 24, 46, 3, -25, 4)
  sprite(ctx, strip, frame, 2, 27, 44, 3, -25, 7)
  sprite(ctx, strip, frame, 10, 30, 33, 4, -17, 10)
  sprite(ctx, strip, frame, 18, 34, 19, 3, -9, 14)
  sprite(ctx, strip, frame, 25, 37, 8, 2, -2, 17)
}

export function dog(ctx: Context, strip: HTMLImageElement, x: number, y: number, gait: Gait) {
  const { facing, stride, dip, crouch, time, carry, rest } = gait
  const unit = ctx.canvas.width / 500
  const side = Math.abs(facing)
  const pace = gait.pace * unit
  const wave = Math.sin(stride * Math.PI * 4)
  const bob = crouch * unit + wave * pace * .036
  const back = -23 + bob
  const chest = back + dip * 4
  const hips = -14 * side - 14 * rest
  const shoulders = 16 * side + 16 * rest
  ctx.save()
  ctx.resetTransform()
  ctx.imageSmoothingEnabled = false
  ctx.translate(Math.round(x * unit), Math.round(y * ctx.canvas.height / 120))
  ctx.scale(facing <= 0 ? -1 : 1, 1)

  function paw(offset: number, joint: number, far: boolean, rear: boolean) {
    const pivot = gait.pivot
    if (!pivot) return
    // Each paw holds its ground until its own step, then plants in the new
    // direction. Convert from floor coordinates after the body changes heading.
    const start = rear ? (far ? .35 : .61) : (far ? .24 : 0)
    const step = Math.max(0, Math.min(1, (pivot.progress - start) / .38))
    const worldX = offset * pivot.initialFacing * Math.cos(step * Math.PI)
    const swing = Math.sin(step * Math.PI)
    const localX = (worldX - pivot.offsetX * unit) * (facing <= 0 ? -1 : 1)
    // Keep the leg underneath its joint while the torso trades sides.
    const tuck = 1 - Math.sin(pivot.progress * Math.PI) * .65
    return {
      x: joint + Math.max(-12, Math.min(12, localX - joint)) * tuck,
      y: (far ? -3 : 0) - (pivot.offsetY * unit) - swing * 3,
    }
  }

  // The tail follows the pelvis. Offset the diagonal pairs by half a stride.
  const wag = Math.sin(time * .021)
  for (const outline of [true, false]) {
    for (let i = 0; i <= 14; i++) {
      const tx = hips - 9 - i * .65
      const ty = back + 1 - i * i * (.066 + wag * .043)
      if (outline) patch(ctx, tx, ty, 3, 3, ink)
      else patch(ctx, tx, ty, 1, 2, light)
    }
  }
  leg(ctx, strip, hips - 6, back, stride, pace, true, true, paw(-22, hips - 6, true, true))
  leg(ctx, strip, shoulders + 7, chest, stride + .5, pace, true, false, paw(25, shoulders + 7, true, false))
  const width = 18 + 9 * side + 10 * rest
  patch(ctx, 0, back, width, 15, ink)
  patch(ctx, 0, back - 1, width - 2, 13, coat)
  patch(ctx, -3, back - 10, 11 + side * 5, 3, light)
  patch(ctx, -8, back - 12, 6, 1, '#73506a')
  patch(ctx, 0, back + 5, width - 5, 7, shade)
  patch(ctx, shoulders, chest - 4, 15, 15, coat)
  patch(ctx, shoulders + 4, chest, 9, 8, rust)
  patch(ctx, shoulders + 5, chest - 2, 8, 6, tan)
  const rearJoint = hips - 9 * (1 - side)
  const frontJoint = shoulders - 4 + 13 * (1 - side)
  leg(ctx, strip, rearJoint, back, stride + .5, pace, false, true, paw(-16, rearJoint, false, true))
  leg(ctx, strip, frontJoint, chest, stride, pace, false, false, paw(14, frontJoint, false, false))
  patch(ctx, hips, back, 8, 7, coat)
  patch(ctx, hips - 2, back - 4, 5, 2, light)

  const look = headFacing(gait)
  const bodyDirection = facing <= 0 ? -1 : 1
  const faceDirection = look <= 0 ? -1 : 1
  // Keep the neck anchored while the face turns independently. The sprite
  // has an off-center muzzle, so compensate for its flip near the front view.
  ctx.translate(
    Math.round((side * 18 + rest * 17) + bodyDirection * look * 5),
    Math.round(-41 + bob + dip * 19),
  )
  ctx.scale(-faceDirection * bodyDirection, 1)
  if (gait.pivot) ctx.translate(-Math.round((1 - Math.abs(look)) * 3), 0)
  head(ctx, strip, !carry && (dip > .82 || (rest > .7 && time > 500) || Math.sin(time * .009) > .94))
  ctx.restore()
}

export type BedPose = 'stretch' | 'yawn' | 'belly' | 'watch'

export function bedPose(ctx: Context, strip: HTMLImageElement, pose: BedPose, progress: number) {
  const lift = Math.sin(progress * Math.PI)
  const sway = Math.sin(progress * Math.PI * 4)
  ctx.clearRect(0, 0, 88, 56)
  ctx.imageSmoothingEnabled = false
  ctx.save()
  if (pose === 'belly') {
    // Roll onto the cushion and kick the paws in alternating pairs.
    const roll = Math.min(1, lift * 3)
    const tummy = 39 - Math.round(roll * 5)
    patch(ctx, 54, tummy, 24, 14, ink)
    patch(ctx, 54, tummy, 22, 12, coat)
    patch(ctx, 53, tummy, 14, 9, rust)
    patch(ctx, 51, tummy - 1, 12, 7, tan)
    for (const [x, offset, beat] of [[46, 14, 1], [66, 14, -1], [42, 0, -1], [70, 0, 1]]) {
      const y = tummy - Math.round(roll * (offset + sway * beat * 3))
      patch(ctx, x, y + 3, 7, 9, ink)
      patch(ctx, x, y + 3, 5, 7, shade)
      patch(ctx, x, y, 7, 7, ink)
      patch(ctx, x, y, 6, 6, tan)
      patch(ctx, x, y + 2, 3, 2, ink)
      for (const toe of [-3, 0, 3]) patch(ctx, x + toe, y - 2, 1, 1, ink)
    }
    ctx.translate(25, Math.round(23 + roll * 9))
    ctx.rotate(-roll * (.7 + sway * .12))
    head(ctx, strip, true)
  } else if (pose === 'stretch') {
    const rise = Math.round(lift * 10)
    patch(ctx, 52, 35 - rise, 22, 14, ink)
    patch(ctx, 52, 35 - rise, 20, 12, coat)
    patch(ctx, 53, 27 - rise, 10, 3, light)
    ctx.save()
    ctx.translate(0, 52)
    leg(ctx, strip, 65, -17 - rise, 0, 0, false, true)
    ctx.restore()
    patch(ctx, 35, 39, 16, 10, shade)
    for (const x of [9, 29]) sprite(ctx, strip, 3, 29, 41, 15, 11, x - rise * .6, 41)
    ctx.translate(27 - Math.round(rise * .6), 20 + rise)
    head(ctx, strip, true)
  } else {
    const yawning = pose === 'yawn'
    // Continue the shoulder behind the moving head, including its top outline.
    ctx.fillStyle = ink
    ctx.fillRect(36, 20, 15, 14)
    ctx.fillStyle = coat
    ctx.fillRect(36, 22, 15, 12)
    ctx.fillStyle = light
    ctx.fillRect(43, 22, 8, 2)
    // Keep the paws and chest exactly where they are on the bed.
    sprite(ctx, strip, 3, 49, 20, 36, 32, 49, 20)
    sprite(ctx, strip, 3, 5, 32, 44, 20, 5, 32)
    // The moving collar supplies the tag. Cover its resting copy on the chest.
    ctx.fillStyle = tan
    ctx.fillRect(25, 36, 7, 3)
    const glance = yawning ? 0 : Math.round(lift * 4 + sway)
    ctx.translate(27 - glance, 20 - Math.round(lift * 2))
    head(ctx, strip, yawning)
    if (glance > 1) {
      ctx.fillStyle = ink
      ctx.fillRect(-9, -2, 3, 3)
      ctx.fillRect(6, -1, 3, 3)
      ctx.fillStyle = '#fff5d2'
      ctx.fillRect(-10, -2, 2, 2)
      ctx.fillRect(5, -1, 2, 2)
    }
    if (yawning && lift > .2) {
      const open = Math.round(lift * 5)
      patch(ctx, 0, 11 + open, open + 1, open + 1, ink)
      patch(ctx, 0, 12 + open * 2, open - 1, 2, '#ff7188')
    }
  }
  ctx.restore()
}
