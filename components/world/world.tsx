"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer } from "@react-three/postprocessing";
import { easing } from "maath";
import type { BloomEffect, ChromaticAberrationEffect, EffectComposer as EffectComposerImpl } from "postprocessing";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { buildShapes, COUNT, GRID, SHAPES } from "@/lib/shapes";
import { setReady, stage } from "@/lib/stage";
import { createPiecesMaterial } from "./pieces-material";
import { createPhoto } from "./photo-material";
import { type Pose, type PoseName, POSES } from "./poses";

const { lerp, smoothstep } = THREE.MathUtils;

function createPieces(portrait: Int16Array, photo: THREE.Texture<HTMLImageElement>, depth: THREE.Texture) {
  const shapes = new THREE.DataTexture(buildShapes(portrait), GRID, GRID * SHAPES.length, THREE.RGBAFormat, THREE.FloatType);
  shapes.needsUpdate = true;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setIndex(box.index);
  geometry.setAttribute("position", box.attributes.position);
  geometry.setAttribute("normal", box.attributes.normal);
  geometry.instanceCount = COUNT;
  const mesh = new THREE.Mesh(geometry, createPiecesMaterial(shapes, photo));
  mesh.frustumCulled = false;
  const face = createPhoto(photo, depth);
  return {
    mesh,
    face,
    dispose() {
      photo.dispose();
      depth.dispose();
      face.geometry.dispose();
      face.material.dispose();
      shapes.dispose();
      geometry.dispose();
      mesh.material.dispose();
    },
  };
}

/** Finds which two sections the visitor is between, and how far along. */
function readScroll(sections: { el: HTMLElement; pose: Pose }[]) {
  const middle = window.innerHeight / 2;
  let from = sections[0];
  let fromAt = -Infinity;
  for (const section of sections) {
    const rect = section.el.getBoundingClientRect();
    const at = rect.top + rect.height / 2 - middle;
    if (at > 0) {
      if (fromAt === -Infinity) return { from: section.pose, to: section.pose, mix: 0 };
      return { from: from.pose, to: section.pose, mix: smoothstep(-fromAt / (at - fromAt), 0.3, 0.72) };
    }
    from = section;
    fromAt = at;
  }
  return { from: from.pose, to: from.pose, mix: 0 };
}

function Pieces({ narrow, onFail }: { narrow: boolean; onFail: () => void }) {
  const group = useRef<THREE.Group>(null);
  const sections = useRef<{ el: HTMLElement; pose: Pose }[]>([]);
  const [pieces, setPieces] = useState<ReturnType<typeof createPieces> | null>(null);

  useEffect(() => {
    sections.current = [...document.querySelectorAll<HTMLElement>("[data-pose]")].map((el) => ({ el, pose: POSES[el.dataset.pose as PoseName] }));
    const request = new AbortController();
    let made: ReturnType<typeof createPieces> | undefined;
    const loader = new THREE.TextureLoader();
    const points = fetch("/portrait.bin", { signal: request.signal }).then((response) => {
      if (!response.ok) throw new Error(`Portrait data returned ${response.status}`);
      return response.arrayBuffer();
    });
    Promise.all([points, loader.loadAsync("/portrait.webp"), loader.loadAsync("/portrait-depth.png")])
      .then(([buffer, photo, depth]) => {
        if (request.signal.aborted) return;
        photo.colorSpace = THREE.SRGBColorSpace;
        photo.anisotropy = 8;
        made = createPieces(new Int16Array(buffer), photo, depth);
        setPieces(made);
        setReady();
      })
      .catch((error: unknown) => {
        if (request.signal.aborted) return;
        console.error(error);
        onFail(); // the ordinary photo takes over
      });
    return () => {
      request.abort();
      made?.dispose();
    };
  }, [onFail]);

  useFrame(({ viewport }, delta) => {
    const holder = group.current;
    const mesh = holder?.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> | undefined;
    if (!holder || !mesh || !sections.current.length) return;
    const dt = Math.min(delta, 0.05);
    const { uniforms } = mesh.material;
    const face = (holder.children[1] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>).material.uniforms;
    const { from, to, mix } = readScroll(sections.current);
    const a = narrow ? from.narrow : from.wide;
    const b = narrow ? to.narrow : to.wide;
    const time = (uniforms.uTime.value += dt);
    const { pointer, launch } = stage;
    // Shapes are sized for a landscape window; shrink them when the window is narrower than that.
    const room = narrow ? 1 : Math.min(1, viewport.width / 7.6);
    const away = launch * launch;

    holder.position.set(lerp(a.x, b.x, mix) * viewport.width + away * 9, lerp(a.y, b.y, mix) * viewport.height + away * 4, -away * 5);
    holder.scale.setScalar(lerp(a.scale, b.scale, mix) * room);
    const sway = lerp(from.sway, to.sway, mix) * Math.sin(time * 0.45);
    easing.dampE(
      holder.rotation,
      [lerp(from.tilt, to.tilt, mix) - pointer.y * 0.14, lerp(from.turn, to.turn, mix) + sway + pointer.x * 0.26, away * 0.5],
      0.22,
      dt,
    );

    uniforms.uFrom.value = SHAPES.indexOf(from.shape);
    uniforms.uTo.value = SHAPES.indexOf(to.shape);
    uniforms.uMix.value = from.shape === to.shape ? 0 : mix;
    uniforms.uBreak.value = stage.break;
    uniforms.uSize.value = lerp(from.size, to.size, mix) * (narrow ? 1.18 : 1);
    uniforms.uScan.value = (from.shape === "scan" ? 1 - mix : 0) + (to.shape === "scan" && from.shape !== "scan" ? mix : 0);
    // The photo is whole while its sections are on screen, and gives way to pieces on a break or a scroll.
    const portrait = (from.shape === "portrait" ? 1 - (to.shape === "portrait" ? 0 : smoothstep(mix, 0, 0.1)) : 0) * (1 - smoothstep(Math.abs(stage.break), 0.06, 0.24));
    easing.damp(face.uShow, "value", portrait, 0.07, dt);
    if (Math.abs(face.uShow.value - portrait) < 0.004) face.uShow.value = portrait;
    uniforms.uShow.value = stage.photo = face.uShow.value;
    easing.damp(uniforms.uPointerPower, "value", pointer.active && from.shape !== "portrait" ? 1 : 0, 0.18, dt);
    const target = holder.worldToLocal(new THREE.Vector3((pointer.x * viewport.width) / 2, (pointer.y * viewport.height) / 2, 0));
    easing.damp3(uniforms.uPointer.value, target, 0.09, dt);
  });

  return <group ref={group}>{pieces && (
        <>
          <primitive object={pieces.mesh} />
          <primitive object={pieces.face} />
        </>
      )}</group>;
}

