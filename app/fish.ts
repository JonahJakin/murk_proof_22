import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Demo 20 fish tuning. Keep behavior values named and centralized so the
// ambient population can be tuned without rewriting the steering system.
export const FISH_FLEE_SPEED_MULTIPLIER = 2.5;
export const FISH_PLAYER_FEAR_RADIUS = 0.6;
export const FISH_PLAYER_HARD_CLEARANCE = 0.42;
export const FISH_CREATURE_FEAR_RADIUS = 15;
export const FISH_CREATURE_IMMEDIATE_FEAR_RADIUS = 7;
export const FISH_FLOODLIGHT_FEAR_RANGE = 54;
export const FISH_FLOODLIGHT_CENTER_COSINE = 0.91;
export const FISH_FLEE_RELEASE_SECONDS = 3;
export const FISH_WANDER_RADIUS = 12;
export const FISH_WANDER_TIMER_MIN_SECONDS = 4.5;
export const FISH_WANDER_TIMER_MAX_SECONDS = 10.5;
export const FISH_OBSTACLE_CLEARANCE = 0.48;
export const FISH_FLOOR_CLEARANCE = 0.26;
export const FISH_SURFACE_CEILING = -1.25;
export const FISH_WORLD_RADIUS = 104;
export const FISH_FALSE_SCATTER_CHANCE_PER_SECOND = 0.0018;
export const FISH_FALSE_SCATTER_DURATION_SECONDS = 2.4;
export const FISH_NEARBY_SCHOOL_TARGET = 4;
export const FISH_NEARBY_SCHOOL_RADIUS = 14;
export const FISH_HABITAT_STREAM_INNER_RADIUS = 3.5;
export const FISH_HABITAT_STREAM_OUTER_RADIUS = 8.5;
export const FISH_HABITAT_STREAM_RELOCATE_DISTANCE = 34;
export const FISH_HABITAT_STREAM_INTERVAL_SECONDS = 4.5;
export const FISH_HABITAT_STREAM_MIN_FLOOR_Y = -34;
export const MINNOW_SCHOOL_MIN_SIZE = 20;
export const MINNOW_SCHOOL_MAX_SIZE = 50;
export const MINNOW_SCHOOL_COUNT = 24;
export const MINNOW_REGROUP_DELAY_SECONDS = 15;
export const MINNOW_REGROUP_CHANCE = 0.5;
export const MINNOW_SCHOOL_HALF_EXTENTS = new THREE.Vector3(1.25, .6, 1.5);
export const BREAM_GROUP_COUNT = 30;
export const PIKE_GROUP_COUNT = 20;
export const COELACANTH_COUNT = 1;
export const COELACANTH_DEEP_CENTER = new THREE.Vector2(-78, -67);
export const COELACANTH_DEEP_RADIUS = 32;
export const COELACANTH_MAX_Y = -24;

export type FishSpecies = "minnow" | "bream" | "pike" | "coelacanth";

// Keep the supplied live-viewer dimensions as the geometry design values.
// These render multipliers compensate for dense particulate and short murky
// sightlines so the silhouettes remain readable in actual play.
export const FISH_DISPLAY_SCALE: Record<FishSpecies, number> = {
  minnow: 1.85,
  bream: 1.65,
  pike: 1.4,
  coelacanth: 1.18,
};

export interface FishPreset {
  species: FishSpecies;
  length: number;
  depth: number;
  thickness: number;
  peak: number;
  tailTaper: number;
  peduncle: number;
  sides: number;
  tailSize: number;
  tailFork: number;
  dorsal: number;
  amplitude: number;
  animationSpeed: number;
  wave: number;
  normalSpeed: number;
  color: number;
}

// Every model value below comes directly from the supplied live-viewer preset.
export const FISH_PRESETS: Record<FishSpecies, FishPreset> = {
  minnow: {
    species: "minnow", length: .14, depth: .30, thickness: .13, peak: .30,
    tailTaper: 1.10, peduncle: .16, sides: 6, tailSize: .34, tailFork: .45,
    dorsal: .22, amplitude: .28, animationSpeed: 2.60, wave: 3.20,
    normalSpeed: .46, color: 0x89937c,
  },
  bream: {
    species: "bream", length: .26, depth: .58, thickness: .14, peak: .34,
    tailTaper: 1.50, peduncle: .13, sides: 7, tailSize: .30, tailFork: .55,
    dorsal: .44, amplitude: .20, animationSpeed: 2.00, wave: 3.00,
    normalSpeed: .30, color: 0x76806c,
  },
  pike: {
    species: "pike", length: .62, depth: .20, thickness: .15, peak: .44,
    tailTaper: .75, peduncle: .14, sides: 6, tailSize: .26, tailFork: .35,
    dorsal: .16, amplitude: .34, animationSpeed: 1.60, wave: 4.20,
    normalSpeed: .36, color: 0x536b48,
  },
  coelacanth: {
    species: "coelacanth", length: 1.60, depth: .40, thickness: .30, peak: .36,
    tailTaper: 1.00, peduncle: .30, sides: 8, tailSize: .30, tailFork: .05,
    dorsal: .18, amplitude: .14, animationSpeed: 1.00, wave: 2.20,
    normalSpeed: .24, color: 0x33415e,
  },
};

export interface FishObstacle {
  x: number;
  z: number;
  radius: number;
  minY: number;
  maxY: number;
}

export interface FishSystemOptions {
  terrainHeight: (x: number, z: number) => number;
  obstacles: FishObstacle[];
  seed?: number;
}

