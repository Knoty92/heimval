import * as THREE from 'three';
import { SimplexNoise } from './simplex.js';
import { getBiome, getBiomeHeight, getBiomeAt, BIOMES, smoothstep } from './biomes.js';
import { TreeSystem } from './trees.js';

export class World {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.seed = options.seed || Math.random() * 1000;
    this.chunkSize = options.chunkSize || 64;
    this.renderDistance = options.renderDistance || 3;
    this.resolution = options.resolution || 1; // vertices per meter
    this.waterLevel = options.waterLevel || 0;

    this.noise = new SimplexNoise(this.seed);
    this.trees = new TreeSystem(scene, this.noise);
    this.chunks = new Map();
    this.rockGroup = new THREE.Group();
    this.scene.add(this.rockGroup);

    this.heights = new Float32Array(0);
    this.heightWidth = 0;
    this.heightHeight = 0;
  }

  getChunkKey(cx, cz) { return `${cx},${cz}`; }

  loadChunk(cx, cz) {
    const key = this.getChunkKey(cx, cz);
    if (this.chunks.has(key)) return;

    const group = new THREE.Group();
    group.userData.isTerrain = true;

    // Generate terrain mesh
    const mesh = this.createTerrainMesh(cx, cz);
    group.add(mesh);

    // Generate objects on terrain
    this.generateObjects(cx, cz, group);

    group.position.set(cx * this.chunkSize, 0, cz * this.chunkSize);
    this.scene.add(group);
    this.chunks.set(key, { group, mesh });
  }

  unloadChunk(cx, cz) {
    const key = this.getChunkKey(cx, cz);
    const chunk = this.chunks.get(key);
    if (!chunk) return;

    this.scene.remove(chunk.group);
    // Dispose geometries and materials
    chunk.group.traverse(child => {
      if (child.isMesh) {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach(m => m.dispose());
        } else {
          child.material?.dispose();
        }
      }
    });
    this.chunks.delete(key);
  }

  getWorldHeight(x, z) {
    const result = getBiomeHeight(x, z, this.noise);
    return result.height;
  }

  getWorldBiome(x, z) {
    return getBiomeAt(x, z, this.noise);
  }

  createTerrainMesh(cx, cz) {
    const size = this.chunkSize;
    const res = this.resolution;
    const verticesPerSide = size / res + 1;
    const totalVertices = verticesPerSide * verticesPerSide;

    const positions = new Float32Array(totalVertices * 3);
    const normals = new Float32Array(totalVertices * 3);
    const uvs = new Float32Array(totalVertices * 2);
    const colors = new Float32Array(totalVertices * 3);

    const worldOffsetX = cx * size;
    const worldOffsetZ = cz * size;
    const heightCache = new Float32Array(verticesPerSide * verticesPerSide);

    // First pass: sample heights
    for (let iz = 0; iz < verticesPerSide; iz++) {
      for (let ix = 0; ix < verticesPerSide; ix++) {
        const wx = worldOffsetX + ix * res;
        const wz = worldOffsetZ + iz * res;
        const result = getBiomeHeight(wx, wz, this.noise);
        heightCache[iz * verticesPerSide + ix] = result.height;
      }
    }

    // Second pass: build geometry with colors
    for (let iz = 0; iz < verticesPerSide; iz++) {
      for (let ix = 0; ix < verticesPerSide; ix++) {
        const i = iz * verticesPerSide + ix;
        const wx = worldOffsetX + ix * res;
        const wz = worldOffsetZ + iz * res;
        const h = heightCache[i];

        positions[i * 3] = ix * res;
        positions[i * 3 + 1] = h;
        positions[i * 3 + 2] = iz * res;
        uvs[i * 2] = ix / verticesPerSide;
        uvs[i * 2 + 1] = iz / verticesPerSide;

        // Color by height and biome
        const biome = getBiomeAt(wx, wz, this.noise);
        let color;
        if (biome) {
          color = new THREE.Color(biome.grassColor || biome.color);
          // Height-based color variation
          const heightFactor = Math.max(0, Math.min(1, (h - biome.terrainHeight[0]) / (biome.terrainHeight[1] - biome.terrainHeight[0] + 0.1)));
          color.lerp(new THREE.Color(0x3a2a1a), heightFactor * 0.3); // Rocky at top
          // Add subtle noise variation
          const variation = this.noise.noise2D(wx * 0.1, wz * 0.1) * 0.05;
          color.r += variation;
          color.g += variation;
          color.b += variation;
        } else {
          // Underwater — sandy/muddy
          color = new THREE.Color(0x8a7a5a);
        }
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
      }
    }

    // Calculate normals
    for (let iz = 0; iz < verticesPerSide; iz++) {
      for (let ix = 0; ix < verticesPerSide; ix++) {
        const i = iz * verticesPerSide + ix;
        const left = ix > 0 ? heightCache[iz * verticesPerSide + (ix - 1)] : heightCache[i];
        const right = ix < verticesPerSide - 1 ? heightCache[iz * verticesPerSide + (ix + 1)] : heightCache[i];
        const down = iz > 0 ? heightCache[(iz - 1) * verticesPerSide + ix] : heightCache[i];
        const up = iz < verticesPerSide - 1 ? heightCache[(iz + 1) * verticesPerSide + ix] : heightCache[i];

        const dx = (right - left) / (2 * res);
        const dz = (up - down) / (2 * res);
        const len = Math.sqrt(dx * dx + dz * dz + 1);
        normals[i * 3] = -dx / len;
        normals[i * 3 + 1] = 1 / len;
        normals[i * 3 + 2] = -dz / len;
      }
    }

    // Build index buffer
    const indices = [];
    for (let iz = 0; iz < verticesPerSide - 1; iz++) {
      for (let ix = 0; ix < verticesPerSide - 1; ix++) {
        const a = iz * verticesPerSide + ix;
        const b = iz * verticesPerSide + ix + 1;
        const c = (iz + 1) * verticesPerSide + ix;
        const d = (iz + 1) * verticesPerSide + ix + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.0,
      flatShading: true,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.isTerrain = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  generateObjects(cx, cz, group) {
    const size = this.chunkSize;
    const worldOffsetX = cx * size;
    const worldOffsetZ = cz * size;

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x6a6a6a, roughness: 0.9, flatShading: true,
    });
    const rockMat2 = new THREE.MeshStandardMaterial({
      color: 0x5a5a5a, roughness: 0.9, flatShading: true,
    });

    // Place rocks and resources
    const step = 2;
    for (let x = 0; x < size; x += step) {
      for (let z = 0; z < size; z += step) {
        const wx = worldOffsetX + x;
        const wz = worldOffsetZ + z;
        const h = this.getWorldHeight(wx, wz);
        const biome = this.getWorldBiome(wx, wz);

        if (!biome || h < 0.5) continue;

        const rand = this.noise.noise2D(wx * 0.3 + 100, wz * 0.3 + 100);
        const r = (rand + 1) / 2;

        // Rocks
        if (r < biome.rockDensity * 0.5) {
          const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.3 + Math.random() * 0.5),
            Math.random() > 0.5 ? rockMat : rockMat2
          );
          rock.position.set(wx - worldOffsetX, h, wz - worldOffsetZ);
          rock.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
          rock.scale.y = 0.4 + Math.random() * 0.6;
          rock.castShadow = true;
          group.add(rock);
        }

        // Trees
        if (r < biome.treeDensity) {
          this.trees.generateTree(wx - worldOffsetX, wz - worldOffsetZ, h, biome);
        }

        // Resources on ground (small meshes)
        if (r < 0.02 && biome.resources.some(rsc => ['raspberry','blueberries','thistle','dandelion','flint'].includes(rsc))) {
          const resourceType = biome.resources.find(rsc => ['raspberry','blueberries','thistle','dandelion','flint'].includes(rsc));
          if (resourceType) {
            const resourceEl = this.createResourceMesh(resourceType);
            if (resourceEl) {
              resourceEl.position.set(wx - worldOffsetX, h + 0.1, wz - worldOffsetZ);
              group.add(resourceEl);
            }
          }
        }
      }
    }
  }

  createResourceMesh(type) {
    let geo, color;
    switch(type) {
      case 'raspberry': geo = new THREE.SphereGeometry(0.12, 5, 5); color = 0xcc3344; break;
      case 'blueberries': geo = new THREE.SphereGeometry(0.1, 5, 5); color = 0x3344cc; break;
      case 'thistle': geo = new THREE.ConeGeometry(0.08, 0.3, 5); color = 0x8844aa; break;
      case 'dandelion': geo = new THREE.CircleGeometry(0.12, 6); color = 0xffdd44; break;
      case 'flint': geo = new THREE.DodecahedronGeometry(0.1); color = 0x444444; break;
      default: return null;
    }
    const mat = new THREE.MeshStandardMaterial({
      color, roughness: 0.7, emissive: 0x222222, emissiveIntensity: 0.1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.userData.isResource = true;
    mesh.userData.resourceType = type;
    return mesh;
  }

  updateChunks(cameraPosition) {
    const cx = Math.floor(cameraPosition.x / this.chunkSize);
    const cz = Math.floor(cameraPosition.z / this.chunkSize);

    const visible = new Set();
    for (let dx = -this.renderDistance; dx <= this.renderDistance; dx++) {
      for (let dz = -this.renderDistance; dz <= this.renderDistance; dz++) {
        // Circular render distance
        if (dx * dx + dz * dz > (this.renderDistance + 0.5) * (this.renderDistance + 0.5)) continue;
        const k = this.getChunkKey(cx + dx, cz + dz);
        visible.add(k);
        this.loadChunk(cx + dx, cz + dz);
      }
    }

    // Unload invisible chunks
    for (const [key] of this.chunks) {
      if (!visible.has(key)) {
        const [kx, kz] = key.split(',').map(Number);
        this.unloadChunk(kx, kz);
      }
    }
  }

  clear() {
    for (const [key] of this.chunks) {
      const [cx, cz] = key.split(',').map(Number);
      this.unloadChunk(cx, cz);
    }
    this.trees.clear();
    this.chunks.clear();
  }

  cleanup() {
    this.clear();
    this.scene.remove(this.rockGroup);
    this.rockGroup.traverse(c => {
      if (c.isMesh) {
        c.geometry?.dispose();
        c.material?.dispose();
      }
    });
    this.trees.clear();
  }
}
