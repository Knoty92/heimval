import * as THREE from 'three';
import { World } from './world.js';
import { SkySystem } from './sky.js';
import { Water } from './water.js';
import { InventorySystem } from './inventory.js';
import { ITEMS, getItem, RECIPES, canCraft } from './items.js';

// ── Bootstrap ──────────────────────────────────────────────
const blocker = document.getElementById('blocker');
const playBtn = document.getElementById('play-btn');

playBtn.addEventListener('click', () => {
  blocker.style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  initGame();
});

// ── Main Game ──────────────────────────────────────────────
function initGame() {
  // ── Renderer ──
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  document.body.prepend(renderer.domElement);

  // ── Scene ──
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x6699cc);

  // ── Camera ──
  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 600);
  camera.position.set(0, 3, 0);

  // ── Lighting ──
  const ambientLight = new THREE.AmbientLight(0x446688, 0.5);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(0xffeedd, 1.2);
  sunLight.position.set(200, 200, 100);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 400;
  sunLight.shadow.camera.left = -100;
  sunLight.shadow.camera.right = 100;
  sunLight.shadow.camera.top = 100;
  sunLight.shadow.camera.bottom = -100;
  scene.add(sunLight);

  const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0x3a2a1a, 0.4);
  scene.add(hemiLight);

  // ── Systems ──
  const world = new World(scene, { seed: 42, renderDistance: 4 });
  const sky = new SkySystem(scene);
  const water = new Water(scene, { waterLevel: 0, size: 600 });
  const inventory = new InventorySystem();

  // Give starter items
  inventory.give('wood', 20);
  inventory.give('stone', 10);
  inventory.give('flint', 8);
  inventory.give('raspberry', 5);
  inventory.give('stone_axe', 1);
  inventory.give('club', 1);
  inventory.give('hammer', 1);
  inventory.give('bow', 1);
  inventory.give('arrow', 30);

  // ── Player Controls ──
  const clock = new THREE.Clock();
  const keys = {};
  let yaw = 0;
  let pitch = 0;
  let velocity = new THREE.Vector3();
  let onGround = false;
  let isSprinting = false;
  const playerHeight = 1.6;
  const gravity = -20;
  const walkSpeed = 4;
  const sprintSpeed = 7;
  let health = 100;
  let maxHealth = 100;
  let stamina = 100;
  let maxStamina = 100;
  let staminaRegenDelay = 0;
  let interactCooldown = 0;

  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const raycaster = new THREE.Raycaster();

  // ── Pointer Lock ──
  document.addEventListener('click', () => {
    if (blocker.style.display === 'none') {
      renderer.domElement.requestPointerLock();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === renderer.domElement) {
      blocker.style.display = 'none';
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement !== renderer.domElement) return;
    const sensitivity = 0.002;
    yaw -= e.movementX * sensitivity;
    pitch -= e.movementY * sensitivity;
    pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, pitch));
  });

  document.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === ' ') { e.preventDefault(); }
    // Hotbar
    if (e.key >= '1' && e.key <= '8') {
      inventory.selectSlot(parseInt(e.key) - 1);
    }
    // Build mode
    if (e.key.toLowerCase() === 'b') {
      inventory.toggleBuildMode(scene, camera);
    }
    // Escape
    if (e.key === 'Escape') {
      inventory.clearBuildPreview(scene);
    }
    // Interact
    if (e.key.toLowerCase() === 'e') {
      tryInteract();
    }
  });

  document.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  // ── Mouse wheel ──
  renderer.domElement.addEventListener('wheel', (e) => {
    if (document.pointerLockElement !== renderer.domElement) return;
    inventory.scrollSlot(e.deltaY > 0 ? 1 : -1);
  });

  // ── Resize ──
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ── Interaction ──
  function tryInteract() {
    if (interactCooldown > 0) return;
    interactCooldown = 0.5;

    raycaster.setFromCamera({ x: 0, y: 0 }, camera);
    raycaster.far = 4;
    const intersects = raycaster.intersectObjects(scene.children, true);

    for (const hit of intersects) {
      // Pick up resources
      if (hit.object.userData?.isResource && hit.distance < 3) {
        const type = hit.object.userData.resourceType;
        if (type && ITEMS[type]) {
          inventory.give(type, 1);
          const parent = hit.object.parent;
          if (parent) {
            parent.remove(hit.object);
          }
          hit.object.geometry.dispose();
          hit.object.material.dispose();
          showInteract(`+${ITEMS[type].icon} ${ITEMS[type].name}`);
          return;
        }
      }

      // Harvest trees
      const item = inventory.getSelectedItem();
      if (item?.tool === 'axe') {
        // Find closest tree in front of player
        const treeHit = intersects.find(i =>
          i.object.parent?.userData?.isTree ||
          (i.object.material?.color?.getHex() === 0x5a9e3f) ||
          (i.object.material?.color?.getHex() === 0x1a4a1a)
        );
        if (treeHit) {
          let treeGroup = treeHit.object.parent;
          while (treeGroup.parent && !(treeGroup.children?.length > 3)) {
            treeGroup = treeGroup.parent;
          }
          if (treeGroup && treeGroup !== scene) {
            inventory.give('wood', 3);
            scene.remove(treeGroup);
            treeGroup.traverse(c => {
              if (c.isMesh) { c.geometry?.dispose(); c.material?.dispose(); }
            });
            showInteract('🪵 +3 Wood');
            stamina = Math.max(0, stamina - 5);
            return;
          }
        }
      }
    }

    showInteract('');
  }

  let interactTimeout = null;
  function showInteract(text) {
    const el = document.getElementById('interact-hint');
    if (!el) return;
    if (text) {
      el.textContent = text;
      el.style.opacity = 1;
      clearTimeout(interactTimeout);
      interactTimeout = setTimeout(() => { el.style.opacity = 0; }, 1500);
    } else {
      el.style.opacity = 0;
    }
  }

  // ── HUD ──
  const debugEl = document.getElementById('debug-overlay');
  const healthFill = document.getElementById('health-fill');
  const staminaFill = document.getElementById('stamina-fill');

  function updateHUD() {
    healthFill.style.width = (health / maxHealth * 100) + '%';
    staminaFill.style.width = (stamina / maxStamina * 100) + '%';

    if (debugEl) {
      const pos = camera.position;
      const biome = world.getWorldBiome(pos.x, pos.z);
      const biomeName = biome ? biome.name : 'Ocean';
      debugEl.innerHTML = `
        🏔️ ${biomeName}<br>
        📍 ${pos.x.toFixed(0)}, ${pos.z.toFixed(0)}<br>
        ⏰ ${Math.floor(sky.time)}:${String(Math.floor((sky.time % 1) * 60)).padStart(2, '0')}<br>
        FPS: ${(1 / clock.getDelta() || 0).toFixed(0)}<br>
        ${inventory.buildMode ? '🔨 BUILD MODE' : ''}
      `.replace(/\s+/g, ' ').trim();
    }
  }

  // ── Game Loop ──
  function update(delta) {
    // Limit delta
    delta = Math.min(delta, 0.05);

    // Mouse look
    euler.set(pitch, yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    right.y = 0;
    right.normalize();

    // Movement
    const speed = isSprinting && keys['shift'] ? sprintSpeed : walkSpeed;
    const moveVec = new THREE.Vector3();

    if (keys['w'] || keys['arrowup']) moveVec.add(forward);
    if (keys['s'] || keys['arrowdown']) moveVec.sub(forward);
    if (keys['a'] || keys['arrowleft']) moveVec.sub(right);
    if (keys['d'] || keys['arrowright']) moveVec.add(right);

    if (moveVec.length() > 0) {
      moveVec.normalize().multiplyScalar(speed);
      if (keys['shift'] && stamina > 0) {
        stamina -= 8 * delta;
        isSprinting = true;
        staminaRegenDelay = 0.5;
      } else {
        isSprinting = false;
      }
    } else {
      isSprinting = false;
    }

    velocity.x += (moveVec.x - velocity.x) * 10 * delta;
    velocity.z += (moveVec.z - velocity.z) * 10 * delta;

    // Jump
    if ((keys[' '] || keys['space']) && onGround) {
      velocity.y = 7;
      onGround = false;
    }

    // Gravity
    velocity.y += gravity * delta;

    // Apply movement
    const newPos = camera.position.clone();
    newPos.x += velocity.x * delta;
    newPos.z += velocity.z * delta;

    // Ground collision
    const groundH = world.getWorldHeight(newPos.x, newPos.z);
    const waterH = water.getHeightAt(newPos.x, newPos.z);
    const surfaceH = Math.max(groundH, waterH);
    newPos.y += velocity.y * delta;

    if (newPos.y < surfaceH + playerHeight) {
      newPos.y = surfaceH + playerHeight;
      velocity.y = 0;
      onGround = true;
    } else {
      onGround = false;
    }

    // Stamina regen
    staminaRegenDelay = Math.max(0, staminaRegenDelay - delta);
    if (staminaRegenDelay <= 0) {
      stamina = Math.min(maxStamina, stamina + 5 * delta);
    }
    stamina = Math.max(0, stamina);

    camera.position.copy(newPos);

    // Water interaction
    const camH = camera.position.y;
    if (camH < waterH + playerHeight && camH > waterH - 0.5) {
      stamina -= 10 * delta;
      if (stamina <= 0) {
        health -= 5 * delta;
      }
    }

    // Health regen when fed
    if (health < maxHealth && stamina > 50) {
      health += 2 * delta;
    }

    // Interact cooldown
    interactCooldown = Math.max(0, interactCooldown - delta);

    // Update systems
    world.updateChunks(camera.position);
    water.update(delta);
    sky.update(delta);

    // Update sun shadow camera
    sunLight.position.copy(sky.getSunDirection().multiplyScalar(200));
    sunLight.lookAt(0, 0, 0);

    // Build preview
    if (inventory.buildMode) {
      inventory.updateBuildPreview(scene, camera, raycaster);
    }

    // Update HUD
    updateHUD();
  }

  function animate() {
    requestAnimationFrame(animate);
    const delta = clock.getDelta();
    update(delta);
    renderer.render(scene, camera);
  }

  animate();
}

// ── Handle resize outside game loop too ──
window.addEventListener('resize', () => {
  // ... will be handled inside game if running
});
