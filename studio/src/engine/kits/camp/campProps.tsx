// Hero story props for The Can Opener: 1810 forged iron beef cans (solid + cutaway), field knife (intact/snapped),
// heavy cast-iron frying pan, blacksmith hammer & chisel, and official parchment instructions.
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {Build, BOX, CYL, SPH, INK, cv, tex, inkMesh, hullOf, inkMat, type V3} from '../suburb/ink';
import {campMat} from './campMaps';

function canLabelTex(text = 'BOEUF') {
  const c = cv(256, 128),
    g = c.getContext('2d')!;
  g.fillStyle = '#c4baa6';
  g.fillRect(0, 0, 256, 128);
  // Subtle grime & forged iron bands
  g.fillStyle = 'rgba(52,44,40,0.18)';
  g.fillRect(0, 0, 256, 14);
  g.fillRect(0, 114, 256, 14);
  g.fillStyle = '#efe2c4';
  g.fillRect(0, 30, 256, 68);
  g.strokeStyle = INK;
  g.lineWidth = 4;
  g.strokeRect(2, 30, 252, 68);
  g.fillStyle = '#8b241b';
  g.font = '900 32px "Archivo Black", Impact, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const x of [64, 192]) g.fillText(text, x, 64);
  return tex(c);
}

function parchmentTex() {
  const c = cv(512, 340),
    g = c.getContext('2d')!;
  g.fillStyle = '#eedcb8';
  g.fillRect(0, 0, 512, 340);
  // Aged vignette & creases
  const gr = g.createRadialGradient(256, 170, 80, 256, 170, 300);
  gr.addColorStop(0, 'rgba(255,248,230,0.35)');
  gr.addColorStop(1, 'rgba(130,96,58,0.35)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 340);
  g.strokeStyle = '#5a3a22';
  g.lineWidth = 5;
  g.strokeRect(16, 16, 480, 308);
  g.lineWidth = 2;
  g.strokeRect(24, 24, 464, 292);
  g.fillStyle = '#2c1e16';
  g.textAlign = 'center';
  g.font = '900 22px Georgia, serif';
  g.fillText('INSTRUCTIONS OFFICIELLES — 1810', 256, 66);
  g.fillStyle = '#8b241b';
  g.fillRect(90, 84, 332, 3);
  g.fillStyle = '#241726';
  g.font = '900 30px "Archivo Black", Impact, sans-serif';
  g.fillText('CUT OPEN WITH', 256, 150);
  g.fillText('A HAMMER & CHISEL', 256, 198);
  // Small ink sketch line
  g.strokeStyle = '#5a3a22';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(140, 255);
  g.lineTo(372, 255);
  g.stroke();
  return tex(c);
}

const CAN_ASSETS = (() => {
  if (typeof document === 'undefined') return null as any;
  const bodyGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.21, 28);
  const rimGeo = new THREE.TorusGeometry(0.096, 0.0085, 10, 28);
  rimGeo.rotateX(Math.PI / 2);
  const lidGeo = new THREE.CylinderGeometry(0.092, 0.092, 0.012, 28);
  const dotGeo = new THREE.SphereGeometry(0.014, 12, 8);

  const ironMat = campMat('metal', {color: '#889098', roughness: 0.32, metalness: 0.92}, {k: 'forgedIron', normal: 1.4, ao: 0.9});
  const rimMat = campMat('metal', {color: '#adb5be', roughness: 0.24, metalness: 0.96}, {k: 'forgedIron', normal: 1.0});
  const labelMat = campMat('can', {map: canLabelTex('BOEUF'), roughness: 0.55, metalness: 0.25}, {k: 'forgedIron', normal: 0.6});

  const ink = inkMat();
  return {
    bodyGeo,
    rimGeo,
    lidGeo,
    dotGeo,
    ironMat,
    rimMat,
    labelMat,
    ink,
    bodyInk: hullOf(bodyGeo),
    lidInk: hullOf(lidGeo),
  };
})();

