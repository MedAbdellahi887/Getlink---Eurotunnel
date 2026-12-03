import { useEffect } from 'react'
import { TimeTravelTransition } from './components/stages/TimeTravelTransition'
import { MuseumProvider } from './context/MuseumContext'
import { useMuseum } from './context/useMuseum'
import { MuseumExperience } from './museum/MuseumExperience'
import { useWarmup, warmup } from './museum/preload/warmup'
import { Traversee } from './traversee/Traversee'

/**
 * Renders the active stage of the Museum of the Future 2046 journey.
 *
 * The museum is prepared while the visitor is still on the departure screen
 * (see museum/preload/warmup.ts): assets are generated off the main thread,
 * the building is mounted hidden, textures are uploaded and every shader is
 * compiled before the time travel begins. The tunnel therefore only has to
 * animate, and the museum appears out of its light without any loading pause.
 */
function MuseumStageRouter() {
  const { stage, completeForwardTravel, completeReturnTravel } = useMuseum()
  const { phase } = useWarmup()

  useEffect(() => {
    warmup.start()
  }, [])

  const inMuseum = stage !== 'welcome' && stage !== 'time-travel-forward' && stage !== 'time-travel-return'
  // Mount (hidden) as soon as the assets exist; stays mounted through the tunnel
  const prepared = phase !== 'idle' && phase !== 'assets'
  const mountMuseum = inMuseum || (prepared && (stage === 'welcome' || stage === 'time-travel-forward'))

  return (
    <div className="min-h-screen w-full bg-[#02030a] text-slate-100">
      {mountMuseum && <MuseumExperience active={inMuseum} />}

      {/* La Traversée : le voyage en train qui ouvre le musée (remplace l'ancien écran « Partir ») */}
      {stage === 'welcome' && <Traversee />}

      {stage === 'time-travel-forward' && (
        <TimeTravelTransition direction="forward" onComplete={completeForwardTravel} />
      )}

      {stage === 'time-travel-return' && (
        <TimeTravelTransition direction="return" onComplete={completeReturnTravel} />
      )}
    </div>
  )
}

export default function App() {
  return (
    <MuseumProvider>
      <MuseumStageRouter />
    </MuseumProvider>
  )
}