export interface FishUpdateContext {
  playerPosition: THREE.Vector3;
  floodlightOn: boolean;
  floodlightDirection: THREE.Vector3;
  creaturePosition: THREE.Vector3;
}

export interface FishSystem {
  group: THREE.Group;
  update: (time: number, dt: number, context: FishUpdateContext) => void;
  dispose: () => void;
  debug: {
    nearestPlayerDistance: number;
    nearestSpecies: FishSpecies;
    nearestPosition: THREE.Vector3;
    forwardCandidateCount: number;
    fleeingCount: number;
    longestFleeRemaining: number;
  };
  stats: {
    minnowSchools: number;
    minnowCount: number;
    breamCount: number;
    pikeCount: number;
    coelacanthCount: number;
  };
}

interface AnimatedFishMaterial extends THREE.MeshStandardMaterial {
  userData: {
    fishShader?: { uniforms: { fishTime: { value: number } } };
    [key: string]: unknown;
  };
}

interface FishEntity {
  species: FishSpecies;
  preset: FishPreset;
  instanceIndex: number;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  desired: THREE.Vector3;
  wanderTarget: THREE.Vector3;
  phase: number;
  scale: number;
  nextWanderAt: number;
  fleeUntil: number;
  fleeDirection: THREE.Vector3;
  falseScatterAt: number;
  schoolIndex: number | null;
}

interface MinnowSchool {
  memberIndices: number[];
  center: THREE.Vector3;
  direction: THREE.Vector3;
  disbanded: boolean;
  regroupDecisionMade: boolean;
  willRegroup: boolean;
  regroupAt: number;
  permanentlyScattered: boolean;
  nextTurnAt: number;
}

function mulberry32(seed: number) {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function addSolidColor(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation) {
  const position = geometry.getAttribute("position");
  const shade = new THREE.Color(color);
  const values = new Float32Array(position.count * 3);
  for (let index = 0; index < position.count; index++) {
    values[index * 3] = shade.r;
    values[index * 3 + 1] = shade.g;
    values[index * 3 + 2] = shade.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(values, 3));
  if (!geometry.getAttribute("uv")) {
    geometry.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(position.count * 2), 2));
  }
  return geometry;
}

function nonIndexed(geometry: THREE.BufferGeometry) {
  return geometry.index ? geometry.toNonIndexed() : geometry;
}

function makeTriangle(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, color = 0xb2b7a1) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([
    a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z,
  ], 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2));
  geometry.computeVertexNormals();
  return addSolidColor(geometry, color);
}

