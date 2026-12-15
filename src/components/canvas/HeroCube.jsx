"use client";

/* eslint-disable react-hooks/immutability -- les objets three.js (caméra, cubes, matériaux) sont modifiés à chaque image, c'est le fonctionnement normal d'une scène 3D */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

import useInViewport from "../../hooks/useInViewport";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import BrandMark from "../BrandMark";
import { track } from "../../utils/analytics";

// Casse-tête « PN » : mélangé à l'ouverture, il se résout seul et révèle le logo
// (P sur la face gauche, N sur la face droite). Les faces cachées portent « </> » et « IA ».
// Par défaut c'est un cube miroir : une seule couleur, des pièces de tailles différentes.
// Mélangé, il est hérissé ; résolu, il redevient un bloc lisse.
// Le dé (en haut à droite) change de forme et de matière. Tout est dessiné dans le code : aucun modèle à télécharger.

const PIXELS_PER_UNIT = 128; // finesse des textures : 128 px par pièce
const BODY = "#0b0920";
const MOVES = 14; // nombre de coups du mélange, donc de la résolution
// Tempo de la résolution : chaque coup dure le même temps, du premier au dernier
const MOVE_SECONDS = 0.24;
// Mode jeu : le visiteur tourne lui-même les rangées. Le cube n'est alors qu'à quelques coups de la solution.
const PLAY_SCRAMBLE_MOVES = 3;
const PLAY_MOVE_SECONDS = 0.18;
const PLAY_DRAG_PIXELS = 14; // distance de glissement avant de déclencher la rotation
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
  ["IA", "#a21caf"], // cachée (-x) ; remplacé par « AI » sur le site anglais
  ["", "#b79cff"], // dessous (-y)
];

// Les matières. « mono » = une seule teinte en dégradé sur toutes les faces (cube miroir),
// sinon chaque face garde sa couleur de la charte.
const SKINS = {
  argent: { mono: ["#8f78ff", "#ece8ff"], ink: "#3b2a9c", glow: 0.42 },
  or: { mono: ["#c9861a", "#ffe7a0"], ink: "#5a3200", glow: 0.42 },
  neon: { mono: ["#120f34", "#1d1758"], ink: "#9af1ff", edge: "#8f6bff", glow: 1 },
  couleurs: { ink: "#f6f3ff", glow: 0.4 },
};

// Les formes : nombre de pièces en largeur, hauteur, profondeur, et l'échelle pour tenir sur le plateau
const SHAPES = {
  cube3: { size: [3, 3, 3], scale: 0.95 },
  cube2: { size: [2, 2, 2], scale: 1.25 },
  cube4: { size: [4, 4, 4], scale: 0.76 },
  cube5: { size: [5, 5, 5], scale: 0.62, heavy: true },
  tour: { size: [2, 4, 2], scale: 0.86 },
  domino: { size: [3, 2, 3], scale: 1 },
  brique: { size: [4, 3, 2], scale: 0.86 },
};
// Pièces inégales : les couches du bord sont plus épaisses d'un côté, plus fines de l'autre (par axe)
const UNEVEN_SHIFT = [0.3, 0.5, 0.15];

const DEFAULT_VARIANT = { shape: "cube3", skin: "argent", uneven: true };

// Le dé : une autre combinaison au hasard, jamais la même deux fois de suite
const randomVariant = (current, light) => {
  const shapes = Object.keys(SHAPES).filter((key) => !(light && SHAPES[key].heavy));
  const skins = Object.keys(SKINS);
  for (;;) {
    const next = {
      shape: shapes[Math.floor(Math.random() * shapes.length)],
      skin: skins[Math.floor(Math.random() * skins.length)],
      uneven: Math.random() < 0.6,
    };
    if (next.shape !== current.shape || next.skin !== current.skin) return next;
  }
};

const AXIS_NAMES = ["x", "y", "z"];
const AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];


// Position de la souris sur toute la page (-1 à 1)
const pointer = { x: 0, y: 0 };
// Partagé entre la page et la scène : le glissement en cours sur le cube et la fonction qui remélange
const interaction = {
  yaw: 0,
  dragging: false,
  startX: 0,
  startYaw: 0,
  moved: 0,
  scramble: () => {},
  // Mode jeu : actif ou non, glissement d'une rangée en cours, et les fonctions fournies par la scène
  play: false,
  slicing: false,
  startPlay: () => {},
  grabSlice: () => false,
  dragSlice: () => {},
};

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

