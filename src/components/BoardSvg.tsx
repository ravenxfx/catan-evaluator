import { harborName, RESOURCE_COLORS, tileName } from "@/lib/catan/board";
import { cornerKey, isBarren, Layout } from "@/lib/catan/layouts";
import { isRed, numberLabel, pipValue } from "@/lib/catan/pips";
import type { Lang } from "@/lib/i18n";
import { axialToPixel, HEX_SIZE } from "@/lib/catan/scoring";
import type { Harbor, Terrain, Tile } from "@/lib/catan/types";

const S = HEX_SIZE;

// Rounded so server and browser print exactly the same numbers.
const f = (v: number) => Number(v.toFixed(2));

function polar(x: number, y: number, deg: number, dist: number) {
  const a = (Math.PI / 180) * deg;
  return { x: f(x + dist * Math.cos(a)), y: f(y + dist * Math.sin(a)) };
}

/** What a lake produces on. */
const LAKES: Partial<Record<Terrain, string>> = { see: "2·3·11·12", see2: "4·10" };

function hexPoints(x: number, y: number, size: number) {
  return [0, 1, 2, 3, 4, 5]
    .map((i) => polar(x, y, 60 * i - 30, size))
    .map((p) => `${p.x},${p.y}`)
    .join(" ");
}

/** Drawn around 0,0 and about 24 units wide. */
export function ResourceGlyph({ res }: { res: Terrain }) {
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
    case "gold":
      return <path fill={ink} d="M-6-10h12l6 8L0 11-12-2Zm0 2.5L-8.5-2.8h17L6-7.5Z" fillRule="evenodd" />;
    case "see":
    case "see2":
    case "oase":
      return (
        <path
          fill="none"
          stroke={ink}
          strokeWidth={2.6}
          strokeLinecap="round"
          d="M-12-5q4-4 8 0t8 0 8 0M-12 2q4-4 8 0t8 0 8 0M-12 9q4-4 8 0t8 0 8 0"
        />
      );
    case "fisch":
      return <path fill={ink} d="M-12 0q8-9 17 0l6-5v10l-6-5q-9 9-17 0Z" />;
    case "sumpf":
      return <path fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" d="M-9 10V-4M-3 10V-10M3 10V-6M9 10V-1M-12 10h24" />;
    case "burg":
      return <path fill={ink} d="M-11-10h5v4h3v-4h6v4h3v-4h5V11H3V4h-6v7h-8Z" />;
    case "bruch":
      return <path fill={ink} d="M-12 10v-8l6-4 4 3 5-9 9 9v9Z" />;
    case "glas":
      return <path fill={ink} d="M-3-11h6v6l6 12q0 4-4 4H-5q-4 0-4-4L-3-5Z" />;
    case "dorf":
      return <path fill={ink} d="M0-11 11-1H8v11H2V3h-4v7h-6V-1h-3Z" />;
    case "nebel":
      return (
        <text y={9} textAnchor="middle" fontSize={28} fontWeight={700} fill={ink}>
          ?
        </text>
      );
    case "meer":
      return null;
  }
}

export type BoardSpot = { id: string; x: number; y: number; rank: number; city?: boolean };

/** Visible area: all spaces plus room for the harbors. */
function viewBox(centers: { x: number; y: number }[]) {
  const xs = centers.map((c) => c.x);
  const ys = centers.map((c) => c.y);
  const left = Math.round(Math.min(...xs)) - 103;
  const top = Math.round(Math.min(...ys)) - 92;
  return `${left} ${top} ${Math.round(Math.max(...xs)) + 103 - left} ${Math.round(Math.max(...ys)) + 92 - top}`;
}

