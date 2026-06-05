import "./styles.css";
import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { FilmPass } from "three/addons/postprocessing/FilmPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const canvas = document.querySelector("#game");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.58;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050606);
scene.fog = new THREE.FogExp2(0x050606, 0.013);

const camera = new THREE.PerspectiveCamera(72, 1, 0.04, 85);
camera.rotation.order = "YXZ";

const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.46, 0.46, 0.78);
const filmPass = new FilmPass(0.33, false);
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(filmPass);
composer.addPass(new OutputPass());

const clock = new THREE.Clock();
const raycaster = new THREE.Raycaster();
const keys = new Set();
const pointer = new THREE.Vector2();
const up = new THREE.Vector3(0, 1, 0);
const tmpVecA = new THREE.Vector3();
const tmpVecB = new THREE.Vector3();
let flashlight;
let audio;
const dragLook = {
  active: false,
  touch: false,
  lastX: 0,
  lastY: 0
};
const textureLoader = new THREE.TextureLoader();
const objLoader = new OBJLoader();

const ui = {
  day: document.querySelector("#day"),
  lives: document.querySelector("#lives"),
  inventory: document.querySelector("#inventory"),
  practice: document.querySelector("#practice"),
  room: document.querySelector("#room"),
  threat: document.querySelector("#threat"),
  noiseFill: document.querySelector("#noiseFill"),
  objectiveList: document.querySelector("#objectiveList"),
  storyTitle: document.querySelector("#storyTitle"),
  storyText: document.querySelector("#storyText"),
  storyHint: document.querySelector("#storyHint"),
  prompt: document.querySelector("#prompt"),
  message: document.querySelector("#message"),
  subtitle: document.querySelector("#subtitle"),
  startPanel: document.querySelector("#startPanel"),
  start: document.querySelector("#start"),
  loading: document.querySelector("#loading"),
  endPanel: document.querySelector("#endPanel"),
  endTitle: document.querySelector("#endTitle"),
  endCopy: document.querySelector("#endCopy"),
  playAgain: document.querySelector("#playAgain"),
  restart: document.querySelector("#restart"),
  practiceToggle: document.querySelector("#practiceToggle"),
  journal: document.querySelector("#journal"),
  journalBody: document.querySelector("#journalBody"),
  closeJournal: document.querySelector("#closeJournal"),
  notePanel: document.querySelector("#notePanel"),
  noteTitle: document.querySelector("#noteTitle"),
  noteBody: document.querySelector("#noteBody"),
  closeNote: document.querySelector("#closeNote"),
  hurtFlash: document.querySelector("#hurtFlash"),
  mapRooms: [...document.querySelectorAll(".map-room")]
};

const story = {
  title: "Ashbury House",
  premise:
    "Mira vanished while cataloging Ashbury House. Her last note pointed to the chained exit, the hidden prison, and the boy who knows the last key.",
  notes: [
    {
      id: "mira",
      title: "Mira's Recorder",
      text:
        "The caretaker does not walk the halls. She listens to them. If you must run, run with a destination."
    },
    {
      id: "invoice",
      title: "Repair Invoice",
      text:
        "Front entry: padlock added after the last break-in. Alarm wire routed above the frame. Planks fitted over swollen hinges."
    },
    {
      id: "bedroom",
      title: "Wall Scratches",
      text:
        "Five tally marks. Beneath them: Wake up quieter tomorrow."
    },
    {
      id: "prison",
      title: "Basement Logbook",
      text:
        "The caretaker hid the witness below the kitchen floor. If the child escapes, the master key leaves with him."
    }
  ]
};

const game = {
  day: 1,
  maxDays: 5,
  lives: 3,
  started: false,
  over: false,
  practice: false,
  loaded: false,
  loadingMessage: "Loading imported house and audio...",
  held: null,
  lastNoiseAt: 0,
  noiseLevel: 0,
  promptTarget: null,
  activeNote: null,
  journalOpen: false,
  discoveredNotes: new Set(),
  rescuedBoy: false,
  drawerOpened: false,
  spawnGrace: 0,
  wardenAwake: false,
  obstaclesDone: {
    hammer: false,
    screw: false,
    prisonKey: false,
    masterKey: false
  }
};

const player = {
  pos: new THREE.Vector3(-8.45, 1.65, 4.15),
  yaw: -1.14,
  pitch: 0,
  radius: 0.35,
  hidden: false,
  hideSpot: null,
  room: "Bedroom",
  bob: 0
};

const warden = {
  mesh: null,
  eyes: [],
  pos: new THREE.Vector3(5.9, 1, -4.7),
  yaw: -Math.PI / 2,
  state: "patrol",
  target: new THREE.Vector3(7, 1, 3),
  patrolIndex: 0,
  searchTimer: 0,
  lastKnown: new THREE.Vector3(),
  sawPlayerRecently: 0,
  footstepTimer: 0
};

const rooms = [
  { name: "Bedroom", x: -7, z: 3, w: 6, d: 5 },
  { name: "Main Hall", x: -1, z: 3, w: 6, d: 5 },
  { name: "Kitchen", x: 5, z: 3, w: 6, d: 5 },
  { name: "Basement", x: 0, z: -3.6, w: 7, d: 5 },
  { name: "Passage", x: -3.4, z: -0.8, w: 1.4, d: 5.2 }
];

const patrol = [
  new THREE.Vector3(5.9, 1, -4.7),
  new THREE.Vector3(2.2, 1, -4.4),
  new THREE.Vector3(1.2, 1, -1.6),
  new THREE.Vector3(4.8, 1, 1.4),
  new THREE.Vector3(0, 1, -3.8),
  new THREE.Vector3(-1.5, 1, 2.7)
];

const colliders = [];
const interactables = [];
const animated = [];
const flickerLights = [];
const spiders = [];
const imported = {
  objects: {},
  textures: {},
  audio: {}
};

const REPO_BASE = "/vendor/granny_game/assets";
const ASSET_MANIFEST = {
  models: {
    house: `${REPO_BASE}/models/granny_1_house.obj`,
    granny: `${REPO_BASE}/models/test2.obj`,
    spider: `${REPO_BASE}/models/Spider.obj`,
    key: `${REPO_BASE}/models/key_low.obj`,
    hammer: `${REPO_BASE}/models/hummer.obj`,
    screw: `${REPO_BASE}/models/screw.obj`,
    door: `${REPO_BASE}/models/door.obj`,
    boy: `${REPO_BASE}/models/boy.obj`,
    prison: `${REPO_BASE}/models/prison.obj`
  },
  textures: {
    house: `${REPO_BASE}/textures/granny/house2.png`,
    granny: `${REPO_BASE}/textures/granny-character.png`,
    key: `${REPO_BASE}/textures/KeyRust_A.png`,
    hammer: `${REPO_BASE}/textures/hummer.png`,
    screw: `${REPO_BASE}/textures/screw.png`,
    door: `${REPO_BASE}/textures/door.png`,
    spider: `${REPO_BASE}/textures/spider.png`,
    boy: `${REPO_BASE}/textures/boy.png`,
    prison: `${REPO_BASE}/textures/prison.png`,
    menu: `${REPO_BASE}/textures/menu.png`
  },
  audio: {
    menu: `${REPO_BASE}/audio/menu.mp3`,
    chase: `${REPO_BASE}/audio/chased.mp3`,
    heart: `${REPO_BASE}/audio/heart.mp3`,
    door: `${REPO_BASE}/audio/openDoor.mp3`,
    walk: `${REPO_BASE}/audio/walking-on-a-wooden-floor-14743.mp3`,
    scream: `${REPO_BASE}/audio/scream.mp3`
  }
};

const repoZones = {
  spawn: new THREE.Vector3(-8.45, 1.65, 4.15),
  houseScale: 50,
  housePosition: new THREE.Vector3(50, 0, 20),
  bedroom: new THREE.Vector3(-8.6, 0.35, 4.4),
  drawer: new THREE.Vector3(-5.1, 0.7, 0.9),
  screw: new THREE.Vector3(0.6, 0.45, -5.2),
  key3: new THREE.Vector3(4.8, 0.45, 3.9),
  prisonKey: new THREE.Vector3(3.9, 0.45, -3.7),
  prison: new THREE.Vector3(6.2, 0.7, -4.8),
  boy: new THREE.Vector3(6.1, 0.35, -4.2),
  masterDoor: new THREE.Vector3(7.9, 1.05, -0.1),
  spiderA: new THREE.Vector3(1.7, 0.35, -2.2),
  spiderB: new THREE.Vector3(5.8, 0.35, 1.6)
};