// Dessine une face entière (lettre comprise), puis la découpe en pastilles arrondies, une par pièce.
// uBounds et vBounds donnent les limites des pièces le long de la face (elles peuvent être inégales).
const paintFace = (canvas, [text, background], skin, uBounds, vBounds, fontFamily) => {
  const W = canvas.width;
  const H = canvas.height;
  const art = document.createElement("canvas");
  art.width = W;
  art.height = H;
  const a = art.getContext("2d");
  if (skin.mono || text === "gradient") {
    const gradient = a.createLinearGradient(0, H, W, 0);
    gradient.addColorStop(0, skin.mono ? skin.mono[0] : "#22d3ee");
    gradient.addColorStop(1, skin.mono ? skin.mono[1] : "#804dee");
    a.fillStyle = gradient;
  } else {
    a.fillStyle = background;
  }
  a.fillRect(0, 0, W, H);
  if (text && text !== "gradient") {
    const fontSize = Math.min(W, H * 0.9) * [0, 0.86, 0.62, 0.44][text.length];
    a.font = `700 ${fontSize}px ${fontFamily}`;
    a.textAlign = "center";
    a.textBaseline = "middle";
    a.fillStyle = skin.ink;
    if (skin.edge) {
      a.shadowColor = skin.ink;
      a.shadowBlur = fontSize * 0.03;
    }
    a.fillText(text, W / 2, H / 2 + fontSize * 0.05);
    a.shadowBlur = 0;
  }

  const ctx = canvas.getContext("2d");
  const pad = 5;
  ctx.fillStyle = BODY;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < uBounds.length - 1; i += 1) {
    for (let j = 0; j < vBounds.length - 1; j += 1) {
      const x = (uBounds[i] - uBounds[0]) * PIXELS_PER_UNIT + pad;
      const w = (uBounds[i + 1] - uBounds[i]) * PIXELS_PER_UNIT - 2 * pad;
      const y = H - (vBounds[j + 1] - vBounds[0]) * PIXELS_PER_UNIT + pad;
      const h = (vBounds[j + 1] - vBounds[j]) * PIXELS_PER_UNIT - 2 * pad;
      const radius = Math.min(16, w / 4, h / 4);
      ctx.save();
      roundedRect(ctx, x, y, w, h, radius);
      ctx.clip();
      ctx.drawImage(art, 0, 0);
      if (!skin.edge) {
        // Reflet en diagonale : c'est ce qui donne l'aspect « verre »
        const shine = ctx.createLinearGradient(x, y, x + w, y + h);
        shine.addColorStop(0, "rgba(255,255,255,0.42)");
        shine.addColorStop(0.42, "rgba(255,255,255,0)");
        shine.addColorStop(1, "rgba(5,8,22,0.3)");
        ctx.fillStyle = shine;
        ctx.fillRect(x, y, w, h);
      }
      ctx.restore();
      if (skin.edge) {
        // Néon : chaque pastille est cernée d'un trait lumineux
        roundedRect(ctx, x + 3, y + 3, w - 6, h - 6, radius);
        ctx.strokeStyle = skin.edge;
        ctx.lineWidth = 4;
        ctx.shadowColor = skin.edge;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }
  }
};

