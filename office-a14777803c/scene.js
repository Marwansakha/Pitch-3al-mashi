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

const SHORT = {
  "Pitch Guest Scout": "Scout",
  "Reports Manager": "Reports",
  "Odoo Accountant": "Odoo",
  "Stella Lead Generator": "Leads",
  "R&D Officer": "R&D",
  "Documentation Bot": "Docs"
};

// Person positions, in bot order within each zone. They face YAW, toward the default camera.
const SEATS = {
  Leadership: [[-1.15, -2.85], [1.15, -2.85]],
  Tech: [[3.25, -2.85]],
  Content: [[-4.35, -0.55], [-2.45, -0.55], [-0.55, -0.55]],
  AI4Executives: [[2.35, -0.45], [4.25, -0.45]],
  Stella: [[-4.4, 1.85], [-2.5, 1.85], [-4.4, 3.65], [-2.5, 3.65]],
  Personal: [[-0.35, 3.55], [1.55, 3.55], [3.45, 3.55]],
  Support: [[5.15, 1.9], [5.15, 3.6]]
};

const HOME_AZ = 0.72;
const HOME_POLAR = 0.84;
const FOCUS_POLAR = Math.PI / 4;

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
    name.textContent = SHORT[bot.name] || bot.name;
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
  scene.background = new THREE.Color("#f6f1e8");
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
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
  controls.minDistance = 4.2;
  controls.maxDistance = 72;
  controls.target.set(0, 1.2, -1);
  controls.addEventListener("start", () => { if (hooks && hooks.onInteract) hooks.onInteract(); });

  scene.add(new THREE.HemisphereLight(0xfff8ee, 0xe4c9a4, 1.25));
  scene.add(new THREE.AmbientLight(0xfff6ea, 0.45));
  const sun = new THREE.DirectionalLight(0xfff1df, 1.05);
  sun.position.set(12, 22, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 70;
  sun.shadow.camera.left = -10;
  sun.shadow.camera.right = 10;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -10;
  sun.shadow.bias = -0.00035;
  sun.shadow.radius = 4;
  scene.add(sun);
    const fill = new THREE.DirectionalLight(0xfff1dc, 0.7);
  fill.position.set(2, 8, 16);
  scene.add(fill);

  const wood = new THREE.MeshStandardMaterial({ color: 0xf3e6d4, roughness: 0.62 });
  const wallFace = new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.9 });
  const wallEdge = new THREE.MeshStandardMaterial({ color: 0xe7d9c8, roughness: 0.78 });
  const floorTop = new THREE.MeshStandardMaterial({ color: 0xf4efe8, roughness: 0.92 });
  const floorEdge = new THREE.MeshStandardMaterial({ color: 0xddd2c4, roughness: 0.8 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x2c2a28, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xd5e8ef, transparent: true, opacity: 0.42, roughness: 0.05, depthWrite: false });
  const plantMat = new THREE.MeshStandardMaterial({ color: 0x3d7a4a, roughness: 0.78 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0xf7f4ef, roughness: 0.55 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0xc4a574, roughness: 0.6 });

  function box(w, h, d, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function slab(w, h, d, px, nx, py, ny, pz, nz) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [px, nx, py, ny, pz, nz]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  const woodCanvas = document.createElement("canvas");
  woodCanvas.width = 512;
  woodCanvas.height = 512;
  const wg = woodCanvas.getContext("2d");
  wg.fillStyle = "#e6d2b4";
  wg.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    wg.fillStyle = i % 2 ? "rgba(140,96,48,0.07)" : "rgba(255,248,236,0.08)";
    wg.fillRect(0, i * 64, 512, 64);
    wg.strokeStyle = "rgba(110,74,36,0.18)";
    wg.beginPath();
    wg.moveTo(0, i * 64 + 0.5);
    wg.lineTo(512, i * 64 + 0.5);
    wg.stroke();
  }
  const woodTex = new THREE.CanvasTexture(woodCanvas);
  woodTex.wrapS = woodTex.wrapT = THREE.RepeatWrapping;
  woodTex.repeat.set(3.2, 2.4);
  woodTex.colorSpace = THREE.SRGBColorSpace;
  floorTop.map = woodTex;

  const floor = slab(16, 0.42, 12.5, floorEdge, floorEdge, floorTop, floorEdge, floorEdge, floorEdge);
  floor.position.set(0.2, -0.21, 0.3);
  scene.add(floor);

  const contactCanvas = document.createElement("canvas");
  contactCanvas.width = 128;
  contactCanvas.height = 128;
  const cg = contactCanvas.getContext("2d");
  const grd = cg.createRadialGradient(64, 64, 8, 64, 64, 64);
  grd.addColorStop(0, "rgba(50,36,22,0.32)");
  grd.addColorStop(1, "rgba(50,36,22,0)");
  cg.fillStyle = grd;
  cg.fillRect(0, 0, 128, 128);
  const contactTex = new THREE.CanvasTexture(contactCanvas);
  const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false });
  function contact(x, z, sx, sz) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), contactMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.02, z);
    scene.add(mesh);
  }

  function wallPiece(w, h, d, x, y, z, along) {
    const mats = along === "x"
      ? [wallEdge, wallEdge, wallFace, wallFace, wallFace, wallFace]
      : [wallFace, wallFace, wallFace, wallFace, wallEdge, wallEdge];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.position.set(x, y, z);
    scene.add(mesh);
  }

  const BACK = -5.55;
  wallPiece(16, 0.9, 0.22, 0.2, 0.45, BACK, "x");
  wallPiece(16, 1.7, 0.22, 0.2, 3.85, BACK, "x");
  wallPiece(3.4, 2.05, 0.22, -6.3, 2.0, BACK, "x");
  wallPiece(4.6, 2.05, 0.22, 0.2, 2.0, BACK, "x");
  wallPiece(3.4, 2.05, 0.22, 6.7, 2.0, BACK, "x");
  const LEFT = -7.55;
  wallPiece(0.22, 0.9, 12.5, LEFT, 0.45, 0.3, "z");
  wallPiece(0.22, 1.7, 12.5, LEFT, 3.85, 0.3, "z");
  wallPiece(0.22, 2.05, 3.2, LEFT, 2.0, -3.6, "z");
  wallPiece(0.22, 2.05, 2.4, LEFT, 2.0, 0.2, "z");
  wallPiece(0.22, 2.05, 3.4, LEFT, 2.0, 4.2, "z");

  function windowWall(x, y, z, rot, w, h) {
    const frame = new THREE.Group();
    frame.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat));
    const trim = new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.45 });
    [[0, h / 2, w + 0.1, 0.05], [0, -h / 2, w + 0.1, 0.05], [-w / 2, 0, 0.05, h], [w / 2, 0, 0.05, h], [0, 0, w, 0.035]].forEach((p) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(p[2], p[3], 0.05), trim);
      bar.position.set(p[0], p[1], 0.02);
      frame.add(bar);
    });
    frame.position.set(x, y, z);
    frame.rotation.y = rot;
    scene.add(frame);
  }
  windowWall(-4.2, 2.0, BACK + 0.16, 0, 2.5, 1.85);
  windowWall(4.6, 2.0, BACK + 0.16, 0, 2.5, 1.85);
  windowWall(LEFT + 0.16, 2.0, -1.6, Math.PI / 2, 2.2, 1.85);
  windowWall(LEFT + 0.16, 2.0, 2.4, Math.PI / 2, 2.2, 1.85);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0xd7ebf3 });
  const skyBack = new THREE.Mesh(new THREE.PlaneGeometry(16, 4.8), skyMat);
  skyBack.position.set(0.2, 2.4, BACK - 0.2);
  scene.add(skyBack);
  const skySide = new THREE.Mesh(new THREE.PlaneGeometry(12.5, 4.8), skyMat);
  skySide.position.set(LEFT - 0.2, 2.4, 0.3);
  skySide.rotation.y = Math.PI / 2;
  scene.add(skySide);

  const signCanvas = document.createElement("canvas");
  signCanvas.width = 2048;
  signCanvas.height = 320;
  const sg = signCanvas.getContext("2d");
  sg.fillStyle = "#0f766e";
  sg.font = "800 196px DM Sans, sans-serif";
  sg.textAlign = "center";
  sg.textBaseline = "middle";
  sg.fillText("AI4Executives.com", 1024, 168);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const glow = box(8.4, 1.35, 0.06, new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x0f766e, emissiveIntensity: 0.85, roughness: 0.4 }));
  glow.castShadow = false;
  glow.position.set(0.2, 3.85, BACK + 0.14);
  scene.add(glow);
  const plaque = box(7.8, 1.05, 0.08, new THREE.MeshStandardMaterial({ color: 0xfffaf3, emissive: 0xfff3e0, emissiveIntensity: 0.35, roughness: 0.5 }));
  plaque.castShadow = false;
  plaque.position.set(0.2, 3.85, BACK + 0.22);
  scene.add(plaque);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 0.92), new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: new THREE.Color("#0f766e"),
    emissiveMap: signTex,
    emissiveIntensity: 0.85,
    transparent: true,
    roughness: 0.4
  }));
  sign.position.set(0.2, 3.85, BACK + 0.28);
  scene.add(sign);

  function frameArt(x, y, z, rot, color) {
    const g = new THREE.Group();
    g.add(box(0.7, 0.5, 0.04, new THREE.MeshStandardMaterial({ color: 0x2a2622, roughness: 0.5 })));
    const pic = box(0.58, 0.38, 0.02, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    pic.position.z = 0.02;
    g.add(pic);
    g.position.set(x, y, z);
    g.rotation.y = rot;
    scene.add(g);
  }
  frameArt(-2.2, 2.15, BACK + 0.16, 0, 0xc4784a);
  frameArt(2.6, 2.15, BACK + 0.16, 0, 0x3d7a8c);
  frameArt(LEFT + 0.16, 2.15, 4.6, Math.PI / 2, 0xb45309);

  const people = [];
  const pickables = [];
  const tagEntries = [];
  const cache = new Map();
  const furn = {};
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  let selectedId = null;
  let flying = null;
  const forward = new THREE.Vector3(Math.sin(HOME_AZ), 0, Math.cos(HOME_AZ));

  function readyModel(source, scale) {
    const model = clone(source);
    model.scale.setScalar(scale);
    model.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.receiveShadow = true;
      if (node.material) {
        node.material = node.material.clone();
        node.material.roughness = node.material.roughness == null ? 0.7 : node.material.roughness;
      }
    });
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    model.position.x -= (bounds.min.x + bounds.max.x) / 2;
    model.position.z -= (bounds.min.z + bounds.max.z) / 2;
    model.position.y -= bounds.min.y;
    return model;
  }

  function dropProp(file, x, z, yaw, scale, y) {
    const group = new THREE.Group();
    group.add(readyModel(furn[file].scene, scale));
    group.position.set(x, y || 0, z);
    group.rotation.y = yaw;
    scene.add(group);
    return group;
  }

  function workstation(x, z, color) {
    const group = new THREE.Group();
    group.add(readyModel(furn["desk.glb"].scene, 2));
    const panel = box(1.28, 0.34, 0.04, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    panel.position.set(0, 0.34, 0.5);
    group.add(panel);
    const screen = readyModel(furn["computerScreen.glb"].scene, 1.7);
    screen.position.set(0.05, 0.76, -0.18);
    group.add(screen);
    const keys = readyModel(furn["computerKeyboard.glb"].scene, 1.7);
    keys.position.set(0.02, 0.76, 0.16);
    group.add(keys);
    const chair = readyModel(furn["chairDesk.glb"].scene, 1.85);
    chair.position.set(0, 0, -1.08);
    chair.rotation.y = Math.PI;
    group.add(chair);
    group.position.set(x, 0, z);
    group.rotation.y = HOME_AZ;
    scene.add(group);
    contact(x, z, 1.6, 1.5);
  }

  function cameraPose(target, distance, azimuth, polar) {
    const hy = distance * Math.cos(polar);
    const hd = distance * Math.sin(polar);
    return new THREE.Vector3(target.x + hd * Math.sin(azimuth), target.y + hy, target.z + hd * Math.cos(azimuth));
  }

  function lockPolar(polar) {
    controls.minPolarAngle = polar;
    controls.maxPolarAngle = polar;
  }

  function flyTo(target, distance, azimuth, polar) {
    lockPolar(polar);
    flying = {
      t: 0,
      dur: 0.8,
      fromP: camera.position.clone(),
      toP: cameraPose(target, distance, azimuth, polar),
      fromT: controls.target.clone(),
      toT: target.clone()
    };
  }

  function home(instant) {
    const target = new THREE.Vector3(0.3, 1.05, 0.35);
    const dist = container.clientWidth < 800 ? 28 : 23;
    lockPolar(HOME_POLAR);
    const pos = cameraPose(target, dist, HOME_AZ, HOME_POLAR);
    if (instant) {
      camera.position.copy(pos);
      controls.target.copy(target);
      flying = null;
      controls.update();
      return;
    }
    flying = { t: 0, dur: 0.8, fromP: camera.position.clone(), toP: pos, fromT: controls.target.clone(), toT: target };
  }

  function focus(id) {
    const person = people.find((item) => item.id === id);
    if (!person) return;
    selectedId = id;
    const look = person.anchor.clone();
    look.y = 1.0;
    const screenRight = new THREE.Vector3(-Math.cos(HOME_AZ), 0, Math.sin(HOME_AZ));
    const shift = container.clientWidth < 800 ? 0.2 : 0.85;
    look.add(screenRight.multiplyScalar(-shift));
    flyTo(look, container.clientWidth < 800 ? 6.2 : 5.2, HOME_AZ, 1.0);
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
    const items = tagEntries.map((entry) => {
      const v = new THREE.Vector3();
      entry.object.getWorldPosition(v);
      v.project(camera);
      return {
        entry,
        x: (v.x * 0.5 + 0.5) * w,
        y: (-v.y * 0.5 + 0.5) * h,
        behind: v.z < -1 || v.z > 1
      };
    });
    items.sort((a, b) => a.y - b.y);
    const placed = [];
    items.forEach((item) => {
      const focused = item.entry.id === selectedId;
      const rect = item.entry.el.getBoundingClientRect();
      const hw = Math.max(36, rect.width / 2);
      const hh = Math.max(18, rect.height / 2);
      const hits = (shift) => placed.some((other) => Math.abs(other.x - item.x) < other.hw + hw + 8 && Math.abs(other.y - (item.y + shift)) < other.hh + hh + 6);
      let shift = 0;
      if (!item.behind && !focused) {
        let guard = 0;
        while (guard < 8 && hits(shift)) {
          shift -= hh * 2 + 8;
          guard += 1;
        }
      }
      const y = item.y + shift;
      const hit = !focused && !item.behind && hits(shift);
      item.entry.el.style.opacity = item.behind || hit ? "0" : "1";
      item.entry.el.style.marginTop = shift + "px";
      if (!item.behind && (focused || !hit)) placed.push({ x: item.x, y, hw, hh });
    });
  }

  function typePose(model, wave) {
    const poseBone = (name, x, y, z) => {
      const bone = model.getObjectByName(name);
      if (!bone || !bone.userData.sitQuat) return;
      bone.quaternion.copy(bone.userData.sitQuat);
      bone.rotateX(x);
      bone.rotateY(y);
      bone.rotateZ(z);
    };
    poseBone("UpperArmL", 0.12, 0.08, 0.22);
    poseBone("UpperArmR", 0.12, -0.08, -0.22);
    poseBone("LowerArmL", 0.08, 0, -0.18 + wave);
    poseBone("LowerArmR", 0.08, 0, 0.18 - wave);
  }

  const bots = (hooks && hooks.bots) || [];
  const tags = buildNameTags(bots);
  const furnFiles = ["desk.glb", "chairDesk.glb", "computerScreen.glb", "computerKeyboard.glb", "pottedPlant.glb", "plantSmall1.glb", "plantSmall2.glb", "plantSmall3.glb", "bookcaseOpen.glb", "lampRoundFloor.glb", "lampSquareTable.glb", "kitchenCoffeeMachine.glb", "kitchenCabinet.glb", "stoolBar.glb", "rugRectangle.glb", "loungeChair.glb", "tableCoffee.glb", "books.glb", "pillow.glb", "sideTable.glb"];
  const files = [...new Set(bots.map((bot) => MODEL[bot.id]).filter(Boolean))];
  const total = furnFiles.length + files.length;
  let done = 0;
  for (const file of furnFiles) {
    furn[file] = await loader.loadAsync("models/furniture/" + file);
    done += 1;
    if (hooks && hooks.onProgress) hooks.onProgress(done / total);
  }
  for (const file of files) {
    cache.set(file, await loader.loadAsync("models/" + file));
    done += 1;
    if (hooks && hooks.onProgress) hooks.onProgress(done / total);
  }

  function rugAt(x, z, yaw, tint) {
    const rug = readyModel(furn["rugRectangle.glb"].scene, 1.7);
    rug.traverse((node) => { if (node.isMesh && node.material) node.material.color.set(tint); });
    const group = new THREE.Group();
    group.add(rug);
    group.position.set(x, 0.01, z);
    group.rotation.y = yaw;
    scene.add(group);
  }
  rugAt(-0.05, -2.85, HOME_AZ, 0xd7efe9);
  rugAt(3.25, -2.85, HOME_AZ, 0xdce6f8);
  rugAt(-2.45, -0.55, HOME_AZ, 0xf8d5df);
  rugAt(3.3, -0.45, HOME_AZ, 0xf6e2c4);
  rugAt(-3.45, 2.75, HOME_AZ, 0xf8d0e6);
  rugAt(1.55, 3.55, HOME_AZ, 0xe4edc4);
  rugAt(5.15, 2.75, HOME_AZ, 0xd9dde3);
  dropProp("bookcaseOpen.glb", -6.7, -4.3, HOME_AZ + Math.PI / 2, 2.1);
  dropProp("bookcaseOpen.glb", 6.6, -4.2, -HOME_AZ, 2.1);
  dropProp("lampRoundFloor.glb", -6.5, 4.6, 0, 2);
  dropProp("lampRoundFloor.glb", 6.5, -1.2, 0, 2);
  dropProp("pottedPlant.glb", -6.4, -2.2, 0.4, 2.2);
  dropProp("pottedPlant.glb", 6.6, 0.4, 1, 2.2);
  dropProp("plantSmall1.glb", 0.2, -1.6, 0.2, 1.8);
  dropProp("plantSmall2.glb", -1.2, 0.8, 1, 1.8);
  dropProp("plantSmall3.glb", 4.6, 0.7, 0.6, 1.8);
  dropProp("sideTable.glb", 6.3, 4.5, 0.4, 1.8);
  dropProp("books.glb", 6.3, 4.55, 0.2, 1.6, 0.72);
  dropProp("kitchenCabinet.glb", 6.55, -2.7, -HOME_AZ, 2);
  dropProp("kitchenCoffeeMachine.glb", 6.35, -2.35, -0.4, 1.7, 0.9);
  dropProp("stoolBar.glb", 5.7, -2.9, HOME_AZ, 1.8);
  dropProp("stoolBar.glb", 5.7, -2.2, HOME_AZ, 1.8);
  rugAt(5.6, 5.0, 0.2, 0xf3e0c8);
  dropProp("loungeChair.glb", 4.7, 5.05, HOME_AZ + 0.4, 2);
  dropProp("loungeChair.glb", 6.2, 4.85, HOME_AZ - 0.6, 2);
  dropProp("tableCoffee.glb", 5.45, 4.7, 0.3, 1.6);
  dropProp("pillow.glb", 4.7, 5.15, 0.5, 1.5);

  const zoneSeen = {};
  bots.forEach((bot) => {
    const n = zoneSeen[bot.zone] || 0;
    zoneSeen[bot.zone] = n + 1;
    const spots = SEATS[bot.zone] || [[0, 0]];
    const spot = spots[n] || spots[spots.length - 1];
    const person = new THREE.Vector3(spot[0], 0, spot[1]);
    const desk = person.clone().add(forward.clone().multiplyScalar(0.82));
    workstation(desk.x, desk.z, TEAM[bot.zone] || "#94a3b8");
    const gltf = cache.get(MODEL[bot.id]);
    const model = clone(gltf.scene);
    model.scale.setScalar(1);
    model.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
        node.frustumCulled = false;
        node.userData.botId = bot.id;
        pickables.push(node);
      }
    });
    model.position.copy(person);
    model.position.y = -0.22;
    model.rotation.y = HOME_AZ;
    scene.add(model);
    const mixer = new THREE.AnimationMixer(model);
    const sit = gltf.animations.find((clip) => clip.name === "SitDown") || gltf.animations[0];
    if (sit) {
      const action = mixer.clipAction(sit);
      action.play();
      action.time = Math.max(0, sit.duration - 0.02);
      mixer.update(0.05);
      action.paused = true;
    }
    ["Torso", "UpperArmL", "UpperArmR", "LowerArmL", "LowerArmR"].forEach((name) => {
      const bone = model.getObjectByName(name);
      if (bone) bone.userData.sitQuat = bone.quaternion.clone();
    });
    typePose(model, 0);
    const tag = tags[people.length];
    const anchor = document.createElement("div");
    anchor.className = "tag-anchor";
    anchor.append(tag);
    const object = new CSS2DObject(anchor);
    object.center.set(0.5, 1);
    const head = person.clone().add(forward.clone().multiplyScalar(-0.05));
    object.position.set(head.x, 1.72, head.z);
    scene.add(object);
    tag.addEventListener("click", (event) => {
      event.preventDefault();
      focus(bot.id);
      if (hooks && hooks.onSelect) hooks.onSelect(bot.id);
    });
    const pick = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.25, 0.6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    pick.position.set(person.x, 0.85, person.z);
    pick.userData.botId = bot.id;
    pickables.push(pick);
    scene.add(pick);
    tagEntries.push({ id: bot.id, el: tag, object });
    const anchorPoint = person.clone().add(forward.clone().multiplyScalar(0.35));
    anchorPoint.y = 0.9;
    people.push({ id: bot.id, model, mixer, anchor: anchorPoint, phase: people.length });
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
  function tick() {
    requestAnimationFrame(tick);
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
    const reduced = hooks && hooks.reduced;
    people.forEach((person) => {
      person.mixer.update(0);
      const wave = reduced ? 0 : Math.sin(time * 7 + person.phase) * 0.06;
      typePose(person.model, wave);
    });
    declutter();
    renderer.render(scene, camera);
    labels.render(scene, camera);
  }

  resize();
  home(true);
  requestAnimationFrame(tick);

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
    setSelected(id) {
      selectedId = id || null;
      tagEntries.forEach((entry) => entry.el.classList.toggle("is-open", entry.id === selectedId));
    }
  };
}
