import { useId, type CSSProperties, type ReactNode } from "react";
import type { Resource, ResourceType } from "@/types/portal";

/**
 * Topic illustrations for resource cards, drawn in Yavrio brand colours only
 * (Light Green #06AF6E, Shade Green #069B63, Electric Blue #0CEFF6, Gold #D4AF37, White).
 * Each shape is "extruded": a darker side layer under a gradient face, plus a soft
 * gloss and shadow, so the set reads as one family of glossy 3D objects.
 */

export type Topic =
  | "card" | "link" | "shield" | "burst" | "bank" | "reconcile" | "price" | "recurring" | "globe"
  | "deck" | "play" | "book" | "star" | "target" | "legal" | "palette" | "rocket"
  | "plane" | "checklist" | "lock" | "refund" | "receipt" | "calculator" | "papers" | "leaflet" | "mic" | "flag"
  | "bulb" | "question" | "frame" | "vault" | "feed" | "trophy" | "knight";

/** Order matters: the first rule whose words appear in the title wins. */
const RULES: [RegExp, Topic][] = [
  [/\bvs\b|versus|compet/i, "knight"],
  [/rails|limits/i, "bulb"],
  [/battlecard|sales play|objection|fits|activation/i, "target"],
  [/refund/i, "refund"],
  [/chargeback|fraud|dispute/i, "shield"],
  [/tokeni[sz]|security|secure|encrypt|data protection/i, "lock"],
  [/verif|payee|approval|authori[sz]/i, "checklist"],
  [/pay(ment)? ?links?|pay by link/i, "link"],
  [/payout|settle/i, "burst"],
  [/direct debit|bacs|mandate|collection|recurring|subscription|\bpad\b/i, "recurring"],
  [/reconcil|match/i, "reconcile"],
  [/international|multi-currency|currency|\bxe\b|\bfx\b|sepa|\bach\b|rails|global|swift/i, "globe"],
  [/send(ing)? payments?|payment run|domestic payments|paying vendors|payment journal/i, "plane"],
  [/roi|calculator/i, "calculator"],
  [/price list|pricing/i, "receipt"],
  [/price|cost|builder/i, "price"],
  [/webinar|recording|podcast/i, "mic"],
  [/demo|video|training|walkthrough/i, "play"],
  [/\bcards?\b|card payments/i, "card"],
  [/treasury|cash management|liquidity/i, "vault"],
  [/feed|transactions?|statement/i, "feed"],
  [/bank|connect/i, "bank"],
  [/success stor|case stud/i, "trophy"],
  [/testimonial|award|cnbc|story/i, "star"],
  [/agreement|legal|terms|contract/i, "legal"],
  [/screenshot|image|photo/i, "frame"],
  [/\bcopy\b|wording|blog|email template|press release/i, "papers"],
  [/banner|rollup|roll-up/i, "flag"],
  [/theme|template/i, "deck"],
  [/logo|brand|background/i, "palette"],
  [/faq|question/i, "question"],
  [/\bkb\b|knowledge|explained|how .* works|rails|limits/i, "bulb"],
  [/getting started|go(ing)? live|launch|install/i, "flag"],
  [/onboarding|set ?up|activat/i, "rocket"],
  [/how to|guide|journal|update/i, "book"],
  [/whitepaper|white paper|report/i, "papers"],
  [/brochure|one-pager|one pager|leaflet|infographic/i, "leaflet"],
  [/deck|overview|solution|product|presentation/i, "deck"],
];

const BY_TYPE: Record<ResourceType, Topic> = {
  "Sales and product info": "deck", "Sales plays": "target", "Customer stories": "star", "Interactive demos": "play",
  Webinars: "play", "How-to guides": "book", Pricing: "price", "Tools and calculators": "price", "Brand assets": "palette", Legal: "legal",
};

/** Topics with a second illustration, used on alternate cards so a row of stories doesn't repeat. */
const ALTERNATE: Partial<Record<Topic, Topic>> = { trophy: "star", star: "trophy", palette: "frame", papers: "leaflet" };

