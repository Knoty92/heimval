import * as THREE from 'three';

export class Water {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.segments = options.segments || 128;
    this.size = options.size || 400;
    this.waterLevel = options.waterLevel || 0;
    this.time = 0;

    this.mesh = this.createWaterMesh();
    this.scene.add(this.mesh);
  }

  createWaterMesh() {
    const geo = new THREE.PlaneGeometry(this.size, this.size, this.segments, this.segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    this.basePositions = new Float32Array(pos.array);

    const mat = new THREE.MeshStandardMaterial({
      color: 0x2a5a7a,
      transparent: true,
      opacity: 0.75,
      roughness: 0.2,
      metalness: 0.4,
      side: THREE.DoubleSide,
      envMapIntensity: 0.6,
    });

    return new THREE.Mesh(geo, mat);
  }

  update(delta) {
    this.time += delta;
    const pos = this.mesh.geometry.attributes.position;
    const array = pos.array;

    for (let i = 0; i < array.length; i += 3) {
      const x = this.basePositions[i];
      const z = this.basePositions[i + 2];
      const wave1 = Math.sin(x * 0.05 + this.time * 0.8) * 0.3;
      const wave2 = Math.sin(z * 0.07 + this.time * 0.6 + 1.3) * 0.2;
      const wave3 = Math.sin((x + z) * 0.03 + this.time * 0.4) * 0.15;
      array[i + 1] = this.waterLevel + wave1 + wave2 + wave3;
    }
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }

  getHeightAt(x, z) {
    const wave1 = Math.sin(x * 0.05 + this.time * 0.8) * 0.3;
    const wave2 = Math.sin(z * 0.07 + this.time * 0.6 + 1.3) * 0.2;
    const wave3 = Math.sin((x + z) * 0.03 + this.time * 0.4) * 0.15;
    return this.waterLevel + wave1 + wave2 + wave3;
  }
}
