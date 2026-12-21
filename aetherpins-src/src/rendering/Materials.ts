import * as THREE from 'three';

/** Brushed-metal sheet shared by every pin: fine streaks feed both roughness and bump, so the metal reads as
    machined stock instead of a flat colour. Built once, lazily, and only in a browser. */
let brushedTex: THREE.Texture | null = null;
const brushed = (): THREE.Texture | null => {
  if (brushedTex) return brushedTex;
  if (typeof document === 'undefined') return null;
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const streak = Math.sin(y * 1.7 + Math.sin(x * 0.06) * 1.4) * 0.5 + 0.5;
      const v = Math.max(0, Math.min(255, (0.6 + streak * 0.2 + (Math.random() - 0.5) * 0.16) * 255));
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 3);
  t.anisotropy = 4;
  brushedTex = t;
  return t;
};

export type PinKind = 'normal' | 'locked' | 'fragile' | 'door';

/** Pin bodies. Every kind is a different metal, not a different tint: polished gold, gunmetal, oxidised copper,
    anodised cyan. The silhouette carries the meaning (see SceneManager.buildPin), the metal only supports it. */
export const pinMat = (kind: PinKind = 'normal') => {
  const map = brushed();
  const grain = map ? { roughnessMap: map, bumpMap: map, bumpScale: 0.014 } : {};
  const spec =
    kind === 'locked'
      ? { color: 0x8d94a8, metalness: 0.92, roughness: 0.44, emissive: 0x0b0e16, emissiveIntensity: 0.2 }
      : kind === 'fragile'
        ? { color: 0xc06a45, metalness: 0.55, roughness: 0.64, emissive: 0x35120a, emissiveIntensity: 0.25 }
        : kind === 'door'
          ? { color: 0x2fd3e8, metalness: 0.8, roughness: 0.28, emissive: 0x0a4650, emissiveIntensity: 0.45 }
          : { color: 0xffd36b, metalness: 0.95, roughness: 0.26, emissive: 0x3a2400, emissiveIntensity: 0.22 };
  return new THREE.MeshPhysicalMaterial({ ...spec, ...grain, clearcoat: kind === 'fragile' ? 0.12 : 0.55, clearcoatRoughness: 0.28, envMapIntensity: 1.45 });
};

/** Polished steel used for the machined caps, collars and door handles. */
export const pinCapMat = () => new THREE.MeshPhysicalMaterial({ color: 0xfff2cf, metalness: 1, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.6, emissive: 0x2a1e00, emissiveIntensity: 0.2 });

/** Matte dark plate behind every pin, so the silhouette stays readable with 10-15 pins on screen. */
export const pinBackMat = () => new THREE.MeshBasicMaterial({ color: 0x05070f, transparent: true, opacity: 0.5, depthWrite: false });

export const ballMat = (c: number) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.95, envMapIntensity: 1.3, emissive: c, emissiveIntensity: 0.35 });
export const kindMat = (c: number) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.8, roughness: 0.35, envMapIntensity: 1.2 });
export const wallMat = (c = 0x5570d0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.15 });
export const BALL_COLORS = { blue: 0x35a2ff, red: 0xff4a5e, gold: 0xffc83d } as const;