/** The illustration topic for a resource. Pass a seed to sometimes use the alternate picture. */
export function topicFor(r: Pick<Resource, "title" | "type">, seed?: number): Topic {
  const topic = RULES.find(([re]) => re.test(r.title))?.[1] ?? BY_TYPE[r.type];
  const alt = ALTERNATE[topic];
  return alt && seed !== undefined && (seed >>> 23) % 2 === 1 ? alt : topic;
}

const G = { light: "#06af6e", shade: "#069b63", deep: "#04784c", mint: "#3df0a6", elec: "#0ceff6", gold: "#d4af37" };

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={G.mint} /><stop offset=".5" stopColor={G.light} /><stop offset="1" stopColor={G.shade} />
      </linearGradient>
      <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={G.shade} /><stop offset="1" stopColor={G.deep} />
      </linearGradient>
      <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#bffcff" /><stop offset=".45" stopColor={G.elec} /><stop offset="1" stopColor={G.light} />
      </linearGradient>
      <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}glow`}>
        <stop offset="0" stopColor={G.elec} stopOpacity=".55" /><stop offset="1" stopColor={G.elec} stopOpacity="0" />
      </radialGradient>
      <filter id={`${id}sh`} x="-30%" y="-30%" width="160%" height="170%">
        <feDropShadow dx="0" dy="7" stdDeviation="6" floodColor={G.shade} floodOpacity=".38" />
      </filter>
      <filter id={`${id}bl`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
    </defs>
  );
}

/** Draws a shape twice: a darker side offset down-right, then the gradient face, then a gloss. */
function Solid({ id, shape, dx = 3, dy = 6, gloss = true }: { id: string; shape: (fill: string) => ReactNode; dx?: number; dy?: number; gloss?: boolean }) {
  return (
    <g filter={`url(#${id}sh)`}>
      <g transform={`translate(${dx} ${dy})`}>{shape(`url(#${id}s)`)}</g>
      {shape(`url(#${id}f)`)}
      {gloss && <g style={{ mixBlendMode: "screen" }} opacity=".55" clipPath="none">{shape(`url(#${id}g)`)}</g>}
    </g>
  );
}

const Spark = ({ x, y, s = 1, c = G.elec }: { x: number; y: number; s?: number; c?: string }) => (
  <path d={`M${x} ${y - 6 * s}L${x + 1.6 * s} ${y - 1.6 * s}L${x + 6 * s} ${y}L${x + 1.6 * s} ${y + 1.6 * s}L${x} ${y + 6 * s}L${x - 1.6 * s} ${y + 1.6 * s}L${x - 6 * s} ${y}L${x - 1.6 * s} ${y - 1.6 * s}Z`} fill={c} />
);

