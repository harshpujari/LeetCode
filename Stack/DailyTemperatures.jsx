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
const T = 'all 0.35s cubic-bezier(0.4,0,0.2,1)';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Problem Setup
//   Default: temperatures = [73,74,75,71,69,72,76,73]   (LeetCode example 1) → [1,1,4,2,1,1,0,0]
//   Any custom input can be entered in the UI; steps are regenerated.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const DEFAULT = [73, 74, 75, 71, 69, 72, 76, 73];
const MAX_N = 20;
const MIN_T = 30, MAX_T = 100;

const PRESETS = [
  { label: 'example 1', v: [73, 74, 75, 71, 69, 72, 76, 73] },
  { label: 'example 2', v: [30, 40, 50, 60] },
  { label: 'example 3', v: [30, 60, 90] },
  { label: 'cooling',   v: [90, 80, 70, 60, 50] },
  { label: 'ties',      v: [70, 70, 70, 71] },
  { label: 'big pop',   v: [60, 55, 50, 45, 40, 80] },
];

function parseTemps(text) {
  const tokens = text.split(/[\s,\[\]]+/).filter(Boolean);
  if (!tokens.length) return { error: 'temperatures is empty.' };
  if (tokens.length > MAX_N) return { error: `At most ${MAX_N} days (got ${tokens.length}).` };
  const out = [];
  for (const t of tokens) {
    if (!/^\d+$/.test(t)) return { error: `"${t}" is not a whole number.` };
    const v = Number(t);
    if (v < MIN_T || v > MAX_T) return { error: `Temperatures must be in ${MIN_T}…${MAX_T} (LeetCode's range; got ${v}).` };
    out.push(v);
  }
  return { value: out };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Code Lines
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const CODE = [
  { t: "def dailyTemperatures(self, temperatures: list[int]) -> list[int]:", ind: 0 }, // 0
  { t: "n = len(temperatures)",                                             ind: 1 }, // 1
  { t: "answer = [0] * n",                                                  ind: 1 }, // 2
  { t: "stack = []  # stores indices",                                      ind: 1 }, // 3
  { t: "",                                                                  ind: 0 }, // 4
  { t: "for i, temp in enumerate(temperatures):",                           ind: 1 }, // 5
  { t: "while stack and temp > temperatures[stack[-1]]:",                   ind: 2 }, // 6
  { t: "prev_index = stack.pop()",                                          ind: 3 }, // 7
  { t: "answer[prev_index] = i - prev_index",                               ind: 3 }, // 8
  { t: "stack.append(i)",                                                   ind: 2 }, // 9
  { t: "",                                                                  ind: 0 }, // 10
  { t: "return answer",                                                     ind: 1 }, // 11
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Steps — one per pop (an answer gets filled) and one per push.
//
// Example trace for the default input:
//   i=0 73: push                       stack [0]
//   i=1 74: pop 0 → ans[0]=1, push     stack [1]
//   i=2 75: pop 1 → ans[1]=1, push     stack [2]
//   i=3 71: push                       stack [2,3]
//   i=4 69: push                       stack [2,3,4]
//   i=5 72: pop 4 → 1, pop 3 → 2, push stack [2,5]
//   i=6 76: pop 5 → 1, pop 2 → 4, push stack [6]
//   i=7 73: push                       stack [6,7]
//   return [1,1,4,2,1,1,0,0]
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function buildSteps(temps) {
  const n = temps.length;
  const answer = Array(n).fill(0);
  const filled = new Set();
  const stack = [];
  const steps = [];
  const snap = (extra) => ({
    i: null, stack: [...stack], answer: [...answer], filled: [...filled],
    popped: null, phase: null, ...extra,
  });

  steps.push(snap({
    title: 'Initial Setup',
    desc:
      `For each day, find how many days until a warmer one. answer starts as all 0s, which is also the right answer for days that never get a warmer day. ` +
      `The stack holds indices of days still waiting for a warmer day. Their temperatures never increase from bottom to top: if a later day were warmer than an earlier one, the earlier one would already have been answered and popped. ` +
      `So when a new day arrives, it only needs to check the top of the stack.`,
    phase: 'init', codeHL: [1, 2, 3],
  }));

  temps.forEach((temp, i) => {
    let first = true;
    while (stack.length && temp > temps[stack[stack.length - 1]]) {
      const p = stack.pop();
      answer[p] = i - p;
      filled.add(p);
      steps.push(snap({
        title: `i=${i} (${temp}°): pop ${p} (${temps[p]}°) → answer[${p}] = ${i} − ${p} = ${i - p}`,
        desc:
          `${temp}° > ${temps[p]}° on top of the stack, so day ${i} is the first warmer day after day ${p}. ` +
          `It has to be the *first*: every day between them was either cooler than ${temps[p]}° or already popped. ` +
          `Pop ${p} and set answer[${p}] = i − prev_index = ${i} − ${p} = ${i - p}. Then check the new top.`,
        i, popped: p, phase: 'pop', codeHL: first ? [5, 6, 7, 8] : [6, 7, 8],
      }));
      first = false;
    }
    const top = stack.length ? stack[stack.length - 1] : null;
    stack.push(i);
    let why;
    if (top === null) why = first ? `The stack is empty, so there's nothing to compare.` : `The stack is now empty, so the while loop stops.`;
    else why = `${temp}° is not warmer than ${temps[top]}° (day ${top}, the top of the stack)${temp === temps[top] ? `. Equal doesn't count: the check is strictly >` : ''}, so the while loop ${first ? "doesn't run" : 'stops'}.`;
    steps.push(snap({
      title: `i=${i} (${temp}°): push ${i}`,
      desc: `${first ? `Day ${i}: ${temp}°. ` : ''}${why} Push ${i}: day ${i} now waits for a warmer day of its own.`,
      i, phase: 'push', codeHL: first ? [5, 6, 9] : [6, 9],
    }));
  });

  const waiting = [...stack];
  steps.push(snap({
    title: `Result: [${answer.join(',')}] ✓`,
    desc:
      `All days have been processed. ` +
      (waiting.length
        ? `Day${waiting.length === 1 ? '' : 's'} ${waiting.join(', ')} ${waiting.length === 1 ? 'is' : 'are'} still on the stack: no warmer day ever came, so their answer stays at the initial 0. `
        : `The stack is empty: every day found a warmer one. `) +
      `Each index is pushed once and popped at most once, so even with the inner while loop this is O(n) time.`,
    phase: 'result', codeHL: [11],
  }));
  return steps;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Components
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function TempChart({ temps, s }) {
  const n = temps.length;
  const GAP = n > 14 ? 4 : 8;
  const COL = Math.max(22, Math.min(46, Math.floor((520 + GAP) / n) - GAP));
  const STEP = COL + GAP;
  const W = n * STEP - GAP;
  const lo = Math.min(...temps) - 5, hi = Math.max(...temps);
  const CH = 130, ARC = 48;
  const hOf = (t) => 14 + ((t - lo) / Math.max(hi - lo, 1)) * (CH - 22);
  const inStack = new Set(s.stack);
  const filled = new Set(s.filled);
  const cx = (j) => j * STEP + COL / 2;

  return (
    <div style={{ overflowX: 'auto', padding: '6px 16px 6px' }}>
      <div style={{ width: W, margin: '0 auto' }}>
        <svg width={W} height={ARC} style={{ display: 'block' }}>
          {s.popped !== null && (
            <g>
              <path d={`M ${cx(s.popped)} ${ARC - 2} C ${cx(s.popped)} 8, ${cx(s.i)} 8, ${cx(s.i)} ${ARC - 2}`} fill="none" stroke={C.orange} strokeWidth={2} />
              <text x={(cx(s.popped) + cx(s.i)) / 2} y={14} textAnchor="middle" fontFamily={mono} fontSize={10} fontWeight={700} fill={C.orange}>{s.i - s.popped} day{s.i - s.popped === 1 ? '' : 's'}</text>
            </g>
          )}
        </svg>
        <div style={{ position: 'relative', height: CH, borderBottom: `1px solid ${C.border}` }}>
          {temps.map((t, j) => {
            const isI = j === s.i;
            const isPop = j === s.popped;
            const stacked = inStack.has(j);
            const done = filled.has(j) && !isPop;
            const future = s.i !== null && j > s.i && s.phase !== 'result';
            let bd = C.border, bg = C.surface2, fg = C.text;
            if (future)  { bd = C.border + '66'; bg = 'transparent'; fg = C.dim + '88'; }
            if (done)    { bd = C.green + '77'; bg = C.greenGlow; fg = C.green; }
            if (stacked) { bd = C.accent; bg = C.accentGlow; fg = C.accent; }
            if (isPop)   { bd = C.orange; bg = C.orangeGlow; fg = C.orange; }
            if (isI)     { bd = C.purple; bg = C.purpleGlow; fg = C.purple; }
            return (
              <div key={j} style={{
                position: 'absolute', left: j * STEP, bottom: 0, width: COL, height: hOf(t),
                background: bg, borderTop: `2px solid ${bd}`, borderLeft: `2px solid ${bd}`, borderRight: `2px solid ${bd}`,
                borderRadius: '5px 5px 0 0', display: 'flex', justifyContent: 'center', paddingTop: 3,
                fontFamily: mono, fontSize: COL > 30 ? 11 : 9, fontWeight: 700, color: fg, transition: T,
              }}>{t}°</div>
            );
          })}
        </div>
        <div style={{ position: 'relative', height: 34 }}>
          {temps.map((_, j) => (
            <div key={j} style={{ position: 'absolute', left: j * STEP, width: COL, top: 3, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontFamily: mono, fontSize: 9, color: C.dim }}>{j}</span>
              {j === s.i && <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: C.purple }}>▲ i</span>}
            </div>
          ))}
        </div>
        {/* answer row */}
        <div style={{ display: 'flex', gap: GAP, alignItems: 'center' }}>
          {s.answer.map((a, j) => {
            const isPop = j === s.popped;
            const done = filled.has(j);
            const final = s.phase === 'result';
            const col = isPop ? C.orange : done ? C.green : final ? C.dim : C.border;
            return (
              <div key={j} style={{
                width: COL, height: 28, borderRadius: 6, border: `${isPop ? 2 : 1}px solid ${col}${isPop ? '' : '88'}`,
                background: isPop ? C.orangeGlow : done ? C.greenGlow : 'transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontFamily: mono, fontSize: 12, fontWeight: 700, color: col, transition: T,
              }}>{done || final ? a : '·'}</div>
            );
          })}
        </div>
        <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginTop: 4 }}>answer · "·" = not decided yet (still 0)</div>
      </div>
    </div>
  );
}

