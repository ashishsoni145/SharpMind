'use client';

import React, { useMemo, useState } from 'react';
import type { LabType } from './home-courses';
import styles from './Home.module.css';

interface InteractiveLabProps {
  type: LabType;
  accent: string;
  instruction: string;
  equationId?: 'water' | 'methane';
}

export function InteractiveLab({ type, accent, instruction, equationId }: InteractiveLabProps) {
  return (
    <div className={styles.labBox} style={{ '--lab-accent': accent } as React.CSSProperties}>
      <div className={styles.labHeader}>
        <span className={styles.labBadge}>Interactive Lab</span>
        <span className={styles.labHint}>{instruction}</span>
      </div>
      {type === 'calculus_slope' && <CalculusSlopeLab accent={accent} />}
      {type === 'riemann_sum' && <RiemannSumLab accent={accent} />}
      {type === 'projectile_motion' && <ProjectileMotionLab accent={accent} />}
      {type === 'balance_equation' && (
        <BalanceEquationLab accent={accent} equationId={equationId || 'water'} />
      )}
      {type === 'wave_explorer' && <WaveExplorerLab accent={accent} />}
      {type === 'unit_circle' && <UnitCircleLab accent={accent} />}
      {type === 'force_vector' && <ForceVectorLab accent={accent} />}
    </div>
  );
}

