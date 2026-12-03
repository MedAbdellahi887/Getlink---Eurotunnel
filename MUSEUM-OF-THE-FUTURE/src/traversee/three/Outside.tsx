import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { JourneyStore } from '../journey'
import { PALETTE } from '../palette'
import { nightSky, portalMembrane, radialGlow } from './textures'

const POLE_SPACING = 16
const POLE_COUNT = 14
const SLEEPERS = 70
const SLEEPER_SPACING = 0.75
const LIGHTS = 260
const LIGHT_DEPTH = 700

const wrap = (v: number, size: number) => ((v % size) + size) % size

/**
 * Le monde extérieur avant la Porte : un quai de nuit, des poteaux éclairés qui
 * défilent de plus en plus vite, une voie parallèle et des lumières lointaines.
 * Tout est déplacé selon `store.distance` : aucune allocation par image.
 */
export function Outside({ store }: { store: JourneyStore }) {
  const root = useRef<THREE.Group>(null)
  const poles = useRef<THREE.InstancedMesh>(null)
  const lamps = useRef<THREE.InstancedMesh>(null)
  const sleepers = useRef<THREE.InstancedMesh>(null)
  const platform = useRef<THREE.Group>(null)
  const lightsRef = useRef<THREE.Points>(null)

  const mats = useMemo(
    () => ({
      ground: new THREE.MeshStandardMaterial({ color: PALETTE.ground, roughness: 1 }),
      pole: new THREE.MeshStandardMaterial({ color: PALETTE.pole, roughness: 0.6, metalness: 0.4 }),
      lamp: new THREE.MeshBasicMaterial({ color: PALETTE.lampWarm, toneMapped: false }),
      rail: new THREE.MeshStandardMaterial({ color: PALETTE.rail, roughness: 0.35, metalness: 0.8 }),
      sleeper: new THREE.MeshStandardMaterial({ color: PALETTE.pole, roughness: 0.9 }),
      platform: new THREE.MeshStandardMaterial({ color: PALETTE.carriage.wallShade, roughness: 0.85 }),
      edge: new THREE.MeshBasicMaterial({ color: PALETTE.portal.gold, toneMapped: false }),
      sky: new THREE.MeshBasicMaterial({ map: nightSky(), side: THREE.BackSide, fog: false, depthWrite: false }),
      glow: new THREE.MeshBasicMaterial({
        map: radialGlow('lamp', 'rgba(255,217,160,0.9)', 'rgba(255,217,160,0.12)'),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    }),
    [],
  )

  const lightGeo = useMemo(() => {
    const pos = new Float32Array(LIGHTS * 3)
    for (let i = 0; i < LIGHTS; i++) {
      const side = i % 2 ? 1 : -1
      pos[i * 3] = side * (40 + ((i * 53) % 260))
      pos[i * 3 + 1] = -0.4 + ((i * 7) % 10) * 0.35
      pos[i * 3 + 2] = -((i * 97) % LIGHT_DEPTH)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.userData.base = pos.slice()
    return g
  }, [])
  const lightMat = useMemo(
    () => new THREE.PointsMaterial({ color: PALETTE.lampWarm, size: 2.2, sizeAttenuation: true, transparent: true, opacity: 0.85, toneMapped: false }),
    [],
  )

  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3(1, 1, 1) }), [])

  useFrame(() => {
    const visible = !store.inTunnel
    if (root.current) root.current.visible = visible
    if (!visible) return
    const d = store.distance

    // Poteaux de caténaire des deux côtés, et leurs lampes
    const pm = poles.current
    const lm = lamps.current
    if (pm && lm) {
      for (let i = 0; i < POLE_COUNT; i++) {
        const z = wrap(i * POLE_SPACING + d, POLE_COUNT * POLE_SPACING) - (POLE_COUNT - 2) * POLE_SPACING
        for (let side = 0; side < 2; side++) {
          const x = side ? 3.1 : -3.1
          tmp.m.compose(tmp.p.set(x, 2.6, z), tmp.q, tmp.s)
          pm.setMatrixAt(i * 2 + side, tmp.m)
          tmp.m.compose(tmp.p.set(x * 0.82, 5.2, z), tmp.q, tmp.s)
          lm.setMatrixAt(i * 2 + side, tmp.m)
        }
      }
      pm.instanceMatrix.needsUpdate = true
      lm.instanceMatrix.needsUpdate = true
    }

    // Traverses de la voie voisine
    const sm = sleepers.current
    if (sm) {
      for (let i = 0; i < SLEEPERS; i++) {
        const z = wrap(i * SLEEPER_SPACING + d, SLEEPERS * SLEEPER_SPACING) - (SLEEPERS - 8) * SLEEPER_SPACING
        tmp.m.compose(tmp.p.set(-4.6, -0.52, z), tmp.q, tmp.s)
        sm.setMatrixAt(i, tmp.m)
      }
      sm.instanceMatrix.needsUpdate = true
    }

    // Le quai du départ reste derrière le train
    if (platform.current) {
      platform.current.position.z = d
      platform.current.visible = d < 140
    }

    // Lumières lointaines (villages, routes)
    const lp = lightsRef.current
    if (lp) {
      const attr = lp.geometry.attributes.position as THREE.BufferAttribute
      const arr = attr.array as Float32Array
      const base = lp.geometry.userData.base as Float32Array
      for (let i = 0; i < LIGHTS; i++) arr[i * 3 + 2] = wrap(base[i * 3 + 2] + d, LIGHT_DEPTH) - LIGHT_DEPTH + 60
      attr.needsUpdate = true
    }
  })

  return (
    <group ref={root}>
      <mesh material={mats.sky} scale={400}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
      <mesh position={[0, -0.6, -150]} rotation={[-Math.PI / 2, 0, 0]} material={mats.ground}>
        <planeGeometry args={[600, 600]} />
      </mesh>
      <instancedMesh ref={poles} args={[undefined, mats.pole, POLE_COUNT * 2]} frustumCulled={false}>
        <boxGeometry args={[0.16, 6.4, 0.16]} />
      </instancedMesh>
      <instancedMesh ref={lamps} args={[undefined, mats.lamp, POLE_COUNT * 2]} frustumCulled={false}>
        <sphereGeometry args={[0.11, 10, 8]} />
      </instancedMesh>
      {/* Voie parallèle : deux rails continus et des traverses qui défilent */}
      {[-5.3, -3.9].map((x) => (
        <mesh key={x} position={[x, -0.44, -100]} material={mats.rail}>
          <boxGeometry args={[0.07, 0.1, 400]} />
        </mesh>
      ))}
      <instancedMesh ref={sleepers} args={[undefined, mats.sleeper, SLEEPERS]} frustumCulled={false}>
        <boxGeometry args={[2.4, 0.08, 0.22]} />
      </instancedMesh>
      <points ref={lightsRef} geometry={lightGeo} material={lightMat} frustumCulled={false} />

      {/* Quai de départ, côté grande baie */}
      <group ref={platform}>
        <mesh position={[-4.4, 0.2, -10]} material={mats.platform}>
          <boxGeometry args={[4.4, 1.6, 70]} />
        </mesh>
        <mesh position={[-2.24, 1.01, -10]} material={mats.edge}>
          <boxGeometry args={[0.08, 0.02, 70]} />
        </mesh>
        {[-38, -26, -14, -2, 10, 22].map((z) => (
          <group key={z} position={[-4.4, 1, z]}>
            <mesh position={[0, 1.6, 0]} material={mats.pole}>
              <boxGeometry args={[0.1, 3.2, 0.1]} />
            </mesh>
            <mesh position={[0.5, 3.2, 0]} material={mats.lamp}>
              <boxGeometry args={[1.1, 0.06, 0.14]} />
            </mesh>
            <mesh position={[0.5, 3, 0]} rotation={[0, Math.PI / 2, 0]} material={mats.glow}>
              <planeGeometry args={[3, 3]} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

/**
 * La Porte chronologique : un encadrement monumental de pierre sombre, cerné
 * de lumière blanche et or, que le train traverse. Elle apparaît au loin
 * pendant le départ, grandit, puis éclaire l'intérieur de la voiture.
 */
export function ChronoGate({ store }: { store: JourneyStore }) {
  const group = useRef<THREE.Group>(null)
  const membraneMat = useRef<THREE.MeshBasicMaterial>(null)
  const haloMat = useRef<THREE.MeshBasicMaterial>(null)

  const mats = useMemo(
    () => ({
      stone: new THREE.MeshStandardMaterial({ color: PALETTE.portal.stone, roughness: 0.6, metalness: 0.2 }),
      gold: new THREE.MeshBasicMaterial({ color: PALETTE.portal.gold, toneMapped: false }),
      white: new THREE.MeshBasicMaterial({ color: PALETTE.portal.white, toneMapped: false }),
      goldDeep: new THREE.MeshStandardMaterial({ color: PALETTE.portal.goldDeep, roughness: 0.3, metalness: 0.9, emissive: PALETTE.portal.goldDeep, emissiveIntensity: 0.4 }),
      rays: new THREE.MeshBasicMaterial({
        map: radialGlow('ray', 'rgba(255,240,205,0.5)', 'rgba(255,240,205,0.05)', 0.3),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    }),
    [],
  )
  const membrane = useMemo(() => portalMembrane(), [])
  const halo = useMemo(() => radialGlow('halo', 'rgba(255,240,200,0.85)', 'rgba(242,198,109,0.14)', 0.35), [])

  useFrame((state) => {
    const g = group.current
    if (!g) return
    const active = store.phase === 'departure' || (store.phase === 'crossing' && !store.inTunnel)
    g.visible = active
    if (!active) return
    const z = store.portalZ
    g.position.z = z
    // Apparition progressive au loin, puis éclat à l'approche
    const reveal = THREE.MathUtils.smoothstep(store.phase === 'departure' ? store.t : 99, 0.8, 3.2)
    const near = THREE.MathUtils.smoothstep(z, -70, -4)
    const pulse = 0.92 + Math.sin(state.clock.elapsedTime * 2.4) * 0.08
    if (membraneMat.current) membraneMat.current.opacity = reveal * (0.45 + near * 0.55) * pulse
    if (haloMat.current) haloMat.current.opacity = reveal * (0.35 + near * 0.65)
    mats.rays.opacity = reveal * (0.25 + near * 0.6)
    mats.gold.color.set(PALETTE.portal.gold).multiplyScalar(0.6 + reveal * 0.8 + near * 1.6)
    mats.white.color.set(PALETTE.portal.white).multiplyScalar(0.6 + reveal * 0.6 + near * 2)
  })

  const frame = (w: number, h: number, t: number, mat: THREE.Material, zOff = 0) => (
    <group position={[0, 0, zOff]}>
      <mesh position={[-w / 2, h / 2 - 0.6, 0]} material={mat}>
        <boxGeometry args={[t, h, t]} />
      </mesh>
      <mesh position={[w / 2, h / 2 - 0.6, 0]} material={mat}>
        <boxGeometry args={[t, h, t]} />
      </mesh>
      <mesh position={[0, h - 0.6, 0]} material={mat}>
        <boxGeometry args={[w + t, t, t]} />
      </mesh>
    </group>
  )

  return (
    <group ref={group} visible={false} position={[0, 0, -120]}>
      {/* Halo derrière la Porte */}
      <mesh position={[0, 5, -6]} scale={[38, 30, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial ref={haloMat} map={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
      </mesh>
      {/* Rayons */}
      {[-0.9, -0.45, 0, 0.45, 0.9].map((a) => (
        <mesh key={a} position={[0, 5, -2]} rotation={[0, 0, a]} scale={[1.2, 34, 1]} material={mats.rays}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
      {/* Pierre : piliers et linteau */}
      <mesh position={[-5.6, 5.2, 0]} material={mats.stone}>
        <boxGeometry args={[1.8, 12.4, 1.8]} />
      </mesh>
      <mesh position={[5.6, 5.2, 0]} material={mats.stone}>
        <boxGeometry args={[1.8, 12.4, 1.8]} />
      </mesh>
      <mesh position={[0, 11.9, 0]} material={mats.stone}>
        <boxGeometry args={[13, 1.9, 1.8]} />
      </mesh>
      {/* Encadrements de lumière, en retrait successif */}
      {frame(9.4, 11.6, 0.14, mats.gold, 0.92)}
      {frame(8.6, 10.9, 0.1, mats.white, 0.95)}
      {frame(10.4, 12.3, 0.2, mats.goldDeep, 0.85)}
      {/* Seuil doré */}
      <mesh position={[0, -0.5, 0.6]} material={mats.gold}>
        <boxGeometry args={[9.6, 0.06, 0.5]} />
      </mesh>
      {/* Membrane de lumière que le train traverse */}
      <mesh position={[0, 4.85, 0]}>
        <planeGeometry args={[8.5, 10.8]} />
        <meshBasicMaterial ref={membraneMat} map={membrane} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}
