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
//   Default: rowIndex = 5 → [1,5,10,10,5,1]
//   LeetCode examples: 3 → [1,3,3,1], 0 → [1], 1 → [1,1]. Constraint: 0 ≤ rowIndex ≤ 33.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const DEFAULT = 5;
const MAX_ROW = 33;
const TRIANGLE_MAX = 10;     // draw the full triangle up to this row

const PRESETS = [
  { label: 'example 1 (3)', v: 3 },
  { label: 'example 2 (0)', v: 0 },
  { label: 'example 3 (1)', v: 1 },
  { label: 'row 5', v: 5 },
  { label: 'row 10', v: 10 },
  { label: 'row 33 (max)', v: 33 },
];

function parseRow(text) {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return { error: 'rowIndex must be a non-negative integer.' };
  const v = Number(t);
  if (v > MAX_ROW) return { error: `rowIndex ≤ ${MAX_ROW} (LeetCode's limit; got ${v}).` };
  return { value: v };
}

// Full triangle (additive rule) for the picture and for cross-checking
function triangle(n) {
  const rows = [[1]];
  for (let r = 1; r <= n; r++) {
    const prev = rows[r - 1];
    rows.push(Array.from({ length: r + 1 }, (_, j) => (j === 0 || j === r ? 1 : prev[j - 1] + prev[j])));
  }
  return rows;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Code Lines
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const CODE = [
  { t: "def getRow(self, rowIndex: int) -> List[int]:",        ind: 0 }, // 0
  { t: "row = [1]  # C(n, 0) is always 1",                      ind: 1 }, // 1
  { t: "for i in range(rowIndex):",                             ind: 1 }, // 2
  { t: "# next = current * (n - i) / (i + 1)",                  ind: 2 }, // 3
  { t: "next_val = row[-1] * (rowIndex - i) // (i + 1)",        ind: 2 }, // 4
  { t: "row.append(next_val)",                                  ind: 2 }, // 5
  { t: "return row",                                            ind: 1 }, // 6
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Steps — one per loop iteration (plus setup and result).
//
// Example trace for rowIndex = 3:
//   i=0: 1 × 3 // 1 = 3   → [1,3]
//   i=1: 3 × 2 // 2 = 3   → [1,3,3]
//   i=2: 3 × 1 // 3 = 1   → [1,3,3,1]
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function buildSteps(n) {
  const steps = [];
  const tri = triangle(n);
  const row = [1];

  steps.push({
    title: `Initial Setup — row = [1]`,
    desc:
      `Row n of Pascal's triangle is C(n, 0), C(n, 1), …, C(n, n). Here n = rowIndex = ${n}. ` +
      `Instead of building every row above it, this walks along row ${n} directly. Each entry comes from the one before it: ` +
      `C(n, i+1) = C(n, i) × (n − i) / (i + 1). The first entry C(n, 0) is always 1.`,
    row: [...row], i: null, phase: 'init', codeHL: [1],
  });

  for (let i = 0; i < n; i++) {
    const prev = row[row.length - 1];
    const mul = n - i, div = i + 1;
    const prod = prev * mul;
    const next = Math.floor(prod / div);
    row.push(next);
    const wrong = prev * Math.floor(mul / div);
    const j = i + 1;
    const above = n >= 1 && j >= 1 && j <= n - 1 ? [tri[n - 1][j - 1], tri[n - 1][j]] : null;
    steps.push({
      title: `i=${i}: ${prev} × ${mul} // ${div} = ${next}`,
      desc:
        `row[-1] = C(${n}, ${i}) = ${prev}. Multiply by rowIndex − i = ${mul}: ${prev} × ${mul} = ${prod}. Then integer-divide by i + 1 = ${div}: ${prod} // ${div} = ${next} = C(${n}, ${j}). ` +
        `The division is always exact, because ${prod} = C(${n}, ${j}) × ${div}. ` +
        (wrong !== next ? `Order matters, though: dividing first would give ${prev} × (${mul} // ${div}) = ${wrong}, which is wrong. ` : '') +
        (above ? `Check with the usual triangle rule: the two numbers above it in row ${n - 1} are ${above[0]} + ${above[1]} = ${above[0] + above[1]}. ✓` : ''),
      row: [...row], i, prev, mul, div, prod, next, above, wrong, phase: 'step', codeHL: [2, 3, 4, 5],
    });
  }

  const sum = row.reduce((a, b) => a + b, 0);
  steps.push({
    title: `Result: [${row.length > 12 ? row.slice(0, 6).join(',') + ',…' : row.join(',')}] ✓`,
    desc:
      `The loop ran rowIndex = ${n} time${n === 1 ? '' : 's'}, adding one entry each time, so row has ${n + 1} numbers. return row. ` +
      `Sanity checks: it reads the same forwards and backwards (C(n, k) = C(n, n−k)), and the entries add up to 2^${n} = ${sum}. ` +
      `O(n) time and O(n) space for the output, with no other rows stored.`,
    row: [...row], i: null, phase: 'result', sum, codeHL: [6],
  });
  return steps;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Components
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
function TriangleView({ n, s }) {
  if (n > TRIANGLE_MAX) {
    return <div style={{ padding: '14px 16px 4px', fontFamily: mono, fontSize: 10, color: C.dim, textAlign: 'center' }}>full triangle hidden for rowIndex &gt; {TRIANGLE_MAX} — only the target row is drawn below</div>;
  }
  const tri = triangle(n);
  const CELL = n > 7 ? 34 : 40, GAP = 4, STEP = CELL + GAP;
  const cur = s.phase === 'step' ? s.i + 1 : -1;
  return (
    <div style={{ overflowX: 'auto', padding: '12px 16px 4px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: (n + 1) * STEP }}>
        {tri.map((r, ri) => {
          const target = ri === n;
          return (
            <div key={ri} style={{ display: 'flex', gap: GAP, alignItems: 'center' }}>
              {r.map((v, j) => {
                const built = target && j < s.row.length;
                const isCur = target && j === cur;
                const isPrev = target && j === cur - 1;
                const isAbove = !target && ri === n - 1 && cur >= 1 && cur <= n - 1 && (j === cur - 1 || j === cur);
                let bd = C.border + '66', bg = 'transparent', fg = C.dim + 'aa';
                if (target)  { bd = C.border; bg = C.surface2; fg = C.border; }
                if (built)   { bd = C.green + '77'; bg = C.greenGlow; fg = C.green; }
                if (isPrev)  { bd = C.accent; bg = C.accentGlow; fg = C.accent; }
                if (isCur)   { bd = C.purple; bg = C.purpleGlow; fg = C.purple; }
                if (isAbove) { bd = C.orange + '99'; bg = C.orangeGlow; fg = C.orange; }
                return (
                  <div key={j} style={{
                    width: CELL, height: 26, borderRadius: 6, border: `${isCur ? 2 : 1}px solid ${bd}`,
                    background: bg, color: fg, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontFamily: mono, fontSize: String(v).length > 3 ? 9 : 11, fontWeight: 700, transition: T,
                  }}>{target && !built ? '?' : v}</div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RowView({ n, s }) {
  const cur = s.phase === 'step' ? s.i + 1 : -1;
  return (
    <div style={{ padding: '10px 16px 12px' }}>
      <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, letterSpacing: 1, marginBottom: 6 }}>row (row {n}) · each arrow: × (n − i) // (i + 1)</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 4 }}>
        {s.row.map((v, j) => {
          const isCur = j === cur, isPrev = j === cur - 1;
          const col = isCur ? C.purple : isPrev ? C.accent : C.green;
          return (
            <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              {j > 0 && (
                <span style={{ fontFamily: mono, fontSize: 8, color: isCur ? C.purple : C.dim, whiteSpace: 'nowrap' }}>
                  ×{n - j + 1}/{j}→
                </span>
              )}
              <div style={{
                minWidth: 30, padding: '4px 6px', borderRadius: 6, textAlign: 'center',
                background: isCur ? C.purpleGlow : isPrev ? C.accentGlow : C.greenGlow,
                border: `${isCur ? 2 : 1}px solid ${col}77`, transition: T,
              }}>
                <div style={{ fontFamily: mono, fontSize: 12, fontWeight: 700, color: col }}>{v}</div>
                <div style={{ fontFamily: mono, fontSize: 7, color: C.dim }}>[{j}]</div>
              </div>
            </div>
          );
        })}
        {s.row.length < n + 1 && <span style={{ fontFamily: mono, fontSize: 11, color: C.dim, marginLeft: 6 }}>… {n + 1 - s.row.length} more</span>}
      </div>
    </div>
  );
}

function InputPanel({ text, setText, error, onRun, onPreset, current }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Input — rowIndex</div>
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') onRun(); }}
            placeholder="e.g. 5" spellCheck={false}
            style={{ flex: 1, minWidth: 0, fontFamily: mono, fontSize: 13, color: C.text, background: C.surface2, border: `1px solid ${error ? C.red + '88' : C.border}`, borderRadius: 8, padding: '8px 12px', outline: 'none' }} />
          <button onClick={onRun} style={{ fontFamily: mono, fontSize: 12, fontWeight: 600, padding: '8px 18px', borderRadius: 8, background: C.accent, color: '#0a0e17', border: `1px solid ${C.accent}`, cursor: 'pointer', flexShrink: 0 }}>Run</button>
        </div>
        {error && <div style={{ fontFamily: mono, fontSize: 11, color: C.red }}>✗ {error}</div>}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontFamily: mono, fontSize: 10, color: C.dim, marginRight: 2 }}>presets:</span>
          {PRESETS.map(({ label, v }) => {
            const active = v === current;
            return (
              <button key={label} onClick={() => onPreset(v)} style={{
                fontFamily: mono, fontSize: 10, fontWeight: 600, padding: '4px 10px', borderRadius: 6, cursor: 'pointer',
                background: active ? C.accentGlow : C.surface2, color: active ? C.accent : C.dim, border: `1px solid ${active ? C.accent + '55' : C.border}`,
              }}>{label}</button>
            );
          })}
          <span style={{ fontFamily: mono, fontSize: 10, color: C.dim, marginLeft: 'auto' }}>0 ≤ rowIndex ≤ {MAX_ROW}</span>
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

function StatePanel({ n, s }) {
  const dash = '—';
  const st = s.phase === 'step';
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Algo State</div>
      <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <VarRow name="rowIndex" value={n} color={C.accent} glow={C.accentGlow} active={false} />
        <VarRow name="i" value={st ? s.i : dash} color={C.purple} glow={C.purpleGlow} active={st} />
        <VarRow name="row[-1]" value={st ? s.prev : dash} color={C.accent} glow={C.accentGlow} active={st} />
        <VarRow name="rowIndex - i" value={st ? s.mul : dash} color={C.purple} glow={C.purpleGlow} active={st} />
        <VarRow name="i + 1" value={st ? s.div : dash} color={C.purple} glow={C.purpleGlow} active={st} />
        <VarRow name="len(row)" value={s.row.length} color={C.green} glow={C.greenGlow} active={s.phase === 'result'} />
        {st && (
          <div style={{ padding: 10, borderRadius: 6, marginTop: 4, background: C.purpleGlow, border: `1px solid ${C.purple}44` }}>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginBottom: 4 }}>row[-1] * (rowIndex - i) // (i + 1)</div>
            <div style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: C.text }}>{s.prev} × {s.mul} = {s.prod}</div>
            <div style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: C.purple, marginTop: 3 }}>{s.prod} // {s.div} = {s.next}</div>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginTop: 5 }}>remainder {s.prod % s.div} → exact</div>
          </div>
        )}
        {s.phase === 'result' && (
          <div style={{ padding: 10, borderRadius: 6, textAlign: 'center', background: C.greenGlow, border: `1px solid ${C.green}44` }}>
            <div style={{ fontFamily: mono, fontSize: 13, fontWeight: 700, color: C.green }}>return row ✓</div>
            <div style={{ fontFamily: mono, fontSize: 9, color: C.dim, marginTop: 3 }}>sum = 2^{n} = {s.sum}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function CodePanel({ highlighted }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 10, overflow: 'hidden' }}>
      <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Python Code — Binomial Coefficients</div>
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
  const [n, setN] = useState(DEFAULT);
  const [text, setText] = useState(String(DEFAULT));
  const [error, setError] = useState(null);
  const [step, setStep] = useState(0);

  const STEPS = useMemo(() => buildSteps(n), [n]);
  const total = STEPS.length;
  const s = STEPS[Math.min(step, total - 1)];

  const load = (v) => { setN(v); setText(String(v)); setError(null); setStep(0); };
  const run = () => { const r = parseRow(text); if (r.error) { setError(r.error); return; } load(r.value); };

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
    { color: C.purple, label: 'next_val being computed' },
    { color: C.accent, label: 'row[-1] (used to compute it)' },
    { color: C.green, label: 'built so far' },
    { color: C.orange, label: 'the two above (cross-check)' },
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
          <h1 style={{ fontFamily: mono, fontSize: 17, fontWeight: 700, color: C.accent, letterSpacing: -0.3, marginBottom: 4 }}>Pascal's Triangle II</h1>
          <p style={{ fontSize: 13, color: C.dim }}>rowIndex = {n} &nbsp;&middot;&nbsp; C(n, i+1) = C(n, i) × (n − i) / (i + 1) &nbsp;&middot;&nbsp; Use &larr; &rarr; keys or buttons</p>
        </div>

        <InputPanel text={text} setText={setText} error={error} onRun={run} onPreset={load} current={n} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 12 }}>
          <div style={{ fontFamily: mono, fontSize: 14, fontWeight: 700, color: C.text }}>{s.title}</div>
          <div style={{ fontFamily: mono, fontSize: 11, color: C.dim, flexShrink: 0, background: C.surface, padding: '3px 10px', borderRadius: 6 }}>Step {step + 1} / {total}</div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 16, alignItems: 'stretch' }}>
          <div style={{ flex: '1 1 480px', minWidth: 0, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ padding: '8px 14px', borderBottom: `1px solid ${C.border}`, fontFamily: mono, fontSize: 10, color: C.dim, letterSpacing: 2, textTransform: 'uppercase' }}>Pascal's triangle · target row {n}</div>
            <TriangleView n={n} s={s} />
            <RowView n={n} s={s} />
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', justifyContent: 'center', padding: '2px 12px 16px', fontFamily: mono, fontSize: 10 }}>
              {LEGEND.map(({ color, label }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <div style={{ width: 8, height: 8, borderRadius: 2, background: color }} /><span style={{ color: C.dim }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ width: 220, flexShrink: 0, flexGrow: 1, maxWidth: '100%' }}><StatePanel n={n} s={s} /></div>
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
