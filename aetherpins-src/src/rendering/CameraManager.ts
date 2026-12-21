import * as THREE from 'three';
const W = 7.5, H = 10.9, CY = 0.25;
export class CameraManager {
  camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 100);
  private dist = 14;
  fit(aspect: number) {
    this.camera.aspect = aspect;
    const t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    this.dist = Math.max(H / 2 / t, W / 2 / (t * aspect)) * 1.0 + 0.02; // fills the frame; the fit maths already guarantees nothing is cropped
    this.camera.updateProjectionMatrix();
  }
  update(time: number) { // gentle sway
    this.camera.position.set(Math.sin(time * 0.35) * 0.22, CY + 0.15 + Math.cos(time * 0.27) * 0.08, this.dist);
    this.camera.lookAt(0, CY, 0);
  }
}
 
