import { useId, type ReactNode } from "react";
import type { Resource, ResourceType } from "@/types/portal";

/**
 * Topic illustrations for resource cards, drawn in Yavrio brand colours only
 * (Light Green #06AF6E, Shade Green #069B63, Electric Blue #0CEFF6, Gold #D4AF37, White).
 * Each shape is "extruded": a darker side layer under a gradient face, plus a soft
 * gloss and shadow, so the set reads as one family of glossy 3D objects.
 */

export type Topic =
  | "card" | "link" | "shield" | "burst" | "bank" | "reconcile" | "price" | "recurring" | "globe"
  | "deck" | "play" | "book" | "star" | "target" | "legal" | "palette" | "rocket";

/** Order matters: the first rule whose words appear in the title wins. */
const RULES: [RegExp, Topic][] = [
  [/battlecard|\bvs\b|sales play|objection/i, "target"],
  [/chargeback|refund|fraud|verif|payee|security|secure|approval|protect/i, "shield"],
  [/pay(ment)? ?links?|pay by link|link/i, "link"],
  [/payout|settle/i, "burst"],
  [/direct debit|bacs|mandate|collection|recurring|subscription/i, "recurring"],
  [/reconcil|match/i, "reconcile"],
  [/international|multi-currency|currency|\bxe\b|\bfx\b|sepa|\bach\b|rails|global|swift/i, "globe"],
  [/price|pricing|cost|roi|calculator|builder/i, "price"],
  [/demo|video|webinar|training|recording|walkthrough/i, "play"],
  [/\bcards?\b|card payments|tokeni[sz]/i, "card"],
  [/bank|feed|transaction|treasury|connect|statement/i, "bank"],
  [/story|testimonial|case stud|award|cnbc/i, "star"],
  [/battlecard|\bvs\b|sales play|fits|objection|activation/i, "target"],
  [/agreement|legal|terms|contract/i, "legal"],
  [/logo|brand|screenshot|banner|theme|copy|background/i, "palette"],
  [/how to|guide|getting started|onboarding|set ?up|faq|install|journal/i, "book"],
  [/getting started|go live|launch/i, "rocket"],
  [/deck|overview|solution|brochure|whitepaper|product|one-pager|infographic/i, "deck"],
];

const BY_TYPE: Record<ResourceType, Topic> = {
  "Sales and product info": "deck", "Sales plays": "target", "Customer stories": "star", "Interactive demos": "play",
  Webinars: "play", "How-to guides": "book", Pricing: "price", "Tools and calculators": "price", "Brand assets": "palette", Legal: "legal",
};

export function topicFor(r: Pick<Resource, "title" | "type">): Topic {
  return RULES.find(([re]) => re.test(r.title))?.[1] ?? BY_TYPE[r.type];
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
};

/** The illustration for one topic, sized to fill its box. */
export function TopicArt({ topic, className }: { topic: Topic; className?: string }) {
  const id = `ya${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox="0 0 200 140" className={className} aria-hidden focusable="false">
      <Defs id={id} />
      {ART[topic](id)}
    </svg>
  );
}
