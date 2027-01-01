import { CuboidCollider, RigidBody } from '@react-three/rapier'
import { useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import { terrain, terrainShader } from './terrain'

/** Paints grass, paving stones, worn edges and soft shade in a single surface. */
function createGroundMaterial() {
  const material = new MeshStandardMaterial({ roughness: 0.95 })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, terrain)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPark;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvPark = (modelMatrix * vec4(position, 1.0)).xz;',
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vPark;\n${terrainShader}`)
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
          vec3 grass = parkGrassColor(vPark) * 0.72;

          // Staggered paving stones, each a slightly different shade.
          vec2 grid = vPark / vec2(0.8, 0.52);
          grid.x += 0.5 * mod(floor(grid.y), 2.0);
          vec2 stone = floor(grid);
          vec2 inStone = abs(fract(grid) - 0.5) * vec2(0.8, 0.52);
          float gap = smoothstep(0.02, 0.0, min(0.4 - inStone.x, 0.26 - inStone.y));
          // Far off, the joints would only flicker.
          gap *= 1.0 - smoothstep(14.0, 34.0, length(vViewPosition));
          float shade = parkRandom(stone);
          vec3 paving = mix(vec3(0.70, 0.45, 0.19), vec3(0.88, 0.63, 0.30), shade * 0.55 + parkNoise(vPark * 0.35) * 0.45);
          paving = mix(paving, vec3(0.62, 0.52, 0.40), 0.28);
          paving *= 1.0 - gap * 0.34 * smoothstep(0.0, 0.4, parkNoise(vPark * 0.5 + 9.0));
          paving *= 0.93 + 0.08 * parkNoise(vPark * 9.0) + 0.07 * parkNoise(vPark * 41.0);

          float edge = parkPaving(vPark);
          // A band of bare soil between the stones and the grass.
          vec3 soil = vec3(0.50, 0.33, 0.17) * (0.85 + 0.3 * parkNoise(vPark * 5.0));
          vec3 ground = mix(grass, soil, smoothstep(0.18, 0.42, edge));
          ground = mix(ground, paving, smoothstep(0.46, 0.62, edge));

          // Soft shade, tinted plum so it stays warm rather than grey.
          vec2 shadeAndLamp = parkMap(vPark).gb;
          float shadeAmount = shadeAndLamp.x;
          diffuseColor.rgb = ground * mix(vec3(1.0), vec3(0.42, 0.34, 0.46), shadeAmount * 0.8);
        `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
          totalEmissiveRadiance +=
            diffuseColor.rgb * vec3(1.0, 0.6, 0.27) * min(shadeAndLamp.y, 0.8) * uNight * 1.25;
        `,
      )
  }
  return material
}

/** How far the meadows reach. Haze hides the edge. */
const MEADOW_RADIUS = 470

/** Rolling hills on the horizon, paler with distance. */
const HILLS = Array.from({ length: 22 }, (_, index) => {
  const angle = (index / 22) * Math.PI * 2 + Math.sin(index * 5.1) * 0.12
  const away = 290 + (index % 3) * 34
  const wide = 84 + ((index * 37) % 40)
  return {
    position: [Math.sin(angle) * away, -4, Math.cos(angle) * away] as const,
    scale: [wide, 15 + ((index * 23) % 19), wide * 0.72] as const,
    turn: angle,
    color: ['#7fa05a', '#8fae66', '#74985c'][index % 3],
  }
})

/** The park's grounds, and the countryside around them. */
export function Ground() {
  const ground = useMemo(createGroundMaterial, [])

  return (
    <RigidBody type="fixed" colliders={false}>
      <CuboidCollider args={[200, 2, 200]} position={[0, -2, 0]} friction={1} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={ground}>
        <circleGeometry args={[MEADOW_RADIUS, 96]} />
      </mesh>
      {HILLS.map(({ position, scale, turn, color }, index) => (
        <mesh key={index} position={position} scale={scale} rotation-y={turn}>
          <sphereGeometry args={[1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshLambertMaterial color={color} />
        </mesh>
      ))}
    </RigidBody>
  )
}
