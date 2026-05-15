import * as THREE from 'three';

export class SkySystem {
  constructor(scene) {
    this.scene = scene;
    this.time = 6; // Start at 6 AM (0-24)
    this.dayLength = 1200; // 20 minutes per day
    this.updateInterval = 0;

    this.createSkyDome();
    this.createSun();
    this.createClouds();
    this.createFog();
  }

  createSkyDome() {
    const geo = new THREE.SphereGeometry(500, 32, 32);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPosition = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 horizonColor;
        uniform float horizonBlend;
        uniform vec3 sunDir;
        uniform vec3 sunColor;
        varying vec3 vWorldPosition;

        void main() {
          float h = normalize(vWorldPosition).y;
          float t = max(0.0, min(1.0, (h + 1.0) * 0.5));
          vec3 sky = mix(bottomColor, topColor, pow(t, 0.5));

          // Horizon glow
          float horizon = 1.0 - abs(h) * 3.0;
          horizon = max(0.0, horizon);
          sky = mix(sky, horizonColor, horizon * horizonBlend);

          // Sun glow
          vec3 lightDir = normalize(sunDir);
          float sunDot = max(0.0, dot(normalize(vWorldPosition), lightDir));
          float glow = pow(sunDot, 32.0) * 2.0;
          sky += sunColor * glow;

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
      uniforms: {
        topColor: { value: new THREE.Color(0x0033aa) },
        bottomColor: { value: new THREE.Color(0x4477cc) },
        horizonColor: { value: new THREE.Color(0xff9944) },
        horizonBlend: { value: 0.0 },
        sunDir: { value: new THREE.Vector3(0, 1, 0) },
        sunColor: { value: new THREE.Color(0xffffff) },
      }
    });
    this.dome = new THREE.Mesh(geo, this.skyMat);
    this.scene.add(this.dome);
  }

  createSun() {
    this.sunGeo = new THREE.SphereGeometry(8, 16, 16);
    this.sunMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.sunMesh = new THREE.Mesh(this.sunGeo, this.sunMat);
    this.scene.add(this.sunMesh);

    // Sun glow sprite
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, 'rgba(255,200,100,1)');
    grad.addColorStop(0.2, 'rgba(255,200,100,0.6)');
    grad.addColorStop(0.5, 'rgba(255,200,100,0.2)');
    grad.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false });
    this.sunGlow = new THREE.Sprite(spriteMat);
    this.sunGlow.scale.set(60, 60, 1);
    this.scene.add(this.sunGlow);
  }

  createClouds() {
    this.clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });

    for (let i = 0; i < 80; i++) {
      const size = 10 + Math.random() * 30;
      const geo = new THREE.SphereGeometry(size * (0.5 + Math.random() * 0.5), 5, 5);
      const mesh = new THREE.Mesh(geo, cloudMat);
      const angle = Math.random() * Math.PI * 2;
      const radius = 80 + Math.random() * 150;
      mesh.position.set(
        Math.cos(angle) * radius,
        40 + Math.random() * 40,
        Math.sin(angle) * radius
      );
      mesh.scale.y = 0.3 + Math.random() * 0.2;
      mesh.rotation.y = Math.random() * Math.PI * 2;
      this.scene.add(mesh);
      this.clouds.push({ mesh, angle, radius, speed: 0.2 + Math.random() * 0.3 });
    }
  }

  createFog() {
    this.scene.fog = new THREE.Fog(0x87ceeb, 80, 200);
  }

  getSunDirection() {
    const angle = (this.time / 24) * Math.PI * 2 - Math.PI / 2;
    return new THREE.Vector3(Math.cos(angle), Math.sin(angle) * 0.8, Math.sin(angle) * 0.5).normalize();
  }

  update(delta) {
    this.time += (delta / this.dayLength) * 24;
    if (this.time > 24) this.time -= 24;

    const sunAngle = (this.time / 24) * Math.PI * 2 - Math.PI / 2;
    const sunY = Math.sin(sunAngle) * 200;
    const sunX = Math.cos(sunAngle) * 200;
    const sunZ = Math.sin(sunAngle) * 100;

    this.sunMesh.position.set(sunX, sunY, sunZ);
    this.sunGlow.position.copy(this.sunMesh.position);

    const sunDir = this.getSunDirection();
    this.skyMat.uniforms.sunDir.value.copy(sunDir);

    // Color curves based on time
    let horizonBlend = 0;
    let sunIntensity = 1;
    const isNight = this.time < 5 || this.time > 21;

    if (isNight) {
      // Night colors
      this.skyMat.uniforms.topColor.value.setHex(0x000022);
      this.skyMat.uniforms.bottomColor.value.setHex(0x000a33);
      this.skyMat.uniforms.horizonColor.value.setHex(0x001144);
      this.skyMat.uniforms.sunColor.value.setHex(0x224488);
      sunIntensity = 0.1;
      this.scene.fog.color.setHex(0x000a1a);
      this.scene.fog.near = 30;
      this.scene.fog.far = 100;
    } else if (this.time < 7 || this.time > 19) {
      // Sunrise/sunset
      const t = this.time < 7 ? (this.time - 5) / 2 : (21 - this.time) / 2;
      horizonBlend = t * 0.8;
      this.skyMat.uniforms.topColor.value.setHex(0x224488);
      this.skyMat.uniforms.bottomColor.value.setHex(0x885522);
      this.skyMat.uniforms.horizonColor.value.setHex(0xff8833);
      this.skyMat.uniforms.sunColor.value.setHex(0xff6622);
      sunIntensity = 0.6 + t * 0.4;
      this.scene.fog.color.setHex(0x775544);
      this.scene.fog.near = 50;
      this.scene.fog.far = 160;
    } else {
      // Day
      this.skyMat.uniforms.topColor.value.setHex(0x0044aa);
      this.skyMat.uniforms.bottomColor.value.setHex(0x6699cc);
      this.skyMat.uniforms.horizonColor.value.setHex(0x99ccff);
      this.skyMat.uniforms.sunColor.value.setHex(0xffffff);
      this.scene.fog.color.setHex(0x87ceeb);
      this.scene.fog.near = 80;
      this.scene.fog.far = 200;
    }

    this.skyMat.uniforms.horizonBlend.value = horizonBlend;

    // Update sun intensity
    this.sunMat.color.setHSL(0.1, 0.5, sunIntensity);
    this.sunGlow.material.opacity = sunIntensity * 0.4;

    // Sun light
    const dirLight = this.scene.children.find(c => c.isDirectionalLight);
    if (dirLight) {
      dirLight.position.copy(this.sunMesh.position);
      dirLight.intensity = 0.3 + sunIntensity * 1.2;
      dirLight.color.setHSL(0.1, 0.3, 0.6 + sunIntensity * 0.4);
    }

    const ambient = this.scene.children.find(c => c.isAmbientLight);
    if (ambient) {
      ambient.intensity = isNight ? 0.1 : 0.3 + sunIntensity * 0.4;
    }

    // Animate clouds
    for (const c of this.clouds) {
      c.angle += delta * c.speed * 0.01;
      c.mesh.position.x = Math.cos(c.angle) * c.radius;
      c.mesh.position.z = Math.sin(c.angle) * c.radius;
    }

    // Stars at night
    if (isNight && !this.stars) {
      this.createStars();
    } else if (!isNight && this.stars) {
      this.scene.remove(this.stars);
      this.stars.geometry.dispose();
      this.stars.material.dispose();
      this.stars = null;
    }
  }

  createStars() {
    const starCount = 2000;
    const positions = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 480;
      positions[i*3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i*3+1] = Math.abs(r * Math.cos(phi));
      positions[i*3+2] = r * Math.sin(phi) * Math.sin(theta);
      sizes[i] = 0.5 + Math.random() * 1.5;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff, size: 1, transparent: true, opacity: 0.8,
      sizeAttenuation: false,
    });
    this.stars = new THREE.Points(geo, mat);
    this.scene.add(this.stars);
  }
}
