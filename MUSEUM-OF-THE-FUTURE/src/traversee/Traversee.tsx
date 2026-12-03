import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useMuseum } from '../context/useMuseum'
import { useWarmup, warmup } from '../museum/preload/warmup'
import { WebGLSafeCanvas } from '../components/three/WebGLSafeCanvas'
import { KIND_LABEL, ROUTES, TRAVERSEE_TEXT as TX, type RouteId } from '../data/traversee/scenes'
import { traverseeAudio } from './audio'
import { advance, createStore, enter, resetStore, sceneDuration, TIMING, type Phase } from './journey'
import { TrainScene } from './three/TrainScene'
import './traversee.css'

const OTHER: Record<RouteId, RouteId> = { passe: 'futur', futur: 'passe' }

function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') ?? c.getContext('webgl')
    const ok = !!gl
    ;(gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext()
    return ok
  } catch {
    return false
  }
}

function signFor(phase: Phase, route: RouteId | null) {
  if (phase === 'opening') return 'Terminal 2026 · La Traversée'
  if (phase === 'departure') return 'Prochain arrêt : Porte chronologique'
  if (phase === 'crossing' || phase === 'tunnel' || phase === 'choice') return 'Tunnel du temps'
  if (phase === 'simulation') return route === 'futur' ? 'Direction le futur · 2046' : 'Direction le passé · 2007'
  return 'Terminus · Musée du Futur 2046'
}

/**
 * La Traversée : le départ du Musée du Futur, vécu depuis un siège de train.
 * Accueil → départ → Porte chronologique → tunnel et choix → simulation → arrivée.
 * La 3D est un décor : chaque information et chaque choix restent lisibles
 * et utilisables en texte, au clavier, au toucher et à la souris.
 */
