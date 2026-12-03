import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ExhibitModel } from '../../museum/rooms/visuals'
import { CATEGORIES, ROUTES, stationItem, type RouteId, type TraverseeStation } from '../../data/traversee/scenes'
import { TIMING, type JourneyStore } from '../journey'
import { PALETTE } from '../palette'
import { FRONT_ROW } from './Carriage'
import { archivePlate, futurePanel, radialGlow } from './textures'

/** Centre de la vue par la grande baie (le regard du passager tourné vers la gauche). */
export const VIEW_Z = FRONT_ROW - 0.06
const MODEL_X = -4.5
const BACKDROP_X = -6.9

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
const easeIn = (x: number) => x * x * x
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

export interface SceneMotion {
  /** Décalage le long du train (m). */
  z: number
  /** Décalage en profondeur (m, négatif = plus loin). */
  x: number
  opacity: number
  /** Lumière du tunnel qui balaie la fenêtre à l'arrivée et au départ d'une gare (0..1) et sa position. */
  sweep: number
  sweepZ: number
}

/**
 * Mouvement d'une gare devant la fenêtre, selon la route :
 *   - passé : la gare glisse le long du train et s'arrête devant le passager ;
 *   - futur : elle surgit du lointain et se pose ;
 *   - elle reste tant que le passager explore ses thèmes, puis file vers l'arrière ;
 *   - mouvement réduit : la gare reste en place, fondu à l'entrée et à la sortie.
 */
export function sceneMotion(store: JourneyStore, out: SceneMotion): SceneMotion {
  out.z = 0
  out.x = 0
  out.opacity = 0
  out.sweep = 0
  out.sweepZ = 0
  if (store.phase !== 'simulation' || !store.route || store.station < 0) return out
  const din = TIMING.stationIn[store.route]
  const e = clamp01(store.stationT / din)
  const leaving = store.target !== store.station
  const l = leaving ? clamp01(store.leaveT / TIMING.stationOut) : 0

  // Balayage de lumière : à l'arrivée en gare, puis au départ
  const arrive = Math.max(0, 1 - store.stationT / 0.7)
  out.sweep = Math.max(arrive, l > 0 ? Math.sin(l * Math.PI) : 0)
  out.sweepZ = l > 0 ? 8 * l : -8 + store.stationT / 0.7 * 8

  if (store.reduced) {
    out.opacity = e * (1 - l)
    return out
  }
  out.opacity = Math.min(1, e / 0.3) * (1 - l * l)
  if (store.route === 'passe') {
    out.z = -14 * (1 - easeOut(e)) + 14 * easeIn(l)
  } else {
    const k = easeOut(e)
    out.x = -22 * (1 - k)
    out.z = -6 * (1 - k) + 18 * easeIn(l)
  }
  return out
}

interface RouteMats {
  body: THREE.MeshStandardMaterial
  accent: THREE.MeshStandardMaterial
  plinth: THREE.Material & { opacity: number }
  /** Couleur d'accent de la route, mêlée à la couleur du thème affiché. */
  base: THREE.Color
}

function StationSet({ route, station, index, store, mats }: { route: RouteId; station: TraverseeStation; index: number; store: JourneyStore; mats: RouteMats }) {
  const group = useRef<THREE.Group>(null)
  const models = useRef<(THREE.Group | null)[]>([])
  const backdrop = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: route === 'passe' ? archivePlate(station.id, station.year) : futurePanel(station.id, station.year),
        transparent: true,
        toneMapped: false,
        fog: false,
      }),
    [route, station.id, station.year],
  )
  const items = useMemo(() => CATEGORIES.map((_, i) => stationItem(route, index, i)), [route, index])
  const colors = useMemo(() => items.map((it) => new THREE.Color(it?.color ?? mats.base)), [items, mats.base])
  const motion = useMemo<SceneMotion>(() => ({ z: 0, x: 0, opacity: 0, sweep: 0, sweepZ: 0 }), [])
  const tint = useMemo(() => new THREE.Color(), [])

  useFrame((state) => {
    const g = group.current
    if (!g) return
    const active = store.phase === 'simulation' && store.route === route && store.station === index
    g.visible = active
    if (!active) return
    sceneMotion(store, motion)
    g.position.set(motion.x, 0, VIEW_Z + motion.z)
    backdrop.opacity = motion.opacity
    mats.body.opacity = motion.opacity
    mats.accent.opacity = motion.opacity
    mats.plinth.opacity = motion.opacity
    // Chaque thème a sa couleur : l'accent de l'objet s'y accorde
    tint.copy(mats.base).lerp(colors[store.cat] ?? mats.base, 0.6)
    mats.accent.color.copy(tint)
    mats.accent.emissive.copy(tint)
    // Changement de thème : l'objet apparaît en grandissant sur son socle
    const pop = store.reduced ? 1 : easeOut(clamp01(store.catT / TIMING.catIn))
    models.current.forEach((m, i) => {
      if (!m) return
      m.visible = i === store.cat
      if (i !== store.cat) return
      m.scale.setScalar(3.3 * (0.72 + 0.28 * pop))
      m.position.y = 1.55 - (1 - pop) * 0.35
      if (!store.reduced) m.rotation.y = Math.PI / 2 + Math.sin(state.clock.elapsedTime * 0.45 + i) * 0.4 + (1 - pop) * 1.2
    })
  })

  return (
    <group ref={group} visible={false}>
      <mesh position={[BACKDROP_X, 1.5, 0]} rotation={[0, Math.PI / 2, 0]} material={backdrop}>
        <planeGeometry args={[8.2, 5.1]} />
      </mesh>
      {items.map((it, i) => (
        <group
          key={it?.code ?? i}
          ref={(el) => {
            models.current[i] = el
          }}
          position={[MODEL_X, 1.55, 0]}
          rotation={[0, Math.PI / 2, 0]}
          scale={3.3}
          visible={false}
        >
          <ExhibitModel kind={it?.model ?? 'globe'} body={mats.body} accent={mats.accent} />
        </group>
      ))}
      {route === 'passe' ? (
        <mesh position={[MODEL_X, -0.05, 0]} material={mats.plinth}>
          <cylinderGeometry args={[1.05, 1.15, 0.5, 40]} />
        </mesh>
      ) : (
        <mesh position={[MODEL_X, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.plinth}>
          <ringGeometry args={[0.9, 1.2, 64]} />
        </mesh>
      )}
    </group>
  )
}

