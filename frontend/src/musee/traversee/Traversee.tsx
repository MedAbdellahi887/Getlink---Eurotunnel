import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useMuseum } from '../context/useMuseum'
import { warmup } from '../museum/preload/warmup'
import { WebGLSafeCanvas } from '../components/three/WebGLSafeCanvas'
import { CATEGORIES, KIND_LABEL, ROUTES, stationItem, TRAVERSEE_TEXT as TX, type RouteId } from '../data/traversee/scenes'
import { traverseeAudio } from './audio'
import { formatClock, formatDuration, reloadCrossing, useCrossingClock } from './crossingClock'
import { advance, createStore, enter, goToStation, resetStore, setCategory, TIMING, type Phase } from './journey'
import { TrainScene } from './three/TrainScene'

/** Le Musée du Futur 2046 publié en ligne : « Continuer vers le musée » y mène. */
const MUSEE_URL = 'https://nuitprincipalsupnum.netlify.app/'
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

function signFor(phase: Phase, route: RouteId | null, year?: string) {
  if (phase === 'opening') return 'Voie 2046 · Départ immédiat'
  if (phase === 'departure') return 'Prochain arrêt : Porte chronologique'
  if (phase === 'crossing' || phase === 'tunnel' || phase === 'choice') return 'Tunnel du temps'
  if (phase === 'simulation') return year ? `Gare ${year}` : route === 'futur' ? 'Direction le futur · 2046' : 'Direction le passé · 2007'
  if (phase === 'terminus') return 'Terminus · Fin de la traversée'
  return 'Terminus · Musée du Futur 2046'
}

/**
 * La Traversée : le départ du Musée du Futur, vécu depuis un siège de train.
 * Accueil automatique → départ → Porte chronologique → tunnel et choix →
 * gares (six thèmes chacune) → arrivée. Le temps de la traversée Eurotunnel
 * reste affiché : s'il s'écoule avant la fin, le train s'arrête (terminus).
 * La 3D est un décor : chaque information et chaque choix restent lisibles
 * et utilisables en texte, au clavier, au toucher et à la souris.
 */
