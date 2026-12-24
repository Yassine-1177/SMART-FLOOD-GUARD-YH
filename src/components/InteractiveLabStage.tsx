import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ALERT_STATE_INFO,
  AlertLevel,
  LAB_SCENARIOS,
  LabScenario,
} from '../data/projectData';
import { SENSOR_THRESHOLDS, evaluateWaterState } from '../utils/floodLogic';

export interface InteractiveLabStageProps {
  waterLevel: number;
  autoRising: boolean;
  buzzerMuted: boolean;
  labSpeed: 1 | 2;
  activeScenarioId: LabScenario['id'] | null;
  onChangeWaterLevel: (value: number) => void;
  onToggleAutoRise: () => void;
  onToggleBuzzerMute: () => void;
  onChangeSpeed: (speed: 1 | 2) => void;
  onSelectScenario: (scenario: LabScenario) => void;
  onResetLab: () => void;
  onOpenConclusion: () => void;
}

interface EventEntry {
  id: number;
  level: number;
  alert: AlertLevel;
  message: string;
}

const MAX_HISTORY = 48;

/** Builds a smooth SVG path through sampled water-level points */
function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const midX = (prev.x + curr.x) / 2;
    d += ` C ${midX.toFixed(1)},${prev.y.toFixed(1)} ${midX.toFixed(1)},${curr.y.toFixed(1)} ${curr.x.toFixed(1)},${curr.y.toFixed(1)}`;
  }
  return d;
}

