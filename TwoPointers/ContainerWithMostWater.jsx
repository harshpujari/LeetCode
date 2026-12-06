import { useState, useEffect, useMemo } from "react";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Theme
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const C = {
  bg: '#0a0e17', surface: '#111827', surface2: '#1a2340',
  border: '#2a3555', text: '#e2e8f0', dim: '#64748b',
  accent: '#38bdf8', accentGlow: 'rgba(56,189,248,0.15)',
  green: '#4ade80', greenGlow: 'rgba(74,222,128,0.15)',
  orange: '#fb923c', orangeGlow: 'rgba(251,146,60,0.15)',
  red: '#f87171', redGlow: 'rgba(248,113,113,0.15)',
  purple: '#a78bfa', purpleGlow: 'rgba(167,139,250,0.15)',
};

const mono = "'Menlo','Monaco','Cascadia Code','Consolas','JetBrains Mono',monospace";
const sans = "system-ui,-apple-system,'Segoe UI',sans-serif";
const T = 'all 0.4s cubic-bezier(0.4,0,0.2,1)';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Problem Setup
//   Default: height = [1,8,6,2,5,4,8,3,7]   (LeetCode example 1) → 49
//   Any custom input can be entered in the UI; steps are regenerated.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const DEFAULT = [1, 8, 6, 2, 5, 4, 8, 3, 7];
const MAX_N = 25;
const MAX_H = 30;

const PRESETS = [
  { label: 'example 1', v: [1, 8, 6, 2, 5, 4, 8, 3, 7] },
  { label: 'example 2', v: [1, 1] },
  { label: 'tall ends', v: [9, 2, 3, 4, 3, 2, 9] },
  { label: 'tall middle', v: [1, 2, 9, 9, 2, 1] },
  { label: 'ties', v: [4, 3, 2, 1, 4] },
  { label: 'staircase', v: [1, 2, 3, 4, 5, 6] },
];

