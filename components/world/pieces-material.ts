import * as THREE from "three";
import { GRID } from "@/lib/shapes";

const vertexShader = /* glsl */ `
  uniform highp sampler2D uShapes;
  uniform float uFrom, uTo, uMix, uBreak, uTime, uSize, uScan, uShow, uAspect;
  uniform vec3 uPointer;
  uniform float uPointerPower;
  varying vec3 vNormalView;
  varying float vTone;
  varying float vHeat;
  varying vec3 vPhoto; // where this piece sits in the photo, and how much of the photo's colour it keeps

  const float PI = 3.14159265;

  vec3 hash3(float n) {
    return fract(sin(vec3(n * 12.9898, n * 78.233, n * 39.425) + vec3(0.0, 1.7, 4.1)) * vec3(4375.85, 2834.23, 5123.71));
  }
  vec4 piece(float shape) {
    return texelFetch(uShapes, ivec2(gl_InstanceID % ${GRID}, gl_InstanceID / ${GRID} + int(shape) * ${GRID}), 0);
  }
  mat3 turn(vec3 a) {
    vec3 s = sin(a), c = cos(a);
    return mat3(c.y * c.z, c.y * s.z, -s.y, s.x * s.y * c.z - c.x * s.z, s.x * s.y * s.z + c.x * c.z, s.x * c.y,
                c.x * s.y * c.z + s.x * s.z, c.x * s.y * s.z - s.x * c.z, c.x * c.y);
  }

  void main() {
    vec3 r = hash3(float(gl_InstanceID));
    vec4 a = piece(uFrom);
    vec4 b = piece(uTo);
    float m = smoothstep(r.x * 0.45, r.x * 0.45 + 0.55, uMix);
    float flight = sin(m * PI);
    vec3 p = mix(a.xyz, b.xyz, m);
    float tone = mix(a.w, b.w, m);
    p += (r - 0.5) * vec3(1.5, 1.2, 1.6) * flight;
    p += 0.18 * flight * vec3(sin(p.y * 3.0 + uTime), cos(p.x * 3.0 + uTime), sin(p.x * 2.0));

    // Breaking: every piece leaves along its own line, some much faster than others.
    vec3 away = normalize(p + (r - 0.5) * 1.3 + vec3(0.0, 0.0, 0.25));
    float force = uBreak * (0.25 + r.y * r.y * 2.6);
    p += away * force;
    p.y += uBreak * 0.18 * sin(uTime * 0.9 + r.z * 6.28);

    // The pointer pushes nearby pieces outward and toward the viewer.
    vec2 d = p.xy - uPointer.xy;
    float near = exp(-dot(d, d) * 13.0) * uPointerPower;
    p.xy += normalize(d + 1e-4) * near * (0.05 + r.x * 0.2);
    p.z += near * (0.1 + r.y * 0.5);

    // The scanner: a band sweeps the shape and a few pieces keep glowing as findings.
    float band = sin(uTime * 0.75) * 1.5;
    float swept = smoothstep(0.13, 0.0, abs(p.y - band));
    float finding = step(0.972, r.z) * (0.65 + 0.35 * sin(uTime * 3.0 + r.x * 6.28));

    float loose = clamp(abs(uBreak) + flight * 0.6 + near, 0.0, 1.0);
    mat3 spin = turn((r - 0.5) * 9.0 * loose + loose * uTime * (r.zxy - 0.5) * 1.5);
    float size = uSize * (0.62 + tone * 0.5) * (1.0 + near * 0.5 + finding * uScan * 0.9);

    // Pieces take over from the photo only once it starts to break.
    size *= 1.0 - smoothstep(0.8, 1.0, uShow);

    float fromPhoto = uFrom < 0.5 ? 1.0 : 0.0;
    float toPhoto = uTo < 0.5 ? 1.0 : 0.0;
    vec2 spot = (fromPhoto > 0.5 ? a.xy : b.xy) / vec2(3.0 * uAspect, 3.0) + 0.5;
    vPhoto = vec3(spot, mix(fromPhoto, toPhoto, m));
    vTone = tone;
    vHeat = clamp(abs(uBreak) * (0.15 + r.y * 1.1) + near * 0.55 + uScan * max(swept, finding), 0.0, 1.0);
    vNormalView = normalize(normalMatrix * (spin * normal));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p + spin * position * size, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uShade, uMid, uPaper, uHot;
  uniform sampler2D uPhoto;
  varying vec3 vNormalView;
  varying float vTone;
  varying float vHeat;
  varying vec3 vPhoto;

  void main() {
    vec3 n = normalize(vNormalView);
    float key = max(dot(n, normalize(vec3(-0.35, 0.55, 0.9))), 0.0);
    float rim = max(dot(n, normalize(vec3(0.9, 0.1, 0.2))), 0.0);
    vec3 color = vTone < 0.5 ? mix(uShade, uMid, vTone * 2.0) : mix(uMid, uPaper, vTone * 2.0 - 1.0);
    color = mix(color, texture2D(uPhoto, vPhoto.xy).rgb, vPhoto.z);
    color = mix(color, uHot, vHeat * 0.92);
    color *= 0.42 + key * 0.68 + rim * 0.25;
    color += uHot * vHeat * vHeat * 0.35;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export function createPiecesMaterial(shapes: THREE.DataTexture, photo: THREE.Texture<HTMLImageElement>) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uShapes: { value: shapes },
      uFrom: { value: 0 },
      uTo: { value: 0 },
      uMix: { value: 0 },
      uBreak: { value: 1 },
      uTime: { value: 0 },
      uSize: { value: 0.0175 },
      uScan: { value: 0 },
      uShow: { value: 0 },
      uPhoto: { value: photo },
      uAspect: { value: photo.image.width / photo.image.height },
      uPointer: { value: new THREE.Vector3(9, 9, 0) },
      uPointerPower: { value: 0 },
      uShade: { value: new THREE.Color("#0b3d6e") },
      uMid: { value: new THREE.Color("#4f93c4") },
      uPaper: { value: new THREE.Color("#eef6f8") },
      uHot: { value: new THREE.Color("#ff5a3c") },
    },
  });
}