/** Hero 1810 Forged Iron Beef Can (~19 cm tall, 19 cm wide so it reads clearly at camera scale) */
export const HeroBeefCan: React.FC<{p: V3; ry?: number; scale?: number; tilt?: [number, number, number]}> = ({
  p,
  ry = 0,
  scale = 1,
  tilt = [0, 0, 0],
}) => (
  <group position={p} rotation={[tilt[0], ry + tilt[1], tilt[2]]} scale={scale}>
    <group position={[0, 0.105, 0]}>
      <mesh geometry={CAN_ASSETS.bodyGeo} material={CAN_ASSETS.labelMat} castShadow receiveShadow />
      <mesh geometry={CAN_ASSETS.bodyInk} material={CAN_ASSETS.ink} />
      <mesh geometry={CAN_ASSETS.lidGeo} material={CAN_ASSETS.ironMat} position={[0, 0.104, 0]} castShadow />
      <mesh geometry={CAN_ASSETS.lidGeo} material={CAN_ASSETS.ironMat} position={[0, -0.104, 0]} />
      <mesh geometry={CAN_ASSETS.rimGeo} material={CAN_ASSETS.rimMat} position={[0, 0.105, 0]} castShadow />
      <mesh geometry={CAN_ASSETS.rimGeo} material={CAN_ASSETS.rimMat} position={[0, -0.105, 0]} />
      <mesh geometry={CAN_ASSETS.dotGeo} material={CAN_ASSETS.rimMat} position={[0.02, 0.111, 0.015]} scale={[1, 0.45, 1]} />
    </group>
  </group>
);

/** Hollow heavy cast-iron frying pan prop (LatheGeometry concave bowl + riveted handle) */
export const FryingPan: React.FC<{p: V3; r?: V3; scale?: number}> = ({p, r = [0, 0, 0], scale = 1}) => {
  const objs = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.185, 0.0),
      new THREE.Vector2(0.225, 0.052),
      new THREE.Vector2(0.232, 0.064),
      new THREE.Vector2(0.214, 0.064),
      new THREE.Vector2(0.175, 0.014),
      new THREE.Vector2(0.0, 0.014),
    ];
    const panGeo = new THREE.LatheGeometry(pts, 28);
    const b = new Build();
    b.add('iron', panGeo, '#2b2930', [0, 0, 0], [1, 1, 1], undefined, {uv: 'keep'});
    b.box('iron', '#2b2930', [0.34, 0.078, 0], [0.27, 0.02, 0.036], [0, 0, 0.14]);
    b.add('brass', SPH, '#d8a642', [0.225, 0.066, 0], [0.015, 0.012, 0.015], undefined, {ink: false});
    return b.meshes({
      iron: campMat('metal', {vertexColors: true, roughness: 0.48, metalness: 0.85}, {k: 'castIron', normal: 1.5, ao: 0.9}),
      brass: campMat('brass', {vertexColors: true}),
    });
  }, []);
  return (
    <group position={p} rotation={r} scale={scale}>
      {objs.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  );
};

/** Official Instructions Parchment + Hammer + Chisel resting on a surface */
export const InstructionsAndTools: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => {
  const objs = useMemo(() => {
    const b = new Build();
    // Parchment sheet + rolled curl + red wax seal
    b.quad('paper', [0, 0.006, 0], [0.34, 0.23], [-Math.PI / 2, 0, 0.08]);
    b.add('scroll', CYL, '#e4cea2', [-0.17, 0.015, 0.01], [0.015, 0.235, 0.015], [Math.PI / 2, 0, 0.08]);
    b.add('wax', CYL, '#9e2620', [0.11, 0.01, 0.075], [0.024, 0.008, 0.024]);
    // Blacksmith hammer
    b.box('wood', '#6c482c', [0.24, 0.018, -0.02], [0.026, 0.024, 0.28], [0, -0.35, 0]);
    b.box('iron', '#484d56', [0.29, 0.028, -0.13], [0.1, 0.048, 0.048], [0, -0.35, 0]);
    // Steel cold chisel
    b.add('iron', CYL, '#7a808a', [-0.24, 0.014, 0.02], [0.012, 0.2, 0.012], [Math.PI / 2, 0, 0.28]);
    b.box('iron', '#9ea6b0', [-0.268, 0.014, 0.115], [0.026, 0.008, 0.03], [0, -0.28, 0]);
    return b.meshes(
      {
        paper: campMat('paint', {map: parchmentTex(), roughness: 0.9}, {k: 'parchment', normal: 0.8}),
        scroll: campMat('paint', {vertexColors: true, roughness: 0.9}, {k: 'parchment', normal: 0.8}),
        wax: campMat('plastic', {vertexColors: true, roughness: 0.35}),
        wood: campMat('wood', {vertexColors: true}, {k: 'crateWood', normal: 1.0}),
        iron: campMat('metal', {vertexColors: true, roughness: 0.34, metalness: 0.9}, {k: 'forgedIron', normal: 1.3}),
      },
      ['paper'],
    );
  }, []);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {objs.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  );
};