// Construit le casse-tête : ses pièces, ses pastilles et les six textures de ses faces.
// Chaque pièce a une position « logique » régulière (c'est elle que les rotations déplacent)
// et une forme réelle qui peut être inégale (c'est ce qu'on voit).
const buildPuzzle = (variant, aiText) => {
  const { size, scale } = SHAPES[variant.shape];
  const skin = SKINS[variant.skin];
  const Q = Math.PI / 2;
  // Limites des couches sur chaque axe, par exemple [-1.5, -0.5, 0.5, 1.5] pour 3 pièces
  const bounds = size.map((count, axis) =>
    Array.from({ length: count + 1 }, (_, i) => i - count / 2 + (variant.uneven && (i === 0 || i === count) ? UNEVEN_SHIFT[axis] : 0))
  );
  const flip = (list) => list.map((value) => -value).reverse();
  const last = (list) => list[list.length - 1];
  // Pour chaque face : les limites le long de sa largeur (u) et de sa hauteur (v), vues de l'extérieur
  const faceU = [bounds[0], flip(bounds[2]), bounds[0], flip(bounds[0]), bounds[2], bounds[0]];
  const faceV = [bounds[1], bounds[1], flip(bounds[2]), bounds[1], bounds[1], bounds[2]];

  const faces = FACE_ART.map(([text, background], index) => {
    const art = [text === "IA" ? aiText : text, background];
    const canvas = document.createElement("canvas");
    canvas.width = Math.round((last(faceU[index]) - faceU[index][0]) * PIXELS_PER_UNIT);
    canvas.height = Math.round((last(faceV[index]) - faceV[index][0]) * PIXELS_PER_UNIT);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.16,
      metalness: 0.3,
      emissive: 0xffffff,
      emissiveMap: texture,
      emissiveIntensity: skin.glow,
    });
    return { art, canvas, texture, material, index };
  });
  const paint = (fontFamily) =>
    faces.forEach((face) => {
      paintFace(face.canvas, face.art, skin, faceU[face.index], faceV[face.index], fontFamily);
      face.texture.needsUpdate = true;
    });

  const group = new THREE.Group();
  // Mélangées, les pièces inégales dépassent davantage : on réduit un peu pour rester sur le plateau
  group.scale.setScalar(variant.uneven ? scale * 0.92 : scale);
  // Avec des pièces inégales, le bloc résolu n'est plus centré sur l'axe de rotation : on le recentre à l'œil
  const centered = new THREE.Group();
  centered.position.set(...bounds.map((list) => -(list[0] + last(list)) / 2));
  group.add(centered);

  const bodyMaterial = new THREE.MeshStandardMaterial({ color: BODY, roughness: 0.6 });
  const geometries = [];
  const cubies = [];
  const gap = 0.006;
  for (let i = 0; i < size[0]; i += 1) {
    for (let j = 0; j < size[1]; j += 1) {
      for (let k = 0; k < size[2]; k += 1) {
        const logical = new THREE.Vector3(i - (size[0] - 1) / 2, j - (size[1] - 1) / 2, k - (size[2] - 1) / 2);
        const [x0, x1, y0, y1, z0, z1] = [bounds[0][i], bounds[0][i + 1], bounds[1][j], bounds[1][j + 1], bounds[2][k], bounds[2][k + 1]];
        const cx = (x0 + x1) / 2;
        const cy = (y0 + y1) / 2;
        const cz = (z0 + z1) / 2;
        const cubie = new THREE.Group();
        cubie.position.copy(logical);
        // « shape » est exprimé dans le repère du casse-tête : on annule la position logique
        const shape = new THREE.Group();
        shape.position.copy(logical).negate();
        cubie.add(shape);

        const bodyGeometry = new THREE.BoxGeometry(x1 - x0 - 0.03, y1 - y0 - 0.03, z1 - z0 - 0.03);
        geometries.push(bodyGeometry);
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.position.set(cx, cy, cz);
        shape.add(body);

        // Une pastille : un rectangle qui n'affiche que sa part de la texture de la face
        const sticker = (faceIndex, uMin, uMax, vMin, vMax, position, rotation) => {
          const face = faces[faceIndex];
          const uStart = faceU[faceIndex][0];
          const uLength = last(faceU[faceIndex]) - uStart;
          const vStart = faceV[faceIndex][0];
          const vLength = last(faceV[faceIndex]) - vStart;
          const geometry = new THREE.PlaneGeometry(uMax - uMin - 0.07, vMax - vMin - 0.07);
          const uv = geometry.attributes.uv;
          const [u0, u1, v0, v1] = [(uMin - uStart) / uLength, (uMax - uStart) / uLength, (vMin - vStart) / vLength, (vMax - vStart) / vLength];
          uv.setXY(0, u0, v1);
          uv.setXY(1, u1, v1);
          uv.setXY(2, u0, v0);
          uv.setXY(3, u1, v0);
          geometries.push(geometry);
          const mesh = new THREE.Mesh(geometry, face.material);
          mesh.position.set(...position);
          mesh.rotation.set(rotation[0], rotation[1], 0);
          shape.add(mesh);
        };
        if (k === size[2] - 1) sticker(0, x0, x1, y0, y1, [cx, cy, z1 + gap], [0, 0]);
        if (i === size[0] - 1) sticker(1, -z1, -z0, y0, y1, [x1 + gap, cy, cz], [0, Q]);
        if (j === size[1] - 1) sticker(2, x0, x1, -z1, -z0, [cx, y1 + gap, cz], [-Q, 0]);
        if (k === 0) sticker(3, -x1, -x0, y0, y1, [cx, cy, z0 - gap], [0, Math.PI]);
        if (i === 0) sticker(4, z0, z1, y0, y1, [x0 - gap, cy, cz], [0, -Q]);
        if (j === 0) sticker(5, x0, x1, z0, z1, [cx, y0 - gap, cz], [Q, 0]);

        cubie.userData.home = logical.clone();
        centered.add(cubie);
        cubies.push(cubie);
      }
    }
  }

  const dispose = () => {
    geometries.forEach((geometry) => geometry.dispose());
    faces.forEach((face) => {
      face.texture.dispose();
      face.material.dispose();
    });
    bodyMaterial.dispose();
  };

  return { group, cubies, faces, size, glow: skin.glow, paint, dispose };
};

