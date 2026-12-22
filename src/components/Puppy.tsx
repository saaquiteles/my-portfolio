'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { getPosition } from 'suncalc'
import { manila } from './roomWeather'
import PuppyFloor, { type Game } from './PuppyFloor'
import type { BedPose } from './puppyArt'

const messages = ['Woof! Thanks!', 'More, please!', 'Best pets!', 'Love you!', 'Happy pup!']
type Pose = number | BedPose
type Activity = 'pet' | 'idle' | 'settle' | Game
type Step = { pose: Pose, duration: number }

const wag: Step[] = [4, 5, 6, 7].map(pose => ({ pose, duration: 100 }))

export default function Puppy({ raining }: { raining: boolean }) {
  const timer = useRef<number | undefined>(undefined)
  const idleCount = useRef(0)
  const [pets, setPets] = useState(0)
  const [activity, setActivity] = useState<Activity | null>(null)
  const [step, setStep] = useState<Step | null>(null)
  const [hearts, setHearts] = useState(false)
  const [response, setResponse] = useState('')
  const busy = activity === 'feed' || activity === 'fetch'

  const play = useCallback((kind: Activity, steps: Step[]) => {
    window.clearTimeout(timer.current)
    setActivity(kind)

    function advance(index: number) {
      const next = steps[index]
      if (!next) {
        setStep(null)
        setActivity(null)
        setHearts(false)
        return
      }
      setStep(next)
      timer.current = window.setTimeout(() => advance(index + 1), next.duration)
    }

    advance(0)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (activity) return
    const { altitude } = getPosition(new Date(), manila.latitude, manila.longitude)
    const wait = altitude < 0 ? 65000 : raining ? 16000 : 25000
    const idleTimer = window.setTimeout(() => {
      const watchRain = raining && idleCount.current++ % 2 === 0
      play('idle', watchRain
        ? [{ pose: 'watch', duration: 2800 }]
        : [{ pose: 'stretch', duration: 850 }, { pose: 'yawn', duration: 1000 }])
    }, wait)
    return () => window.clearTimeout(idleTimer)
  }, [activity, raining, play])

  function pet() {
    if (busy) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const message = messages[pets % messages.length]
    const bellyRub = (pets + 1) % 3 === 0
    setPets(pets + 1)
    setHearts(!reduced)
    setResponse(bellyRub ? 'The puppy rolls over for a belly rub.' : `The puppy is happy. ${message}`)
    if (bellyRub) {
      play('pet', [{ pose: 'belly', duration: 1600 }, { pose: 7, duration: 550 }])
    } else {
      play('pet', reduced ? [{ pose: 6, duration: 1400 }] : [
        { pose: 3, duration: 170 }, ...wag, ...wag, { pose: 8, duration: 650 },
      ])
    }
  }

  function startGame(kind: Game) {
    if (busy) return
    window.clearTimeout(timer.current)
    setHearts(false)
    setActivity(kind)
    setStep(null)
    setResponse(kind === 'feed' ? 'The puppy heads to the bowl to eat.' : 'The puppy chases the ball.')
  }

  const finishGame = useCallback(() => {
    setResponse(activity === 'feed' ? 'The puppy finished eating and returned to bed.' : 'The puppy brought the ball back to bed.')
    play('settle', window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? [{ pose: 6, duration: 650 }]
      : [...wag, { pose: 8, duration: 280 }, { pose: 2, duration: 180 }])
  }, [activity, play])

  const pose = busy ? 3 : step?.pose ?? 0
  const specialPose = typeof pose === 'string' ? pose : undefined

  return <>
    <button id="puppy" type="button" aria-label="Pet the Rottweiler puppy" aria-disabled={busy}
      data-activity={activity ?? 'sleep'}
      className={activity === 'pet' ? 'happy' : undefined} onClick={pet}>
      {typeof pose === 'number' && <span className="pup" data-pose={pose} aria-hidden="true"
        style={pose ? { backgroundPosition: `${pose / 9 * 100}% 0` } : undefined} />}
      {!activity && (
        <span className="sleep-effect" aria-hidden="true"><span>Z</span><span>Z</span><span>Z</span></span>
      )}
      {!busy && activity !== 'settle' && (
        <span className="bubble" aria-hidden="true"><img src="/assets/icons/heart.png" alt="" />
          {activity === 'pet' ? pose === 'belly' ? 'Belly rub!' : messages[(pets - 1) % messages.length] : 'Pet me!'}
        </span>
      )}
      <span key={pets} className="love" aria-hidden="true">
        {hearts && Array.from({length: 5}, (_, i) =>
          <img key={i} src="/assets/icons/heart.png" alt="" style={{'--i': i} as CSSProperties} />)}
      </span>
    </button>
    <PuppyFloor game={busy ? activity : null} onStart={startGame} onFinish={finishGame}
      pose={specialPose} duration={specialPose ? step?.duration : undefined} />
    <span className="visually-hidden" role="status" aria-live="polite">{response}</span>
  </>
}
