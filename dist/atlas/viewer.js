import * as THREE from "three";
import { OrbitControls } from "./vendor/controls/OrbitControls.js";
import { GLTFLoader } from "./vendor/loaders/GLTFLoader.js";

const angles = {
  front: [0, 0, 1],
  back: [0, 0, -1],
  left: [1, 0, 0],
  right: [-1, 0, 0],
};
export function createViewer(host, catalog, onPick, onOrientation, onLost) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.setClearColor(0, 0);
  host.append(renderer.domElement);
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(32, 1, 0.002, 30);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minDistance = 0.012;
  controls.maxDistance = 7;
  controls.enableDamping = false;
  const sky = new THREE.HemisphereLight(0xfff4df, 0xb1c9cb, 1.6);
  const key = new THREE.DirectionalLight(0xfffaee, 2.15);
  key.position.set(-2, 3, 4);
  const rim = new THREE.DirectionalLight(0xb8dedd, 1.4);
  rim.position.set(2, 2, -3);
  scene.add(sky, key, rim);
  const systems = new Map(catalog.systems.map((s) => [s.id, s]));
  const elements = new Map(catalog.elements.map((e) => [e.id, e]));
  const loader = new GLTFLoader(),
    cache = new Map(),
    inflight = new Map();
  const ray = new THREE.Raycaster(),
    pointer = new THREE.Vector2();
  const selectedColor = new THREE.Color("#8bdcb0");
  let visible = new Set(),
    highlighted = new Set(),
    frame = 0,
    closed = false,
    programmatic = false;
  let direction = "front",
    lastBounds = null;
  function draw() {
    if (!closed && !frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        renderer.render(scene, camera);
      });
  }
  controls.addEventListener("change", () => {
    if (!programmatic) onOrientation(null);
    draw();
  });
  function fit(bounds, view = direction) {
    if (!bounds) return;
    lastBounds = bounds;
    direction = view;
    const b = new THREE.Box3(
      new THREE.Vector3(...bounds.slice(0, 3)),
      new THREE.Vector3(...bounds.slice(3)),
    );
    const center = b.getCenter(new THREE.Vector3()),
      size = b.getSize(new THREE.Vector3());
    const side = view === "left" || view === "right",
      width = side ? size.z : size.x,
      depth = side ? size.x : size.z;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(
      0.045,
      (Math.max(size.y, width / camera.aspect) / (2 * half)) * 1.15 + depth / 2,
    );
    programmatic = true;
    controls.target.copy(center);
    camera.position
      .copy(center)
      .addScaledVector(new THREE.Vector3(...angles[view]), distance);
    camera.lookAt(center);
    controls.update();
    programmatic = false;
    onOrientation(view);
    draw();
  }
  function resize() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (lastBounds) fit(lastBounds);
    else draw();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  function update(pack) {
    const { mesh, spans, original, drawn, colors, base } = pack;
    let cursor = 0;
    pack.ranges = [];
    for (const [id, vertex, count, first, length] of spans) {
      if (!visible.has(id)) continue;
      drawn.set(original.subarray(first, first + length), cursor);
      cursor += length;
      pack.ranges.push([cursor, id]);
      const color = highlighted.has(id) ? selectedColor : base;
      for (let j = vertex * 3, end = (vertex + count) * 3; j < end; j += 3) {
        colors[j] = color.r * 255;
        colors[j + 1] = color.g * 255;
        colors[j + 2] = color.b * 255;
      }
    }
    mesh.visible = cursor > 0;
    mesh.geometry.setDrawRange(0, cursor);
    mesh.geometry.index.needsUpdate = true;
    mesh.geometry.attributes.color.needsUpdate = true;
  }
  function release(mesh) {
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  async function getPack(desc) {
    if (cache.has(desc.file)) return;
    if (inflight.has(desc.file)) return inflight.get(desc.file);
    const work = loader
      .loadAsync("./data/" + desc.file)
      .then((gltf) => {
        const mesh = gltf.scene.children[0];
        if (closed) {
          release(mesh);
          return;
        }
        const g = mesh.geometry,
          original = g.index.array;
        g.computeVertexNormals();
        g.computeBoundingSphere();
        g.computeBoundingBox();
        const drawn = original.slice();
        g.setIndex(
          new THREE.BufferAttribute(drawn, 1).setUsage(THREE.DynamicDrawUsage),
        );
        const colors = new Uint8Array(g.attributes.position.count * 3);
        g.setAttribute(
          "color",
          new THREE.BufferAttribute(colors, 3, true).setUsage(
            THREE.DynamicDrawUsage,
          ),
        );
        mesh.material.dispose();
        mesh.material = new THREE.MeshStandardMaterial({
          vertexColors: true,
          roughness: 0.83,
          metalness: 0,
          side: THREE.DoubleSide,
        });
        const pack = {
          mesh,
          original,
          drawn,
          colors,
          spans: mesh.userData.spans,
          base: new THREE.Color(systems.get(desc.system).color),
          ranges: [],
        };
        mesh.userData.pack = pack;
        cache.set(desc.file, pack);
        scene.add(mesh);
        update(pack);
        draw();
      })
      .finally(() => inflight.delete(desc.file));
    inflight.set(desc.file, work);
    return work;
  }
  const down = new Map();
  let multi = false;
  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", (e) => {
    down.set(e.pointerId, [e.clientX, e.clientY]);
    if (down.size > 1) multi = true;
  });
  canvas.addEventListener("pointercancel", (e) => {
    down.delete(e.pointerId);
    if (!down.size) multi = false;
  });
  canvas.addEventListener("pointerup", (e) => {
    const start = down.get(e.pointerId),
      gesture = multi;
    down.delete(e.pointerId);
    if (!down.size) multi = false;
    if (
      e.button !== 0 ||
      gesture ||
      !start ||
      Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5
    )
      return;
    const r = canvas.getBoundingClientRect();
    pointer.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      (-(e.clientY - r.top) / r.height) * 2 + 1,
    );
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(
      [...cache.values()].map((p) => p.mesh).filter((m) => m.visible),
      false,
    )[0];
    if (hit) {
      const span = hit.object.userData.pack.ranges.find(
        ([end]) => end > hit.faceIndex * 3,
      );
      if (span) onPick(span[1]);
    }
  });
  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    onLost();
  });
  function box(ids) {
    const b = new THREE.Box3();
    for (const id of ids) {
      const row = elements.get(id);
      if (!row) continue;
      b.expandByPoint(new THREE.Vector3(...row.b.slice(0, 3)));
      b.expandByPoint(new THREE.Vector3(...row.b.slice(3)));
    }
    return b.isEmpty() ? null : [...b.min.toArray(), ...b.max.toArray()];
  }
  return {
    async show(ids, selection) {
      visible = ids;
      highlighted = selection;
      for (const p of cache.values()) update(p);
      draw();
      const needed = catalog.packs.filter((p) =>
        p.ids.some((id) => ids.has(id)),
      );
      await Promise.all(needed.map(getPack));
    },
    frame(ids, view = "front") {
      fit(box(ids), view);
    },
    orient(view) {
      fit(lastBounds, view);
    },
    zoom(factor) {
      camera.position
        .sub(controls.target)
        .multiplyScalar(factor)
        .clampLength(controls.minDistance, controls.maxDistance)
        .add(controls.target);
      controls.update();
      draw();
    },
    destroy() {
      closed = true;
      observer.disconnect();
      controls.dispose();
      cancelAnimationFrame(frame);
      for (const p of cache.values()) release(p.mesh);
      renderer.dispose();
      canvas.remove();
    },
  };
}
