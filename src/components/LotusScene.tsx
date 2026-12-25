"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Component, useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from "react";
import * as THREE from "three";

export type HeroMotion = {
  outline: number;
  bloom: number;
  silk: number;
  light: number;
  scroll: number;
  pointerX: number;
  pointerY: number;
};

type SceneProps = {
  motion: MutableRefObject<HeroMotion>;
  active: boolean;
  reduced: boolean;
  compact: boolean;
  onReady: () => void;
  onUnavailable: () => void;
};

// Each petal is a curved, cupped surface with a raised central ridge.
function petalGeometry(length: number, width: number, bend: number) {
  const vertices: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const rows = 28, columns = 10;
  const base = new THREE.Color("#f3bba2");
  const shade = new THREE.Color("#ad5960");
  const shine = new THREE.Color("#fff0cf");
  const point = (t: number, u: number) => {
    const profile = Math.pow(Math.max(0, Math.sin(Math.PI * t)), .82);
    return new THREE.Vector3(
      u * width * profile + width * .15 * Math.sin(Math.PI * t) * t * t,
      length * t,
      bend * Math.sin(Math.PI * t) + .34 * (1 - u * u) * profile - .38 * t * t * t,
    );
  };
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      const p = point(row / rows, col / columns * 2 - 1);
      vertices.push(p.x, p.y, p.z);
      const t = row / rows, u = col / columns * 2 - 1;
      const ridge = Math.exp(-Math.pow((u - .24 * Math.sin(t * Math.PI)) / .22, 2));
      const c = base.clone().lerp(shade, .48 * Math.pow(Math.abs(u), 2) + .16 * (1 - t))
        .lerp(shine, .65 * ridge * Math.sin(t * Math.PI));
      colors.push(c.r, c.g, c.b);
      if (row < rows && col < columns) {
        const a = row * (columns + 1) + col, b = a + columns + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const surface = new THREE.BufferGeometry();
  surface.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  surface.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  const tube = (u: number, radius: number) => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => point(i / 24, u))),
    28, radius, 5, false,
  );
  return { surface, left: tube(-1, .006), right: tube(1, .006), vein: tube(0, .004) };
}

