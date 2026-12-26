"use client";

import { Canvas, type ThreeEvent, useThree } from "@react-three/fiber";
import { BallCollider, CuboidCollider, Physics, RigidBody } from "@react-three/rapier";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { skillGroups } from "@/lib/content";

const BLOCK_H = 0.62;
const BLOCK_D = 0.55;
const FLOOR = -2.05;

type Block = { label: string; color: string; ink: string; x: number; y: number; width: number };
type Shot = { id: number; from: THREE.Vector3Tuple; velocity: THREE.Vector3Tuple };

/** Lays the skills out as courses of a wall, every course the same length. */
function layBlocks(perRow: number, rowWidth: number): Block[] {
  const longest = Math.max(...skillGroups.map((group) => group.items.length));
  const mixed = Array.from({ length: longest }, (_, i) => skillGroups.flatMap((group) => (group.items[i] ? [{ label: group.items[i], color: group.color, ink: group.ink }] : []))).flat();
  const rows = Array.from({ length: Math.ceil(mixed.length / perRow) }, (_, i) => mixed.slice(i * perRow, (i + 1) * perRow));
  return rows.flatMap((row, r) => {
    const natural = row.map((skill) => 0.6 + skill.label.length * 0.12);
    const total = natural.reduce((sum, w) => sum + w, 0);
    let x = -rowWidth / 2;
    return row.map((skill, i) => {
      const width = (natural[i] / total) * rowWidth;
      x += width;
      return { ...skill, width: width - 0.02, x: x - width / 2, y: FLOOR + BLOCK_H / 2 + r * (BLOCK_H + 0.004) };
    });
  });
}

function drawLabel(block: Block, family: string) {
  const canvas = document.createElement("canvas");
  canvas.height = 128;
  canvas.width = Math.round((block.width / BLOCK_H) * 128);
  const pen = canvas.getContext("2d");
  if (pen) {
    pen.fillStyle = block.color;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = block.ink;
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    let size = 58;
    do pen.font = `600 ${size--}px ${family}`;
    while (pen.measureText(block.label).width > canvas.width - 36 && size > 20);
    pen.fillText(block.label, canvas.width / 2, canvas.height / 2 + 3);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function Brick({ block, family }: { block: Block; family: string }) {
  const label = useMemo(() => drawLabel(block, family), [block, family]);
  useEffect(() => () => label.dispose(), [label]);
  return (
    <RigidBody position={[block.x, block.y, 0]} colliders={false} friction={0.8} restitution={0.05}>
      <CuboidCollider args={[block.width / 2, BLOCK_H / 2, BLOCK_D / 2]} density={0.7} />
      <mesh castShadow receiveShadow>
        <boxGeometry args={[block.width, BLOCK_H, BLOCK_D]} />
        {[0, 1, 2, 3, 4, 5].map((side) => (
          <meshStandardMaterial key={side} attach={`material-${side}`} color={side < 4 ? block.color : "#ffffff"} map={side < 4 ? null : label} roughness={0.7} />
        ))}
      </mesh>
    </RigidBody>
  );
}

function Room({ blocks, shots, throwAt }: { blocks: Block[]; shots: Shot[]; throwAt: (point: THREE.Vector3, eye: THREE.Vector3) => void }) {
  const [family, setFamily] = useState<string | null>(null);
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    let current = true;
    const name = getComputedStyle(document.documentElement).getPropertyValue("--font-anybody") || "sans-serif";
    document.fonts.load(`600 58px ${name}`).finally(() => current && setFamily(name));
    return () => {
      current = false;
    };
  }, []);
  const hit = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    throwAt(event.point, camera.position);
  };
  return (
    <>
      <group onClick={hit}>
        {family && blocks.map((block) => <Brick key={block.label} block={block} family={family} />)}
        <mesh position={[0, 0, -4]}>
          <planeGeometry args={[60, 40]} />
          <meshBasicMaterial color="#041b36" />
        </mesh>
      </group>
      {shots.map((shot) => (
        <RigidBody key={shot.id} position={shot.from} linearVelocity={shot.velocity} colliders={false} restitution={0.35} ccd>
          <BallCollider args={[0.27]} density={5} />
          <mesh castShadow>
            <sphereGeometry args={[0.27, 32, 24]} />
            <meshStandardMaterial color="#ff5a3c" emissive="#ff3a18" emissiveIntensity={0.35} roughness={0.4} />
          </mesh>
        </RigidBody>
      ))}
      <mesh rotation-x={-Math.PI / 2} position-y={FLOOR} receiveShadow>
        <planeGeometry args={[60, 40]} />
        <meshStandardMaterial color="#0a3159" roughness={0.95} />
      </mesh>
      <CuboidCollider args={[30, 0.5, 20]} position={[0, FLOOR - 0.5, 0]} />
      <CuboidCollider args={[30, 20, 0.5]} position={[0, 0, -4.5]} />
    </>
  );
}

export default function Wall({ narrow, active }: { narrow: boolean; active: boolean }) {
  const blocks = useMemo(() => layBlocks(narrow ? 3 : 4, narrow ? 3.7 : 6.4), [narrow]);
  const eye: THREE.Vector3Tuple = narrow ? [0.4, 0.7, 11.2] : [1.6, 0.5, 7.5];
  const [round, setRound] = useState(0);
  const [shots, setShots] = useState<Shot[]>([]);
  const next = useRef(0);

  const throwAt = (point: THREE.Vector3, eye: THREE.Vector3) => {
    const from = eye.clone().lerp(point, 0.18).add(new THREE.Vector3(0, -0.5, 0));
    const velocity = point.clone().sub(from).normalize().multiplyScalar(19).add(new THREE.Vector3(0, 1.4, 0));
    setShots((old) => [...old.slice(-4), { id: next.current++, from: from.toArray(), velocity: velocity.toArray() }]);
  };

  return (
    <>
      <Canvas
        aria-hidden="true"
        data-throw
        flat
        shadows={narrow ? false : "percentage"}
        dpr={[1, 1.5]}
        frameloop={active ? "always" : "never"}
        camera={{ position: eye, fov: 38 }}
        onCreated={({ camera }) => camera.lookAt(0, narrow ? 0.1 : -0.62, 0)}
        style={{ touchAction: "pan-y" }}
      >
        <color attach="background" args={["#041b36"]} />
        <fog attach="fog" args={["#041b36", 10, 21]} />
        <hemisphereLight args={["#dcecf5", "#0a3159", 1.9]} />
        <directionalLight position={[-4, 7, 6]} intensity={2.7} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.0004} />
        {/* Catches the wait for the physics engine here. Without this the whole canvas is hidden, and sometimes stays hidden. */}
        <Suspense fallback={null}>
          <Physics key={round} timeStep={1 / 60}>
            <Room blocks={blocks} shots={shots} throwAt={throwAt} />
          </Physics>
        </Suspense>
      </Canvas>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-deep to-transparent" />
      <div className="absolute bottom-6 left-0 flex flex-wrap gap-3 gutter">
        <button
          type="button"
          className="button-solid"
          onClick={() => {
            const block = blocks[Math.floor(Math.random() * blocks.length)];
            throwAt(new THREE.Vector3(block.x, block.y, 0), new THREE.Vector3(...eye));
          }}
        >
          Throw one
        </button>
        <button
          type="button"
          className="button-line"
          onClick={() => {
            setShots([]);
            setRound((n) => n + 1);
          }}
        >
          Rebuild the wall
        </button>
      </div>
    </>
  );
}
