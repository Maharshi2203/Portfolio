import { useEffect, useMemo } from 'react'
import {
  BufferAttribute,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MeshLambertMaterial,
} from 'three'
import { useParkStore } from '../store/useParkStore'
import { keepNormalsOnBothSides } from './softNormals'
import { terrain, terrainShader } from './terrain'

/** Blades cover a square this wide, which moves with the camera. */
const PATCH = { rich: 84, light: 60 }
/** On foot the grass is seen from close by, so blades are smaller and closer together. */
const PATCH_ON_FOOT = { rich: 46, light: 30 }
const BLADES = { rich: 110_000, light: 32_000 }

const isPhone = window.matchMedia('(pointer: coarse)').matches

function createGeometry(count: number) {
  const geometry = new InstancedBufferGeometry()
  geometry.instanceCount = count
  geometry.setAttribute(
    'position',
    new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0, 1, 0]), 3),
  )
  // Without normals, three.js would light each blade as a hard flat triangle.
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3))
  const seeds = new Float32Array(count * 4)
  for (let index = 0; index < seeds.length; index++) seeds[index] = Math.random()
  geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4))
  return geometry
}

function createMaterial() {
  const material = new MeshLambertMaterial({ side: DoubleSide })
  material.customProgramCacheKey = () => 'grass'
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, terrain)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nattribute vec4 aSeed;\nuniform float uPatch;\nuniform vec2 uBlade;\nvarying vec3 vBlade;\nvarying float vLamp;\n${terrainShader}`,
      )
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);')
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
          // Each blade has a fixed spot in an endlessly repeating square, so
          // moving the camera brings new grass in at the edges.
          float size = uPatch;
          vec2 spot = uFocus + mod(aSeed.xy * size - uFocus + size * 0.5, size) - size * 0.5;

          float tall = uBlade.y * (0.34 + aSeed.z * 0.42) * (0.65 + 0.7 * parkNoise(spot * 0.22));
          tall *= 1.0 - smoothstep(0.12, 0.34, parkPaving(spot));
          vec2 toEdge = abs(spot - uFocus) / (size * 0.5);
          tall *= 1.0 - smoothstep(0.85, 1.0, max(toEdge.x, toEdge.y));

          // The buggy presses the grass down.
          vec2 away = spot - uBuggy.xz;
          float pressed = (1.0 - smoothstep(0.7, 1.7, length(away))) * (1.0 - smoothstep(0.8, 1.4, uBuggy.y));
          tall *= 1.0 - pressed * 0.75;

          float turn = (aSeed.w - 0.5) * 2.2;
          float gust = parkNoise(spot * 0.12 + vec2(uTime * 0.9, uTime * 0.35));
          vec2 lean = vec2((aSeed.w - 0.5) * 0.35 + (gust - 0.35) * 0.55, (aSeed.z - 0.5) * 0.3);
          lean += normalize(away + 0.001) * pressed * 0.8;

          vec3 transformed = vec3(spot.x, 0.0, spot.y);
          transformed.xz += position.x * uBlade.x * step(0.02, tall) * vec2(cos(turn), sin(turn));
          transformed.y = position.y * tall;
          transformed.xz += lean * position.y * tall;

          vec3 bladeColor = parkGrassColor(spot);
          vec2 shadeAndLamp = parkMap(spot).gb;
          float shadeHere = shadeAndLamp.x;
          vBlade = mix(bladeColor * 0.62, bladeColor * (1.08 + 0.25 * aSeed.z), position.y);
          vBlade *= mix(vec3(1.0), vec3(0.45, 0.38, 0.5), shadeHere * 0.7);
          vLamp = min(shadeAndLamp.y, 0.8) * uNight;
        `,
      )
    shader.fragmentShader = keepNormalsOnBothSides(shader.fragmentShader)
      .replace('#include <common>', '#include <common>\nvarying vec3 vBlade;\nvarying float vLamp;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb = vBlade;')
      .replace(
        '#include <emissivemap_fragment>',
        'totalEmissiveRadiance += vBlade * vec3(1.0, 0.6, 0.27) * vLamp * 0.95;',
      )
  }
  return material
}

/** Wind-blown grass. All movement happens on the graphics card. */
export function Grass() {
  // Phones, and computers that struggle even without effects, get fewer blades.
  const size = useParkStore((state) => (isPhone || state.quality === 0 ? 'light' : 'rich'))
  const geometry = useMemo(() => createGeometry(BLADES[size]), [size])
  const material = useMemo(createMaterial, [])
  const onFoot = useParkStore((state) => state.mode === 'walk')

  useEffect(() => {
    terrain.uPatch.value = (onFoot ? PATCH_ON_FOOT : PATCH)[size]
    terrain.uBlade.value.set(onFoot ? 0.075 : 0.17, onFoot ? 0.52 : 1)
  }, [onFoot, size])

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  const indoors = useParkStore((state) => state.room !== null)
  return (
    <mesh
      key={size}
      visible={!indoors}
      geometry={geometry}
      material={material}
      frustumCulled={false}
      receiveShadow
    />
  )
}