export function Traversee() {
  const { completeForwardTravel, reducedMotion, toggleReducedMotion } = useMuseum()
  /** Le musée en ligne, affiché dans la page sous une barre de retour. */
  const [online, setOnline] = useState(false)
  const clock = useCrossingClock()
  const store = useMemo(() => createStore(reducedMotion), []) // eslint-disable-line react-hooks/exhaustive-deps
  const [phase, setPhase] = useState<Phase>('opening')
  const [route, setRoute] = useState<RouteId | null>(null)
  const [station, setStation] = useState(-1)
  const [cat, setCat] = useState(0)
  const [moving, setMoving] = useState(false)
  const [paused, setPaused] = useState(false)
  const [sound, setSound] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [has3D] = useState(webglAvailable)
  const flashRef = useRef<HTMLDivElement>(null)
  const veilRef = useRef<HTMLDivElement>(null)
  const welcomeRef = useRef<HTMLHeadingElement>(null)
  const questionRef = useRef<HTMLHeadingElement>(null)
  const cardTitleRef = useRef<HTMLHeadingElement>(null)
  const arrivalRef = useRef<HTMLHeadingElement>(null)
  const terminusRef = useRef<HTMLHeadingElement>(null)
  const pauseRef = useRef<HTMLButtonElement>(null)
  const soundRef = useRef(false)
  const busy = useRef(false)

  useEffect(() => {
    store.reduced = reducedMotion
  }, [reducedMotion, store])

  // Tests automatisés (?test=1, comme le musée) : accès en lecture à l'état du voyage
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('test')) return
    ;(window as unknown as { __traversee?: unknown; __crossingReload?: () => void }).__traversee = store
    ;(window as unknown as { __crossingReload?: () => void }).__crossingReload = reloadCrossing
  }, [store])

  const go = useCallback(
    (next: Phase) => {
      enter(store, next)
      setPhase(next)
      // Le son n'est activé qu'au départ, et seulement si le passager l'a demandé
      if (next === 'departure' && soundRef.current) traverseeAudio.setEnabled(true)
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
    let lastStation = -1
    let lastCat = -1
    let lastMoving = false
    let audioTick = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const next = advance(store, dt)
      if (next) go(next)
      if (store.station !== lastStation) {
        if (store.station >= 0 && store.route) traverseeAudio.scene(store.route)
        lastStation = store.station
        setStation(store.station)
      }
      if (store.cat !== lastCat) {
        lastCat = store.cat
        setCat(store.cat)
      }
      const isMoving = store.target !== store.station
      if (isMoving !== lastMoving) {
        lastMoving = isMoving
        setMoving(isMoving)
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

  // Le temps de traversée est écoulé avant la fin du voyage : le train s'arrête
  const wasActive = useRef(clock.active)
  useEffect(() => {
    if (wasActive.current && clock.finished && store.phase !== 'arrival' && store.phase !== 'terminus' && !leaving) {
      store.paused = false
      setPaused(false)
      go('terminus')
      traverseeAudio.arrival()
    }
    wasActive.current = clock.active
  }, [clock.active, clock.finished, go, leaving, store])

  // Le voyage se met en pause quand l'onglet est caché
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && store.phase !== 'choice' && store.phase !== 'arrival' && store.phase !== 'terminus') {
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

  // Focus : l'accueil, la question, la première gare, puis l'arrivée ou le terminus
  useEffect(() => {
    const target =
      phase === 'opening' ? welcomeRef : phase === 'choice' ? questionRef : phase === 'arrival' ? arrivalRef : phase === 'terminus' ? terminusRef : phase === 'departure' ? pauseRef : null
    if (!target) return
    const id = window.setTimeout(() => target.current?.focus({ preventScroll: true }), phase === 'opening' ? 50 : 420)
    return () => window.clearTimeout(id)
  }, [phase])
  useEffect(() => {
    if (phase === 'simulation' && station === 0) cardTitleRef.current?.focus({ preventScroll: true })
  }, [phase, station])

  /* ---------------- actions ---------------- */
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
    if (p === 'opening' || p === 'departure' || p === 'crossing' || p === 'tunnel') {
      store.inTunnel = true
      store.flash = 0
      store.portalZ = 10
      if (p === 'opening' && soundRef.current) traverseeAudio.setEnabled(true)
      go('choice')
    } else if (p === 'simulation') {
      go('arrival')
    }
  }

  const stepCategory = (delta: number) => {
    if (store.phase !== 'simulation' || store.station < 0 || store.target !== store.station) return
    setCategory(store, store.cat + delta, CATEGORIES.length)
  }
  const pickCategory = (i: number) => {
    if (store.phase !== 'simulation' || store.station < 0 || store.target !== store.station) return
    setCategory(store, i, CATEGORIES.length)
  }
  const stepStation = (delta: number) => goToStation(store, store.station + delta)

  const togglePause = () => {
    store.paused = !store.paused
    setPaused(store.paused)
  }

  const toggleSound = () => {
    const on = !sound
    setSound(on)
    soundRef.current = on
    // Pendant l'accueil, le son attend le départ du train
    if (store.phase !== 'opening' || !on) traverseeAudio.setEnabled(on)
  }

  const replay = () => {
    resetStore(store)
    store.reduced = reducedMotion
    setRoute(null)
    setStation(-1)
    setCat(0)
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
    if (leaving || online) return
    traverseeAudio.setEnabled(false)
    // En ligne : le musée publié s'ouvre dans la page, sous une barre de retour toujours visible.
    if (navigator.onLine) {
      setOnline(true)
      return
    }
    setLeaving(true)
    // Hors ligne (dans le tunnel) : le musée embarqué, qui fonctionne sans réseau.
    const finish = () => window.setTimeout(completeForwardTravel, reducedMotion ? 150 : 650)
    if (warmup.isReady()) finish()
    else warmup.whenReady().then(finish)
  }
  const closeOnline = () => {
    setOnline(false)
    if (soundRef.current) traverseeAudio.setEnabled(true)
  }

  const onChoiceKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return
    e.preventDefault()
    const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('button'))
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const n = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1
    buttons[(i + n + buttons.length) % buttons.length]?.focus()
  }

  // Raccourcis : P pause ; en gare, flèches gauche et droite pour les thèmes, Entrée sur « Gare suivante »
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.metaKey || e.ctrlKey || e.altKey) return
      const p = store.phase
      if (e.key.toLowerCase() === 'p' && p !== 'arrival' && p !== 'terminus' && p !== 'choice') togglePause()
      if (p === 'simulation' && e.key === 'ArrowRight') stepCategory(1)
      if (p === 'simulation' && e.key === 'ArrowLeft') stepCategory(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  /* ---------------- rendu ---------------- */
  const stations = route ? ROUTES[route].stations : []
  const currentStation = route && station >= 0 ? stations[station] : null
  const item = route && station >= 0 ? stationItem(route, station, cat) : null
  const isLast = station === stations.length - 1
  const cinematic = phase === 'departure' || phase === 'crossing' || phase === 'tunnel'
  const caption = phase === 'departure' ? TX.departure : phase === 'crossing' ? TX.crossing : phase === 'tunnel' ? TX.tunnel : ''
  const sign = signFor(phase, route, currentStation?.year)
  const showClock = clock.active || phase === 'terminus'
  const lowTime = clock.active && clock.remaining < 120
  // Retour vers le site : vers la traversée si elle est en cours
  const backHref = clock.active || phase === 'terminus' ? '/journey' : '/'

  return (
    <main className={`trv-root trv-phase-${phase}${route ? ` trv-route-${route}` : ''}${leaving ? ' trv-leaving' : ''}${paused ? ' trv-is-paused' : ''}`} aria-label="La Traversée">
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

      {/* Barre haute : identité, temps de traversée et commandes */}
      <header className="trv-top">
        <div className="trv-brand-group">
          <p className="trv-brand">
            <span>Musée du Futur 2046</span>
            <span className="trv-brand-sub">Nuit de l’Info 2026</span>
          </p>
          {(phase === 'opening' || phase === 'arrival' || phase === 'choice') && (
            <a className="trv-back" href={backHref}>
              <span aria-hidden="true">←</span> Mission sous la Manche
            </a>
          )}
        </div>
        {showClock && (
          <p className={`trv-clock${lowTime ? ' is-low' : ''}${clock.running ? '' : ' is-still'}`}>
            <ControlIcon kind="clock" />
            <span className="trv-clock-label">{TX.timeLeft}</span>
            <span className="trv-clock-value" aria-label={`${formatDuration(clock.remaining)} restantes`}>
              {formatClock(clock.remaining)}
            </span>
          </p>
        )}
        <div className="trv-controls" role="group" aria-label="Commandes du voyage">
          {phase !== 'opening' && phase !== 'arrival' && phase !== 'choice' && (
            <a className="trv-ctl trv-home" href={backHref}>
              <ControlIcon kind="home" />
              <span className="trv-ctl-label">Mission sous la Manche</span>
            </a>
          )}
          {phase !== 'arrival' && phase !== 'terminus' && phase !== 'choice' && (
            <button ref={pauseRef} type="button" className="trv-ctl" onClick={togglePause} aria-pressed={paused}>
              <ControlIcon kind={paused ? 'play' : 'pause'} />
              <span className="trv-ctl-label">{paused ? 'Reprendre' : 'Pause'}</span>
            </button>
          )}
          {(phase === 'opening' || cinematic || phase === 'simulation') && (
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

      {/* Accueil automatique : la voiture sort du noir, puis le train part tout seul */}
      {phase === 'opening' && (
        <section className="trv-opening" aria-labelledby="trv-title">
          <p className="trv-kicker">{TX.kicker}</p>
          <h1 id="trv-title" ref={welcomeRef} tabIndex={-1} className="trv-title">
            {TX.title}
          </h1>
          <p className="trv-lead">{TX.lead}</p>
          <p className="trv-countdown" role="status">
            <span className="trv-countdown-bar" style={{ animationDuration: `${TIMING.welcome - 0.4}s` }} aria-hidden="true" />
            <span>{TX.countdown}</span>
          </p>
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

      {/* La simulation : une gare à la fois, ses six thèmes par la fenêtre */}
      {phase === 'simulation' && route && (
        <>
          {currentStation && (
            <p className={`trv-station-tag${moving ? ' is-moving' : ''}`} aria-hidden="true">
              <span className="trv-station-label">{TX.station}</span>
              <span className="trv-station-year">{currentStation.year}</span>
              <span className="trv-station-count">
                {station + 1} / {stations.length}
              </span>
            </p>
          )}
          {item && (
            <div className={`trv-flank${moving ? ' is-moving' : ''}`} role="group" aria-label="Changer de thème">
              <button type="button" className="trv-flank-btn trv-flank-prev" onClick={() => stepCategory(-1)} aria-label={`${TX.prevCategory} : ${CATEGORIES[(cat + CATEGORIES.length - 1) % CATEGORIES.length].label}`}>
                <ControlIcon kind="prev" />
              </button>
              <button type="button" className="trv-flank-btn trv-flank-next" onClick={() => stepCategory(1)} aria-label={`${TX.nextCategory} : ${CATEGORIES[(cat + 1) % CATEGORIES.length].label}`}>
                <ControlIcon kind="next" />
              </button>
            </div>
          )}
          <section className="trv-scene" aria-label={currentStation ? `${TX.station} ${currentStation.year}` : `Voyage vers ${route === 'passe' ? 'le passé' : 'le futur'}`}>
            {item && currentStation ? (
              <>
                <div className="trv-cats" role="group" aria-label={`Thèmes de la gare ${currentStation.year}`}>
                  {CATEGORIES.map((c, i) => (
                    <button
                      key={c.room}
                      type="button"
                      className={`trv-cat${i === cat ? ' is-now' : ''}`}
                      style={{ ['--cat' as string]: stationItem(route, station, i)?.color }}
                      aria-pressed={i === cat}
                      onClick={() => pickCategory(i)}
                    >
                      <span className="trv-cat-dot" aria-hidden="true" />
                      {c.label}
                    </button>
                  ))}
                </div>
                <article key={`${currentStation.id}-${cat}`} className={`trv-card trv-card-${item.kind}`} style={{ ['--cat' as string]: item.color }} aria-live="polite">
                  <p className="trv-card-meta">
                    <span className="trv-chip">{KIND_LABEL[item.kind]}</span>
                    <span className="trv-cat-badge">{item.category}</span>
                    <span className="trv-date">{item.date}</span>
                  </p>
                  <h2 ref={cardTitleRef} tabIndex={-1} className="trv-card-title">
                    {item.title}
                  </h2>
                  <p className="trv-card-text">{item.summary}</p>
                  {item.detail && <p className="trv-card-detail">{item.detail}</p>}
                  <p className="trv-source">Fiche {item.code} · Musée du Futur</p>
                </article>
              </>
            ) : (
              <p className="trv-card trv-card-intro">{ROUTES[route].lead}</p>
            )}
            <nav className="trv-progress" aria-label="Gares">
              <button type="button" className="trv-step" onClick={() => stepStation(-1)} aria-disabled={station <= 0 || moving} disabled={station <= 0} aria-label={TX.prevStation}>
                <ControlIcon kind="prev" />
              </button>
              <ol className="trv-dots">
                {stations.map((st, i) => (
                  <li key={st.id} className={i === station ? 'is-now' : i < station ? 'is-done' : ''}>
                    <span className="trv-dot-year">{st.year}</span>
                    <span className="trv-visually-hidden">{i === station ? ' (gare actuelle)' : ''}</span>
                  </li>
                ))}
              </ol>
              <button type="button" className="trv-next-station" onClick={() => stepStation(1)} aria-disabled={station < 0 || moving}>
                {isLast ? TX.lastStation : TX.nextStation}
                <ControlIcon kind="arrow" />
              </button>
            </nav>
          </section>
        </>
      )}

      {/* Arrivée : le voyage est fini avant la traversée */}
      {phase === 'arrival' && route && (
        <section className="trv-arrival" aria-labelledby="trv-arrival-title">
          <p className="trv-kicker">{TX.arrivalKicker}</p>
          <h2 id="trv-arrival-title" ref={arrivalRef} tabIndex={-1} className="trv-arrival-title">
            {ROUTES[route].closing}
          </h2>
          <p className="trv-lead">{ROUTES[route].closingDetail}</p>
          {clock.active && <p className="trv-time-note">{TX.timeLeftArrival.replace('{t}', formatDuration(clock.remaining))}</p>}
          <div className="trv-actions">
            <button type="button" className="trv-primary" onClick={enterMuseum} disabled={leaving} aria-busy={leaving}>
              {TX.enterMuseum}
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

      {/* Terminus : le temps de traversée s'est écoulé avant la fin du voyage */}
      {phase === 'terminus' && (
        <section className="trv-arrival trv-terminus" aria-labelledby="trv-terminus-title">
          <p className="trv-kicker">{TX.terminusKicker}</p>
          <h2 id="trv-terminus-title" ref={terminusRef} tabIndex={-1} className="trv-arrival-title">
            {TX.terminusTitle}
          </h2>
          <p className="trv-lead">{TX.terminusText}</p>
          <div className="trv-actions">
            <a className="trv-primary" href="/journey">
              {TX.terminusBack}
              <ControlIcon kind="arrow" />
            </a>
          </div>
        </section>
      )}

      {/* Le Musée du Futur publié : affiché dans la page, la barre du haut ramène toujours au site */}
      {online && (
        <div className="trv-online" role="dialog" aria-modal="true" aria-label="Musée du Futur 2046">
          <div className="trv-online-bar">
            <a className="trv-online-back" href={backHref}>
              <ControlIcon kind="home" />
              <span>Retour à Mission sous la Manche</span>
            </a>
            <button type="button" className="trv-online-train" onClick={closeOnline} aria-label="Revenir au train">
              <ControlIcon kind="prev" />
              <span>Revenir au train</span>
            </button>
          </div>
          <p className="trv-online-wait" aria-hidden="true">Ouverture du Musée du Futur…</p>
          <iframe className="trv-online-frame" src={MUSEE_URL} title="Musée du Futur 2046" allow="autoplay; fullscreen; accelerometer; gyroscope; xr-spatial-tracking" allowFullScreen />
        </div>
      )}
    </main>
  )
}

/** Icônes de commande, dessinées en SVG (jamais d'emoji). */
function ControlIcon({ kind }: { kind: 'play' | 'pause' | 'skip' | 'sound' | 'mute' | 'motion' | 'arrow' | 'prev' | 'next' | 'replay' | 'clock' | 'home' }) {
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
    clock: 'M12 4.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15M12 8v4.2l2.8 1.8',
    home: 'M4 11.5L12 5l8 6.5M6.5 10v8.5h11V10M10 18.5v-4.5h4v4.5',
  }
  const filled = kind === 'play' || kind === 'pause' || kind === 'skip'
  return (
    <svg className="trv-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={paths[kind]} fill={filled ? 'currentColor' : 'none'} stroke={filled ? 'none' : 'currentColor'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
