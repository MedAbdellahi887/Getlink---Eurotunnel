import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { PALETTE } from '../palette'
import { DestinationSign, glassStreaks, seatFabric } from './textures'

/**
 * La voiture panoramique, vue depuis un siège passager.
 * Repère (mètres) : le train avance vers -Z ; plancher à y = 0 ;
 * caisse de x = -1.4 à 1.4, de z = -3.6 (pare-brise) à z = 2.6.
 * Grande baie à gauche (x = -1.4) pour les scènes, pare-brise à l'avant pour la Porte.
 */
export const CAR = {
  halfWidth: 1.4,
  height: 2.36,
  front: -3.6,
  back: 2.6,
  windowBottom: 0.86,
  windowTop: 2.02,
  windowFront: -3.1,
  windowBack: 2.2,
  mullion: 0.35,
  shieldBottom: 0.84,
  shieldTop: 2.08,
  shieldHalf: 1.22,
}

/** Rang du passager. */
export const FRONT_ROW = -1.62

type V3 = [number, number, number]

function Box({ size, pos, mat, rot }: { size: V3; pos: V3; mat: THREE.Material; rot?: V3 }) {
  return (
    <mesh position={pos} rotation={rot} material={mat}>
      <boxGeometry args={size} />
    </mesh>
  )
}

function Seat({ x, z, mats, alt }: { x: number; z: number; mats: SeatMats; alt?: boolean }) {
  return (
    <group position={[x, 0, z]}>
      {/* Pied et coque */}
      <Box size={[0.08, 0.38, 0.32]} pos={[0, 0.19, 0]} mat={mats.shell} />
      {/* Assise */}
      <Box size={[0.46, 0.12, 0.48]} pos={[0, 0.45, -0.02]} mat={alt ? mats.fabricAlt : mats.fabric} />
      {/* Dossier incliné */}
      <group position={[0, 0.5, 0.22]} rotation={[0.13, 0, 0]}>
        <Box size={[0.46, 0.78, 0.1]} pos={[0, 0.39, 0]} mat={alt ? mats.fabricAlt : mats.fabric} />
        <Box size={[0.48, 0.8, 0.04]} pos={[0, 0.39, 0.07]} mat={mats.shell} />
        {/* Appui-tête et sa housse claire */}
        <Box size={[0.38, 0.2, 0.12]} pos={[0, 0.86, 0.01]} mat={mats.fabric} />
        <Box size={[0.3, 0.12, 0.005]} pos={[0, 0.86, -0.062]} mat={mats.cover} />
      </group>
      {/* Accoudoir côté couloir */}
      <Box size={[0.05, 0.05, 0.4]} pos={[x < 0 ? 0.26 : -0.26, 0.66, 0.02]} mat={mats.chrome} />
    </group>
  )
}

interface SeatMats {
  fabric: THREE.Material
  fabricAlt: THREE.Material
  shell: THREE.Material
  chrome: THREE.Material
  cover: THREE.Material
}