/* ---- 1. Calculus Tangent Slope Lab: y = x² ---- */
function CalculusSlopeLab({ accent }: { accent: string }) {
  const [xVal, setXVal] = useState(1.0);
  const w = 360;
  const h = 190;
  const mapX = (x: number) => 180 + x * 48;
  const mapY = (y: number) => 165 - y * 14.5;

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let x = -3; x <= 3.01; x += 0.1) {
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${mapX(x).toFixed(1)} ${mapY(x * x).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const yVal = xVal * xVal;
  const slope = 2 * xVal;
  const tx1 = xVal - 1.1;
  const ty1 = yVal + slope * (tx1 - xVal);
  const tx2 = xVal + 1.1;
  const ty2 = yVal + slope * (tx2 - xVal);

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className={styles.labSvg} role="img" aria-label="Interactive tangent slope on parabola y equals x squared">
        <line x1="20" y1={mapY(0)} x2="340" y2={mapY(0)} className={styles.axis} />
        <line x1={mapX(0)} y1="15" x2={mapX(0)} y2="178" className={styles.axis} />
        <path d={curvePath} fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2.5" />
        <line
          x1={mapX(tx1)}
          y1={mapY(ty1)}
          x2={mapX(tx2)}
          y2={mapY(ty2)}
          stroke={accent}
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx={mapX(xVal)} cy={mapY(yVal)} r="7" fill={accent} />
        <circle cx={mapX(xVal)} cy={mapY(yVal)} r="12" fill={accent} opacity="0.2" />
        <text x="26" y="28" className={styles.svgLabel}>y = x²</text>
      </svg>
      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>x = <strong>{xVal.toFixed(1)}</strong></span>
          <input
            type="range"
            min="-2.5"
            max="2.5"
            step="0.5"
            value={xVal}
            onChange={(e) => setXVal(Number(e.target.value))}
          />
        </label>
        <div className={styles.readoutRow}>
          <span className={styles.readoutPill}>y = {yVal.toFixed(2)}</span>
          <span className={styles.readoutPill} style={{ borderColor: accent, color: accent }}>
            slope dy/dx = {slope.toFixed(1)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---- 2. Riemann Sum Area Lab ---- */
function RiemannSumLab({ accent }: { accent: string }) {
  const [rects, setRects] = useState(4);
  const w = 360;
  const h = 190;
  const fn = (x: number) => 0.25 * x * x + 0.5;
  const mapX = (x: number) => 36 + x * 74;
  const mapY = (y: number) => 165 - y * 28;

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let x = 0; x <= 4.01; x += 0.1) {
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${mapX(x).toFixed(1)} ${mapY(fn(x)).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const dx = 4 / rects;
  const bars = Array.from({ length: rects }, (_, i) => {
    const x = i * dx;
    const mid = x + dx / 2;
    const y = fn(mid);
    return { x, y, area: y * dx };
  });
  const totalArea = bars.reduce((sum, b) => sum + b.area, 0);

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className={styles.labSvg} role="img" aria-label="Riemann sum area approximation">
        <line x1="24" y1={mapY(0)} x2="344" y2={mapY(0)} className={styles.axis} />
        <line x1={mapX(0)} y1="16" x2={mapX(0)} y2="176" className={styles.axis} />
        {bars.map((b, idx) => (
          <rect
            key={idx}
            x={mapX(b.x)}
            y={mapY(b.y)}
            width={Math.max(1, dx * 74 - 1)}
            height={mapY(0) - mapY(b.y)}
            fill={accent}
            fillOpacity="0.28"
            stroke={accent}
            strokeOpacity="0.7"
            strokeWidth="1"
          />
        ))}
        <path d={curvePath} fill="none" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Rectangles n = <strong>{rects}</strong></span>
          <input
            type="range"
            min="2"
            max="28"
            step="2"
            value={rects}
            onChange={(e) => setRects(Number(e.target.value))}
          />
        </label>
        <div className={styles.readoutRow}>
          <span className={styles.readoutPill} style={{ borderColor: accent, color: accent }}>
            Approx area ≈ {totalArea.toFixed(2)}
          </span>
          <span className={styles.readoutPill}>Exact = 7.33</span>
        </div>
      </div>
    </div>
  );
}

/* ---- 3. Projectile Motion Lab ---- */
function ProjectileMotionLab({ accent }: { accent: string }) {
  const [angle, setAngle] = useState(45);
  const [speed, setSpeed] = useState(18);
  const g = 9.8;
  const rad = (angle * Math.PI) / 180;
  const vx = speed * Math.cos(rad);
  const vy = speed * Math.sin(rad);
  const flightTime = (2 * vy) / g;
  const range = (speed * speed * Math.sin(2 * rad)) / g;
  const maxHeight = (vy * vy) / (2 * g);

  const w = 360;
  const h = 190;
  const scaleX = 5.4;
  const scaleY = 5.4;
  const startX = 28;
  const groundY = 165;

  const arcPath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 32; i++) {
      const t = (flightTime * i) / 32;
      const x = startX + vx * t * scaleX;
      const y = groundY - (vy * t - 0.5 * g * t * t) * scaleY;
      pts.push(`${i === 0 ? 'M' : 'L'} ${Math.min(346, x).toFixed(1)} ${Math.max(12, y).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [flightTime, vx, vy]);

  const peakX = Math.min(346, startX + (range / 2) * scaleX);
  const peakY = Math.max(12, groundY - maxHeight * scaleY);

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className={styles.labSvg} role="img" aria-label="Projectile motion trajectory simulator">
        <line x1="16" y1={groundY} x2="348" y2={groundY} className={styles.axis} />
        <path d={arcPath} fill="none" stroke={accent} strokeWidth="3" strokeDasharray="6 4" strokeLinecap="round" />
        <circle cx={startX} cy={groundY} r="6" fill="currentColor" />
        <circle cx={peakX} cy={peakY} r="4.5" fill={accent} />
        <circle cx={Math.min(346, startX + range * scaleX)} cy={groundY} r="6" fill={accent} />
        <text x={peakX} y={Math.max(20, peakY - 10)} textAnchor="middle" className={styles.svgLabel}>
          Peak {maxHeight.toFixed(1)} m
        </text>
      </svg>
      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Angle θ = <strong>{angle}°</strong></span>
          <input
            type="range"
            min="15"
            max="75"
            step="5"
            value={angle}
            onChange={(e) => setAngle(Number(e.target.value))}
          />
        </label>
        <label className={styles.sliderRow}>
          <span>Speed v = <strong>{speed} m/s</strong></span>
          <input
            type="range"
            min="10"
            max="22"
            step="2"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          />
        </label>
        <div className={styles.readoutRow}>
          <span className={styles.readoutPill} style={{ borderColor: accent, color: accent }}>
            Range = {range.toFixed(1)} m
          </span>
          <span className={styles.readoutPill}>Time = {flightTime.toFixed(1)} s</span>
        </div>
      </div>
    </div>
  );
}

/* ---- 4. Chemical Equation Balancer Lab ---- */
function BalanceEquationLab({ accent, equationId }: { accent: string; equationId: 'water' | 'methane' }) {
  const isMethane = equationId === 'methane';
  const [c1, setC1] = useState(1);
  const [c2, setC2] = useState(1);
  const [c3, setC3] = useState(1);
  const [c4, setC4] = useState(1);

  const counts = isMethane
    ? [
        { atom: 'C', left: c1, right: c3 },
        { atom: 'H', left: c1 * 4, right: c4 * 2 },
        { atom: 'O', left: c2 * 2, right: c3 * 2 + c4 },
      ]
    : [
        { atom: 'H', left: c1 * 2, right: c3 * 2 },
        { atom: 'O', left: c2 * 2, right: c3 },
      ];

  const allBalanced = counts.every((c) => c.left === c.right);

  const Stepper = ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: number;
    onChange: (n: number) => void;
  }) => (
    <div className={styles.chemTerm}>
      <div className={styles.chemControls}>
        <button type="button" onClick={() => onChange(Math.max(1, value - 1))} aria-label={`Decrease ${label}`}>−</button>
        <span className={styles.chemCoeff} style={{ color: accent }}>{value}</span>
        <button type="button" onClick={() => onChange(Math.min(4, value + 1))} aria-label={`Increase ${label}`}>+</button>
      </div>
      <span className={styles.chemFormula}>{label}</span>
    </div>
  );

  return (
    <div className={styles.chemLab}>
      <div className={styles.chemEquation}>
        {isMethane ? (
          <>
            <Stepper label="CH₄" value={c1} onChange={setC1} />
            <span className={styles.chemOp}>+</span>
            <Stepper label="O₂" value={c2} onChange={setC2} />
            <span className={styles.chemOp}>→</span>
            <Stepper label="CO₂" value={c3} onChange={setC3} />
            <span className={styles.chemOp}>+</span>
            <Stepper label="H₂O" value={c4} onChange={setC4} />
          </>
        ) : (
          <>
            <Stepper label="H₂" value={c1} onChange={setC1} />
            <span className={styles.chemOp}>+</span>
            <Stepper label="O₂" value={c2} onChange={setC2} />
            <span className={styles.chemOp}>→</span>
            <Stepper label="H₂O" value={c3} onChange={setC3} />
          </>
        )}
      </div>

      <div className={styles.readoutRow}>
        {counts.map((item) => {
          const ok = item.left === item.right;
          return (
            <span
              key={item.atom}
              className={styles.readoutPill}
              style={{
                borderColor: ok ? '#10b981' : 'rgba(245,158,11,0.45)',
                color: ok ? '#10b981' : undefined,
              }}
            >
              {item.atom}: {item.left} → {item.right} {ok ? '✓' : ''}
            </span>
          );
        })}
        {allBalanced && (
          <span className={styles.balancedBadge}>Balanced!</span>
        )}
      </div>
    </div>
  );
}

/* ---- 5. Wave Explorer Lab ---- */
function WaveExplorerLab({ accent }: { accent: string }) {
  const [amp, setAmp] = useState(1.0);
  const [freq, setFreq] = useState(2);
  const w = 360;
  const h = 180;
  const midY = 90;

  const wavePath = useMemo(() => {
    const pts: string[] = [];
    for (let x = 0; x <= 320; x += 2) {
      const y = midY - Math.sin((x / 320) * Math.PI * 2 * freq) * amp * 44;
      pts.push(`${x === 0 ? 'M' : 'L'} ${(20 + x).toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [amp, freq]);

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className={styles.labSvg} role="img" aria-label="Interactive sine wave explorer">
        <line x1="20" y1={midY} x2="340" y2={midY} className={styles.axis} />
        <path d={wavePath} fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" />
      </svg>
      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Amplitude A = <strong>{amp.toFixed(1)}</strong></span>
          <input
            type="range"
            min="0.4"
            max="1.5"
            step="0.1"
            value={amp}
            onChange={(e) => setAmp(Number(e.target.value))}
          />
        </label>
        <label className={styles.sliderRow}>
          <span>Frequency f = <strong>{freq}</strong></span>
          <input
            type="range"
            min="1"
            max="5"
            step="1"
            value={freq}
            onChange={(e) => setFreq(Number(e.target.value))}
          />
        </label>
      </div>
    </div>
  );
}

/* ---- 6. Unit Circle Lab ---- */
function UnitCircleLab({ accent }: { accent: string }) {
  const [deg, setDeg] = useState(45);
  const rad = (deg * Math.PI) / 180;
  const cx = 180;
  const cy = 96;
  const r = 64;
  const px = cx + Math.cos(rad) * r;
  const py = cy - Math.sin(rad) * r;

  return (
    <div>
      <svg viewBox="0 0 360 192" className={styles.labSvg} role="img" aria-label="Interactive unit circle projection">
        <line x1="70" y1={cy} x2="290" y2={cy} className={styles.axis} />
        <line x1={cx} y1="16" x2={cx} y2="176" className={styles.axis} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2" />
        <line x1={cx} y1={cy} x2={px} y2={cy} stroke="#38bdf8" strokeWidth="3" />
        <line x1={px} y1={cy} x2={px} y2={py} stroke={accent} strokeWidth="3" />
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="currentColor" strokeWidth="2" />
        <circle cx={px} cy={py} r="6.5" fill={accent} />
      </svg>
      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Angle θ = <strong>{deg}°</strong></span>
          <input
            type="range"
            min="0"
            max="360"
            step="15"
            value={deg}
            onChange={(e) => setDeg(Number(e.target.value))}
          />
        </label>
        <div className={styles.readoutRow}>
          <span className={styles.readoutPill} style={{ color: '#38bdf8', borderColor: '#38bdf8' }}>
            cos θ = {Math.cos(rad).toFixed(2)}
          </span>
          <span className={styles.readoutPill} style={{ color: accent, borderColor: accent }}>
            sin θ = {Math.sin(rad).toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---- 7. Force Vector Addition Lab ---- */
function ForceVectorLab({ accent }: { accent: string }) {
  const [fx, setFx] = useState(3);
  const [fy, setFy] = useState(4);
  const ox = 110;
  const oy = 150;
  const scale = 22;
  const net = Math.sqrt(fx * fx + fy * fy);

  return (
    <div>
      <svg viewBox="0 0 360 190" className={styles.labSvg} role="img" aria-label="Interactive force vector addition">
        <defs>
          <marker id="vec-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill={accent} />
          </marker>
        </defs>
        <line x1="30" y1={oy} x2="330" y2={oy} className={styles.axis} />
        <line x1={ox} y1="16" x2={ox} y2="176" className={styles.axis} />
        <line x1={ox} y1={oy} x2={ox + fx * scale} y2={oy} stroke="#38bdf8" strokeWidth="3" />
        <line x1={ox + fx * scale} y1={oy} x2={ox + fx * scale} y2={oy - fy * scale} stroke="#f59e0b" strokeWidth="3" strokeDasharray="5 3" />
        <line x1={ox} y1={oy} x2={ox + fx * scale} y2={oy - fy * scale} stroke={accent} strokeWidth="3.5" markerEnd="url(#vec-arrow)" />
        <circle cx={ox} cy={oy} r="6" fill="currentColor" />
      </svg>
      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Horizontal F₁ = <strong>{fx} N</strong></span>
          <input type="range" min="1" max="6" step="1" value={fx} onChange={(e) => setFx(Number(e.target.value))} />
        </label>
        <label className={styles.sliderRow}>
          <span>Vertical F₂ = <strong>{fy} N</strong></span>
          <input type="range" min="1" max="5" step="1" value={fy} onChange={(e) => setFy(Number(e.target.value))} />
        </label>
        <div className={styles.readoutRow}>
          <span className={styles.readoutPill} style={{ borderColor: accent, color: accent }}>
            Net force = {net.toFixed(2)} N
          </span>
        </div>
      </div>
    </div>
  );
}