// Construit le décor une seule fois : le plateau, son texte courbe, le halo et les étincelles
const buildStage = () => {
  const root = new THREE.Group();
  // Décalage vers le haut : le cube et sa plateforme sont ainsi centrés dans le cadre
  root.position.y = 0.55;
  const cube = new THREE.Group();
  root.add(cube);
  const Q = Math.PI / 2;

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
    captionTexture.dispose();
  };

  return { root, cube, halo, sparks, shadow, directions, writeCaption, dispose };
};

// Les rotations de tranches : on fait tourner autour d'un axe toutes les pièces d'une même couche.
// Un coup = { axis (0, 1 ou 2), layer (position de la couche), turns (quarts de tour, 2 = demi-tour) }
const createSolver = (cubies) => {
  const quaternion = new THREE.Quaternion();
  let current = null;

  // Les positions logiques tombent toujours sur des demi-unités (0, 0.5, 1, 1.5…)
  const snap = (cubie) => {
    const p = cubie.position;
    p.set(Math.round(p.x * 2) / 2, Math.round(p.y * 2) / 2, Math.round(p.z * 2) / 2);
    cubie.quaternion.normalize();
  };
  const begin = (move) => {
    const name = AXIS_NAMES[move.axis];
    current = { ...move, progress: 0, set: cubies.filter((c) => Math.abs(c.position[name] - move.layer) < 0.1) };
    current.set.forEach((c) => {
      c.userData.fromPosition = c.position.clone();
      c.userData.fromQuaternion = c.quaternion.clone();
    });
  };
  const apply = (p) => {
    quaternion.setFromAxisAngle(AXES[current.axis], (current.turns * p * Math.PI) / 2);
    current.set.forEach((c) => {
      c.position.copy(c.userData.fromPosition).applyQuaternion(quaternion);
      c.quaternion.copy(quaternion).multiply(c.userData.fromQuaternion);
    });
  };
  const finish = () => {
    apply(1);
    current.set.forEach(snap);
    current = null;
  };

  return {
    begin,
    instant: (move) => {
      begin(move);
      finish();
    },
    // Remet chaque pièce à sa place, sans animation
    reset: () => {
      current = null;
      cubies.forEach((c) => {
        c.position.copy(c.userData.home);
        c.quaternion.identity();
      });
    },
    isTurning: () => current !== null,
    // Avance le coup en cours (qui dure « seconds ») ; renvoie true quand il vient de se terminer
    advance: (delta, seconds) => {
      current.progress += delta / seconds;
      if (current.progress >= 1) {
        finish();
        return true;
      }
      apply(easeInOut(current.progress));
      return false;
    },
  };
};

