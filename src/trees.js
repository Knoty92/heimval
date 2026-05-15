import * as THREE from 'three';

export class TreeSystem {
  constructor(scene, noise) {
    this.scene = scene;
    this.noise = noise;
    this.trees = [];
  }

  generateTree(x, z, y, biome) {
    if (!biome) return null;
    const treeType = biome.treeType;
    const density = biome.treeDensity;
    if (density === 0) return null;

    // Check if tree should exist here based on density
    const rand = this.noise.noise2D(x * 0.1 + 500, z * 0.1 + 500);
    const normalized = (rand + 1) / 2;
    if (normalized > density * 2) return null;

    // Avoid water
    if (y < 0.5) return null;

    let tree;
    switch(treeType) {
      case 'birch': tree = this.createBirch(x, y, z); break;
      case 'pine': tree = this.createPine(x, y, z); break;
      case 'oak': tree = this.createOak(x, y, z); break;
      case 'fir': tree = this.createFir(x, y, z); break;
      case 'swamp': tree = this.createSwampTree(x, y, z); break;
      default: tree = this.createBirch(x, y, z);
    }

    if (tree) {
      this.scene.add(tree);
      this.trees.push(tree);
    }
    return tree;
  }

  createBirch(x, y, z) {
    const height = 5 + Math.random() * 3;
    const group = new THREE.Group();

    // Trunk
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8a7a6a, roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.35, height, 6), trunkMat);
    trunk.position.y = height / 2;
    group.add(trunk);

    // Canopy (sphere clusters)
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x5a9e3f, roughness: 0.8, flatShading: true,
    });
    const leafMat2 = new THREE.MeshStandardMaterial({
      color: 0x4a8e2f, roughness: 0.8, flatShading: true,
    });

    const canopyPositions = [
      [0, height, 0, 1.5],
      [-0.8, height - 0.3, 0.6, 1.0],
      [0.7, height - 0.5, -0.5, 1.1],
      [-0.4, height + 0.5, -0.4, 0.8],
    ];
    for (const [cx, cy, cz, r] of canopyPositions) {
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(r, 5, 5),
        Math.random() > 0.5 ? leafMat : leafMat2
      );
      leaf.position.set(cx, cy, cz);
      leaf.scale.y = 0.7;
      group.add(leaf);
    }

    group.position.set(x, y, z);
    const rot = Math.random() * Math.PI * 2;
    group.rotation.y = rot;
    group.scale.setScalar(0.8 + Math.random() * 0.4);
    return group;
  }

  createPine(x, y, z) {
    const height = 7 + Math.random() * 5;
    const group = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.9 });

    // Trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.5, height, 6), trunkMat);
    trunk.position.y = height / 2;
    group.add(trunk);

    // Layered cone canopy
    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x1a4a1a, roughness: 0.8, flatShading: true,
    });
    const layers = [
      { y: height * 0.3, r: 2.0 },
      { y: height * 0.55, r: 1.6 },
      { y: height * 0.8, r: 1.2 },
      { y: height * 0.95, r: 0.8 },
    ];
    for (const { y: ly, r } of layers) {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(r, height * 0.25, 6),
        leafMat
      );
      cone.position.y = ly;
      group.add(cone);
    }

    group.position.set(x, y, z);
    const rot = Math.random() * Math.PI * 2;
    group.rotation.y = rot;
    group.scale.setScalar(0.8 + Math.random() * 0.4);
    return group;
  }

  createOak(x, y, z) {
    const height = 6 + Math.random() * 4;
    const group = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7a6a5a, roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.6, height, 7), trunkMat);
    trunk.position.y = height / 2;
    group.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x4a8a2a, roughness: 0.8, flatShading: true,
    });
    // Wide canopy
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const dist = 1.2 + Math.random() * 0.8;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(1.0 + Math.random() * 0.5, 5, 5),
        leafMat
      );
      leaf.position.set(
        Math.cos(angle) * dist,
        height - 0.5 + Math.random() * 1.5,
        Math.sin(angle) * dist
      );
      leaf.scale.y = 0.6;
      group.add(leaf);
    }

    group.position.set(x, y, z);
    group.scale.setScalar(0.8 + Math.random() * 0.4);
    return group;
  }

  createFir(x, y, z) {
    // Similar to pine but darker, taller
    const height = 8 + Math.random() * 6;
    const group = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3a2a, roughness: 0.9 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.4, height, 6), trunkMat);
    trunk.position.y = height / 2;
    group.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({
      color: 0x0a3a0a, roughness: 0.8, flatShading: true,
    });
    for (let i = 0; i < 5; i++) {
      const ly = height * (0.2 + i * 0.18);
      const r = 1.8 - i * 0.2;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, height * 0.2, 6), leafMat);
      cone.position.y = ly;
      group.add(cone);
    }

    group.position.set(x, y, z);
    group.scale.setScalar(0.8 + Math.random() * 0.4);
    return group;
  }

  createSwampTree(x, y, z) {
    // Dead, twisted trees
    const height = 4 + Math.random() * 3;
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.95 });

    // Main trunk — slightly tilted
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.3, height, 5), mat);
    trunk.position.y = height / 2;
    trunk.rotation.z = (Math.random() - 0.5) * 0.3;
    trunk.rotation.x = (Math.random() - 0.5) * 0.3;
    group.add(trunk);

    // Sparse branches, no leaves
    for (let i = 0; i < 3; i++) {
      const ang = Math.random() * Math.PI * 2;
      const branchLen = 1 + Math.random();
      const branch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.08, branchLen, 4),
        mat
      );
      branch.position.set(
        Math.cos(ang) * 0.3,
        height * (0.3 + Math.random() * 0.5),
        Math.sin(ang) * 0.3
      );
      branch.rotation.z = Math.cos(ang) * 0.8;
      branch.rotation.x = Math.sin(ang) * 0.8;
      group.add(branch);
    }

    group.position.set(x, y, z);
    return group;
  }

  clear() {
    for (const t of this.trees) {
      this.scene.remove(t);
      t.traverse(child => {
        if (child.isMesh) {
          child.geometry?.dispose();
          child.material?.dispose();
        }
      });
    }
    this.trees = [];
  }
}
