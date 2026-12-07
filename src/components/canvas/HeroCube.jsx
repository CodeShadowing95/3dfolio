"use client";

/* eslint-disable react-hooks/immutability -- les objets three.js (caméra, cubes, matériaux) sont modifiés à chaque image, c'est le fonctionnement normal d'une scène 3D */

import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import useInViewport from "../../hooks/useInViewport";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import BrandMark from "../BrandMark";

// Rubik's Cube « PN » : mélangé à l'ouverture, il se résout seul et révèle le logo
// (P sur la face gauche, N sur la face droite, dégradé de la charte sur le dessus).
// Les faces cachées portent « </> » et « IA ». Tout est dessiné dans le code : aucun modèle à télécharger.

const TEXTURE_SIZE = 384;
const BODY = "#0b0920";
const MOVES = 12; // nombre de coups du mélange, donc de la résolution
const MOVE_SECONDS = 0.25;
const SPARKS = 90;
// Plateau et texte courbe posé dessus
const PLATE_RADIUS = 3.2;
const CAPTION_INNER = 2.38;
const CAPTION_OUTER = 3.02;
const CAPTION_ARC = (130 * Math.PI) / 180;
const CAPTION_WIDTH = 1536;
const CAPTION_HEIGHT = 160;

// Ce que porte chaque face : [texte, couleur de fond]. « gradient » = dégradé de la charte.
const FACE_ART = [
  ["P", "#6d3fe0"], // devant gauche (+z)
  ["N", "#3b2a9c"], // devant droite (+x)
  ["gradient", ""], // dessus (+y)
  ["</>", "#0e7490"], // cachée (-z)
  ["IA", "#a21caf"], // cachée (-x)
  ["", "#b79cff"], // dessous (-y)
];

const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

// Position de la souris sur toute la page (-1 à 1)
const pointer = { x: 0, y: 0 };
// Partagé entre la page et la scène : le glissement en cours sur le cube et la fonction qui remélange
const interaction = { yaw: 0, dragging: false, startX: 0, startYaw: 0, moved: 0, scramble: () => {} };

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);

const roundedRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// Dessine une face entière (lettre comprise), puis la découpe en 9 pastilles arrondies
// avec un reflet en diagonale : c'est ce qui donne l'aspect « verre ».
const paintFace = (canvas, [text, background], fontFamily) => {
  const S = TEXTURE_SIZE;
  const art = document.createElement("canvas");
  art.width = S;
  art.height = S;
  const a = art.getContext("2d");
  if (text === "gradient") {
    const gradient = a.createLinearGradient(0, S, S, 0);
    gradient.addColorStop(0, "#22d3ee");
    gradient.addColorStop(1, "#804dee");
    a.fillStyle = gradient;
  } else {
    a.fillStyle = background;
  }
  a.fillRect(0, 0, S, S);
  if (text && text !== "gradient") {
    const scale = [0, 0.86, 0.62, 0.44][text.length];
    a.font = `700 ${S * scale}px ${fontFamily}`;
    a.textAlign = "center";
    a.textBaseline = "middle";
    a.fillStyle = "#f6f3ff";
    a.fillText(text, S / 2, S * 0.55);
  }

  const ctx = canvas.getContext("2d");
  const cell = S / 3;
  const pad = 6;
  ctx.fillStyle = BODY;
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      const x = i * cell + pad;
      const y = j * cell + pad;
      const w = cell - 2 * pad;
      ctx.save();
      roundedRect(ctx, x, y, w, w, 18);
      ctx.clip();
      ctx.drawImage(art, 0, 0);
      const shine = ctx.createLinearGradient(x, y, x + w, y + w);
      shine.addColorStop(0, "rgba(255,255,255,0.42)");
      shine.addColorStop(0.42, "rgba(255,255,255,0)");
      shine.addColorStop(1, "rgba(5,8,22,0.3)");
      ctx.fillStyle = shine;
      ctx.fillRect(x, y, w, w);
      ctx.restore();
    }
  }
};

// Une pastille : un carré qui n'affiche qu'un neuvième de la texture de sa face
const makeSticker = (material, u, v, position, rotation) => {
  const geometry = new THREE.PlaneGeometry(0.93, 0.93);
  const uv = geometry.attributes.uv;
  const s = 1 / 3;
  uv.setXY(0, u * s, (v + 1) * s);
  uv.setXY(1, (u + 1) * s, (v + 1) * s);
  uv.setXY(2, u * s, v * s);
  uv.setXY(3, (u + 1) * s, v * s);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(rotation[0], rotation[1], 0);
  return mesh;
};

