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
  Leadership: [[-2.1, -9.4], [2.1, -9.4]],
  Tech: [[6.4, -11.2]],
  Content: [[-14.2, -4.6], [-10.2, -4.6], [-6.2, -4.6]],
  AI4Executives: [[10.6, -5.2], [14.4, -5.2]],
  Stella: [[-14.2, 1.8], [-10.2, 1.8], [-14.2, 6.6], [-10.2, 6.6]],
  Personal: [[-4.4, 9.2], [0.8, 9.2], [6.0, 9.2]],
  Support: [[11.6, 8.8], [16.4, 8.8]]
};

const HOME_AZ = 0.72;
const HOME_POLAR = 1.02;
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
  scene.background = new THREE.Color("#f3efe6");
  scene.fog = new THREE.Fog("#f3efe6", 48, 78);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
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

  scene.add(new THREE.HemisphereLight(0xfff6ea, 0xe7d3b8, 1.15));
  scene.add(new THREE.AmbientLight(0xfff3e4, 0.35));
  const sun = new THREE.DirectionalLight(0xfff1df, 1.05);
  sun.position.set(12, 22, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 70;
  sun.shadow.camera.left = -24;
  sun.shadow.camera.right = 24;
  sun.shadow.camera.top = 24;
  sun.shadow.camera.bottom = -24;
  sun.shadow.bias = -0.00035;
  sun.shadow.radius = 4;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffe6c4, 0.28);
  fill.position.set(-8, 10, 14);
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

  const floor = slab(44, 0.5, 34, floorEdge, floorEdge, floorTop, floorEdge, floorEdge, floorEdge);
  floor.position.set(0, -0.25, 1);
  scene.add(floor);

  const contactCanvas = document.createElement("canvas");
  contactCanvas.width = 128;
  contactCanvas.height = 128;
  const cg = contactCanvas.getContext("2d");
  const grd = cg.createRadialGradient(64, 64, 6, 64, 64, 64);
  grd.addColorStop(0, "rgba(60,42,28,0.38)");
  grd.addColorStop(1, "rgba(60,42,28,0)");
  cg.fillStyle = grd;
  cg.fillRect(0, 0, 128, 128);
  const contactTex = new THREE.CanvasTexture(contactCanvas);
  const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false });
  function contact(x, z, sx, sz) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), contactMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.025, z);
    scene.add(mesh);
  }

  function rug(x, z, w, d, color) {
    const mesh = box(w, 0.025, d, new THREE.MeshStandardMaterial({ color, roughness: 1 }));
    mesh.position.set(x, 0.02, z);
    mesh.castShadow = false;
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

  const BACK = -15.15;
  wallPiece(44, 1.15, 0.42, 0, 0.58, BACK, "x");
  wallPiece(44, 2.15, 0.42, 0, 4.55, BACK, "x");
  wallPiece(8.2, 2.3, 0.42, -17.9, 2.3, BACK, "x");
  wallPiece(8.4, 2.3, 0.42, 0, 2.3, BACK, "x");
  wallPiece(8.2, 2.3, 0.42, 17.9, 2.3, BACK, "x");
  const LEFT = -20.35;
  wallPiece(0.42, 1.15, 34, LEFT, 0.58, 1, "z");
  wallPiece(0.42, 2.15, 34, LEFT, 4.55, 1, "z");
  wallPiece(0.42, 2.3, 8, LEFT, 2.3, -12, "z");
  wallPiece(0.42, 2.3, 6, LEFT, 2.3, -1.5, "z");
  wallPiece(0.42, 2.3, 10, LEFT, 2.3, 12, "z");

  function windowWall(x, y, z, rot, w, h) {
    const frame = new THREE.Group();
    frame.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassMat));
    const trim = new THREE.MeshStandardMaterial({ color: 0x242220, roughness: 0.4 });
    [[0, h / 2, w + 0.14, 0.06], [0, -h / 2, w + 0.14, 0.06], [-w / 2, 0, 0.06, h], [w / 2, 0, 0.06, h], [0, 0, w, 0.045]].forEach((p) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(p[2], p[3], 0.06), trim);
      bar.position.set(p[0], p[1], 0.03);
      frame.add(bar);
    });
    frame.position.set(x, y, z);
    frame.rotation.y = rot;
    scene.add(frame);
  }
  windowWall(-10.2, 2.3, BACK + 0.28, 0, 6.2, 2.15);
  windowWall(10.2, 2.3, BACK + 0.28, 0, 6.2, 2.15);
  windowWall(LEFT + 0.28, 2.3, -6.2, Math.PI / 2, 5.2, 2.15);
  windowWall(LEFT + 0.28, 2.3, 4.2, Math.PI / 2, 5.2, 2.15);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0xd7ebf2 });
  const skyBack = new THREE.Mesh(new THREE.PlaneGeometry(44, 5.8), skyMat);
  skyBack.position.set(0, 2.8, BACK - 0.4);
  scene.add(skyBack);
  const skySide = new THREE.Mesh(new THREE.PlaneGeometry(34, 5.8), skyMat);
  skySide.position.set(LEFT - 0.4, 2.8, 1);
  skySide.rotation.y = Math.PI / 2;
  scene.add(skySide);

  const signCanvas = document.createElement("canvas");
  signCanvas.width = 2048;
  signCanvas.height = 280;
  const sg = signCanvas.getContext("2d");
  sg.clearRect(0, 0, 2048, 280);
  sg.fillStyle = "#0f766e";
  sg.font = "800 188px DM Sans, sans-serif";
  sg.textAlign = "center";
  sg.textBaseline = "middle";
  sg.fillText("AI4Executives.com", 1024, 148);
  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const glow = box(16.4, 2.15, 0.08, new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x0f766e, emissiveIntensity: 0.9, roughness: 0.45 }));
  glow.castShadow = false;
  glow.position.set(-1.2, 5.05, BACK + 0.16);
  scene.add(glow);
  const plaque = box(15.4, 1.7, 0.1, new THREE.MeshStandardMaterial({ color: 0xfffaf3, emissive: 0xfff4e4, emissiveIntensity: 0.4, roughness: 0.5 }));
  plaque.castShadow = false;
  plaque.position.set(-1.2, 5.05, BACK + 0.28);
  scene.add(plaque);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 1.4), new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: new THREE.Color("#0f766e"),
    emissiveMap: signTex,
    emissiveIntensity: 0.9,
    transparent: true,
    roughness: 0.4
  }));
  sign.position.set(-1.2, 5.05, BACK + 0.36);
  scene.add(sign);
  const signLight = new THREE.PointLight(0xfff6e8, 0.7, 10);
  signLight.position.set(0, 4.1, BACK + 2.4);
  scene.add(signLight);

  function plant(x, z, s) {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.12 * s, 0.28 * s, 10), potMat);
    pot.position.y = 0.14 * s;
    pot.castShadow = true;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 10, 8), plantMat);
    leaf.position.y = 0.5 * s;
    leaf.castShadow = true;
    const leaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 8, 6), plantMat);
    leaf2.position.set(0.12 * s, 0.72 * s, 0.04 * s);
    leaf2.castShadow = true;
    g.add(pot, leaf, leaf2);
    g.position.set(x, 0, z);
    contact(x, z, 0.7 * s, 0.7 * s);
    scene.add(g);
  }
  [[-18.2, -12.4, 1.5], [-8.2, -8.2, 1.15], [8.4, -8.4, 1.2], [17.2, -12.2, 1.4],
    [-18.4, -1, 1.25], [-4.6, -1.2, 1.05], [17.4, 1.2, 1.15], [-18.2, 10.4, 1.35],
    [6.8, 2.4, 1], [17.6, 11.6, 1.3], [-7.2, 10.6, 1.1]].forEach((p) => plant(p[0], p[1], p[2]));

  rug(-0.1, -9.4, 8.4, 4.4, 0xe7f3f1);
  rug(6.4, -11.2, 4.2, 3.8, 0xe7eefb);
  rug(-10.2, -4.6, 11.2, 4.2, 0xfde8ee);
  rug(12.5, -5.2, 7.4, 4, 0xf8ead6);
  rug(-12.2, 4.2, 8.6, 8.2, 0xfde4f1);
  rug(0.8, 9.2, 12.4, 4.2, 0xeef3d8);
  rug(14.0, 8.8, 8.2, 4.2, 0xe8eaee);

  function beanbag(x, z, color) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.86 }));
    mesh.scale.set(1.25, 0.7, 1.1);
    mesh.position.set(x, 0.4, z);
    mesh.castShadow = true;
    scene.add(mesh);
    contact(x, z, 1.5, 1.3);
  }
  rug(15.2, 12.4, 6.2, 4.4, 0xf3e6d4);
  beanbag(13.8, 11.8, 0x2f6f4e);
  beanbag(16.2, 12.8, 0x1e3a5f);
  beanbag(15.0, 13.4, 0xe07a3d);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.08, 18), new THREE.MeshStandardMaterial({ color: 0x2a2926, roughness: 0.42 }));
  table.position.set(15.2, 0.36, 12.2);
  table.castShadow = true;
  scene.add(table);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 10), potMat);
  cup.position.set(15.35, 0.45, 12.15);
  scene.add(cup);

  const counterMat = new THREE.MeshStandardMaterial({ color: 0xd7b899, roughness: 0.55 });
  const counter = box(0.7, 0.96, 3.4, counterMat);
  counter.position.set(17.6, 0.48, -7.2);
  scene.add(counter);
  contact(17.6, -7.2, 1.1, 3.6);
  const machine = box(0.42, 0.46, 0.36, legMat);
  machine.position.set(17.55, 1.19, -6.5);
  scene.add(machine);
  const group = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0x6b6258, roughness: 0.4, metalness: 0.35 }));
  group.position.set(17.55, 1.5, -6.5);
  scene.add(group);
  [-8.2, -7.2, -6.2].forEach((z) => {
    const stool = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.62, 8), legMat);
    post.position.y = 0.31;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), chairMat);
    seat.position.y = 0.64;
    stool.add(post, seat);
    stool.position.set(16.85, 0, z);
    scene.add(stool);
  });
  const shelf = box(0.28, 0.08, 2.2, wood);
  shelf.position.set(18.15, 1.85, -7.4);
  scene.add(shelf);
  [-8.1, -7.4, -6.7].forEach((z, i) => {
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.12, 8), new THREE.MeshStandardMaterial({ color: i === 1 ? 0x0f766e : 0xf7f4ef, roughness: 0.5 }));
    mug.position.set(18.1, 2.0, z);
    scene.add(mug);
  });

  function meetingTable() {
    const g = new THREE.Group();
    const top = box(2.6, 0.08, 1.3, wood);
    top.position.y = 0.74;
    [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]].forEach((p) => {
      const leg = box(0.08, 0.74, 0.08, legMat);
      leg.position.set(p[0], 0.37, p[1]);
      g.add(leg);
    });
    g.add(top);
    g.position.set(2.2, 0, -0.4);
    scene.add(g);
    contact(2.2, -0.4, 3.2, 2);
    [[2.2, -1.35, 0], [2.2, 0.55, Math.PI], [-0.4, -0.4, Math.PI / 2], [4.8, -0.4, -Math.PI / 2]].forEach((c) => {
      const chairG = new THREE.Group();
      const seat = box(0.46, 0.06, 0.46, chairMat);
      seat.position.y = 0.46;
      const back = box(0.46, 0.42, 0.05, chairMat);
      back.position.set(0, 0.7, -0.2);
      chairG.add(seat, back);
      chairG.position.set(c[0], 0, c[1]);
      chairG.rotation.y = c[2];
      scene.add(chairG);
    });
  }
  meetingTable();

  const people = [];
  const pickables = [];
  const tagEntries = [];
  const cache = new Map();
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  let selectedId = null;
  let flying = null;
  const forward = new THREE.Vector3(Math.sin(HOME_AZ), 0, Math.cos(HOME_AZ));

  function makeDesk(x, z, color) {
    const g = new THREE.Group();
    const top = box(1.45, 0.07, 0.78, wood);
    top.position.y = 0.74;
    const panel = box(1.45, 0.5, 0.06, new THREE.MeshStandardMaterial({ color, roughness: 0.55 }));
    panel.position.set(0, 0.4, 0.36);
    [[-0.62, -0.3], [0.62, -0.3], [-0.62, 0.3], [0.62, 0.3]].forEach((p) => {
      const leg = box(0.06, 0.74, 0.06, legMat);
      leg.position.set(p[0], 0.37, p[1]);
      g.add(leg);
    });
    const laptop = box(0.42, 0.02, 0.28, legMat);
    laptop.position.set(0, 0.79, -0.02);
    const screen = box(0.42, 0.26, 0.018, new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.35, emissive: 0x12343a, emissiveIntensity: 0.35 }));
    screen.position.set(0, 0.94, -0.12);
    screen.rotation.x = 0.45;
    g.add(top, panel, laptop, screen);
    g.position.set(x, 0, z);
    g.rotation.y = HOME_AZ;
    scene.add(g);
    contact(x, z, 1.7, 1.2);
  }

  function chairAt(x, z) {
    const g = new THREE.Group();
    const seat = box(0.48, 0.06, 0.46, chairMat);
    seat.position.y = 0.46;
    const back = box(0.48, 0.48, 0.05, chairMat);
    back.position.set(0, 0.74, -0.2);
    [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]].forEach((p) => {
      const leg = box(0.045, 0.46, 0.045, legMat);
      leg.position.set(p[0], 0.23, p[1]);
      g.add(leg);
    });
    g.add(seat, back);
    g.position.set(x, 0, z);
    g.rotation.y = HOME_AZ;
    scene.add(g);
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
    const target = new THREE.Vector3(0.2, 1.25, -0.6);
    const dist = container.clientWidth < 800 ? 62 : 52;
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
    const shift = container.clientWidth < 800 ? 0.15 : 2.3;
    look.add(screenRight.multiplyScalar(-shift));
    flyTo(look, container.clientWidth < 800 ? 7.2 : 6.0, HOME_AZ, FOCUS_POLAR);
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
    poseBone("Torso", 0.4, 0, 0);
    poseBone("UpperArmL", 0.55, 0.1, 1.05);
    poseBone("UpperArmR", 0.55, -0.1, -1.05);
    poseBone("LowerArmL", 0.95, -0.15, -0.85 + wave);
    poseBone("LowerArmR", 0.95, 0.15, 0.85 - wave);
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
    const person = new THREE.Vector3(spot[0], 0, spot[1]);
    const desk = person.clone().add(forward.clone().multiplyScalar(0.58));
    const seat = person.clone().add(forward.clone().multiplyScalar(-0.28));
    makeDesk(desk.x, desk.z, TEAM[bot.zone] || "#94a3b8");
    chairAt(seat.x, seat.z);
    const gltf = cache.get(MODEL[bot.id]);
    const model = clone(gltf.scene);
    model.scale.setScalar(0.86);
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
      const wave = reduced ? 0 : Math.sin(time * 8 + person.phase) * 0.1;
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
    setSelected(id) { selectedId = id || null; }
  };
}
