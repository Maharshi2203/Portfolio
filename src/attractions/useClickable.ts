import { useThree, type ThreeEvent } from '@react-three/fiber'
import { isDriving } from '../store/useParkStore'

/** Movement in pixels beyond which a press was a drag or pinch, not a click. */
const CLICK_SLOP = 8

/** Handlers that make a 3D object behave like a button. */
export function useClickable(onSelect: () => void) {
  const canvas = useThree((state) => state.gl.domElement)

  return {
    onClick(event: ThreeEvent<MouseEvent>) {
      if (event.delta > CLICK_SLOP || !isDriving()) return
      event.stopPropagation()
      canvas.style.cursor = ''
      onSelect()
    },
    onPointerOver(event: ThreeEvent<PointerEvent>) {
      event.stopPropagation()
      if (isDriving()) canvas.style.cursor = 'pointer'
    },
    onPointerOut() {
      canvas.style.cursor = ''
    },
  }
}
