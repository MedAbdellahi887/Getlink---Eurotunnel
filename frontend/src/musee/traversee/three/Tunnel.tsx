import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { JourneyStore } from '../journey'
import { PALETTE } from '../palette'

const RINGS = 26
const RING_SPACING = 7
const DEPTH = RINGS * RING_SPACING
const STREAKS = 420
const AXIS_Y = 1.25
/** Assez large pour que les scènes des fenêtres soient dans le tunnel. */
const RADIUS = 7.6

const ARRIVAL = new THREE.Color(PALETTE.arrival)

const wrap = (v: number, size: number) => ((v % size) + size) % size

/**
 * Le tunnel du temps, autour de la voiture.
 *   - neutre (question) : anneaux ronds lavande, traînées lentes vers l'arrière
 *   - passé  : anneaux ronds ambrés qui vacillent comme une vieille pellicule,
 *              traînées qui remontent vers l'avant (le temps rembobine)
 *   - futur  : anneaux hexagonaux cyan qui tournent et respirent, traînées rapides
 *   - arrivée : tout s'éclaircit vers la lumière blanche du musée
 */
export function Tunnel({ store }: { store: JourneyStore }) {
  const root = useRef<THREE.Group>(null)
  const round = useRef<THREE.InstancedMesh>(null)
  const hex = useRef<THREE.InstancedMesh>(null)
  const streaks = useRef<THREE.LineSegments>(null)
  const flow = useRef(0)
  const spin = useRef(0)

  const roundMat = useMemo(() => new THREE.MeshBasicMaterial({ color: PALETTE.neutral.ring, toneMapped: false, transparent: true }), [])
  const hexMat = useMemo(() => new THREE.MeshBasicMaterial({ color: PALETTE.futur.ring, toneMapped: false, transparent: true, opacity: 0 }), [])
  const streakMat = useMemo(
    () => new THREE.LineBasicMaterial({ color: PALETTE.neutral.streak, transparent: true, opacity: 0.6, toneMapped: false }),
    [],
  )
  const wallMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: PALETTE.neutral.fog, side: THREE.BackSide, transparent: true, opacity: 0.9 }),
    [],
  )

  const streakGeo = useMemo(() => {
    const pos = new Float32Array(STREAKS * 6)
    const seeds = new Float32Array(STREAKS * 3)
    for (let i = 0; i < STREAKS; i++) {
      const a = (i * 2.39996) % (Math.PI * 2)
      const r = 2.4 + ((i * 17) % 100) * 0.05
      seeds[i * 3] = Math.cos(a) * r
      seeds[i * 3 + 1] = AXIS_Y + Math.sin(a) * r
      seeds[i * 3 + 2] = (i * 37) % DEPTH
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.userData.seeds = seeds
    return g
  }, [])

  const tmp = useMemo(
    () => ({
      m: new THREE.Matrix4(),
      p: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      e: new THREE.Euler(),
      s: new THREE.Vector3(),
      target: new THREE.Color(),
      streak: new THREE.Color(),
      wall: new THREE.Color(),
    }),
    [],
  )

  useFrame((state, delta) => {
    const g = root.current
    if (!g) return
    g.visible = store.inTunnel
    if (!store.inTunnel) return
    const dt = store.paused ? 0 : Math.min(delta, 0.05)
    const route = store.phase === 'simulation' || store.phase === 'arrival' ? store.route : null
    const arriving = store.phase === 'arrival' ? THREE.MathUtils.smoothstep(store.t, 0.5, 3.2) : 0
    const motion = store.reduced ? 0.15 : 1

    // Sens et rythme des traînées selon le temps choisi
    const dir = route === 'passe' ? -0.8 : 1
    flow.current += dt * store.speed * dir * 1.4 * motion
    spin.current += dt * (route === 'futur' ? 0.6 : 0.08) * motion

    // Couleurs : on glisse vers la palette de la route, puis vers la lumière d'arrivée
    const k = 1 - Math.exp(-dt * 2.5)
    if (route === 'passe') {
      tmp.target.set(PALETTE.passe.ring)
      tmp.streak.set(PALETTE.passe.streak)
      tmp.wall.set(PALETTE.passe.fog)
    } else if (route === 'futur') {
      tmp.target.set(PALETTE.futur.ring)
      tmp.streak.set(PALETTE.futur.streak)
      tmp.wall.set(PALETTE.futur.fog)
    } else {
      tmp.target.set(PALETTE.neutral.ring)
      tmp.streak.set(PALETTE.neutral.streak)
      tmp.wall.set(PALETTE.neutral.fog)
    }
    if (arriving > 0) {
      tmp.target.lerp(ARRIVAL, arriving)
      tmp.wall.lerp(ARRIVAL, arriving * 0.85)
    }
    roundMat.color.lerp(tmp.target, k)
    hexMat.color.copy(roundMat.color)
    streakMat.color.lerp(tmp.streak, k)
    wallMat.color.lerp(tmp.wall, k)

    // Le passé vacille, le futur respire ; la question laisse le tunnel calme
    const t = state.clock.elapsedTime
    const flicker = route === 'passe' && !store.reduced ? 0.82 + Math.sin(t * 23) * 0.06 + Math.sin(t * 7.3) * 0.08 : 1
    const hexShare = route === 'futur' ? 1 : 0
    const hexOpacity = THREE.MathUtils.lerp(hexMat.opacity, hexShare, k)
    hexMat.opacity = hexOpacity * (1 - arriving)
    roundMat.opacity = (1 - hexOpacity) * flicker * (1 - arriving * 0.7)
    // Pendant la simulation, les traînées s'effacent pour laisser lire la scène
    streakMat.opacity = (store.phase === 'choice' ? 0.35 : store.phase === 'simulation' && store.station >= 0 ? 0.28 : 0.65) * (1 - arriving * 0.8)

    const rm = round.current
    const hm = hex.current
    if (rm && hm) {
      for (let i = 0; i < RINGS; i++) {
        const z = wrap(i * RING_SPACING + flow.current, DEPTH) - DEPTH + 10
        const breathe = route === 'futur' && !store.reduced ? 1 + Math.sin(i * 0.9 + t * 1.6) * 0.07 : 1
        tmp.e.set(0, 0, route === 'futur' ? spin.current * (i % 2 ? 1 : -1) + i * 0.26 : 0)
        tmp.q.setFromEuler(tmp.e)
        tmp.s.set(RADIUS * breathe, RADIUS * breathe, 1)
        tmp.m.compose(tmp.p.set(0, AXIS_Y, z), tmp.q, tmp.s)
        rm.setMatrixAt(i, tmp.m)
        hm.setMatrixAt(i, tmp.m)
      }
      rm.instanceMatrix.needsUpdate = true
      hm.instanceMatrix.needsUpdate = true
    }

    const ls = streaks.current
    if (ls) {
      const attr = ls.geometry.attributes.position as THREE.BufferAttribute
      const arr = attr.array as Float32Array
      const seeds = ls.geometry.userData.seeds as Float32Array
      const len = (0.3 + store.speed * 0.16) * motion * Math.sign(dir)
      for (let i = 0; i < STREAKS; i++) {
        const z = wrap(seeds[i * 3 + 2] + flow.current * 1.3, DEPTH) - DEPTH + 10
        arr[i * 6] = arr[i * 6 + 3] = seeds[i * 3]
        arr[i * 6 + 1] = arr[i * 6 + 4] = seeds[i * 3 + 1]
        arr[i * 6 + 2] = z
        arr[i * 6 + 5] = z - len
      }
      attr.needsUpdate = true
    }
  })

  return (
    <group ref={root} visible={false}>
      {/* Paroi : un long cylindre vu de l'intérieur, teinté par la route */}
      <mesh position={[0, AXIS_Y, -60]} rotation={[Math.PI / 2, 0, 0]} material={wallMat}>
        <cylinderGeometry args={[RADIUS + 1.2, RADIUS + 1.2, 220, 36, 1, true]} />
      </mesh>
      <instancedMesh ref={round} args={[undefined, roundMat, RINGS]} frustumCulled={false}>
        <torusGeometry args={[1, 0.006, 6, 96]} />
      </instancedMesh>
      <instancedMesh ref={hex} args={[undefined, hexMat, RINGS]} frustumCulled={false}>
        <torusGeometry args={[1.05, 0.007, 4, 6]} />
      </instancedMesh>
      <lineSegments ref={streaks} geometry={streakGeo} material={streakMat} frustumCulled={false} />
    </group>
  )
}
