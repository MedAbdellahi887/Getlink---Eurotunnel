import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { JourneyStore } from '../journey'
import { PALETTE } from '../palette'
import { Carriage } from './Carriage'
import { ChronoGate, Outside } from './Outside'
import { Tunnel } from './Tunnel'
import { sceneMotion, VIEW_Z, WindowScenes, type SceneMotion } from './WindowScenes'

/** Œil du passager, assis côté couloir, rang du milieu. */
const EYE = new THREE.Vector3(-0.5, 1.2, VIEW_Z)
const YAW_FORWARD = 0.14
const YAW_WINDOW = Math.PI / 2 - 0.04
/** Décalage du regard sur écran large (rad) : la gare passe d'environ 50 % à 62 % de la largeur. */
const WINDOW_SHIFT = 0.22

const smooth = THREE.MathUtils.smoothstep

const C = {
  night: new THREE.Color(PALETTE.night),
  neutral: new THREE.Color(PALETTE.neutral.fog),
  passe: new THREE.Color(PALETTE.passe.fog),
  futur: new THREE.Color(PALETTE.futur.fog),
  arrival: new THREE.Color(PALETTE.arrival),
  passeLight: new THREE.Color(PALETTE.passe.light),
  futurLight: new THREE.Color(PALETTE.futur.light),
  neutralLight: new THREE.Color(PALETTE.neutral.ring),
}

/**
 * Éclairage : un nombre de lumières fixe pendant tout le voyage (seules les
 * intensités et positions changent), pour ne jamais recompiler les shaders.
 */
function LightRig({ store }: { store: JourneyStore }) {
  const hemi = useRef<THREE.HemisphereLight>(null)
  const platform = useRef<THREE.PointLight>(null)
  const portal = useRef<THREE.PointLight>(null)
  const route = useRef<THREE.PointLight>(null)
  const scene = useRef<THREE.PointLight>(null)
  const motion = useMemo<SceneMotion>(() => ({ z: 0, x: 0, opacity: 0, sweep: 0, sweepZ: 0 }), [])
  const tmp = useMemo(() => new THREE.Color(), [])

  useFrame(() => {
    const s = store
    sceneMotion(s, motion)
    // Lampe du quai, tant que le quai est visible
    if (platform.current) {
      platform.current.position.set(-3.9, 3.9, -2 + s.distance)
      platform.current.intensity = !s.inTunnel && s.distance < 60 ? 7 : 0
    }
    // La lumière de la Porte glisse de l'avant vers l'arrière de la voiture
    if (portal.current) {
      const active = s.phase === 'departure' || s.phase === 'crossing'
      const near = smooth(s.portalZ, -60, -3)
      const passed = smooth(s.portalZ, 1, 3.6)
      portal.current.position.set(0, 2, Math.min(s.portalZ + 0.6, 2.4))
      portal.current.intensity = active ? near * near * (1 - passed) * 55 : 0
    }
    // Lumière du tunnel : elle pulse au passage des anneaux et suit les balayages
    if (route.current) {
      const r = s.phase === 'simulation' || s.phase === 'arrival' ? s.route : null
      tmp.copy(r === 'passe' ? C.passeLight : r === 'futur' ? C.futurLight : C.neutralLight)
      route.current.color.copy(tmp)
      const pulse = s.reduced ? 0.5 : Math.pow(Math.max(0, Math.cos((s.distance / 7) * Math.PI * 2)), 6)
      const arriving = s.phase === 'arrival' ? smooth(s.t, 0.5, 3.2) : 0
      route.current.intensity = s.inTunnel ? 1.2 + pulse * 3.5 + motion.sweep * 16 + arriving * 6 : 0
      route.current.position.set(-2.4, 1.6, VIEW_Z + (motion.sweep > 0.01 ? motion.sweepZ * 0.35 : -1.5))
    }
    // Lumière de la scène vue par la fenêtre
    if (scene.current) {
      scene.current.color.copy(s.route === 'futur' ? C.futurLight : C.passeLight)
      scene.current.position.set(-3.2 + motion.x, 3.2, VIEW_Z + motion.z + 1.4)
      scene.current.intensity = motion.opacity * 24
    }
    if (hemi.current) hemi.current.intensity = s.inTunnel ? 0.7 : 0.95
  })

  return (
    <>
      <hemisphereLight ref={hemi} args={[PALETTE.carriage.lightStrip, PALETTE.ground, 0.6]} />
      <ambientLight intensity={0.22} />
      {/* Plafonniers chauds de la voiture */}
      <pointLight position={[-0.3, 2.15, -2.7]} color={PALETTE.carriage.lightStrip} intensity={2.6} distance={6} decay={1.3} />
      <pointLight position={[0, 2.15, -0.4]} color={PALETTE.carriage.lightStrip} intensity={2.4} distance={7} decay={1.3} />
      <pointLight ref={platform} color={PALETTE.lampWarm} intensity={0} distance={10} decay={2} />
      <pointLight ref={portal} color={PALETTE.portal.glow} intensity={0} distance={16} decay={1.6} />
      <pointLight ref={route} intensity={0} distance={9} decay={1.6} />
      <pointLight ref={scene} intensity={0} distance={12} decay={1.6} />
    </>
  )
}

