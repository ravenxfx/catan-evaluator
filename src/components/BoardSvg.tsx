import { harborName, RESOURCE_COLORS, tileName } from "@/lib/catan/board";
import { isRed, pipValue } from "@/lib/catan/pips";
import type { Lang } from "@/lib/i18n";
import { HEX_SIZE } from "@/lib/catan/scoring";
import { Harbor, HARBOR_SPOTS, Resource, Tile } from "@/lib/catan/types";

const S = HEX_SIZE;

function center(q: number, r: number) {
  return { x: S * Math.sqrt(3) * (q + r / 2), y: S * 1.5 * r };
}

// Rounded so server and browser print exactly the same numbers.
const f = (v: number) => Number(v.toFixed(2));

function polar(x: number, y: number, deg: number, dist: number) {
  const a = (Math.PI / 180) * deg;
  return { x: f(x + dist * Math.cos(a)), y: f(y + dist * Math.sin(a)) };
}

function hexPoints(x: number, y: number, size: number) {
  return [0, 1, 2, 3, 4, 5]
    .map((i) => polar(x, y, 60 * i - 30, size))
    .map((p) => `${p.x},${p.y}`)
    .join(" ");
}

/** Drawn around 0,0 and about 24 units wide. */
export function ResourceGlyph({ res }: { res: Resource }) {
  const ink = RESOURCE_COLORS[res].ink;
  switch (res) {
    case "holz":
      return <path fill={ink} d="M0-12 7-3H4l6 8H2v5h-4V5h-8l6-8h-3Z" />;
    case "lehm":
      return <path fill={ink} d="M-11-8h10v6h-10ZM1-8h10v6H1ZM-6 0H5v6H-6ZM7 0h4v6H7ZM-11 0h3v6h-3Z" />;
    case "schaf":
      return (
        <g>
          <path stroke={ink} strokeWidth={2} d="M-4 4v6M4 4v6" />
          <path
            fill="#fff"
            stroke={ink}
            strokeWidth={1.4}
            d="M-8 5a4 4 0 0 1-2-7 4.5 4.5 0 0 1 6-5 5 5 0 0 1 8 0 4.5 4.5 0 0 1 5 6 4 4 0 0 1-3 6Z"
          />
          <ellipse cx={10} cy={-2} rx={3.2} ry={4} fill={ink} />
        </g>
      );
    case "getreide":
      return (
        <g fill={ink}>
          <path stroke={ink} strokeWidth={1.8} d="M0-6v17" />
          <ellipse cx={0} cy={-9} rx={2.4} ry={4} />
          {[-4, 1.5, 7].map((y) => (
            <g key={y}>
              <ellipse cx={-4.2} cy={y} rx={2.2} ry={4} transform={`rotate(-38 -4.2 ${y})`} />
              <ellipse cx={4.2} cy={y} rx={2.2} ry={4} transform={`rotate(38 4.2 ${y})`} />
            </g>
          ))}
        </g>
      );
    case "stein":
      return <path fill={ink} d="M-13 9-4-9 1 0l3-5 9 14ZM-4-9l-3 6 3 2 2-2 1-1Z" fillRule="evenodd" />;
    case "wueste":
      return (
        <path
          fill="none"
          stroke={ink}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M0 11V-10M0 5h-7v-7M0 1h7v-7"
        />
      );
  }
}

export type BoardSpot = { id: string; x: number; y: number; rank: number };

