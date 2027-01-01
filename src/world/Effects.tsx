import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { HalfFloatType, MathUtils, Vector2, WebGLRenderTarget } from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { getAttraction } from '../data/park'
import { useParkStore } from '../store/useParkStore'
import { terrain } from './terrain'

/** Smooths jagged edges, darkens the corners, and softens the far top and near bottom like a photo of a miniature. */
const lensShader = {
  uniforms: {
    tDiffuse: { value: null },
    uPixel: { value: new Vector2() },
    uTexel: { value: new Vector2() },
    uBlur: { value: 0 },
    uVignette: { value: 1 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uPixel;
    uniform float uBlur;
    uniform float uVignette;
    uniform vec2 uTexel;
    varying vec2 vUv;

    // Bright lights are compressed so they don't outweigh everything around them.
    float brightness(vec2 offset) {
      vec3 c = texture2D(tDiffuse, vUv + offset * uTexel).rgb;
      return dot(c / (1.0 + c), vec3(0.299, 0.587, 0.114));
    }

    // Fast approximate anti-aliasing: blurs along edges, and only there.
    // Far cheaper than drawing the park with extra samples.
    vec3 smoothEdges(vec3 middle) {
      float nw = brightness(vec2(-1.0, 1.0)), ne = brightness(vec2(1.0, 1.0));
      float sw = brightness(vec2(-1.0, -1.0)), se = brightness(vec2(1.0, -1.0));
      float m = dot(middle / (1.0 + middle), vec3(0.299, 0.587, 0.114));
      float low = min(m, min(min(nw, ne), min(sw, se)));
      float high = max(m, max(max(nw, ne), max(sw, se)));
      if (high - low < max(0.02, high * 0.1)) return middle;

      // Reaching further would smooth long edges more, but smears lettering.
      vec2 along = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se));
      float ease = max((nw + ne + sw + se) * 0.03, 0.008);
      along = clamp(along / (min(abs(along.x), abs(along.y)) + ease), -2.0, 2.0) * uTexel;
      vec3 near = 0.5 * (texture2D(tDiffuse, vUv - along / 6.0).rgb + texture2D(tDiffuse, vUv + along / 6.0).rgb);
      vec3 wide = near * 0.5 + 0.25 * (texture2D(tDiffuse, vUv - along * 0.5).rgb + texture2D(tDiffuse, vUv + along * 0.5).rgb);
      float result = dot(wide / (1.0 + wide), vec3(0.299, 0.587, 0.114));
      return result < low || result > high ? near : wide;
    }

    void main() {
      float amount = uBlur * smoothstep(0.3, 0.5, abs(vUv.y - 0.47));
      vec4 color = texture2D(tDiffuse, vUv);
      if (amount > 0.05) {
        float total = 1.0;
        for (int i = 0; i < 8; i++) {
          float angle = float(i) * 2.4;
          float reach = sqrt((float(i) + 0.5) / 8.0) * amount;
          color += texture2D(tDiffuse, vUv + vec2(cos(angle), sin(angle)) * reach * uPixel);
          total += 1.0;
        }
        color /= total;
      } else {
        color.rgb = smoothEdges(color.rgb);
      }
      vec2 fromCentre = vUv - 0.5;
      color.rgb *= mix(vec3(1.0), vec3(0.62, 0.5, 0.66), uVignette * smoothstep(0.16, 0.62, dot(fromCentre, fromCentre)));
      gl_FragColor = color;
      // The last step to the screen, so brightness and colours are converted here.
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
}

/** Glow is blurry anyway, so a third of the usual resolution looks the same for a ninth of the work. */
class SmallBloomPass extends UnrealBloomPass {
  setSize(width: number, height: number) {
    super.setSize(Math.round(width / 3), Math.round(height / 3))
  }
}

/** Smooth edges, a soft lens and a vignette, plus glow around lights on faster computers. */
export function Effects({ glow }: { glow: boolean }) {
  const { gl, scene, camera, size } = useThree()
  const pixelRatio = useThree((state) => state.viewport.dpr)

  const { composer, lens, bloom } = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType })
    const composer = new EffectComposer(gl, target)
    const lens = new ShaderPass(lensShader)
    composer.addPass(new RenderPass(scene, camera))
    // Strength, radius, and how bright something must be before it glows.
    const bloom = glow ? new SmallBloomPass(new Vector2(256, 256), 0.4, 0.5, 1.05) : null
    if (bloom) composer.addPass(bloom)
    composer.addPass(lens)
    return { composer, lens, bloom }
  }, [gl, scene, camera, glow])

  useEffect(() => {
    composer.setPixelRatio(pixelRatio)
    composer.setSize(size.width, size.height)
    lens.uniforms.uPixel.value.set(1 / size.width, 1 / size.height)
    lens.uniforms.uTexel.value.set(1 / (size.width * pixelRatio), 1 / (size.height * pixelRatio))
  }, [composer, lens, size, pixelRatio])

  useEffect(() => () => composer.dispose(), [composer])

  // A priority above 0 means this draws the frame instead of Fiber.
  useFrame((_, delta) => {
    // Only while on the move: it would spoil the view of the gate or a tall ride.
    const { status, nearby, tour, mode } = useParkStore.getState()
    const driving =
      status === 'driving' && mode === 'buggy' && !tour && !(nearby && getAttraction(nearby).view)
    lens.uniforms.uBlur.value = MathUtils.damp(
      lens.uniforms.uBlur.value,
      driving ? 3.5 : 0,
      2,
      Math.min(delta, 0.1),
    )
    // A person's own eyes have no dark corners.
    lens.uniforms.uVignette.value = mode === 'walk' || tour ? 0.35 : 1
    if (bloom) bloom.strength = 0.4 + terrain.uNight.value * 0.06
    composer.render()
  }, 1)

  return null
}