export function Carriage({ sign }: { sign: string }) {
  const mats = useMemo(() => {
    const C = PALETTE.carriage
    const fabric = seatFabric()
    return {
      wall: new THREE.MeshStandardMaterial({ color: C.wall, roughness: 0.7 }),
      wallShade: new THREE.MeshStandardMaterial({ color: C.wallShade, roughness: 0.75 }),
      floor: new THREE.MeshStandardMaterial({ color: C.floor, roughness: 0.9 }),
      ceiling: new THREE.MeshStandardMaterial({ color: C.ceiling, roughness: 0.8 }),
      trim: new THREE.MeshStandardMaterial({ color: C.trim, roughness: 0.5, metalness: 0.3 }),
      chrome: new THREE.MeshStandardMaterial({ color: C.chrome, roughness: 0.35, metalness: 0.35 }),
      strip: new THREE.MeshBasicMaterial({ color: C.lightStrip, toneMapped: false }),
      dash: new THREE.MeshStandardMaterial({ color: C.dash, roughness: 0.4, metalness: 0.2 }),
      screen: new THREE.MeshBasicMaterial({ color: C.dashScreen, toneMapped: false }),
      glass: new THREE.MeshBasicMaterial({ color: C.glass, transparent: true, opacity: 0.05, depthWrite: false }),
      streaks: new THREE.MeshBasicMaterial({
        map: glassStreaks(),
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      seat: {
        fabric: new THREE.MeshStandardMaterial({ map: fabric, roughness: 0.95 }),
        fabricAlt: new THREE.MeshStandardMaterial({ map: fabric, color: C.seatFabricAlt, roughness: 0.95 }),
        shell: new THREE.MeshStandardMaterial({ color: C.seatShell, roughness: 0.6, metalness: 0.1 }),
        chrome: new THREE.MeshStandardMaterial({ color: C.chrome, roughness: 0.35, metalness: 0.35 }),
        cover: new THREE.MeshStandardMaterial({ color: C.ceiling, roughness: 0.9 }),
      } satisfies SeatMats,
    }
  }, [])

  const signBoard = useMemo(() => new DestinationSign(), [])
  useEffect(() => signBoard.set(sign), [sign, signBoard])
  const signMat = useMemo(
    () => new THREE.MeshBasicMaterial({ map: signBoard.texture, toneMapped: false }),
    [signBoard],
  )

  const W = CAR.halfWidth
  const H = CAR.height
  const len = CAR.back - CAR.front
  const midZ = (CAR.back + CAR.front) / 2

  // Mur gauche : allège, bandeau haut et montants autour de la grande baie
  const leftWall = (
    <group>
      <Box size={[0.08, CAR.windowBottom, len]} pos={[-W, CAR.windowBottom / 2, midZ]} mat={mats.wall} />
      <Box size={[0.08, H - CAR.windowTop, len]} pos={[-W, (H + CAR.windowTop) / 2, midZ]} mat={mats.wall} />
      <Box size={[0.1, CAR.windowTop - CAR.windowBottom, CAR.windowFront - CAR.front]} pos={[-W, (CAR.windowTop + CAR.windowBottom) / 2, (CAR.windowFront + CAR.front) / 2]} mat={mats.wall} />
      <Box size={[0.1, CAR.windowTop - CAR.windowBottom, CAR.back - CAR.windowBack]} pos={[-W, (CAR.windowTop + CAR.windowBottom) / 2, (CAR.back + CAR.windowBack) / 2]} mat={mats.wall} />
      {/* Meneau, tablette et joint de la baie */}
      <Box size={[0.12, CAR.windowTop - CAR.windowBottom, 0.09]} pos={[-W + 0.01, (CAR.windowTop + CAR.windowBottom) / 2, CAR.mullion]} mat={mats.trim} />
      <Box size={[0.2, 0.04, CAR.windowBack - CAR.windowFront]} pos={[-W + 0.09, CAR.windowBottom - 0.01, (CAR.windowBack + CAR.windowFront) / 2]} mat={mats.trim} />
      <Box size={[0.06, 0.03, CAR.windowBack - CAR.windowFront]} pos={[-W + 0.04, CAR.windowTop + 0.01, (CAR.windowBack + CAR.windowFront) / 2]} mat={mats.trim} />
      {/* Vitrage et reflets */}
      <mesh position={[-W + 0.02, (CAR.windowTop + CAR.windowBottom) / 2, (CAR.windowBack + CAR.windowFront) / 2]} rotation={[0, Math.PI / 2, 0]} material={mats.glass}>
        <planeGeometry args={[CAR.windowBack - CAR.windowFront, CAR.windowTop - CAR.windowBottom]} />
      </mesh>
      <mesh position={[-W + 0.03, (CAR.windowTop + CAR.windowBottom) / 2, (CAR.windowBack + CAR.windowFront) / 2]} rotation={[0, Math.PI / 2, 0]} material={mats.streaks}>
        <planeGeometry args={[CAR.windowBack - CAR.windowFront, CAR.windowTop - CAR.windowBottom]} />
      </mesh>
      {/* Porte-bagages */}
      <Box size={[0.42, 0.03, len - 0.6]} pos={[-W + 0.24, 2.12, midZ]} mat={mats.chrome} />
      <Box size={[0.02, 0.06, len - 0.6]} pos={[-W + 0.44, 2.1, midZ]} mat={mats.chrome} />
    </group>
  )

  // Mur droit : deux fenêtres plus petites
  const rightWall = (
    <group>
      <Box size={[0.08, CAR.windowBottom + 0.1, len]} pos={[W, (CAR.windowBottom + 0.1) / 2, midZ]} mat={mats.wall} />
      <Box size={[0.08, H - CAR.windowTop + 0.1, len]} pos={[W, (H + CAR.windowTop - 0.1) / 2, midZ]} mat={mats.wall} />
      {[
        [CAR.front, -2.9],
        [-1.7, -1.3],
        [1.5, CAR.back],
      ].map(([a, b]) => (
        <Box key={a} size={[0.1, CAR.windowTop - CAR.windowBottom - 0.2, b - a]} pos={[W, (CAR.windowTop + CAR.windowBottom) / 2, (a + b) / 2]} mat={mats.wall} />
      ))}
      <Box size={[0.42, 0.03, len - 0.6]} pos={[W - 0.24, 2.12, midZ]} mat={mats.chrome} />
    </group>
  )

  // Avant : pare-brise panoramique, pupitre et afficheur de destination
  const S = CAR.shieldHalf
  const front = (
    <group>
      <Box size={[2 * W, CAR.shieldBottom, 0.1]} pos={[0, CAR.shieldBottom / 2, CAR.front]} mat={mats.wall} />
      <Box size={[2 * W, H - CAR.shieldTop, 0.1]} pos={[0, (H + CAR.shieldTop) / 2, CAR.front]} mat={mats.wallShade} />
      <Box size={[W - S, CAR.shieldTop - CAR.shieldBottom, 0.1]} pos={[-(W + S) / 2, (CAR.shieldTop + CAR.shieldBottom) / 2, CAR.front]} mat={mats.wall} />
      <Box size={[W - S, CAR.shieldTop - CAR.shieldBottom, 0.1]} pos={[(W + S) / 2, (CAR.shieldTop + CAR.shieldBottom) / 2, CAR.front]} mat={mats.wall} />
      <mesh position={[0, (CAR.shieldTop + CAR.shieldBottom) / 2, CAR.front + 0.02]} material={mats.glass}>
        <planeGeometry args={[2 * S, CAR.shieldTop - CAR.shieldBottom]} />
      </mesh>
      {/* Pupitre incliné et ses écrans */}
      <Box size={[2 * S + 0.1, 0.06, 0.4]} pos={[0, CAR.shieldBottom - 0.06, CAR.front + 0.24]} rot={[0.22, 0, 0]} mat={mats.dash} />
      <Box size={[2 * S + 0.1, CAR.shieldBottom - 0.12, 0.34]} pos={[0, (CAR.shieldBottom - 0.12) / 2, CAR.front + 0.2]} mat={mats.dash} />
      {/* Liseré clair et petits écrans de bord */}
      <Box size={[2 * S + 0.12, 0.025, 0.03]} pos={[0, CAR.shieldBottom - 0.1, CAR.front + 0.42]} mat={mats.chrome} />
      {[-0.62, 0.05, 0.62].map((x, i) => (
        <mesh key={x} position={[x, CAR.shieldBottom - 0.025, CAR.front + 0.28]} rotation={[-Math.PI / 2 + 0.22, 0, 0]} material={mats.screen}>
          <planeGeometry args={[i === 1 ? 0.3 : 0.16, 0.08]} />
        </mesh>
      ))}
      {/* Afficheur au-dessus du pare-brise */}
      <Box size={[1.5, 0.2, 0.06]} pos={[0, CAR.shieldTop + 0.14, CAR.front + 0.08]} mat={mats.trim} />
      <mesh position={[0, CAR.shieldTop + 0.14, CAR.front + 0.115]} material={signMat}>
        <planeGeometry args={[1.42, 0.13]} />
      </mesh>
    </group>
  )

  // Le passager est au premier rang (z = FRONT_ROW), côté couloir : vue dégagée
  // sur le pare-brise et la grande baie. Les autres rangs sont derrière lui.
  const rows = [-0.25, 1.1]
  return (
    <group>
      {/* Plancher, plafond, bandeaux lumineux */}
      <Box size={[2 * W, 0.04, len]} pos={[0, -0.02, midZ]} mat={mats.floor} />
      <Box size={[2 * W, 0.06, len]} pos={[0, H, midZ]} mat={mats.ceiling} />
      <Box size={[0.9, 0.02, len - 0.4]} pos={[0, H - 0.08, midZ]} mat={mats.wallShade} />
      {[-0.52, 0.52].map((x) => (
        <Box key={x} size={[0.1, 0.02, len - 0.6]} pos={[x, H - 0.05, midZ]} mat={mats.strip} />
      ))}
      {leftWall}
      {rightWall}
      {front}
      {/* Rangées de sièges (le passager est assis au rang z ≈ 0.4) */}
      {rows.map((z) => (
        <group key={z}>
          <Seat x={-1.02} z={z} mats={mats.seat} />
          <Seat x={-0.52} z={z} mats={mats.seat} alt />
          <Seat x={0.52} z={z} mats={mats.seat} alt />
          <Seat x={1.02} z={z} mats={mats.seat} />
        </group>
      ))}
      {/* Premier rang : le siège du passager, la tablette à la fenêtre, et les sièges d'en face */}
      <Seat x={-0.52} z={FRONT_ROW} mats={mats.seat} alt />
      <Seat x={0.52} z={FRONT_ROW} mats={mats.seat} alt />
      <Seat x={1.02} z={FRONT_ROW} mats={mats.seat} />
      {/* Deux sièges plus en avant, côté droit : le tissu du train dans le champ */}
      <Seat x={0.62} z={-2.85} mats={mats.seat} />
      <Seat x={1.08} z={-2.85} mats={mats.seat} alt />
      <Box size={[0.4, 0.03, 0.5]} pos={[-1.12, 0.74, FRONT_ROW - 0.05]} mat={mats.trim} />
      <Box size={[0.04, 0.72, 0.04]} pos={[-1.12, 0.37, FRONT_ROW - 0.05]} mat={mats.chrome} />
      {/* Barres de maintien chromées */}
      {[0.5].map((z) => (
        <mesh key={z} position={[0.18, H / 2, z]} material={mats.chrome}>
          <cylinderGeometry args={[0.018, 0.018, H, 10]} />
        </mesh>
      ))}
    </group>
  )
}