/** Toutes les gares des deux routes, montées une fois ; seule la gare courante est visible. */
export function WindowScenes({ store }: { store: JourneyStore }) {
  const mats = useMemo<Record<RouteId, RouteMats>>(
    () => ({
      passe: {
        body: new THREE.MeshStandardMaterial({ color: PALETTE.passe.model, roughness: 0.42, metalness: 0.7, transparent: true }),
        accent: new THREE.MeshStandardMaterial({ color: PALETTE.passe.accent, emissive: PALETTE.passe.accent, emissiveIntensity: 0.55, roughness: 0.35, transparent: true }),
        plinth: new THREE.MeshStandardMaterial({ color: PALETTE.passe.paperDark, roughness: 0.9, transparent: true }),
        base: new THREE.Color(PALETTE.passe.accent),
      },
      futur: {
        body: new THREE.MeshStandardMaterial({ color: PALETTE.futur.model, roughness: 0.12, metalness: 0.35, transparent: true, emissive: PALETTE.futur.grid, emissiveIntensity: 0.18 }),
        accent: new THREE.MeshStandardMaterial({ color: PALETTE.futur.accent, emissive: PALETTE.futur.accent, emissiveIntensity: 1.4, roughness: 0.2, transparent: true }),
        plinth: new THREE.MeshBasicMaterial({ color: PALETTE.futur.accent, transparent: true, toneMapped: false, side: THREE.DoubleSide }),
        base: new THREE.Color(PALETTE.futur.accent),
      },
    }),
    [],
  )

  const sweepMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: radialGlow('sweep', 'rgba(255,255,255,1)', 'rgba(255,255,255,0.25)', 0.25),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    [],
  )
  const sweep = useRef<THREE.Mesh>(null)
  const motion = useMemo<SceneMotion>(() => ({ z: 0, x: 0, opacity: 0, sweep: 0, sweepZ: 0 }), [])

  useFrame(() => {
    const s = sweep.current
    if (!s) return
    sceneMotion(store, motion)
    // Avant la première gare : une lumière annonce l'ouverture de la fenêtre
    const leadSweep = store.phase === 'simulation' && store.station < 0 ? Math.max(0, 1 - Math.abs(store.t - (TIMING.lead - 0.3)) / 0.5) : 0
    const k = Math.max(motion.sweep, leadSweep)
    s.visible = k > 0.01
    sweepMat.opacity = k * (store.reduced ? 0.35 : 0.9)
    sweepMat.color.set(store.route === 'futur' ? PALETTE.futur.light : PALETTE.passe.light)
    s.position.z = VIEW_Z + (leadSweep > motion.sweep ? 0 : motion.sweepZ)
  })

  return (
    <group>
      {(['passe', 'futur'] as RouteId[]).map((route) =>
        ROUTES[route].stations.map((station, i) => (
          <StationSet key={station.id} route={route} station={station} index={i} store={store} mats={mats[route]} />
        )),
      )}
      <mesh ref={sweep} position={[-2.2, 1.45, VIEW_Z]} rotation={[0, Math.PI / 2, 0]} scale={[1.3, 6, 1]} material={sweepMat} visible={false}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  )
}