function MobileFrameDriver({ active }: { active: boolean }) {
  const { invalidate } = useThree();
  useEffect(() => {
    if (!active) return;
    let frame = 0, last = 0;
    const tick = (now: number) => {
      if (now - last >= 1000 / 30) { invalidate(); last = now; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, invalidate]);
  return null;
}

function Petal({ angle, length, width, bend, layer, index, motion }: {
  angle: number; length: number; width: number; bend: number; layer: number; index: number;
  motion: MutableRefObject<HeroMotion>;
}) {
  const group = useRef<THREE.Group>(null);
  const glass = useRef<THREE.MeshPhysicalMaterial>(null);
  const edges = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const vein = useRef<THREE.MeshBasicMaterial>(null);
  const geometry = useMemo(() => petalGeometry(length, width, bend), [length, width, bend]);
  useEffect(() => () => Object.values(geometry).forEach(g => g.dispose()), [geometry]);
  useFrame(({ clock }) => {
    const m = motion.current;
    if (group.current) {
      const delay = (index % 5) * .018;
      const bloom = THREE.MathUtils.smoothstep(m.bloom, delay, 1 - .02 * (index % 3));
      group.current.rotation.z = -angle * (.17 + .83 * bloom);
      group.current.rotation.x = (1 - bloom) * -.55 + Math.sin(clock.elapsedTime * .65 + index) * .009 * bloom;
      group.current.scale.setScalar(.78 + .22 * bloom);
    }
    if (glass.current) glass.current.opacity = (.10 + .68 * m.bloom) * (layer === 0 ? .88 : 1);
    edges.current.forEach(edge => { if (edge) edge.opacity = .12 + .82 * m.outline; });
    if (vein.current) vein.current.opacity = .08 + .24 * m.outline;
  });
  return <group ref={group} position={[0, -1.62 + layer * .035, layer * .24 - .32]} renderOrder={layer * 10 + index}>
    <mesh geometry={geometry.surface}>
      <meshPhysicalMaterial ref={glass} vertexColors
        roughness={.2} metalness={.16} clearcoat={1} clearcoatRoughness={.12}
        iridescence={.23} iridescenceIOR={1.35} transparent opacity={.55}
        side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
    {[geometry.left, geometry.right].map((g, i) => <mesh key={i} geometry={g}>
      <meshStandardMaterial ref={material => { edges.current[i] = material; }} color="#d5a158" metalness={.75} roughness={.23}
        emissive="#a86d31" emissiveIntensity={.13} transparent opacity={.8} depthWrite={false} />
    </mesh>)}
    <mesh geometry={geometry.vein}><meshBasicMaterial ref={vein} color="#fff0ce" transparent opacity={.3} depthWrite={false} /></mesh>
  </group>;
}

function Lotus({ motion }: { motion: MutableRefObject<HeroMotion> }) {
  const group = useRef<THREE.Group>(null);
  const { size } = useThree();
  const petals = useMemo(() => [
    ...Array.from({ length: 5 }, (_, i) => ({ angle: -.58 + i * .29, length: 3.5, width: .51, bend: -.18, layer: 0 })),
    ...Array.from({ length: 7 }, (_, i) => ({ angle: -.99 + i * .33, length: 3.12, width: .61, bend: .02, layer: 1 })),
    ...Array.from({ length: 7 }, (_, i) => ({ angle: -1.29 + i * .43, length: 2.47, width: .57, bend: .16, layer: 2 })),
  ], []);
  useFrame(({ clock }) => {
    if (!group.current) return;
    const m = motion.current;
    group.current.rotation.y = m.pointerX * .12 + Math.sin(clock.elapsedTime * .35) * .018;
    group.current.rotation.x = m.pointerY * .07;
    group.current.position.y = -.18 * m.scroll + Math.sin(clock.elapsedTime * .7) * .018 * m.bloom;
    const scale = 1 + .06 * m.scroll;
    const height = size.width < 768 ? 1 : .88;
    group.current.scale.set(scale * (size.width < 768 ? 1.04 : 1.15), scale * height, scale);
    group.current.position.y -= 1.62 * (1 - height);
  });
  return <group ref={group}>{petals.map((p, i) => <Petal key={i} {...p} index={i} motion={motion} />)}</group>;
}

function Silk({ side, span, motion }: { side: number; span: number; motion: MutableRefObject<HeroMotion> }) {
  const mesh = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.MeshPhysicalMaterial>(null);
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 48, 12);
    const colors: number[] = [];
    const cream = new THREE.Color("#ffe6c8"), blush = new THREE.Color("#df8e81");
    const uv = g.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) {
      const c = blush.clone().lerp(cream, .35 + .55 * uv.getY(i));
      colors.push(c.r, c.g, c.b, 1 - THREE.MathUtils.smoothstep(uv.getX(i), .68, 1));
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 4));
    return g;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => {
    const pos = geometry.getAttribute("position"), uv = geometry.getAttribute("uv");
    const t = clock.elapsedTime * .45, m = motion.current;
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i), v = uv.getY(i);
      const x = side * span * (1 - u);
      const y = -1.72 + Math.pow(1 - u, 1.65) * 1.45 + (v - .5) * (.25 + (1 - u) * 1.25)
        + Math.sin(u * 5.2 + t + side) * .12 * (1 - u);
      const z = -.65 + v * .22 + Math.sin(v * 13 + u * 8 - t) * .12 * (1 - u);
      pos.setXYZ(i, x, y + (1 - m.silk) * .7, z);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    if (material.current) material.current.opacity = .54 * m.silk;
    if (mesh.current) mesh.current.position.x = side * (1 - m.silk) * span * .25;
  });
  return <mesh ref={mesh} geometry={geometry} renderOrder={-1} frustumCulled={false}>
    <meshPhysicalMaterial ref={material} vertexColors metalness={.18} roughness={.28} sheen={1}
      sheenColor="#ffdfc5" clearcoat={.5} transparent opacity={.54} side={THREE.DoubleSide} depthWrite={false} />
  </mesh>;
}

