import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

const ZOE_ID = "6d6c1ce3-5f74-49ad-9cb2-9d6758316444";

const LAYOUT = {
  Leadership: { title: "Leadership", sign: [-4.2, -8.5], color: "#1e3a5f", desks: [[-1.6, -6.8], [1.2, -6.8]] },
  Tech: { title: "Tech", sign: [-12.2, -8.5], color: "#1a4034", desks: [[-10.2, -6.6]] },
  Support: { title: "Support", sign: [9.2, -8.6], color: "#3a4450", desks: [[8.2, -6.7], [11.0, -6.7]] },
  Content: { title: "Content", sign: [-12.4, -3.8], color: "#6a332c", desks: [[-11.2, -1.9], [-8.4, -1.9], [-5.6, -1.9]] },
  AI4Executives: { title: "AI4 Executives", sign: [6.0, -3.6], color: "#114e4e", desks: [[8.6, -1.4], [11.4, -1.4]] },
  Stella: { title: "Stella", sign: [-12.4, 1.6], color: "#6a4a1c", desks: [[-11.2, 3.6], [-8.4, 3.6], [-5.6, 3.6], [-2.8, 3.6]] },
  Personal: { title: "Personal", sign: [0.4, 1.6], color: "#4a3c32", desks: [[0.6, 3.8], [3.4, 3.8], [6.2, 3.8]] }
};

const HAIR = ["#2a2118", "#4a3428", "#1b1b1b", "#6b4423", "#3a2a24"];

export function canWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch (error) {
    return false;
  }
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d"), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text || "").split(/\s+/);
  let line = "";
  let row = 0;
  for (let i = 0; i < words.length; i++) {
    const next = line ? line + " " + words[i] : words[i];
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line, x, y + row * lineHeight);
      line = words[i];
      row += 1;
      if (row >= maxLines - 1) break;
    } else {
      line = next;
    }
  }
  if (row < maxLines) ctx.fillText(line, x, y + row * lineHeight);
}