// Une couche ne peut faire un quart de tour que si elle est carrée ; sinon elle fait un demi-tour
const randomMoves = (size, count = MOVES) => {
  const moves = [];
  let previous = "";
  while (moves.length < count) {
    const axis = Math.floor(Math.random() * 3);
    const [a, b] = [0, 1, 2].filter((other) => other !== axis);
    const layer = Math.floor(Math.random() * size[axis]) - (size[axis] - 1) / 2;
    const key = `${axis}:${layer}`;
    if (key !== previous) {
      previous = key;
      moves.push({ axis, layer, turns: size[a] === size[b] ? (Math.random() < 0.5 ? 1 : -1) : 2 });
    }
  }
  return moves;
};

const Scene = ({ variant, aiText, reducedMotion, onStep, caption, captionColor }) => {
  const stage = useMemo(() => buildStage(), []);
  const puzzle = useMemo(() => buildPuzzle(variant, aiText), [variant, aiText]);
  const solver = useMemo(() => createSolver(puzzle.cubies), [puzzle]);
  const { camera, size, invalidate, get } = useThree();
  // phase : "wait" (mélangé, immobile), "solve", "done"
  const machine = useRef({ phase: "done", queue: [], timer: 0, since: 99, flip: 0, nextFlip: 3, step: -1, played: 0, chrono: 0, hinted: true, grab: null });

  // Le cube occupe toujours la même part du cadre, quelle que soit sa taille
  useEffect(() => {
    camera.zoom = Math.min(size.width / 6.9, size.height / 6.9);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate]);

  useEffect(() => () => stage.dispose(), [stage]);

  // Le casse-tête est posé sur le décor ; ses lettres utilisent la police du site : on redessine quand elle est chargée
  useEffect(() => {
    let alive = true;
    stage.cube.add(puzzle.group);
    const draw = () => {
      if (!alive) return;
      puzzle.paint(getComputedStyle(document.body).fontFamily || "sans-serif");
      invalidate();
    };
    draw();
    document.fonts?.ready.then(draw);
    return () => {
      alive = false;
      stage.cube.remove(puzzle.group);
      puzzle.dispose();
    };
  }, [stage, puzzle, invalidate]);

  // Le texte du plateau change à chaque étape de la résolution
  useEffect(() => {
    let alive = true;
    const write = () => {
      if (!alive) return;
      stage.writeCaption(caption, captionColor, getComputedStyle(document.body).fontFamily || "sans-serif");
      invalidate();
    };
    write();
    document.fonts?.ready.then(write);
    return () => {
      alive = false;
    };
  }, [stage, caption, captionColor, invalidate]);

  // Mélange : on joue les coups d'un seul trait, et on garde les coups inverses pour la résolution
  useEffect(() => {
    const m = machine.current;
    const scramble = () => {
      solver.reset();
      const moves = randomMoves(puzzle.size);
      moves.forEach(solver.instant);
      m.queue = moves.reverse().map((move) => ({ ...move, turns: -move.turns }));
      m.phase = "wait";
      m.timer = 0.7;
      m.flip = 0;
      m.step = -1;
      m.played = 0;
      m.chrono = 0;
      onStep(-1);
    };
    interaction.scramble = reducedMotion ? () => {} : scramble;

    // Mode jeu : le cube repart de la solution, mélangé de quelques coups seulement, et attend le visiteur
    interaction.startPlay = () => {
      solver.reset();
      randomMoves(puzzle.size, PLAY_SCRAMBLE_MOVES).forEach(solver.instant);
      m.queue = [];
      m.phase = "play";
      m.flip = 0;
      m.played = 0;
      m.grab = null;
      onStep(-2);
    };
    // Le visiteur pose le doigt (ou la souris) : on cherche la pièce touchée et la face visée
    const raycaster = new THREE.Raycaster();
    const normal = new THREE.Vector3();
    const worldQuaternion = new THREE.Quaternion();
    interaction.grabSlice = (x, y, clientX, clientY) => {
      if (m.phase !== "play" || m.queue.length > 1) return false;
      raycaster.setFromCamera({ x, y }, get().camera);
      const hit = raycaster.intersectObject(puzzle.group, true)[0];
      if (!hit) return false;
      let cubie = hit.object;
      while (cubie && !cubie.userData.home) cubie = cubie.parent;
      if (!cubie) return false;
      // La direction de la face touchée, ramenée dans le repère du casse-tête (qui tourne et s'incline)
      puzzle.group.getWorldQuaternion(worldQuaternion).invert();
      normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).applyQuaternion(worldQuaternion);
      const axis = [0, 1, 2].sort((a, b) => Math.abs(normal.getComponent(b)) - Math.abs(normal.getComponent(a)))[0];
      m.grab = { position: cubie.position.clone(), parent: cubie.parent, axis, sign: Math.sign(normal.getComponent(axis)), clientX, clientY };
      return true;
    };
    // Il glisse : la direction du geste à l'écran choisit la rangée à tourner et le sens
    const from = new THREE.Vector3();
    const to = new THREE.Vector3();
    interaction.dragSlice = (clientX, clientY) => {
      const grab = m.grab;
      if (!grab) return;
      const dx = clientX - grab.clientX;
      const dy = clientY - grab.clientY;
      if (dx * dx + dy * dy < PLAY_DRAG_PIXELS * PLAY_DRAG_PIXELS) return;
      m.grab = null;
      // Caméra et taille lues au moment du geste : la taille change à chaque défilement de la page,
      // elle ne doit donc pas relancer cet effet (sinon le cube se remélange quand on fait défiler)
      const { camera: view, size: frame } = get();
      let best = null;
      [0, 1, 2]
        .filter((axis) => axis !== grab.axis)
        .forEach((axis) => {
          // Où part cet axe à l'écran ? On projette la pièce, puis la pièce décalée d'un cran
          grab.parent.localToWorld(from.copy(grab.position)).project(view);
          grab.parent.localToWorld(to.copy(grab.position).add(AXES[axis])).project(view);
          const sx = (to.x - from.x) * frame.width;
          const sy = -(to.y - from.y) * frame.height;
          const along = (dx * sx + dy * sy) / (Math.hypot(sx, sy) || 1);
          if (!best || Math.abs(along) > Math.abs(best.along)) best = { axis, along };
        });
      // La rangée tourne autour du troisième axe ; le produit vectoriel donne le sens qui suit le geste
      const turnAxis = [0, 1, 2].find((axis) => axis !== grab.axis && axis !== best.axis);
      const [a, b] = [0, 1, 2].filter((axis) => axis !== turnAxis);
      const direction = Math.sign(best.along) * Math.sign(to.copy(AXES[turnAxis]).cross(from.copy(AXES[grab.axis]).multiplyScalar(grab.sign)).getComponent(best.axis));
      m.queue.push({ axis: turnAxis, layer: grab.position.getComponent(turnAxis), turns: puzzle.size[a] === puzzle.size[b] ? direction : 2 });
    };
    if (reducedMotion) {
      m.phase = "done";
      m.queue = [];
    } else {
      scramble();
    }
    return () => {
      interaction.scramble = () => {};
      interaction.startPlay = () => {};
      interaction.grabSlice = () => false;
      interaction.dragSlice = () => {};
    };
  }, [solver, puzzle, reducedMotion, onStep, get]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const m = machine.current;
    const { cube, halo, sparks, directions, shadow } = stage;
    const { cubies, faces } = puzzle;

    if (m.phase === "wait") {
      // Tant que l'écran d'accueil (préchargeur) couvre la page, le cube attend, mélangé
      if (document.documentElement.dataset.intro === "skip") m.timer -= dt;
      if (m.timer <= 0) m.phase = "solve";
    } else if (m.phase === "solve") {
      m.chrono += dt;
      if (!solver.isTurning()) {
        if (m.queue.length) {
          solver.begin(m.queue.shift());
          m.played += 1;
          const step = Math.min(3, Math.floor(((m.played - 1) / MOVES) * 4));
          if (step !== m.step) {
            m.step = step;
            onStep(step);
          }
        } else {
          m.phase = "done";
          m.since = 0;
          m.nextFlip = 4.6;
          m.hinted = false;
          // Le plateau affiche le chrono : « Résolu en 2,4 s »
          onStep(4, m.chrono);
        }
      }
      if (solver.isTurning()) solver.advance(dt, MOVE_SECONDS);
    } else if (m.phase === "play") {
      if (!solver.isTurning() && m.queue.length) solver.begin(m.queue.shift());
      if (solver.isTurning() && solver.advance(dt, PLAY_MOVE_SECONDS)) {
        m.played += 1;
        if (m.played === 1) track("cube-premier-coup");
        // Gagné : chaque pièce est revenue à sa place, dans le bon sens
        if (cubies.every((c) => c.position.distanceTo(c.userData.home) < 0.01 && Math.abs(c.quaternion.w) > 0.99)) {
          m.phase = "done";
          m.since = 0;
          m.nextFlip = 6;
          m.hinted = true;
          track("cube-resolu", { coups: m.played });
          onStep(6, m.played);
        }
      }
    } else if (!reducedMotion) {
      m.since += dt;
      // Après le chrono, le plateau invite à cliquer
      if (!m.hinted && m.since > 3.4) {
        m.hinted = true;
        onStep(5);
      }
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
        c.position.copy(c.userData.home).multiplyScalar(1 + burst);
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
      face.material.emissiveIntensity = puzzle.glow + burst * 3;
    });


    // Orientation : demi-tour vers les faces cachées, glissement de la souris, légère inclinaison
    const drag = interaction;
    // En mode jeu, le cube garde l'orientation choisie par le visiteur ; sinon il revient de face
    if (!drag.dragging && !drag.play) drag.yaw += (0 - drag.yaw) * Math.min(1, dt * 4);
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
      <primitive object={stage.root} />
    </>
  );
};

