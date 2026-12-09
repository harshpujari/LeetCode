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
//   Default: nums = [0,0,1,1,1,2,2,3,3,4]   (LeetCode example 2) → 5, nums = [0,1,2,3,4,_,_,_,_,_]
//   Any custom (sorted) input can be entered in the UI; steps are regenerated.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const DEFAULT = [0, 0, 1, 1, 1, 2, 2, 3, 3, 4];
const MAX_N = 20;
const MAX_ABS = 99;

const PRESETS = [
  { label: 'example 1',  v: [1, 1, 2] },
  { label: 'example 2',  v: [0, 0, 1, 1, 1, 2, 2, 3, 3, 4] },
  { label: 'all same',   v: [7, 7, 7, 7] },
  { label: 'all unique', v: [1, 2, 3, 4, 5] },
  { label: 'negatives',  v: [-3, -3, -1, 0, 0, 0, 5] },
  { label: 'single',     v: [42] },
  { label: 'empty',      v: [] },
];

function parseNums(text) {
  const tokens = text.split(/[\s,\[\]]+/).filter(Boolean);
  if (tokens.length > MAX_N) return { error: `At most ${MAX_N} numbers (got ${tokens.length}).` };
  const out = [];
  for (const t of tokens) {
    if (!/^-?\d+$/.test(t)) return { error: `"${t}" is not an integer.` };
    const v = Number(t);
    if (Math.abs(v) > MAX_ABS) return { error: `Values must be in -${MAX_ABS}…${MAX_ABS} (got ${v}).` };
    out.push(v);
  }
  for (let i = 1; i < out.length; i++) {
    if (out[i] < out[i - 1]) return { error: `nums must be sorted (non-decreasing): ${out[i - 1]} comes before ${out[i]}.` };
  }
  return { value: out };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Code Lines
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const CODE = [
  { t: "def removeDuplicates(self, nums: List[int]) -> int:", ind: 0 }, // 0
  { t: "if not nums:",                                        ind: 1 }, // 1
  { t: "return 0",                                            ind: 2 }, // 2
  { t: "k = 1  # next free slot for a unique value",          ind: 1 }, // 3
  { t: "for i in range(1, len(nums)):",                       ind: 1 }, // 4
  { t: "if nums[i] != nums[i - 1]:",                          ind: 2 }, // 5
  { t: "nums[k] = nums[i]  # move it to the next unique slot", ind: 3 }, // 6
  { t: "k += 1",                                              ind: 3 }, // 7
  { t: "return k",                                            ind: 1 }, // 8
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Steps — one per loop iteration (plus setup and result).
//
// Example trace for [1,1,2]:
//   i=1: nums[1]=1 == nums[0]=1 → duplicate, skip          k=1
//   i=2: nums[2]=2 != nums[1]=1 → nums[1] = 2, k=2   nums=[1,2,2]
//   return 2
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function buildSteps(input) {
  const nums = [...input];
  const n = nums.length;
  const steps = [];

  if (n === 0) {
    steps.push({
      title: 'Result: k = 0 ✓', arr: [], i: null, k: 0, wrote: null, dup: null, phase: 'result',
      desc: 'nums is empty, so the early return fires: return 0. There are no values, so there are no unique values either.',
      codeHL: [1, 2],
    });
    return steps;
  }

  let k = 1;
  steps.push({
    title: 'Initial Setup — k = 1',
    desc:
      `Two pointers walk the same array. i reads every element; k marks where the next new value should be written. ` +
      `nums[0] is always unique (nothing comes before it), so it stays put and k starts at 1. ` +
      `Because nums is sorted, equal values sit next to each other, so a value is new exactly when it differs from the one just before it.`,
    arr: [...nums], i: null, k, wrote: null, dup: null, phase: 'init', codeHL: [3],
  });

  for (let i = 1; i < n; i++) {
    const a = nums[i], b = nums[i - 1];
    if (a !== b) {
      const slot = k;
      const same = slot === i;
      nums[k] = nums[i];
      k += 1;
      steps.push({
        title: `i=${i}: ${a} ≠ ${b} → new value, nums[${slot}] = ${a}, k → ${k}`,
        desc:
          `nums[${i}] = ${a} is different from nums[${i - 1}] = ${b}, so it's a new value. Write it into slot k = ${slot} and move k to ${k}. ` +
          (same
            ? `Here k == i (no duplicates have been skipped yet), so this just copies ${a} onto itself.`
            : `This pulls ${a} left over the ${i - slot} duplicate slot${i - slot === 1 ? '' : 's'} skipped so far. nums[0:${k}] is now [${nums.slice(0, k).join(', ')}].`),
        arr: [...nums], i, k, wrote: { from: i, to: slot, same }, dup: false, cmp: [a, b], phase: 'step', codeHL: [4, 5, 6, 7],
      });
    } else {
      steps.push({
        title: `i=${i}: ${a} == ${b} → duplicate, skip (k stays ${k})`,
        desc:
          `nums[${i}] = ${a} equals nums[${i - 1}] = ${b}, so it's a duplicate. Nothing is written and k stays ${k}. ` +
          `Slot ${k} remains the next free place for a new value.`,
        arr: [...nums], i, k, wrote: null, dup: true, cmp: [a, b], phase: 'step', codeHL: [4, 5],
      });
    }
  }

  steps.push({
    title: `Result: k = ${k} ✓`,
    desc:
      `The loop is done. The first k = ${k} slots hold every distinct value in order: [${nums.slice(0, k).join(', ')}]. ` +
      (k < n ? `The ${n - k} slot${n - k === 1 ? '' : 's'} after them still hold leftover values; LeetCode only checks nums[:k], so those are shown as _. ` : `There were no duplicates, so nothing moved. `) +
      `One pass, O(n) time, O(1) extra space: the array is changed in place. ` +
      `Comparing with nums[i - 1] (not nums[k - 1]) is safe because writes only go to slot k ≤ i, and when k = i the write copies a value onto itself, so nums[i - 1] still holds its original value whenever it's read.`,
    arr: [...nums], i: null, k, wrote: null, dup: null, phase: 'result', codeHL: [8],
  });
  return steps;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Components
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function ArrayView({ s }) {
  const n = s.arr.length;
  if (!n) return <div style={{ padding: '40px 16px', textAlign: 'center', fontFamily: mono, fontSize: 12, color: C.dim }}>— empty array —</div>;
  const CELL = n > 14 ? 34 : 44, GAP = 6, STEP = CELL + GAP;
  const W = n * STEP - GAP, ARC = 44;
  const cx = (j) => j * STEP + CELL / 2;
  const done = s.phase === 'result';
  const w = s.wrote;

  return (
    <div style={{ overflowX: 'auto', padding: '8px 16px 10px' }}>
      <div style={{ width: W, margin: '0 auto' }}>
        <svg width={W} height={ARC} style={{ display: 'block' }}>
          {w && !w.same && (
            <g>
              <path d={`M ${cx(w.from)} ${ARC - 2} C ${cx(w.from)} 6, ${cx(w.to)} 6, ${cx(w.to)} ${ARC - 6}`} fill="none" stroke={C.orange} strokeWidth={2} />
              <polygon points={`${cx(w.to) - 5},${ARC - 12} ${cx(w.to) + 5},${ARC - 12} ${cx(w.to)},${ARC - 3}`} fill={C.orange} />
              <text x={(cx(w.from) + cx(w.to)) / 2} y={13} textAnchor="middle" fontFamily={mono} fontSize={10} fontWeight={700} fill={C.orange}>copy</text>
            </g>
          )}
        </svg>
        <div style={{ display: 'flex', gap: GAP }}>
          {s.arr.map((v, j) => {
            const uniq = j < s.k;
            const isI = j === s.i;
            const isPrev = s.i !== null && j === s.i - 1;
            const written = w && j === w.to;
            const tail = done && j >= s.k;
            let bd = C.border, bg = C.surface2, fg = C.text;
            if (uniq)    { bd = C.green + '77'; bg = C.greenGlow; fg = C.green; }
            if (isPrev && !done)  { bd = C.accent; bg = C.accentGlow; fg = C.accent; }
            if (written) { bd = C.orange; bg = C.orangeGlow; fg = C.orange; }
            if (isI)     { bd = s.dup ? C.red : C.purple; bg = s.dup ? C.redGlow : C.purpleGlow; fg = s.dup ? C.red : C.purple; }
            if (tail)    { bd = C.border + '88'; bg = 'transparent'; fg = C.dim + '88'; }
            return (
              <div key={j} style={{ width: CELL, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                <div style={{
                  width: CELL, height: CELL, borderRadius: 8, border: `${isI || written ? 2 : 1}px solid ${bd}`,
                  background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: mono, fontSize: CELL > 40 ? 16 : 13, fontWeight: 700, transition: T,
                }}>{tail ? '_' : v}</div>
                <span style={{ fontFamily: mono, fontSize: 9, color: C.dim }}>{j}</span>
                <div style={{ height: 26, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  {isI && <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: C.purple }}>▲ i</span>}
                  {j === s.k && !done && <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: C.orange }}>▲ k</span>}
                  {done && j === s.k - 1 && <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: C.green }}>k={s.k}</span>}
                </div>
              </div>
            );
          })}
          {s.k === n && !done && (
            <div style={{ width: CELL, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
              <div style={{ width: CELL, height: CELL, borderRadius: 8, border: `1px dashed ${C.border}` }} />
              <span style={{ fontFamily: mono, fontSize: 9, color: C.dim }}>{n}</span>
              <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: C.orange }}>▲ k</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function InputPanel({ text, setText, error, onRun, onPreset, current }) {
  const cur = current.join(',');
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Input — nums (sorted)</div>
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') onRun(); }}
            placeholder="e.g. 0,0,1,1,1,2,2,3,3,4" spellCheck={false}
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
          <span style={{ fontFamily: mono, fontSize: 10, color: C.dim, marginLeft: 'auto' }}>≤ {MAX_N} values · sorted · |v| ≤ {MAX_ABS}</span>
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

function StatePanel({ s }) {
  const dash = '—';
  const step = s.phase === 'step';
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Algo State</div>
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <VarRow name="i" value={s.i ?? dash} color={C.purple} glow={C.purpleGlow} active={step} />
        <VarRow name="k" value={s.k} color={C.orange} glow={C.orangeGlow} active={!!s.wrote} />
        <VarRow name="nums[i]" value={step ? s.cmp[0] : dash} color={C.purple} glow={C.purpleGlow} active={step} />
        <VarRow name="nums[i-1]" value={step ? s.cmp[1] : dash} color={C.accent} glow={C.accentGlow} active={step} />
        <VarRow name="duplicates skipped" value={s.phase === 'init' ? 0 : s.i !== null ? s.i + 1 - s.k : s.arr.length - s.k} color={C.red} glow={C.redGlow} active={s.dup === true} />
        {step && (
          <div style={{ padding: 10, borderRadius: 6, marginTop: 4, background: s.dup ? C.redGlow : C.orangeGlow, border: `1px solid ${s.dup ? C.red : C.orange}44`, transition: T }}>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginBottom: 4 }}>nums[i] != nums[i - 1] ?</div>
            <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: s.dup ? C.red : C.orange }}>{s.cmp[0]} {s.dup ? '==' : '!='} {s.cmp[1]}</div>
            <div style={{ fontFamily: mono, fontSize: 10, color: C.dim, marginTop: 5 }}>{s.dup ? 'skip' : `nums[${s.wrote.to}] = ${s.cmp[0]}; k += 1`}</div>
          </div>
        )}
        {s.phase === 'result' && (
          <div style={{ padding: 10, borderRadius: 6, textAlign: 'center', background: C.greenGlow, border: `1px solid ${C.green}44` }}>
            <div style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: C.green }}>return {s.k} ✓</div>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginTop: 3 }}>[{s.arr.slice(0, s.k).join(', ')}]</div>
          </div>
        )}
      </div>
    </div>
  );
}

