import { useId } from "react";
import PropTypes from "prop-types";

// Logo PN : le Rubik's Cube du hero, résolu. Le P sur la face gauche, le N sur la face droite,
// le dégradé de la charte (#22d3ee → #804dee) sur le dessus, et le quadrillage 3 × 3 de chaque face.
// Sous 28 px les lettres deviennent illisibles : on n'affiche alors que le cube quadrillé (variante « simple »).

const BODY = "#0b0920";

// Chaque face est un losange : un coin de départ et deux côtés (u, v)
const FACES = {
  top: { origin: [22, 38], u: [38, -22], v: [38, 22] },
  left: { origin: [22, 38], u: [38, 22], v: [0, 44] },
  right: { origin: [60, 60], u: [38, -22], v: [0, 44] },
};

const point = ({ origin, u, v }, a, b) => `${origin[0] + u[0] * a + v[0] * b},${origin[1] + u[1] * a + v[1] * b}`;

// Les deux traits aux tiers dans chaque sens : c'est ce qui découpe une face en 9 pastilles
const gridPath = Object.values(FACES)
  .flatMap((face) =>
    [1 / 3, 2 / 3].flatMap((t) => [`M${point(face, t, 0)} L${point(face, t, 1)}`, `M${point(face, 0, t)} L${point(face, 1, t)}`])
  )
  .join(" ");

const BrandMark = ({ size = 40, simple = false, className = "" }) => {
  const gradientId = `pn-top-${useId().replace(/:/g, "")}`;
  const small = simple || size < 28;

  return (
    <svg width={size} height={size} viewBox={small ? "18 13 84 94" : "10 10 100 100"} aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#804dee" />
        </linearGradient>
      </defs>
      <polygon points="60,16 98,38 60,60 22,38" fill={`url(#${gradientId})`} />
      <polygon points="22,38 60,60 60,104 22,82" fill="#6d3fe0" />
      <polygon points="60,60 98,38 98,82 60,104" fill="#3b2a9c" />
      {!small && (
        <>
          <path
            d="M33.4 82 V53.4 L48.6 62.2 V75.4 L33.4 66.6"
            fill="none"
            stroke="#f6f3ff"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M70.6 91.2 V62.6 L87.4 81.6 V53"
            fill="none"
            stroke="#f6f3ff"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {/* Quadrillage et arêtes, dans la couleur du corps du cube */}
      <path d={gridPath} fill="none" stroke={BODY} strokeWidth={small ? 2.6 : 1.5} />
      <path
        d="M60 16 L98 38 V82 L60 104 L22 82 V38 Z M22 38 L60 60 L98 38 M60 60 V104"
        fill="none"
        stroke={BODY}
        strokeWidth={small ? 3.2 : 2}
        strokeLinejoin="round"
      />
    </svg>
  );
};

BrandMark.propTypes = {
  size: PropTypes.number,
  simple: PropTypes.bool,
  className: PropTypes.string,
};

export default BrandMark;
