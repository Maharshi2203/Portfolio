import { CanvasTexture, Color, Vector2, Vector3 } from 'three'
import {
  attractions,
  benches,
  FOUNTAIN_RADIUS,
  GATE,
  PARK_REACH,
  lamps,
  PLAZA_RADIUS,
  pondShore,
  streets,
  ZIP_LINE,
  type Point,
} from '../data/park'
import { bushes, trees } from './planting'
import { secrets } from './secrets'

/** Computers get a finer map, since the park is large. */
const MAP_SIZE = window.matchMedia('(pointer: coarse)').matches ? 2048 : 3072
const SPAN = PARK_REACH * 2

/**
 * A top-down picture of the park that the ground and grass both read.
 * Red is paving, which has no grass. Green is soft shade under trees and walls.
 * Blue is where lamplight falls at night.
 */
function drawParkMap() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = MAP_SIZE
  const context = canvas.getContext('2d')!
  context.fillStyle = '#000'
  context.fillRect(0, 0, MAP_SIZE, MAP_SIZE)
  context.setTransform(MAP_SIZE / SPAN, 0, 0, MAP_SIZE / SPAN, MAP_SIZE / 2, MAP_SIZE / 2)
  // Adds colours together, so shade doesn't erase paving.
  context.globalCompositeOperation = 'lighter'

  context.strokeStyle = context.fillStyle = '#f00'
  const disc = ([x, z]: Point, radius: number) => {
    context.beginPath()
    context.arc(x, z, radius, 0, Math.PI * 2)
    context.fill()
  }
  context.lineJoin = 'round'
  for (const { points, width } of streets) {
    context.lineWidth = width
    context.lineCap = width > 7 ? 'butt' : 'round'
    context.beginPath()
    points.forEach(([x, z]) => context.lineTo(x, z))
    context.stroke()
  }
  // The forecourt outside the gate, and the way to the welcome booth.
  context.fillRect(-9, 77, 18, 10)
  context.fillRect(3, 54.5, 7, 5)
  disc([0, 0], PLAZA_RADIUS)
  for (const { id, position, scale } of attractions) if (id !== 'story-house') disc(position, 5.6 * scale)
  // The story house, its porch and the garden path.
  context.fillRect(31, 23, 18, 15)
  context.fillRect(38.2, 37, 3.6, 7)
  // Where the zip line lands.
  disc(ZIP_LINE.landing, 3)

  // Bare soil around the things hidden in the grass, just enough that no blades poke through them.
  context.fillStyle = 'rgb(88 0 0)'
  for (const { id, point } of secrets) if (id !== 'gnome') disc(point, 1.25)

  // The bed of the pond, and a strip of soil around it.
  context.beginPath()
  pondShore.forEach(([x, z]) => context.lineTo(x, z))
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgb(88 0 0)'
  context.lineWidth = 2.4
  context.stroke()

  const shade = ([x, z]: Point, radius: number, strength: number) => {
    const gradient = context.createRadialGradient(x, z, 0, x, z, radius)
    gradient.addColorStop(0, `rgb(0 ${Math.round(strength * 255)} 0)`)
    gradient.addColorStop(0.55, `rgb(0 ${Math.round(strength * 150)} 0)`)
    gradient.addColorStop(1, 'rgb(0 0 0)')
    context.fillStyle = gradient
    disc([x, z], radius)
  }
  for (const { point, scale } of trees) shade(point, 2.6 * scale, 0.6)
  for (const { point, scale } of bushes) shade(point, 1.5 * scale, 0.6)
  for (const { position, scale } of attractions) shade(position, 7.4 * scale, 0.8)
  for (const point of lamps) shade(point, 0.9, 0.6)
  for (const { point } of benches) shade(point, 1.5, 0.5)
  shade([0, 0], FOUNTAIN_RADIUS + 1.6, 0.85)
  for (const side of [-7, 7]) shade([side, GATE[1]], 3.2, 0.9)

  const glow = ([x, z]: Point, radius: number, strength: number) => {
    const gradient = context.createRadialGradient(x, z, 0, x, z, radius)
    for (let step = 0; step <= 8; step++) {
      const away = step / 8
      gradient.addColorStop(away, `rgb(0 0 ${Math.round(strength * 255 * (1 - away) ** 2 * (1 + away))})`)
    }
    context.fillStyle = gradient
    disc([x, z], radius)
  }
  for (const point of lamps) glow(point, 8, 0.6)
  for (const { position, scale } of attractions) glow(position, 13 * scale, 0.6)
  glow([0, 0], 13, 0.35)
  glow(GATE, 13, 0.3)

  const texture = new CanvasTexture(canvas)
  texture.flipY = false
  return texture
}

/** Shared by the ground, grass and leaves. Updated once per frame by Wind. */
export const terrain = {
  uParkMap: { value: drawParkMap() },
  uTime: { value: 0 },
  /** 0 in the evening, 1 at night. Changed by DayNight. */
  uNight: { value: 0 },
  /** The point on the ground the camera is looking at. Grass grows around it. */
  uFocus: { value: new Vector2() },
  uBuggy: { value: new Vector3() },
  /** The width of the square of grass, and the size of a blade. Finer when on foot. */
  uPatch: { value: 84 },
  uBlade: { value: new Vector2(0.17, 1) },
  uGrassDark: { value: new Color('#5d9440') },
  uGrassLight: { value: new Color('#a3c552') },
  uGrassGold: { value: new Color('#d9c45c') },
}

export const terrainShader = /* glsl */ `
  uniform sampler2D uParkMap;
  uniform float uTime;
  uniform float uNight;
  uniform vec2 uFocus;
  uniform vec3 uBuggy;
  uniform vec3 uGrassDark;
  uniform vec3 uGrassLight;
  uniform vec3 uGrassGold;

  float parkRandom(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float parkNoise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(parkRandom(cell), parkRandom(cell + vec2(1.0, 0.0)), f.x),
      mix(parkRandom(cell + vec2(0.0, 1.0)), parkRandom(cell + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  vec4 parkMap(vec2 p) {
    return texture2D(uParkMap, p / ${SPAN.toFixed(1)} + 0.5);
  }

  /** Paving at a spot, with a ragged edge where grass creeps over it. */
  float parkPaving(vec2 p) {
    vec2 wobble = vec2(parkNoise(p * 1.7), parkNoise(p * 1.7 + 31.0)) - 0.5;
    return parkMap(p + wobble * 0.9).r;
  }

  vec3 parkGrassColor(vec2 p) {
    vec3 color = mix(uGrassDark, uGrassLight, parkNoise(p * 0.09) * 0.75 + parkNoise(p * 0.6) * 0.25);
    return mix(color, uGrassGold, smoothstep(0.62, 0.9, parkNoise(p * 0.07 + 80.0)) * 0.6);
  }
`
