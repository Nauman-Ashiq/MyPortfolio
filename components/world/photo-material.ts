import * as THREE from "three";

// These match scripts/make_portrait.py
const HEIGHT = 3;
const DEPTH_LOW = -0.2;
const DEPTH_SPAN = 0.8;

/** The real photo on a gently curved surface, lined up with the pieces that replace it when it breaks. */
export function createPhoto(photo: THREE.Texture<HTMLImageElement>, depth: THREE.Texture) {
  const geometry = new THREE.PlaneGeometry((HEIGHT * photo.image.width) / photo.image.height, HEIGHT, 96, 84);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { uPhoto: { value: photo }, uDepth: { value: depth }, uShow: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform sampler2D uDepth;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        float z = texture2D(uDepth, uv).r * ${DEPTH_SPAN.toFixed(2)} + ${DEPTH_LOW.toFixed(2)};
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy, z, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPhoto;
      uniform float uShow;
      varying vec2 vUv;
      void main() {
        vec4 photo = texture2D(uPhoto, vUv);
        // Fades out at the chest, so the name stays readable where it crosses the white shirt.
        float fade = smoothstep(0.02, 0.24, vUv.y);
        gl_FragColor = vec4(photo.rgb, photo.a * uShow * fade);
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  return mesh;
}