function makeBodyGeometry(preset: FishPreset) {
  const positions: number[] = [0, 0, 0];
  const uvs: number[] = [.5, 0];
  const colors: number[] = [1, 1, 1];
  const indices: number[] = [];
  const sections = 14;
  for (let section = 1; section < sections; section++) {
    const t = section / (sections - 1);
    const profile = t <= preset.peak
      ? Math.pow(t / preset.peak, .48)
      : 1 - Math.pow((t - preset.peak) / (1 - preset.peak), preset.tailTaper) * (1 - preset.peduncle);
    const halfThickness = preset.length * preset.thickness * .5 * profile;
    const halfDepth = preset.length * preset.depth * .5 * profile;
    for (let side = 0; side < preset.sides; side++) {
      const angle = side / preset.sides * Math.PI * 2;
      positions.push(Math.cos(angle) * halfThickness, Math.sin(angle) * halfDepth, -t * preset.length);
      uvs.push(side / preset.sides, t);
      colors.push(1, 1, 1);
    }
  }
  for (let side = 0; side < preset.sides; side++) {
    indices.push(0, 1 + side, 1 + (side + 1) % preset.sides);
  }
  for (let section = 1; section < sections - 1; section++) {
    const ringA = 1 + (section - 1) * preset.sides;
    const ringB = ringA + preset.sides;
    for (let side = 0; side < preset.sides; side++) {
      const next = (side + 1) % preset.sides;
      indices.push(ringA + side, ringB + side, ringA + next);
      indices.push(ringA + next, ringB + side, ringB + next);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createFishGeometry(preset: FishPreset) {
  const length = preset.length;
  const depth = length * preset.depth;
  const thickness = length * preset.thickness;
  const tailBase = new THREE.Vector3(0, 0, -length * .96);
  const tailEndZ = -length * (1 + preset.tailSize);
  const geometries: THREE.BufferGeometry[] = [makeBodyGeometry(preset)];

  if (preset.species === "coelacanth") {
    geometries.push(
      makeTriangle(tailBase, new THREE.Vector3(0, depth * .64, tailEndZ), new THREE.Vector3(0, depth * .1, tailEndZ * 1.01)),
      makeTriangle(tailBase, new THREE.Vector3(0, -depth * .64, tailEndZ), new THREE.Vector3(0, -depth * .1, tailEndZ * 1.01)),
      makeTriangle(tailBase, new THREE.Vector3(thickness * .08, 0, tailEndZ * 1.08), new THREE.Vector3(-thickness * .08, 0, tailEndZ * 1.08)),
      makeTriangle(new THREE.Vector3(0, depth * .42, -length * .35), new THREE.Vector3(0, depth * .95, -length * .46), new THREE.Vector3(0, depth * .35, -length * .54)),
      makeTriangle(new THREE.Vector3(0, depth * .32, -length * .68), new THREE.Vector3(0, depth * .72, -length * .76), new THREE.Vector3(0, depth * .25, -length * .84)),
    );
  } else {
    const fork = preset.tailFork;
    geometries.push(
      makeTriangle(tailBase, new THREE.Vector3(0, depth * (.45 + fork * .45), tailEndZ), new THREE.Vector3(0, depth * fork * .08, tailEndZ * .995)),
      makeTriangle(tailBase, new THREE.Vector3(0, -depth * (.45 + fork * .45), tailEndZ), new THREE.Vector3(0, -depth * fork * .08, tailEndZ * .995)),
    );
    const dorsalT = preset.species === "pike" ? .68 : .42;
    geometries.push(makeTriangle(
      new THREE.Vector3(0, depth * .34, -length * (dorsalT - .12)),
      new THREE.Vector3(0, depth * (.45 + preset.dorsal), -length * dorsalT),
      new THREE.Vector3(0, depth * .28, -length * (dorsalT + .17)),
    ));
  }
  geometries.push(
    makeTriangle(
      new THREE.Vector3(0, -depth * .32, -length * .58),
      new THREE.Vector3(0, -depth * .62, -length * .73),
      new THREE.Vector3(0, -depth * .24, -length * .83),
    ),
    makeTriangle(
      new THREE.Vector3(thickness * .38, 0, -length * .31),
      new THREE.Vector3(thickness * 1.05, -depth * .12, -length * .46),
      new THREE.Vector3(thickness * .32, -depth * .08, -length * .52),
    ),
    makeTriangle(
      new THREE.Vector3(-thickness * .38, 0, -length * .31),
      new THREE.Vector3(-thickness * 1.05, -depth * .12, -length * .46),
      new THREE.Vector3(-thickness * .32, -depth * .08, -length * .52),
    ),
  );

  const eyeRadius = Math.max(.004, length * .025);
  for (const side of [-1, 1]) {
    const eye = new THREE.SphereGeometry(eyeRadius, 5, 3);
    eye.translate(side * thickness * .46, depth * .12, -length * .13);
    geometries.push(addSolidColor(eye, 0x050807));
  }

  const prepared = geometries.map((geometry) => nonIndexed(geometry));
  const merged = mergeGeometries(prepared, false);
  if (!merged) throw new Error(`Unable to merge ${preset.species} geometry`);
  merged.computeBoundingSphere();
  prepared.forEach((geometry) => {
    if (!geometries.includes(geometry)) geometry.dispose();
  });
  return merged;
}

const FISH_TEXTURE_FILES: Record<FishSpecies, string> = {
  minnow: "fish-scales-minnow.png",
  bream: "fish-scales-bream.png",
  pike: "fish-scales-pike.png",
  coelacanth: "fish-scales-coelacanth.png",
};

function loadFishSkinTexture(loader: THREE.TextureLoader, species: FishSpecies) {
  const texture = loader.load(
    new URL(`textures/fish/${FISH_TEXTURE_FILES[species]}`, document.baseURI).toString(),
  );
  texture.name = `supplied-${species}-scale-skin`;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  // Show fewer, larger scales on the compact geometry instead of shrinking
  // the supplied 1024px pattern into visual noise.
  texture.repeat.set(.62, .68);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createAnimatedMaterial(texture: THREE.Texture, preset: FishPreset) {
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: texture,
    roughness: .9,
    metalness: 0,
    flatShading: true,
    side: THREE.DoubleSide,
    vertexColors: true,
  }) as AnimatedFishMaterial;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.fishTime = { value: 0 };
    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
       uniform float fishTime;
       attribute float fishPhase;
       attribute float fishFlee;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `vec3 transformed = vec3(position);
       float fishT = clamp(-transformed.z / ${preset.length.toFixed(6)}, 0.0, 1.35);
       float fishMotionSpeed = ${preset.animationSpeed.toFixed(6)} * mix(1.0, ${FISH_FLEE_SPEED_MULTIPLIER.toFixed(6)}, fishFlee);
       transformed.x += sin(fishTime * fishMotionSpeed + fishPhase - fishT * ${preset.wave.toFixed(6)})
         * ${preset.amplitude.toFixed(6)} * ${preset.length.toFixed(6)} * pow(fishT, 1.7);`,
    );
    material.userData.fishShader = { uniforms: { fishTime: shader.uniforms.fishTime } };
  };
  material.customProgramCacheKey = () => `murk-fish-${preset.species}-v1`;
  return material;
}

function randomGroupSize(rand: () => number) {
  const roll = rand();
  if (roll < .72) return 1;
  if (roll < .90) return 2;
  if (roll < .97) return 3;
  if (roll < .995) return 4;
  return 5;
}

