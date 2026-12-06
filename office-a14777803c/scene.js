const MODEL = {
  "59489397-1139-4008-a34e-eef67f00a18b": "Suit_Male.glb",
  "8f2fb40e-fc2b-436e-a14a-b6c315092692": "Casual_Male.glb",
  "9111d359-b056-483e-af19-a2efcdf25354": "Worker_Male.glb",
  "b8976cc5-205e-45b4-a553-15f5b6714ba6": "Casual_Female.glb",
  "e33cbb0a-2267-4bce-905b-ff04549257b6": "Casual2_Female.glb",
  "893cdb0d-8c89-4618-87e9-05aec079538b": "Casual3_Male.glb",
  "7bd70707-96d3-4702-8c2a-510276c2ccc1": "Suit_Female.glb",
  "265b262c-846b-44fc-902a-07321e94af7c": "Casual_Bald.glb",
  "b0280a0f-a5cc-4f27-a542-b2a364055373": "Doctor_Female_Young.glb",
  "b859721d-a761-4c06-9a14-7cc229c30319": "OldClassy_Female.glb",
  "aef11a6c-6308-4826-81de-ef65412e1c78": "Casual2_Male.glb",
  "5966f38a-c48e-4012-a127-4dafa2be3d64": "Worker_Female.glb",
  "66b25a13-486e-446a-97e0-3ebc68663dca": "OldClassy_Male.glb",
  "e0eb9052-7f83-4f05-be8b-10ac536439b3": "Doctor_Male_Young.glb",
  "6d6c1ce3-5f74-49ad-9cb2-9d6758316444": "Casual_Female.glb",
  "0e7169fe-f409-4049-a1bf-b79c0ddd96ff": "Worker_Male.glb",
  "4c536312-2e78-4778-a296-a89c4eb7653f": "Casual_Male.glb"
};

const TEAM = {
  Leadership: "#0f766e",
  Tech: "#2563eb",
  Content: "#e11d48",
  AI4Executives: "#b45309",
  Stella: "#db2777",
  Personal: "#4d7c0f",
  Support: "#475569"
};

const SEATS = {
  Leadership: [[-5.6, -4.6], [-2.2, -4.6]],
  Tech: [[1.4, -4.6]],
  Content: [[-5.6, -1.2], [-2.2, -1.2], [1.4, -1.2]],
  AI4Executives: [[4.8, -4.6], [4.8, -1.2]],
  Stella: [[-6.4, 2.4], [-3.2, 2.4], [0, 2.4], [3.2, 2.4]],
  Personal: [[-6.2, 6], [-3, 6], [0.2, 6]],
  Support: [[3.4, 6], [6.4, 6]]
};

const POLAR = 1.02;

export function canWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch (error) {
    return false;
  }
}

export function buildNameTags(bots) {
  return bots.map((bot) => {
    const el = document.createElement("div");
    el.className = "nametag";
    el.dataset.id = bot.id;
    const name = document.createElement("b");
    name.textContent = bot.name;
    const role = document.createElement("span");
    role.textContent = bot.role;
    const dot = document.createElement("i");
    dot.className = "ndot";
    el.append(name, role, dot);
    return el;
  });
}

function smooth(k) {
  return k * k * (3 - 2 * k);
}

