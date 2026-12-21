'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { sections, type Section } from '../data/sections'
import Puppy from './Puppy'

const resumeUrl = '/sean-quiteles-resume.pdf'
const gamingProfiles = [
  { name: 'Discord', icon: 'discord.svg' },
  { name: 'Steam', icon: 'steam.svg' },
  { name: 'Riot Games', icon: 'riotgames.svg' },
]
const contactEmail = 'seanargie.quiteles019@gmail.com'

function openEmailDraft(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
  const fields = new FormData(event.currentTarget)
  const body = `Name: ${fields.get('name')}\nEmail: ${fields.get('email')}\n\n${fields.get('message')}`
  window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent('Message from Sean’s Desk')}&body=${encodeURIComponent(body)}`
}

export default function Portfolio() {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const roomHeading = useRef<HTMLHeadingElement>(null)
  const [fragment, setFragment] = useState('')
  const selected = sections.find(section => section.id === fragment)
  const next = selected && sections[(sections.indexOf(selected) + 1) % sections.length]

  useEffect(() => {
    function readFragment() {
      setFragment(window.location.hash.slice(1))
    }
    readFragment()
    window.addEventListener('hashchange', readFragment)
    window.addEventListener('popstate', readFragment)
    return () => {
      window.removeEventListener('hashchange', readFragment)
      window.removeEventListener('popstate', readFragment)
    }
  }, [])

  useEffect(() => {
    const panel = dialog.current
    if (!panel) return
    if (selected) {
      if (!panel.open) panel.showModal()
      panel.scrollTop = 0
      title.current?.focus({ preventScroll: true })
    } else if (panel.open) {
      panel.close()
      if (document.activeElement === document.body) {
        roomHeading.current?.focus({ preventScroll: true })
      }
    }
  }, [selected])

  function navigate(destination: string) {
    const url = new URL(window.location.href)
    url.hash = destination
    if (url.href !== window.location.href) window.history.pushState(null, '', url)
    setFragment(destination)
  }

  function closePanel() {
    navigate('')
  }

  function buttons(inRoom: boolean) {
    return sections.map(section => {
      const { left, top, width, height } = section.hitBoxPercent
      const tip = section.labelTipPercent
      return <button key={section.id} type="button" data-section={section.id}
        aria-haspopup="dialog" aria-label={section.title} onClick={() => navigate(section.id)}
        className={inRoom ? 'hotspot' : 'key tile'}
        style={inRoom ? {left: left+'%', top: top+'%', width: width+'%', height: height+'%'} : undefined}>
        {inRoom ? <span className="tag" style={{
          left: (tip.x-left)*100/width+'%', top: (tip.y-top)*100/height+'%'
        }}>{section.title}</span> : <><img className="pic" src={section.icon} alt="" />{section.title}</>}
      </button>
    })
  }

  return <>
<header>
    <div className="head-inner">
      <img className="pc" src="/assets/icons/sean-pc.png" alt="" width="56" height="56" />
      <div className="name"><h1 ref={roomHeading} tabIndex={-1}>Sean Quiteles</h1><span>Programmer / Analyst</span></div>
    </div>
  </header>
  <main>
    <div className="scene">
      <div className="room">
        <img className="art" alt="A pixel-art workspace at sunset overlooking the city." width="1672" height="941" src="/assets/room.png" fetchPriority="high" />
        <div id="objects">{buttons(true)}</div>
        <Puppy />
      </div>

    </div>
    <section className="mobile" aria-label="Portfolio sections">
      <h2>Explore the room</h2>
      <div className="grid" id="shortcuts">{buttons(false)}</div>
    </section>
  </main>
    <dialog ref={dialog} id="panel" className="frame" aria-labelledby="title" onCancel={event => {
      event.preventDefault()
      closePanel()
    }} onClick={event => {
      const panel = event.currentTarget
      if (event.target !== panel) return
      const box = panel.getBoundingClientRect()
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) closePanel()
    }}>
      <div className="panel-head">
        <img id="symbol" alt="" src={selected?.icon ?? '/assets/icons/sean-pc.png'} />
        <h2 ref={title} id="title" tabIndex={-1}>{selected?.title}</h2>
        <button id="close" className="key" aria-label="Close" onClick={closePanel}>
          <img src="/assets/icons/close.png" alt="" />
        </button>
      </div>
      <div id="content" className={selected?.id}>
        {selected?.intro && <p>{selected.intro}</p>}
        {selected?.entries.map(item => <article key={item.heading}>
              {item.label && <div className="meta">{item.label}</div>}
              <h3>{item.heading}</h3><p>{item.body}</p>
              {item.links?.map(link => <p key={link.url}>
                <a className="article-link" href={link.url} target="_blank" rel="noopener">{link.label}</a>
              </p>)}
            </article>)}
        {selected?.id === 'about' && (
          <>
          <div className="about-actions">
            <a className="key mint" href={resumeUrl} download>Download résumé</a>
            <a className="key social-link" href="https://github.com/saaquiteles" target="_blank" rel="noopener" aria-label="GitHub">
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path d="M8 0a8 8 0 0 0-2.53 15.59c.4.07.55-.17.55-.38v-1.49c-2.23.48-2.7-.95-2.7-.95-.36-.92-.89-1.17-.89-1.17-.73-.5.06-.49.06-.49.8.06 1.22.82 1.22.82.71 1.22 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.96 0-.88.31-1.59.82-2.15-.08-.2-.35-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 4 0c1.53-1.04 2.2-.82 2.2-.82.43 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.08-1.87 3.75-3.65 3.95.29.25.54.74.54 1.49v2.21c0 .21.14.46.55.38A8 8 0 0 0 8 0Z"/></svg>
            </a>
            <a className="key social-link" href="https://www.linkedin.com/in/saaquiteles/" target="_blank" rel="noopener" aria-label="LinkedIn">
              <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path d="M14.82 0H1.18C.53 0 0 .52 0 1.16v13.68C0 15.48.53 16 1.18 16h13.64c.65 0 1.18-.52 1.18-1.16V1.16C16 .52 15.47 0 14.82 0ZM4.75 13.64H2.37V6h2.38v7.64ZM3.56 4.95a1.38 1.38 0 1 1 0-2.76 1.38 1.38 0 0 1 0 2.76Zm10.08 8.69h-2.37V9.92c0-.88-.02-2.02-1.24-2.02-1.24 0-1.43.96-1.43 1.96v3.78H6.23V6h2.28v1.04h.03a2.5 2.5 0 0 1 2.25-1.24c2.4 0 2.85 1.58 2.85 3.64v4.2Z"/></svg>
            </a>
          </div>
          <section className="online-profiles" aria-labelledby="online-title">
            <h3 id="online-title">Find me online</h3>
            <div className="about-actions">
              {gamingProfiles.map(({ name, icon }) => (
                <button key={name} type="button" className="key social-link" aria-label={name} disabled>
                  <img src={`/assets/icons/${icon}`} alt="" width="24" height="24" />
                </button>
              ))}
            </div>
          </section>
          </>
        )}
        {selected?.id === 'contact' && (
          <form className="contact-form" onSubmit={openEmailDraft}>
            <label>Name<input name="name" autoComplete="name" required maxLength={120} /></label>
            <label>Email address<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
            <label>Message<textarea name="message" rows={5} required maxLength={1200} /></label>
            <button className="key mint" type="submit">Open email draft</button>
          </form>
        )}
      </div>
      <div className="foot">
        <button id="back" onClick={closePanel}>
          <img src="/assets/icons/back.png" alt="" /> Back to room
        </button>
        {next && <button className="key mint" id="next" onClick={() => navigate(next.id)}>{next.title}</button>}
      </div>
    </dialog>
  </>
}