const ART: Record<Topic, (id: string) => ReactNode> = {
  card: (id) => (
    <>
      <ellipse cx="112" cy="78" rx="70" ry="40" fill={`url(#${id}glow)`} />
      <g transform="rotate(-16 100 72)">
        <Solid id={id} shape={(f) => <rect x="52" y="40" width="104" height="66" rx="9" fill={f} />} />
        <rect x="66" y="60" width="20" height="15" rx="3" fill={G.gold} />
        <path d="M66 67.5h20M76 60v15" stroke="#9c7f22" strokeWidth="1.2" />
        <rect x="66" y="88" width="60" height="5" rx="2.5" fill="#fff" opacity=".45" />
        <path d="M52 52h104" stroke="#fff" strokeOpacity=".18" strokeWidth="6" />
      </g>
      <path d="M150 30l-16 26h11l-7 24 21-31h-12l9-19z" fill={`url(#${id}e)`} filter={`url(#${id}sh)`} />
      <Spark x={168} y={70} s={0.7} /><Spark x={136} y={24} s={0.5} />
    </>
  ),
  link: (id) => (
    <>
      <g opacity=".9">
        <path d="M108 14h44l14 14v96h-58z" fill="#fff" stroke="#d9dde3" />
        <path d="M152 14v14h14" fill="#eef1f4" stroke="#d9dde3" />
        {[40, 50, 60, 70, 80, 90, 100, 110].map((y) => <rect key={y} x="118" y={y} width={y % 20 ? 36 : 26} height="3.5" rx="1.75" fill="#e3e7ec" />)}
        <rect x="118" y="24" width="18" height="10" rx="2" fill="#e3e7ec" />
      </g>
      <g transform="rotate(-42 104 76)">
        <Solid id={id} gloss={false} shape={(f) => <rect x="62" y="62" width="52" height="28" rx="14" fill="none" stroke={f} strokeWidth="11" />} />
        <Solid id={id} gloss={false} shape={(f) => <rect x="96" y="62" width="52" height="28" rx="14" fill="none" stroke={f} strokeWidth="11" />} />
      </g>
    </>
  ),
  shield: (id) => (
    <>
      <ellipse cx="110" cy="72" rx="62" ry="24" fill="none" stroke={G.elec} strokeOpacity=".5" strokeWidth="3" transform="rotate(-18 110 72)" />
      <Solid id={id} shape={(f) => <path d="M104 18c16 9 32 12 44 12v36c0 30-20 46-44 58-24-12-44-28-44-58V30c12 0 28-3 44-12z" fill={f} />} />
      <path d="M124 64h-24l9-9M100 64l9 9" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M48 90c30 22 92 22 124-12" stroke={`url(#${id}e)`} strokeWidth="4" fill="none" strokeLinecap="round" />
      <Spark x={170} y={40} s={0.6} />
    </>
  ),
  burst: (id) => (
    <>
      <circle cx="110" cy="70" r="40" fill={`url(#${id}glow)`} />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * Math.PI) / 6, r1 = 26, r2 = i % 2 ? 46 : 58;
        const x1 = 110 + Math.cos(a) * r1, y1 = 70 + Math.sin(a) * r1, x2 = 110 + Math.cos(a) * r2, y2 = 70 + Math.sin(a) * r2;
        return <g key={i}><line x1={x1} y1={y1} x2={x2} y2={y2} stroke={i % 3 ? G.light : G.elec} strokeWidth="3" strokeLinecap="round" />
          <circle cx={x2} cy={y2} r="3" fill={i % 3 ? G.shade : G.elec} /></g>;
      })}
      <Solid id={id} dx={0} dy={4} shape={(f) => <circle cx="110" cy="70" r="17" fill={f} />} />
      <Spark x={162} y={28} s={0.5} /><Spark x={58} y={110} s={0.5} />
    </>
  ),
  bank: (id) => (
    <>
      <ellipse cx="108" cy="118" rx="58" ry="8" fill={G.shade} opacity=".15" />
      <Solid id={id} shape={(f) => <path d="M60 52l48-28 48 28z" fill={f} />} />
      {[70, 92, 114, 136].map((x) => <Solid key={x} id={id} dx={2} dy={3} shape={(f) => <rect x={x - 6} y="58" width="12" height="44" rx="3" fill={f} />} />)}
      <Solid id={id} shape={(f) => <rect x="54" y="104" width="108" height="11" rx="3" fill={f} />} />
      <circle cx="160" cy="40" r="14" fill={`url(#${id}e)`} filter={`url(#${id}sh)`} />
      <path d="M154 40l4 4 8-8" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  reconcile: (id) => (
    <>
      <circle cx="108" cy="70" r="46" fill={`url(#${id}glow)`} />
      <path d="M70 62a40 40 0 0 1 68-24" stroke={`url(#${id}f)`} strokeWidth="11" fill="none" strokeLinecap="round" />
      <path d="M146 78a40 40 0 0 1-68 24" stroke={`url(#${id}e)`} strokeWidth="11" fill="none" strokeLinecap="round" />
      <path d="M132 24l12 14-17 4z" fill={G.light} /><path d="M84 116l-12-14 17-4z" fill={G.elec} />
      <Solid id={id} dx={0} dy={4} shape={(f) => <circle cx="108" cy="70" r="20" fill={f} />} />
      <path d="M99 70l6 6 12-12" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  price: (id) => (
    <>
      {[0, 1, 2].map((i) => <g key={i}><ellipse cx="148" cy={112 - i * 10} rx="22" ry="8" fill={G.deep} /><ellipse cx="148" cy={108 - i * 10} rx="22" ry="8" fill={G.gold} /><ellipse cx="148" cy={107 - i * 10} rx="15" ry="4.5" fill="#e9cf73" /></g>)}
      <g transform="rotate(-20 96 70)">
        <Solid id={id} shape={(f) => <path d="M60 46h56l26 24-26 24H60a6 6 0 0 1-6-6V52a6 6 0 0 1 6-6z" fill={f} />} />
        <circle cx="122" cy="70" r="6" fill="#fff" />
        <rect x="68" y="62" width="34" height="5" rx="2.5" fill="#fff" opacity=".85" /><rect x="68" y="73" width="22" height="5" rx="2.5" fill="#fff" opacity=".55" />
      </g>
      <Spark x={60} y={30} s={0.6} />
    </>
  ),
  recurring: (id) => (
    <>
      <Solid id={id} shape={(f) => <rect x="58" y="34" width="84" height="80" rx="10" fill={f} />} />
      <rect x="58" y="34" width="84" height="20" rx="10" fill={G.deep} opacity=".35" />
      {[74, 100, 126].map((x) => <rect key={x} x={x - 3} y="26" width="6" height="16" rx="3" fill="#fff" />)}
      {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={68 + c * 17} y={62 + r * 15} width="11" height="9" rx="2" fill="#fff" opacity={r === 1 && c === 2 ? 1 : 0.5} />))}
      <circle cx="150" cy="96" r="24" fill="#fff" filter={`url(#${id}sh)`} />
      <path d="M140 92a11 11 0 0 1 19-5M161 100a11 11 0 0 1-19 5" stroke={G.elec} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M160 80v8h-8M140 112v-8h8" stroke={G.elec} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  globe: (id) => (
    <>
      <ellipse cx="108" cy="70" rx="72" ry="22" fill="none" stroke={`url(#${id}e)`} strokeWidth="4" transform="rotate(-16 108 70)" />
      <Solid id={id} dx={0} dy={5} shape={(f) => <circle cx="108" cy="68" r="38" fill={f} />} />
      <g stroke="#fff" strokeOpacity=".7" strokeWidth="2.2" fill="none">
        <ellipse cx="108" cy="68" rx="16" ry="38" /><path d="M70 68h76M75 50h66M75 86h66" />
      </g>
      <circle cx="170" cy="50" r="7" fill={G.elec} filter={`url(#${id}sh)`} /><circle cx="48" cy="92" r="5" fill={G.gold} />
    </>
  ),
  deck: (id) => (
    <>
      <path d="M108 104l-20 22M108 104l20 22" stroke={G.deep} strokeWidth="5" strokeLinecap="round" />
      <Solid id={id} shape={(f) => <rect x="50" y="22" width="116" height="82" rx="8" fill={f} />} />
      <rect x="60" y="32" width="96" height="62" rx="4" fill="#fff" opacity=".95" />
      {[[70, 22], [88, 34], [106, 28], [124, 46]].map(([x, h]) => <rect key={x} x={x} y={88 - h!} width="12" height={h} rx="2" fill={x === 124 ? G.elec : G.light} />)}
      <path d="M70 60l18-10 18 6 26-22" stroke={G.shade} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Spark x={172} y={22} s={0.6} />
    </>
  ),
  play: (id) => (
    <>
      <circle cx="108" cy="70" r="48" fill={`url(#${id}glow)`} />
      <Solid id={id} shape={(f) => <rect x="52" y="28" width="112" height="76" rx="12" fill={f} />} />
      <circle cx="108" cy="66" r="20" fill="#fff" />
      <path d="M102 56l16 10-16 10z" fill={G.light} />
      <rect x="64" y="92" width="88" height="4" rx="2" fill="#fff" opacity=".4" /><rect x="64" y="92" width="38" height="4" rx="2" fill={G.elec} />
    </>
  ),
  book: (id) => (
    <>
      <Solid id={id} shape={(f) => <path d="M108 40c-16-12-38-14-54-10v76c16-4 38-2 54 10 16-12 38-14 54-10V30c-16-4-38-2-54 10z" fill={f} />} />
      <path d="M108 40v76" stroke={G.deep} strokeWidth="2" />
      <path d="M62 44c12-2 28 0 38 6v58c-10-6-26-8-38-6zM154 44c-12-2-28 0-38 6v58c10-6 26-8 38-6z" fill="#fff" opacity=".93" />
      {[58, 68, 78, 88].map((y) => <g key={y}><rect x="70" y={y} width="24" height="3" rx="1.5" fill="#d7ede3" /><rect x="122" y={y} width="24" height="3" rx="1.5" fill="#d7ede3" /></g>)}
      <path d="M138 30v26l7-5 7 5V30z" fill={G.elec} />
    </>
  ),
  star: (id) => (
    <>
      <circle cx="108" cy="68" r="44" fill={`url(#${id}glow)`} />
      <Solid id={id} shape={(f) => <path d="M108 20l13 27 30 4-22 21 5 30-26-14-26 14 5-30-22-21 30-4z" fill={f} />} />
      <Spark x={160} y={36} s={0.8} c={G.gold} /><Spark x={58} y={100} s={0.6} /><Spark x={166} y={98} s={0.5} c={G.gold} />
    </>
  ),
  target: (id) => (
    <>
      <Solid id={id} dx={0} dy={5} shape={(f) => <circle cx="100" cy="72" r="44" fill={f} />} />
      <circle cx="100" cy="72" r="30" fill="#fff" /><circle cx="100" cy="72" r="18" fill={G.light} /><circle cx="100" cy="72" r="7" fill="#fff" />
      <path d="M102 70l52-36" stroke={G.deep} strokeWidth="4" strokeLinecap="round" />
      <path d="M150 26l12 2-8 12-6-2z" fill={G.elec} /><path d="M146 30l-2 12 8-2z" fill={G.elec} opacity=".8" />
    </>
  ),
  legal: (id) => (
    <>
      <path d="M66 18h56l20 20v86H66z" fill="#fff" stroke="#d9dde3" filter={`url(#${id}sh)`} />
      {[44, 54, 64, 74, 84].map((y) => <rect key={y} x="76" y={y} width={y === 84 ? 30 : 52} height="3.5" rx="1.75" fill="#e3e7ec" />)}
      <Solid id={id} dx={0} dy={4} shape={(f) => <circle cx="140" cy="98" r="22" fill={f} />} />
      <path d="M130 98l7 7 13-13" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M128 116l-6 16 10-4 6 8 4-14M152 116l6 16-10-4-6 8-4-14" fill={G.elec} />
    </>
  ),
  palette: (id) => (
    <>
      <Solid id={id} shape={(f) => <path d="M108 24c34 0 58 20 58 46 0 16-14 18-26 16-10-2-16 6-10 16 6 10-4 20-22 20-32 0-56-22-56-50s24-48 56-48z" fill={f} />} />
      {[[82, 58, G.elec], [104, 44, "#fff"], [130, 52, G.gold], [80, 86, "#ff4edb"]].map(([x, y, c]) => <circle key={`${x}`} cx={x as number} cy={y as number} r="9" fill={c as string} />)}
      <Spark x={170} y={30} s={0.6} />
    </>
  ),
  rocket: (id) => (
    <>
      <path d="M92 104c-6 10-4 22-4 22s12 2 22-4" fill={G.elec} filter={`url(#${id}bl)`} />
      <g transform="rotate(40 110 70)">
        <Solid id={id} shape={(f) => <path d="M110 18c18 14 22 38 18 64h-36c-4-26 0-50 18-64z" fill={f} />} />
        <circle cx="110" cy="50" r="9" fill="#fff" /><circle cx="110" cy="50" r="5" fill={G.elec} />
        <path d="M92 70l-14 18h18zM128 70l14 18h-18z" fill={G.deep} />
      </g>
      <Spark x={166} y={30} s={0.7} /><Spark x={58} y={40} s={0.5} />
    </>
  ),
  plane: (id) => (
    <>
      <path d="M40 112c30-6 52-22 66-44" stroke={G.elec} strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" fill="none" />
      <Solid id={id} shape={(f) => <path d="M64 70l104-44-30 92-26-28z" fill={f} />} />
      <path d="M112 90l26-64-48 52z" fill={G.deep} opacity=".55" /><path d="M112 90l-6 26 18-14z" fill={G.shade} />
      <Spark x={170} y={96} s={0.6} />
    </>
  ),
  checklist: (id) => (
    <>
      <Solid id={id} shape={(f) => <rect x="62" y="22" width="80" height="100" rx="10" fill={f} />} />
      <rect x="88" y="16" width="28" height="14" rx="5" fill={G.deep} />
      {[44, 66, 88].map((y, i) => <g key={y}><rect x="72" y={y} width="15" height="15" rx="4" fill="#fff" />
        {i < 2 && <path d={`M75 ${y + 8}l4 4 6-8`} stroke={G.light} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
        <rect x="94" y={y + 5} width={i === 2 ? 24 : 38} height="5" rx="2.5" fill="#fff" opacity=".75" /></g>)}
      <circle cx="150" cy="100" r="18" fill={`url(#${id}e)`} filter={`url(#${id}sh)`} />
      <path d="M142 100l6 6 10-11" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  lock: (id) => (
    <>
      <circle cx="108" cy="74" r="46" fill={`url(#${id}glow)`} />
      <path d="M86 62V48a22 22 0 0 1 44 0v14" stroke={G.deep} strokeWidth="11" fill="none" />
      <path d="M86 60V46a22 22 0 0 1 44 0v14" stroke="#cfd6dc" strokeWidth="9" fill="none" />
      <Solid id={id} shape={(f) => <rect x="70" y="58" width="76" height="60" rx="12" fill={f} />} />
      <circle cx="108" cy="84" r="8" fill="#fff" /><rect x="105" y="86" width="6" height="16" rx="3" fill="#fff" />
      {[0, 1, 2, 3].map((i) => <circle key={i} cx={154 + i * 7} cy="40" r="2.6" fill={G.elec} />)}
    </>
  ),
  refund: (id) => (
    <>
      <path d="M150 44a44 44 0 1 0 8 40" stroke={`url(#${id}e)`} strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M158 30l-2 20-18-6z" fill={G.elec} />
      <Solid id={id} dx={0} dy={5} shape={(f) => <circle cx="114" cy="72" r="28" fill={f} />} />
      <circle cx="114" cy="72" r="19" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="3" />
      <path d="M106 72h16M114 64l-8 8 8 8" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  receipt: (id) => (
    <>
      <Solid id={id} shape={(f) => <path d="M72 18h72v104l-9-6-9 6-9-6-9 6-9-6-9 6-9-6-9 6z" fill={f} />} />
      <rect x="84" y="32" width="36" height="6" rx="3" fill="#fff" />
      {[50, 62, 74, 86].map((y) => <g key={y}><rect x="84" y={y} width="26" height="4" rx="2" fill="#fff" opacity=".6" /><rect x="120" y={y} width="12" height="4" rx="2" fill="#fff" opacity=".9" /></g>)}
      <rect x="84" y="98" width="48" height="2" fill="#fff" opacity=".5" />
      <circle cx="156" cy="40" r="15" fill={G.gold} filter={`url(#${id}sh)`} /><circle cx="156" cy="40" r="10" fill="#e9cf73" />
    </>
  ),
  calculator: (id) => (
    <>
      <g transform="rotate(-8 108 70)">
        <Solid id={id} shape={(f) => <rect x="70" y="18" width="76" height="104" rx="12" fill={f} />} />
        <rect x="80" y="28" width="56" height="22" rx="5" fill="#fff" /><rect x="104" y="35" width="26" height="8" rx="2" fill={G.light} />
        {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={80 + c * 20} y={58 + r * 20} width="15" height="14" rx="4" fill="#fff" opacity={r === 2 && c === 2 ? 1 : 0.6} />))}
      </g>
      <path d="M154 36l10 10M164 36l-10 10" stroke={G.elec} strokeWidth="4" strokeLinecap="round" /><Spark x={56} y={104} s={0.6} />
    </>
  ),
  papers: (id) => (
    <>
      <rect x="84" y="30" width="70" height="90" rx="6" fill="#dfe6ea" transform="rotate(10 119 75)" />
      <rect x="74" y="26" width="70" height="90" rx="6" fill="#fff" stroke="#e3e7ec" transform="rotate(4 109 71)" />
      <Solid id={id} shape={(f) => <rect x="62" y="22" width="70" height="92" rx="6" fill={f} />} />
      <rect x="72" y="34" width="40" height="6" rx="3" fill="#fff" />
      {[50, 60, 70, 80, 90].map((y) => <rect key={y} x="72" y={y} width={y === 90 ? 30 : 50} height="3.5" rx="1.75" fill="#fff" opacity=".6" />)}
    </>
  ),
  leaflet: (id) => (
    <>
      <path d="M58 34l34-10v94l-34 10z" fill={G.deep} filter={`url(#${id}sh)`} />
      <Solid id={id} dx={2} dy={4} shape={(f) => <path d="M92 24l34 10v94l-34-10z" fill={f} />} />
      <path d="M126 34l34-10v94l-34 10z" fill="#fff" stroke="#e3e7ec" />
      <circle cx="109" cy="58" r="9" fill="#fff" opacity=".85" />
      {[80, 90, 100].map((y) => <rect key={y} x="100" y={y} width="18" height="3" rx="1.5" fill="#fff" opacity=".6" />)}
      {[50, 60, 70, 80].map((y) => <rect key={y} x="134" y={y - 4} width="18" height="3" rx="1.5" fill="#d7ede3" />)}
    </>
  ),
  mic: (id) => (
    <>
      <path d="M60 50a18 18 0 0 1 0 36M48 40a32 32 0 0 1 0 56M156 50a18 18 0 0 0 0 36M168 40a32 32 0 0 0 0 56" stroke={G.elec} strokeWidth="3.5" fill="none" strokeLinecap="round" opacity=".8" />
      <Solid id={id} shape={(f) => <rect x="90" y="18" width="36" height="66" rx="18" fill={f} />} />
      {[34, 44, 54].map((y) => <rect key={y} x="98" y={y} width="20" height="3" rx="1.5" fill="#fff" opacity=".55" />)}
      <path d="M80 70a28 28 0 0 0 56 0M108 98v16M92 118h32" stroke={G.deep} strokeWidth="5" fill="none" strokeLinecap="round" />
    </>
  ),
  flag: (id) => (
    <>
      <ellipse cx="96" cy="118" rx="46" ry="9" fill={G.shade} opacity=".18" />
      <path d="M96 116l40-40" stroke={G.elec} strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
      <rect x="70" y="20" width="6" height="98" rx="3" fill={G.deep} />
      <Solid id={id} shape={(f) => <path d="M76 24c20-8 34 8 54 0s30-4 34-2v42c-4-2-14-6-34 2s-34-8-54 0z" fill={f} />} />
      <Spark x={160} y={92} s={0.7} c={G.gold} />
    </>
  ),
  bulb: (id) => (
    <>
      <circle cx="108" cy="60" r="44" fill={`url(#${id}glow)`} />
      {[-60, -30, 0, 30, 60].map((a) => <line key={a} x1="108" y1="8" x2="108" y2="16" stroke={G.elec} strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${a} 108 60)`} />)}
      <Solid id={id} dx={0} dy={4} shape={(f) => <path d="M108 24a32 32 0 0 1 18 58v10H90V82a32 32 0 0 1 18-58z" fill={f} />} />
      <rect x="92" y="96" width="32" height="8" rx="3" fill="#cfd6dc" /><rect x="96" y="106" width="24" height="8" rx="3" fill="#bcc5cc" />
      <path d="M100 62l8 10 8-10" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  question: (id) => (
    <>
      <Solid id={id} shape={(f) => <path d="M60 30h96a10 10 0 0 1 10 10v50a10 10 0 0 1-10 10h-56l-22 18v-18H60a10 10 0 0 1-10-10V40a10 10 0 0 1 10-10z" fill={f} />} />
      <path d="M96 52a12 12 0 1 1 18 10c-4 2-6 5-6 9" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
      <circle cx="108" cy="84" r="4" fill="#fff" />
      <circle cx="166" cy="30" r="12" fill={`url(#${id}e)`} filter={`url(#${id}sh)`} />
    </>
  ),
  frame: (id) => (
    <>
      <rect x="92" y="30" width="78" height="60" rx="8" fill="#fff" stroke="#e3e7ec" transform="rotate(8 131 60)" />
      <g transform="rotate(-6 100 72)">
        <Solid id={id} shape={(f) => <rect x="52" y="36" width="96" height="74" rx="9" fill={f} />} />
        <rect x="60" y="44" width="80" height="58" rx="5" fill="#fff" />
        <path d="M62 100l24-26 16 16 12-12 24 22z" fill={G.light} /><circle cx="122" cy="58" r="7" fill={G.gold} />
      </g>
      <Spark x={172} y={110} s={0.6} />
    </>
  ),
  vault: (id) => (
    <>
      <Solid id={id} shape={(f) => <rect x="56" y="22" width="100" height="94" rx="12" fill={f} />} />
      <circle cx="106" cy="69" r="30" fill="#fff" opacity=".18" /><circle cx="106" cy="69" r="22" fill="none" stroke="#fff" strokeWidth="5" />
      {[0, 60, 120, 180, 240, 300].map((a) => <line key={a} x1="106" y1="47" x2="106" y2="40" stroke="#fff" strokeWidth="4" strokeLinecap="round" transform={`rotate(${a} 106 69)`} />)}
      <circle cx="106" cy="69" r="6" fill="#fff" /><rect x="64" y="40" width="6" height="18" rx="3" fill={G.deep} /><rect x="64" y="80" width="6" height="18" rx="3" fill={G.deep} />
      <path d="M150 100l12-16 10 8 12-22" stroke={G.elec} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  feed: (id) => (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${i * 10} ${i * 30})`} opacity={1 - i * 0.18}>
          <Solid id={id} dx={2} dy={4} gloss={i === 0} shape={(f) => <rect x="56" y="22" width="96" height="24" rx="8" fill={f} />} />
          <circle cx="70" cy="34" r="6" fill="#fff" /><rect x="82" y="30" width="36" height="4" rx="2" fill="#fff" opacity=".8" />
          <rect x="82" y="37" width="22" height="3" rx="1.5" fill="#fff" opacity=".5" /><rect x="128" y="31" width="16" height="6" rx="3" fill={i === 1 ? G.gold : "#fff"} />
        </g>
      ))}
      <path d="M176 28v76M170 96l6 10 6-10" stroke={G.elec} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  trophy: (id) => (
    <>
      <circle cx="108" cy="60" r="44" fill={`url(#${id}glow)`} />
      <path d="M76 36h-14c0 22 12 30 24 30M140 36h14c0 22-12 30-24 30" stroke={G.gold} strokeWidth="6" fill="none" />
      <Solid id={id} shape={(f) => <path d="M76 26h64v24c0 22-14 36-32 36s-32-14-32-36z" fill={f} />} />
      <rect x="102" y="86" width="12" height="16" fill={G.deep} />
      <Solid id={id} dx={2} dy={3} gloss={false} shape={(f) => <rect x="84" y="102" width="48" height="14" rx="4" fill={f} />} />
      <path d="M108 38l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#fff" />
    </>
  ),
  knight: (id) => (
    <>
      <circle cx="148" cy="40" r="20" fill="#fff" filter={`url(#${id}sh)`} />
      <text x="148" y="47" textAnchor="middle" fontSize="18" fontWeight="700" fill={G.shade} fontFamily="Arial, sans-serif">VS</text>
      <Solid id={id} shape={(f) => <path d="M70 116h60l-6-14c10-14 12-34 2-52-10-16-30-24-44-20l4 10-18 18 6 10 14-6c4 4 2 10-4 18l-10 22z" fill={f} />} />
      <circle cx="96" cy="48" r="4" fill="#fff" />
      <Solid id={id} dx={2} dy={3} gloss={false} shape={(f) => <rect x="62" y="112" width="76" height="10" rx="4" fill={f} />} />
    </>
  ),
};

/** The illustration for one topic, sized to fill its box. */
export function TopicArt({ topic, className, style }: { topic: Topic; className?: string; style?: CSSProperties }) {
  const id = `ya${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 200 140" className={className} style={style} aria-hidden focusable="false">
      <Defs id={id} />
      {ART[topic](id)}
    </svg>
  );
}