function StackStrip({ temps, s }) {
  return (
    <div style={{ padding: '10px 16px 12px' }}>
      <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, letterSpacing: 1, marginBottom: 6 }}>STACK (bottom → top) · days waiting for a warmer day</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap', minHeight: 40, padding: 6, borderRadius: 8, background: C.bg, border: `1px solid ${C.border}` }}>
        {!s.stack.length && s.popped === null && <span style={{ fontFamily: mono, fontSize: 11, color: C.dim, padding: '0 6px' }}>[ empty ]</span>}
        {s.stack.map((k, idx) => {
          const top = idx === s.stack.length - 1;
          return (
            <div key={k} style={{ minWidth: 40, padding: '4px 6px', borderRadius: 6, textAlign: 'center', background: top ? C.accentGlow : C.surface2, border: `1px solid ${top ? C.accent + '66' : C.border}`, transition: T }}>
              <div style={{ fontFamily: mono, fontSize: 12, fontWeight: 700, color: top ? C.accent : C.text }}>{k}</div>
              <div style={{ fontFamily: mono, fontSize: 8, color: C.dim }}>{temps[k]}°</div>
            </div>
          );
        })}
        {s.popped !== null && (
          <>
            <span style={{ fontFamily: mono, fontSize: 10, color: C.orange, padding: '0 2px' }}>← pop</span>
            <div style={{ minWidth: 40, padding: '4px 6px', borderRadius: 6, textAlign: 'center', background: C.orangeGlow, border: `1px dashed ${C.orange}66` }}>
              <div style={{ fontFamily: mono, fontSize: 12, fontWeight: 700, color: C.orange, textDecoration: 'line-through' }}>{s.popped}</div>
              <div style={{ fontFamily: mono, fontSize: 8, color: C.dim }}>{temps[s.popped]}°</div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function InputPanel({ text, setText, error, onRun, onPreset, current }) {
  const cur = current.join(',');
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Input — temperatures</div>
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') onRun(); }}
            placeholder="e.g. 73,74,75,71,69,72,76,73" spellCheck={false}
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
          <span style={{ fontFamily: mono, fontSize: 10, color: C.dim, marginLeft: 'auto' }}>≤ {MAX_N} days · {MIN_T}–{MAX_T}°</span>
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

function StatePanel({ temps, s }) {
  const dash = '—';
  const pop = s.phase === 'pop';
  const top = s.stack.length ? s.stack[s.stack.length - 1] : null;
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Algo State</div>
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <VarRow name="i" value={s.i ?? dash} color={C.purple} glow={C.purpleGlow} active={s.i !== null && s.phase !== 'result'} />
        <VarRow name="temp" value={s.i !== null && s.phase !== 'result' ? `${temps[s.i]}°` : dash} color={C.purple} glow={C.purpleGlow} active={s.i !== null && s.phase !== 'result'} />
        <VarRow name="prev_index" value={pop ? s.popped : dash} color={C.orange} glow={C.orangeGlow} active={pop} />
        <VarRow name="stack top" value={top !== null ? `${top} (${temps[top]}°)` : dash} color={C.accent} glow={C.accentGlow} active={s.phase === 'push'} />
        <VarRow name="answered" value={`${s.filled.length} / ${temps.length}`} color={C.green} glow={C.greenGlow} active={pop} />
        {pop && (
          <div style={{ padding: 10, borderRadius: 6, marginTop: 4, background: C.orangeGlow, border: `1px solid ${C.orange}44` }}>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginBottom: 4 }}>answer[prev_index] = i - prev_index</div>
            <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: C.orange }}>answer[{s.popped}] = {s.i} − {s.popped} = {s.i - s.popped}</div>
          </div>
        )}
        {s.phase === 'result' && (
          <div style={{ padding: 10, borderRadius: 6, textAlign: 'center', background: C.greenGlow, border: `1px solid ${C.green}44` }}>
            <div style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: C.green }}>return answer ✓</div>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginTop: 3 }}>[{s.answer.join(', ')}]</div>
          </div>
        )}
      </div>
    </div>
  );
}

