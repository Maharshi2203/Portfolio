import { useThree } from '@react-three/fiber'
import { useEffect } from 'react'

/** Reports when the browser loses the graphics card, which would otherwise leave a frozen picture. */
export function ContextWatch({ onLost }: { onLost: () => void }) {
  const canvas = useThree((state) => state.gl.domElement)

  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onLost)
    return () => canvas.removeEventListener('webglcontextlost', onLost)
  }, [canvas, onLost])

  return null
}