// Construit toute la scène une seule fois : 27 petits cubes, l'ombre, les anneaux et les étincelles
const buildCube = () => {
  const root = new THREE.Group();
  // Décalage vers le haut : le cube et sa plateforme sont ainsi centrés dans le cadre
  root.position.y = 0.55;
  const cube = new THREE.Group();
  root.add(cube);

  const faces = FACE_ART.map((art) => {
    const canvas = document.createElement("canvas");
    canvas.width = TEXTURE_SIZE;
    canvas.height = TEXTURE_SIZE;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.16,
      metalness: 0.3,
      emissive: 0xffffff,
      emissiveMap: texture,
      emissiveIntensity: 0.4,
    });
    return { art, canvas, texture, material };
  });
  const paint = (fontFamily) =>
    faces.forEach((face) => {
      paintFace(face.canvas, face.art, fontFamily);
      face.texture.needsUpdate = true;
    });

  const bodyGeometry = new THREE.BoxGeometry(0.97, 0.97, 0.97);
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: BODY, roughness: 0.6 });
  const cubies = [];
  const h = 0.49;
  const Q = Math.PI / 2;
  for (let x = -1; x <= 1; x += 1) {
    for (let y = -1; y <= 1; y += 1) {
      for (let z = -1; z <= 1; z += 1) {
        const cubie = new THREE.Group();
        cubie.position.set(x, y, z);
        cubie.add(new THREE.Mesh(bodyGeometry, bodyMaterial));
        if (z === 1) cubie.add(makeSticker(faces[0].material, x + 1, y + 1, [0, 0, h], [0, 0]));
        if (x === 1) cubie.add(makeSticker(faces[1].material, 1 - z, y + 1, [h, 0, 0], [0, Q]));
        if (y === 1) cubie.add(makeSticker(faces[2].material, x + 1, 1 - z, [0, h, 0], [-Q, 0]));
        if (z === -1) cubie.add(makeSticker(faces[3].material, 1 - x, y + 1, [0, 0, -h], [0, Math.PI]));
        if (x === -1) cubie.add(makeSticker(faces[4].material, z + 1, y + 1, [-h, 0, 0], [0, -Q]));
        if (y === -1) cubie.add(makeSticker(faces[5].material, x + 1, z + 1, [0, -h, 0], [Q, 0]));
        cube.add(cubie);
        cubies.push(cubie);
      }
    }
  }

  const flat = (geometry, color, opacity) => {
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false })
    );
    mesh.rotation.x = -Q;
    root.add(mesh);
    return mesh;
  };
  // Le plateau : un disque sombre cerclé de cyan, et l'ombre du cube au milieu
  flat(new THREE.CircleGeometry(PLATE_RADIUS, 64), 0x0a0822, 0.55).position.y = -2.51;
  const shadow = flat(new THREE.CircleGeometry(2.3, 48), 0x000000, 0.35);
  shadow.position.y = -2.5;
  flat(new THREE.RingGeometry(PLATE_RADIUS, PLATE_RADIUS + 0.05, 96), 0x22d3ee, 0.5).position.y = -2.48;

  // Le texte est écrit à plat sur le plateau, en arc de cercle devant le cube.
  // On le dessine dans une image (canvas), collée sur une bande courbe : u suit l'arc, v le rayon.
  const captionCanvas = document.createElement("canvas");
  captionCanvas.width = CAPTION_WIDTH;
  captionCanvas.height = CAPTION_HEIGHT;
  const captionTexture = new THREE.CanvasTexture(captionCanvas);
  captionTexture.colorSpace = THREE.SRGBColorSpace;
  captionTexture.anisotropy = 8;
  const segments = 48;
  const bandPositions = [];
  const bandUvs = [];
  const bandIndex = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    // De la gauche vers la droite à l'écran : l'angle diminue autour de 45° (la direction de la caméra)
    const angle = Math.PI / 4 + CAPTION_ARC / 2 - t * CAPTION_ARC;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    bandPositions.push(cos * CAPTION_INNER, 0, sin * CAPTION_INNER, cos * CAPTION_OUTER, 0, sin * CAPTION_OUTER);
    bandUvs.push(t, 1, t, 0);
    if (i < segments) bandIndex.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const bandGeometry = new THREE.BufferGeometry();
  bandGeometry.setAttribute("position", new THREE.Float32BufferAttribute(bandPositions, 3));
  bandGeometry.setAttribute("uv", new THREE.Float32BufferAttribute(bandUvs, 2));
  bandGeometry.setIndex(bandIndex);
  const band = new THREE.Mesh(
    bandGeometry,
    new THREE.MeshBasicMaterial({ map: captionTexture, transparent: true, side: THREE.DoubleSide, depthWrite: false })
  );
  band.position.y = -2.46;
  root.add(band);
  const writeCaption = (text, color, fontFamily) => {
    const ctx = captionCanvas.getContext("2d");
    ctx.clearRect(0, 0, CAPTION_WIDTH, CAPTION_HEIGHT);
    if (text) {
      // La taille s'adapte pour que la phrase tienne sur l'arc
      let fontSize = 104;
      ctx.font = `600 ${fontSize}px ${fontFamily}`;
      const width = ctx.measureText(text).width;
      if (width > CAPTION_WIDTH - 60) fontSize *= (CAPTION_WIDTH - 60) / width;
      ctx.font = `600 ${fontSize}px ${fontFamily}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = color;
      ctx.fillText(text, CAPTION_WIDTH / 2, CAPTION_HEIGHT / 2);
    }
    captionTexture.needsUpdate = true;
  };
  const halo = flat(new THREE.RingGeometry(1, 1.03, 72), 0x22d3ee, 0);
  halo.position.y = -2.47;

  // Étincelles du final : des points répartis régulièrement sur une sphère
  const directions = [];
  for (let i = 0; i < SPARKS; i += 1) {
    const y = 1 - (2 * (i + 0.5)) / SPARKS;
    const r = Math.sqrt(1 - y * y);
    const angle = i * 2.399963;
    directions.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const sparkGeometry = new THREE.BufferGeometry();
  sparkGeometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
  const sparks = new THREE.Points(
    sparkGeometry,
    new THREE.PointsMaterial({ color: 0xd9ccff, size: 4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false })
  );
  sparks.frustumCulled = false;
  root.add(sparks);

  const dispose = () => {
    root.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) object.material.dispose();
    });
    faces.forEach((face) => face.texture.dispose());
    captionTexture.dispose();
  };

  return { root, cube, cubies, faces, halo, sparks, shadow, directions, paint, writeCaption, dispose };
};

// Les rotations de tranches : on fait tourner autour d'un axe tous les petits cubes d'une même couche
const createSolver = (cubies) => {
  const quaternion = new THREE.Quaternion();
  let current = null;

  const snap = (cubie) => {
    cubie.position.set(Math.round(cubie.position.x), Math.round(cubie.position.y), Math.round(cubie.position.z));
  };
  const begin = (move) => {
    current = { ...move, progress: 0, set: cubies.filter((c) => Math.round(c.position[move.axis]) === move.layer) };
    current.set.forEach((c) => {
      c.userData.fromPosition = c.position.clone();
      c.userData.fromQuaternion = c.quaternion.clone();
    });
  };
  const apply = (p) => {
    quaternion.setFromAxisAngle(AXES[current.axis], (current.direction * p * Math.PI) / 2);
    current.set.forEach((c) => {
      c.position.copy(c.userData.fromPosition).applyQuaternion(quaternion);
      c.quaternion.copy(quaternion).multiply(c.userData.fromQuaternion);
    });
  };
  const finish = () => {
    apply(1);
    current.set.forEach((c) => {
      snap(c);
      c.quaternion.normalize();
    });
    current = null;
  };
  const instant = (move) => {
    begin(move);
    finish();
  };

  return {
    begin,
    finish,
    instant,
    snapAll: () => cubies.forEach(snap),
    isTurning: () => current !== null,
    // Avance le coup en cours ; renvoie true quand il vient de se terminer
    advance: (delta) => {
      current.progress += delta / MOVE_SECONDS;
      if (current.progress >= 1) {
        finish();
        return true;
      }
      apply(easeInOut(current.progress));
      return false;
    },
  };
};

const randomMoves = () => {
  const moves = [];
  let previous = "";
  while (moves.length < MOVES) {
    const axis = "xyz"[Math.floor(Math.random() * 3)];
    const layer = Math.floor(Math.random() * 3) - 1;
    const key = axis + layer;
    if (key !== previous) {
      previous = key;
      moves.push({ axis, layer, direction: Math.random() < 0.5 ? 1 : -1 });
    }
  }
  return moves;
};

const Scene = ({ reducedMotion, onStep, caption, captionColor }) => {
  const model = useMemo(() => buildCube(), []);
  const solver = useMemo(() => createSolver(model.cubies), [model]);
  const { camera, size, invalidate } = useThree();
  // phase : "wait" (mélangé, immobile), "solve", "done"
  const machine = useRef({ phase: "done", queue: [], timer: 0, since: 99, flip: 0, nextFlip: 3, step: -1 });

  // Le cube occupe toujours la même part du cadre, quelle que soit sa taille
  useEffect(() => {
    camera.zoom = Math.min(size.width / 6.9, size.height / 6.9);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate]);

  // Les lettres utilisent la police du site : on redessine quand elle est chargée
  useEffect(() => {
    let alive = true;
    const draw = () => {
      if (!alive) return;
      model.paint(getComputedStyle(document.body).fontFamily || "sans-serif");
      invalidate();
    };
    draw();
    document.fonts?.ready.then(draw);
    return () => {
      alive = false;
      model.dispose();
    };
  }, [model, invalidate]);

  // Le texte du plateau change à chaque étape de la résolution
  useEffect(() => {
    let alive = true;
    const write = () => {
      if (!alive) return;
      model.writeCaption(caption, captionColor, getComputedStyle(document.body).fontFamily || "sans-serif");
      invalidate();
    };
    write();
    document.fonts?.ready.then(write);
    return () => {
      alive = false;
    };
  }, [model, caption, captionColor, invalidate]);

  // Mélange : on joue 12 coups d'un seul trait, et on garde les coups inverses pour la résolution
  useEffect(() => {
    const m = machine.current;
    const scramble = () => {
      if (solver.isTurning()) solver.finish();
      m.queue.forEach(solver.instant);
      solver.snapAll();
      const moves = randomMoves();
      moves.forEach(solver.instant);
      m.queue = moves.reverse().map((move) => ({ ...move, direction: -move.direction }));
      m.phase = "wait";
      m.timer = 0.7;
      m.flip = 0;
      m.step = -1;
      onStep(-1);
    };
    interaction.scramble = reducedMotion ? () => {} : scramble;
    if (!reducedMotion) scramble();
    return () => {
      interaction.scramble = () => {};
    };
  }, [solver, reducedMotion, onStep]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const m = machine.current;
    const { cube, cubies, faces, halo, sparks, directions, shadow } = model;

    if (m.phase === "wait") {
      // Tant que l'écran d'accueil (préchargeur) couvre la page, le cube attend, mélangé
      if (document.documentElement.dataset.intro === "skip") m.timer -= dt;
      if (m.timer <= 0) m.phase = "solve";
    } else if (m.phase === "solve") {
      if (!solver.isTurning()) {
        if (m.queue.length) {
          solver.begin(m.queue.shift());
          const step = Math.min(3, Math.floor(((MOVES - m.queue.length - 1) / MOVES) * 4));
          if (step !== m.step) {
            m.step = step;
            onStep(step);
          }
        } else {
          m.phase = "done";
          m.since = 0;
          m.nextFlip = 2.6;
          cubies.forEach((c) => {
            c.userData.home = c.position.clone();
          });
          onStep(4);
        }
      }
      if (solver.isTurning()) solver.advance(dt);
    } else if (!reducedMotion) {
      m.since += dt;
      // Au repos : le cube montre ses faces cachées quelques secondes, puis revient sur PN
      if (m.since > m.nextFlip) {
        m.flip = m.flip ? 0 : 1;
        m.nextFlip = m.since + (m.flip ? 3 : 9);
      }
    }

    // Final : le cube s'ouvre d'un souffle, les étincelles partent, un halo court au sol
    const done = m.phase === "done" && !reducedMotion;
    const burst = done ? Math.sin(Math.PI * clamp01(m.since / 0.6)) * 0.2 : 0;
    if (done && m.since < 0.7) {
      cubies.forEach((c) => {
        if (c.userData.home) c.position.copy(c.userData.home).multiplyScalar(1 + burst);
      });
    }
    const k = done ? clamp01(m.since / 1.1) : 1;
    const radius = 1.9 + 1.7 * (1 - (1 - k) * (1 - k));
    const positions = sparks.geometry.attributes.position;
    for (let i = 0; i < SPARKS; i += 1) positions.setXYZ(i, directions[i].x * radius, directions[i].y * radius, directions[i].z * radius);
    positions.needsUpdate = true;
    sparks.material.opacity = done ? 1 - k : 0;
    const hk = done ? clamp01(m.since / 0.9) : 1;
    halo.scale.setScalar(2.3 + hk * 0.9);
    halo.material.opacity = done ? (1 - hk) * 0.8 : 0;
    faces.forEach((face) => {
      face.material.emissiveIntensity = 0.4 + burst * 3;
    });

    // Orientation : demi-tour vers les faces cachées, glissement de la souris, légère inclinaison
    const drag = interaction;
    if (!drag.dragging) drag.yaw += (0 - drag.yaw) * Math.min(1, dt * 4);
    const follow = Math.min(1, dt * 5);
    // La plateforme (ombre et anneau) reste fixe : seul le cube tourne et flotte au-dessus
    cube.rotation.y += (m.flip * Math.PI + drag.yaw + pointer.x * 0.14 - cube.rotation.y) * follow;
    cube.rotation.x += (pointer.y * 0.05 - cube.rotation.x) * follow;
    const lift = reducedMotion ? 0 : 0.16 + Math.sin(state.clock.elapsedTime * 0.9) * 0.14;
    cube.position.y = lift;
    sparks.position.y = lift;
    // L'ombre se resserre un peu quand le cube monte
    shadow.scale.setScalar(1 - lift * 0.25);
  });

  return (
    <>
      <hemisphereLight args={["#d6ccff", "#0a0820", 2.4]} />
      <directionalLight position={[6, 12, 8]} intensity={2.2} />
      <directionalLight position={[-8, 5, -6]} intensity={1.4} color="#22d3ee" />
      <primitive object={model.root} />
    </>
  );
};

Scene.propTypes = {
  reducedMotion: PropTypes.bool.isRequired,
  onStep: PropTypes.func.isRequired,
  caption: PropTypes.string.isRequired,
  captionColor: PropTypes.string.isRequired,
};

// Image fixe du logo : affichée pendant le chargement, sans WebGL ou sur appareil modeste
export const HeroCubeFallback = () => (
  <div className="relative w-full h-full flex items-center justify-center" aria-hidden="true">
    <div className="absolute w-[min(64%,380px)] aspect-square rounded-full bg-[radial-gradient(circle,rgba(145,94,255,0.35)_0%,rgba(34,211,238,0.08)_45%,transparent_70%)]" />
    <div className="relative w-[min(46%,270px)]">
      <BrandMark size={270} className="w-full h-auto" />
    </div>
  </div>
);

const canRunWebGL = () => {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
};

const isLowEnd = () => {
  const memory = navigator.deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  const saveData = navigator.connection?.saveData === true;
  return saveData || memory <= 2 || cores <= 2;
};

const HeroCube = ({ steps, hint }) => {
  const containerRef = useRef(null);
  const isVisible = useInViewport(containerRef, "100px 0px");
  const reducedMotion = usePrefersReducedMotion();
  const [mode, setMode] = useState("pending");
  const [isMobile, setIsMobile] = useState(false);
  // -1 : mélangé ; 0 à 3 : étapes de la résolution ; 4 : résolu
  const [step, setStep] = useState(-1);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- détection du support WebGL, possible seulement dans le navigateur */
    setIsMobile(window.matchMedia("(max-width: 767px)").matches);
    setMode(canRunWebGL() && !isLowEnd() ? "3d" : "static");
    /* eslint-enable react-hooks/set-state-in-effect */

    const onMove = (event) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Glisser fait tourner le cube ; un simple clic le remélange
  const onPointerDown = (event) => {
    const c = interaction;
    c.dragging = true;
    c.startX = event.clientX;
    c.startYaw = c.yaw;
    c.moved = 0;
  };
  const onPointerMove = (event) => {
    const c = interaction;
    if (!c.dragging) return;
    const dx = event.clientX - c.startX;
    c.moved = Math.max(c.moved, Math.abs(dx));
    c.yaw = c.startYaw + dx * 0.012;
  };
  const onPointerUp = () => {
    const c = interaction;
    if (!c.dragging) return;
    c.dragging = false;
    if (c.moved < 6) c.scramble();
  };
  const onPointerLeave = () => {
    interaction.dragging = false;
  };

  const showCanvas = mode === "3d";
  const caption = reducedMotion || step < 0 ? "" : step < 4 ? steps[step] : hint;

  return (
    <div ref={containerRef} className="relative w-full h-full">
      {!showCanvas && <HeroCubeFallback />}
      {showCanvas && (
        <div
          className="w-full h-full cursor-grab active:cursor-grabbing touch-pan-y select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerLeave}
        >
          <Canvas
            orthographic
            flat
            // Animations réduites : une seule image ; hors écran : plus aucun rendu
            frameloop={!isVisible ? "never" : reducedMotion ? "demand" : "always"}
            dpr={isMobile ? [1, 1.5] : [1, 2]}
            camera={{ position: [10, 8, 10], near: 0.1, far: 100 }}
            gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
            aria-hidden="true"
          >
            <Scene reducedMotion={reducedMotion} onStep={setStep} caption={caption} captionColor={step === 4 ? "#b79cff" : "#22d3ee"} />
          </Canvas>
        </div>
      )}
    </div>
  );
};

HeroCube.propTypes = {
  steps: PropTypes.arrayOf(PropTypes.string).isRequired,
  hint: PropTypes.string.isRequired,
};

export default HeroCube;
