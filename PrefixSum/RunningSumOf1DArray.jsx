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
//   Default: nums = [1,2,3,4]   (LeetCode example 1) → [1,3,6,10]
//   Visualizes the in-place loop (2nd solution in the .py file).
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const DEFAULT = [1, 2, 3, 4];
const MAX_N = 15;
const MAX_ABS = 999;

const PRESETS = [
  { label: 'example 1', v: [1, 2, 3, 4] },
  { label: 'example 2', v: [1, 1, 1, 1, 1] },
  { label: 'example 3', v: [3, 1, 2, 10, 1] },
  { label: 'negatives', v: [5, -2, -3, 4, -10, 6] },
  { label: 'single', v: [7] },
];

function parseNums(text) {
  const tokens = text.split(/[\s,\[\]]+/).filter(Boolean);
  if (!tokens.length) return { error: 'nums is empty (LeetCode guarantees at least 1 element).' };
  if (tokens.length > MAX_N) return { error: `At most ${MAX_N} numbers (got ${tokens.length}).` };
  const out = [];
  for (const t of tokens) {
    if (!/^-?\d+$/.test(t)) return { error: `"${t}" is not an integer.` };
    const v = Number(t);
    if (Math.abs(v) > MAX_ABS) return { error: `Values must be in -${MAX_ABS}…${MAX_ABS} (got ${v}).` };
    out.push(v);
  }
  return { value: out };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Code Lines
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const CODE = [
  { t: "def runningSum(self, nums: List[int]) -> List[int]:", ind: 0 }, // 0
  { t: "for i in range(1, len(nums)):",                       ind: 1 }, // 1
  { t: "# add the previous (already summed) element",         ind: 2 }, // 2
  { t: "nums[i] += nums[i-1]",                                ind: 2 }, // 3
  { t: "return nums",                                         ind: 1 }, // 4
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Steps — one per loop iteration (plus setup and result).
//
// Example trace for [1,2,3,4]:
//   i=1: 2 + 1 = 3   → [1,3,3,4]
//   i=2: 3 + 3 = 6   → [1,3,6,4]
//   i=3: 4 + 6 = 10  → [1,3,6,10]
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function buildSteps(input) {
  const orig = [...input];
  const nums = [...input];
  const n = nums.length;
  const steps = [];
  let adds = 0, sliceAdds = 1;      // additions: in-place loop vs. [sum(nums[0:i+1]) ...] (counting element reads)

  steps.push({
    title: 'Initial Setup',
    desc:
      `runningSum[i] = nums[0] + nums[1] + … + nums[i]. The in-place trick: by the time the loop reaches i, nums[i-1] has *already* been replaced by the sum of everything up to i-1. ` +
      `So one addition, nums[i] += nums[i-1], is enough. nums[0] is already its own running sum, which is why the loop starts at 1. ` +
      `(The .py file also has itertools.accumulate, which does this same thing, and a [sum(nums[0:i+1]) …] version that re-adds the whole prefix every time.)`,
    nums: [...nums], i: null, phase: 'init', adds, sliceAdds, codeHL: [1],
  });

  for (let i = 1; i < n; i++) {
    const before = nums[i], prev = nums[i - 1];
    nums[i] += nums[i - 1];
    adds += 1;
    sliceAdds += i + 1;
    const terms = orig.slice(0, i + 1);
    steps.push({
      title: `i=${i}: nums[${i}] = ${before} + ${prev} = ${nums[i]}`,
      desc:
        `nums[${i - 1}] = ${prev} is already the running sum of indices 0…${i - 1}. Add the original nums[${i}] = ${before}: ${before} + ${prev} = ${nums[i]}. ` +
        `That equals ${terms.map(t => (t < 0 ? `(${t})` : t)).join(' + ')} = ${nums[i]}, but took 1 addition instead of ${i}.`,
      nums: [...nums], i, before, prev, phase: 'step', adds, sliceAdds, codeHL: [1, 2, 3],
    });
  }

  steps.push({
    title: `Result: [${nums.join(',')}] ✓`,
    desc:
      (n === 1 ? `With one element, range(1, 1) is empty and the loop never runs; [${nums[0]}] is already the answer. ` : `The loop has visited every index once. `) +
      `return nums, the same list object, now overwritten with running sums. ` +
      `${n - 1} addition${n - 1 === 1 ? '' : 's'} in total: O(n) time and O(1) extra space. The sum-of-slice version builds every prefix from scratch: ${n * (n + 1) / 2} element reads, which is O(n²).`,
    nums: [...nums], i: null, phase: 'result', adds, sliceAdds, codeHL: [4],
  });
  return steps;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Components
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function ArrayRows({ orig, s }) {
  const n = orig.length;
  const CELL = n > 10 ? 44 : 54, GAP = 6, STEP = CELL + GAP;
  const W = n * STEP - GAP, ARC = 40;
  const cx = (j) => j * STEP + CELL / 2;
  const done = s.phase === 'result';
  const summedUpTo = done ? n - 1 : s.i ?? 0;

  const cell = (v, j, kind) => {
    const map = {
      cur:  [C.purple, C.purpleGlow], prev: [C.accent, C.accentGlow], sum: [C.green, C.greenGlow],
      raw:  [C.dim, C.surface2], orig: [C.dim, 'transparent'], origHL: [C.orange, C.orangeGlow],
    };
    const [col, bg] = map[kind];
    return (
      <div key={j} style={{
        width: CELL, height: 40, borderRadius: 8, border: `${kind === 'cur' ? 2 : 1}px solid ${col}${kind === 'orig' ? '55' : '88'}`,
        background: bg, color: kind === 'raw' || kind === 'orig' ? C.text : col,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: mono, fontSize: String(v).length > 4 ? 11 : 14, fontWeight: 700, transition: T,
      }}>{v}</div>
    );
  };

  return (
    <div style={{ overflowX: 'auto', padding: '12px 16px 8px' }}>
      <div style={{ width: W + 70, margin: '0 auto' }}>
        {/* original input, for reference */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 62, fontFamily: mono, fontSize: 9, color: C.dim, textAlign: 'right' }}>original</span>
          <div style={{ display: 'flex', gap: GAP }}>
            {orig.map((v, j) => cell(v, j, s.phase === 'step' && j <= s.i ? 'origHL' : 'orig'))}
          </div>
        </div>
        {/* sum bracket over the original prefix */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 18 }}>
          <span style={{ width: 62 }} />
          {s.phase === 'step' && (
            <div style={{ position: 'relative', width: W, height: 18 }}>
              <div style={{ position: 'absolute', left: 0, width: s.i * STEP + CELL, top: 4, height: 8, borderBottom: `2px solid ${C.orange}`, borderLeft: `2px solid ${C.orange}`, borderRight: `2px solid ${C.orange}`, borderRadius: '0 0 4px 4px', transition: T }} />
            </div>
          )}
        </div>
        {/* arc prev → cur */}
        <div style={{ display: 'flex', gap: 8 }}>
          <span style={{ width: 62 }} />
          <svg width={W} height={ARC} style={{ display: 'block' }}>
            {s.phase === 'step' && (
              <g>
                <path d={`M ${cx(s.i - 1)} ${ARC - 2} C ${cx(s.i - 1)} 6, ${cx(s.i)} 6, ${cx(s.i)} ${ARC - 6}`} fill="none" stroke={C.accent} strokeWidth={2} />
                <polygon points={`${cx(s.i) - 5},${ARC - 12} ${cx(s.i) + 5},${ARC - 12} ${cx(s.i)},${ARC - 3}`} fill={C.accent} />
                <text x={(cx(s.i - 1) + cx(s.i)) / 2} y={12} textAnchor="middle" fontFamily={mono} fontSize={10} fontWeight={700} fill={C.accent}>+{s.prev}</text>
              </g>
            )}
          </svg>
        </div>
        {/* live nums */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 62, fontFamily: mono, fontSize: 9, color: C.dim, textAlign: 'right' }}>nums</span>
          <div style={{ display: 'flex', gap: GAP }}>
            {s.nums.map((v, j) => {
              let kind = 'raw';
              if (j <= summedUpTo) kind = 'sum';
              if (s.phase === 'step' && j === s.i - 1) kind = 'prev';
              if (s.phase === 'step' && j === s.i) kind = 'cur';
              return cell(v, j, kind);
            })}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 3 }}>
          <span style={{ width: 62 }} />
          <div style={{ display: 'flex', gap: GAP }}>
            {orig.map((_, j) => (
              <div key={j} style={{ width: CELL, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontFamily: mono, fontSize: 9, color: C.dim }}>{j}</span>
                {s.phase === 'step' && j === s.i && <span style={{ fontFamily: mono, fontSize: 9, fontWeight: 700, color: C.purple }}>▲ i</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function InputPanel({ text, setText, error, onRun, onPreset, current }) {
  const cur = current.join(',');
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Input — nums</div>
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') onRun(); }}
            placeholder="e.g. 1,2,3,4" spellCheck={false}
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
          <span style={{ fontFamily: mono, fontSize: 10, color: C.dim, marginLeft: 'auto' }}>1–{MAX_N} values · |v| ≤ {MAX_ABS}</span>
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
  const st = s.phase === 'step';
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Algo State</div>
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <VarRow name="i" value={st ? s.i : dash} color={C.purple} glow={C.purpleGlow} active={st} />
        <VarRow name="nums[i-1]" value={st ? s.prev : dash} color={C.accent} glow={C.accentGlow} active={st} />
        <VarRow name="nums[i] before" value={st ? s.before : dash} color={C.orange} glow={C.orangeGlow} active={st} />
        <VarRow name="nums[i] after" value={st ? s.nums[s.i] : dash} color={C.purple} glow={C.purpleGlow} active={st} />
        <div style={{ marginTop: 4, padding: 10, borderRadius: 6, background: C.surface2, border: `1px solid ${C.border}` }}>
          <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, letterSpacing: 0.5, marginBottom: 6 }}>WORK SO FAR</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: mono, fontSize: 11 }}>
            <span style={{ color: C.green }}>in-place loop</span><span style={{ color: C.green, fontWeight: 700 }}>{s.adds} add{s.adds === 1 ? '' : 's'}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: mono, fontSize: 11, marginTop: 3 }}>
            <span style={{ color: C.red }}>sum(nums[0:i+1])</span><span style={{ color: C.red, fontWeight: 700 }}>{s.sliceAdds} reads</span>
          </div>
        </div>
        {st && (
          <div style={{ padding: 10, borderRadius: 6, background: C.purpleGlow, border: `1px solid ${C.purple}44` }}>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginBottom: 4 }}>nums[i] += nums[i-1]</div>
            <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: C.purple }}>{s.before} + {s.prev} = {s.nums[s.i]}</div>
          </div>
        )}
        {s.phase === 'result' && (
          <div style={{ padding: 10, borderRadius: 6, textAlign: 'center', background: C.greenGlow, border: `1px solid ${C.green}44` }}>
            <div style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: C.green }}>return nums ✓</div>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginTop: 3 }}>[{s.nums.join(', ')}]</div>
          </div>
        )}
      </div>
    </div>
  );
}