export const InteractiveLabStage: React.FC<InteractiveLabStageProps> = ({
  waterLevel,
  autoRising,
  buzzerMuted,
  labSpeed,
  activeScenarioId,
  onChangeWaterLevel,
  onToggleAutoRise,
  onToggleBuzzerMute,
  onChangeSpeed,
  onSelectScenario,
  onResetLab,
  onOpenConclusion,
}) => {
  const simState = useMemo(() => evaluateWaterState(waterLevel), [waterLevel]);
  const info = ALERT_STATE_INFO[simState.alertLevel];

  const [history, setHistory] = useState<number[]>(() => [Math.round(waterLevel)]);
  const [events, setEvents] = useState<EventEntry[]>(() => [
    {
      id: 1,
      level: Math.round(waterLevel),
      alert: evaluateWaterState(waterLevel).alertLevel,
      message: `État initial simulé : ${ALERT_STATE_INFO[evaluateWaterState(waterLevel).alertLevel].shortName}`,
    },
  ]);

  const prevAlertRef = useRef<AlertLevel>(simState.alertLevel);
  const eventIdRef = useRef<number>(2);
  const lastSampleTimeRef = useRef<number>(0);

  // Record smooth hydrograph samples and discrete state transitions
  useEffect(() => {
    const rounded = Math.round(waterLevel);
    const now = performance.now();
    if (now - lastSampleTimeRef.current >= 120) {
      lastSampleTimeRef.current = now;
      setHistory((prev) => {
        if (prev.length && Math.abs(prev[prev.length - 1] - rounded) < 1 && !autoRising) {
          return prev;
        }
        const next = [...prev, rounded];
        return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
      });
    }

    if (prevAlertRef.current !== simState.alertLevel) {
      prevAlertRef.current = simState.alertLevel;
      const transitionMessage =
        simState.alertLevel === 'danger'
          ? 'Seuil critique atteint — LED rouge (D13) & buzzer (D7) activés'
          : simState.alertLevel === 'alert'
            ? 'Palier intermédiaire franchi — LED orange (D12) activée'
            : 'Retour sous pré-alerte — LED verte (D11) active';

      setEvents((prev) => {
        const entry: EventEntry = {
          id: eventIdRef.current++,
          level: rounded,
          alert: simState.alertLevel,
          message: transitionMessage,
        };
        return [entry, ...prev].slice(0, 4);
      });
    }
  }, [waterLevel, simState.alertLevel, autoRising]);

  const handleReset = () => {
    setHistory([8]);
    setEvents([
      {
        id: eventIdRef.current++,
        level: 8,
        alert: 'normal',
        message: 'Réinitialisation — niveau bas (simulation logicielle)',
      },
    ]);
    prevAlertRef.current = 'normal';
    onResetLab();
  };

  const handleScenarioPick = (scenario: LabScenario) => {
    const startAlert = evaluateWaterState(scenario.startLevel).alertLevel;
    setHistory([scenario.startLevel]);
    setEvents([
      {
        id: eventIdRef.current++,
        level: scenario.startLevel,
        alert: startAlert,
        message: `Scénario chargé : ${scenario.label}`,
      },
    ]);
    prevAlertRef.current = startAlert;
    onSelectScenario(scenario);
  };

  const activeScenario = useMemo(
    () => LAB_SCENARIOS.find((s) => s.id === activeScenarioId) ?? null,
    [activeScenarioId]
  );

  // Smooth SVG Hydrograph coordinates (IndustryOS-inspired clean dark chart)
  const graphWidth = 340;
  const graphHeight = 96;
  const padLeft = 28;
  const padRight = 10;
  const padY = 8;
  const plotW = graphWidth - padLeft - padRight;
  const levelToY = (lvl: number) =>
    graphHeight - padY - (Math.max(0, Math.min(100, lvl)) / 100) * (graphHeight - padY * 2);

  const chartPoints = history.map((val, idx) => ({
    x:
      history.length === 1
        ? padLeft
        : padLeft + (idx / (MAX_HISTORY - 1)) * plotW,
    y: levelToY(val),
  }));
  const smoothLinePath = buildSmoothPath(chartPoints);
  const lastPt = chartPoints[chartPoints.length - 1] ?? {
    x: padLeft,
    y: levelToY(waterLevel),
  };
  const smoothAreaPath =
    chartPoints.length > 0
      ? `${smoothLinePath} L ${lastPt.x.toFixed(1)},${graphHeight - padY} L ${chartPoints[0].x.toFixed(1)},${graphHeight - padY} Z`
      : '';

  const accentColor =
    simState.alertLevel === 'danger'
      ? '#EF4444'
      : simState.alertLevel === 'alert'
        ? '#F97316'
        : '#22C55E';

  const activeSensorsCount =
    (simState.sensorLowActive ? 1 : 0) +
    (simState.sensorMidActive ? 1 : 0) +
    (simState.sensorHighActive ? 1 : 0);

  const activeLedName = simState.ledRed
    ? 'Rouge'
    : simState.ledOrange
      ? 'Orange'
      : 'Verte';

  const inputPins = [
    { pin: 'D8', label: 'Bas', active: simState.sensorLowActive },
    { pin: 'D9', label: 'Milieu', active: simState.sensorMidActive },
    { pin: 'D10', label: 'Haut', active: simState.sensorHighActive },
  ];

  const outputPins = [
    { pin: 'D11', label: 'LED Verte', active: simState.ledGreen, color: '#22C55E' },
    { pin: 'D12', label: 'LED Orange', active: simState.ledOrange, color: '#F97316' },
    { pin: 'D13', label: 'LED Rouge', active: simState.ledRed, color: '#EF4444' },
    { pin: 'D7', label: 'Buzzer', active: simState.buzzerActive, color: '#FACC15' },
  ];

  const stepWater = (delta: number) => {
    const next = Math.max(0, Math.min(100, Math.round(waterLevel) + delta));
    onChangeWaterLevel(next);
  };

  return (
    <section
      aria-label="Scène 11 : Interactive Experience Lab"
      className="pointer-events-none absolute inset-x-0 top-[56px] bottom-[56px] z-20 flex flex-col justify-end md:inset-x-auto md:top-[64px] md:bottom-[64px] md:left-4 md:w-[min(390px,48vw)] md:justify-center lg:left-8 lg:w-[min(545px,46vw)]"
    >
      <div
        className="sfg-lab-surface sfg-scroll relative pointer-events-auto max-h-full overflow-y-auto px-4 py-3.5 transition-[border-color,box-shadow] duration-500 md:px-5 md:py-4"
        style={{
          borderTopColor: `${accentColor}88`,
          boxShadow: `0 28px 72px rgba(1, 8, 18, 0.65), 0 0 38px ${accentColor}18, inset 0 1px 0 ${accentColor}44`,
        }}
      >
        {/* Editorial header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/12 pb-2.5">
          <div>
            <div className="font-mono text-[10px] font-medium tracking-[0.22em] text-[#6BDDF7] uppercase">
              11 · Jumeau numérique interactif
            </div>
            <h2 className="font-display mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-[#F1F8FF] md:text-[23px]">
              Interactive Experience Lab
            </h2>
            <p className="mt-0.5 text-[11px] leading-snug text-[#9ABBD9]">
              Simulation logicielle pédagogique — aucun capteur physique connecté.
            </p>
          </div>
          <div className="shrink-0 text-right">
            <div
              className="font-mono text-[26px] leading-none font-semibold tabular-nums md:text-[30px]"
              style={{ color: accentColor }}
            >
              {Math.round(waterLevel)}%
            </div>
            <div className="mt-1 font-mono text-[9.5px] tracking-[0.14em] text-[#B8D2EA] uppercase">
              {info.shortName}
            </div>
          </div>
        </div>

        {/* Crisp 4-KPI Telemetry Strip (IndustryOS-inspired clean hairline cells) */}
        <div className="mt-2.5 grid grid-cols-4 border border-white/10 bg-[#05101D]/75">
          <div className="px-2 py-1.5">
            <div className="text-[9px] tracking-wider text-[#7FA6CB] uppercase">Niveau</div>
            <div className="font-mono text-[13px] font-semibold tabular-nums" style={{ color: accentColor }}>
              {Math.round(waterLevel)}%
            </div>
          </div>
          <div className="border-l border-white/10 px-2 py-1.5">
            <div className="text-[9px] tracking-wider text-[#7FA6CB] uppercase">Capteurs</div>
            <div className="font-mono text-[13px] font-semibold tabular-nums text-[#EAF5FF]">
              {activeSensorsCount}/3
            </div>
          </div>
          <div className="border-l border-white/10 px-2 py-1.5">
            <div className="text-[9px] tracking-wider text-[#7FA6CB] uppercase">LED</div>
            <div className="font-mono text-[12px] font-semibold" style={{ color: accentColor }}>
              {activeLedName}
            </div>
          </div>
          <div className="border-l border-white/10 px-2 py-1.5">
            <div className="text-[9px] tracking-wider text-[#7FA6CB] uppercase">Buzzer</div>
            <div
              className={`font-mono text-[12px] font-semibold ${
                simState.buzzerActive ? 'text-[#FEF08A]' : 'text-[#7FA6CB]'
              }`}
            >
              {simState.buzzerActive ? 'ACTIF' : 'OFF'}
            </div>
          </div>
        </div>

        {/* Scenario strip */}
        <div className="mt-2.5">
          <div className="mb-1 flex items-center justify-between text-[9.5px] font-medium tracking-[0.16em] text-[#8FB3D4] uppercase">
            <span>Scénarios de crue simulés</span>
            <span className="font-mono text-[#6BDDF7]">
              {activeScenario ? activeScenario.tag : 'Personnalisé'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
            {LAB_SCENARIOS.map((scenario) => {
              const selected = activeScenarioId === scenario.id;
              return (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => handleScenarioPick(scenario)}
                  className={`cursor-pointer border px-2 py-1.5 text-left transition ${
                    selected
                      ? 'border-[#00CFE8]/70 bg-[#00CFE8]/14 text-[#F1F8FF]'
                      : 'border-white/12 bg-white/[0.03] text-[#BDD4EA] hover:border-[#6BDDF7]/45 hover:bg-white/[0.06]'
                  } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8]`}
                >
                  <div className="text-[11px] font-semibold leading-tight">{scenario.label}</div>
                  <div className="mt-0.5 font-mono text-[9px] text-[#7FA6CB]">{scenario.tag}</div>
                </button>
              );
            })}
          </div>
          {activeScenario && (
            <p className="mt-1 text-[10.5px] leading-snug text-[#9EBBD7]">
              {activeScenario.description}
            </p>
          )}
        </div>

        {/* Interactive water scrubber & fine step controls */}
        <div className="mt-2.5 border-t border-white/10 pt-2.5">
          <div className="mb-1 flex items-center justify-between text-[9.5px] font-mono text-[#8FB3D4]">
            <span>0%</span>
            <span className="text-[#48A9FF]">D8 · {SENSOR_THRESHOLDS.low}%</span>
            <span className="text-[#FDBA74]">D9 · {SENSOR_THRESHOLDS.mid}%</span>
            <span className="text-[#FCA5A5]">D10 · {SENSOR_THRESHOLDS.high}%</span>
            <span>100%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={Math.round(waterLevel)}
            onChange={(e) => onChangeWaterLevel(Number(e.target.value))}
            aria-label="Niveau d'eau simulé en pourcentage"
            className="sfg-slider w-full cursor-pointer"
          />

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleAutoRise}
              className={`inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8] ${
                autoRising
                  ? 'border-[#00CFE8] bg-[#00CFE8] text-[#05121F]'
                  : 'border-white/16 bg-white/[0.04] text-[#EAF5FF] hover:border-[#00CFE8]/55'
              }`}
            >
              {autoRising ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {autoRising ? 'Pause' : 'Simuler'}
            </button>

            <div className="inline-flex border border-white/14">
              <button
                type="button"
                onClick={() => stepWater(-5)}
                aria-label="Diminuer le niveau de 5 pour cent"
                title="-5%"
                className="inline-flex cursor-pointer items-center gap-0.5 px-2 py-1.5 font-mono text-[10px] text-[#BDD4EA] transition hover:bg-white/[0.06] hover:text-white"
              >
                <Minus className="h-3 w-3" />5
              </button>
              <button
                type="button"
                onClick={() => stepWater(5)}
                aria-label="Augmenter le niveau de 5 pour cent"
                title="+5%"
                className="inline-flex cursor-pointer items-center gap-0.5 border-l border-white/14 px-2 py-1.5 font-mono text-[10px] text-[#BDD4EA] transition hover:bg-white/[0.06] hover:text-white"
              >
                <Plus className="h-3 w-3" />5
              </button>
            </div>

            <div className="inline-flex border border-white/14">
              {([1, 2] as const).map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => onChangeSpeed(speed)}
                  className={`cursor-pointer px-2 py-1.5 font-mono text-[10px] font-medium transition ${
                    labSpeed === speed
                      ? 'bg-[#00CFE8]/20 text-[#7CE5FF]'
                      : 'bg-transparent text-[#96B7D6] hover:text-white'
                  }`}
                >
                  {speed}×
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleBuzzerMute}
              className={`inline-flex cursor-pointer items-center gap-1 border px-2 py-1.5 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8] ${
                !buzzerMuted
                  ? 'border-[#FACC15]/70 bg-[#FACC15]/14 text-[#FEF08A]'
                  : 'border-white/14 bg-white/[0.03] text-[#BDD4EA] hover:border-white/30'
              }`}
            >
              {buzzerMuted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              <span className="hidden lg:inline">{buzzerMuted ? 'Son coupé' : 'Son actif'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Réinitialiser la simulation"
              className="ml-auto inline-flex cursor-pointer items-center gap-1 border border-white/14 px-2 py-1.5 text-[11px] font-medium text-[#BDD4EA] transition hover:border-white/35 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8]"
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden lg:inline">Réinit.</span>
            </button>
          </div>
        </div>

        {/* Smooth Bezier Hydrograph with gradient fill & Y-axis threshold labels */}
        <div className="mt-2.5 hidden border-t border-white/10 pt-2.5 sm:block">
          <div className="mb-1 flex items-center justify-between gap-2 text-[9.5px] font-medium tracking-[0.14em] text-[#8FB3D4] uppercase">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Activity className="h-3 w-3 shrink-0 text-[#00CFE8]" />
              Courbe simulée
            </span>
            <span className="whitespace-nowrap font-mono normal-case text-[#7FA6CB]">
              Simulé · {Math.round(waterLevel)}%
            </span>
          </div>
          <svg
            viewBox={`0 0 ${graphWidth} ${graphHeight}`}
            className="h-[88px] w-full overflow-visible border border-white/10 bg-[#05101D]/85"
            role="img"
            aria-label="Courbe temporelle lissée du niveau d'eau simulé"
          >
            <defs>
              <linearGradient id="sfgLabArea" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={accentColor} stopOpacity="0.34" />
                <stop offset="100%" stopColor={accentColor} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal axis labels & hairline threshold grid */}
            {[
              { lvl: 100, color: 'rgba(148,163,184,0.16)', label: '100', dash: '' },
              { lvl: SENSOR_THRESHOLDS.high, color: 'rgba(239,68,68,0.42)', label: '76', dash: '3 4' },
              { lvl: SENSOR_THRESHOLDS.mid, color: 'rgba(249,115,22,0.38)', label: '48', dash: '3 4' },
              { lvl: SENSOR_THRESHOLDS.low, color: 'rgba(56,189,248,0.35)', label: '25', dash: '3 4' },
              { lvl: 0, color: 'rgba(148,163,184,0.18)', label: '0', dash: '' },
            ].map((tick) => (
              <g key={tick.lvl}>
                <line
                  x1={padLeft}
                  x2={graphWidth - padRight}
                  y1={levelToY(tick.lvl)}
                  y2={levelToY(tick.lvl)}
                  stroke={tick.color}
                  strokeDasharray={tick.dash || undefined}
                />
                <text
                  x={padLeft - 5}
                  y={levelToY(tick.lvl) + 3}
                  textAnchor="end"
                  fill="#7FA6CB"
                  fontSize="7.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick.label}
                </text>
              </g>
            ))}

            {smoothAreaPath && <path d={smoothAreaPath} fill="url(#sfgLabArea)" />}
            {smoothLinePath && (
              <path
                d={smoothLinePath}
                fill="none"
                stroke={accentColor}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            {/* Live endpoint beacon */}
            <circle cx={lastPt.x} cy={lastPt.y} r={5} fill={accentColor} fillOpacity={0.25} />
            <circle cx={lastPt.x} cy={lastPt.y} r={2.6} fill="#F1F8FF" stroke={accentColor} strokeWidth={1.5} />
          </svg>
        </div>

        {/* Verified Pin Matrix (D8..D10 inputs -> D11..D13/D7 outputs) */}
        <div className="mt-2.5 grid grid-cols-2 gap-3 border-t border-white/10 pt-2.5">
          <div>
            <div className="mb-1 font-mono text-[9px] tracking-[0.16em] text-[#8FB3D4] uppercase">
              Entrées capteurs
            </div>
            <div className="space-y-0.5">
              {inputPins.map((p) => (
                <div
                  key={p.pin}
                  className="flex items-center justify-between border-b border-white/[0.06] pb-0.5 text-[10.5px]"
                >
                  <span className="font-mono text-[#CFE4F8]">
                    {p.pin} <span className="font-sans text-[#7FA6CB]">· {p.label}</span>
                  </span>
                  <span
                    className={`font-mono text-[9.5px] font-semibold ${
                      p.active ? 'text-[#5CE7FA]' : 'text-[#5D7B98]'
                    }`}
                  >
                    {p.active ? 'HAUT (1)' : 'BAS (0)'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 font-mono text-[9px] tracking-[0.16em] text-[#8FB3D4] uppercase">
              Sorties signalisation
            </div>
            <div className="space-y-0.5">
              {outputPins.map((p) => (
                <div
                  key={p.pin}
                  className="flex items-center justify-between border-b border-white/[0.06] pb-0.5 text-[10.5px]"
                >
                  <span className="inline-flex items-center gap-1.5 font-mono text-[#CFE4F8]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: p.active ? p.color : '#223A52',
                        boxShadow: p.active ? `0 0 8px ${p.color}` : 'none',
                      }}
                    />
                    {p.pin} <span className="font-sans text-[#7FA6CB]">{p.label}</span>
                  </span>
                  <span
                    className={`font-mono text-[9.5px] font-semibold ${
                      p.active ? 'text-[#F1F8FF]' : 'text-[#5D7B98]'
                    }`}
                  >
                    {p.active ? '1' : '0'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Transition Log + Next scene link */}
        <div className="mt-2.5 flex flex-col gap-2 border-t border-white/10 pt-2.5">
          <div className="hidden space-y-0.5 md:block">
            <div className="font-mono text-[9px] tracking-[0.16em] text-[#8FB3D4] uppercase">
              Journal de session
            </div>
            {events.slice(0, 2).map((ev) => (
              <div
                key={ev.id}
                className="flex items-baseline justify-between gap-2 text-[10.5px] text-[#C8DDF1]"
              >
                <span className="truncate">{ev.message}</span>
                <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-[#7FA6CB]">
                  {ev.level}%
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenConclusion}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 border border-[#00CFE8]/55 bg-[#00CFE8]/14 px-4 py-2 text-[11.5px] font-semibold text-[#EAF8FF] transition hover:bg-[#00CFE8]/24 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00CFE8]"
          >
            Passer à la finale (scène 12)
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