export default function BoardSvg({
  lang,
  tiles,
  harbors,
  spots = [],
  label,
  selected,
  selectedHarbor,
  onTile,
  onHarbor,
}: {
  lang: Lang;
  tiles: Tile[];
  harbors: Harbor[];
  spots?: BoardSpot[];
  label: string;
  selected?: number | null;
  selectedHarbor?: number | null;
  onTile?: (index: number) => void;
  onHarbor?: (index: number) => void;
}) {
  const centers = tiles.map((t) => center(t.q, t.r));
  return (
    <svg viewBox="-304 -266 608 532" className="block h-auto w-full" role={onTile ? "group" : "img"} aria-label={label}>
      <g fill="#ecdcae">
        {centers.map((c, i) => (
          <polygon key={i} points={hexPoints(c.x, c.y, S * 1.12)} />
        ))}
      </g>

      {HARBOR_SPOTS.map((h, i) => {
        const c = center(h.q, h.r);
        const mid = 60 * h.edge;
        const badge = polar(c.x, c.y, mid, S * 1.36);
        const type = harbors[i];
        return (
          <g
            key={i}
            data-harbor={type}
            {...(onHarbor && button(`${lang === "de" ? "Hafen" : "Harbor"} ${i + 1}: ${harborName(type, lang)}`, () => onHarbor(i)))}
          >
            {[mid - 30, mid + 30].map((deg) => {
              const p = polar(c.x, c.y, deg, S);
              return (
                <line key={deg} x1={badge.x} y1={badge.y} x2={p.x} y2={p.y} stroke="#7a5a35" strokeWidth={4.5} strokeLinecap="round" />
              );
            })}
            <circle
              cx={badge.x}
              cy={badge.y}
              r={18}
              fill={type === "any" ? "#fbf4e2" : RESOURCE_COLORS[type].fill}
              stroke={selectedHarbor === i ? "#a8431f" : "#12303a"}
              strokeWidth={selectedHarbor === i ? 4 : 1.2}
            />
            {type === "any" ? null : (
              <g transform={`translate(${badge.x} ${f(badge.y - 5)}) scale(0.62)`}>
                <ResourceGlyph res={type} />
              </g>
            )}
            <text x={badge.x} y={f(badge.y + (type === "any" ? 4.5 : 13))} textAnchor="middle" fontSize={type === "any" ? 13 : 10.5} fontWeight={700} fill="#12303a">
              {type === "any" ? "3:1" : "2:1"}
            </text>
          </g>
        );
      })}

      {tiles.map((t, i) => {
        const c = { x: f(centers[i].x), y: f(centers[i].y) };
        const pips = pipValue(t.num);
        const ink = isRed(t.num) ? "#b3261e" : "#12303a";
        return (
          <g key={i} data-tile={i} {...(onTile && button(`${lang === "de" ? "Feld" : "Tile"} ${i + 1}: ${tileName(t, lang)}`, () => onTile(i)))}>
            <polygon
              points={hexPoints(centers[i].x, centers[i].y, S - 1.5)}
              fill={t.res ? RESOURCE_COLORS[t.res].fill : "#fbf8ef"}
              stroke={selected === i ? "#a8431f" : "none"}
              strokeWidth={5}
            />
            {t.res ? (
              <g transform={`translate(${c.x} ${f(c.y + (t.res === "wueste" ? 0 : -23))}) scale(${t.res === "wueste" ? 1.5 : 1.1})`}>
                <ResourceGlyph res={t.res} />
              </g>
            ) : null}
            {t.num !== null ? (
              <>
                <circle cx={c.x} cy={f(c.y + 14)} r={18} fill="#fbf4e2" />
                <text x={c.x} y={f(c.y + 18)} textAnchor="middle" fontSize={18} fontWeight={700} fill={ink}>
                  {t.num}
                </text>
                {Array.from({ length: pips }, (_, k) => (
                  <circle key={k} cx={f(c.x + (k - (pips - 1) / 2) * 4.4)} cy={f(c.y + 25)} r={1.5} fill={ink} />
                ))}
              </>
            ) : null}
          </g>
        );
      })}

      {spots.map((v) => (
        <g key={v.id} data-spot={v.rank} pointerEvents="none">
          <circle cx={f(v.x)} cy={f(v.y)} r={13} fill="#12303a" stroke="#fff" strokeWidth={2.2} />
          <text x={f(v.x)} y={f(v.y + 4.5)} textAnchor="middle" fontSize={13} fill="#fff" fontWeight={700}>
            {v.rank}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Makes an SVG group work like a button, with mouse and keyboard. */
function button(label: string, onPress: () => void) {
  return {
    role: "button",
    tabIndex: 0,
    "aria-label": label,
    style: { cursor: "pointer" },
    onClick: onPress,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      onPress();
    },
  };
}