function CodePanel({ highlighted }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Python Code — Read / Write Pointers</div>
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
  const [nums, setNums] = useState(DEFAULT);
  const [text, setText] = useState(DEFAULT.join(', '));
  const [error, setError] = useState(null);
  const [step, setStep] = useState(0);

  const STEPS = useMemo(() => buildSteps(nums), [nums]);
  const total = STEPS.length;
  const s = STEPS[Math.min(step, total - 1)];

  const load = (v) => { setNums(v); setText(v.join(', ')); setError(null); setStep(0); };
  const run = () => { const r = parseNums(text); if (r.error) { setError(r.error); return; } load(r.value); };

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
    { color: C.green, label: 'nums[0:k] — unique so far' },
    { color: C.purple, label: 'i (reading)' },
    { color: C.accent, label: 'nums[i-1] (compared)' },
    { color: C.orange, label: 'k (write slot) / just written' },
    { color: C.red, label: 'duplicate' },
  ];
  const atStart = step === 0, atEnd = step >= total - 1;
  const leftColor = s.phase === 'result' ? C.green : s.dup ? C.red : s.wrote ? C.orange : C.accent;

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
          <h1 style={{ fontFamily: mono, fontSize: 17, fontWeight: 700, color: C.accent, letterSpacing: -0.3, marginBottom: 4 }}>Remove Duplicates from Sorted Array</h1>
          <p style={{ fontSize: 13, color: C.dim }}>nums = [{nums.join(', ')}] &nbsp;&middot;&nbsp; Two Pointers (read i / write k) &nbsp;&middot;&nbsp; Use &larr; &rarr; keys or buttons</p>
        </div>

        <InputPanel text={text} setText={setText} error={error} onRun={run} onPreset={load} current={nums} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 12 }}>
          <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: C.text }}>{s.title}</div>
          <div style={{ fontFamily: mono, fontSize: 11, color: C.dim, flexShrink: 0, background: C.surface, padding: '3px 10px', borderRadius: 6 }}>Step {step + 1} / {total}</div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'stretch' }}>
          <div style={{ flex: '1 1 480px', minWidth: 0, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>nums (modified in place)</div>
            <ArrayView s={s} />
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', padding: '2px 12px 16px', fontFamily: mono, fontSize: 10 }}>
              {LEGEND.map(({ color, label }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: color }} /><span style={{ color: C.dim }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ width: 220, flexShrink: 0, flexGrow: 1, maxWidth: '100%' }}><StatePanel s={s} /></div>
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
