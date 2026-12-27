import { useEffect, useRef } from 'react'
import { director } from '../choreography/director.js'
import { sceneOf } from '../choreography/scene.js'
import { cueOf } from '../choreography/cues/index.js'
import { resolveMove } from '../choreography/resolver.js'

/**
 * AnimationLayer: hands the move to the director (src/choreography) and keeps the one contract the
 * match has with it: the queued callbackAction, which applies the damage or the cure, fires once at
 * the score's impact (the `duration` of the payload is that impact). The score plays on after it,
 * holding nothing. What the blow causes beyond its target is drawn by useBoardFX, from the new state.
 */
export default function AnimationLayer({ animation, onComplete }) {
  // Through a ref: the board re-rendering midway must not start the animation over
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (!animation.active || !animation.startRect || !animation.endRect) return
    let run = null
    try {
      const scene = sceneOf(animation)
      const cue = cueOf(animation.cue || resolveMove(animation))
      scene.duration = cue.impactMs
      run = director.play(cue, scene, { onImpact: () => onCompleteRef.current?.(animation.callbackAction, animation) })
    } catch (error) {
      // Whatever fails in the picture, the move is applied
      console.error('AnimationLayer: the move is applied without its animation', error)
      onCompleteRef.current?.(animation.callbackAction, animation)
    }
    // The board went away before the blow landed: as before, nothing lands. After it, the score plays on
    return () => director.cancel(run)
  }, [animation])

  return null
}