function CodePanel({ highlighted }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Python Code — Monotonic Stack</div>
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
  const [temps, setTemps] = useState(DEFAULT);
  const [text, setText] = useState(DEFAULT.join(', '));
  const [error, setError] = useState(null);
  const [step, setStep] = useState(0);

  const STEPS = useMemo(() => buildSteps(temps), [temps]);
  const total = STEPS.length;
  const s = STEPS[Math.min(step, total - 1)];

  const load = (v) => { setTemps(v); setText(v.join(', ')); setError(null); setStep(0); };
  const run = () => { const r = parseTemps(text); if (r.error) { setError(r.error); return; } load(r.value); };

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
    { color: C.purple, label: 'today (i)' },
    { color: C.accent, label: 'on the stack (waiting)' },
    { color: C.orange, label: 'popped · answer filled' },
    { color: C.green, label: 'answered' },
  ];
  const atStart = step === 0, atEnd = step >= total - 1;
  const leftColor = s.phase === 'result' ? C.green : s.phase === 'pop' ? C.orange : s.phase === 'push' ? C.purple : C.accent;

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
          <h1 style={{ fontFamily: mono, fontSize: 17, fontWeight: 700, color: C.accent, letterSpacing: -0.3, marginBottom: 4 }}>Daily Temperatures</h1>
          <p style={{ fontSize: 13, color: C.dim }}>temperatures = [{temps.join(', ')}] &nbsp;&middot;&nbsp; Monotonic Stack &nbsp;&middot;&nbsp; Use &larr; &rarr; keys or buttons</p>
        </div>

        <InputPanel text={text} setText={setText} error={error} onRun={run} onPreset={load} current={temps} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 12 }}>
          <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: C.text }}>{s.title}</div>
          <div style={{ fontFamily: mono, fontSize: 11, color: C.dim, flexShrink: 0, background: C.surface, padding: '3px 10px', borderRadius: 6 }}>Step {step + 1} / {total}</div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'stretch' }}>
          <div style={{ flex: '1 1 480px', minWidth: 0, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Temperatures · {temps.length} days</div>
            <TempChart temps={temps} s={s} />
            <StackStrip temps={temps} s={s} />
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', padding: '2px 12px 16px', fontFamily: mono, fontSize: 10 }}>
              {LEGEND.map(({ color, label }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: color }} /><span style={{ color: C.dim }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ width: 220, flexShrink: 0, flexGrow: 1, maxWidth: '100%' }}><StatePanel temps={temps} s={s} /></div>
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
