'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { LabConfig, LabLiveState } from './curriculum-types';
import { GlideTabs } from '@/components/ui/interactions';
import styles from './Home.module.css';

interface InteractiveLabProps {
  config: LabConfig;
  accent: string;
  onStateChange?: (state: LabLiveState) => void;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);
  return reduced;
}

export function InteractiveLab({ config, accent, onStateChange }: InteractiveLabProps) {
  return (
    <div className={styles.labBox} style={{ '--lab-accent': accent } as React.CSSProperties}>
      <div className={styles.labHeader}>
        <span className={styles.labBadge}>Interactive Lab</span>
        <span className={styles.labHint}>{config.instruction}</span>
      </div>
      {config.type === 'calculus_slope' && (
        <CalculusSlopeLab config={config} accent={accent} onStateChange={onStateChange} />
      )}
      {config.type === 'riemann_sum' && (
        <RiemannSumLab config={config} accent={accent} onStateChange={onStateChange} />
      )}
      {config.type === 'projectile_motion' && (
        <ProjectileMotionLab config={config} accent={accent} onStateChange={onStateChange} />
      )}
      {config.type === 'balance_equation' && (
        <BalanceEquationLab config={config} accent={accent} onStateChange={onStateChange} />
      )}
      {config.type === 'wave_explorer' && (
        <WaveExplorerLab config={config} accent={accent} onStateChange={onStateChange} />
      )}
      {config.type === 'unit_circle' && (
        <UnitCircleLab config={config} accent={accent} onStateChange={onStateChange} />
      )}
      {config.type === 'force_vector' && (
        <ForceVectorLab config={config} accent={accent} onStateChange={onStateChange} />
      )}
      {config.type === 'energy_skate' && (
        <EnergySkateLab config={config} accent={accent} onStateChange={onStateChange} />
      )}
    </div>
  );
}

/* ============================================================================
 * 1. CALCULUS SLOPE LAB: Secant → Tangent collapse, rise/run triangle, f'(x)
 * ============================================================================ */