export default function BoardSvg({
  lang,
  layout,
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
  layout: Layout;
  tiles: Tile[];
  harbors: Harbor[];
  spots?: BoardSpot[];
  label: string;
  selected?: number | null;
  selectedHarbor?: number | null;
  onTile?: (index: number) => void;
  onHarbor?: (index: number) => void;
}) {
  const centers = tiles.map((t) => axialToPixel(t.q, t.r));
  const isSea = (t: Tile) => t.res === "meer" || t.res === "fisch";
  const landCorners = new Set(tiles.flatMap((t) => (isSea(t) ? [] : [0, 1, 2, 3, 4, 5].map((i) => cornerKey(t.q, t.r, i)))));
  return (
    <svg viewBox={viewBox(centers)} className="block h-auto w-full" role={onTile ? "group" : "img"} aria-label={label}>
      <g fill="none" stroke="#fff" strokeOpacity={0.22}>
        {centers.map((c, i) => (tiles[i].res === "meer" ? <polygon key={i} points={hexPoints(c.x, c.y, S)} /> : null))}
      </g>
      <g fill="#ecdcae">
        {centers.map((c, i) => (isSea(tiles[i]) ? null : <polygon key={i} points={hexPoints(c.x, c.y, S * 1.12)} />))}
      </g>

      {layout.harborSpots.map((h, i) => {
        const c = centers[h.cell];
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
        const cell = layout.cells[i];
        const press = onTile && cell.area !== 0 ? button(`${lang === "de" ? "Feld" : "Tile"} ${i + 1}: ${tileName(t, lang)}`, () => onTile(i)) : null;
        if (t.res === "meer") return null;
        if (t.res === "fisch") {
          return (
            <g key={i} data-tile={i} {...press}>
              {[0, 1, 2, 3, 4, 5]
                .filter((k) => landCorners.has(cornerKey(t.q, t.r, k)))
                .map((k) => {
                  const p = polar(centers[i].x, centers[i].y, 60 * k - 30, S);
                  return <line key={k} x1={c.x} y1={c.y} x2={p.x} y2={p.y} stroke={RESOURCE_COLORS.fisch.fill} strokeWidth={5} strokeLinecap="round" />;
                })}
              <circle
                cx={c.x}
                cy={c.y}
                r={20}
                fill={RESOURCE_COLORS.fisch.fill}
                stroke={selected === i ? "#a8431f" : "#12303a"}
                strokeWidth={selected === i ? 4 : 1.2}
              />
              <g transform={`translate(${c.x} ${f(c.y - 8)}) scale(0.72)`}>
                <ResourceGlyph res="fisch" />
              </g>
              <text x={c.x} y={f(c.y + 13)} textAnchor="middle" fontSize={15} fontWeight={700} fill={ink}>
                {t.num}
              </text>
            </g>
          );
        }
        const centred = t.res !== null && isBarren(t.res) && !cell.villages;
        return (
          <g key={i} data-tile={i} {...press}>
            <polygon
              points={hexPoints(centers[i].x, centers[i].y, S - 1.5)}
              fill={t.res ? RESOURCE_COLORS[t.res].fill : "#fbf8ef"}
              stroke={selected === i ? "#a8431f" : "none"}
              strokeWidth={5}
            />
            {t.res ? (
              <g transform={`translate(${c.x} ${f(c.y + (centred ? (LAKES[t.res] ? -12 : 0) : -23))}) scale(${centred ? 1.5 : 1.1})`}>
                <ResourceGlyph res={t.res} />
              </g>
            ) : null}
            {t.res && LAKES[t.res] ? (
              <text x={c.x} y={f(c.y + 27)} textAnchor="middle" fontSize={14} fontWeight={700} fill={RESOURCE_COLORS[t.res].ink}>
                {LAKES[t.res]}
              </text>
            ) : null}
            {cell.villages?.map((n, k) => (
              <g key={k}>
                <circle cx={f(c.x + (k ? 20 : -20))} cy={f(c.y + 12)} r={16} fill="#fbf4e2" />
                <text x={f(c.x + (k ? 20 : -20))} y={f(c.y + 17.5)} textAnchor="middle" fontSize={16} fontWeight={700} fill={isRed(n) ? "#b3261e" : "#12303a"}>
                  {n}
                </text>
              </g>
            ))}
            {t.num !== null ? (
              <>
                <circle cx={c.x} cy={f(c.y + 14)} r={18} fill="#fbf4e2" />
                <text x={c.x} y={f(c.y + 18)} textAnchor="middle" fontSize={t.num > 99 ? 13 : 18} fontWeight={700} fill={ink}>
                  {numberLabel(t.num)}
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
          {v.city ? (
            <rect x={f(v.x - 13)} y={f(v.y - 13)} width={26} height={26} rx={4} fill="#12303a" stroke="#fff" strokeWidth={2.2} />
          ) : (
            <circle cx={f(v.x)} cy={f(v.y)} r={13} fill="#12303a" stroke="#fff" strokeWidth={2.2} />
          )}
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