function Atmosphere({ motion, span }: { motion: MutableRefObject<HeroMotion>; span: number }) {
  const group = useRef<THREE.Group>(null);
  const particles = useMemo(() => Array.from({ length: 44 }, (_, i) => ({
    x: (Math.sin(i * 127.1 + 3) * .5 + .5) * span * 2 - span,
    y: (Math.sin(i * 311.7 + 8) * .5 + .5) * 4.8 - 2.4,
    z: -1.4 + (i % 5) * .12,
  })), [span]);
  const drift = useRef<THREE.Group>(null);
  const sparkles = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(particles.flatMap(p => [p.x, p.y, p.z]), 3));
    const size = 32, pixels = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const distance = Math.hypot((x - 15.5) / 15.5, (y - 15.5) / 15.5);
      pixels.set([255, 232, 181, Math.round(255 * Math.max(0, 1 - distance) ** 2)], i);
    }
    const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
    texture.needsUpdate = true;
    return { geometry, texture };
  }, [particles]);
  useEffect(() => () => { sparkles.geometry.dispose(); sparkles.texture.dispose(); }, [sparkles]);
  const smallPetal = useMemo(() => petalGeometry(.34, .09, .035), []);
  useEffect(() => () => Object.values(smallPetal).forEach(g => g.dispose()), [smallPetal]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (group.current) {
      group.current.position.y = Math.sin(t * .35) * .13;
      group.current.position.x = motion.current.pointerX * .06;
    }
    if (drift.current) drift.current.children.forEach((child, i) => {
      child.position.y = ((i * .83 + t * (.07 + i * .006)) % 5.3) - 2.65;
      child.position.x = (i % 2 ? 1 : -1) * (span * .57 + (i % 3) * span * .12) + Math.sin(t * .5 + i) * .22;
      child.rotation.z = Math.sin(t * .7 + i) * .65 + i;
      child.rotation.y = Math.sin(t * .45 + i) * .7;
    });
  });
  return <>
    <group ref={group}><points geometry={sparkles.geometry}>
      <pointsMaterial map={sparkles.texture} color="#fff1c5" size={.075} transparent opacity={.85} depthWrite={false} />
    </points></group>
    <group ref={drift}>{Array.from({ length: 7 }, (_, i) => <mesh key={i} geometry={smallPetal.surface} scale={.75 + (i % 3) * .2}>
      <meshPhysicalMaterial color="#da7288" roughness={.3} clearcoat={.8} transparent opacity={.72} side={THREE.DoubleSide} />
    </mesh>)}</group>
  </>;
}

function Studio({ motion, reduced }: Pick<SceneProps, "motion" | "reduced">) {
  const { camera, size, scene, invalidate } = useThree();
  const light = useRef<THREE.PointLight>(null);
  const zoom = Math.min(size.width / (size.width < 768 ? 6.1 : 8.1), size.height / 4.8);
  const span = size.width / (2 * zoom) + .45;
  useEffect(() => {
    if (reduced) {
      Object.assign(motion.current, { outline: 1, bloom: 1, silk: 1, light: 1, scroll: 0, pointerX: 0, pointerY: 0 });
      invalidate();
    }
  }, [reduced, motion, invalidate]);
  useEffect(() => {
    if (camera instanceof THREE.OrthographicCamera) {
      camera.zoom = zoom;
      camera.position.set(0, .65, 12);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    }
  }, [camera, zoom]);
  useEffect(() => {
    // A small procedural studio environment supplies soft, warm reflections.
    const w = 128, h = 64, data = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const strip = Math.exp(-Math.pow((x / w - .28) * 19, 2)) * Math.exp(-Math.pow((y / h - .55) * 3, 2));
      const value = Math.min(255, 66 + 95 * Math.sin(y / h * Math.PI) + 150 * strip);
      data.set([value, value * .84, value * .69, 255], i);
    }
    const texture = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.needsUpdate = true;
    scene.environment = texture;
    return () => { scene.environment = null; texture.dispose(); };
  }, [scene]);
  useFrame(() => {
    if (light.current) {
      light.current.position.x = motion.current.pointerX * 2 + 1;
      light.current.position.y = motion.current.pointerY + 1;
      light.current.intensity = 9 + 3 * motion.current.light;
    }
  });
  return <>
    <ambientLight intensity={1.1} color="#ffe4cb" />
    <directionalLight position={[-3, 4, 5]} intensity={2.1} color="#fff0d8" />
    <directionalLight position={[3, 1, -2]} intensity={2.4} color="#ffc899" />
    <pointLight ref={light} position={[1, 1, 4]} color="#fff1d5" intensity={12} />
    <Silk side={-1} span={span} motion={motion} />
    <Silk side={1} span={span} motion={motion} />
    <Lotus motion={motion} />
    <Atmosphere span={span} motion={motion} />
  </>;
}

class SceneBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onUnavailable(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function LotusScene({ motion, active, reduced, compact, onReady, onUnavailable }: SceneProps) {
  return <SceneBoundary onUnavailable={onUnavailable}>
    <Canvas orthographic camera={{ position: [0, .65, 12], zoom: 100, near: .1, far: 50 }}
      dpr={[1, compact ? 1.25 : 1.5]} frameloop={active && !reduced && !compact ? "always" : "demand"}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      onCreated={onReady} style={{ width: "100%", height: "100%", pointerEvents: "none" }}>
      <Studio motion={motion} reduced={reduced} />
      {compact && <MobileFrameDriver active={active && !reduced} />}
    </Canvas>
  </SceneBoundary>;
}