/** Regard du passager : vers l'avant, puis vers la grande baie pendant la simulation. */
function CameraRig({ store }: { store: JourneyStore }) {
  const { camera, size } = useThree()
  const time = useRef(0)
  const look = useRef({ x: 0, y: 0 })
  // Écran large : le regard se tourne un peu plus vers l'arrière, la gare s'affiche à droite
  // de la carte d'information (les flèches des thèmes l'encadrent, voir .trv-flank).
  const wide = size.width / size.height > 1.2 && size.width > 720

  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      const portrait = size.width / size.height < 0.9
      camera.fov = portrait ? 78 : 58
      camera.near = 0.05
      camera.far = 700
      camera.updateProjectionMatrix()
    }
  }, [camera, size.width, size.height])

  useFrame((_, delta) => {
    const dt = store.paused ? 0 : Math.min(delta, 0.05)
    time.current += dt
    const t = time.current
    const calm = store.reduced
    const k = smooth(store.look, 0, 1)
    // Le regard suit doucement la souris (jamais en mouvement réduit)
    const follow = 1 - Math.exp(-dt * 3)
    look.current.x += ((calm ? 0 : store.pointerX) - look.current.x) * follow
    look.current.y += ((calm ? 0 : store.pointerY) - look.current.y) * follow
    const yaw = THREE.MathUtils.lerp(YAW_FORWARD, YAW_WINDOW + (wide ? WINDOW_SHIFT : 0), k) - look.current.x * 0.06
    const pitch = THREE.MathUtils.lerp(-0.035, -0.02, k) - look.current.y * 0.035
    // Balancement de la voiture : il grandit avec la vitesse
    const sway = calm ? 0 : Math.min(1, store.speed / 30)
    const breathe = calm ? 0 : Math.sin(t * 0.6) * 0.004
    camera.position.set(
      EYE.x + Math.sin(t * 1.7) * 0.006 * sway,
      EYE.y + breathe + Math.sin(t * 2.3 + 1) * 0.008 * sway + Math.sin(t * 13) * 0.0012 * sway,
      EYE.z,
    )
    camera.rotation.set(pitch, yaw, Math.sin(t * 0.9) * 0.004 * sway, 'YXZ')
  })
  return null
}

/** Fond et brouillard : nuit, puis tunnel teinté par la route, puis lumière d'arrivée. */
function Atmosphere({ store }: { store: JourneyStore }) {
  const { scene } = useThree()
  const bg = useMemo(() => new THREE.Color(PALETTE.night), [])
  const fog = useMemo(() => new THREE.Fog(PALETTE.night, 40, 320), [])
  const target = useMemo(() => new THREE.Color(), [])

  useEffect(() => {
    scene.background = bg
    scene.fog = fog
    return () => {
      scene.background = null
      scene.fog = null
    }
  }, [scene, bg, fog])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    if (!store.inTunnel) {
      target.copy(C.night)
      fog.near = 40
      fog.far = 320
      bg.copy(target)
    } else {
      const r = store.phase === 'simulation' || store.phase === 'arrival' ? store.route : null
      target.copy(r === 'passe' ? C.passe : r === 'futur' ? C.futur : C.neutral)
      if (store.phase === 'arrival') target.lerp(C.arrival, smooth(store.t, 0.5, 3.4) * 0.9)
      fog.near = 8
      fog.far = 110
      bg.lerp(target, 1 - Math.exp(-dt * 2.5))
    }
    fog.color.copy(bg)
  })
  return null
}

export function TrainScene({ store, sign }: { store: JourneyStore; sign: string }) {
  // Les scènes des fenêtres sont préparées après la première image du quai,
  // pendant que le passager lit l'écran d'accueil.
  const [scenesReady, setScenesReady] = useState(false)
  const { gl } = useThree()
  useEffect(() => {
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    const run = () => setScenesReady(true)
    if (idle) {
      const id = idle(run, { timeout: 1500 })
      return () => (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(id)
    }
    const id = window.setTimeout(run, 900)
    return () => window.clearTimeout(id)
  }, [])
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = 1.05
  }, [gl])

  return (
    <>
      <Atmosphere store={store} />
      <CameraRig store={store} />
      <LightRig store={store} />
      <Carriage sign={sign} />
      <Outside store={store} />
      <ChronoGate store={store} />
      <Tunnel store={store} />
      {scenesReady && <WindowScenes store={store} />}
    </>
  )
}