export function createOffice(container, hooks) {
  const brand = container.dataset.sign || "AI4Executives.com";
  const reduced = !!(hooks && hooks.reduced);
  const hoverOk = window.matchMedia("(hover: hover)").matches;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#d9c7ae");

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.domElement.className = "gl";
  container.appendChild(renderer.domElement);

  const labels = new CSS2DRenderer();
  labels.domElement.className = "labels";
  container.appendChild(labels.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.enablePan = false;
  controls.autoRotate = !reduced;
  controls.autoRotateSpeed = 0.35;
  controls.minPolarAngle = 0.28;
  controls.maxPolarAngle = Math.PI / 2 - 0.08;
  controls.minDistance = 7;
  controls.maxDistance = 40;
  controls.target.set(-0.4, 1.2, -0.6);

  const hemi = new THREE.HemisphereLight(0xfff6ea, 0xc4b39a, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3df, 1.25);
  sun.position.set(10, 16, 8);
  scene.add(sun);

  const wood = canvasTexture(512, 512, (g) => {
    for (let x = 0; x < 512; x += 64) {
      const n = 168 + ((x / 64) % 3) * 14;
      g.fillStyle = "rgb(" + n + "," + (n - 38) + "," + (n - 78) + ")";
      g.fillRect(x, 0, 62, 512);
      g.fillStyle = "rgba(90,48,18,0.22)";
      g.fillRect(x + 61, 0, 3, 512);
    }
    g.strokeStyle = "rgba(80,42,16,0.2)";
    g.lineWidth = 2;
    for (let y = 40; y < 512; y += 128) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(256, y);
      g.moveTo(256, y + 64);
      g.lineTo(512, y + 64);
      g.stroke();
    }
  });
  wood.wrapS = THREE.RepeatWrapping;
  wood.wrapT = THREE.RepeatWrapping;
  wood.repeat.set(8, 5);

  const sky = canvasTexture(512, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "#7eafd4");
    grd.addColorStop(0.45, "#f3d7ae");
    grd.addColorStop(1, "#e8b07a");
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff4d2";
    g.beginPath();
    g.arc(78, 64, 18, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#3e5162";
    g.beginPath();
    g.moveTo(0, 210);
    const roofs = [198, 176, 188, 160, 184, 150, 172, 166, 190, 158, 180, 194, 170, 186];
    let sx = 0;
    roofs.forEach((roof, i) => {
      const bw = 28 + (i % 4) * 8;
      g.lineTo(sx, roof);
      g.lineTo(sx + bw, roof);
      if (i % 5 === 0) g.lineTo(sx + bw * 0.5, roof - 16);
      sx += bw;
    });
    g.lineTo(w, 230);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.fill();
  });

  function std(color, extra) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.72, metalness: 0.02 }, extra || {}));
  }

  const mats = {
    floor: std("#c9a36a", { map: wood, roughness: 0.84 }),
    wall: std("#f4efe6", { roughness: 0.9 }),
    trim: std("#8d5a32", { roughness: 0.6 }),
    desk: std("#edd9b8", { roughness: 0.55 }),
    leg: std("#f7f4ef", { roughness: 0.4 }),
    frame: std("#1c2430", { roughness: 0.45 }),
    keys: std("#2c3338", { roughness: 0.5 }),
    chair: std("#2a3136", { roughness: 0.7 }),
    mug: std("#f7f1e6", { roughness: 0.4 }),
    pot: std("#b56a3c", { roughness: 0.7 }),
    leaf: std("#3f7d4e", { roughness: 0.8 }),
    leaf2: std("#2f6a45", { roughness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xd5ebe6, transparent: true, opacity: 0.22, roughness: 0.08, metalness: 0.04, depthWrite: false }),
    metal: std("#c5ccd1", { roughness: 0.3, metalness: 0.45 }),
    dark: std("#241c16", { roughness: 0.5 }),
    rug: std("#c46b4a", { roughness: 0.9 }),
    skin: std("#e4b89a", { roughness: 0.65 }),
    shadow: new THREE.MeshBasicMaterial({ color: 0x3a2a1c, transparent: true, opacity: 0.16, depthWrite: false })
  };
  const geo = {
    floor: new THREE.BoxGeometry(32, 0.2, 22),
    leg: new THREE.BoxGeometry(0.05, 0.74, 0.05),
    top: new THREE.BoxGeometry(1.46, 0.06, 0.72),
    mon: new THREE.BoxGeometry(0.64, 0.4, 0.045),
    screen: new THREE.PlaneGeometry(0.54, 0.32),
    neck: new THREE.BoxGeometry(0.06, 0.14, 0.04),
    keys: new THREE.BoxGeometry(0.46, 0.025, 0.16),
    seat: new THREE.BoxGeometry(0.44, 0.07, 0.42),
    back: new THREE.BoxGeometry(0.44, 0.46, 0.06),
    torso: new THREE.BoxGeometry(0.36, 0.36, 0.2),
    head: new THREE.SphereGeometry(0.15, 10, 8),
    arm: new THREE.BoxGeometry(0.08, 0.28, 0.08),
    mug: new THREE.CylinderGeometry(0.055, 0.05, 0.09, 8),
    shadow: new THREE.CircleGeometry(0.55, 14),
    leaf: new THREE.SphereGeometry(0.26, 8, 6),
    pot: new THREE.CylinderGeometry(0.16, 0.12, 0.22, 8)
  };
  geo.shadow.rotateX(-Math.PI / 2);

  const picks = [];
  const records = new Map();
  const animated = [];

  function addShadow(x, z, s) {
    const mesh = new THREE.Mesh(geo.shadow, mats.shadow);
    mesh.position.set(x, 0.11, z);
    mesh.scale.setScalar(s);
    scene.add(mesh);
  }

  function box(w, h, d, material, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }

  function signTexture(text, width, height, ink, paper) {
    return canvasTexture(width, height, (g, w, h) => {
      g.fillStyle = paper;
      g.fillRect(0, 0, w, h);
      g.fillStyle = ink;
      g.font = "700 " + Math.floor(h * 0.42) + "px DM Sans, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, w / 2, h / 2 + 2);
    });
  }

  function screenTexture(text, working) {
    return canvasTexture(256, 144, (g, w, h) => {
      g.fillStyle = working ? "#10281f" : "#1a2330";
      g.fillRect(0, 0, w, h);
      g.fillStyle = working ? "#b6f3c0" : "#d5e4ea";
      g.font = "16px ui-monospace, monospace";
      g.textAlign = "center";
      g.textBaseline = "top";
      wrapText(g, text, w / 2, 28, w - 28, 22, 4);
    });
  }

  function screenMaterial(text, working) {
    const map = screenTexture(text, working);
    return new THREE.MeshStandardMaterial({
      map: map,
      emissive: new THREE.Color(working ? "#8ee0b0" : "#9eb8c4"),
      emissiveMap: map,
      emissiveIntensity: working ? 0.7 : 0.28,
      roughness: 0.4
    });
  }

  function paintScreen(material, text, working) {
    const previous = material.map;
    const map = screenTexture(text, working);
    material.map = map;
    material.emissiveMap = map;
    material.emissive = new THREE.Color(working ? "#8ee0b0" : "#9eb8c4");
    material.emissiveIntensity = working ? 0.7 : 0.28;
    material.needsUpdate = true;
    if (previous) previous.dispose();
  }

  function tagElement(bot, status) {
    const wrap = document.createElement("div");
    const tag = document.createElement("div");
    tag.className = "tag" + (bot.state === "working" && bot.id !== ZOE_ID ? " is-working" : "");
    const name = document.createElement("b");
    name.textContent = bot.name;
    const line = document.createElement("span");
    line.textContent = status;
    tag.append(name, line);
    wrap.append(tag);
    return { wrap: wrap, line: line, tag: tag };
  }

  function shortStatus(status) {
    const text = String(status || "");
    return text.length > 42 ? text.slice(0, 40) + "…" : text;
  }

  function makeDesk(bot, x, z) {
    const status = bot.id === ZOE_ID ? "Private" : bot.status;
    const working = bot.id !== ZOE_ID && bot.state === "working";
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    addShadow(x, z, 1.15);

    const top = new THREE.Mesh(geo.top, mats.desk.clone());
    top.position.y = 0.74;
    group.add(top);
    [[-0.66, -0.3], [0.66, -0.3], [-0.66, 0.3], [0.66, 0.3]].forEach((p) => {
      const leg = new THREE.Mesh(geo.leg, mats.leg);
      leg.position.set(p[0], 0.37, p[1]);
      group.add(leg);
    });

    const monitor = new THREE.Group();
    monitor.position.set(0, 1.02, -0.2);
    monitor.rotation.x = -0.22;
    const bezel = new THREE.Mesh(geo.mon, mats.frame);
    const screenMat = screenMaterial(status, working);
    const screen = new THREE.Mesh(geo.screen, screenMat);
    screen.position.z = 0.03;
    const neck = new THREE.Mesh(geo.neck, mats.frame);
    neck.position.y = -0.26;
    monitor.add(bezel, screen, neck);
    group.add(monitor);

    const keys = new THREE.Mesh(geo.keys, mats.keys);
    keys.position.set(0.02, 0.785, 0.06);
    group.add(keys);
    const mug = new THREE.Mesh(geo.mug, mats.mug);
    mug.position.set(0.5, 0.82, 0.18);
    group.add(mug);

    const seat = new THREE.Mesh(geo.seat, mats.chair);
    seat.position.set(0, 0.46, 0.62);
    const back = new THREE.Mesh(geo.back, mats.chair);
    back.position.set(0, 0.74, 0.8);
    group.add(seat, back);

    const person = new THREE.Group();
    person.position.set(0, 0.52, 0.15);
    person.scale.setScalar(1.55);
    const shirtMap = canvasTexture(128, 128, (g) => {
      g.fillStyle = bot.color || "#57534e";
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = "rgba(255,255,255,0.94)";
      g.font = "700 48px DM Sans, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(bot.initials || "", 64, 66);
    });
    const shirt = std(bot.color || "#57534e", {
      map: shirtMap,
      roughness: 0.5,
      emissive: bot.color || "#57534e",
      emissiveIntensity: 0.28
    });
    const torso = new THREE.Mesh(geo.torso, shirt);
    torso.position.y = 0.26;
    const head = new THREE.Mesh(geo.head, mats.skin);
    head.position.y = 0.56;
    const hairMat = std(HAIR[records.size % HAIR.length], { roughness: 0.7 });
    const hair = new THREE.Mesh(geo.head, hairMat);
    hair.scale.set(1.02, 0.55, 1.02);
    hair.position.y = 0.64;
    const armL = new THREE.Mesh(geo.arm, shirt);
    const armR = new THREE.Mesh(geo.arm, shirt);
    armL.geometry = geo.arm.clone();
    armR.geometry = geo.arm.clone();
    armL.geometry.translate(0, -0.12, 0);
    armR.geometry.translate(0, -0.12, 0);
    armL.position.set(-0.24, 0.32, 0.02);
    armR.position.set(0.24, 0.32, 0.02);
    person.add(torso, head, hair, armL, armR);
    person.rotation.y = 0.35;
    group.add(person);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.9, 1.45), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.layers.set(1);
    hit.position.set(0, 0.9, 0.15);
    hit.userData.botId = bot.id;
    picks.push(hit);
    group.add(hit);

    const tag = tagElement(bot, shortStatus(status));
    const label = new CSS2DObject(tag.wrap);
    label.position.set(0, 2.05, 0.15);
    group.add(label);

    [top, bezel, screen, torso, head].forEach((mesh) => {
      mesh.userData.botId = bot.id;
      picks.push(mesh);
    });

    const record = { bot: bot, top: top, screenMat: screenMat, line: tag.line, tag: tag.tag, label: label, armL: armL, armR: armR, person: person, phase: records.size * 0.7 };
    records.set(bot.id, record);
    animated.push(record);
    scene.add(group);
  }

  function zonePlaque(title, x, z, color) {
    const map = signTexture(title.toUpperCase(), 512, 128, "#f6efe4", color);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.34), std("#ffffff", { map: map, roughness: 0.5, emissive: color, emissiveMap: map, emissiveIntensity: 0.25 }));
    mesh.position.set(x, 0.34, z);
    mesh.rotation.x = -0.2;
    scene.add(mesh);
  }

  function brandSign(text, width, height, x, y, z, rotY, glowAmt) {
    const glowScale = glowAmt || 1;
    const map = signTexture(text, 1024, 180, "#fff6e0", "#140e09");
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshStandardMaterial({
      map: map,
      emissive: new THREE.Color("#ffe0a0"),
      emissiveMap: map,
      emissiveIntensity: 0.95 * glowScale,
      roughness: 0.28
    }));
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(width * (1.05 + 0.12 * glowScale), height * (1.5 + 0.55 * glowScale)), new THREE.MeshBasicMaterial({
      color: 0xffc56a,
      transparent: true,
      opacity: Math.min(0.55, 0.22 * glowScale),
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    glow.position.copy(mesh.position);
    glow.position.z += rotY === 0 ? -0.02 : 0;
    glow.position.x += rotY === 0 ? 0 : -0.02;
    glow.rotation.y = rotY;
    scene.add(glow, mesh);
    return mesh;
  }

  function plant(x, z, scale, hang) {
    const group = new THREE.Group();
    const pot = new THREE.Mesh(geo.pot, mats.pot);
    pot.scale.setScalar(scale);
    pot.position.y = 0.11 * scale;
    const a = new THREE.Mesh(geo.leaf, mats.leaf);
    a.scale.setScalar(scale);
    a.position.y = 0.46 * scale;
    const b = new THREE.Mesh(geo.leaf, mats.leaf2);
    b.scale.setScalar(scale * 0.75);
    b.position.set(0.16 * scale, 0.58 * scale, 0.04 * scale);
    const c = new THREE.Mesh(geo.leaf, mats.leaf);
    c.scale.setScalar(scale * 0.7);
    c.position.set(-0.14 * scale, 0.54 * scale, -0.05 * scale);
    group.add(pot, a, b, c);
    if (hang) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.15, 5), mats.metal);
      cord.position.y = 0.85;
      group.add(cord);
      group.position.set(x, 3.15, z);
    } else {
      group.position.set(x, 0, z);
      addShadow(x, z, 0.45 * scale);
    }
    scene.add(group);
  }

  function planter(x, z, len) {
    box(len, 0.28, 0.42, mats.pot, x, 0.24, z);
    for (let i = 0; i < 3; i++) {
      const leaf = new THREE.Mesh(geo.leaf, i === 1 ? mats.leaf2 : mats.leaf);
      leaf.scale.setScalar(0.7);
      leaf.position.set(x - len / 2 + 0.35 + i * (len / 3), 0.5, z);
      scene.add(leaf);
    }
  }

  function beanbag(x, z, color) {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), std(color, { roughness: 0.86 }));
    mesh.scale.set(1.15, 0.62, 1.05);
    mesh.position.set(x, 0.26, z);
    scene.add(mesh);
    addShadow(x, z, 0.7);
  }

  function pendant(x, z) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 5), mats.metal);
    cord.position.set(x, 3.5, z);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.22, 8), std("#f3e2c4", { roughness: 0.45, emissive: 0xffe2b0, emissiveIntensity: 0.35 }));
    shade.position.set(x, 2.75, z);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff1d2 }));
    bulb.position.set(x, 2.68, z);
    scene.add(cord, shade, bulb);
  }

  function buildShell() {
    const floor = new THREE.Mesh(geo.floor, mats.floor);
    floor.position.y = 0;
    scene.add(floor);

    box(32, 4.5, 0.16, mats.wall, 0, 2.25, -10.92);
    box(0.16, 4.5, 22, mats.wall, -15.92, 2.25, 0);
    box(0.16, 4.5, 22, mats.wall, 15.92, 2.25, 0);
    box(32, 0.12, 0.12, mats.trim, 0, 0.16, -10.8);
    box(0.12, 0.12, 22, mats.trim, -15.8, 0.16, 0);
    box(0.12, 0.12, 22, mats.trim, 15.8, 0.16, 0);
    box(32, 0.16, 0.28, mats.trim, 0, 4.35, -10.7);
    box(0.28, 0.16, 22, mats.trim, -15.7, 4.35, 0);
    box(0.28, 0.16, 22, mats.trim, 15.7, 4.35, 0);

    function windowPane(x, y, z, rotY, w, h) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.06), mats.trim);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: sky }));
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.04), mats.trim);
      frame.position.set(x, y, z);
      pane.position.set(x, y, z + (rotY === 0 ? 0.05 : 0));
      frame.rotation.y = rotY;
      pane.rotation.y = rotY;
      if (rotY !== 0) pane.position.x += rotY > 0 ? -0.05 : 0.05;
      mullion.position.set(x, y, z);
      mullion.rotation.y = rotY;
      scene.add(frame, pane, mullion);
    }
    windowPane(-11.6, 2.35, -10.78, 0, 2.5, 1.55);
    windowPane(11.6, 2.35, -10.78, 0, 2.5, 1.55);
    windowPane(-15.78, 2.45, -6.2, Math.PI / 2, 2.8, 1.7);
    windowPane(-15.78, 2.45, 1.2, Math.PI / 2, 2.8, 1.7);
    windowPane(15.78, 2.45, -6.5, -Math.PI / 2, 2.8, 1.7);
    windowPane(15.78, 2.45, 2.4, -Math.PI / 2, 2.6, 1.7);

    brandSign(brand, 12.8, 1.85, 0, 3.15, -10.68, 0, 1.85);
    brandSign(brand, 3.4, 0.48, 15.7, 3.15, 6.4, -Math.PI / 2);

    const meet = new THREE.Group();
    const gx0 = 6.6;
    const gx1 = 14.5;
    const gz0 = -4.15;
    const gz1 = 1.35;
    function glass(w, h, x, y, z, rot) {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mats.glass);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rot;
      meet.add(mesh);
    }
    glass(gx1 - gx0, 2.3, (gx0 + gx1) / 2, 1.35, gz0, 0);
    glass(gz1 - gz0, 2.3, gx0, 1.35, (gz0 + gz1) / 2, Math.PI / 2);
    glass(gz1 - gz0, 2.3, gx1, 1.35, (gz0 + gz1) / 2, -Math.PI / 2);
    glass(2.4, 2.3, gx0 + 1.3, 1.35, gz1, 0);
    glass(2.2, 2.3, gx1 - 1.2, 1.35, gz1, 0);
    [[gx0, gz0], [gx1, gz0], [gx1, gz1], [gx0, gz1]].forEach((p) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.45, 0.08), mats.metal);
      post.position.set(p[0], 1.22, p[1]);
      meet.add(post);
    });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(gx1 - gx0, 0.06, 0.06), mats.metal);
    rail.position.set((gx0 + gx1) / 2, 2.4, gz0);
    meet.add(rail);
    scene.add(meet);
    const strip = brandSign(brand, 3.2, 0.42, 10.4, 2.25, 1.42, 0);
    strip.scale.set(1, 1, 1);

    box(5.2, 1.02, 0.62, mats.dark, 11.2, 0.61, 6.9);
    box(5.3, 0.08, 0.72, mats.desk, 11.2, 1.14, 6.9);
    const machine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.4), mats.frame);
    machine.position.set(9.2, 1.42, 6.9);
    scene.add(machine);
    const menu = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.95), std("#fffaf3", {
      map: canvasTexture(256, 360, (g, w, h) => {
        g.fillStyle = "#fffaf3";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#6a3b22";
        g.fillRect(0, 0, w, 8);
        g.font = "700 36px DM Sans, sans-serif";
        g.textAlign = "center";
        g.fillText("COFFEE", w / 2, 58);
        g.font = "22px DM Sans, sans-serif";
        g.fillStyle = "#2a2118";
        ["Espresso", "Oat latte", "Americano", "Filter"].forEach((item, i) => g.fillText(item, w / 2, 120 + i * 46));
      }),
      roughness: 0.6
    }));
    menu.position.set(13.2, 1.7, 6.62);
    scene.add(menu);
    [-1.5, 0, 1.5].forEach((dx) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.7, 6), mats.metal);
      pole.position.set(11.2 + dx, 0.45, 5.9);
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10), mats.chair);
      stool.position.set(11.2 + dx, 0.82, 5.9);
      scene.add(pole, stool);
    });
    pendant(11.2, 6.6);
    pendant(12.8, 6.6);

    const rug = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.03, 2.8), mats.rug);
    rug.position.set(-9.2, 0.12, 6.8);
    scene.add(rug);
    beanbag(-10.6, 6.2, "#e07a5f");
    beanbag(-8.4, 6.1, "#e6b325");
    beanbag(-10.3, 7.5, "#2f7d6d");
    beanbag(-7.8, 7.4, "#d4564e");
    const low = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12), mats.desk);
    low.position.set(-9.2, 0.32, 6.8);
    const lowLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8), mats.trim);
    lowLeg.position.set(-9.2, 0.2, 6.8);
    scene.add(low, lowLeg);
    pendant(-9.2, 6.8);

    box(0.4, 2.3, 1.5, mats.trim, -15.55, 1.25, -1.6);
    for (let s = 0; s < 4; s++) {
      box(0.36, 0.04, 1.4, mats.desk, -15.55, 0.45 + s * 0.48, -1.6);
      for (let b = 0; b < 4; b++) {
        const book = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.22), std(["#9a3412", "#1e3a5f", "#1a4034", "#6a332c", "#114e4e"][(s + b) % 5]));
        book.position.set(-15.55, 0.64 + s * 0.48, -2.1 + b * 0.32);
        scene.add(book);
      }
    }
    plant(-15.55, -0.7, 0.45, false);

    const tv = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 1.9), mats.frame);
    tv.position.set(15.7, 2.15, -4.6);
    const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.95), new THREE.MeshBasicMaterial({
      map: canvasTexture(340, 190, (g, w, h) => {
        g.fillStyle = "#14202b";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#f6efe4";
        g.font = "700 22px DM Sans, sans-serif";
        g.fillText("This week", 16, 32);
        ["#e07a5f", "#e6b325", "#3f7d4e", "#7eb6d6"].forEach((color, i) => {
          g.fillStyle = color;
          g.fillRect(24 + i * 76, 150 - (40 + i * 22), 48, 40 + i * 22);
        });
      })
    }));
    tvScreen.position.set(15.64, 2.15, -4.6);
    tvScreen.rotation.y = -Math.PI / 2;
    scene.add(tv, tvScreen);

    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), std("#f7f4ef", {
      map: canvasTexture(300, 180, (g, w, h) => {
        g.fillStyle = "#f7f4ef";
        g.fillRect(0, 0, w, h);
        g.strokeStyle = "#c47a4a";
        g.lineWidth = 3;
        g.strokeRect(8, 8, w - 16, h - 16);
        g.fillStyle = "#1e3a5f";
        g.font = "700 22px DM Sans, sans-serif";
        g.fillText("Standup", 20, 40);
        g.strokeStyle = "#6a332c";
        g.beginPath();
        g.moveTo(24, 70);
        g.lineTo(120, 78);
        g.lineTo(200, 64);
        g.lineTo(270, 90);
        g.stroke();
      }),
      roughness: 0.85
    }));
    board.position.set(-15.7, 2.2, -6.4);
    board.rotation.y = Math.PI / 2;
    scene.add(board);

    [[-6.2, -6.6, 0.95], [-3.6, -3.4, 1.05], [3.4, -6.4, 0.9], [14.2, -5.2, 0.85], [-14, 0.6, 1], [4.6, 6.2, 0.9], [-0.4, 6.6, 0.8], [14.2, 4.6, 1]].forEach((p) => plant(p[0], p[1], p[2], false));
    plant(-4.2, 0.8, 0.5, true);
    plant(3.2, -3.2, 0.48, true);
    plant(2.2, 6.2, 0.46, true);
    planter(-4.2, 1.0, 1.6);
    planter(4.2, 1.2, 1.5);
    planter(-0.2, 6.2, 1.8);
  }

  buildShell();

  let userMoved = false;
  controls.addEventListener("start", () => { userMoved = true; });

  function home() {
    const aspect = camera.aspect || 1;
    const portrait = aspect < 0.9;
    camera.fov = portrait ? 78 : 38;
    camera.updateProjectionMatrix();
    if (portrait) {
      return {
        pos: new THREE.Vector3(0, 34, 14),
        target: new THREE.Vector3(0, 0, 0)
      };
    }
    return {
      pos: new THREE.Vector3(7, 16.6, 22),
      target: new THREE.Vector3(0, 1.45, -2.4)
    };
  }

  let fly = null;
  function goTo(pos, target, dur) {
    fly = {
      t: 0,
      dur: dur,
      fromP: camera.position.clone(),
      toP: pos.clone(),
      fromT: controls.target.clone(),
      toT: target.clone()
    };
  }

  function frameHome(instant) {
    const pose = home();
    if (instant) {
      camera.position.copy(pose.pos);
      controls.target.copy(pose.target);
      fly = null;
      return;
    }
    goTo(pose.pos, pose.target, 0.7);
  }

  function resize() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    labels.setSize(w, h);
    if (!userMoved) frameHome(true);
  }

  const clock = new THREE.Clock();
  let running = true;
  let hovered = null;
  let selectedId = null;
  const occRay = new THREE.Raycaster();
  const occPoint = new THREE.Vector3();
  occRay.layers.set(0);

  function layoutLabels() {
    const w = container.clientWidth || 1;
    const h = container.clientHeight || 1;
    const zoomed = camera.position.distanceTo(controls.target) < 15;
    const items = [];
    records.forEach((rec) => {
      rec.label.getWorldPosition(occPoint);
      const dist = camera.position.distanceTo(occPoint);
      const detail = zoomed || hovered === rec.bot.id || selectedId === rec.bot.id || dist < 9.5;
      rec.tag.classList.toggle("is-detail", detail);
      const scale = THREE.MathUtils.clamp(8 / dist, 0.58, 1.15);
      const dir = occPoint.clone().sub(camera.position);
      const len = dir.length();
      dir.multiplyScalar(1 / len);
      occRay.set(camera.position, dir);
      occRay.far = Math.max(0.1, len - 0.4);
      const own = rec.top.parent;
      const blocked = occRay.intersectObjects(scene.children, true).some((hit) => {
        let node = hit.object;
        while (node) {
          if (node === own) return false;
          node = node.parent;
        }
        return hit.object.visible && hit.distance < len - 0.55;
      });
      const ndc = occPoint.clone().project(camera);
      const offscreen = ndc.z < -1 || ndc.z > 1;
      rec.tag.style.opacity = blocked || offscreen ? "0" : "1";
      items.push({
        rec: rec,
        x: (ndc.x * 0.5 + 0.5) * w,
        y: (-ndc.y * 0.5 + 0.5) * h,
        ox: 0,
        oy: 0,
        scale: scale,
        hidden: blocked || offscreen,
        detail: detail
      });
    });
    const visible = items.filter((item) => !item.hidden);
    for (let pass = 0; pass < 8; pass++) {
      for (let i = 0; i < visible.length; i++) {
        for (let j = i + 1; j < visible.length; j++) {
          const a = visible[i];
          const b = visible[j];
          const aw = (a.detail ? 130 : 86) * a.scale;
          const bw = (b.detail ? 130 : 86) * b.scale;
          const ah = (a.detail ? 46 : 22) * a.scale;
          const bh = (b.detail ? 46 : 22) * b.scale;
          const dx = (b.x + b.ox) - (a.x + a.ox);
          const dy = (b.y + b.oy) - (a.y + a.oy);
          const overlapX = (aw + bw) / 2 - Math.abs(dx);
          const overlapY = (ah + bh) / 2 - Math.abs(dy);
          if (overlapX <= 0 || overlapY <= 0) continue;
          if (overlapY <= overlapX) {
            const push = overlapY / 2 + 1.5;
            if (dy >= 0) { b.oy += push; a.oy -= push; }
            else { b.oy -= push; a.oy += push; }
          } else {
            const push = overlapX / 2 + 1.5;
            if (dx >= 0) { b.ox += push; a.ox -= push; }
            else { b.ox -= push; a.ox += push; }
          }
        }
      }
    }
    items.forEach((item) => {
      item.rec.tag.style.transform = "translate(calc(-50% + " + item.ox.toFixed(1) + "px), calc(-130% + " + item.oy.toFixed(1) + "px)) scale(" + item.scale.toFixed(3) + ")";
    });
  }

  function tick() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    if (!reduced) {
      animated.forEach((rec) => {
        const working = rec.bot.id !== ZOE_ID && rec.bot.state === "working";
        const speed = working ? 8.5 : 1.5;
        const amp = working ? 0.38 : 0.06;
        rec.armL.rotation.x = -1.05 + Math.sin(t * speed + rec.phase) * amp;
        rec.armR.rotation.x = -1.05 + Math.sin(t * speed + rec.phase + 1.3) * amp;
        rec.person.position.y = 0.52 + Math.sin(t * 1.7 + rec.phase) * 0.012;
        rec.person.rotation.y = 0.35 + Math.sin(t * 0.33 + rec.phase) * 0.22;
      });
    }
    if (fly) {
      fly.t += dt;
      const k = Math.min(fly.t / fly.dur, 1);
      const e = k * k * (3 - 2 * k);
      camera.position.lerpVectors(fly.fromP, fly.toP, e);
      controls.target.lerpVectors(fly.fromT, fly.toT, e);
      if (k >= 1) fly = null;
    }
    controls.update();
    if (records.size) layoutLabels();
    renderer.render(scene, camera);
    labels.render(scene, camera);
    requestAnimationFrame(tick);
  }

  function pick(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.layers.enable(1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(picks, false);
    return hits.length ? hits[0].object.userData.botId : null;
  }

  function setHover(id) {
    if (hovered === id) return;
    if (hovered && records.get(hovered)) {
      records.get(hovered).top.material.emissive.setHex(0x000000);
    }
    hovered = id;
    if (id && records.get(id)) {
      records.get(id).top.material.emissive.setHex(0x8a5a32);
      records.get(id).top.material.emissiveIntensity = 0.28;
    }
  }

  let down = null;
  renderer.domElement.addEventListener("pointerdown", (event) => {
    controls.autoRotate = false;
    down = { x: event.clientX, y: event.clientY };
  });
  renderer.domElement.addEventListener("pointerup", (event) => {
    if (!down) return;
    const dx = event.clientX - down.x;
    const dy = event.clientY - down.y;
    down = null;
    if (dx * dx + dy * dy > 36) return;
    const id = pick(event);
    if (!id) return;
    focusBot(id);
    if (hooks && hooks.onSelect) hooks.onSelect(id);
  });
  if (hoverOk) {
    renderer.domElement.addEventListener("pointermove", (event) => {
      if (down) return;
      setHover(pick(event));
    });
  }

  function focusBot(id) {
    selectedId = id;
    const rec = records.get(id);
    if (!rec) return;
    const desk = rec.top.parent;
    const p = new THREE.Vector3();
    desk.getWorldPosition(p);
    const aspect = camera.aspect || 1;
    const back = aspect < 0.85 ? 4.4 : 3.2;
    goTo(new THREE.Vector3(p.x + 1.4, 2.35, p.z + back), new THREE.Vector3(p.x, 1.15, p.z), 0.75);
  }

  function setBots(list) {
    if (!records.size) {
      const byZone = {};
      list.forEach((bot) => {
        (byZone[bot.zone] || (byZone[bot.zone] = [])).push(bot);
      });
      Object.keys(LAYOUT).forEach((zone) => {
        const spec = LAYOUT[zone];
        zonePlaque(spec.title, spec.sign[0], spec.sign[1], spec.color);
        (byZone[zone] || []).forEach((bot, index) => {
          const slot = spec.desks[index];
          if (slot) makeDesk(bot, slot[0], slot[1]);
        });
      });
      resize();
      frameHome(true);
      if (hooks && hooks.onReady) hooks.onReady();
    }
    list.forEach((bot) => {
      const rec = records.get(bot.id);
      if (!rec) return;
      rec.bot = bot;
      const status = bot.id === ZOE_ID ? "Private" : bot.status;
      const working = bot.id !== ZOE_ID && bot.state === "working";
      paintScreen(rec.screenMat, status, working);
      rec.line.textContent = shortStatus(status);
      rec.tag.classList.toggle("is-working", working);
    });
  }

  function onVis() {
    running = document.visibilityState !== "hidden";
    if (running) {
      clock.getDelta();
      requestAnimationFrame(tick);
    }
  }
  document.addEventListener("visibilitychange", onVis);
  resize();
  requestAnimationFrame(tick);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      records.forEach((rec) => {
        const status = rec.bot.id === ZOE_ID ? "Private" : rec.bot.status;
        paintScreen(rec.screenMat, status, rec.bot.id !== ZOE_ID && rec.bot.state === "working");
      });
    });
  }

  return {
    setBots: setBots,
    resize: resize,
    reset: function () { controls.autoRotate = false; frameHome(false); },
    focus: focusBot,
    setActive: function (id) { selectedId = id || null; }
  };
}
