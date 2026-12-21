import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
export function addLights(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
  scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x1a2040, 1.1));
  const d = new THREE.DirectionalLight(0xffffff, 2.6); d.position.set(-4, 8, 9); d.castShadow = true;
  d.shadow.mapSize.set(1024, 1024); d.shadow.radius = 4; d.shadow.bias = -0.0005;
  Object.assign(d.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 30 });
  scene.add(d);
  return d;
}
 