export function Traversee() {
  const { completeForwardTravel, reducedMotion, toggleReducedMotion } = useMuseum()
  const warm = useWarmup()
  const store = useMemo(() => createStore(reducedMotion), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [phase, setPhase] = useState<Phase>('opening')
  const [route, setRoute] = useState<RouteId | null>(null)
  const [scene, setScene] = useState(-1)
  const [paused, setPaused] = useState(false)
  const [sound, setSound] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [has3D] = useState(webglAvailable)
  const flashRef = useRef<HTMLDivElement>(null)
  const veilRef = useRef<HTMLDivElement>(null)
  const questionRef = useRef<HTMLHeadingElement>(null)
  const sceneTitleRef = useRef<HTMLHeadingElement>(null)
  const arrivalRef = useRef<HTMLHeadingElement>(null)
  const startRef = useRef<HTMLButtonElement>(null)
  const pauseRef = useRef<HTMLButtonElement>(null)
  const busy = useRef(false)

  useEffect(() => {
    store.reduced = reducedMotion
  }, [reducedMotion, store])

  // Tests automatisés (?test=1, comme le musée) : accès en lecture à l'état du voyage
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('test')) return
    ;(window as unknown as { __traversee?: unknown }).__traversee = store
  }, [store])

  const go = useCallback(
    (next: Phase) => {
      enter(store, next)
      setPhase(next)
      if (next === 'crossing') traverseeAudio.portal()
      if (next === 'arrival') traverseeAudio.arrival()
      if (next === 'choice' || next === 'arrival' || next === 'simulation') busy.current = false
    },
    [store],
  )

  // Horloge du voyage : une seule boucle, écrit les voiles directement dans le DOM
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let lastScene = -1
    let audioTick = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const next = advance(store, dt)
      if (next) go(next)
      if (store.scene !== lastScene) {
        if (store.scene >= 0 && store.route) traverseeAudio.scene(store.route)
        lastScene = store.scene
        setScene(store.scene)
      }
      if (flashRef.current) flashRef.current.style.opacity = String(store.flash * 0.9)
      if (veilRef.current) veilRef.current.style.opacity = String(store.veil)
      audioTick += dt
      if (audioTick > 0.25) {
        audioTick = 0
        traverseeAudio.setSpeed(store.paused ? 0 : store.speed)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [store, go])

  // Le voyage se met en pause quand l'onglet est caché
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && store.phase !== 'opening' && store.phase !== 'choice') {
        store.paused = true
        setPaused(true)
      }
    }
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [store])

  // Le regard suit légèrement la souris ou le doigt
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      store.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      store.pointerY = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [store])

  // Focus : la question, puis la scène, puis l'arrivée
  useEffect(() => {
    // Après « Commencer » ou un choix, le focus va à la première commande utile (Pause)
    const target = phase === 'choice' ? questionRef : phase === 'arrival' ? arrivalRef : phase === 'opening' ? startRef : phase === 'departure' || phase === 'simulation' ? pauseRef : null
    if (!target) return
    const id = window.setTimeout(() => target.current?.focus({ preventScroll: true }), phase === 'opening' ? 50 : 420)
    return () => window.clearTimeout(id)
  }, [phase])
  useEffect(() => {
    if (phase === 'simulation' && scene === 0) sceneTitleRef.current?.focus({ preventScroll: true })
  }, [phase, scene])

  /* ---------------- actions ---------------- */
  const start = () => {
    if (store.phase !== 'opening' || busy.current) return
    busy.current = true
    if (sound) traverseeAudio.setEnabled(true)
    go('departure')
  }

  const choose = (r: RouteId) => {
    if (store.phase !== 'choice' || busy.current) return
    busy.current = true
    store.route = r
    setRoute(r)
    traverseeAudio.route(r)
    go('simulation')
  }

  const skip = () => {
    const p = store.phase
    if (p === 'departure' || p === 'crossing' || p === 'tunnel') {
      store.inTunnel = true
      store.flash = 0
      store.portalZ = 10
      go('choice')
    } else if (p === 'simulation') {
      go('arrival')
    }
  }

  const stepScene = (delta: number) => {
    if (store.phase !== 'simulation' || !store.route) return
    const count = ROUTES[store.route].scenes.length
    const d = sceneDuration(store.route)
    const target = Math.max(0, store.scene + delta)
    if (target >= count) {
      go('arrival')
      return
    }
    store.t = TIMING.lead + target * d + 0.01
  }

  const togglePause = () => {
    store.paused = !store.paused
    setPaused(store.paused)
  }

  const toggleSound = () => {
    const on = !sound
    setSound(on)
    // Le son n'est activé qu'au départ ou après un geste explicite
    if (store.phase !== 'opening' || !on) traverseeAudio.setEnabled(on)
  }

  const replay = () => {
    resetStore(store)
    store.reduced = reducedMotion
    setRoute(null)
    setScene(-1)
    setPaused(false)
    busy.current = false
    setPhase('opening')
    traverseeAudio.reset()
  }

  const tryOther = () => {
    if (store.phase !== 'arrival' || !store.route) return
    const r = OTHER[store.route]
    store.route = r
    store.paused = false
    setPaused(false)
    setRoute(r)
    traverseeAudio.route(r)
    go('simulation')
  }

  const enterMuseum = () => {
    if (leaving) return
    setLeaving(true)
    traverseeAudio.setEnabled(false)
    const finish = () => window.setTimeout(completeForwardTravel, reducedMotion ? 150 : 650)
    if (warmup.isReady()) finish()
    else warmup.whenReady().then(finish)
  }

  const onChoiceKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button'))
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const n = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1
    buttons[(i + n + buttons.length) % buttons.length]?.focus()
  }

  // Raccourcis : P pause, flèches pour les scènes
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key.toLowerCase() === 'p' && store.phase !== 'opening' && store.phase !== 'arrival') togglePause()
      if (store.phase === 'simulation' && e.key === 'ArrowRight') stepScene(1)
      if (store.phase === 'simulation' && e.key === 'ArrowLeft') stepScene(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  /* ---------------- rendu ---------------- */
  const current = route && scene >= 0 ? ROUTES[route].scenes[scene] : null
  const total = route ? ROUTES[route].scenes.length : 0
  const cinematic = phase === 'departure' || phase === 'crossing' || phase === 'tunnel'
  const caption = phase === 'departure' ? TX.departure : phase === 'crossing' ? TX.crossing : phase === 'tunnel' ? TX.tunnel : ''
  const sign = signFor(phase, route)
  const museumPct = Math.round(warm.progress * 100)

  return (
    <main className={`trv-root trv-phase-${phase}${route ? ` trv-route-${route}` : ''}${leaving ? ' trv-leaving' : ''}`} aria-label="La Traversée">
      <div className="trv-stage" aria-hidden="true">
        {has3D ? (
          <WebGLSafeCanvas fallback={<div className="trv-fallback" />} cameraPosition={[-0.5, 1.2, -1.68]} fov={58}>
            <TrainScene store={store} sign={sign} />
          </WebGLSafeCanvas>
        ) : (
          <div className="trv-fallback" />
        )}
      </div>
      <div className="trv-vignette" aria-hidden="true" />
      <div ref={veilRef} className="trv-veil" aria-hidden="true" />
      <div ref={flashRef} className="trv-flash" aria-hidden="true" />

      {/* Barre haute : identité et commandes */}
      <header className="trv-top">
        <div className="trv-brand-group">
          <p className="trv-brand">
            <span>Musée du Futur 2046</span>
            <span className="trv-brand-sub">Nuit de l’Info 2026</span>
          </p>
          {/* Servi par le site Mission sous la Manche (/musee/) : retour vers le site */}
          {import.meta.env.BASE_URL !== '/' && (phase === 'opening' || phase === 'arrival') && (
            <a className="trv-back" href="/">
              <span aria-hidden="true">←</span> Mission sous la Manche
            </a>
          )}
        </div>
        <div className="trv-controls" role="group" aria-label="Commandes du voyage">
          {phase !== 'opening' && phase !== 'arrival' && (
            <button ref={pauseRef} type="button" className="trv-ctl" onClick={togglePause} aria-pressed={paused}>
              <ControlIcon kind={paused ? 'play' : 'pause'} />
              <span className="trv-ctl-label">{paused ? 'Reprendre' : 'Pause'}</span>
            </button>
          )}
          {(cinematic || phase === 'simulation') && (
            <button type="button" className="trv-ctl" onClick={skip}>
              <ControlIcon kind="skip" />
              <span className="trv-ctl-label">{phase === 'simulation' ? 'Aller à l’arrivée' : 'Passer'}</span>
            </button>
          )}
          <button type="button" className="trv-ctl" onClick={toggleSound} aria-pressed={sound}>
            <ControlIcon kind={sound ? 'sound' : 'mute'} />
            <span className="trv-ctl-label">{sound ? 'Son activé' : 'Son coupé'}</span>
          </button>
          <button type="button" className="trv-ctl" onClick={toggleReducedMotion} aria-pressed={reducedMotion}>
            <ControlIcon kind="motion" />
            <span className="trv-ctl-label">Mouvement réduit</span>
          </button>
        </div>
      </header>

      {!has3D && <p className="trv-note">{TX.noWebGL}</p>}

      {/* Accueil, dans le train à quai */}
      {phase === 'opening' && (
        <section className="trv-opening" aria-labelledby="trv-title">
          <p className="trv-kicker">{TX.kicker}</p>
          <h1 id="trv-title" className="trv-title">
            {TX.title}
          </h1>
          <p className="trv-lead">{TX.lead}</p>
          <button ref={startRef} type="button" className="trv-primary" onClick={start}>
            {TX.start}
            <ControlIcon kind="arrow" />
          </button>
        </section>
      )}

      {/* Légende des cinématiques */}
      {cinematic && (
        <p className="trv-caption" role="status">
          <span className="trv-caption-dot" aria-hidden="true" />
          {caption}
        </p>
      )}
      {paused && <p className="trv-paused" role="status">Voyage en pause</p>}

      {/* Le choix, dans le tunnel */}
      {phase === 'choice' && (
        <section className="trv-choice" aria-labelledby="trv-question">
          <p className="trv-kicker">{TX.tunnel}</p>
          <h2 id="trv-question" ref={questionRef} tabIndex={-1} className="trv-question">
            {TX.question}
          </h2>
          <p className="trv-help">{TX.questionHelp}</p>
          <div className="trv-options" role="group" aria-labelledby="trv-question" onKeyDown={onChoiceKeys}>
            {(['passe', 'futur'] as RouteId[]).map((r) => (
              <button key={r} type="button" className={`trv-option trv-option-${r}`} onClick={() => choose(r)}>
                <span className="trv-option-art" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="trv-option-label">{ROUTES[r].label}</span>
                <span className="trv-option-hint">{ROUTES[r].hint}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* La simulation : une scène à la fois, par la fenêtre */}
      {phase === 'simulation' && route && (
        <section className="trv-scene" aria-live="polite" aria-label={`Voyage vers ${route === 'passe' ? 'le passé' : 'le futur'}`}>
          {current ? (
            <article key={current.id} className={`trv-card trv-card-${current.kind}`}>
              <p className="trv-card-meta">
                <span className="trv-chip">{KIND_LABEL[current.kind]}</span>
                <span className="trv-date">{current.date}</span>
              </p>
              <h2 ref={sceneTitleRef} tabIndex={-1} className="trv-card-title">
                {current.title}
              </h2>
              <p className="trv-card-text">{current.narration}</p>
              <p className="trv-visually-hidden">Par la fenêtre : {current.visual}</p>
              <p className="trv-source">Fiche {current.fiche} · Musée du Futur</p>
            </article>
          ) : (
            <p className="trv-card trv-card-intro">{route === 'passe' ? 'Le tunnel se réchauffe. Les années défilent à rebours.' : 'Le tunnel se refroidit. Les années s’ouvrent devant vous.'}</p>
          )}
          <nav className="trv-progress" aria-label="Scènes">
            <button type="button" className="trv-step" onClick={() => stepScene(-1)} disabled={scene <= 0} aria-label="Scène précédente">
              <ControlIcon kind="prev" />
            </button>
            <ol className="trv-dots">
              {ROUTES[route].scenes.map((s, i) => (
                <li key={s.id} className={i === scene ? 'is-now' : i < scene ? 'is-done' : ''}>
                  <span className="trv-visually-hidden">{`${s.title}${i === scene ? ' (en cours)' : ''}`}</span>
                </li>
              ))}
            </ol>
            <span className="trv-count">{scene >= 0 ? `${scene + 1} / ${total}` : `0 / ${total}`}</span>
            <button type="button" className="trv-step" onClick={() => stepScene(1)} aria-label="Scène suivante">
              <ControlIcon kind="next" />
            </button>
          </nav>
        </section>
      )}

      {/* Arrivée */}
      {phase === 'arrival' && route && (
        <section className="trv-arrival" aria-labelledby="trv-arrival-title">
          <p className="trv-kicker">{TX.arrivalKicker}</p>
          <h2 id="trv-arrival-title" ref={arrivalRef} tabIndex={-1} className="trv-arrival-title">
            {ROUTES[route].closing}
          </h2>
          <p className="trv-lead">{ROUTES[route].closingDetail}</p>
          <div className="trv-actions">
            <button type="button" className="trv-primary" onClick={enterMuseum} disabled={leaving} aria-busy={leaving && warm.phase !== 'ready'}>
              {leaving && warm.phase !== 'ready' ? `${TX.museumPreparing} ${museumPct} %` : TX.enterMuseum}
              <ControlIcon kind="arrow" />
            </button>
            <button type="button" className="trv-secondary" onClick={tryOther} disabled={leaving}>
              {ROUTES[OTHER[route]].label}
            </button>
            <button type="button" className="trv-tertiary" onClick={replay} disabled={leaving}>
              <ControlIcon kind="replay" />
              {TX.replay}
            </button>
          </div>
        </section>
      )}
    </main>
  )
}

/** Icônes de commande, dessinées en SVG (jamais d'emoji). */
function ControlIcon({ kind }: { kind: 'play' | 'pause' | 'skip' | 'sound' | 'mute' | 'motion' | 'arrow' | 'prev' | 'next' | 'replay' }) {
  const paths: Record<typeof kind, string> = {
    play: 'M8 5.5v13l10.5-6.5z',
    pause: 'M7.5 5.5h3v13h-3zM13.5 5.5h3v13h-3z',
    skip: 'M6 6l7 6-7 6zM14 6l7 6-7 6z',
    sound: 'M4 9.5h3.5L12 6v12l-4.5-3.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
    mute: 'M4 9.5h3.5L12 6v12l-4.5-3.5H4zM16 9.5l5 5M21 9.5l-5 5',
    motion: 'M4 12h4M10 12h4M16 12h4M7 8h10M7 16h10',
    arrow: 'M5 12h13M13 6.5l5.5 5.5-5.5 5.5',
    prev: 'M14.5 6.5L9 12l5.5 5.5',
    next: 'M9.5 6.5L15 12l-5.5 5.5',
    replay: 'M5 12a7 7 0 1 0 2.1-5M5 4.5v3.5h3.5',
  }
  const filled = kind === 'play' || kind === 'pause' || kind === 'skip'
  return (
    <svg className="trv-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={paths[kind]} fill={filled ? 'currentColor' : 'none'} stroke={filled ? 'none' : 'currentColor'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
