import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { ExhibitModel } from '../../museum/rooms/visuals'
import { ROUTES, type RouteId, type TraverseeScene } from '../../data/traversee/scenes'
import { sceneDuration, TIMING, type JourneyStore } from '../journey'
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
  /** Lumière du tunnel qui balaie la fenêtre entre deux scènes (0..1) et sa position. */
  sweep: number
  sweepZ: number
}

/**
 * Mouvement d'une scène devant la fenêtre, selon la route :
 *   - passé : la scène glisse le long du train, ralentit devant le passager, repart ;
 *   - futur : elle surgit du lointain, s'arrête, puis file vers l'arrière ;
 *   - mouvement réduit : la scène reste en place, fondu à l'entrée et à la sortie.
 */
export function sceneMotion(store: JourneyStore, out: SceneMotion): SceneMotion {
  out.z = 0
  out.x = 0
  out.opacity = 0
  out.sweep = 0
  out.sweepZ = 0
  if (store.phase !== 'simulation' || !store.route || store.scene < 0) return out
  const d = sceneDuration(store.route)
  const u = clamp01(store.sceneT / d)
  // Balayage de lumière aux deux bords de la scène
  const edge = Math.min(u, 1 - u) * d
  out.sweep = Math.max(0, 1 - edge / 0.7)
  out.sweepZ = u < 0.5 ? -8 + (edge / 0.7) * 8 : 8 - (edge / 0.7) * 8

  if (store.reduced) {
    out.opacity = Math.min(1, edge / 0.8)
    return out
  }
  out.opacity = Math.min(1, edge / 0.35)
  if (store.route === 'passe') {
    if (u < 0.17) out.z = -14 + easeOut(u / 0.17) * 13.4
    else if (u < 0.85) out.z = -0.6 + ((u - 0.17) / 0.68) * 1.2
    else out.z = 0.6 + easeIn((u - 0.85) / 0.15) * 14
  } else {
    if (u < 0.2) {
      const k = easeOut(u / 0.2)
      out.x = -22 * (1 - k)
      out.z = -6 * (1 - k)
    } else if (u < 0.87) out.z = ((u - 0.2) / 0.67) * 0.5
    else out.z = 0.5 + easeIn((u - 0.87) / 0.13) * 18
  }
  return out
}

function SceneSet({ route, scene, index, store, mats }: { route: RouteId; scene: TraverseeScene; index: number; store: JourneyStore; mats: RouteMats }) {
  const group = useRef<THREE.Group>(null)
  const model = useRef<THREE.Group>(null)
  const backdrop = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: route === 'passe' ? archivePlate(scene.id, scene.year) : futurePanel(scene.id, scene.year),
        transparent: true,
        toneMapped: false,
        fog: false,
      }),
    [route, scene.id, scene.year],
  )
  const motion = useMemo<SceneMotion>(() => ({ z: 0, x: 0, opacity: 0, sweep: 0, sweepZ: 0 }), [])

  useFrame((state) => {
    const g = group.current
    if (!g) return
    const active = store.phase === 'simulation' && store.route === route && store.scene === index
    g.visible = active
    if (!active) return
    sceneMotion(store, motion)
    g.position.set(motion.x, 0, VIEW_Z + motion.z)
    backdrop.opacity = motion.opacity
    mats.body.opacity = motion.opacity
    mats.accent.opacity = motion.opacity
    mats.plinth.opacity = motion.opacity
    if (model.current && !store.reduced) {
      model.current.rotation.y = Math.PI / 2 + Math.sin(state.clock.elapsedTime * 0.45 + index) * 0.4
    }
  })

  return (
    <group ref={group} visible={false}>
      <mesh position={[BACKDROP_X, 1.5, 0]} rotation={[0, Math.PI / 2, 0]} material={backdrop}>
        <planeGeometry args={[8.2, 5.1]} />
      </mesh>
      <group ref={model} position={[MODEL_X, 1.55, 0]} rotation={[0, Math.PI / 2, 0]} scale={3.3}>
        <ExhibitModel kind={scene.model} body={mats.body} accent={mats.accent} />
      </group>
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

interface RouteMats {
  body: THREE.MeshStandardMaterial
  accent: THREE.MeshStandardMaterial
  plinth: THREE.Material & { opacity: number }
}

/** Toutes les scènes des deux routes, montées une fois ; seule la scène courante est visible. */
export function WindowScenes({ store }: { store: JourneyStore }) {
  const mats = useMemo<Record<RouteId, RouteMats>>(
    () => ({
      passe: {
        body: new THREE.MeshStandardMaterial({ color: PALETTE.passe.model, roughness: 0.42, metalness: 0.7, transparent: true }),
        accent: new THREE.MeshStandardMaterial({ color: PALETTE.passe.accent, emissive: PALETTE.passe.accent, emissiveIntensity: 0.55, roughness: 0.35, transparent: true }),
        plinth: new THREE.MeshStandardMaterial({ color: PALETTE.passe.paperDark, roughness: 0.9, transparent: true }),
      },
      futur: {
        body: new THREE.MeshStandardMaterial({ color: PALETTE.futur.model, roughness: 0.12, metalness: 0.35, transparent: true, emissive: PALETTE.futur.grid, emissiveIntensity: 0.18 }),
        accent: new THREE.MeshStandardMaterial({ color: PALETTE.futur.accent, emissive: PALETTE.futur.accent, emissiveIntensity: 1.4, roughness: 0.2, transparent: true }),
        plinth: new THREE.MeshBasicMaterial({ color: PALETTE.futur.accent, transparent: true, toneMapped: false, side: THREE.DoubleSide }),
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
    // Avant la première scène : une lumière annonce l'ouverture de la fenêtre
    const leadSweep = store.phase === 'simulation' && store.scene < 0 ? Math.max(0, 1 - Math.abs(store.t - (TIMING.lead - 0.3)) / 0.5) : 0
    const k = Math.max(motion.sweep, leadSweep)
    s.visible = k > 0.01
    sweepMat.opacity = k * (store.reduced ? 0.35 : 0.9)
    sweepMat.color.set(store.route === 'futur' ? PALETTE.futur.light : PALETTE.passe.light)
    s.position.z = VIEW_Z + (leadSweep > motion.sweep ? 0 : motion.sweepZ)
  })

  return (
    <group>
      {(['passe', 'futur'] as RouteId[]).map((route) =>
        ROUTES[route].scenes.map((scene, i) => (
          <SceneSet key={scene.id} route={route} scene={scene} index={i} store={store} mats={mats[route]} />
        )),
      )}
      <mesh ref={sweep} position={[-2.2, 1.45, VIEW_Z]} rotation={[0, Math.PI / 2, 0]} scale={[1.3, 6, 1]} material={sweepMat} visible={false}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  )
}