const KNIFE_MATS = (() => {
  if (typeof document === 'undefined') return null as any;
  return {
    wood: campMat('wood', {color: '#6b4228', roughness: 0.72}, {k: 'crateWood', normal: 1.0}),
    brass: campMat('brass', {color: '#e0b24a'}),
    steel: campMat('metal', {color: '#d2dae2', roughness: 0.22, metalness: 0.94}, {k: 'forgedIron', normal: 0.8}),
    guard: campMat('metal', {color: '#7a828c', roughness: 0.34, metalness: 0.9}, {k: 'forgedIron', normal: 1.1}),
    spark: new THREE.MeshBasicMaterial({color: new THREE.Color(3.2, 2.5, 1.1)}),
  };
})();

/** 1810 Field Knife (intact or snapped mid-blade, with optional blade bend under pry strain). Tip lies along +Y from y=0. */
export const FieldKnife: React.FC<{
  p: V3;
  r?: V3;
  scale?: number;
  bend?: number;
  snapped?: boolean;
  tipP?: V3;
  tipR?: V3;
}> = ({p, r = [0, 0, 0], scale = 1, bend = 0, snapped = false, tipP, tipR = [0, 0, 0]}) => {
  const parts = useMemo(() => {
    const gripGeo = new THREE.BoxGeometry(0.024, 0.135, 0.032);
    const guardGeo = new THREE.BoxGeometry(0.032, 0.014, 0.048);
    const rivetGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.028, 10);
    rivetGeo.rotateZ(Math.PI / 2);
    const proxGeo = new THREE.BoxGeometry(0.005, 0.092, 0.026);
    // Distal tapered blade tip (0.095 m long along +Y)
    const tipShape = new THREE.Shape();
    tipShape.moveTo(-0.013, 0);
    tipShape.lineTo(0.013, 0);
    tipShape.lineTo(0.011, 0.055);
    tipShape.lineTo(0.0, 0.098);
    tipShape.lineTo(-0.011, 0.045);
    tipShape.closePath();
    const tipGeo = new THREE.ExtrudeGeometry(tipShape, {depth: 0.005, bevelEnabled: false});
    tipGeo.translate(0, 0, -0.0025);
    tipGeo.rotateY(Math.PI / 2);
    return {
      gripGeo,
      guardGeo,
      rivetGeo,
      proxGeo,
      tipGeo,
      gripInk: hullOf(gripGeo),
      guardInk: hullOf(guardGeo),
      proxInk: hullOf(proxGeo),
      tipInk: hullOf(tipGeo),
      ink: inkMat(),
    };
  }, []);

  return (
    <group>
      <group position={p} rotation={r} scale={scale}>
        {/* Handle + brass rivets + bolster guard (extends along -Y from bolster at y=0.149) */}
        <mesh geometry={parts.gripGeo} material={KNIFE_MATS.wood} position={[0, 0.23, 0]} castShadow />
        <mesh geometry={parts.gripInk} material={parts.ink} position={[0, 0.23, 0]} />
        <mesh geometry={parts.rivetGeo} material={KNIFE_MATS.brass} position={[0, 0.205, 0]} />
        <mesh geometry={parts.rivetGeo} material={KNIFE_MATS.brass} position={[0, 0.255, 0]} />
        <mesh geometry={parts.guardGeo} material={KNIFE_MATS.guard} position={[0, 0.158, 0]} castShadow />
        <mesh geometry={parts.guardInk} material={parts.ink} position={[0, 0.158, 0]} />
        {/* Proximal blade stub (from bolster y=0.15 downward toward tip at y=0) */}
        <group position={[0, 0.152, 0]} rotation={[0, 0, bend * 0.45]}>
          <mesh geometry={parts.proxGeo} material={KNIFE_MATS.steel} position={[0, -0.046, 0]} castShadow />
          <mesh geometry={parts.proxInk} material={parts.ink} position={[0, -0.046, 0]} />
          {!snapped && (
            <group position={[0, -0.092, 0]} rotation={[Math.PI, 0, bend]}>
              <mesh geometry={parts.tipGeo} material={KNIFE_MATS.steel} castShadow />
              <mesh geometry={parts.tipInk} material={parts.ink} />
            </group>
          )}
        </group>
      </group>
      {snapped && tipP && (
        <group position={tipP} rotation={tipR} scale={scale}>
          <mesh geometry={parts.tipGeo} material={KNIFE_MATS.steel} castShadow />
          <mesh geometry={parts.tipInk} material={parts.ink} />
        </group>
      )}
    </group>
  );
};