const mats = createMaterials();

function createMaterials() {
  return {
    floor: new THREE.MeshStandardMaterial({ color: 0x3a3024, roughness: 0.95, map: plankTexture() }),
    wall: new THREE.MeshStandardMaterial({ color: 0x6e675a, roughness: 0.96, map: wallpaperTexture() }),
    trim: new THREE.MeshStandardMaterial({ color: 0x1d1c1a, roughness: 0.88 }),
    interact: new THREE.MeshStandardMaterial({
      color: 0x4b8b9b,
      emissive: 0x102f36,
      emissiveIntensity: 0.32,
      roughness: 0.68
    }),
    item: new THREE.MeshStandardMaterial({
      color: 0xe0b75a,
      emissive: 0x221506,
      emissiveIntensity: 0.32,
      roughness: 0.55,
      metalness: 0.2
    }),
    danger: new THREE.MeshStandardMaterial({ color: 0x6f201f, roughness: 0.82 }),
    warden: new THREE.MeshStandardMaterial({ color: 0x2a1616, roughness: 0.94 }),
    skin: new THREE.MeshStandardMaterial({ color: 0xa88d78, roughness: 0.86 }),
    eye: new THREE.MeshStandardMaterial({ color: 0xff4b36, emissive: 0xff240f, emissiveIntensity: 4 }),
    light: new THREE.MeshStandardMaterial({ color: 0xffe6a0, emissive: 0xffb93c, emissiveIntensity: 1.7 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xc8b789, roughness: 0.88 }),
    black: new THREE.MeshStandardMaterial({ color: 0x060606, roughness: 0.9 })
  };
}

function canvasTexture(size, draw) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(c);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function plankTexture() {
  const texture = canvasTexture(256, (ctx, size) => {
    ctx.fillStyle = "#25231f";
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? "#302d27" : "#28251f";
      ctx.fillRect(0, y, size, 30);
      ctx.strokeStyle = "rgba(0,0,0,.42)";
      ctx.beginPath();
      ctx.moveTo(0, y + 31);
      ctx.lineTo(size, y + 31);
      ctx.stroke();
      for (let x = 0; x < size; x += 42) {
        ctx.fillStyle = "rgba(255,255,255,.025)";
        ctx.fillRect((x + y) % size, y + 5, 2, 20);
      }
    }
  });
  texture.repeat.set(1.8, 1.8);
  return texture;
}