function CalculusSlopeLab({
  config,
  accent,
  onStateChange,
}: {
  config: LabConfig;
  accent: string;
  onStateChange?: (s: LabLiveState) => void;
}) {
  const mode = config.calculusMode || 'parabola';
  const [xVal, setXVal] = useState(config.initialX ?? 1);
  const [dx, setDx] = useState(config.showSecantControl ? 1.5 : 0);
  const [showDeriv, setShowDeriv] = useState(Boolean(config.showDerivativePreview));

  const fn = useMemo(() => {
    if (mode === 'cubic') return (x: number) => 0.35 * x * x * x - 1.2 * x;
    if (mode === 'half_parabola') return (x: number) => 0.5 * x * x;
    return (x: number) => x * x;
  }, [mode]);

  const dfn = useMemo(() => {
    if (mode === 'cubic') return (x: number) => 1.05 * x * x - 1.2;
    if (mode === 'half_parabola') return (x: number) => x;
    return (x: number) => 2 * x;
  }, [mode]);

  const formulaLabel =
    mode === 'cubic' ? 'f(x) = 0.35x³ − 1.2x' : mode === 'half_parabola' ? 'f(x) = ½x²' : 'f(x) = x²';
  const derivLabel =
    mode === 'cubic' ? "f'(x) = 1.05x² − 1.2" : mode === 'half_parabola' ? "f'(x) = x" : "f'(x) = 2x";

  const w = 420;
  const h = 210;
  const xMin = mode === 'cubic' ? -3 : -3;
  const xMax = 3;
  const mapX = (x: number) => 210 + x * 56;
  const mapY = (y: number) => (mode === 'cubic' ? 105 - y * 24 : 178 - y * 16.5);

  const y1 = fn(xVal);
  const trueSlope = dfn(xVal);
  const isSecant = dx > 0.02;
  const x2 = xVal + dx;
  const y2 = fn(x2);
  const activeSlope = isSecant ? (y2 - y1) / dx : trueSlope;

  useEffect(() => {
    onStateChange?.({ x: xVal, slope: activeSlope, dx });
  }, [xVal, activeSlope, dx, onStateChange]);

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let x = xMin; x <= xMax + 0.01; x += 0.08) {
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${mapX(x).toFixed(1)} ${mapY(fn(x)).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [fn, xMin, xMax, mode]);

  const derivPath = useMemo(() => {
    const pts: string[] = [];
    for (let x = xMin; x <= xMax + 0.01; x += 0.08) {
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${mapX(x).toFixed(1)} ${mapY(dfn(x)).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [dfn, xMin, xMax, mode]);

  const tx1 = xVal - 1.15;
  const ty1 = y1 + activeSlope * (tx1 - xVal);
  const tx2 = xVal + 1.15;
  const ty2 = y1 + activeSlope * (tx2 - xVal);

  return (
    <div>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className={styles.labSvg}
        role="img"
        aria-label="Interactive derivative and tangent slope graph"
      >
        {/* Soft grid */}
        {[-2, -1, 1, 2].map((g) => (
          <line key={g} x1={mapX(g)} y1="14" x2={mapX(g)} y2="196" className={styles.gridLine} />
        ))}
        <line x1="20" y1={mapY(0)} x2="400" y2={mapY(0)} className={styles.axis} />
        <line x1={mapX(0)} y1="14" x2={mapX(0)} y2="196" className={styles.axis} />

        {/* Optional derivative overlay */}
        {showDeriv && (
          <path
            d={derivPath}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeDasharray="5 4"
            opacity="0.85"
          />
        )}

        {/* Main curve */}
        <path d={curvePath} fill="none" stroke="currentColor" strokeOpacity="0.65" strokeWidth="2.6" />

        {/* Rise/run triangle when secant is open */}
        {isSecant && (
          <g>
            <line
              x1={mapX(xVal)}
              y1={mapY(y1)}
              x2={mapX(x2)}
              y2={mapY(y1)}
              stroke="#f59e0b"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <line
              x1={mapX(x2)}
              y1={mapY(y1)}
              x2={mapX(x2)}
              y2={mapY(y2)}
              stroke="#fb7185"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <text
              x={(mapX(xVal) + mapX(x2)) / 2}
              y={mapY(y1) + (y2 >= y1 ? 14 : -6)}
              textAnchor="middle"
              fill="#f59e0b"
              fontSize="10"
              fontWeight="700"
            >
              Δx = {dx.toFixed(2)}
            </text>
          </g>
        )}

        {/* Secant or Tangent line */}
        <line
          x1={mapX(tx1)}
          y1={mapY(ty1)}
          x2={mapX(tx2)}
          y2={mapY(ty2)}
          stroke={isSecant ? '#f59e0b' : accent}
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Points */}
        {isSecant && (
          <circle cx={mapX(x2)} cy={mapY(y2)} r="5.5" fill="#f59e0b" stroke="#090909" strokeWidth="1.5" />
        )}
        <circle cx={mapX(xVal)} cy={mapY(y1)} r="12" fill={accent} opacity="0.18" />
        <circle cx={mapX(xVal)} cy={mapY(y1)} r="6.5" fill={accent} stroke="#090909" strokeWidth="1.5" />

        {showDeriv && (
          <circle cx={mapX(xVal)} cy={mapY(trueSlope)} r="4.5" fill="#38bdf8" />
        )}

        <text x="20" y="24" className={styles.svgLabel}>{formulaLabel}</text>
        {showDeriv && (
          <text x="20" y="40" fill="#38bdf8" fontSize="11" fontWeight="700">{derivLabel}</text>
        )}
        <text x="400" y="24" textAnchor="end" fill={isSecant ? '#f59e0b' : accent} fontSize="11" fontWeight="700">
          {isSecant ? `Secant Δy/Δx = ${activeSlope.toFixed(2)}` : `Tangent f'(${xVal.toFixed(1)}) = ${trueSlope.toFixed(2)}`}
        </text>
      </svg>

      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Position x = <strong>{xVal.toFixed(1)}</strong></span>
          <input
            type="range"
            min="-2.5"
            max="2.5"
            step="0.1"
            value={xVal}
            onChange={(e) => setXVal(Number(e.target.value))}
          />
        </label>

        {config.showSecantControl && (
          <label className={styles.sliderRow}>
            <span>Step gap Δx = <strong>{dx.toFixed(2)}</strong></span>
            <input
              type="range"
              min="0"
              max="1.8"
              step="0.05"
              value={dx}
              onChange={(e) => setDx(Number(e.target.value))}
            />
          </label>
        )}

        <div className={styles.readoutRow}>
          <span className={styles.readoutPill}>f({xVal.toFixed(1)}) = {y1.toFixed(2)}</span>
          <span className={styles.readoutPill} style={{ borderColor: accent, color: accent }}>
            {isSecant ? 'Avg slope' : 'Instant slope'} = {activeSlope.toFixed(2)}
          </span>
          {config.showSecantControl && (
            <span className={styles.readoutPill}>True tangent = {trueSlope.toFixed(2)}</span>
          )}
          <button
            type="button"
            className={`${styles.labMiniBtn} ${showDeriv ? styles.labMiniBtnActive : ''}`}
            onClick={() => setShowDeriv((v) => !v)}
          >
            {showDeriv ? "Hide f'(x)" : "Plot f'(x)"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. RIEMANN SUM LAB: Left / Mid / Right + Error meter + Exact overlay
 * ============================================================================ */
function RiemannSumLab({
  config,
  accent,
  onStateChange,
}: {
  config: LabConfig;
  accent: string;
  onStateChange?: (s: LabLiveState) => void;
}) {
  const [rects, setRects] = useState(config.initialRects ?? 4);
  const [method, setMethod] = useState<'left' | 'mid' | 'right'>('left');
  const [showExact, setShowExact] = useState(true);

  const fn = (x: number) => 0.25 * x * x + 0.5;
  const exact = 16 / 3 + 2; // ∫₀⁴ (0.25x² + 0.5) dx = 7.3333...

  const w = 420;
  const h = 210;
  const mapX = (x: number) => 38 + x * 88;
  const mapY = (y: number) => 180 - y * 32;

  const dx = 4 / rects;
  const bars = useMemo(() => {
    return Array.from({ length: rects }, (_, i) => {
      const x = i * dx;
      const sampleX = method === 'left' ? x : method === 'right' ? x + dx : x + dx / 2;
      const y = fn(sampleX);
      return { x, y, area: y * dx };
    });
  }, [rects, dx, method]);

  const totalArea = bars.reduce((s, b) => s + b.area, 0);
  const error = Math.abs(totalArea - exact);

  useEffect(() => {
    onStateChange?.({ rects, riemannArea: totalArea, riemannError: error, riemannMethod: method });
  }, [rects, totalArea, error, method, onStateChange]);

  const curvePath = useMemo(() => {
    const pts: string[] = [];
    for (let x = 0; x <= 4.01; x += 0.08) {
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${mapX(x).toFixed(1)} ${mapY(fn(x)).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const exactFillPath = `${curvePath} L ${mapX(4)} ${mapY(0)} L ${mapX(0)} ${mapY(0)} Z`;

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className={styles.labSvg} role="img" aria-label="Interactive Riemann sum area approximation">
        <line x1="26" y1={mapY(0)} x2="404" y2={mapY(0)} className={styles.axis} />
        <line x1={mapX(0)} y1="16" x2={mapX(0)} y2="192" className={styles.axis} />
        {showExact && <path d={exactFillPath} fill={accent} fillOpacity="0.08" />}
        {bars.map((b, idx) => (
          <rect
            key={idx}
            x={mapX(b.x)}
            y={mapY(b.y)}
            width={Math.max(1.5, dx * 88 - 1)}
            height={Math.max(0, mapY(0) - mapY(b.y))}
            fill={accent}
            fillOpacity="0.3"
            stroke={accent}
            strokeOpacity="0.78"
            strokeWidth="1"
          />
        ))}
        <path d={curvePath} fill="none" stroke="currentColor" strokeWidth="2.6" />
        <text x="40" y="26" className={styles.svgLabel}>f(x) = ¼x² + 0.5 on [0, 4]</text>
        <text x="402" y="26" textAnchor="end" fontSize="11" fontWeight="700" fill={accent}>
          Error = {error.toFixed(2)}
        </text>
      </svg>

      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Rectangles n = <strong>{rects}</strong> (width Δx = {dx.toFixed(2)})</span>
          <input
            type="range"
            min="2"
            max="40"
            step="2"
            value={rects}
            onChange={(e) => setRects(Number(e.target.value))}
          />
        </label>

        <div className={styles.readoutRow}>
          <GlideTabs<'left' | 'mid' | 'right'>
            ariaLabel="Riemann sampling method"
            compact
            accentColor={accent}
            activeForeground="#090909"
            value={method}
            onChange={setMethod}
            options={[
              { id: 'left', label: 'Left' },
              { id: 'mid', label: 'Midpoint' },
              { id: 'right', label: 'Right' },
            ]}
          />
          <button
            type="button"
            className={`${styles.labMiniBtn} ${showExact ? styles.labMiniBtnActive : ''}`}
            onClick={() => setShowExact((v) => !v)}
          >
            Exact area
          </button>
          <span className={styles.readoutPill} style={{ borderColor: accent, color: accent }}>
            Sum ≈ {totalArea.toFixed(2)}
          </span>
          <span className={styles.readoutPill}>Exact = {exact.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. PROJECTILE MOTION LAB: Animated launch + velocity vector arrows + target
 * ============================================================================ */
function ProjectileMotionLab({
  config,
  accent,
  onStateChange,
}: {
  config: LabConfig;
  accent: string;
  onStateChange?: (s: LabLiveState) => void;
}) {
  const reduced = usePrefersReducedMotion();
  const [angle, setAngle] = useState(config.initialAngle ?? 45);
  const [speed, setSpeed] = useState(config.initialSpeed ?? 18);
  const [tSim, setTSim] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hasLaunched, setHasLaunched] = useState(false);
  const rafRef = useRef<number | null>(null);

  const g = 9.8;
  const rad = (angle * Math.PI) / 180;
  const vx = speed * Math.cos(rad);
  const vy = speed * Math.sin(rad);
  const flightTime = (2 * vy) / g;
  const range = (speed * speed * Math.sin(2 * rad)) / g;
  const maxHeight = (vy * vy) / (2 * g);
  const targetRange = config.targetRange;
  const hitTarget = typeof targetRange === 'number' ? Math.abs(range - targetRange) <= 2.0 : false;

  useEffect(() => {
    onStateChange?.({
      angle,
      speed,
      range,
      flightTime,
      maxHeight,
      launched: hasLaunched,
      hitTarget,
    });
  }, [angle, speed, range, flightTime, maxHeight, hasLaunched, hitTarget, onStateChange]);

  useEffect(() => {
    if (!playing) return;
    if (reduced) {
      setTSim(flightTime);
      setPlaying(false);
      return;
    }
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTSim((prev) => {
        const next = prev + dt * 1.15;
        if (next >= flightTime) {
          setPlaying(false);
          return flightTime;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [playing, flightTime, reduced]);

  const handleLaunch = () => {
    setHasLaunched(true);
    setTSim(0);
    setPlaying(true);
  };

  const w = 420;
  const h = 215;
  const startX = 32;
  const groundY = 180;
  const scaleX = 6.2;
  const scaleY = 6.2;

  const arcPath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 38; i++) {
      const t = (flightTime * i) / 38;
      const x = startX + vx * t * scaleX;
      const y = groundY - (vy * t - 0.5 * g * t * t) * scaleY;
      pts.push(`${i === 0 ? 'M' : 'L'} ${Math.min(404, x).toFixed(1)} ${Math.max(14, y).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [flightTime, vx, vy]);

  const curT = Math.min(tSim, flightTime);
  const bx = Math.min(404, startX + vx * curT * scaleX);
  const by = Math.max(14, groundY - (vy * curT - 0.5 * g * curT * curT) * scaleY);
  const curVy = vy - g * curT;
  const targetX = targetRange ? Math.min(400, startX + targetRange * scaleX) : null;
  const peakX = Math.min(400, startX + (range / 2) * scaleX);
  const peakY = Math.max(18, groundY - maxHeight * scaleY);

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className={styles.labSvg} role="img" aria-label="Animated projectile motion simulator">
        <defs>
          <marker id="proj-vx" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#38bdf8" />
          </marker>
          <marker id="proj-vy" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#f59e0b" />
          </marker>
        </defs>
        <line x1="16" y1={groundY} x2="408" y2={groundY} className={styles.axis} />
        {[10, 20, 30, 40, 50].map((m) => {
          const x = startX + m * scaleX;
          if (x > 400) return null;
          return (
            <g key={m}>
              <line x1={x} y1={groundY - 4} x2={x} y2={groundY + 4} className={styles.axis} />
              <text x={x} y={groundY + 16} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.55">
                {m}m
              </text>
            </g>
          );
        })}

        {/* Target ring */}
        {targetX !== null && (
          <g>
            <ellipse
              cx={targetX}
              cy={groundY}
              rx={12}
              ry={4.5}
              fill={hitTarget ? '#10b981' : '#f43f5e'}
              fillOpacity="0.28"
              stroke={hitTarget ? '#10b981' : '#f43f5e'}
              strokeWidth="2"
            />
            <text
              x={targetX}
              y={groundY - 12}
              textAnchor="middle"
              fontSize="10"
              fontWeight="800"
              fill={hitTarget ? '#10b981' : '#f43f5e'}
            >
              {hitTarget ? 'HIT!' : `Target ${targetRange}m`}
            </text>
          </g>
        )}

        {/* Predicted arc */}
        <path d={arcPath} fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="6 4" opacity="0.7" />
        <circle cx={peakX} cy={peakY} r="3.5" fill={accent} opacity="0.8" />
        <text x={peakX} y={Math.max(14, peakY - 8)} textAnchor="middle" className={styles.svgLabel}>
          Peak {maxHeight.toFixed(1)}m
        </text>

        {/* Live velocity vector arrows on flying ball */}
        {curT > 0.01 && curT < flightTime && (
          <>
            <line
              x1={bx}
              y1={by}
              x2={bx + vx * 1.9}
              y2={by}
              stroke="#38bdf8"
              strokeWidth="2.4"
              markerEnd="url(#proj-vx)"
            />
            <line
              x1={bx}
              y1={by}
              x2={bx}
              y2={by - curVy * 1.9}
              stroke="#f59e0b"
              strokeWidth="2.4"
              markerEnd="url(#proj-vy)"
            />
          </>
        )}

        {/* Projectile ball */}
        <circle cx={bx} cy={by} r="7" fill={hitTarget && curT >= flightTime ? '#10b981' : accent} stroke="#090909" strokeWidth="1.5" />
      </svg>

      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Launch angle θ = <strong>{angle}°</strong></span>
          <input
            type="range"
            min="15"
            max="75"
            step="5"
            value={angle}
            onChange={(e) => {
              setAngle(Number(e.target.value));
              setPlaying(false);
              setTSim(0);
            }}
          />
        </label>
        <label className={styles.sliderRow}>
          <span>Launch speed v = <strong>{speed} m/s</strong></span>
          <input
            type="range"
            min="10"
            max="24"
            step="1"
            value={speed}
            onChange={(e) => {
              setSpeed(Number(e.target.value));
              setPlaying(false);
              setTSim(0);
            }}
          />
        </label>
        <div className={styles.readoutRow}>
          <button type="button" className={styles.labLaunchBtn} onClick={handleLaunch}>
            {playing ? 'Launching…' : '▶ Launch'}
          </button>
          <span className={styles.readoutPill} style={{ borderColor: accent, color: accent }}>
            Range = {range.toFixed(1)} m
          </span>
          <span className={styles.readoutPill}>vₓ = {vx.toFixed(1)} m/s</span>
          <span className={styles.readoutPill}>vᵧ = {curVy.toFixed(1)} m/s</span>
          <span className={styles.readoutPill}>t = {flightTime.toFixed(2)} s</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. CHEMICAL EQUATION BALANCER: Real bonded atom spheres + balance scale
 * ============================================================================ */
function AtomCluster({ type, count }: { type: 'H2' | 'O2' | 'H2O' | 'CH4' | 'CO2' | 'N2' | 'NH3'; count: number }) {
  const atoms = (key: number) => {
    if (type === 'H2')
      return (
        <svg key={key} width="26" height="16" viewBox="0 0 26 16" aria-hidden="true">
          <circle cx="8" cy="8" r="5" fill="#e5e7eb" />
          <circle cx="18" cy="8" r="5" fill="#e5e7eb" />
        </svg>
      );
    if (type === 'O2')
      return (
        <svg key={key} width="28" height="18" viewBox="0 0 28 18" aria-hidden="true">
          <circle cx="8.5" cy="9" r="6" fill="#fb7185" />
          <circle cx="19.5" cy="9" r="6" fill="#fb7185" />
        </svg>
      );
    if (type === 'H2O')
      return (
        <svg key={key} width="28" height="22" viewBox="0 0 28 22" aria-hidden="true">
          <circle cx="14" cy="9" r="6.2" fill="#fb7185" />
          <circle cx="6.5" cy="15" r="4.2" fill="#e5e7eb" />
          <circle cx="21.5" cy="15" r="4.2" fill="#e5e7eb" />
        </svg>
      );
    if (type === 'CH4')
      return (
        <svg key={key} width="28" height="26" viewBox="0 0 28 26" aria-hidden="true">
          <circle cx="14" cy="13" r="6" fill="#f59e0b" />
          <circle cx="14" cy="4.5" r="3.6" fill="#e5e7eb" />
          <circle cx="14" cy="21.5" r="3.6" fill="#e5e7eb" />
          <circle cx="5.5" cy="13" r="3.6" fill="#e5e7eb" />
          <circle cx="22.5" cy="13" r="3.6" fill="#e5e7eb" />
        </svg>
      );
    if (type === 'CO2')
      return (
        <svg key={key} width="34" height="18" viewBox="0 0 34 18" aria-hidden="true">
          <circle cx="6" cy="9" r="5" fill="#fb7185" />
          <circle cx="17" cy="9" r="5.5" fill="#f59e0b" />
          <circle cx="28" cy="9" r="5" fill="#fb7185" />
        </svg>
      );
    if (type === 'N2')
      return (
        <svg key={key} width="28" height="18" viewBox="0 0 28 18" aria-hidden="true">
          <circle cx="8.5" cy="9" r="5.8" fill="#38bdf8" />
          <circle cx="19.5" cy="9" r="5.8" fill="#38bdf8" />
        </svg>
      );
    return (
      <svg key={key} width="28" height="22" viewBox="0 0 28 22" aria-hidden="true">
        <circle cx="14" cy="8.5" r="5.8" fill="#38bdf8" />
        <circle cx="6" cy="16" r="3.8" fill="#e5e7eb" />
        <circle cx="14" cy="17.5" r="3.8" fill="#e5e7eb" />
        <circle cx="22" cy="16" r="3.8" fill="#e5e7eb" />
      </svg>
    );
  };

  return (
    <div className={styles.moleculeCluster}>
      {Array.from({ length: count }, (_, i) => atoms(i))}
    </div>
  );
}

function BalanceEquationLab({
  config,
  accent,
  onStateChange,
}: {
  config: LabConfig;
  accent: string;
  onStateChange?: (s: LabLiveState) => void;
}) {
  const eq = config.equationId || 'water';
  const [c1, setC1] = useState(1);
  const [c2, setC2] = useState(1);
  const [c3, setC3] = useState(1);
  const [c4, setC4] = useState(1);

  const counts =
    eq === 'methane'
      ? [
          { atom: 'C', color: '#f59e0b', left: c1, right: c3 },
          { atom: 'H', color: '#e5e7eb', left: c1 * 4, right: c4 * 2 },
          { atom: 'O', color: '#fb7185', left: c2 * 2, right: c3 * 2 + c4 },
        ]
      : eq === 'ammonia'
      ? [
          { atom: 'N', color: '#38bdf8', left: c1 * 2, right: c3 },
          { atom: 'H', color: '#e5e7eb', left: c2 * 2, right: c3 * 3 },
        ]
      : [
          { atom: 'H', color: '#e5e7eb', left: c1 * 2, right: c3 * 2 },
          { atom: 'O', color: '#fb7185', left: c2 * 2, right: c3 },
        ];

  const allBalanced = counts.every((c) => c.left === c.right);

  useEffect(() => {
    onStateChange?.({ coeffs: [c1, c2, c3, c4], isBalanced: allBalanced });
  }, [c1, c2, c3, c4, allBalanced, onStateChange]);

  const Stepper = ({
    label,
    mol,
    value,
    onChange,
  }: {
    label: string;
    mol: 'H2' | 'O2' | 'H2O' | 'CH4' | 'CO2' | 'N2' | 'NH3';
    value: number;
    onChange: (n: number) => void;
  }) => (
    <div className={styles.chemTerm}>
      <AtomCluster type={mol} count={value} />
      <div className={styles.chemControls}>
        <button type="button" onClick={() => onChange(Math.max(1, value - 1))} aria-label={`Decrease ${label}`}>−</button>
        <span className={styles.chemCoeff} style={{ color: accent }}>{value}</span>
        <button type="button" onClick={() => onChange(Math.min(4, value + 1))} aria-label={`Increase ${label}`}>+</button>
      </div>
      <span className={styles.chemFormula}>{label}</span>
    </div>
  );

  const leftTotal = counts.reduce((s, c) => s + c.left, 0);
  const rightTotal = counts.reduce((s, c) => s + c.right, 0);
  const tiltDeg = Math.max(-10, Math.min(10, (rightTotal - leftTotal) * 2.2));

  return (
    <div className={styles.chemLab}>
      <div className={styles.chemEquation}>
        {eq === 'methane' ? (
          <>
            <Stepper label="CH₄" mol="CH4" value={c1} onChange={setC1} />
            <span className={styles.chemOp}>+</span>
            <Stepper label="O₂" mol="O2" value={c2} onChange={setC2} />
            <span className={styles.chemOp}>→</span>
            <Stepper label="CO₂" mol="CO2" value={c3} onChange={setC3} />
            <span className={styles.chemOp}>+</span>
            <Stepper label="H₂O" mol="H2O" value={c4} onChange={setC4} />
          </>
        ) : eq === 'ammonia' ? (
          <>
            <Stepper label="N₂" mol="N2" value={c1} onChange={setC1} />
            <span className={styles.chemOp}>+</span>
            <Stepper label="H₂" mol="H2" value={c2} onChange={setC2} />
            <span className={styles.chemOp}>→</span>
            <Stepper label="NH₃" mol="NH3" value={c3} onChange={setC3} />
          </>
        ) : (
          <>
            <Stepper label="H₂" mol="H2" value={c1} onChange={setC1} />
            <span className={styles.chemOp}>+</span>
            <Stepper label="O₂" mol="O2" value={c2} onChange={setC2} />
            <span className={styles.chemOp}>→</span>
            <Stepper label="H₂O" mol="H2O" value={c3} onChange={setC3} />
          </>
        )}
      </div>

      {/* Live Conservation Beam */}
      <div className={styles.balanceBeamWrap} aria-label="Atom conservation balance">
        <div
          className={styles.balanceBeam}
          style={{ transform: `rotate(${allBalanced ? 0 : tiltDeg}deg)` }}
        >
          <span>Reactants: {leftTotal} atoms</span>
          <span>Products: {rightTotal} atoms</span>
        </div>
        <div className={styles.balanceFulcrum} />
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
              <span className={styles.atomDot} style={{ background: item.color }} />
              {item.atom}: {item.left} → {item.right} {ok ? '✓' : ''}
            </span>
          );
        })}
        {allBalanced && <span className={styles.balancedBadge}>Mass Conserved ✓</span>}
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. WAVE EXPLORER LAB: Live animated wave + ghost target wave match
 * ============================================================================ */
function WaveExplorerLab({
  config,
  accent,
  onStateChange,
}: {
  config: LabConfig;
  accent: string;
  onStateChange?: (s: LabLiveState) => void;
}) {
  const reduced = usePrefersReducedMotion();
  const [amp, setAmp] = useState(config.initialAmp ?? 1.0);
  const [freq, setFreq] = useState(config.initialFreq ?? 2);
  const [phase, setPhase] = useState(0);
  const [running, setRunning] = useState(true);

  const hasTarget = typeof config.targetAmp === 'number' && typeof config.targetFreq === 'number';
  const waveMatched = hasTarget
    ? Math.abs(amp - (config.targetAmp ?? 0)) < 0.08 && freq === config.targetFreq
    : false;
  const wavelength = 1 / freq;

  useEffect(() => {
    onStateChange?.({ amp, freq, wavelength, waveMatched });
  }, [amp, freq, wavelength, waveMatched, onStateChange]);

  useEffect(() => {
    if (!running || reduced) return;
    let id = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPhase((p) => (p + dt * 2.4) % (Math.PI * 2));
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [running, reduced]);

  const makeWave = (a: number, f: number, ph: number) => {
    const pts: string[] = [];
    for (let x = 0; x <= 380; x += 2) {
      const y = 95 - Math.sin((x / 380) * Math.PI * 2 * f - ph) * a * 44;
      pts.push(`${x === 0 ? 'M' : 'L'} ${(20 + x).toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  return (
    <div>
      <svg viewBox="0 0 420 190" className={styles.labSvg} role="img" aria-label="Animated sine wave simulator">
        <line x1="20" y1="95" x2="400" y2="95" className={styles.axis} />
        <line x1="20" y1="20" x2="20" y2="170" className={styles.axis} />
        {hasTarget && (
          <path
            d={makeWave(config.targetAmp!, config.targetFreq!, 0)}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2.5"
            strokeDasharray="6 5"
            opacity="0.7"
          />
        )}
        <path
          d={makeWave(amp, freq, hasTarget ? 0 : phase)}
          fill="none"
          stroke={waveMatched ? '#10b981' : accent}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {hasTarget && (
          <text x="400" y="24" textAnchor="end" fontSize="11" fontWeight="700" fill={waveMatched ? '#10b981' : '#f59e0b'}>
            {waveMatched ? 'Wave matched! ✓' : 'Match the dashed orange wave'}
          </text>
        )}
      </svg>

      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Amplitude A = <strong>{amp.toFixed(1)}</strong></span>
          <input
            type="range"
            min="0.4"
            max="1.6"
            step="0.1"
            value={amp}
            onChange={(e) => setAmp(Number(e.target.value))}
          />
        </label>
        <label className={styles.sliderRow}>
          <span>Frequency f = <strong>{freq} Hz</strong></span>
          <input
            type="range"
            min="1"
            max="5"
            step="1"
            value={freq}
            onChange={(e) => setFreq(Number(e.target.value))}
          />
        </label>
        <div className={styles.readoutRow}>
          {!hasTarget && (
            <button type="button" className={styles.labMiniBtn} onClick={() => setRunning((r) => !r)}>
              {running ? 'Pause wave' : 'Play wave'}
            </button>
          )}
          <span className={styles.readoutPill} style={{ borderColor: accent, color: accent }}>
            λ = {wavelength.toFixed(2)} units
          </span>
          <span className={styles.readoutPill}>Period T = {(1 / freq).toFixed(2)} s</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. UNIT CIRCLE LAB: Synchronized 3B1B-style unrolling sine wave
 * ============================================================================ */
function UnitCircleLab({
  config,
  accent,
  onStateChange,
}: {
  config: LabConfig;
  accent: string;
  onStateChange?: (s: LabLiveState) => void;
}) {
  const [deg, setDeg] = useState(config.initialDeg ?? 45);
  const rad = (deg * Math.PI) / 180;
  const sinV = Math.sin(rad);
  const cosV = Math.cos(rad);

  useEffect(() => {
    onStateChange?.({ deg, sin: sinV, cos: cosV });
  }, [deg, sinV, cosV, onStateChange]);

  const cx = 100;
  const cy = 98;
  const r = 62;
  const px = cx + cosV * r;
  const py = cy - sinV * r;

  const sineTrace = useMemo(() => {
    const pts: string[] = [];
    for (let d = 0; d <= deg; d += 3) {
      const x = 195 + (d / 360) * 200;
      const y = cy - Math.sin((d * Math.PI) / 180) * r;
      pts.push(`${d === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [deg]);

  const waveX = 195 + (deg / 360) * 200;

  return (
    <div>
      <svg viewBox="0 0 420 196" className={styles.labSvg} role="img" aria-label="Unit circle synchronized with sine wave">
        {/* Circle axes */}
        <line x1="22" y1={cy} x2="178" y2={cy} className={styles.axis} />
        <line x1={cx} y1="20" x2={cx} y2="176" className={styles.axis} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeOpacity="0.32" strokeWidth="2" />

        {/* Unrolling sine graph axes */}
        <line x1="195" y1={cy} x2="402" y2={cy} className={styles.axis} />
        <line x1="195" y1="20" x2="195" y2="176" className={styles.axis} />
        <path d={sineTrace} fill="none" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />

        {/* Horizontal projection line connecting circle height to sine wave */}
        <line x1={px} y1={py} x2={waveX} y2={py} stroke={accent} strokeWidth="1.4" strokeDasharray="4 3" opacity="0.65" />

        {/* Right triangle */}
        <line x1={cx} y1={cy} x2={px} y2={cy} stroke="#38bdf8" strokeWidth="3" />
        <line x1={px} y1={cy} x2={px} y2={py} stroke={accent} strokeWidth="3" />
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="currentColor" strokeWidth="2" />
        <circle cx={px} cy={py} r="6" fill={accent} stroke="#090909" strokeWidth="1.5" />
        <circle cx={waveX} cy={py} r="5.5" fill={accent} stroke="#090909" strokeWidth="1.5" />

        <text x="195" y="18" className={styles.svgLabel}>sin(θ) unrolled</text>
        <text x="295" y={cy + 14} textAnchor="middle" fontSize="9.5" fill="currentColor" opacity="0.55">π</text>
        <text x="395" y={cy + 14} textAnchor="middle" fontSize="9.5" fill="currentColor" opacity="0.55">2π</text>
      </svg>

      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Angle θ = <strong>{deg}°</strong> ({(deg / 180).toFixed(2)}π rad)</span>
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
            cos θ = {cosV.toFixed(2)}
          </span>
          <span className={styles.readoutPill} style={{ color: accent, borderColor: accent }}>
            sin θ = {sinV.toFixed(2)}
          </span>
          <span className={styles.readoutPill}>
            sin² + cos² = {(sinV * sinV + cosV * cosV).toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 7. FORCE VECTOR LAB: 2D components, FBD, live acceleration readout
 * ============================================================================ */
function ForceVectorLab({
  config,
  accent,
  onStateChange,
}: {
  config: LabConfig;
  accent: string;
  onStateChange?: (s: LabLiveState) => void;
}) {
  const [fx, setFx] = useState(config.initialFx ?? 3);
  const [fy, setFy] = useState(config.initialFy ?? 4);
  const mass = 2; // kg
  const net = Math.sqrt(fx * fx + fy * fy);
  const accel = net / mass;
  const angleDeg = (Math.atan2(fy, fx) * 180) / Math.PI;

  useEffect(() => {
    onStateChange?.({ fx, fy, netForce: net, accel });
  }, [fx, fy, net, accel, onStateChange]);

  const ox = 210;
  const oy = 112;
  const scale = 14;

  return (
    <div>
      <svg viewBox="0 0 420 205" className={styles.labSvg} role="img" aria-label="2D Free-body diagram and net force vector">
        <defs>
          <marker id="fv-net" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
            <path d="M0,0 L8,4 L0,8 Z" fill={accent} />
          </marker>
        </defs>
        <line x1="40" y1={oy} x2="380" y2={oy} className={styles.axis} />
        <line x1={ox} y1="16" x2={ox} y2="190" className={styles.axis} />

        {/* Object block */}
        <rect x={ox - 12} y={oy - 12} width="24" height="24" rx="5" fill="rgba(255,255,255,0.12)" stroke="currentColor" strokeWidth="1.6" />
        <text x={ox} y={oy + 3.5} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="currentColor">2kg</text>

        {/* Horizontal & vertical force components */}
        <line x1={ox} y1={oy} x2={ox + fx * scale} y2={oy} stroke="#38bdf8" strokeWidth="3" />
        <line
          x1={ox + fx * scale}
          y1={oy}
          x2={ox + fx * scale}
          y2={oy - fy * scale}
          stroke="#f59e0b"
          strokeWidth="2.6"
          strokeDasharray="5 3"
        />
        <line x1={ox} y1={oy} x2={ox} y2={oy - fy * scale} stroke="#f59e0b" strokeWidth="2.5" opacity="0.45" />

        {/* Resultant vector */}
        {net > 0.1 ? (
          <line
            x1={ox}
            y1={oy}
            x2={ox + fx * scale}
            y2={oy - fy * scale}
            stroke={accent}
            strokeWidth="3.5"
            markerEnd="url(#fv-net)"
          />
        ) : (
          <circle cx={ox} cy={oy} r="18" fill="none" stroke="#10b981" strokeWidth="2.5" strokeDasharray="4 3" />
        )}

        <text x="20" y="24" className={styles.svgLabel}>
          {net < 0.05 ? 'Balanced equilibrium (F_net = 0)' : `Direction θ = ${angleDeg.toFixed(0)}°`}
        </text>
      </svg>

      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Horizontal Fₓ = <strong>{fx} N</strong></span>
          <input type="range" min="-8" max="8" step="1" value={fx} onChange={(e) => setFx(Number(e.target.value))} />
        </label>
        <label className={styles.sliderRow}>
          <span>Vertical Fᵧ = <strong>{fy} N</strong></span>
          <input type="range" min="-6" max="6" step="1" value={fy} onChange={(e) => setFy(Number(e.target.value))} />
        </label>
        <div className={styles.readoutRow}>
          <span className={styles.readoutPill} style={{ borderColor: accent, color: accent }}>
            F_net = {net.toFixed(2)} N
          </span>
          <span className={styles.readoutPill}>a = F/m = {accel.toFixed(2)} m/s²</span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. ENERGY SKATE / RAMP LAB: Live KE + PE conservation bar chart
 * ============================================================================ */
function EnergySkateLab({
  config,
  accent,
  onStateChange,
}: {
  config: LabConfig;
  accent: string;
  onStateChange?: (s: LabLiveState) => void;
}) {
  const reduced = usePrefersReducedMotion();
  const [startH, setStartH] = useState(config.initialHeight ?? 5);
  const [mass, setMass] = useState(config.initialMass ?? 2);
  const [phase, setPhase] = useState(0);
  const [running, setRunning] = useState(true);
  const g = 10; // clean gravity for intuition

  const totalE = mass * g * startH;
  const speedAtBottom = Math.sqrt(2 * g * startH);

  useEffect(() => {
    onStateChange?.({ height: startH, mass, speedAtBottom, totalEnergy: totalE });
  }, [startH, mass, speedAtBottom, totalE, onStateChange]);

  useEffect(() => {
    if (!running || reduced) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setPhase((p) => p + dt * 1.9);
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, reduced]);

  // Normalized track x in [-1, 1]
  const nx = Math.cos(phase);
  const curH = startH * nx * nx;
  const pe = mass * g * curH;
  const ke = Math.max(0, totalE - pe);
  const curSpeed = Math.sqrt((2 * ke) / mass);

  const trackPath = useMemo(() => {
    const pts: string[] = [];
    for (let u = -1; u <= 1.01; u += 0.05) {
      const x = 165 + u * 120;
      const y = 168 - u * u * 125;
      pts.push(`${pts.length === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const ballX = 165 + nx * 120;
  const ballY = 168 - (curH / Math.max(1, startH)) * 125;
  const maxBarH = 128;

  return (
    <div>
      <svg viewBox="0 0 420 198" className={styles.labSvg} role="img" aria-label="Energy conservation ramp simulation">
        <line x1="30" y1="168" x2="295" y2="168" className={styles.axis} />
        <path d={trackPath} fill="none" stroke="currentColor" strokeOpacity="0.45" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx={ballX} cy={ballY - 7} r="8" fill={accent} stroke="#090909" strokeWidth="1.6" />

        {/* Live KE / PE / Total bars */}
        <g transform="translate(316, 26)">
          <rect x="0" y={maxBarH - (pe / Math.max(1, totalE)) * maxBarH} width="22" height={(pe / Math.max(1, totalE)) * maxBarH} rx="4" fill="#38bdf8" />
          <text x="11" y={maxBarH + 14} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#38bdf8">PE</text>

          <rect x="30" y={maxBarH - (ke / Math.max(1, totalE)) * maxBarH} width="22" height={(ke / Math.max(1, totalE)) * maxBarH} rx="4" fill={accent} />
          <text x="41" y={maxBarH + 14} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={accent}>KE</text>

          <rect x="60" y="0" width="22" height={maxBarH} rx="4" fill="#f59e0b" fillOpacity="0.3" stroke="#f59e0b" strokeWidth="1.5" />
          <text x="71" y={maxBarH + 14} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#f59e0b">E</text>
        </g>

        <text x="28" y="24" className={styles.svgLabel}>g = 10 m/s² (frictionless track)</text>
      </svg>

      <div className={styles.labControls}>
        <label className={styles.sliderRow}>
          <span>Drop height h = <strong>{startH.toFixed(1)} m</strong></span>
          <input type="range" min="1" max="10" step="0.5" value={startH} onChange={(e) => setStartH(Number(e.target.value))} />
        </label>
        <label className={styles.sliderRow}>
          <span>Mass m = <strong>{mass} kg</strong></span>
          <input type="range" min="1" max="6" step="1" value={mass} onChange={(e) => setMass(Number(e.target.value))} />
        </label>
        <div className={styles.readoutRow}>
          <button type="button" className={styles.labMiniBtn} onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </button>
          <span className={styles.readoutPill} style={{ borderColor: '#f59e0b', color: '#f59e0b' }}>
            Total E = {totalE.toFixed(0)} J
          </span>
          <span className={styles.readoutPill} style={{ borderColor: accent, color: accent }}>
            v now = {curSpeed.toFixed(1)} m/s
          </span>
          <span className={styles.readoutPill}>v_max = {speedAtBottom.toFixed(1)} m/s</span>
        </div>
      </div>
    </div>
  );
}