/** Brief metallic spark burst when a blade snaps against forged iron */
export const SnapSparks: React.FC<{p: V3; progress: number}> = ({p, progress}) => {
  const geo = useMemo(() => new THREE.OctahedronGeometry(0.012, 0), []);
  if (progress <= 0 || progress >= 1) return null;
  const rays: [number, number, number][] = [
    [1.1, 0.9, 0.4],
    [-1.0, 1.1, 0.5],
    [0.5, 1.3, -0.9],
    [-0.7, 0.8, 1.0],
    [1.2, 0.3, -0.6],
  ];
  const sc = 1 - progress * 0.85;
  return (
    <group position={p}>
      {rays.map(([vx, vy, vz], i) => (
        <mesh
          key={i}
          geometry={geo}
          material={KNIFE_MATS.spark}
          position={[vx * progress * 0.22, vy * progress * 0.22 - 0.12 * progress * progress, vz * progress * 0.22]}
          scale={[sc, sc * 1.6, sc]}
          rotation={[i, progress * 6, i * 0.7]}
        />
      ))}
    </group>
  );
};

const BOOT_MATS = (() => {
  if (typeof document === 'undefined') return null as any;
  return {
    leather: campMat('rubber', {color: '#2b1e1c', roughness: 0.58}, {k: 'leather', normal: 1.1}),
    sole: campMat('rubber', {color: '#1b1416', roughness: 0.75}, {k: 'forgedIron', normal: 0.8}),
    pant: campMat('wall', {color: '#e8dec8', roughness: 0.85}, {k: 'tentCanvas', normal: 0.9}),
    brass: campMat('brass', {color: '#e0b24a'}),
    gap: new THREE.MeshBasicMaterial({color: '#642024'}),
    dust: new THREE.MeshBasicMaterial({color: '#dfd0b4', transparent: true, opacity: 0.42, depthWrite: false}),
    star: new THREE.MeshBasicMaterial({color: new THREE.Color(2.9, 2.1, 0.45)}),
  };
})();

