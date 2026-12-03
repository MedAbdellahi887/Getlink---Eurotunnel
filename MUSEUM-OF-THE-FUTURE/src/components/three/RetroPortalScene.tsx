import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import * as THREE from 'three'

interface RetroPortalSceneProps {
  reducedMotion?: boolean
}

/**
 * 1970s retro-futuristic 3D backdrop for the 2026 Departure Terminal.
 * Combines warm space-age amber/orange orbital rings with a wireframe horizon grid
 * and gentle pointer parallax.
 */
export function RetroPortalScene({ reducedMotion = false }: RetroPortalSceneProps) {
  const outerRingRef = useRef<THREE.Mesh>(null)
  const midRingRef = useRef<THREE.Mesh>(null)
  const innerRingRef = useRef<THREE.Mesh>(null)
  const coreRef = useRef<THREE.Mesh>(null)
  const groupRef = useRef<THREE.Group>(null)

  const gridHelper = useMemo(() => {
    const grid = new THREE.GridHelper(60, 42, '#f59e0b', '#3b2566')
    grid.position.set(0, -3.2, -4)
    return grid
  }, [])

  useFrame((state, delta) => {
    if (reducedMotion) return

    const step = Math.min(delta, 0.05)

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += step * 0.22
      outerRingRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.35) * 0.28 + 0.4
    }
    if (midRingRef.current) {
      midRingRef.current.rotation.y += step * 0.38
      midRingRef.current.rotation.z -= step * 0.16
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.x += step * 0.45
      innerRingRef.current.rotation.y -= step * 0.25
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += step * 0.3
      coreRef.current.rotation.x += step * 0.15
    }
    if (groupRef.current) {
      // Subtle pointer parallax so the portal responds smoothly to visitor movement
      const targetX = state.pointer.x * 0.45
      const targetY = state.pointer.y * 0.28
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, 0.05)
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, 0.05)
    }
  })

  return (
    <>
      <color attach="background" args={['#080a16']} />
      <fog attach="fog" args={['#080a16', 10, 34]} />

      <ambientLight intensity={0.6} />
      <pointLight position={[4, 4, 5]} intensity={22} color="#f59e0b" />
      <pointLight position={[-5, -2, 3]} intensity={16} color="#22d3ee" />
      <pointLight position={[0, 2, -4]} intensity={14} color="#ff6b35" />

      <group ref={groupRef} position={[0, 0.2, -1.2]}>
        <Float speed={reducedMotion ? 0 : 1.4} rotationIntensity={0.15} floatIntensity={0.35}>
          {/* Outer warm amber chrono-ring */}
          <mesh ref={outerRingRef} rotation={[0.4, 0.2, 0]}>
            <torusGeometry args={[2.75, 0.035, 16, 120]} />
            <meshStandardMaterial
              color="#f59e0b"
              emissive="#f59e0b"
              emissiveIntensity={1.6}
              roughness={0.25}
              metalness={0.7}
            />
          </mesh>

          {/* Middle tangerine retro-orbital ring */}
          <mesh ref={midRingRef} rotation={[1.1, 0.4, 0.3]}>
            <torusGeometry args={[2.15, 0.028, 16, 100]} />
            <meshStandardMaterial
              color="#ff6b35"
              emissive="#ff6b35"
              emissiveIntensity={1.45}
              roughness={0.3}
              metalness={0.6}
            />
          </mesh>

          {/* Inner cyan 2046 tether ring */}
          <mesh ref={innerRingRef} rotation={[0.6, 1.0, 0.2]}>
            <torusGeometry args={[1.55, 0.022, 16, 90]} />
            <meshStandardMaterial
              color="#22d3ee"
              emissive="#22d3ee"
              emissiveIntensity={1.8}
              roughness={0.2}
              metalness={0.8}
            />
          </mesh>

          {/* Wireframe Chrono-Core */}
          <mesh ref={coreRef}>
            <icosahedronGeometry args={[0.72, 1]} />
            <meshStandardMaterial
              color="#fef3c7"
              emissive="#f59e0b"
              emissiveIntensity={1.1}
              wireframe
            />
          </mesh>
        </Float>
      </group>

      {/* Retro 1970s horizon grid */}
      <primitive object={gridHelper} />

      {/* Warm amber & electric cyan dust particles */}
      <Sparkles
        count={reducedMotion ? 24 : 90}
        scale={[14, 8, 10]}
        size={2.2}
        speed={reducedMotion ? 0 : 0.35}
        opacity={0.75}
        color="#fbbf24"
      />
      <Sparkles
        count={reducedMotion ? 16 : 60}
        scale={[12, 7, 8]}
        size={1.8}
        speed={reducedMotion ? 0 : 0.45}
        opacity={0.6}
        color="#22d3ee"
      />
    </>
  )
}
