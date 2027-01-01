/**
 * Three.js flips the lighting on the back of double-sided surfaces. Leaves and
 * grass look better lit the same on both sides, as one soft mass.
 */
export function keepNormalsOnBothSides(fragmentShader: string) {
  return fragmentShader.replace(
    '#include <normal_fragment_begin>',
    /* glsl */ `
      float faceDirection = 1.0;
      vec3 normal = normalize(vNormal);
      vec3 nonPerturbedNormal = normal;
    `,
  )
}