Scene.propTypes = {
  variant: PropTypes.shape({ shape: PropTypes.string, skin: PropTypes.string, uneven: PropTypes.bool }).isRequired,
  aiText: PropTypes.string.isRequired,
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

const HeroCube = ({ steps, hint, solved, changeLabel, playLabel, stopLabel, playHint, won, aiText, welcome }) => {
  const containerRef = useRef(null);
  const isVisible = useInViewport(containerRef, "100px 0px");
  const reducedMotion = usePrefersReducedMotion();
  const [mode, setMode] = useState("pending");
  const [isMobile, setIsMobile] = useState(false);
  // -2 : mode jeu ; -1 : mélangé ; 0 à 3 : étapes de la résolution ; 4 : résolu (chrono affiché) ;
  // 5 : résolu (invitation à cliquer) ; 6 : résolu par le visiteur
  const [step, setStep] = useState(-1);
  // Le nombre qui accompagne l'étape : secondes du chrono (étape 4) ou coups joués par le visiteur (étape 6)
  const [count, setCount] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [variant, setVariant] = useState(DEFAULT_VARIANT);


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

  // Glisser fait tourner le cube ; un simple clic le remélange.
  // En mode jeu, glisser sur une pièce tourne sa rangée ; glisser à côté tourne le cube entier.
  const onPointerDown = (event) => {
    const c = interaction;
    if (c.play) {
      const box = event.currentTarget.getBoundingClientRect();
      const x = ((event.clientX - box.left) / box.width) * 2 - 1;
      const y = -((event.clientY - box.top) / box.height) * 2 + 1;
      if (c.grabSlice(x, y, event.clientX, event.clientY)) {
        c.slicing = true;
        return;
      }
    }
    c.dragging = true;
    c.startX = event.clientX;
    c.startYaw = c.yaw;
    c.moved = 0;
  };
  const onPointerMove = (event) => {
    const c = interaction;
    if (c.slicing) {
      c.dragSlice(event.clientX, event.clientY);
      return;
    }
    if (!c.dragging) return;
    const dx = event.clientX - c.startX;
    c.moved = Math.max(c.moved, Math.abs(dx));
    c.yaw = c.startYaw + dx * 0.012;
  };
  const onPointerUp = () => {
    const c = interaction;
    c.slicing = false;
    if (!c.dragging) return;
    c.dragging = false;
    if (c.moved < 6 && !c.play) {
      c.scramble();
      track("cube-melange");
    }
  };
  const onPointerLeave = () => {
    interaction.dragging = false;
    interaction.slicing = false;
  };

  const onStep = useCallback((next, value) => {
    setStep(next);
    if (value !== undefined) setCount(value);
    // Le visiteur a gagné : le cube repasse en mode normal
    if (next === 6) {
      interaction.play = false;
      setPlaying(false);
    }
  }, []);

  // Le dé : une autre forme et une autre matière, tirées au hasard
  const changeCube = () => {
    const next = randomVariant(variant, isMobile);
    interaction.play = false;
    setPlaying(false);
    setVariant(next);
    track("cube-change", { forme: next.shape, matiere: next.skin });
  };

  // « Jouer » : le visiteur prend la main ; un second clic rend le cube à la machine
  const togglePlay = () => {
    const next = !playing;
    interaction.play = next;
    setPlaying(next);
    if (next) {
      interaction.startPlay();
      track("cube-jouer", { forme: variant.shape, matiere: variant.skin });
    } else {
      interaction.scramble();
    }
  };

  const showCanvas = mode === "3d";
  let caption = "";
  if (!reducedMotion) {
    if (step === -2) caption = playHint;
    else if (step >= 0 && step < 4) caption = steps[step];
    else if (step === 4) caption = solved(count);
    // Cube résolu : le plateau porte le nom de l'entreprise invitée, sinon l'invitation à cliquer
    else if (step === 5) caption = welcome || hint;
    else if (step === 6) caption = won(count);
  }

  return (
    <div ref={containerRef} className="relative w-full h-full">
      {!showCanvas && <HeroCubeFallback />}
      {showCanvas && (
        <>
          <div
            className={`w-full h-full cursor-grab active:cursor-grabbing select-none ${playing ? "touch-none" : "touch-pan-y"}`}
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
              <Scene variant={variant} aiText={aiText} reducedMotion={reducedMotion} onStep={onStep} caption={caption} captionColor={step >= 4 ? "#b79cff" : "#22d3ee"} />
            </Canvas>
          </div>
          <div className="absolute right-2 top-2 sm:right-4 sm:top-4 flex items-center gap-2">
            {!reducedMotion && (
              <button
                type="button"
                onClick={togglePlay}
                aria-pressed={playing}
                title={playing ? stopLabel : playLabel}
                className={`inline-flex items-center gap-2 h-11 px-4 rounded-full border text-[14px] font-medium backdrop-blur-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22d3ee] ${
                  playing ? "border-[#22d3ee] bg-[#22d3ee] text-[#050816]" : "border-white/15 bg-[#100d25]/80 text-[#dfd9ff] hover:border-[#22d3ee] hover:text-[#22d3ee]"
                }`}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {playing ? <path d="M7 5v14M17 5v14" /> : <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4 14.5a1.5 1.5 0 0 1 2.5-1.6L9 15" />}
                </svg>
                {playing ? stopLabel : playLabel}
              </button>
            )}
            <button
              type="button"
              onClick={changeCube}
              aria-label={changeLabel}
              title={changeLabel}
              className="grid place-items-center w-11 h-11 rounded-full border border-white/15 bg-[#100d25]/80 text-[#dfd9ff] backdrop-blur-sm transition-colors hover:border-[#22d3ee] hover:text-[#22d3ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22d3ee]"
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" strokeWidth="2" />
                <circle cx="9" cy="9" r="1.5" fill="currentColor" />
                <circle cx="15" cy="9" r="1.5" fill="currentColor" />
                <circle cx="9" cy="15" r="1.5" fill="currentColor" />
                <circle cx="15" cy="15" r="1.5" fill="currentColor" />
              </svg>
            </button>
          </div>
        </>
      )}
    </div>
  );
};

HeroCube.propTypes = {
  steps: PropTypes.arrayOf(PropTypes.string).isRequired,
  hint: PropTypes.string.isRequired,
  solved: PropTypes.func.isRequired,
  changeLabel: PropTypes.string.isRequired,
  playLabel: PropTypes.string.isRequired,
  stopLabel: PropTypes.string.isRequired,
  playHint: PropTypes.string.isRequired,
  won: PropTypes.func.isRequired,
  aiText: PropTypes.string.isRequired,
  welcome: PropTypes.string,
};

export default HeroCube;