/** 1810 French Military Leather Boot (sculpted anatomical ExtrudeGeometry profile, heel, sole, cuff, and flapping front sole) */
export const MilitaryBoot: React.FC<{p: V3; r?: V3; scale?: number; soleFlap?: number; hideLeg?: boolean}> = ({
  p,
  r = [0, 0, 0],
  scale = 1,
  soleFlap = 0,
  hideLeg = false,
}) => {
  const parts = useMemo(() => {
    // 1. Sculpted boot upper silhouette in YZ (drawn in XY then rotated Y +90° so +X_2D -> +Z_3D forward!)
    const upperShape = new THREE.Shape();
    upperShape.moveTo(-0.095, 0.042);
    // Heel counter & Achilles curve up to calf cuff
    upperShape.bezierCurveTo(-0.112, 0.08, -0.095, 0.14, -0.082, 0.22);
    upperShape.quadraticCurveTo(-0.078, 0.275, -0.084, 0.305);
    // Top flared cuff rim (slightly higher in front)
    upperShape.quadraticCurveTo(-0.02, 0.295, 0.036, 0.312);
    // Front shin down to curved instep & vamp
    upperShape.quadraticCurveTo(0.032, 0.22, 0.038, 0.165);
    upperShape.bezierCurveTo(0.055, 0.132, 0.105, 0.112, 0.155, 0.095);
    // Sculpted rounded toe cap
    upperShape.bezierCurveTo(0.205, 0.085, 0.224, 0.062, 0.214, 0.034);
    upperShape.quadraticCurveTo(0.205, 0.025, 0.18, 0.025);
    // Sole seam back through subtle arch waist to heel
    upperShape.lineTo(0.035, 0.026);
    upperShape.quadraticCurveTo(0.0, 0.04, -0.03, 0.042);
    upperShape.closePath();

    const upperGeo = new THREE.ExtrudeGeometry(upperShape, {
      depth: 0.072,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.016,
      bevelSegments: 4,
      curveSegments: 16,
    });
    upperGeo.translate(0, 0, -0.036);
    upperGeo.rotateY(-Math.PI / 2);

    // 2. Stacked contoured heel block
    const heelShape = new THREE.Shape();
    heelShape.moveTo(-0.106, 0.0);
    heelShape.lineTo(-0.026, 0.0);
    heelShape.quadraticCurveTo(-0.022, 0.022, -0.03, 0.044);
    heelShape.lineTo(-0.102, 0.044);
    heelShape.quadraticCurveTo(-0.11, 0.022, -0.106, 0.0);
    const heelGeo = new THREE.ExtrudeGeometry(heelShape, {
      depth: 0.078,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.008,
      bevelSegments: 3,
    });
    heelGeo.translate(0, 0, -0.039);
    heelGeo.rotateY(-Math.PI / 2);

    // 3. Contoured front sole (hinged at z = -0.022, y = 0.025)
    const soleShape = new THREE.Shape();
    soleShape.moveTo(0.0, -0.016);
    soleShape.lineTo(0.215, -0.016);
    soleShape.quadraticCurveTo(0.242, -0.004, 0.236, 0.008);
    soleShape.lineTo(0.0, 0.008);
    soleShape.closePath();
    const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.082,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.007,
      bevelSegments: 3,
    });
    soleGeo.translate(0, 0, -0.041);
    soleGeo.rotateY(-Math.PI / 2);

    // 4. Flared trouser leg / gaiter entering cuff + leather top cuff collar + ankle strap & brass buckle
    const pantGeo = new THREE.CylinderGeometry(0.056, 0.052, 0.19, 18);
    const cuffGeo = new THREE.CylinderGeometry(0.068, 0.062, 0.048, 18);
    const strapGeo = new THREE.TorusGeometry(0.062, 0.008, 8, 20);
    strapGeo.rotateX(Math.PI / 2);
    const buckleGeo = new THREE.BoxGeometry(0.022, 0.026, 0.022);
    const gapGeo = new THREE.BoxGeometry(0.09, 0.016, 0.16);

    return {
      upperGeo,
      heelGeo,
      soleGeo,
      pantGeo,
      cuffGeo,
      strapGeo,
      buckleGeo,
      gapGeo,
      upperInk: hullOf(upperGeo),
      heelInk: hullOf(heelGeo),
      soleInk: hullOf(soleGeo),
      pantInk: hullOf(pantGeo),
      cuffInk: hullOf(cuffGeo),
      ink: inkMat(),
    };
  }, []);

  return (
    <group position={p} rotation={r} scale={scale}>
      {/* Trouser leg entering boot cuff (hidden when showing an empty discarded boot) */}
      {!hideLeg && (
        <>
          <mesh geometry={parts.pantGeo} material={BOOT_MATS.pant} position={[0, 0.38, -0.026]} castShadow />
          <mesh geometry={parts.pantInk} material={parts.ink} position={[0, 0.38, -0.026]} />
        </>
      )}
      {/* Sculpted leather boot upper */}
      <mesh geometry={parts.upperGeo} material={BOOT_MATS.leather} castShadow />
      <mesh geometry={parts.upperInk} material={parts.ink} />
      {/* Folded leather cuff collar + ankle buckle strap */}
      <mesh geometry={parts.cuffGeo} material={BOOT_MATS.leather} position={[0, 0.295, -0.025]} scale={[0.96, 1, 1.12]} castShadow />
      <mesh geometry={parts.cuffInk} material={parts.ink} position={[0, 0.295, -0.025]} scale={[0.96, 1, 1.12]} />
      <mesh geometry={parts.strapGeo} material={BOOT_MATS.sole} position={[0, 0.165, -0.022]} scale={[0.95, 1, 1.16]} />
      <mesh geometry={parts.buckleGeo} material={BOOT_MATS.brass} position={[0.058, 0.165, -0.018]} />
      {/* Contoured stacked heel */}
      <mesh geometry={parts.heelGeo} material={BOOT_MATS.sole} castShadow />
      <mesh geometry={parts.heelInk} material={parts.ink} />
      {/* Inner sole mouth visible when sole rips open */}
      {soleFlap > 0.02 && <mesh geometry={parts.gapGeo} material={BOOT_MATS.gap} position={[0, 0.026, 0.095]} />}
      {/* Hinged curved front sole */}
      <group position={[0, 0.02, -0.022]} rotation={[soleFlap, 0, 0]}>
        <mesh geometry={parts.soleGeo} material={BOOT_MATS.sole} castShadow />
        <mesh geometry={parts.soleInk} material={parts.ink} />
      </group>
    </group>
  );
};

/** Radial ground dust puff on heavy stomp impact */
export const ImpactDust: React.FC<{p: V3; progress: number}> = ({p, progress}) => {
  const geo = useMemo(() => new THREE.IcosahedronGeometry(0.055, 1), []);
  if (progress <= 0 || progress >= 1) return null;
  const sc = (0.7 + progress * 1.4) * (1 - progress * 0.75);
  return (
    <group position={p}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        const r = 0.08 + progress * 0.28;
        return (
          <mesh
            key={i}
            geometry={geo}
            material={BOOT_MATS.dust}
            position={[Math.cos(a) * r, 0.03 + Math.sin(progress * Math.PI) * 0.07, Math.sin(a) * r]}
            scale={[sc * 1.3, sc * 0.85, sc * 1.3]}
            rotation={[i, progress * 3, 0]}
          />
        );
      })}
    </group>
  );
};