function parseHeights(text) {
  const tokens = text.split(/[\s,\[\]]+/).filter(Boolean);
  if (tokens.length < 2) return { error: 'Need at least 2 lines to hold water.' };
  if (tokens.length > MAX_N) return { error: `At most ${MAX_N} lines (got ${tokens.length}).` };
  const out = [];
  for (const t of tokens) {
    if (!/^\d+$/.test(t)) return { error: `"${t}" is not a non-negative integer.` };
    const v = Number(t);
    if (v > MAX_H) return { error: `Heights up to ${MAX_H} so the chart stays readable (got ${v}).` };
    out.push(v);
  }
  return { value: out };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Code Lines
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const CODE = [
  { t: "def maxArea(self, height: list[int]) -> int:",   ind: 0 }, // 0
  { t: "l, r = 0, len(height) - 1",                      ind: 1 }, // 1
  { t: "best = 0",                                       ind: 1 }, // 2
  { t: "while l < r:",                                   ind: 1 }, // 3
  { t: "area = (r - l) * min(height[l], height[r])",     ind: 2 }, // 4
  { t: "best = max(best, area)",                         ind: 2 }, // 5
  { t: "if height[l] < height[r]:",                      ind: 2 }, // 6
  { t: "l += 1          # move the shorter wall",        ind: 3 }, // 7
  { t: "else:",                                          ind: 2 }, // 8
  { t: "r -= 1",                                         ind: 3 }, // 9
  { t: "return best",                                    ind: 1 }, // 10
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Steps — one per loop iteration: measure (l, r), update best, move a pointer.
//
// Example trace for the default input:
//   l r  width × min = area  best  move
//   0 8   8 × 1 =  8          8   l (1 < 7)
//   1 8   7 × 7 = 49         49   r (8 ≥ 7)
//   1 7   6 × 3 = 18         49   r
//   1 6   5 × 8 = 40         49   r (tie → else)
//   1 5   4 × 4 = 16         49   r
//   1 4   3 × 5 = 15         49   r
//   1 3   2 × 2 =  4         49   r
//   1 2   1 × 6 =  6         49   r
//   return 49
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function buildSteps(H) {
  const steps = [];
  let l = 0, r = H.length - 1, best = 0, bestPair = null;

  steps.push({
    title: `Initial Setup — l = 0, r = ${r}`,
    desc:
      `Any two lines plus the x-axis make a container. Its water level is limited by the shorter line, so area = width × min(height[l], height[r]). ` +
      `Start with the widest possible container: l at the first line, r at the last. From here the width can only shrink, ` +
      `so the only way to find a bigger area is to find taller lines.`,
    l, r, area: null, best, bestPair, move: null, phase: 'init', codeHL: [1, 2],
  });

  let it = 0;
  while (l < r) {
    it++;
    const w = r - l, h = Math.min(H[l], H[r]);
    const area = w * h;
    const improved = area > best;
    if (improved) { best = area; bestPair = [l, r]; }
    const moveL = H[l] < H[r];
    const tie = H[l] === H[r];
    const shorter = moveL ? 'l' : 'r';
    const why = moveL
      ? `height[l] = ${H[l]} < height[r] = ${H[r]}, so the left line is the shorter wall. Every other container that uses line ${l} would be narrower than this one and still capped at height ≤ ${H[l]}, so none can beat ${area}. Line ${l} is used up: l += 1.`
      : tie
        ? `height[l] = height[r] = ${H[l]}, so the else branch moves r. Either move is safe: any other container using either of these lines is narrower and still capped at ≤ ${H[l]}.`
        : `height[l] = ${H[l]} ≥ height[r] = ${H[r]}, so the right line is the shorter wall. Every other container that uses line ${r} would be narrower and still capped at height ≤ ${H[r]}, so none can beat ${area}. Line ${r} is used up: r -= 1.`;
    steps.push({
      title: `#${it} l=${l}, r=${r}: ${w} × ${h} = ${area}${improved ? ' ★ new best' : ''} → move ${shorter}`,
      desc: `Width = r − l = ${w}. Water level = min(${H[l]}, ${H[r]}) = ${h}. Area = ${w} × ${h} = ${area}. ` +
        (improved ? `That beats the old best, so best = ${area}. ` : `best stays ${best}. `) + why,
      l, r, area, w, h, best, bestPair, improved, move: shorter, phase: 'step', codeHL: [3, 4, 5, ...(moveL ? [6, 7] : [6, 8, 9])],
    });
    if (moveL) l++; else r--;
  }

  steps.push({
    title: `Result: ${best} ✓`,
    desc:
      `l and r met at line ${l}, so there are no containers left to check. ` +
      (bestPair ? `The best container uses lines ${bestPair[0]} and ${bestPair[1]}: width ${bestPair[1] - bestPair[0]} × height ${Math.min(H[bestPair[0]], H[bestPair[1]])} = ${best}. ` : `Every container had area 0. `) +
      `Each step dropped one line that provably can't do better, so only ${it} of the ${(H.length * (H.length - 1)) / 2} possible pairs were measured. O(n) time.`,
    l, r, area: null, best, bestPair, move: null, phase: 'result', codeHL: [3, 10],
  });
  return steps;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Components
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function Chart({ H, s }) {
  const n = H.length;
  const GAP = n > 16 ? 6 : 12;
  const COL = Math.max(10, Math.min(26, Math.floor((520 + GAP) / n) - GAP));
  const STEP = COL + GAP;
  const W = n * STEP - GAP;
  const maxH = Math.max(...H, 1);
  const UNIT = Math.max(5, Math.min(22, Math.floor(170 / maxH)));
  const CH = (maxH + 1) * UNIT;
  const x = (j) => j * STEP;
  const done = s.phase === 'result';
  const span = (a, b) => x(b) + COL - x(a);

  return (
    <div style={{ overflowX: 'auto', padding: '22px 16px 6px' }}>
      <div style={{ width: W, margin: '0 auto' }}>
        <div style={{ position: 'relative', height: CH, borderBottom: `1px solid ${C.border}` }}>
          {/* current container */}
          {s.phase === 'step' && (
            <div style={{
              position: 'absolute', left: x(s.l) + COL / 2, width: x(s.r) - x(s.l), bottom: 0, height: s.h * UNIT,
              background: s.improved ? 'rgba(74,222,128,0.22)' : 'rgba(56,189,248,0.22)',
              borderTop: `2px solid ${s.improved ? C.green : C.accent}`, transition: T,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {s.h * UNIT >= 16 && <span style={{ fontFamily: mono, fontSize: 11, fontWeight: 700, color: C.text, background: C.bg + 'cc', padding: '1px 5px', borderRadius: 4 }}>{s.w}×{s.h}={s.area}</span>}
            </div>
          )}
          {/* best container outline */}
          {s.bestPair && (
            <div style={{
              position: 'absolute', left: x(s.bestPair[0]) + COL / 2, width: x(s.bestPair[1]) - x(s.bestPair[0]), bottom: 0,
              height: Math.min(H[s.bestPair[0]], H[s.bestPair[1]]) * UNIT,
              borderTop: `2px dashed ${C.green}`, borderLeft: `2px dashed ${C.green}`, borderRight: `2px dashed ${C.green}`,
              background: done ? C.greenGlow : 'transparent', pointerEvents: 'none', transition: T, zIndex: 2,
            }}>
              <span style={{ position: 'absolute', right: 0, top: -15, fontFamily: mono, fontSize: 9, fontWeight: 700, color: C.green }}>best={s.best}</span>
            </div>
          )}
          {/* lines */}
          {H.map((h, j) => {
            const isL = j === s.l && !done, isR = j === s.r && !done;
            const out = !done && (j < s.l || j > s.r);
            const moving = s.phase === 'step' && ((s.move === 'l' && isL) || (s.move === 'r' && isR));
            let col = C.dim;
            if (isL) col = C.purple;
            if (isR) col = C.orange;
            if (out) col = C.border;
            return (
              <div key={j} style={{
                position: 'absolute', left: x(j), bottom: 0, width: COL, height: Math.max(h * UNIT, 2),
                background: out ? 'transparent' : col + (isL || isR ? '55' : '33'),
                borderTop: `2px solid ${col}`, borderLeft: `2px solid ${col}`, borderRight: `2px solid ${col}`,
                borderRadius: '4px 4px 0 0', opacity: out ? 0.45 : 1, zIndex: 3, transition: T,
                display: 'flex', justifyContent: 'center', paddingTop: 2,
                fontFamily: mono, fontSize: 9, fontWeight: 700, color: isL || isR ? C.text : C.dim,
              }}>
                {h * UNIT >= 14 && COL >= 16 ? h : ''}
                {moving && <span style={{ position: 'absolute', top: -16, fontSize: 11, color: col }}>{s.move === 'l' ? '→' : '←'}</span>}
              </div>
            );
          })}
        </div>
        <div style={{ position: 'relative', height: 32 }}>
          {H.map((_, j) => (
            <div key={j} style={{ position: 'absolute', left: x(j) - 4, width: COL + 8, top: 3, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontFamily: mono, fontSize: 9, color: C.dim }}>{j}</span>
              {!done && j === s.l && <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: C.purple }}>l</span>}
              {!done && j === s.r && <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: C.orange }}>r</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function InputPanel({ text, setText, error, onRun, onPreset, current }) {
  const cur = current.join(',');
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Input — height</div>
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') onRun(); }}
            placeholder="e.g. 1,8,6,2,5,4,8,3,7" spellCheck={false}
            style={{ flex: 1, minWidth: 0, fontFamily: mono, fontSize: 13, color: C.text, background: C.surface2, border: `1px solid ${error ? C.red + '88' : C.border}`, borderRadius: 8, padding: '8px 12px', outline: 'none' }} />
          <button onClick={onRun} style={{ fontFamily: mono, fontSize: 12, fontWeight: 600, padding: '8px 18px', borderRadius: 8, background: C.accent, color: '#0a0e17', border: `1px solid ${C.accent}`, cursor: 'pointer', flexShrink: 0 }}>Run</button>
        </div>
        {error && <div style={{ fontFamily: mono, fontSize: 11, color: C.red }}>✗ {error}</div>}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontFamily: mono, fontSize: 10, color: C.dim, marginRight: 2 }}>presets:</span>
          {PRESETS.map(({ label, v }) => {
            const active = v.join(',') === cur;
            return (
              <button key={label} onClick={() => onPreset(v)} title={`[${v.join(', ')}]`} style={{
                fontFamily: mono, fontSize: 10, fontWeight: 600, padding: '4px 10px', borderRadius: 6, cursor: 'pointer',
                background: active ? C.accentGlow : C.surface2, color: active ? C.accent : C.dim, border: `1px solid ${active ? C.accent + '55' : C.border}`,
              }}>{label}</button>
            );
          })}
          <span style={{ fontFamily: mono, fontSize: 10, color: C.dim, marginLeft: 'auto' }}>2–{MAX_N} lines · heights 0–{MAX_H}</span>
        </div>
      </div>
    </div>
  );
}

function VarRow({ name, value, color, glow, active }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 10px', borderRadius: 6, background: active ? glow : C.surface2, border: `1px solid ${active ? color + '55' : C.border}`, transition: T }}>
      <span style={{ fontFamily: mono, fontSize: 11, color: C.dim }}>{name}</span>
      <span style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: active ? color : C.text }}>{value}</span>
    </div>
  );
}

function StatePanel({ H, s }) {
  const dash = '—';
  const st = s.phase === 'step';
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Algo State</div>
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <VarRow name="l" value={s.phase === 'result' ? dash : `${s.l} (h=${H[s.l]})`} color={C.purple} glow={C.purpleGlow} active={st && s.move === 'l'} />
        <VarRow name="r" value={s.phase === 'result' ? dash : `${s.r} (h=${H[s.r]})`} color={C.orange} glow={C.orangeGlow} active={st && s.move === 'r'} />
        <VarRow name="width" value={st ? s.w : dash} color={C.accent} glow={C.accentGlow} active={st} />
        <VarRow name="min height" value={st ? s.h : dash} color={C.accent} glow={C.accentGlow} active={st} />
        <VarRow name="area" value={st ? s.area : dash} color={C.accent} glow={C.accentGlow} active={st} />
        <VarRow name="best" value={s.best} color={C.green} glow={C.greenGlow} active={!!s.improved || s.phase === 'result'} />
        {st && (
          <div style={{ padding: 10, borderRadius: 6, marginTop: 4, background: s.move === 'l' ? C.purpleGlow : C.orangeGlow, border: `1px solid ${s.move === 'l' ? C.purple : C.orange}44` }}>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginBottom: 4 }}>height[l] &lt; height[r] ?</div>
            <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: s.move === 'l' ? C.purple : C.orange }}>
              {H[s.l]} {H[s.l] < H[s.r] ? '<' : H[s.l] === H[s.r] ? '=' : '>'} {H[s.r]} → {s.move === 'l' ? 'l += 1' : 'r -= 1'}
            </div>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginTop: 5 }}>move the shorter wall</div>
          </div>
        )}
        {s.phase === 'result' && (
          <div style={{ padding: 10, borderRadius: 6, textAlign: 'center', background: C.greenGlow, border: `1px solid ${C.green}44` }}>
            <div style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: C.green }}>return {s.best} ✓</div>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginTop: 3 }}>{s.bestPair ? `lines ${s.bestPair[0]} & ${s.bestPair[1]}` : 'no water'}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function CodePanel({ highlighted }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Python Code — Two Pointers</div>
      <div style={{ padding: '6px 0', overflowX: 'auto' }}>
        {CODE.map((line, i) => {
          const hl = highlighted.includes(i);
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', padding: '3px 14px 3px 0', background: hl ? C.accentGlow : 'transparent', borderLeft: `3px solid ${hl ? C.accent : 'transparent'}`, transition: 'background 0.3s, border-color 0.3s' }}>
              <span style={{ fontFamily: mono, fontSize: 10, color: C.dim, width: 32, textAlign: 'right', marginRight: 14, userSelect: 'none', flexShrink: 0 }}>{i + 1}</span>
              <span style={{ fontFamily: mono, fontSize: 13, color: hl ? C.text : C.dim, whiteSpace: 'pre', transition: 'color 0.3s' }}>{'  '.repeat(line.ind)}{line.t}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Main App
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
export default function App() {
  const [H, setH] = useState(DEFAULT);
  const [text, setText] = useState(DEFAULT.join(', '));
  const [error, setError] = useState(null);
  const [step, setStep] = useState(0);

  const STEPS = useMemo(() => buildSteps(H), [H]);
  const total = STEPS.length;
  const s = STEPS[Math.min(step, total - 1)];

  const load = (v) => { setH(v); setText(v.join(', ')); setError(null); setStep(0); };
  const run = () => { const r = parseHeights(text); if (r.error) { setError(r.error); return; } load(r.value); };

  useEffect(() => {
    const handle = (e) => {
      if (e.target instanceof HTMLInputElement && e.target.type === 'text') return;
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); setStep(p => Math.min(p + 1, total - 1)); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); setStep(p => Math.max(p - 1, 0)); }
    };
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, [total]);

  const LEGEND = [
    { color: C.purple, label: 'l' },
    { color: C.orange, label: 'r' },
    { color: C.accent, label: 'current container' },
    { color: C.green, label: 'best so far' },
    { color: C.border, label: 'ruled out' },
  ];
  const atStart = step === 0, atEnd = step >= total - 1;
  const leftColor = s.phase === 'result' || s.improved ? C.green : s.phase === 'step' ? C.accent : C.accent;

  return (
    <div style={{ background: C.bg, minHeight: '100vh', color: C.text, fontFamily: sans, padding: '20px 12px' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { height: 6px; }
        ::-webkit-scrollbar-track { background: ${C.surface}; border-radius: 3px; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 3px; }
        input[type=range] { -webkit-appearance: none; width: 100%; height: 6px; background: ${C.border}; border-radius: 3px; outline: none; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 18px; height: 18px; border-radius: 50%; background: ${C.accent}; cursor: pointer; box-shadow: 0 0 8px ${C.accentGlow}; }
        input[type=range]::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; background: ${C.accent}; cursor: pointer; border: none; box-shadow: 0 0 8px ${C.accentGlow}; }
        input[type=text]:focus { border-color: ${C.accent}88 !important; }
      `}</style>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <div style={{ marginBottom: 20 }}>
          <h1 style={{ fontFamily: mono, fontSize: 17, fontWeight: 700, color: C.accent, letterSpacing: -0.3, marginBottom: 4 }}>Container With Most Water</h1>
          <p style={{ fontSize: 13, color: C.dim }}>height = [{H.join(', ')}] &nbsp;&middot;&nbsp; Two Pointers &nbsp;&middot;&nbsp; Use &larr; &rarr; keys or buttons</p>
        </div>

        <InputPanel text={text} setText={setText} error={error} onRun={run} onPreset={load} current={H} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 12 }}>
          <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: C.text }}>{s.title}</div>
          <div style={{ fontFamily: mono, fontSize: 11, color: C.dim, flexShrink: 0, background: C.surface, padding: '3px 10px', borderRadius: 6 }}>Step {step + 1} / {total}</div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'stretch' }}>
          <div style={{ flex: '1 1 480px', minWidth: 0, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Lines · {H.length}</div>
            <Chart H={H} s={s} />
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', padding: '2px 12px 16px', fontFamily: mono, fontSize: 10 }}>
              {LEGEND.map(({ color, label }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: color }} /><span style={{ color: C.dim }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ width: 220, flexShrink: 0, flexGrow: 1, maxWidth: '100%' }}><StatePanel H={H} s={s} /></div>
        </div>

        <div style={{ background: C.surface, borderTop: `1px solid ${C.border}`, borderRight: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, borderLeft: `3px solid ${leftColor}`, borderRadius: '0 10px 10px 0', padding: '14px 18px', marginBottom: 16 }}>
          <p style={{ fontSize: 13, color: C.dim, lineHeight: 1.7, fontFamily: sans }}>{s.desc}</p>
        </div>

        <div style={{ marginBottom: 20 }}><CodePanel highlighted={s.codeHL} /></div>

        <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, padding: '16px 20px' }}>
          <input type="range" min={0} max={Math.max(total - 1, 0)} value={step} onChange={(e) => setStep(Number(e.target.value))} style={{ width: '100%' }} />
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 14 }}>
            <button onClick={() => setStep(0)} disabled={atStart} style={{ fontFamily: mono, fontSize: 11, fontWeight: 600, padding: '8px 14px', borderRadius: 8, background: C.surface2, color: atStart ? C.dim : C.text, border: `1px solid ${C.border}`, cursor: atStart ? 'default' : 'pointer' }}>Reset</button>
            <button onClick={() => setStep(Math.max(0, step - 1))} disabled={atStart} style={{ fontFamily: mono, fontSize: 12, fontWeight: 600, padding: '8px 20px', borderRadius: 8, background: atStart ? C.surface2 : C.accent + '20', color: atStart ? C.dim : C.accent, border: `1px solid ${atStart ? C.border : C.accent + '40'}`, cursor: atStart ? 'default' : 'pointer' }}>&larr; Prev</button>
            <button onClick={() => setStep(Math.min(total - 1, step + 1))} disabled={atEnd} style={{ fontFamily: mono, fontSize: 12, fontWeight: 600, padding: '8px 20px', borderRadius: 8, background: atEnd ? C.surface2 : C.accent, color: atEnd ? C.dim : '#0a0e17', border: `1px solid ${atEnd ? C.border : C.accent}`, cursor: atEnd ? 'default' : 'pointer' }}>Next &rarr;</button>
          </div>
        </div>
        <p style={{ textAlign: 'center', fontSize: 11, color: C.border, marginTop: 16, fontFamily: mono }}>&larr; &rarr; arrow keys &nbsp;&middot;&nbsp; spacebar = next</p>
      </div>
    </div>
  );
}