function wallpaperTexture() {
  const texture = canvasTexture(256, (ctx, size) => {
    ctx.fillStyle = "#655d50";
    ctx.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 32) {
      ctx.fillStyle = x % 64 === 0 ? "rgba(41,36,32,.16)" : "rgba(225,210,170,.06)";
      ctx.fillRect(x, 0, 13, size);
    }
    for (let i = 0; i < 180; i += 1) {
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`;
      ctx.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 3, 1 + Math.random() * 9);
    }
  });
  texture.repeat.set(1.2, 1.2);
  return texture;
}

function loadTexture(url) {
  return new Promise((resolve, reject) => {
    textureLoader.load(
      url,
      (texture) => {
        texture.flipY = false;
        resolve(texture);
      },
      undefined,
      reject
    );
  });
}

function loadObj(url) {
  return new Promise((resolve, reject) => {
    objLoader.load(url, resolve, undefined, reject);
  });
}

async function loadGameAssets() {
  ui.start.disabled = true;
  ui.loading.textContent = game.loadingMessage;
  const [house, grannyObj, spiderObj, keyObj, hammerObj, screwObj, doorObj, boyObj, prisonObj] = await Promise.all([
    loadObj(ASSET_MANIFEST.models.house),
    loadObj(ASSET_MANIFEST.models.granny),
    loadObj(ASSET_MANIFEST.models.spider),
    loadObj(ASSET_MANIFEST.models.key),
    loadObj(ASSET_MANIFEST.models.hammer),
    loadObj(ASSET_MANIFEST.models.screw),
    loadObj(ASSET_MANIFEST.models.door),
    loadObj(ASSET_MANIFEST.models.boy),
    loadObj(ASSET_MANIFEST.models.prison)
  ]);
  const textures = await Promise.all([
    loadTexture(ASSET_MANIFEST.textures.house),
    loadTexture(ASSET_MANIFEST.textures.granny),
    loadTexture(ASSET_MANIFEST.textures.key),
    loadTexture(ASSET_MANIFEST.textures.hammer),
    loadTexture(ASSET_MANIFEST.textures.screw),
    loadTexture(ASSET_MANIFEST.textures.door),
    loadTexture(ASSET_MANIFEST.textures.spider),
    loadTexture(ASSET_MANIFEST.textures.boy),
    loadTexture(ASSET_MANIFEST.textures.prison),
    loadTexture(ASSET_MANIFEST.textures.menu)
  ]);

  imported.objects = { house, granny: grannyObj, spider: spiderObj, key: keyObj, hammer: hammerObj, screw: screwObj, door: doorObj, boy: boyObj, prison: prisonObj };
  imported.textures = {
    house: textures[0],
    granny: textures[1],
    key: textures[2],
    hammer: textures[3],
    screw: textures[4],
    door: textures[5],
    spider: textures[6],
    boy: textures[7],
    prison: textures[8],
    menu: textures[9]
  };

  Object.entries(ASSET_MANIFEST.audio).forEach(([name, url]) => {
    const clip = new Audio(url);
    clip.preload = "auto";
    imported.audio[name] = clip;
  });

  game.loaded = true;
  ui.start.disabled = false;
  ui.loading.textContent = "Imported assets ready.";
  ui.startPanel.style.backgroundImage = `linear-gradient(180deg, rgba(20, 18, 15, 0.84), rgba(6, 7, 7, 0.9)), url(${ASSET_MANIFEST.textures.menu})`;
  ui.startPanel.style.backgroundSize = "cover";
  ui.startPanel.style.backgroundPosition = "center";
}

function applyMaterial(root, texture, options = {}) {
  root.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
    child.material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: options.roughness ?? 0.85,
      metalness: options.metalness ?? 0.02,
      emissive: options.emissive ?? 0x000000,
      emissiveIntensity: options.emissiveIntensity ?? 0
    });
  });
  return root;
}

function cloneAsset(name, textureName, options = {}) {
  const root = imported.objects[name].clone(true);
  applyMaterial(root, imported.textures[textureName], options);
  root.scale.setScalar(options.scale ?? 1);
  if (options.rotationY) root.rotation.y = options.rotationY;
  if (options.position) root.position.copy(options.position);
  return root;
}

function box(parent, name, pos, scale, mat, solid = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(scale.x, scale.y, scale.z), mat);
  mesh.name = name;
  mesh.position.copy(pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (solid) colliders.push({ mesh });
  return mesh;
}

function cyl(parent, name, pos, radius, height, mat, solid = true, radialSegments = 16) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, radialSegments), mat);
  mesh.name = name;
  mesh.position.copy(pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (solid) colliders.push({ mesh });
  return mesh;
}

function createLevel() {
  box(scene, "foundation slab", new THREE.Vector3(-1, -0.18, 0.2), new THREE.Vector3(19.5, 0.22, 14.4), mats.trim, false);
  box(scene, "continuous house floor", new THREE.Vector3(-1, -0.05, 1.1), new THREE.Vector3(17.5, 0.16, 12.2), mats.floor, false);
  box(scene, "north shell wall", new THREE.Vector3(-1, 1.5, 5.65), new THREE.Vector3(18.1, 3, 0.28), mats.wall);
  box(scene, "south shell wall", new THREE.Vector3(-1, 1.5, -6.05), new THREE.Vector3(18.1, 3, 0.28), mats.wall);
  box(scene, "east shell wall", new THREE.Vector3(8.15, 1.5, -0.2), new THREE.Vector3(0.28, 3, 11.55), mats.wall);
  box(scene, "west shell wall", new THREE.Vector3(-10.15, 1.5, -0.2), new THREE.Vector3(0.28, 3, 11.55), mats.wall);
  addRoom("Bedroom", -7, 3, 6, 5, ["east"]);
  addRoom("Main Hall", -1, 3, 6, 5, ["west", "east", "south"]);
  addRoom("Kitchen", 5, 3, 6, 5, ["west"]);
  addRoom("Basement", 0, -3.6, 7, 5, ["north"]);

  box(scene, "hidden passage", new THREE.Vector3(-3.4, -0.04, -0.8), new THREE.Vector3(1.25, 0.1, 5.2), mats.floor, false);
  const frontDoor = cloneAsset("door", "door", { scale: 12, position: new THREE.Vector3(-1, 1.0, 0.24) });
  frontDoor.rotation.y = Math.PI;
  scene.add(frontDoor);
  box(scene, "front door blocker", new THREE.Vector3(-1, 1.05, 0.4), new THREE.Vector3(2.0, 2.1, 0.16), mats.trim);
  box(scene, "door cracks", new THREE.Vector3(-1, 1.05, 0.27), new THREE.Vector3(0.05, 2.0, 0.05), mats.black, false);
  box(scene, "entry rug", new THREE.Vector3(-1, 0.01, 0.95), new THREE.Vector3(2.15, 0.025, 1.25), mats.danger, false);

  addLock("padlock", new THREE.Vector3(-1.45, 1.45, 0.16), new THREE.Vector3(0.32, 0.55, 0.16), "key", "Padlock Key", "Unlock padlock");
  addLock("planks", new THREE.Vector3(-1, 0.95, 0.1), new THREE.Vector3(1.8, 0.18, 0.16), "hammer", "Hammer", "Remove planks");
  addLock("alarm wires", new THREE.Vector3(-0.2, 1.75, 0.1), new THREE.Vector3(0.55, 0.1, 0.16), "screw", "Screwdriver", "Cut alarm wires");
  addInteractable(box(scene, "escape trigger", new THREE.Vector3(-1, 1.05, -0.05), new THREE.Vector3(1.6, 1.9, 0.08), mats.light, false), "escape", {
    prompt: "Open front door"
  });

  addHideSpot("under the bed", new THREE.Vector3(-8.3, 0.28, 4.5), new THREE.Vector3(-8.3, 1.02, 4.5), new THREE.Vector3(-6.9, 1.65, 4.45), "bed");
  addHideSpot("kitchen cabinet", new THREE.Vector3(7.45, 1.0, 2.1), new THREE.Vector3(7.45, 1.16, 2.1), new THREE.Vector3(6.15, 1.65, 2.1), "cabinet");
  addHideSpot("crate crawlspace", new THREE.Vector3(1.9, 0.45, -4.9), new THREE.Vector3(1.9, 1.0, -4.9), new THREE.Vector3(0.9, 1.65, -4.9), "crate");

  const drawer = cloneAsset("door", "door", { scale: 10, position: repoZones.drawer, rotationY: Math.PI / 2 });
  drawer.name = "drawer";
  scene.add(drawer);
  addInteractable(drawer, "drawer", { prompt: "Smash drawer", reveal: "prisonKey", requires: "Hammer" });

  const prison = cloneAsset("prison", "prison", { scale: 0.014, position: repoZones.prison, rotationY: Math.PI / 2 });
  prison.name = "prison";
  scene.add(prison);
  addInteractable(prison, "prison", { prompt: "Unlock prison", requires: "Prison Key" });

  const masterDoor = cloneAsset("door", "door", { scale: 12, position: repoZones.masterDoor });
  masterDoor.name = "masterDoor";
  scene.add(masterDoor);
  addInteractable(masterDoor, "masterDoor", { prompt: "Use master key", requires: "Master Key" });

  addCreakyBoard(new THREE.Vector3(-1.8, 0.04, 4.6));
  addCreakyBoard(new THREE.Vector3(1.8, 0.04, -3.2));
  addFurniture();
  addInteriorDoors();
  addNotes();
  addSpiders();
}

function addRoom(name, x, z, w, d, openings = []) {
  const group = new THREE.Group();
  group.name = name;
  scene.add(group);
  box(group, `${name} floor`, new THREE.Vector3(x, -0.05, z), new THREE.Vector3(w, 0.1, d), mats.floor, false);
  box(group, `${name} ceiling`, new THREE.Vector3(x, 3.02, z), new THREE.Vector3(w, 0.1, d), mats.trim, false);
  addWall(group, x, z + d / 2, w, 0.25, "north", openings.includes("north"));
  addWall(group, x, z - d / 2, w, 0.25, "south", openings.includes("south"));
  addWall(group, x + w / 2, z, 0.25, d, "east", openings.includes("east"));
  addWall(group, x - w / 2, z, 0.25, d, "west", openings.includes("west"));
}

function addWall(group, x, z, w, d, name, open) {
  if (!open) {
    box(group, `${name} wall`, new THREE.Vector3(x, 1.5, z), new THREE.Vector3(w, 3, d), mats.wall);
    return;
  }
  if (w > d) {
    box(group, `${name} left`, new THREE.Vector3(x - w * 0.37, 1.5, z), new THREE.Vector3(w * 0.26, 3, d), mats.wall);
    box(group, `${name} right`, new THREE.Vector3(x + w * 0.37, 1.5, z), new THREE.Vector3(w * 0.26, 3, d), mats.wall);
    box(group, `${name} lintel`, new THREE.Vector3(x, 2.55, z), new THREE.Vector3(w * 0.48, 0.28, d), mats.trim, false);
    box(group, `${name} jamb left`, new THREE.Vector3(x - w * 0.235, 1.12, z), new THREE.Vector3(0.12, 2.16, d + 0.05), mats.trim, false);
    box(group, `${name} jamb right`, new THREE.Vector3(x + w * 0.235, 1.12, z), new THREE.Vector3(0.12, 2.16, d + 0.05), mats.trim, false);
  } else {
    box(group, `${name} left`, new THREE.Vector3(x, 1.5, z - d * 0.37), new THREE.Vector3(w, 3, d * 0.26), mats.wall);
    box(group, `${name} right`, new THREE.Vector3(x, 1.5, z + d * 0.37), new THREE.Vector3(w, 3, d * 0.26), mats.wall);
    box(group, `${name} lintel`, new THREE.Vector3(x, 2.55, z), new THREE.Vector3(w, 0.28, d * 0.48), mats.trim, false);
    box(group, `${name} jamb left`, new THREE.Vector3(x, 1.12, z - d * 0.235), new THREE.Vector3(w + 0.05, 2.16, 0.12), mats.trim, false);
    box(group, `${name} jamb right`, new THREE.Vector3(x, 1.12, z + d * 0.235), new THREE.Vector3(w + 0.05, 2.16, 0.12), mats.trim, false);
  }
}

function addLock(name, pos, scale, id, item, prompt) {
  addInteractable(box(scene, name, pos, scale, mats.interact), "lock", { id, item, prompt });
}

function addFurniture() {
  const kitchenTable = cloneAsset("door", "door", { scale: 11, position: new THREE.Vector3(5.6, 0.45, 4.4) });
  kitchenTable.rotation.x = Math.PI / 2;
  scene.add(kitchenTable);
  box(scene, "bedroom dresser", new THREE.Vector3(-8.9, 0.7, 4.9), new THREE.Vector3(0.7, 1.4, 0.45), mats.trim);
  box(scene, "bedroom nightstand", new THREE.Vector3(-6.2, 0.34, 4.85), new THREE.Vector3(0.45, 0.68, 0.42), mats.trim);
  box(scene, "hall console", new THREE.Vector3(-1.0, 0.46, 4.9), new THREE.Vector3(1.6, 0.92, 0.38), mats.trim);
  box(scene, "bed shelf", new THREE.Vector3(-8.8, 0.8, 2.0), new THREE.Vector3(0.35, 1.6, 1.8), mats.trim);
  box(scene, "workbench", new THREE.Vector3(1.6, 0.45, -5.5), new THREE.Vector3(2.0, 0.9, 0.65), mats.trim);
  box(scene, "wardrobe", new THREE.Vector3(-5.2, 1.1, 1.0), new THREE.Vector3(1.0, 2.2, 0.6), mats.trim);
  box(scene, "kitchen counter", new THREE.Vector3(6.8, 0.5, 4.8), new THREE.Vector3(1.9, 1.0, 0.65), mats.trim);
  box(scene, "kitchen counter 2", new THREE.Vector3(6.8, 0.5, 1.1), new THREE.Vector3(1.9, 1.0, 0.65), mats.trim);
  box(scene, "basement shelving", new THREE.Vector3(-2.6, 0.85, -5.1), new THREE.Vector3(1.2, 1.7, 0.55), mats.trim);
  box(scene, "stairs shadow", new THREE.Vector3(-1, 0.05, -0.8), new THREE.Vector3(2.2, 0.1, 3.2), mats.floor, false);
  box(scene, "bedroom rug", new THREE.Vector3(-7.2, 0.012, 3.35), new THREE.Vector3(2.2, 0.025, 1.4), mats.danger, false);
  box(scene, "kitchen rug", new THREE.Vector3(5.2, 0.012, 2.4), new THREE.Vector3(1.8, 0.025, 1.0), mats.danger, false);

  for (let i = 0; i < 10; i += 1) {
    box(
      scene,
      "loose crate",
      new THREE.Vector3(-2.7 + Math.random() * 5.4, 0.22, -5.7 + Math.random() * 1.2),
      new THREE.Vector3(0.45 + Math.random() * 0.35, 0.44, 0.45 + Math.random() * 0.35),
      mats.trim
    );
  }

  addPortrait(new THREE.Vector3(-1, 1.65, 5.39), Math.PI);
  addPortrait(new THREE.Vector3(8.08, 1.55, 4.1), -Math.PI / 2);
}

function addInteriorDoors() {
  const bedroomDoor = cloneAsset("door", "door", { scale: 10.5, position: new THREE.Vector3(-4.05, 1.0, 3.0) });
  bedroomDoor.rotation.y = -Math.PI / 2 + 0.9;
  scene.add(bedroomDoor);

  const kitchenDoor = cloneAsset("door", "door", { scale: 10.5, position: new THREE.Vector3(2.05, 1.0, 3.0) });
  kitchenDoor.rotation.y = Math.PI / 2 - 0.7;
  scene.add(kitchenDoor);

  const basementDoor = cloneAsset("door", "door", { scale: 10.5, position: new THREE.Vector3(-1.0, 1.0, 0.55) });
  basementDoor.rotation.y = Math.PI;
  scene.add(basementDoor);
}

function addSpiders() {
  [
    { pos: repoZones.spiderA, dir: 1 },
    { pos: repoZones.spiderB, dir: -1 }
  ].forEach((entry, index) => {
    const spider = cloneAsset("spider", "spider", { scale: 0.0046, position: entry.pos });
    spider.name = `spider-${index}`;
    scene.add(spider);
    spiders.push({ mesh: spider, center: entry.pos.clone(), dir: entry.dir, radius: 0.8, phase: Math.random() * Math.PI * 2 });
  });
}

function addPortrait(pos, rotY) {
  const frame = box(scene, "old portrait frame", pos, new THREE.Vector3(0.8, 1.1, 0.08), mats.trim, false);
  frame.rotation.y = rotY;
  const face = box(scene, "old portrait", pos.clone().add(new THREE.Vector3(0, 0, -0.045).applyAxisAngle(up, rotY)), new THREE.Vector3(0.58, 0.78, 0.04), mats.paper, false);
  face.rotation.y = rotY;
}

function addNotes() {
  const positions = [
    new THREE.Vector3(-8.6, 1.25, 2.15),
    new THREE.Vector3(5.6, 1.05, 4.4),
    new THREE.Vector3(-6.2, 1.15, 5.25),
    new THREE.Vector3(-2.2, 1.05, -5.35)
  ];
  story.notes.forEach((note, index) => {
    const mesh = box(scene, note.title, positions[index], new THREE.Vector3(0.42, 0.04, 0.56), mats.paper, false);
    mesh.rotation.y = index === 1 ? 0.2 : index === 2 ? Math.PI : -0.3;
    addInteractable(mesh, "note", { prompt: `Read ${note.title}`, note });
    animated.push({ mesh, type: "note", baseY: mesh.position.y, phase: Math.random() * 10 });
  });
}

function addHideSpot(name, visualPos, hidePos, exitPos, style) {
  if (style === "bed") {
    box(scene, "bed frame", visualPos.clone(), new THREE.Vector3(2.3, 0.34, 1.7), mats.trim, false);
    box(scene, "mattress", visualPos.clone().add(new THREE.Vector3(0, 0.23, 0)), new THREE.Vector3(2.08, 0.16, 1.5), mats.paper, false);
    box(scene, "headboard", visualPos.clone().add(new THREE.Vector3(-1.01, 0.46, 0)), new THREE.Vector3(0.12, 0.92, 1.62), mats.trim, false);
  } else if (style === "cabinet") {
    box(scene, "cabinet shell", visualPos.clone(), new THREE.Vector3(1.42, 2.02, 0.9), mats.trim, false);
    box(scene, "cabinet left door", visualPos.clone().add(new THREE.Vector3(-0.34, 0, 0.48)), new THREE.Vector3(0.54, 1.82, 0.08), mats.wall, false);
    box(scene, "cabinet right door", visualPos.clone().add(new THREE.Vector3(0.34, 0, 0.48)), new THREE.Vector3(0.54, 1.82, 0.08), mats.wall, false);
  } else if (style === "crate") {
    box(scene, "crate stack left", visualPos.clone().add(new THREE.Vector3(-0.7, 0.18, 0.1)), new THREE.Vector3(0.55, 0.55, 0.55), mats.trim, false);
    box(scene, "crate stack right", visualPos.clone().add(new THREE.Vector3(0.7, 0.18, -0.05)), new THREE.Vector3(0.55, 0.55, 0.55), mats.trim, false);
    box(scene, "crate top", visualPos.clone().add(new THREE.Vector3(0, 0.74, 0)), new THREE.Vector3(1.55, 0.18, 0.95), mats.trim, false);
  }

  const zone = box(scene, name, visualPos, new THREE.Vector3(1.6, 0.8, 1.08), mats.interact, false);
  zone.material = zone.material.clone();
  zone.material.transparent = true;
  zone.material.opacity = 0.08;
  addInteractable(zone, "hide", { prompt: `Hide in ${name}`, hidePos, exitPos, visualPos: visualPos.clone(), name });
}

function addCreakyBoard(pos) {
  const mesh = box(scene, "creaky board", pos, new THREE.Vector3(1.5, 0.04, 1), mats.danger, false);
  mesh.userData.creaky = { cooldown: 0 };
  interactables.push(mesh);
}

function addInteractable(mesh, kind, data = {}) {
  mesh.userData.interactable = { kind, ...data };
  interactables.push(mesh);
  return mesh;
}

function createPickupItemGroup(item, position) {
  const group = new THREE.Group();
  group.name = item.name;
  group.position.copy(position);

  const scale = item.model === "key" ? 0.03 : item.model === "screw" ? 0.05 : 0.00035;
  const visual = cloneAsset(item.model, item.texture, { scale });
  visual.position.set(0, 0, 0);
  group.add(visual);

  const pickupZone = new THREE.Mesh(
    new THREE.SphereGeometry(item.model === "key" ? 0.34 : 0.4, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0x8cb5c8,
      emissive: 0x153742,
      emissiveIntensity: 0.2,
      transparent: true,
      opacity: 0.03,
      roughness: 1
    })
  );
  pickupZone.position.set(0, item.model === "hammer" ? 0.15 : 0.22, 0);
  pickupZone.castShadow = false;
  pickupZone.receiveShadow = false;
  group.add(pickupZone);

  scene.add(group);
  addInteractable(group, "item", { prompt: `Pick up ${item.name}`, item, focusYOffset: 0.18 });
  animated.push({ mesh: group, type: "item", baseY: group.position.y, phase: Math.random() * 10 });
  return group;
}

function spawnItems() {
  const items = [
    { name: "Hammer", type: "hammer", model: "hammer", texture: "hammer", clue: "heavy enough to break a drawer", pos: repoZones.bedroom.clone() },
    { name: "Screwdriver", type: "screw", model: "screw", texture: "screw", clue: "meant for one stubborn lock", pos: repoZones.screw.clone() },
    { name: "Rust Key", type: "key", model: "key", texture: "key", clue: "opens the chained exit", pos: repoZones.key3.clone() },
    { name: "Prison Key", type: "prisonKey", model: "key", texture: "key", clue: "hidden inside the smashed drawer", pos: repoZones.drawer.clone().add(new THREE.Vector3(0, 0.2, 0)) },
    { name: "Master Key", type: "masterKey", model: "key", texture: "key", clue: "the boy leaves it behind", pos: repoZones.boy.clone().add(new THREE.Vector3(0, 0.25, 0)) }
  ];
  items.forEach((item) => {
    const group = createPickupItemGroup(item, item.pos);
    if (item.type === "prisonKey" || item.type === "masterKey") group.visible = false;
  });
}

function createWarden() {
  const group = cloneAsset("granny", "granny", { scale: 0.028 });
  group.rotation.z = Math.PI;
  group.position.copy(warden.pos);
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.05), mats.eye);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.1, 1.8, -0.18);
  eyeR.position.set(0.1, 1.8, -0.18);
  group.add(eyeL, eyeR);
  warden.eyes = [eyeL, eyeR];
  scene.add(group);
  warden.mesh = group;

  const boy = cloneAsset("boy", "boy", { scale: 0.012, position: repoZones.boy });
  boy.name = "boy";
  boy.visible = false;
  scene.add(boy);
  addInteractable(boy, "boy", { prompt: "Take master key" });
}

function setupLights() {
  const moon = new THREE.DirectionalLight(0xc2ceff, 1.08);
  moon.position.set(4, 10, 7);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  scene.add(moon);
  scene.add(new THREE.HemisphereLight(0x52607d, 0x39281a, 1.52));

  const bulbPositions = [
    [-7, 2.85, 3],
    [-1, 2.85, 3],
    [5, 2.85, 3],
    [0, 2.85, -3.6]
  ];
  bulbPositions.forEach((p, index) => {
    const light = new THREE.PointLight(0xe8bb6d, 2.2, 13.5, 1.45);
    light.position.set(...p);
    light.castShadow = index % 2 === 0;
    scene.add(light);
    flickerLights.push({ light, base: light.intensity, phase: Math.random() * 10 });
    box(scene, "bare bulb", new THREE.Vector3(...p), new THREE.Vector3(0.16, 0.16, 0.16), mats.light, false);
  });

  flashlight = new THREE.SpotLight(0xffefc7, 12.5, 28, Math.PI / 4.2, 0.38, 0.9);
  flashlight.position.set(0, -0.08, -0.12);
  flashlight.target.position.set(0, -0.12, -1);
  camera.add(flashlight);
  camera.add(flashlight.target);
  scene.add(camera);
}

function setupDust() {
  const geometry = new THREE.BufferGeometry();
  const points = [];
  for (let i = 0; i < 420; i += 1) {
    points.push(-10 + Math.random() * 20, 0.4 + Math.random() * 2.4, -6.2 + Math.random() * 12.2);
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.PointsMaterial({
    color: 0xd8c28a,
    size: 0.018,
    transparent: true,
    opacity: 0.34,
    depthWrite: false
  });
  const dust = new THREE.Points(geometry, material);
  scene.add(dust);
  animated.push({ mesh: dust, type: "dust", baseY: 0, phase: 0 });
}

function resetGame(full = true) {
  game.day = 1;
  game.lives = 3;
  game.started = ui.startPanel.style.display === "none";
  game.over = false;
  game.held = null;
  game.noiseLevel = 0;
  game.activeNote = null;
  game.drawerOpened = false;
  game.rescuedBoy = false;
  game.spawnGrace = 5.5;
  game.wardenAwake = false;
  game.obstaclesDone = { hammer: false, screw: false, prisonKey: false, masterKey: false };
  player.pos.copy(repoZones.spawn);
  player.yaw = -1.14;
  player.pitch = 0;
  player.hidden = false;
  player.hideSpot = null;
  warden.pos.copy(patrol[0]);
  warden.state = "patrol";
  warden.patrolIndex = 0;
  warden.target.copy(patrol[0]);
  ui.endPanel.hidden = true;
  ui.hurtFlash.classList.remove("active");
  if (full) {
    for (const mesh of [...interactables]) {
      if (mesh.userData.interactable?.kind === "item") {
        scene.remove(mesh);
      }
    }
    for (let i = animated.length - 1; i >= 0; i -= 1) {
      if (animated[i].type === "item") animated.splice(i, 1);
    }
    interactables.splice(0, interactables.length, ...interactables.filter((mesh) => mesh.userData.interactable?.kind !== "item"));
    spawnItems();
  }
  for (const spider of spiders) {
    spider.mesh.position.copy(spider.center);
  }
  for (const mesh of interactables) {
    if (["lock", "item", "prison", "drawer", "boy", "masterDoor"].includes(mesh.userData.interactable?.kind)) {
      mesh.visible = true;
      if (mesh.name === "Prison Key" || mesh.name === "Master Key" || mesh.name === "boy") mesh.visible = false;
    }
  }
  updateHud();
  message("You wake in the bedroom again.");
}

function updateHud() {
  ui.day.textContent = `Day ${game.day}/${game.maxDays}`;
  ui.lives.textContent = `Lives: ${game.lives}`;
  ui.inventory.textContent = `Holding: ${game.held ? game.held.name : "Empty"}`;
  ui.practice.textContent = game.practice ? "Practice Mode" : "";
  ui.practiceToggle.textContent = `Practice: ${game.practice ? "On" : "Off"}`;
  ui.room.textContent = player.hidden ? "Hidden" : player.room;
  ui.threat.textContent = game.practice ? "No Warden" : threatLabel();
  ui.noiseFill.style.transform = `scaleX(${THREE.MathUtils.clamp(game.noiseLevel / 12, 0, 1)})`;
  updateObjectives();
  updateStoryPanel();
  updateMapPanel();
}

function updateObjectives() {
  const rows = [
    ["Find the hammer", game.obstaclesDone.hammer],
    ["Find the screwdriver", game.obstaclesDone.screw],
    ["Reveal the prison key", game.drawerOpened],
    ["Free the boy from the prison", game.obstaclesDone.prisonKey],
    ["Take the master key", game.obstaclesDone.masterKey],
    ["Unlock the master door", game.rescuedBoy && game.obstaclesDone.masterKey]
  ];
  ui.objectiveList.innerHTML = rows
    .map(([label, done]) => `<li class="${done ? "done" : ""}">${done ? "✓" : "•"} ${label}</li>`)
    .join("");
}

function currentStoryBeat() {
  if (!game.wardenAwake) {
    return {
      title: "Wake Quietly",
      text: "Mira's notes say the caretaker sleeps below the house until noise brings her up.",
      hint: "Read the room, find the hammer, and learn the route before you wake her."
    };
  }
  if (!game.obstaclesDone.hammer) {
    return {
      title: "Search The Bedroom Wing",
      text: "The first useful tool was stashed near where Mira woke up.",
      hint: "Clear the bedroom and hall before pushing deeper."
    };
  }
  if (!game.drawerOpened) {
    return {
      title: "Break The Drawer",
      text: "A hidden key is locked inside the hall cabinet near the wardrobe.",
      hint: "Use the hammer, but expect the strike to carry through the house."
    };
  }
  if (!game.obstaclesDone.prisonKey) {
    return {
      title: "Go Below",
      text: "The prison key opens the cage in the basement wing under the kitchen.",
      hint: "Follow the red route to the basement and free the witness."
    };
  }
  if (!game.obstaclesDone.masterKey) {
    return {
      title: "Find The Last Exit",
      text: "The boy leaves behind the only key that matters once the prison is open.",
      hint: "Watch where he stood and take the master key before the Warden circles back."
    };
  }
  return {
    title: "Final Escape",
    text: "You now have the only key that opens the true exit.",
    hint: "Return to the master door and leave before the house closes around you."
  };
}

function updateStoryPanel() {
  const beat = currentStoryBeat();
  ui.storyTitle.textContent = beat.title;
  ui.storyText.textContent = beat.text;
  ui.storyHint.textContent = beat.hint;
}

function updateMapPanel() {
  ui.mapRooms.forEach((node) => {
    const name = node.dataset.room;
    node.classList.toggle("active", !player.hidden && name === player.room);
    node.classList.toggle("route-safe", name === "Bedroom" || name === "Main Hall");
    node.classList.toggle("route-danger", name === "Basement" || name === "Passage");
  });
}

function threatLabel() {
  if (player.hidden) return "Hidden";
  if (!game.wardenAwake) return "Below";
  if (game.spawnGrace > 0) return "Listening";
  if (warden.state === "chase") return "Chasing";
  if (warden.state === "investigate") return "Investigating";
  if (warden.state === "search") return "Searching";
  return "Patrolling";
}

function message(text, subtitle = "") {
  ui.message.textContent = text;
  if (subtitle) ui.subtitle.textContent = subtitle;
  clearTimeout(message.timer);
  message.timer = setTimeout(() => {
    ui.message.textContent = "";
    if (subtitle) ui.subtitle.textContent = "";
  }, 2200);
}

function emitNoise(pos, radius, reason, amount = 4) {
  game.noiseLevel = Math.min(12, game.noiseLevel + amount);
  playSound("noise");
  if (game.practice || game.over) return;
  if (!game.wardenAwake && amount >= 5) {
    game.wardenAwake = true;
    message("A slow step answers from below.", "The caretaker is awake now.");
  }
  if (warden.pos.distanceTo(pos) <= radius) {
    warden.state = "investigate";
    warden.target.copy(pos);
    warden.lastKnown.copy(pos);
    message(reason);
  }
}

function movePlayer(dt) {
  if (!game.started || player.hidden || game.over || game.activeNote || game.journalOpen) return;
  const forward = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
  const strafe = Number(keys.has("KeyD")) - Number(keys.has("KeyA"));
  const crouch = keys.has("KeyC") || keys.has("ControlLeft");
  const running = keys.has("ShiftLeft") && !crouch;
  const speed = crouch ? 1.7 : running ? 5.2 : 3.1;
  const dir = new THREE.Vector3(strafe, 0, -forward);
  if (dir.lengthSq() > 0) {
    dir.normalize().applyAxisAngle(up, player.yaw);
    const next = player.pos.clone().addScaledVector(dir, speed * dt);
    if (!hitsWall(next)) player.pos.copy(next);
    player.bob += dt * speed * (running ? 2.5 : 1.6);
    if (running && performance.now() - game.lastNoiseAt > 650) {
      game.lastNoiseAt = performance.now();
      emitNoise(player.pos, 8.5, "The house carries your footsteps.");
    }
  }
  const bobOffset = dir.lengthSq() > 0 ? Math.sin(player.bob) * 0.025 : 0;
  player.pos.y += ((crouch ? 1.18 : 1.65) + bobOffset - player.pos.y) * Math.min(1, dt * 12);
  game.noiseLevel = Math.max(0, game.noiseLevel - dt * 2.2);
  checkCreaks();
  updateRoom();
}

function hitsWall(next) {
  for (const c of colliders) {
    if (!c.mesh.visible) continue;
    const box3 = new THREE.Box3().setFromObject(c.mesh);
    const closestX = Math.max(box3.min.x, Math.min(next.x, box3.max.x));
    const closestZ = Math.max(box3.min.z, Math.min(next.z, box3.max.z));
    const dx = next.x - closestX;
    const dz = next.z - closestZ;
    if (dx * dx + dz * dz < player.radius * player.radius && next.y < box3.max.y + 0.5) return true;
  }
  return false;
}

function updateRoom() {
  const room = rooms.find((r) => Math.abs(player.pos.x - r.x) <= r.w / 2 && Math.abs(player.pos.z - r.z) <= r.d / 2);
  player.room = room?.name ?? "Service Passage";
}

function checkCreaks() {
  const now = performance.now();
  for (const mesh of interactables) {
    if (!mesh.userData.creaky) continue;
    if (mesh.position.distanceTo(player.pos) < 1.0 && now > mesh.userData.creaky.cooldown) {
      mesh.userData.creaky.cooldown = now + 2200;
      emitNoise(mesh.position, 12, "A floorboard answers under your weight.", 5);
    }
  }
}

function updateCamera() {
  camera.position.copy(player.pos);
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
}

function canLookAround() {
  return game.started && !game.over && !game.activeNote && !game.journalOpen;
}

function applyLookDelta(deltaX, deltaY, sensitivityX = 0.0023, sensitivityY = 0.002) {
  player.yaw -= deltaX * sensitivityX;
  player.pitch -= deltaY * sensitivityY;
  player.pitch = THREE.MathUtils.clamp(player.pitch, -1.25, 1.25);
}

function cameraForward() {
  return new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)).normalize();
}

function interactWorldPosition(mesh) {
  mesh.getWorldPosition(tmpVecA);
  tmpVecA.y += mesh.userData.interactable?.focusYOffset ?? 0;
  return tmpVecA;
}

function nearbyPromptTarget() {
  const forward = cameraForward();
  let best = null;
  let bestScore = Infinity;

  for (const mesh of interactables) {
    if (!mesh.visible || !mesh.userData.interactable) continue;
    const kind = mesh.userData.interactable.kind;
    if (!["item", "note", "boy"].includes(kind)) continue;

    const toTarget = tmpVecB.copy(interactWorldPosition(mesh)).sub(player.pos);
    const planarDistance = Math.hypot(toTarget.x, toTarget.z);
    if (planarDistance > 1.9) continue;

    let facing = 1;
    if (kind !== "item") {
      const lookDir = new THREE.Vector3(toTarget.x, 0, toTarget.z);
      if (lookDir.lengthSq() === 0) continue;
      lookDir.normalize();
      facing = forward.dot(lookDir);
      if (facing < 0.32) continue;
    }

    const score = planarDistance - facing * (kind === "item" ? 0.05 : 0.35);
    if (score < bestScore) {
      bestScore = score;
      best = mesh;
    }
  }

  return best;
}

function updatePrompt() {
  game.promptTarget = null;
  if (!game.started) {
    ui.prompt.textContent = "";
    return;
  }
  if (game.activeNote || game.journalOpen) {
    ui.prompt.textContent = "";
    return;
  }
  if (player.hidden) {
    ui.prompt.textContent = "E - Leave hiding spot";
    return;
  }
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(interactables.filter((m) => m.visible !== false), true);
  const hit = hits.find((h) => h.distance <= 2.65 && findInteractable(h.object));
  if (!hit) {
    const nearby = nearbyPromptTarget();
    if (!nearby) {
      ui.prompt.textContent = "";
      return;
    }
    game.promptTarget = nearby;
    ui.prompt.textContent = `E - ${nearby.userData.interactable.prompt}`;
    return;
  }
  game.promptTarget = findInteractable(hit.object);
  ui.prompt.textContent = `E - ${game.promptTarget.userData.interactable.prompt}`;
}

function findInteractable(object) {
  let current = object;
  while (current) {
    if (current.userData.interactable) return current;
    current = current.parent;
  }
  return null;
}

function interact() {
  if (game.over) return;
  if (game.activeNote) {
    closeNote();
    return;
  }
  if (player.hidden) {
    player.hidden = false;
    player.pos.copy(player.hideSpot.exitPos);
    player.hideSpot = null;
    message("You crawl out.");
    return;
  }
  const target = game.promptTarget ?? nearbyPromptTarget();
  if (!target) return;
  const data = target.userData.interactable;
  if (data.kind === "item") pickUpItem(target, data);
  if (data.kind === "lock") useLock(target, data);
  if (data.kind === "hide") hide(data);
  if (data.kind === "escape") tryEscape();
  if (data.kind === "drawer") openDrawer(target, data);
  if (data.kind === "prison") unlockPrison(target, data);
  if (data.kind === "boy") takeMasterKey(target);
  if (data.kind === "masterDoor") useMasterDoor(target, data);
  if (data.kind === "note") readNote(data.note);
}

function pickUpItem(target, data) {
  if (game.held) {
    message("You can only carry one thing.");
    return;
  }
  game.held = data.item;
  target.visible = false;
  if (data.item.type === "hammer") game.obstaclesDone.hammer = true;
  if (data.item.type === "screw") game.obstaclesDone.screw = true;
  if (data.item.type === "masterKey") game.obstaclesDone.masterKey = true;
  playSound("pickup");
  updateHud();
  message(`Picked up ${data.item.name}`, data.item.clue);
}

function useLock(target, data) {
  const matchingType = data.id === "key" ? "key" : data.id;
  if (!game.held || game.held.type !== matchingType) {
    message(`Needs ${data.item}`);
    playSound("deny");
    return;
  }
  game.held = null;
  target.visible = false;
  target.userData.disabled = true;
  emitNoise(target.position, 9, "Metal complains at the front door.", 6);
  playSound("unlock");
  updateHud();
}

function openDrawer(target, data) {
  if (!game.held || game.held.type !== "hammer") {
    message(`Needs ${data.requires}`);
    playSound("deny");
    return;
  }
  if (game.drawerOpened) return;
  game.obstaclesDone.hammer = true;
  game.drawerOpened = true;
  const prisonKey = interactables.find((mesh) => mesh.name === "Prison Key");
  if (prisonKey) prisonKey.visible = true;
  emitNoise(target.position, 10, "The drawer splinters open.", 6);
  message("The drawer broke. A prison key fell out.");
}

function unlockPrison(target, data) {
  if (!game.held || game.held.type !== "prisonKey") {
    message(`Needs ${data.requires}`);
    playSound("deny");
    return;
  }
  game.obstaclesDone.prisonKey = true;
  game.held = null;
  target.visible = false;
  const boy = interactables.find((mesh) => mesh.name === "boy");
  if (boy) boy.visible = true;
  emitNoise(target.position, 8, "The prison door scrapes open.", 4);
  playSound("unlock");
}

function takeMasterKey(target) {
  game.rescuedBoy = true;
  target.visible = false;
  const masterKey = interactables.find((mesh) => mesh.name === "Master Key");
  if (masterKey) masterKey.visible = true;
  message("The boy slips away. A master key is left behind.");
}

function useMasterDoor(target, data) {
  if (!game.held || game.held.type !== "masterKey") {
    message(`Needs ${data.requires}`);
    playSound("deny");
    return;
  }
  game.obstaclesDone.masterKey = true;
  game.held = null;
  target.visible = false;
  playSound("door");
  end("Escaped", "The master door gives way and the house finally lets you leave.");
}

function hide(data) {
  player.hidden = true;
  player.hideSpot = data;
  player.pos.copy(data.hidePos);
  if (warden.state === "chase" || warden.state === "investigate") {
    warden.state = "search";
    warden.searchTimer = 3.4;
    warden.target.copy(data.visualPos ?? data.exitPos);
    warden.lastKnown.copy(data.visualPos ?? data.exitPos);
  }
  message("You hold your breath.", "Stay still until her footsteps drift away.");
}

function tryEscape() {
  message("The chained front door was never the real ending.");
  playSound("deny");
}

function readNote(note) {
  game.activeNote = note;
  game.discoveredNotes.add(note.id);
  ui.noteTitle.textContent = note.title;
  ui.noteBody.textContent = note.text;
  ui.notePanel.hidden = false;
  updateJournal();
  playSound("paper");
  if (note.id === "prison") {
    message("The basement route is real.", "The prison sits under the kitchen.");
  }
}

function closeNote() {
  game.activeNote = null;
  ui.notePanel.hidden = true;
}

function toggleJournal() {
  game.journalOpen = !game.journalOpen;
  ui.journal.hidden = !game.journalOpen;
  updateJournal();
}

function updateJournal() {
  const found = story.notes.filter((note) => game.discoveredNotes.has(note.id));
  const noteHtml = found.length
    ? found.map((note) => `<article><h3>${note.title}</h3><p>${note.text}</p></article>`).join("")
    : "<p>No notes collected yet. Search shelves, tables, and walls.</p>";
  ui.journalBody.innerHTML = `
    <p>${story.premise}</p>
    <h3>Route</h3>
    <p>Find the hammer, reveal the prison key, free the boy, then use the master key on the real exit.</p>
    <h3>Collected Notes</h3>
    ${noteHtml}
  `;
}

function dropHeld() {
  if (!game.held || game.over || player.hidden) return;
  const item = game.held;
  game.held = null;
  const dropped = {
    ...item,
    model: item.type === "hammer" ? "hammer" : item.type === "screw" ? "screw" : "key",
    texture: item.type === "hammer" ? "hammer" : item.type === "screw" ? "screw" : "key"
  };
  const dropPos = player.pos.clone().add(cameraForward().multiplyScalar(0.9)).add(new THREE.Vector3(0, -1.05, 0));
  const group = createPickupItemGroup(dropped, dropPos);
  emitNoise(group.position, 10, "Something hits the floor.", 5);
  updateHud();
}

function updateWarden(dt) {
  warden.mesh.visible = game.started && !game.practice && game.wardenAwake;
  if (!game.started || game.practice || game.over) return;
  if (!game.wardenAwake) return;
  game.spawnGrace = Math.max(0, game.spawnGrace - dt);
  if (canSeePlayer()) {
    warden.state = "chase";
    warden.sawPlayerRecently = 2.6;
    warden.lastKnown.copy(player.pos);
  } else {
    warden.sawPlayerRecently = Math.max(0, warden.sawPlayerRecently - dt);
  }
  if (warden.pos.distanceTo(player.pos) < 1.15 && !player.hidden) {
    caught();
    return;
  }
  if (warden.state === "patrol") {
    warden.target.copy(patrol[warden.patrolIndex]);
    if (warden.pos.distanceTo(warden.target) < 0.35) warden.patrolIndex = (warden.patrolIndex + 1) % patrol.length;
  } else if (warden.state === "chase") {
    warden.target.copy(player.pos);
    if (warden.sawPlayerRecently <= 0) {
      warden.state = "search";
      warden.searchTimer = 4.2;
      warden.target.copy(warden.lastKnown);
    }
  } else if (warden.state === "investigate" && warden.pos.distanceTo(warden.target) < 0.4) {
    warden.state = "search";
    warden.searchTimer = 4.2;
  } else if (warden.state === "search") {
    warden.searchTimer -= dt;
    if (warden.searchTimer <= 0) warden.state = "patrol";
    if (player.hidden && player.hideSpot) {
      const radius = 0.9;
      const center = player.hideSpot.visualPos ?? player.hideSpot.hidePos;
      const offset = new THREE.Vector3(Math.sin(performance.now() * 0.0014), 0, Math.cos(performance.now() * 0.0014)).multiplyScalar(radius);
      warden.target.copy(center).add(offset);
    }
  }

  const speed = warden.state === "chase" ? 4.25 : 2.25;
  const toTarget = warden.target.clone().sub(warden.pos);
  toTarget.y = 0;
  if (toTarget.lengthSq() > 0.04) {
    toTarget.normalize();
    warden.pos.addScaledVector(toTarget, speed * dt);
    warden.yaw = Math.atan2(toTarget.x, toTarget.z);
    warden.footstepTimer -= dt;
    if (warden.footstepTimer <= 0) {
      warden.footstepTimer = warden.state === "chase" ? 0.32 : 0.55;
      if (warden.pos.distanceTo(player.pos) < 8) playSound("step");
    }
  }
  warden.mesh.position.copy(warden.pos);
  warden.mesh.rotation.y = warden.yaw;
  warden.eyes.forEach((eye) => {
    eye.material.emissiveIntensity = warden.state === "chase" ? 8 : 3.5 + Math.sin(performance.now() * 0.006) * 0.8;
  });
}

function updateSpiders(dt) {
  if (!game.started || game.over) return;
  spiders.forEach((spider, index) => {
    const angle = performance.now() * 0.0012 + spider.phase;
    spider.mesh.position.x = spider.center.x + Math.cos(angle) * spider.radius * spider.dir;
    spider.mesh.position.z = spider.center.z + Math.sin(angle) * 0.4;
    spider.mesh.rotation.y += dt * 0.8;
    if (spider.mesh.position.distanceTo(player.pos) < 0.8 && !game.practice) {
      spider.phase += Math.PI / 2;
      damagePlayer(index === 0 ? "A spider bit you." : "You stepped into a spider nest.");
    }
  });
}

function canSeePlayer() {
  if (player.hidden || game.spawnGrace > 0) return false;
  const distance = warden.pos.distanceTo(player.pos);
  if (distance > 11.5) return false;
  const toPlayer = player.pos.clone().sub(warden.pos);
  toPlayer.y = 0;
  toPlayer.normalize();
  const forward = new THREE.Vector3(Math.sin(warden.yaw), 0, Math.cos(warden.yaw));
  if (forward.dot(toPlayer) < Math.cos(THREE.MathUtils.degToRad(74 / 2))) return false;
  raycaster.set(warden.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), player.pos.clone().sub(warden.pos).normalize());
  const wallHit = raycaster.intersectObjects(colliders.map((c) => c.mesh).filter((m) => m.visible !== false), false)[0];
  return !wallHit || wallHit.distance > distance;
}

function caught() {
  if (game.over) return;
  playSound("caught");
  ui.hurtFlash.classList.remove("active");
  void ui.hurtFlash.offsetWidth;
  ui.hurtFlash.classList.add("active");
  damagePlayer("The Warden caught you.");
}

function damagePlayer(messageText) {
  if (game.over) return;
  game.lives -= 1;
  if (game.lives <= 0) {
    end("Game Over", "The house goes quiet. Your name is scratched beneath the others.");
    return;
  }
  game.day = Math.min(game.maxDays, game.day + 1);
  message(`Day ${game.day}`, messageText);
  player.pos.copy(repoZones.spawn);
  player.hidden = false;
  player.hideSpot = null;
  game.spawnGrace = 5.5;
  warden.pos.copy(patrol[0]);
  warden.state = "patrol";
  warden.patrolIndex = 0;
  updateHud();
}

function end(title, copy) {
  game.over = true;
  ui.endTitle.textContent = title;
  ui.endCopy.textContent = copy;
  ui.endPanel.hidden = false;
  document.exitPointerLock?.();
}

function animateScene(dt) {
  const t = performance.now() * 0.001;
  for (const entry of animated) {
    if (entry.type === "item" || entry.type === "note") {
      entry.mesh.position.y = entry.baseY + Math.sin(t * 2 + entry.phase) * 0.035;
      entry.mesh.rotation.y += dt * 0.45;
    }
    if (entry.type === "dust") {
      entry.mesh.rotation.y += dt * 0.015;
    }
  }
  for (const f of flickerLights) {
    f.light.intensity = f.base + Math.sin(t * 9 + f.phase) * 0.08 + (Math.random() - 0.5) * 0.035;
  }
  const danger = !game.practice ? THREE.MathUtils.clamp(1 - warden.pos.distanceTo(player.pos) / 10, 0, 1) : 0;
  bloomPass.strength = 0.22 + danger * 0.24;
  filmPass.uniforms.intensity.value = 0.18 + danger * 0.16;
}

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  composer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  bloomPass.resolution.set(width, height);
}

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  movePlayer(dt);
  updateWarden(dt);
  updateSpiders(dt);
  animateScene(dt);
  updateCamera();
  updatePrompt();
  updateHud();
  composer.render(dt);
  requestAnimationFrame(animate);
}

async function init() {
  setupLights();
  await loadGameAssets();
  createLevel();
  createWarden();
  setupDust();
  spawnItems();
  updateJournal();
  updateHud();
  resize();
  animate();
}

function createAudio() {
  if (audio) return audio;
  Object.values(imported.audio).forEach((clip) => {
    clip.volume = 0.24;
    clip.preload = "auto";
  });
  imported.audio.menu.loop = true;
  imported.audio.chase.loop = true;
  imported.audio.heart.loop = true;
  imported.audio.menu.play().catch(() => {});
  audio = imported.audio;
  return audio;
}

function playSound(kind) {
  if (!audio) return;
  const key = {
    pickup: "door",
    unlock: "door",
    door: "door",
    deny: "heart",
    caught: "scream",
    step: "walk",
    paper: "door",
    noise: "heart"
  }[kind];
  const clip = audio[key];
  if (!clip) return;
  const instance = clip.cloneNode();
  instance.volume = kind === "step" ? 0.06 : kind === "deny" ? 0.08 : kind === "caught" ? 0.45 : 0.22;
  instance.play().catch(() => {});
}

document.addEventListener("keydown", (event) => {
  keys.add(event.code);
  if (event.code === "KeyE") interact();
  if (event.code === "KeyQ") dropHeld();
  if (event.code === "KeyJ") toggleJournal();
  if (event.code === "Escape") {
    if (game.activeNote) closeNote();
    else if (game.journalOpen) toggleJournal();
  }
  if (event.code === "KeyP") {
    game.practice = !game.practice;
    updateHud();
  }
  if (event.code === "KeyF" && flashlight) {
    flashlight.visible = !flashlight.visible;
  }
});

document.addEventListener("keyup", (event) => keys.delete(event.code));

document.addEventListener("mousemove", (event) => {
  if (!canLookAround()) return;
  if (document.pointerLockElement === canvas) {
    applyLookDelta(event.movementX, event.movementY);
    return;
  }
  if (!dragLook.active || dragLook.touch) return;
  const deltaX = event.clientX - dragLook.lastX;
  const deltaY = event.clientY - dragLook.lastY;
  dragLook.lastX = event.clientX;
  dragLook.lastY = event.clientY;
  applyLookDelta(deltaX, deltaY);
});

canvas.addEventListener("mousedown", (event) => {
  if (!canLookAround()) return;
  dragLook.active = true;
  dragLook.touch = false;
  dragLook.lastX = event.clientX;
  dragLook.lastY = event.clientY;
});

document.addEventListener("mouseup", () => {
  dragLook.active = false;
  dragLook.touch = false;
});

canvas.addEventListener("mouseleave", () => {
  if (document.pointerLockElement !== canvas) dragLook.active = false;
});

canvas.addEventListener(
  "touchstart",
  (event) => {
    if (!canLookAround() || event.touches.length === 0) return;
    const touch = event.touches[0];
    dragLook.active = true;
    dragLook.touch = true;
    dragLook.lastX = touch.clientX;
    dragLook.lastY = touch.clientY;
  },
  { passive: true }
);

canvas.addEventListener(
  "touchmove",
  (event) => {
    if (!canLookAround() || !dragLook.active || !dragLook.touch || event.touches.length === 0) return;
    const touch = event.touches[0];
    const deltaX = touch.clientX - dragLook.lastX;
    const deltaY = touch.clientY - dragLook.lastY;
    dragLook.lastX = touch.clientX;
    dragLook.lastY = touch.clientY;
    applyLookDelta(deltaX, deltaY, 0.0032, 0.0028);
    event.preventDefault();
  },
  { passive: false }
);

canvas.addEventListener("touchend", () => {
  dragLook.active = false;
  dragLook.touch = false;
});

ui.start.addEventListener("click", async () => {
  createAudio();
  game.started = true;
  game.spawnGrace = 5.5;
  game.wardenAwake = false;
  warden.pos.copy(patrol[0]);
  warden.target.copy(patrol[0]);
  warden.state = "patrol";
  document.body.classList.add("is-playing");
  ui.startPanel.style.display = "none";
  imported.audio.menu?.pause();
  message("Find Mira's route through the front door.");
  await tryPointerLock();
});

canvas.addEventListener("click", () => {
  if (!game.over && ui.startPanel.style.display === "none" && !game.activeNote && !game.journalOpen) tryPointerLock();
});

ui.restart.addEventListener("click", () => resetGame(true));
ui.playAgain.addEventListener("click", () => resetGame(true));
ui.practiceToggle.addEventListener("click", () => {
  game.practice = !game.practice;
  updateHud();
});
ui.closeJournal.addEventListener("click", toggleJournal);
ui.closeNote.addEventListener("click", closeNote);

window.addEventListener("resize", resize);
init().catch((error) => {
  console.error(error);
  ui.loading.textContent = "Asset load failed. Check the console and refresh.";
});

window.__survivalHouseDebug = {
  state: () => ({
    day: game.day,
    lives: game.lives,
    loaded: game.loaded,
    held: game.held?.name ?? null,
    practice: game.practice,
    hidden: player.hidden,
    player: player.pos.toArray(),
    yaw: player.yaw,
    pitch: player.pitch,
    warden: warden.pos.toArray(),
    flashlight: flashlight?.visible ?? false,
    room: player.room,
    threat: threatLabel(),
    notes: [...game.discoveredNotes],
    objectives: { ...game.obstaclesDone }
  }),
  teleport: (x, y, z) => {
    player.pos.set(x, y, z);
  },
  lookAt: (x, y, z) => {
    const dx = x - player.pos.x;
    const dz = z - player.pos.z;
    player.yaw = -Math.atan2(dx, dz);
  }
};

async function tryPointerLock() {
  try {
    const result = canvas.requestPointerLock?.();
    if (result && typeof result.catch === "function") await result.catch(() => {});
  } catch {
    // Headless browser automation can reject pointer lock; real browsers still play normally.
  }
}