/** Orbiting comic pain stars for a bruised character */
export const PainStars: React.FC<{p: V3; t: number}> = ({p, t}) => {
  const geo = useMemo(() => new THREE.OctahedronGeometry(0.028, 0), []);
  return (
    <group position={p}>
      {[0, 1, 2].map((i) => {
        const a = t * 5.2 + (i * Math.PI * 2) / 3;
        return (
          <mesh
            key={i}
            geometry={geo}
            material={BOOT_MATS.star}
            position={[Math.cos(a) * 0.26, 0.04 * Math.sin(a * 2), Math.sin(a) * 0.14]}
            rotation={[t * 4 + i, t * 5, 0]}
            scale={[1, 1.35, 0.45]}
          />
        );
      })}
    </group>
  );
};

/** Cutaway 1810 Forged Iron Beef Can: thick walled cross-section + sliding front wedge + stewed beef interior */
export const CutawayBeefCan: React.FC<{p: V3; ry?: number; scale?: number; cutOpen?: number}> = ({
  p,
  ry = 0,
  scale = 1,
  cutOpen = 1,
}) => {
  const parts = useMemo(() => {
    const rOut = 0.095;
    const rIn = 0.073; // 2.2 cm exaggerated cartoon-readable thick iron shell
    const h = 0.21;
    // Main 245° outer/inner curved iron shell + open-front top/bottom arc lids
    const mainStart = 0.92;
    const mainLen = Math.PI * 2 - 1.75;
    const mainOuter = new THREE.CylinderGeometry(rOut, rOut, h, 24, 1, true, mainStart, mainLen);
    const mainInner = new THREE.CylinderGeometry(rIn, rIn, h - 0.02, 24, 1, true, mainStart, mainLen);
    mainInner.scale(-1, 1, 1);

    const arcLidGeo = new THREE.CylinderGeometry(rOut, rOut, 0.012, 24, 1, false, mainStart, mainLen);
    const rimArc = new THREE.TorusGeometry(rOut, 0.0085, 10, 24, mainLen);
    rimArc.rotateX(-Math.PI / 2);
    rimArc.rotateY(mainStart - Math.PI / 2);

    // Cutaway cross-section wall faces at the two cut angles (mainStart and mainStart + mainLen)
    const wallGeo = new THREE.BoxGeometry(rOut - rIn, h, 0.008);

    // Beef stew interior core
    const beefGeo = new THREE.CylinderGeometry(rIn - 0.002, rIn - 0.002, h * 0.72, 20);
    const chunkGeo = new THREE.DodecahedronGeometry(0.022, 0);

    // Sliding front-right cutaway wedge (100° arc)
    const wedgeStart = mainStart + mainLen;
    const wedgeLen = 1.75;
    const wedgeOuter = new THREE.CylinderGeometry(rOut, rOut, h, 14, 1, false, wedgeStart, wedgeLen);

    const ironMat = campMat('metal', {color: '#6b737d', roughness: 0.36, metalness: 0.92}, {k: 'forgedIron', normal: 1.5, ao: 0.9});
    const cutSteelMat = campMat('metal', {color: '#cfd7e0', roughness: 0.2, metalness: 0.96}, {k: 'forgedIron', normal: 0.7});
    const gravyMat = campMat('plastic', {color: '#7a3520', roughness: 0.22});
    const meatMat = campMat('paint', {color: '#9e472b', roughness: 0.75}, {k: 'stone', normal: 0.9});
    const fatMat = campMat('paint', {color: '#d9a45b', roughness: 0.65});

    return {
      rMid: (rOut + rIn) * 0.5,
      h,
      mainStart,
      wedgeStart,
      mainLen,
      mainOuter,
      mainInner,
      arcLidGeo,
      rimArc,
      wallGeo,
      beefGeo,
      chunkGeo,
      wedgeOuter,
      wedgeInk: hullOf(wedgeOuter),
      ironMat,
      cutSteelMat,
      gravyMat,
      meatMat,
      fatMat,
    };
  }, []);

  const k = Math.max(0, Math.min(1, cutOpen));
  const slideX = -0.14 * k;
  const slideZ = 0.12 * k;
  const slideRy = -0.35 * k;
  const cutA0 = parts.mainStart;
  const cutA1 = parts.mainStart + parts.mainLen;

  return (
    <group position={p} rotation={[0, ry, 0]} scale={scale}>
      <group position={[0, 0.105, 0]}>
        {/* Main thick forged-iron shell & BOEUF exterior */}
        <mesh geometry={parts.mainOuter} material={CAN_ASSETS.labelMat} castShadow receiveShadow />
        <mesh geometry={parts.mainInner} material={parts.ironMat} receiveShadow />
        <mesh geometry={parts.arcLidGeo} material={CAN_ASSETS.ironMat} position={[0, -0.104, 0]} />
        <mesh geometry={parts.arcLidGeo} material={CAN_ASSETS.ironMat} position={[0, 0.104, 0]} castShadow />
        <mesh geometry={parts.rimArc} material={CAN_ASSETS.rimMat} position={[0, -0.105, 0]} />
        <mesh geometry={parts.rimArc} material={CAN_ASSETS.rimMat} position={[0, 0.105, 0]} castShadow />

        {/* Bright machined thick iron cross-section walls exposed by the cutaway */}
        {[cutA0, cutA1].map((ang, idx) => (
          <mesh
            key={idx}
            geometry={parts.wallGeo}
            material={parts.cutSteelMat}
            position={[Math.sin(ang) * parts.rMid, 0, Math.cos(ang) * parts.rMid]}
            rotation={[0, ang + Math.PI / 2, 0]}
            castShadow
          />
        ))}

        {/* Rich beef & gravy interior */}
        <mesh geometry={parts.beefGeo} material={parts.gravyMat} position={[0, -0.02, 0]} />
        {[
          [0.025, 0.055, 0.03, 1.1, false],
          [-0.02, 0.058, 0.025, 0.9, true],
          [0.01, 0.06, -0.02, 1.0, false],
          [0.035, 0.015, 0.035, 1.05, true],
          [-0.01, 0.02, 0.042, 0.95, false],
        ].map(([x, y, z, sc, isVeg], i) => (
          <mesh
            key={i}
            geometry={parts.chunkGeo}
            material={isVeg ? parts.fatMat : parts.meatMat}
            position={[x as number, y as number, z as number]}
            scale={sc as number}
            rotation={[i * 0.7, i * 1.1, 0]}
          />
        ))}

        {/* Sliding front-right cutaway wedge */}
        <group position={[slideX, 0, slideZ]} rotation={[0, slideRy, 0]}>
          <mesh geometry={parts.wedgeOuter} material={CAN_ASSETS.labelMat} castShadow />
          <mesh geometry={parts.wedgeInk} material={CAN_ASSETS.ink} />
        </group>
      </group>
    </group>
  );
};

