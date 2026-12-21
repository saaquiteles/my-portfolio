'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'

const messages = ['Woof! Thanks!', 'More, please!', 'Best pets!', 'Love you!', 'Happy pup!']
const wag = [[4,105],[5,90],[6,105],[7,90]]
const settle = [[8,300],[3,200],[9,120],[2,100]]

export default function Puppy() {
  const timer = useRef<number | undefined>(undefined)
  const [pets, setPets] = useState(0)
  const [frame, setFrame] = useState(0)
  const [animated, setAnimated] = useState(false)
  const [response, setResponse] = useState('')
  const happy = frame !== 0
  const message = happy ? messages[(pets - 1) % messages.length] : 'Pet me!'

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    function reset() {
      window.clearTimeout(timer.current)
      setFrame(0)
    }
    preference.addEventListener('change', reset)
    return () => {
      preference.removeEventListener('change', reset)
      window.clearTimeout(timer.current)
    }
  }, [])

  function pet() {
    window.clearTimeout(timer.current)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setPets(pets + 1)
    setAnimated(!reduced)
    setResponse('The puppy ' + (reduced ? 'smiles' : 'wags its tail') + '. ' + messages[pets % messages.length])
    const wake = happy ? [[8,90]] : [[2,110],[3,170]]
    const frames = reduced ? [[6,3000]] : [...wake, ...Array.from({length: 5}, () => wag).flat(), ...settle]
    function play(index: number) {
      const pose = frames[index]
      if (!pose) {
        setFrame(0)
        return
      }
      setFrame(pose[0])
      timer.current = window.setTimeout(() => play(index + 1), pose[1])
    }
    play(0)
  }

  return <>
    <button id="puppy" type="button" aria-label="Pet the Rottweiler puppy"
      className={happy ? 'happy' : undefined} onClick={pet}>
      <span className="pup" aria-hidden="true" style={{backgroundPosition: frame / 9 * 100 + '% 0'}} />
      {!happy && (
        <span className="sleep-effect" aria-hidden="true"><span>Z</span><span>Z</span><span>Z</span></span>
      )}
      <span className="bubble" aria-hidden="true"><img src="/assets/icons/heart.png" alt="" />{message}</span>
      <span key={pets} className="love" aria-hidden="true">
        {happy && animated && Array.from({length: 5}, (_, i) =>
          <img key={i} src="/assets/icons/heart.png" alt="" style={{'--i': i} as CSSProperties} />)}
      </span>
    </button>
    <span className="visually-hidden" role="status" aria-live="polite">{response}</span>
  </>
}