/** Every shader the glow uses, grouped by whether it draws to a buffer or to the screen. */
function glowMaterials(composer: EffectComposerImpl, bloom: BloomEffect) {
  const inside = (owner: object) => Object.values(owner).filter((value): value is THREE.Material => value instanceof THREE.Material);
  const passes = composer.passes.flatMap((pass) => (pass.fullscreenMaterial ? [pass.fullscreenMaterial] : []));
  return { buffer: [bloom.luminanceMaterial, ...inside(bloom.mipmapBlurPass)], screen: passes };
}

/** Compiles in the background. Left to the first frame, this froze the page for over a second. */
async function compileQuietly(renderer: THREE.WebGLRenderer, materials: THREE.Material[], target: THREE.WebGLRenderTarget | null) {
  const scene = new THREE.Scene();
  const geometry = new THREE.PlaneGeometry();
  materials.forEach((material) => scene.add(new THREE.Mesh(geometry, material)));
  renderer.setRenderTarget(target);
  const compiled = renderer.compileAsync(scene, new THREE.Camera());
  renderer.setRenderTarget(null);
  await compiled;
  geometry.dispose();
}

function Glow({ onReady }: { onReady: () => void }) {
  const gl = useThree((state) => state.gl);
  const composer = useRef<EffectComposerImpl>(null);
  const bloom = useRef<BloomEffect>(null);
  const split = useRef<ChromaticAberrationEffect>(null);
  const step = useRef<"waiting" | "compiling" | "compiled" | "on">("waiting");
  const [on, setOn] = useState(false);

  useFrame((_, delta) => {
    if (!composer.current || !bloom.current) return;
    if (step.current === "waiting" && stage.built) {
      step.current = "compiling";
      const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
      const { buffer, screen } = glowMaterials(composer.current, bloom.current);
      Promise.all([compileQuietly(gl, buffer, target), compileQuietly(gl, screen, null)])
        .then(() => (step.current = "compiled"))
        .catch(console.error)
        .finally(() => target.dispose());
    }
    // Switch on between presses, never during one.
    if (step.current === "compiled" && !stage.holding && Math.abs(stage.velocity) < 0.02) {
      step.current = "on";
      setOn(true);
      onReady();
    }
    if (!on) return;
    easing.damp(bloom.current, "intensity", 0.55 * (1 - stage.photo), 0.3, delta);
    const amount = Math.abs(stage.break) * 0.0022;
    split.current?.offset.set(amount, amount * 0.4);
  });

  return (
    <EffectComposer ref={composer} enabled={on} multisampling={2}>
      <Bloom ref={bloom} intensity={0} luminanceThreshold={0.72} luminanceSmoothing={0.2} mipmapBlur />
      <ChromaticAberration ref={split} offset={[0, 0]} />
    </EffectComposer>
  );
}

/** Starts judging speed only once start-up work is over, so loading is not mistaken for a slow device. */
function Watch({ onSlow }: { onSlow: () => void }) {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(true), 2500);
    return () => window.clearTimeout(timer);
  }, []);
  return settled && <PerformanceMonitor bounds={() => [40, 60]} onDecline={onSlow} />;
}

export default function World({ active, narrow, onFail }: { active: boolean; narrow: boolean; onFail: () => void }) {
  const [reduced, setReduced] = useState(false);
  const [glowing, setGlowing] = useState(false);
  return (
    <Canvas
      camera={{ position: [0, 0, 8], fov: 35 }}
      data-quality={reduced ? "reduced" : narrow || glowing ? "full" : "starting"}
      dpr={reduced ? 1 : [1, 1.5]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
      }}
      style={{ pointerEvents: "none" }}
    >
      {(narrow || glowing) && <Watch onSlow={() => setReduced(true)} />}
      <Pieces narrow={narrow} onFail={onFail} />
      {!reduced && !narrow && <Glow onReady={() => setGlowing(true)} />}
    </Canvas>
  );
}