/** Heavy forged wrought-iron boiler/can-making plate with beveled rim, corner rivets, and optional hot-forge glow */
export const ForgedIronPlate: React.FC<{p: V3; r?: V3; scale?: number; glow?: number}> = ({
  p,
  r = [0, 0, 0],
  scale = 1,
  glow = 0,
}) => {
  const parts = useMemo(() => {
    const plateGeo = new THREE.BoxGeometry(0.24, 0.028, 0.19);
    const bevelGeo = new THREE.BoxGeometry(0.252, 0.014, 0.202);
    const rivetGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.034, 10);
    const hotGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.031, 18);

    const ironMat = campMat('metal', {color: '#5c646e', roughness: 0.34, metalness: 0.92}, {k: 'forgedIron', normal: 1.6, ao: 0.9});
    const rimMat = campMat('metal', {color: '#9aa4af', roughness: 0.25, metalness: 0.96}, {k: 'forgedIron', normal: 1.1});

    return {
      plateGeo,
      bevelGeo,
      rivetGeo,
      hotGeo,
      plateInk: hullOf(bevelGeo),
      ironMat,
      rimMat,
      ink: inkMat(),
    };
  }, []);

  const hotMat = useMemo(
    () =>
      glow > 0.02
        ? new THREE.MeshBasicMaterial({
            color: new THREE.Color(2.8 * glow + 0.3, 1.05 * glow + 0.1, 0.18 * glow),
            transparent: true,
            opacity: Math.min(0.9, glow),
          })
        : null,
    [Math.round(glow * 20)],
  );

  return (
    <group position={p} rotation={r} scale={scale}>
      <group position={[0, 0.014, 0]}>
        <mesh geometry={parts.plateGeo} material={parts.ironMat} castShadow receiveShadow />
        <mesh geometry={parts.bevelGeo} material={parts.rimMat} castShadow receiveShadow />
        <mesh geometry={parts.plateInk} material={parts.ink} />
        {[
          [-0.095, -0.072],
          [0.095, -0.072],
          [-0.095, 0.072],
          [0.095, 0.072],
        ].map(([rx, rz], i) => (
          <mesh key={i} geometry={parts.rivetGeo} material={parts.rimMat} position={[rx, 0.002, rz]} castShadow />
        ))}
        {hotMat && <mesh geometry={parts.hotGeo} material={hotMat} position={[0, 0.001, 0]} />}
      </group>
    </group>
  );
};

