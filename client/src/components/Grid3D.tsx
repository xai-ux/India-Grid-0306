import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Node = { id: string; name: string; status: "Stable" | "Watch" | "Critical"; renewable: number };
const colors = { Stable: 0x4fae7c, Watch: 0xe6a93a, Critical: 0xd9534f };

export default function Grid3D<T extends Node>({ feeders, onSelect }: { feeders: T[]; onSelect: (feeder: T) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const reset = useRef(() => {});
  const select = useRef(onSelect);
  select.current = onSelect;
  const spin = useRef(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [spinning, setSpinning] = useState(spin.current);
  const [hover, setHover] = useState("Drag to rotate. Click a tower to inspect it.");

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setHover("3D view needs WebGL, which this browser has turned off.");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 7, 11);
    camera.lookAt(0, 0.5, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x334433, 2.5));
    const world = new THREE.Group();
    scene.add(world);
    reset.current = () => { world.rotation.y = 0; };
    world.add(new THREE.GridHelper(12, 12, 0x8aa596, 0xc5d3ca));
    const hub = new THREE.Mesh(new THREE.OctahedronGeometry(0.8), new THREE.MeshStandardMaterial({ color: 0x2f6f55, flatShading: true }));
    hub.position.y = 1.2;
    world.add(hub);

    const towers: THREE.Mesh[] = [];
    const pulses = feeders.map((feeder, i) => {
      const angle = (i / feeders.length) * Math.PI * 2 + Math.PI / 4;
      const height = 0.8 + feeder.renewable / 40;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, height, 6), new THREE.MeshStandardMaterial({ color: colors[feeder.status] }));
      tower.position.set(Math.cos(angle) * 4.2, height / 2, Math.sin(angle) * 4.2);
      tower.userData = feeder;
      towers.push(tower);
      const end = tower.position.clone().setY(height);
      const curve = new THREE.QuadraticBezierCurve3(hub.position, end.clone().multiplyScalar(0.5).setY(3), end);
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(40)), new THREE.LineBasicMaterial({ color: colors[feeder.status] }));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.12), new THREE.MeshBasicMaterial({ color: colors[feeder.status] }));
      world.add(tower, line, dot);
      return { curve, dot, offset: i / feeders.length };
    });

    const ray = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const pick = (e: PointerEvent) => {
      const box = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1);
      ray.setFromCamera(pointer, camera);
      return ray.intersectObjects(towers)[0]?.object.userData as T | undefined;
    };
    let lastX: number | null = null;
    let moved = 0;
    el.onpointerdown = (e) => { lastX = e.clientX; moved = 0; };
    el.onpointerup = (e) => { const hit = pick(e); if (hit && moved < 5) select.current(hit); lastX = null; };
    el.onpointerleave = () => { lastX = null; };
    el.onpointermove = (e) => {
      if (lastX !== null) {
        world.rotation.y += (e.clientX - lastX) * 0.01;
        moved += Math.abs(e.clientX - lastX);
        lastX = e.clientX;
      }
      const hit = pick(e);
      el.style.cursor = hit ? "pointer" : "grab";
      if (hit) setHover(`${hit.name}: ${hit.status}, ${hit.renewable}% renewable`);
    };

    const resize = new ResizeObserver(() => {
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / el.clientHeight;
      camera.updateProjectionMatrix();
    });
    resize.observe(el);
    let time = 0;
    let visible = true;
    const watcher = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    watcher.observe(el);
    renderer.setAnimationLoop(() => {
      if (!visible) return;
      if (spin.current) {
        time += 0.004;
        world.rotation.y += 0.002;
        hub.rotation.y += 0.01;
      }
      pulses.forEach((p) => p.curve.getPoint((time + p.offset) % 1, p.dot.position));
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      resize.disconnect();
      watcher.disconnect();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        (mesh.material as THREE.Material | undefined)?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [feeders]);

  return (
    <section className="panel" style={{ padding: 16, marginBottom: 16 }}>
      <h2>Live 3D grid</h2>
      <div ref={host} style={{ height: 340, touchAction: "pan-y" }} />
      <p><span style={{ color: "#4fae7c" }}>●</span> Stable <span style={{ color: "#e6a93a" }}>●</span> Watch <span style={{ color: "#d9534f" }}>●</span> Critical</p>
      <p aria-live="polite">{hover}</p>
      <button className="outline-action compact-action" onClick={() => void host.current?.requestFullscreen?.()}>Full screen</button>
      <button className="outline-action compact-action" onClick={() => reset.current()}>Reset view</button>
      <button className="outline-action compact-action" onClick={() => { spin.current = !spin.current; setSpinning(spin.current); }}>
        {spinning ? "Pause animation" : "Play animation"}
      </button>
    </section>
  );
}