export async function createOffice(container, hooks) {
  const THREE = await import("three");
  const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
  const { CSS2DRenderer, CSS2DObject } = await import("three/addons/renderers/CSS2DRenderer.js");
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const { MeshoptDecoder } = await import("three/addons/libs/meshopt_decoder.module.js");
  const { clone } = await import("three/addons/utils/SkeletonUtils.js");

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#f4f1ea");
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "gl";
  container.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.className = "labels";
  container.appendChild(labels.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.minPolarAngle = POLAR;
  controls.maxPolarAngle = POLAR;
  controls.minDistance = 5.5;
  controls.maxDistance = 42;
  controls.target.set(0, 1.1, 0.6);
  controls.addEventListener("start", () => { if (hooks && hooks.onInteract) hooks.onInteract(); });

  scene.add(new THREE.HemisphereLight(0xfff8ef, 0xe7dccb, 1.2));
  const sun = new THREE.DirectionalLight(0xfff3e2, 0.95);
  sun.position.set(8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 32;
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 14;
  sun.shadow.camera.bottom = -14;
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 3;
  scene.add(sun);

  const wood = new THREE.MeshStandardMaterial({ color: 0xf3e6d4, roughness: 0.62 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.92 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xf3efe8, roughness: 0.9 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2a2926, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xd7e6ea, transparent: true, opacity: 0.34, roughness: 0.05, depthWrite: false });
  const plantMat = new THREE.MeshStandardMaterial({ color: 0x3f7d4e, roughness: 0.8 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.55 });

  function box(w, h, d, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  const floor = box(24, 0.16, 18, floorMat);
  floor.position.set(0.4, -0.08, 0.8);
  scene.add(floor);
  const rug = box(17, 0.02, 13.4, new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 1 }));
  rug.position.set(-0.2, 0.01, 0.8);
  scene.add(rug);
  function wallBox(w, h, d, x, y, z) {
    const mesh = box(w, h, d, wallMat);
    mesh.castShadow = false;
    mesh.position.set(x, y, z);
    scene.add(mesh);
  }
  wallBox(24, 1.08, 0.16, 0.4, 0.54, -8.1);
  wallBox(24, 1.98, 0.16, 0.4, 4.21, -8.1);
  wallBox(5.1, 2.15, 0.16, -9.05, 2.15, -8.1);
  wallBox(3, 2.15, 0.16, -0.4, 2.15, -8.1);
  wallBox(6.7, 2.15, 0.16, 9.05, 2.15, -8.1);
  wallBox(0.16, 1.08, 18, -11.7, 0.54, 0.8);
  wallBox(0.16, 1.98, 18, -11.7, 4.21, 0.8);
  wallBox(0.16, 2.15, 2.9, -11.7, 2.15, -6.75);
  wallBox(0.16, 2.15, 2.2, -11.7, 2.15, 0);
  wallBox(0.16, 2.15, 4.5, -11.7, 2.15, 7.55);

  function windowWall(x, y, z, rot, w, h) {
    const frame = new THREE.Group();
    frame.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat));
    const trim = new THREE.MeshStandardMaterial({ color: 0x1f1e1c, roughness: 0.4 });
    [[0, h / 2, w + 0.12, 0.05], [0, -h / 2, w + 0.12, 0.05], [-w / 2, 0, 0.05, h], [w / 2, 0, 0.05, h], [0, 0, w, 0.045]].forEach((p) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(p[2], p[3], 0.05), trim);
      bar.position.set(p[0], p[1], 0.02);
      frame.add(bar);
    });
    frame.position.set(x, y, z);
    frame.rotation.y = rot;
    scene.add(frame);
  }
  windowWall(-4.2, 2.15, -7.96, 0, 4.4, 2.05);
  windowWall(3.4, 2.15, -7.96, 0, 4.4, 2.05);
  windowWall(-11.56, 2.15, -3.2, Math.PI / 2, 4, 2.05);
  windowWall(-11.56, 2.15, 3.2, Math.PI / 2, 4, 2.05);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0xd5e7ef });
  const skyBack = new THREE.Mesh(new THREE.PlaneGeometry(24, 5.2), skyMat);
  skyBack.position.set(0.4, 2.5, -8.28);
  scene.add(skyBack);
  const skySide = new THREE.Mesh(new THREE.PlaneGeometry(18, 5.2), skyMat);
  skySide.position.set(-11.9, 2.5, 0.8);
  skySide.rotation.y = Math.PI / 2;
  scene.add(skySide);

  const signCanvas = document.createElement("canvas");
  signCanvas.width = 1280;
  signCanvas.height = 180;
  const sg = signCanvas.getContext("2d");
  sg.fillStyle = "#0f766e";
  sg.font = "700 88px DM Sans, sans-serif";
  sg.textAlign = "center";
  sg.textBaseline = "middle";
  sg.fillText("AI4Executives.com", 640, 96);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const plaque = box(5.6, 0.86, 0.08, new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 0.85 }));
  plaque.castShadow = false;
  plaque.position.set(-0.2, 4.4, -7.92);
  scene.add(plaque);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.6), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
  sign.position.set(-0.2, 4.4, -7.86);
  scene.add(sign);

  function plant(x, z, s) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.14 * s, 0.28 * s, 10), potMat);
    pot.position.y = 0.14 * s;
    pot.castShadow = true;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.34 * s, 10, 8), plantMat);
    leaf.position.y = 0.58 * s;
    leaf.castShadow = true;
    g.add(pot, leaf);
    g.position.set(x, 0, z);
    scene.add(g);
  }
  [[-9.8, -6.4, 1.35], [-8.6, 1.4, 1], [8.2, -6.6, 1.1], [-9.2, 7.4, 1.05]].forEach((p) => plant(p[0], p[1], p[2]));
  [[9.2, 0.6, 0x2f6f4e], [10.5, 1.7, 0x1e3a5f], [8.7, 1.9, 0xe07a3d]].forEach((b) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 12), new THREE.MeshStandardMaterial({ color: b[2], roughness: 0.86 }));
    mesh.scale.set(1.2, 0.72, 1.08);
    mesh.position.set(b[0], 0.38, b[1]);
    mesh.castShadow = true;
    scene.add(mesh);
  });
  const low = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0x2a2926, roughness: 0.4 }));
  low.position.set(9.5, 0.32, 1.4);
  low.castShadow = true;
  scene.add(low);
  const counter = box(2.6, 0.92, 0.55, new THREE.MeshStandardMaterial({ color: 0xd7b899, roughness: 0.55 }));
  counter.position.set(8.8, 0.46, -5.8);
  scene.add(counter);
  const machine = box(0.46, 0.4, 0.34, legMat);
  machine.position.set(8.2, 1.14, -5.8);
  scene.add(machine);

  const people = [];
  const pickables = [];
  const tagEntries = [];
  const cache = new Map();
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  let selectedId = null;
  let flying = null;
  const zoneCount = {};

  function makeDesk(x, z, color) {
    const g = new THREE.Group();
    const top = box(1.7, 0.07, 0.82, wood);
    top.position.y = 0.74;
    const panel = box(1.7, 0.52, 0.06, new THREE.MeshStandardMaterial({ color, roughness: 0.55 }));
    panel.position.set(0, 0.4, 0.36);
    [[-0.75, -0.32], [0.75, -0.32], [-0.75, 0.32], [0.75, 0.32]].forEach((p) => {
      const leg = box(0.06, 0.74, 0.06, legMat);
      leg.position.set(p[0], 0.37, p[1]);
      g.add(leg);
    });
    const laptop = box(0.42, 0.025, 0.28, legMat);
    laptop.position.set(0, 0.79, 0.04);
    const screen = box(0.42, 0.26, 0.02, legMat);
    screen.position.set(0, 0.94, -0.1);
    screen.rotation.x = -0.4;
    g.add(top, panel, laptop, screen);
    g.position.set(x, 0, z);
    scene.add(g);
  }

  function chair(x, z) {
    const g = new THREE.Group();
    const seat = box(0.5, 0.06, 0.48, new THREE.MeshStandardMaterial({ color: 0xc4a574, roughness: 0.6 }));
    seat.position.set(0, 0.46, 0);
    const back = box(0.5, 0.46, 0.05, new THREE.MeshStandardMaterial({ color: 0xc4a574, roughness: 0.6 }));
    back.position.set(0, 0.72, -0.2);
    [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]].forEach((p) => {
      const leg = box(0.045, 0.46, 0.045, legMat);
      leg.position.set(p[0], 0.23, p[1]);
      g.add(leg);
    });
    g.add(seat, back);
    g.position.set(x, 0, z);
    scene.add(g);
  }

  function pose(target, distance, azimuth) {
    const hy = distance * Math.cos(POLAR);
    const hd = distance * Math.sin(POLAR);
    return new THREE.Vector3(target.x + hd * Math.sin(azimuth), target.y + hy, target.z + hd * Math.cos(azimuth));
  }

  function flyTo(target, distance) {
    const offset = camera.position.clone().sub(controls.target);
    const azimuth = Math.atan2(offset.x, offset.z);
    flying = {
      t: 0,
      dur: 0.8,
      fromP: camera.position.clone(),
      toP: pose(target, distance, azimuth),
      fromT: controls.target.clone(),
      toT: target.clone()
    };
  }

  function home(instant) {
    const target = new THREE.Vector3(0.2, 1.05, 1.1);
    const pos = pose(target, container.clientWidth < 800 ? 38 : 32, 0.55);
    if (instant) {
      camera.position.copy(pos);
      controls.target.copy(target);
      flying = null;
      return;
    }
    flying = { t: 0, dur: 0.8, fromP: camera.position.clone(), toP: pos, fromT: controls.target.clone(), toT: target };
  }

  function focus(id) {
    const person = people.find((item) => item.id === id);
    if (!person) return;
    selectedId = id;
    const target = person.anchor.clone();
    target.y = 1.2;
    flyTo(target, container.clientWidth < 800 ? 9.2 : 7.4);
  }

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    labels.setSize(w, h);
  }

  function declutter() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    const placed = [];
    tagEntries.forEach((entry) => {
      const v = new THREE.Vector3();
      entry.object.getWorldPosition(v);
      v.project(camera);
      const p = { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h };
      const focused = entry.id === selectedId;
      let hide = v.z < -1 || v.z > 1;
      if (!hide && !focused) hide = placed.some((other) => Math.abs(other.x - p.x) < 112 && Math.abs(other.y - p.y) < 48);
      entry.el.style.opacity = hide ? "0" : "1";
      if (!hide) placed.push(p);
    });
  }

  const bots = (hooks && hooks.bots) || [];
  const tags = buildNameTags(bots);
  const files = [...new Set(bots.map((bot) => MODEL[bot.id]).filter(Boolean))];
  let done = 0;
  for (const file of files) {
    cache.set(file, await loader.loadAsync("models/" + file));
    done += 1;
    if (hooks && hooks.onProgress) hooks.onProgress(done / files.length);
  }

  const zoneSeen = {};
  bots.forEach((bot) => {
    const n = zoneSeen[bot.zone] || 0;
    zoneSeen[bot.zone] = n + 1;
    const spots = SEATS[bot.zone] || [[0, 0]];
    const spot = spots[n] || spots[spots.length - 1];
    makeDesk(spot[0], spot[1], TEAM[bot.zone] || "#94a3b8");
    chair(spot[0], spot[1] - 0.86);
    const gltf = cache.get(MODEL[bot.id]);
    const model = clone(gltf.scene);
    model.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        node.userData.botId = bot.id;
        pickables.push(node);
      }
    });
    model.position.set(spot[0], 0, spot[1] - 1.25);
    model.rotation.y = Math.PI;
    scene.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const sit = gltf.animations.find((clip) => clip.name === "SitDown") || gltf.animations[0];
    if (sit) {
      const action = mixer.clipAction(sit);
      action.clampWhenFinished = true;
      action.play();
      action.time = Math.max(0, sit.duration - 0.02);
      mixer.update(0.016);
      action.paused = true;
    }
    const arms = [];
    model.traverse((node) => { if (node.name === "LowerArmL" || node.name === "LowerArmR") arms.push(node); });
    const tag = tags[people.length];
    const object = new CSS2DObject(tag);
    object.position.set(spot[0], 2.15, spot[1] - 0.6);
    scene.add(object);
    tag.style.pointerEvents = "auto";
    tag.style.cursor = "pointer";
    tag.addEventListener("click", (event) => {
      event.preventDefault();
      focus(bot.id);
      if (hooks && hooks.onSelect) hooks.onSelect(bot.id);
    });
    const pick = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.45, 0.7), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    pick.position.set(spot[0], 1.05, spot[1] - 0.55);
    pick.userData.botId = bot.id;
    pickables.push(pick);
    scene.add(pick);
    tagEntries.push({ id: bot.id, el: tag, object });
    const hold = sit ? Math.max(0, sit.duration - 0.02) : 0;
    people.push({ id: bot.id, mixer, arms, anchor: new THREE.Vector3(spot[0], 0.9, spot[1] - 0.55), phase: people.length, hold });
  });

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener("pointerdown", (event) => { down = { x: event.clientX, y: event.clientY }; });
  renderer.domElement.addEventListener("pointerup", (event) => {
    if (!down) return;
    const dx = event.clientX - down.x;
    const dy = event.clientY - down.y;
    down = null;
    if (dx * dx + dy * dy > 36) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, false)[0];
    if (!hit) return;
    focus(hit.object.userData.botId);
    if (hooks && hooks.onSelect) hooks.onSelect(hit.object.userData.botId);
  });

  const clock = new THREE.Clock();
  let running = true;
  function tick() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;
    if (flying) {
      flying.t += dt;
      const k = Math.min(1, flying.t / flying.dur);
      const e = smooth(k);
      camera.position.lerpVectors(flying.fromP, flying.toP, e);
      controls.target.lerpVectors(flying.fromT, flying.toT, e);
      if (k >= 1) {
        flying = null;
        controls.update();
      }
    } else {
      controls.update();
    }
    people.forEach((person) => {
      person.mixer.update(0);
      if (hooks && hooks.reduced) return;
      person.arms.forEach((arm, index) => { arm.rotation.x += Math.sin(time * 8 + person.phase + index) * 0.08; });
    });
    declutter();
    renderer.render(scene, camera);
    labels.render(scene, camera);
    requestAnimationFrame(tick);
  }

  resize();
  home(true);
  requestAnimationFrame(tick);
  document.addEventListener("visibilitychange", () => {
    running = document.visibilityState !== "hidden";
    if (running) { clock.getDelta(); requestAnimationFrame(tick); }
  });

  return {
    tags: tagEntries.map((entry) => entry.el),
    resize,
    focus,
    home: () => home(false),
    setBots(list) {
      list.forEach((bot) => {
        const entry = tagEntries.find((item) => item.id === bot.id);
        if (!entry) return;
        const dot = entry.el.querySelector(".ndot");
        dot.className = "ndot" + (bot.state === "working" ? " working" : bot.state === "needs-you" ? " attention" : "");
      });
    },
    setSelected(id) { selectedId = id || null; }
  };
}
