import * as THREE from 'three';
import { ITEMS, getItem } from './items.js';

export class InventorySystem {
  constructor() {
    this.items = {}; // id -> count
    this.maxSlots = 32;
    this.hotbarSize = 8;
    this.selectedSlot = 0;
    this.hotbar = new Array(this.hotbarSize).fill(null); // item ids
    this.equipped = null;
    this.buildMode = false;
    this.buildPreviewMesh = null;
  }

  give(itemId, count = 1) {
    const item = getItem(itemId);
    if (!item) return false;

    if (!this.items[itemId]) {
      this.items[itemId] = 0;
      // Add to first empty hotbar slot
      const emptySlot = this.hotbar.indexOf(null);
      if (emptySlot >= 0) {
        this.hotbar[emptySlot] = itemId;
      }
    }
    this.items[itemId] += count;
    this.updateUI();
    return true;
  }

  take(itemId, count = 1) {
    if (!this.items[itemId] || this.items[itemId] < count) return false;
    this.items[itemId] -= count;
    if (this.items[itemId] <= 0) {
      delete this.items[itemId];
      // Remove from hotbar
      const idx = this.hotbar.indexOf(itemId);
      if (idx >= 0) this.hotbar[idx] = null;
    }
    this.updateUI();
    return true;
  }

  getSelectedItem() {
    const itemId = this.hotbar[this.selectedSlot];
    if (!itemId || !this.items[itemId] || this.items[itemId] <= 0) return null;
    return getItem(itemId);
  }

  getSelectedItemId() {
    return this.hotbar[this.selectedSlot];
  }

  selectSlot(index) {
    if (index < 0 || index >= this.hotbarSize) return;
    this.selectedSlot = index;
    this.updateUI();
  }

  scrollSlot(delta) {
    this.selectedSlot = (this.selectedSlot + delta + this.hotbarSize) % this.hotbarSize;
    this.updateUI();
  }

  updateUI() {
    const hotbarEl = document.getElementById('hotbar');
    if (!hotbarEl) return;

    hotbarEl.innerHTML = '';
    for (let i = 0; i < this.hotbarSize; i++) {
      const slot = document.createElement('div');
      slot.className = 'hotbar-slot' + (i === this.selectedSlot ? ' active' : '');
      slot.innerHTML = `<span class="key">${i + 1}</span>`;

      const itemId = this.hotbar[i];
      if (itemId && this.items[itemId]) {
        const item = getItem(itemId);
        if (item) {
          slot.innerHTML += item.icon;
          if (item.stack > 1 && this.items[itemId] > 1) {
            slot.innerHTML += `<span class="count">${this.items[itemId]}</span>`;
          }
        }
      }
      hotbarEl.appendChild(slot);
    }
  }

  toggleBuildMode(scene, camera) {
    this.buildMode = !this.buildMode;
    if (!this.buildMode && this.buildPreviewMesh) {
      scene.remove(this.buildPreviewMesh);
      this.buildPreviewMesh = null;
    }
    return this.buildMode;
  }

  updateBuildPreview(scene, camera, raycaster) {
    if (!this.buildMode) return;

    if (!this.buildPreviewMesh) {
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const mat = new THREE.MeshBasicMaterial({
        color: 0x44ff44, wireframe: true, transparent: true, opacity: 0.5,
      });
      this.buildPreviewMesh = new THREE.Mesh(geo, mat);
      this.buildPreviewMesh.position.y = 0;
      scene.add(this.buildPreviewMesh);

      // Grid helper at build height
      this.buildGrid = new THREE.GridHelper(10, 10, 0x44ff44, 0x44ff44);
      this.buildGrid.material.transparent = true;
      this.buildGrid.material.opacity = 0.3;
      scene.add(this.buildGrid);
    }

    // Raycast to terrain for placement
    raycaster.setFromCamera({ x: 0, y: 0 }, camera);
    const intersects = raycaster.intersectObjects(scene.children, true);
    for (const hit of intersects) {
      if (hit.object.userData.isTerrain) {
        // Snap to grid
        const snap = 1;
        const px = Math.round(hit.point.x / snap) * snap;
        const pz = Math.round(hit.point.z / snap) * snap;
        const py = hit.point.y;
        this.buildPreviewMesh.position.set(px, py, pz);
        break;
      }
    }
  }

  setSelectedSlot(index) {
    this.selectedSlot = index;
    this.updateUI();
  }

  save() {
    return {
      items: { ...this.items },
      hotbar: [...this.hotbar],
      selectedSlot: this.selectedSlot,
    };
  }

  load(data) {
    if (data) {
      this.items = data.items || {};
      this.hotbar = data.hotbar || new Array(this.hotbarSize).fill(null);
      this.selectedSlot = data.selectedSlot || 0;
      this.updateUI();
    }
  }

  clearBuildPreview(scene) {
    if (this.buildPreviewMesh) {
      scene.remove(this.buildPreviewMesh);
      this.buildPreviewMesh = null;
    }
    if (this.buildGrid) {
      scene.remove(this.buildGrid);
      this.buildGrid = null;
    }
  }
}