export function createFishSystem(options: FishSystemOptions): FishSystem {
  const { terrainHeight, obstacles } = options;
  const rand = mulberry32(options.seed ?? 0x20f15a);
  const group = new THREE.Group();
  group.name = "demo-20-fish-population";
  const textureLoader = new THREE.TextureLoader();
  const textures = new Map<FishSpecies, THREE.Texture>(
    (Object.keys(FISH_PRESETS) as FishSpecies[]).map((species) => [
      species,
      loadFishSkinTexture(textureLoader, species),
    ]),
  );
  const geometries = new Map<FishSpecies, THREE.BufferGeometry>();
  const materials = new Map<FishSpecies, AnimatedFishMaterial>();
  const meshes = new Map<FishSpecies, THREE.InstancedMesh>();
  const entities: FishEntity[] = [];
  const speciesEntities = new Map<FishSpecies, FishEntity[]>();
  const minnowSchools: MinnowSchool[] = [];
  const schoolCenters = [
    [-34, 68], [-52, 67], [-14, 63],
    [-66, 36], [-42, 48], [-19, 31], [9, 27],
    [-56, 10], [-34, 5], [-12, -6], [13, 5],
    [24, -28], [4, -32], [-48, -25], [-26, -50], [-62, -42],
    [-76, 54], [-27, 54], [20, 46], [-70, -4],
    [-40, -12], [-8, -20], [16, -48], [-72, -58],
  ] as const;
  const breamCenters = [
    [-55, 17], [-33, -9], [-17, -32], [7, -10], [21, -45], [-72, 12],
    [18, 44], [-47, 58], [2, -54], [-60, -42], [28, 6],
    [-31, 67], [-49, 66], [-11, 61], [-67, 34], [-38, 45], [-15, 26],
    [7, 22], [-52, 4], [-27, -47],
    [-74, 50], [-26, 54], [13, 36], [-63, 25], [-44, 18],
    [-8, 14], [20, -18], [-66, -27], [-37, -37], [-10, -44],
  ] as const;
  const pikeCenters = [
    [-37, 24], [-64, -14], [-20, -50], [18, 18], [27, -38], [-52, 52], [3, 49], [-69, -42],
    [-35, 66], [-15, 60], [-55, 8], [-31, -5], [9, -29], [-45, -28],
    [-75, 34], [-47, 36], [-24, 20], [-5, 5], [18, -12], [-58, -56],
  ] as const;
  const temp = new THREE.Vector3();

  const safeSpawn = (x: number, z: number, species: FishSpecies) => {
    let candidateX = x;
    let candidateZ = z;
    for (let attempt = 0; attempt < 18; attempt++) {
      const floor = terrainHeight(candidateX, candidateZ);
      const blocked = obstacles.some((obstacle) => (
        Math.hypot(candidateX - obstacle.x, candidateZ - obstacle.z) < obstacle.radius + 1.2
        && floor + 2.5 < obstacle.maxY
      ));
      if (!blocked && Math.hypot(candidateX / 1.04, candidateZ) < FISH_WORLD_RADIUS) {
        let y = floor + 2.6 + rand() * (species === "minnow" ? 5.8 : 3.4);
        if (species === "coelacanth") y = Math.min(COELACANTH_MAX_Y, floor + 5.4);
        return new THREE.Vector3(candidateX, Math.min(FISH_SURFACE_CEILING, y), candidateZ);
      }
      candidateX = x + (rand() - .5) * 12;
      candidateZ = z + (rand() - .5) * 12;
    }
    const floor = terrainHeight(x, z);
    return new THREE.Vector3(x, Math.min(FISH_SURFACE_CEILING, floor + 3.2), z);
  };

  const addEntity = (species: FishSpecies, position: THREE.Vector3, schoolIndex: number | null) => {
    const preset = FISH_PRESETS[species];
    const list = speciesEntities.get(species) ?? [];
    speciesEntities.set(species, list);
    const angle = rand() * Math.PI * 2;
    const entity: FishEntity = {
      species,
      preset,
      instanceIndex: list.length,
      position,
      velocity: new THREE.Vector3(Math.sin(angle), (rand() - .5) * .08, Math.cos(angle)).multiplyScalar(preset.normalSpeed),
      desired: new THREE.Vector3(),
      wanderTarget: position.clone(),
      phase: rand() * Math.PI * 2,
      scale: FISH_DISPLAY_SCALE[species] * (.9 + rand() * .2),
      nextWanderAt: rand() * 3,
      fleeUntil: 0,
      fleeDirection: new THREE.Vector3(),
      falseScatterAt: 9 + rand() * 55,
      schoolIndex,
    };
    list.push(entity);
    entities.push(entity);
    return entities.length - 1;
  };

  schoolCenters.slice(0, MINNOW_SCHOOL_COUNT).forEach(([x, z], schoolIndex) => {
    const center = safeSpawn(x, z, "minnow");
    const count = MINNOW_SCHOOL_MIN_SIZE + Math.floor(rand() * (MINNOW_SCHOOL_MAX_SIZE - MINNOW_SCHOOL_MIN_SIZE + 1));
    const members: number[] = [];
    for (let index = 0; index < count; index++) {
      const radius = Math.cbrt(rand());
      const angle = rand() * Math.PI * 2;
      const position = center.clone().add(new THREE.Vector3(
        Math.cos(angle) * MINNOW_SCHOOL_HALF_EXTENTS.x * radius,
        (rand() - .5) * MINNOW_SCHOOL_HALF_EXTENTS.y * 2,
        Math.sin(angle) * MINNOW_SCHOOL_HALF_EXTENTS.z * radius,
      ));
      members.push(addEntity("minnow", position, schoolIndex));
    }
    const heading = rand() * Math.PI * 2;
    minnowSchools.push({
      memberIndices: members,
      center,
      direction: new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading)),
      disbanded: false,
      regroupDecisionMade: false,
      willRegroup: false,
      regroupAt: 0,
      permanentlyScattered: false,
      nextTurnAt: 4 + rand() * 7 + schoolIndex * .3,
    });
  });

  breamCenters.slice(0, BREAM_GROUP_COUNT).forEach(([x, z]) => {
    const count = randomGroupSize(rand);
    const center = safeSpawn(x, z, "bream");
    for (let index = 0; index < count; index++) {
      addEntity("bream", center.clone().add(new THREE.Vector3((rand() - .5) * 2.2, (rand() - .5) * .6, (rand() - .5) * 2.2)), null);
    }
  });
  pikeCenters.slice(0, PIKE_GROUP_COUNT).forEach(([x, z]) => {
    const count = randomGroupSize(rand);
    const center = safeSpawn(x, z, "pike");
    for (let index = 0; index < count; index++) {
      addEntity("pike", center.clone().add(new THREE.Vector3((rand() - .5) * 2.8, (rand() - .5) * .5, (rand() - .5) * 2.8)), null);
    }
  });
  addEntity("coelacanth", safeSpawn(COELACANTH_DEEP_CENTER.x + 5, COELACANTH_DEEP_CENTER.y + 4, "coelacanth"), null);

  for (const species of Object.keys(FISH_PRESETS) as FishSpecies[]) {
    const preset = FISH_PRESETS[species];
    const list = speciesEntities.get(species) ?? [];
    const geometry = createFishGeometry(preset);
    const texture = textures.get(species);
    if (!texture) throw new Error(`Missing supplied ${species} fish texture`);
    const material = createAnimatedMaterial(texture, preset);
    const phase = new THREE.InstancedBufferAttribute(new Float32Array(list.map((entity) => entity.phase)), 1);
    const flee = new THREE.InstancedBufferAttribute(new Float32Array(list.length), 1);
    geometry.setAttribute("fishPhase", phase);
    geometry.setAttribute("fishFlee", flee);
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    mesh.name = `${species}-population`;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
    geometries.set(species, geometry);
    materials.set(species, material);
    meshes.set(species, mesh);
  }

  const coelacanth = (speciesEntities.get("coelacanth") ?? [])[0];
  const coelacanthFins: THREE.Group[] = [];
  if (coelacanth) {
    const finMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.get("coelacanth"),
      roughness: .92,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    const root = new THREE.Group();
    root.name = "coelacanth-lobed-fin-rig";
    const bodyMesh = meshes.get("coelacanth");
    if (bodyMesh) {
      group.remove(bodyMesh);
      root.add(bodyMesh);
      bodyMesh.setMatrixAt(0, new THREE.Matrix4());
      bodyMesh.instanceMatrix.needsUpdate = true;
    }
    const length = FISH_PRESETS.coelacanth.length;
    for (let index = 0; index < 4; index++) {
      const side = index % 2 === 0 ? -1 : 1;
      const aft = index >= 2;
      const fin = new THREE.Group();
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(.045, .075, .22, 6), finMaterial);
      stalk.rotation.z = Math.PI / 2;
      stalk.position.x = side * .11;
      fin.add(stalk);
      const paddle = new THREE.Mesh(makeTriangle(
        new THREE.Vector3(side * .18, 0, 0),
        new THREE.Vector3(side * .36, .11, -.05),
        new THREE.Vector3(side * .34, -.12, -.12),
        0xabb4b5,
      ), finMaterial);
      fin.add(paddle);
      fin.position.set(side * length * .12, aft ? -length * .09 : 0, -length * (aft ? .62 : .28));
      root.add(fin);
      coelacanthFins.push(fin);
    }
    group.add(root);
    root.userData.entity = coelacanth;
    root.userData.finMaterial = finMaterial;
  }

  const fishForward = new THREE.Vector3(0, 0, -1);
  const quaternion = new THREE.Quaternion();
  const matrix = new THREE.Matrix4();
  const scaleVector = new THREE.Vector3();
  const awayPlayer = new THREE.Vector3();
  const awayThreat = new THREE.Vector3();
  const candidate = new THREE.Vector3();
  const creatureVelocity = new THREE.Vector3();
  const lastCreaturePosition = new THREE.Vector3();
  const playerToFish = new THREE.Vector3();
  const schoolRelocation = new THREE.Vector3();
  let creatureInitialized = false;
  let nextHabitatStreamAt = 0;
  let habitatStreamSide = 1;
  const debug = {
    nearestPlayerDistance: Infinity,
    nearestSpecies: "minnow" as FishSpecies,
    nearestPosition: new THREE.Vector3(),
    forwardCandidateCount: 0,
    fleeingCount: 0,
    longestFleeRemaining: 0,
  };

  const setIndependentTarget = (entity: FishEntity, time: number) => {
    const angle = rand() * Math.PI * 2;
    const radius = 3 + rand() * FISH_WANDER_RADIUS;
    entity.wanderTarget.set(
      entity.position.x + Math.cos(angle) * radius,
      entity.position.y + (rand() - .5) * 3,
      entity.position.z + Math.sin(angle) * radius,
    );
    const floor = terrainHeight(entity.wanderTarget.x, entity.wanderTarget.z) + FISH_FLOOR_CLEARANCE + entity.preset.length * entity.preset.depth;
    entity.wanderTarget.y = THREE.MathUtils.clamp(entity.wanderTarget.y, floor, FISH_SURFACE_CEILING);
    entity.nextWanderAt = time + FISH_WANDER_TIMER_MIN_SECONDS + rand() * (FISH_WANDER_TIMER_MAX_SECONDS - FISH_WANDER_TIMER_MIN_SECONDS);
  };

  const obstacleSteering = (entity: FishEntity, steering: THREE.Vector3) => {
    const lookAhead = temp.copy(entity.velocity).normalize().multiplyScalar(Math.max(1.2, entity.preset.length * entity.scale * 4)).add(entity.position);
    const aheadFloor = terrainHeight(lookAhead.x, lookAhead.z) + FISH_FLOOR_CLEARANCE + entity.preset.length * entity.preset.depth * entity.scale * .55;
    if (lookAhead.y < aheadFloor + .45) steering.y += 1.35;
    if (lookAhead.y > FISH_SURFACE_CEILING - .35) steering.y -= .8;
    for (const obstacle of obstacles) {
      if (entity.position.y < obstacle.minY - .6 || entity.position.y > obstacle.maxY + .6) continue;
      const dx = lookAhead.x - obstacle.x;
      const dz = lookAhead.z - obstacle.z;
      const distance = Math.hypot(dx, dz);
      const safe = obstacle.radius + FISH_OBSTACLE_CLEARANCE + entity.preset.length * entity.scale * .6;
      if (distance >= safe) continue;
      const inverse = 1 / Math.max(.01, distance);
      steering.x += dx * inverse * (safe - distance + .4) * 1.7;
      steering.z += dz * inverse * (safe - distance + .4) * 1.7;
      steering.y += entity.position.y < (obstacle.minY + obstacle.maxY) * .5 ? -.35 : .35;
    }
    const lakeDistance = Math.hypot(lookAhead.x / 1.04, lookAhead.z);
    if (lakeDistance > FISH_WORLD_RADIUS - 7) {
      steering.x += -lookAhead.x * .08;
      steering.z += -lookAhead.z * .08;
    }
    if (entity.species === "coelacanth") {
      const dx = entity.position.x - COELACANTH_DEEP_CENTER.x;
      const dz = entity.position.z - COELACANTH_DEEP_CENTER.y;
      const distance = Math.hypot(dx, dz);
      if (distance > COELACANTH_DEEP_RADIUS - 5) {
        steering.x += -dx * .12;
        steering.z += -dz * .12;
      }
      if (entity.position.y > COELACANTH_MAX_Y) steering.y -= 1.2;
    }
  };

  const threatDirection = (entity: FishEntity, time: number, context: FishUpdateContext) => {
    awayPlayer.subVectors(entity.position, context.playerPosition);
    const playerDistance = awayPlayer.length();
    if (playerDistance < FISH_PLAYER_FEAR_RADIUS) return awayPlayer.normalize();

    if (context.floodlightOn) {
      awayThreat.subVectors(entity.position, context.playerPosition);
      const distance = awayThreat.length();
      if (distance < FISH_FLOODLIGHT_FEAR_RANGE
        && awayThreat.normalize().dot(context.floodlightDirection) > FISH_FLOODLIGHT_CENTER_COSINE) {
        return awayPlayer.lengthSq() > .001 ? awayPlayer.normalize() : awayThreat.negate();
      }
    }

    awayThreat.subVectors(entity.position, context.creaturePosition);
    const creatureDistance = awayThreat.length();
    if (creatureDistance < FISH_CREATURE_FEAR_RADIUS) {
      const towardFish = creatureVelocity.lengthSq() > .001
        && creatureVelocity.clone().normalize().dot(awayThreat.clone().normalize()) > .3;
      if (towardFish || creatureDistance < FISH_CREATURE_IMMEDIATE_FEAR_RADIUS) return awayThreat.normalize();
    }

    if (time >= entity.falseScatterAt) {
      entity.falseScatterAt = time + 18 + rand() * 65;
      if (rand() < FISH_FALSE_SCATTER_CHANCE_PER_SECOND * 35) {
        const angle = rand() * Math.PI * 2;
        entity.fleeUntil = time + FISH_FALSE_SCATTER_DURATION_SECONDS;
        return new THREE.Vector3(Math.cos(angle), (rand() - .5) * .25, Math.sin(angle));
      }
    }
    return null;
  };

  const stats = {
    minnowSchools: minnowSchools.length,
    minnowCount: (speciesEntities.get("minnow") ?? []).length,
    breamCount: (speciesEntities.get("bream") ?? []).length,
    pikeCount: (speciesEntities.get("pike") ?? []).length,
    coelacanthCount: (speciesEntities.get("coelacanth") ?? []).length,
  };
  group.userData.stats = stats;

  const update = (time: number, dt: number, context: FishUpdateContext) => {
    if (!creatureInitialized) {
      lastCreaturePosition.copy(context.creaturePosition);
      creatureInitialized = true;
    }
    creatureVelocity.subVectors(context.creaturePosition, lastCreaturePosition).divideScalar(Math.max(dt, .001));
    lastCreaturePosition.copy(context.creaturePosition);

    if (time >= nextHabitatStreamAt) {
      nextHabitatStreamAt = time + FISH_HABITAT_STREAM_INTERVAL_SECONDS;
      const playerFloor = terrainHeight(context.playerPosition.x, context.playerPosition.z);
      const nearbySchools = minnowSchools.filter((school) => school.center.distanceTo(context.playerPosition) <= FISH_NEARBY_SCHOOL_RADIUS).length;
      if (playerFloor >= FISH_HABITAT_STREAM_MIN_FLOOR_Y && nearbySchools < FISH_NEARBY_SCHOOL_TARGET) {
        const streamCandidate = minnowSchools
          .filter((school) => !school.disbanded && school.center.distanceTo(context.playerPosition) >= FISH_HABITAT_STREAM_RELOCATE_DISTANCE)
          .sort((a, b) => b.center.distanceToSquared(context.playerPosition) - a.center.distanceToSquared(context.playerPosition))[0];
        if (streamCandidate) {
          const forwardAngle = Math.atan2(context.floodlightDirection.z, context.floodlightDirection.x);
          const streamSide = habitatStreamSide;
          habitatStreamSide *= -1;
          let nextCenter: THREE.Vector3 | null = null;
          for (let attempt = 0; attempt < 18 && !nextCenter; attempt++) {
            const streamAngle = forwardAngle + streamSide * (Math.PI / 2 + (rand() - .5) * .72);
            const streamRadius = FISH_HABITAT_STREAM_INNER_RADIUS
              + rand() * (FISH_HABITAT_STREAM_OUTER_RADIUS - FISH_HABITAT_STREAM_INNER_RADIUS);
            const x = context.playerPosition.x + Math.cos(streamAngle) * streamRadius;
            const z = context.playerPosition.z + Math.sin(streamAngle) * streamRadius;
            const floor = terrainHeight(x, z);
            const minimumY = floor + FISH_FLOOR_CLEARANCE + .7;
            if (minimumY >= FISH_SURFACE_CEILING) continue;
            const y = THREE.MathUtils.clamp(context.playerPosition.y + (rand() - .5) * 1.8, minimumY, FISH_SURFACE_CEILING);
            const blocked = obstacles.some((obstacle) => (
              Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius + 1
              && y > obstacle.minY - .5
              && y < obstacle.maxY + .5
            ));
            if (!blocked && Math.hypot(x / 1.04, z) < FISH_WORLD_RADIUS) nextCenter = new THREE.Vector3(x, y, z);
          }
          if (nextCenter) {
            schoolRelocation.subVectors(nextCenter, streamCandidate.center);
            streamCandidate.center.copy(nextCenter);
            streamCandidate.memberIndices.forEach((entityIndex) => {
              const entity = entities[entityIndex];
              entity.position.add(schoolRelocation);
              entity.wanderTarget.add(schoolRelocation);
              entity.fleeUntil = 0;
            });
          }
        }
      }
    }

    minnowSchools.forEach((school) => {
      if (time >= school.nextTurnAt && !school.disbanded) {
        const angle = (rand() - .5) * 1.2;
        school.direction.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle).normalize();
        school.nextTurnAt = time + 4 + rand() * 8;
      }
      if (!school.disbanded) {
        school.center.addScaledVector(school.direction, FISH_PRESETS.minnow.normalSpeed * dt * .55);
        const centerFloor = terrainHeight(school.center.x, school.center.z) + 2.2;
        school.center.y = THREE.MathUtils.clamp(school.center.y + Math.sin(time * .24 + school.memberIndices.length) * dt * .08, centerFloor, FISH_SURFACE_CEILING);
      }
    });

    const schoolThreats = new Set<number>();
    debug.nearestPlayerDistance = Infinity;
    debug.forwardCandidateCount = 0;
    debug.fleeingCount = 0;
    debug.longestFleeRemaining = 0;
    for (const entity of entities) {
      const threat = threatDirection(entity, time, context);
      if (threat) {
        entity.fleeUntil = Math.max(entity.fleeUntil, time + FISH_FLEE_RELEASE_SECONDS);
        entity.fleeDirection.copy(threat).normalize();
        entity.desired.copy(entity.fleeDirection);
        if (entity.schoolIndex !== null) schoolThreats.add(entity.schoolIndex);
      }
    }
    for (const schoolIndex of schoolThreats) {
      const school = minnowSchools[schoolIndex];
      school.disbanded = true;
      school.regroupDecisionMade = false;
      school.regroupAt = 0;
    }

    minnowSchools.forEach((school) => {
      if (!school.disbanded || school.permanentlyScattered || schoolThreats.has(minnowSchools.indexOf(school))) return;
      const anyFleeing = school.memberIndices.some((index) => entities[index].fleeUntil > time);
      if (anyFleeing) return;
      if (!school.regroupDecisionMade) {
        school.regroupDecisionMade = true;
        school.willRegroup = rand() < MINNOW_REGROUP_CHANCE;
        school.regroupAt = time + MINNOW_REGROUP_DELAY_SECONDS;
        if (!school.willRegroup) school.permanentlyScattered = true;
      } else if (school.willRegroup && time >= school.regroupAt) {
        school.center.set(0, 0, 0);
        school.memberIndices.forEach((index) => school.center.add(entities[index].position));
        school.center.multiplyScalar(1 / school.memberIndices.length);
        school.disbanded = false;
        school.regroupDecisionMade = false;
      }
    });

    for (const entity of entities) {
      const fleeing = entity.fleeUntil > time;
      if (fleeing) {
        debug.fleeingCount += 1;
        debug.longestFleeRemaining = Math.max(debug.longestFleeRemaining, entity.fleeUntil - time);
      }
      if (fleeing) {
        // Commit to the last actual threat vector for the whole escape window.
        // Obstacle steering may bend this path, but school/wander steering
        // cannot turn a frightened fish back toward what scared it.
        entity.desired.copy(entity.fleeDirection);
      } else {
        const school = entity.schoolIndex !== null ? minnowSchools[entity.schoolIndex] : null;
        if (school && !school.disbanded && !school.permanentlyScattered) {
          entity.desired.copy(school.direction);
          entity.desired.addScaledVector(temp.subVectors(school.center, entity.position), .18);
          entity.desired.x += Math.sin(time * .71 + entity.phase) * .13;
          entity.desired.y += Math.sin(time * .93 + entity.phase * 1.7) * .09;
          entity.desired.z += Math.cos(time * .67 + entity.phase) * .13;
          for (const otherIndex of school.memberIndices) {
            const other = entities[otherIndex];
            if (other === entity) continue;
            temp.subVectors(entity.position, other.position);
            const separation = temp.length();
            if (separation > .001 && separation < entity.preset.length * entity.scale * 2.2) {
              entity.desired.addScaledVector(temp.normalize(), .24);
            }
          }
        } else {
          if (time >= entity.nextWanderAt || entity.position.distanceToSquared(entity.wanderTarget) < 1) setIndependentTarget(entity, time);
          entity.desired.subVectors(entity.wanderTarget, entity.position).normalize();
        }
      }

      obstacleSteering(entity, entity.desired);
      if (entity.desired.lengthSq() < .001) entity.desired.copy(entity.velocity).normalize();
      entity.desired.normalize();
      const speed = entity.preset.normalSpeed * (fleeing ? FISH_FLEE_SPEED_MULTIPLIER : 1);
      entity.desired.multiplyScalar(speed);
      entity.velocity.lerp(entity.desired, 1 - Math.exp(-dt * (fleeing ? 7.5 : 2.2)));
      candidate.copy(entity.position).addScaledVector(entity.velocity, dt);
      const floor = terrainHeight(candidate.x, candidate.z) + FISH_FLOOR_CLEARANCE + entity.preset.length * entity.preset.depth * entity.scale * .55;
      candidate.y = THREE.MathUtils.clamp(candidate.y, floor, FISH_SURFACE_CEILING);
      const playerDistance = candidate.distanceTo(context.playerPosition);
      if (playerDistance < FISH_PLAYER_HARD_CLEARANCE) {
        awayPlayer.subVectors(candidate, context.playerPosition);
        if (awayPlayer.lengthSq() < .001) awayPlayer.set(1, 0, 0);
        candidate.copy(context.playerPosition).addScaledVector(awayPlayer.normalize(), FISH_PLAYER_HARD_CLEARANCE);
      }
      const normalizedX = candidate.x / 1.04;
      const lakeDistance = Math.hypot(normalizedX, candidate.z);
      if (lakeDistance > FISH_WORLD_RADIUS) {
        const clampScale = FISH_WORLD_RADIUS / lakeDistance;
        candidate.x *= clampScale;
        candidate.z *= clampScale;
      }
      if (entity.species === "coelacanth") {
        const dx = candidate.x - COELACANTH_DEEP_CENTER.x;
        const dz = candidate.z - COELACANTH_DEEP_CENTER.y;
        const distance = Math.hypot(dx, dz);
        if (distance > COELACANTH_DEEP_RADIUS) {
          candidate.x = COELACANTH_DEEP_CENTER.x + dx / distance * COELACANTH_DEEP_RADIUS;
          candidate.z = COELACANTH_DEEP_CENTER.y + dz / distance * COELACANTH_DEEP_RADIUS;
        }
        candidate.y = Math.min(candidate.y, COELACANTH_MAX_Y);
      }
      entity.position.copy(candidate);

      playerToFish.subVectors(entity.position, context.playerPosition);
      const playerDistanceAfterMove = playerToFish.length();
      if (playerDistanceAfterMove < debug.nearestPlayerDistance) {
        debug.nearestPlayerDistance = playerDistanceAfterMove;
        debug.nearestSpecies = entity.species;
        debug.nearestPosition.copy(entity.position);
      }
      if (playerDistanceAfterMove < 12 && playerToFish.normalize().dot(context.floodlightDirection) > .72) {
        debug.forwardCandidateCount += 1;
      }

      const mesh = meshes.get(entity.species);
      if (!mesh) continue;
      quaternion.setFromUnitVectors(fishForward, entity.velocity.clone().normalize());
      scaleVector.setScalar(entity.scale);
      matrix.compose(entity.position, quaternion, scaleVector);
      mesh.setMatrixAt(entity.instanceIndex, matrix);
      const fleeAttribute = mesh.geometry.getAttribute("fishFlee") as THREE.InstancedBufferAttribute;
      fleeAttribute.setX(entity.instanceIndex, fleeing ? 1 : 0);
    }

    for (const [species, mesh] of meshes) {
      mesh.instanceMatrix.needsUpdate = true;
      (mesh.geometry.getAttribute("fishFlee") as THREE.InstancedBufferAttribute).needsUpdate = true;
      const material = materials.get(species);
      if (material?.userData.fishShader) material.userData.fishShader.uniforms.fishTime.value = time;
    }

    const coelRoot = group.getObjectByName("coelacanth-lobed-fin-rig") as THREE.Group | undefined;
    if (coelRoot && coelacanth) {
      coelRoot.position.copy(coelacanth.position);
      coelRoot.quaternion.setFromUnitVectors(fishForward, coelacanth.velocity.clone().normalize());
      coelRoot.scale.setScalar(coelacanth.scale);
      coelacanthFins.forEach((fin, index) => {
        fin.rotation.x = Math.sin(time * FISH_PRESETS.coelacanth.animationSpeed * .7 + index * Math.PI / 2) * .42;
      });
      const body = meshes.get("coelacanth");
      if (body) {
        body.setMatrixAt(0, new THREE.Matrix4());
        body.instanceMatrix.needsUpdate = true;
      }
    }
  };

  const dispose = () => {
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    const coelRoot = group.getObjectByName("coelacanth-lobed-fin-rig") as THREE.Group | undefined;
    const finMaterial = coelRoot?.userData.finMaterial;
    if (finMaterial instanceof THREE.Material) finMaterial.dispose();
    textures.forEach((texture) => texture.dispose());
  };

  return { group, update, dispose, debug, stats };
}