function CodePanel({ highlighted }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Python Code — In-place Prefix Sum</div>
      <div style={{ padding: '6px 0', overflowX: 'auto' }}>
        {CODE.map((line, i) => {
          const hl = highlighted.includes(i);
          const comment = line.t.startsWith('#');
          return (
            <div key={i} style={{ display: 'flex', alignItems: 'center', padding: '3px 14px 3px 0', background: hl ? C.accentGlow : 'transparent', borderLeft: `3px solid ${hl ? C.accent : 'transparent'}`, transition: 'background 0.3s, border-color 0.3s' }}>
              <span style={{ fontFamily: mono, fontSize: 10, color: C.dim, width: 32, textAlign: 'right', marginRight: 14, userSelect: 'none', flexShrink: 0 }}>{i + 1}</span>
              <span style={{ fontFamily: mono, fontSize: 13, color: comment ? (hl ? C.green : C.dim + 'aa') : hl ? C.text : C.dim, whiteSpace: 'pre', transition: 'color 0.3s' }}>{'  '.repeat(line.ind)}{line.t}</span>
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
    { color: C.purple, label: 'nums[i] (updated now)' },
    { color: C.accent, label: 'nums[i-1] (already a running sum)' },
    { color: C.green, label: 'running sums' },
    { color: C.orange, label: 'original values it covers' },
  ];
  const atStart = step === 0, atEnd = step >= total - 1;
  const leftColor = s.phase === 'result' ? C.green : s.phase === 'step' ? C.purple : C.accent;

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
          <h1 style={{ fontFamily: mono, fontSize: 17, fontWeight: 700, color: C.accent, letterSpacing: -0.3, marginBottom: 4 }}>Running Sum of 1D Array</h1>
          <p style={{ fontSize: 13, color: C.dim }}>nums = [{nums.join(', ')}] &nbsp;&middot;&nbsp; In-place Prefix Sum &nbsp;&middot;&nbsp; Use &larr; &rarr; keys or buttons</p>
        </div>

        <InputPanel text={text} setText={setText} error={error} onRun={run} onPreset={load} current={nums} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 12 }}>
          <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: C.text }}>{s.title}</div>
          <div style={{ fontFamily: mono, fontSize: 11, color: C.dim, flexShrink: 0, background: C.surface, padding: '3px 10px', borderRadius: 6 }}>Step {step + 1} / {total}</div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'stretch' }}>
          <div style={{ flex: '1 1 480px', minWidth: 0, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>nums · modified in place</div>
            <ArrayRows orig={nums} s={s} />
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
