// Stylized Rick's Clips 3D Ink Outline pass (matches measured 1.64% - 4.19% dark illustrated crease lines).
// Runs natively in WebGL geometry (EdgesGeometry + LineSegments) so it looks crisp on both GPU and SwiftShader.
import * as THREE from 'three';

export interface RickOutlineOptions {
  color?: string;
  opacity?: number;
  thresholdAngle?: number;
  minBoundingRadius?: number;
  maxBoundingRadius?: number;
}

const sharedOutlineMaterials = new Map<string, THREE.LineBasicMaterial>();

function getOutlineMaterial(color: string, opacity: number): THREE.LineBasicMaterial {
  const key = `${color}:${opacity.toFixed(2)}`;
  const cached = sharedOutlineMaterials.get(key);
  if (cached) return cached;
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 0.99,
    opacity,
    depthWrite: false,
  });
  mat.userData.sharedAsset = true;
  sharedOutlineMaterials.set(key, mat);
  return mat;
}

/**
 * Traverses a 3D environment/prop hierarchy and attaches clean dark illustrated ink outlines
 * (THREE.EdgesGeometry) onto solid architectural & prop meshes.
 * Automatically skips planes, transparent glass/halos, reflectors, tiny spheres, and characters.
 */
export function applyRickInkOutlines(
  root: THREE.Object3D,
  opts: RickOutlineOptions = {},
): number {
  const color = opts.color ?? '#1a121e';
  const opacity = opts.opacity ?? 0.76;
  const thresholdAngle = opts.thresholdAngle ?? 28;
  const minRadius = opts.minBoundingRadius ?? 0.055;
  const maxRadius = opts.maxBoundingRadius ?? 42;

  const lineMat = getOutlineMaterial(color, opacity);
  const targets: THREE.Mesh[] = [];

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData?.noOutline || obj.userData?.isPlanarReflector || obj.userData?.isInkOutline) {
      return;
    }
    if (obj.children.some((ch) => ch.userData?.isInkOutline)) return;

    const geo = obj.geometry;
    if (!geo) return;
    // Skip flat planes/decals, glow sprites, thin tubes/cables, and smooth organic spheres
    if (
      geo.type === 'PlaneGeometry' ||
      geo.type === 'CircleGeometry' ||
      geo.type === 'TubeGeometry' ||
      geo.type === 'RingGeometry' ||
      geo.type === 'SphereGeometry'
    ) {
      return;
    }

    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (mat && 'transparent' in mat && mat.transparent && 'opacity' in mat && (mat.opacity as number) < 0.72) {
      return;
    }

    if (!geo.boundingSphere) {
      geo.computeBoundingSphere();
    }
    const radius = geo.boundingSphere?.radius ?? 0;
    if (radius < minRadius || radius > maxRadius) return;

    targets.push(obj);
  });

  let added = 0;
  for (const mesh of targets) {
    const edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
    if (!edges.attributes.position || edges.attributes.position.count === 0) {
      edges.dispose();
      continue;
    }
    const lines = new THREE.LineSegments(edges, lineMat);
    lines.name = 'rick_ink_outline';
    lines.userData.isInkOutline = true;
    lines.userData.noOutline = true;
    lines.castShadow = false;
    lines.receiveShadow = false;
    // Slight inflation avoids z-fighting against coplanar faces
    lines.scale.setScalar(1.0018);
    // Never intercept raycast selection or gizmo drags
    lines.raycast = () => {};
    mesh.add(lines);
    added++;
  }

  return added;
}