/** Heavy blacksmith forging hammer (pivoted from handle end so z-rotation swings the iron head down onto target) */
export const BlacksmithHammer: React.FC<{p: V3; r?: V3; scale?: number; snapped?: boolean}> = ({p, r = [0, 0, 0], scale = 1, snapped = false}) => {
  const intactObjs = useMemo(() => {
    const b = new Build();
    // Wooden handle along +X from head at x=-0.34 to grip at x=0
    b.box('wood', '#6c482c', [-0.17, 0.0, 0], [0.34, 0.026, 0.028]);
    // Heavy forged hammer head at x=-0.34
    b.box('iron', '#4b515b', [-0.34, 0.0, 0], [0.068, 0.125, 0.068]);
    b.box('steel', '#aeb7c2', [-0.34, -0.06, 0], [0.062, 0.016, 0.062]);
    return b.meshes({
      wood: campMat('wood', {vertexColors: true}, {k: 'crateWood', normal: 1.1}),
      iron: campMat('metal', {vertexColors: true, roughness: 0.34, metalness: 0.92}, {k: 'forgedIron', normal: 1.4}),
      steel: campMat('metal', {vertexColors: true, roughness: 0.22, metalness: 0.96}, {k: 'forgedIron', normal: 0.8}),
    });
  }, []);
  const snappedObjs = useMemo(() => {
    const b = new Build();
    // Snapped stub of wooden handle attached to head + detached broken handle piece
    b.box('wood', '#6c482c', [-0.27, 0.0, 0], [0.14, 0.026, 0.028]);
    b.box('wood', '#9c6e46', [-0.195, 0.0, 0], [0.014, 0.022, 0.024], [0, 0, 0.35], {ink: false});
    b.box('iron', '#4b515b', [-0.34, 0.0, 0], [0.068, 0.125, 0.068]);
    b.box('steel', '#aeb7c2', [-0.34, -0.06, 0], [0.062, 0.016, 0.062]);
    return b.meshes({
      wood: campMat('wood', {vertexColors: true}, {k: 'crateWood', normal: 1.1}),
      iron: campMat('metal', {vertexColors: true, roughness: 0.34, metalness: 0.92}, {k: 'forgedIron', normal: 1.4}),
      steel: campMat('metal', {vertexColors: true, roughness: 0.22, metalness: 0.96}, {k: 'forgedIron', normal: 0.8}),
    });
  }, []);
  const objs = snapped ? snappedObjs : intactObjs;
  return (
    <group position={p} rotation={r} scale={scale}>
      {objs.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  );
};

/** 1810 Forged Steel Cold Chisel (beveled tip at y=0, octagonal shaft, mushroomed struck cap at y=0.21) */
export const ColdChisel: React.FC<{p: V3; r?: V3; scale?: number}> = ({p, r = [0, 0, 0], scale = 1}) => {
  const objs = useMemo(() => {
    const b = new Build();
    // Sharp beveled cutting wedge at bottom (y = 0 .. 0.055)
    const tipGeo = new THREE.CylinderGeometry(0.013, 0.002, 0.055, 6);
    b.add('steel', tipGeo, '#c8d2dc', [0, 0.0275, 0], [1.15, 1, 0.45], undefined, {uv: 'keep'});
    // Forged dark octagonal shaft (y = 0.055 .. 0.195)
    const shaftGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.14, 8);
    b.add('iron', shaftGeo, '#5c6470', [0, 0.125, 0], [1, 1, 1], undefined, {uv: 'keep'});
    // Mushroomed struck crown cap (y = 0.195 .. 0.212)
    const capGeo = new THREE.CylinderGeometry(0.016, 0.013, 0.017, 10);
    b.add('steel', capGeo, '#aab4c0', [0, 0.2035, 0], [1, 1, 1], undefined, {uv: 'keep'});
    return b.meshes({
      iron: campMat('metal', {vertexColors: true, roughness: 0.36, metalness: 0.92}, {k: 'forgedIron', normal: 1.4}),
      steel: campMat('metal', {vertexColors: true, roughness: 0.22, metalness: 0.96}, {k: 'forgedIron', normal: 0.8}),
    });
  }, []);
  return (
    <group position={p} rotation={r} scale={scale}>
      {objs.map((o, i) => (
        <primitive key={i} object={o} />
      ))}
    </group>
  );
};

