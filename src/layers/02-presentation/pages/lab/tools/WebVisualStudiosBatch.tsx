import React, { useMemo, useState } from 'react';
import { Input, SegmentedTabs } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_GRADIENT,
  SAMPLE_SHADOW,
  buildCssBoxShadow,
  buildCssGradient,
  buildGlassUiCss,
  buildLayoutCss,
  convertCssUnits,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import {
  CopyActionButton,
  MetricTileGrid,
  ReadonlyOutputBox,
  type LabToolProps,
} from './ToolWorkbenchPrimitives';

/* ── 1. CSS Gradient Generator ──────────────────────────────────────────── */

export const CssGradientTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [type, setType] = useState<'linear' | 'radial'>(SAMPLE_GRADIENT.type);
  const [angle, setAngle] = useState<number>(SAMPLE_GRADIENT.angle);
  const [colorA, setColorA] = useState<string>(SAMPLE_GRADIENT.colorA);
  const [colorB, setColorB] = useState<string>(SAMPLE_GRADIENT.colorB);

  const cssRule = useMemo(
    () => buildCssGradient({ type, angle, colorA, colorB }),
    [type, angle, colorA, colorB],
  );
  const bgValue = cssRule.replace('background: ', '').replace(';', '');

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setType('linear');
        setAngle(135);
        setColorA('#8c94ff');
        setColorB('#38bdf8');
      }}
    >
      <div className="space-y-4">
        <div
          className="h-36 rounded-2xl border border-[var(--ydc-border-strong)] shadow-inner transition-all"
          style={{ background: bgValue }}
        />
        <div className="flex flex-wrap items-center gap-4">
          <SegmentedTabs<'linear' | 'radial'>
            ariaLabel={isRtl ? 'نوع التدرج' : 'Gradient type'}
            value={type}
            onChange={setType}
            options={[
              { id: 'linear', label: isRtl ? 'تدرج خطي' : 'Linear' },
              { id: 'radial', label: isRtl ? 'تدرج دائري' : 'Radial' },
            ]}
          />
          <label className="inline-flex items-center gap-2 text-xs text-[var(--ydc-text-secondary)]">
            <span>{isRtl ? 'اللون 1' : 'Color A'}</span>
            <input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} className="h-8 w-10 rounded cursor-pointer" />
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--ydc-text-secondary)]">
            <span>{isRtl ? 'اللون 2' : 'Color B'}</span>
            <input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} className="h-8 w-10 rounded cursor-pointer" />
          </label>
          {type === 'linear' ? (
            <label className="inline-flex items-center gap-2 text-xs text-[var(--ydc-text-secondary)]">
              <span>{isRtl ? `الزاوية (${angle}°)` : `Angle (${angle}°)`}</span>
              <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
            </label>
          ) : null}
        </div>
        <ReadonlyOutputBox
          id="grad-css-out"
          labelAr="قاعدة CSS الجاهزة"
          labelEn="CSS Rule"
          value={cssRule}
          rows={2}
        />
      </div>
    </ToolShell>
  );
};

/* ── 2. CSS Box Shadow Generator ────────────────────────────────────────── */

export const CssShadowTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [offsetX, setOffsetX] = useState<number>(SAMPLE_SHADOW.offsetX);
  const [offsetY, setOffsetY] = useState<number>(SAMPLE_SHADOW.offsetY);
  const [blur, setBlur] = useState<number>(SAMPLE_SHADOW.blur);
  const [spread, setSpread] = useState<number>(SAMPLE_SHADOW.spread);
  const [color, setColor] = useState<string>(SAMPLE_SHADOW.color);
  const [opacity, setOpacity] = useState<number>(SAMPLE_SHADOW.opacity);
  const [inset, setInset] = useState<boolean>(SAMPLE_SHADOW.inset);

  const rule = useMemo(
    () => buildCssBoxShadow({ offsetX, offsetY, blur, spread, color, opacity, inset }),
    [offsetX, offsetY, blur, spread, color, opacity, inset],
  );
  const shadowValue = rule.replace('box-shadow: ', '').replace(';', '');

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setOffsetX(0);
        setOffsetY(16);
        setBlur(36);
        setSpread(-10);
        setColor('#8c94ff');
        setOpacity(0.36);
        setInset(false);
      }}
    >
      <div className="space-y-5">
        <div className="rounded-2xl bg-[var(--ydc-surface-muted)] p-10 flex items-center justify-center border border-[var(--ydc-border)]">
          <div
            className="w-56 h-28 rounded-2xl ydc-card-surface flex items-center justify-center text-xs font-semibold text-[var(--ydc-text)]"
            style={{ boxShadow: shadowValue }}
          >
            {isRtl ? 'معاينة البطاقة' : 'Card Shadow Preview'}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {[
            { label: `X (${offsetX}px)`, min: -40, max: 40, val: offsetX, set: setOffsetX },
            { label: `Y (${offsetY}px)`, min: -40, max: 40, val: offsetY, set: setOffsetY },
            { label: `${isRtl ? 'التمويه' : 'Blur'} (${blur}px)`, min: 0, max: 80, val: blur, set: setBlur },
            { label: `${isRtl ? 'الانتشار' : 'Spread'} (${spread}px)`, min: -30, max: 30, val: spread, set: setSpread },
          ].map((s) => (
            <label key={s.label} className="space-y-1">
              <span className="block text-[var(--ydc-text-secondary)]">{s.label}</span>
              <input
                type="range"
                min={s.min}
                max={s.max}
                value={s.val}
                onChange={(e) => s.set(Number(e.target.value))}
                className="w-full"
              />
            </label>
          ))}
          <label className="space-y-1">
            <span className="block text-[var(--ydc-text-secondary)]">
              {isRtl ? `الشفافية (${opacity})` : `Opacity (${opacity})`}
            </span>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-10 rounded" />
              <span>{isRtl ? 'لون الظل' : 'Color'}</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={inset} onChange={(e) => setInset(e.target.checked)} />
              <span>{isRtl ? 'ظل داخلي' : 'Inset'}</span>
            </label>
          </div>
        </div>

        <ReadonlyOutputBox id="shadow-css-out" labelAr="قاعدة CSS" labelEn="Box Shadow CSS" value={rule} rows={2} />
      </div>
    </ToolShell>
  );
};

/* ── 3. CSS Unit Converter ──────────────────────────────────────────────── */

export const CssUnitsTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [px, setPx] = useState(24);
  const [rootPx, setRootPx] = useState(16);
  const [vw, setVw] = useState(1440);
  const [vh, setVh] = useState(900);

  const units = useMemo(() => convertCssUnits(px, rootPx, vw, vh), [px, rootPx, vw, vh]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setPx(24);
        setRootPx(16);
        setVw(1440);
        setVh(900);
      }}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Input id="unit-px" type="number" label={isRtl ? 'القيمة (px)' : 'Pixels (px)'} value={px} onChange={(e) => setPx(Number(e.target.value) || 0)} className="font-mono-tabular" />
          <Input id="unit-root" type="number" label={isRtl ? 'الخط الأساسي (px)' : 'Root Size (px)'} value={rootPx} onChange={(e) => setRootPx(Number(e.target.value) || 16)} className="font-mono-tabular" />
          <Input id="unit-vw" type="number" label={isRtl ? 'عرض الشاشة' : 'Viewport W'} value={vw} onChange={(e) => setVw(Number(e.target.value) || 1440)} className="font-mono-tabular" />
          <Input id="unit-vh" type="number" label={isRtl ? 'ارتفاع الشاشة' : 'Viewport H'} value={vh} onChange={(e) => setVh(Number(e.target.value) || 900)} className="font-mono-tabular" />
        </div>
        <MetricTileGrid
          items={[
            { label: 'rem', value: `${units.rem}rem` },
            { label: 'em', value: `${units.em}em` },
            { label: 'pt', value: `${units.pt}pt` },
            { label: 'vw', value: `${units.vw}vw` },
            { label: 'vh', value: `${units.vh}vh` },
            { label: '%', value: `${units.percent}%` },
          ]}
        />
      </div>
    </ToolShell>
  );
};

/* ── 4. Glassmorphism & Border Radius Studio ────────────────────────────── */

export const CssUiEffectsTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [blur, setBlur] = useState(18);
  const [bgAlpha, setBgAlpha] = useState(0.16);
  const [borderAlpha, setBorderAlpha] = useState(0.28);
  const [radius, setRadius] = useState(20);

  const css = useMemo(
    () =>
      buildGlassUiCss({
        blur,
        bgAlpha,
        borderAlpha,
        radiusTopLeft: radius,
        radiusTopRight: radius,
        radiusBottomRight: radius,
        radiusBottomLeft: radius,
      }),
    [blur, bgAlpha, borderAlpha, radius],
  );

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setBlur(20);
        setBgAlpha(0.18);
        setBorderAlpha(0.32);
        setRadius(22);
      }}
    >
      <div className="space-y-4">
        <div
          className="rounded-2xl p-8 flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, #12141e 0%, #2a3154 60%, #1d3557 100%)' }}
        >
          <div
            className="w-64 h-32 flex items-center justify-center text-white text-xs font-bold"
            style={{
              background: `rgba(140, 148, 255, ${bgAlpha})`,
              backdropFilter: `blur(${blur}px) saturate(150%)`,
              border: `1px solid rgba(255, 255, 255, ${borderAlpha})`,
              borderRadius: `${radius}px`,
            }}
          >
            {isRtl ? 'بطاقة زجاجية تفاعلية' : 'Frosted Glass Card'}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <label className="space-y-1">
            <span>{isRtl ? `الضبابية (${blur}px)` : `Blur (${blur}px)`}</span>
            <input type="range" min={0} max={36} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" />
          </label>
          <label className="space-y-1">
            <span>{isRtl ? `الشفافية (${bgAlpha})` : `Alpha (${bgAlpha})`}</span>
            <input type="range" min={0.04} max={0.5} step={0.02} value={bgAlpha} onChange={(e) => setBgAlpha(Number(e.target.value))} className="w-full" />
          </label>
          <label className="space-y-1">
            <span>{isRtl ? `حدود الزجاج (${borderAlpha})` : `Border (${borderAlpha})`}</span>
            <input type="range" min={0.05} max={0.6} step={0.02} value={borderAlpha} onChange={(e) => setBorderAlpha(Number(e.target.value))} className="w-full" />
          </label>
          <label className="space-y-1">
            <span>{isRtl ? `استدارة الحواف (${radius}px)` : `Radius (${radius}px)`}</span>
            <input type="range" min={0} max={48} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" />
          </label>
        </div>

        <ReadonlyOutputBox id="glass-css-out" labelAr="قواعد الزجاجية الجاهزة" labelEn="Generated Glass CSS" value={css} rows={5} />
      </div>
    </ToolShell>
  );
};

/* ── 5. Flexbox & CSS Grid Layout Studio ────────────────────────────────── */

export const CssLayoutStudioTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [mode, setMode] = useState<'grid' | 'flex'>('grid');
  const [columns, setColumns] = useState(3);
  const [gapPx, setGapPx] = useState(12);
  const [justify, setJustify] = useState('space-between');
  const [align, setAlign] = useState('center');

  const css = useMemo(
    () => buildLayoutCss({ mode, columns, gapPx, justify, align }),
    [mode, columns, gapPx, justify, align],
  );

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setMode('grid');
        setColumns(3);
        setGapPx(14);
        setAlign('center');
      }}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <SegmentedTabs<'grid' | 'flex'>
            ariaLabel={isRtl ? 'نظام التوزيع' : 'Layout system'}
            value={mode}
            onChange={setMode}
            options={[
              { id: 'grid', label: 'CSS Grid' },
              { id: 'flex', label: 'Flexbox' },
            ]}
          />
          {mode === 'grid' ? (
            <label className="inline-flex items-center gap-2 text-xs">
              <span>{isRtl ? `الأعمدة (${columns})` : `Columns (${columns})`}</span>
              <input type="range" min={1} max={5} value={columns} onChange={(e) => setColumns(Number(e.target.value))} />
            </label>
          ) : (
            <select
              value={justify}
              onChange={(e) => setJustify(e.target.value)}
              className="rounded-xl ydc-glass-control px-3 py-1.5 text-xs"
            >
              <option value="flex-start">flex-start</option>
              <option value="center">center</option>
              <option value="space-between">space-between</option>
              <option value="space-evenly">space-evenly</option>
            </select>
          )}
          <label className="inline-flex items-center gap-2 text-xs">
            <span>{isRtl ? `المسافة (${gapPx}px)` : `Gap (${gapPx}px)`}</span>
            <input type="range" min={4} max={32} step={2} value={gapPx} onChange={(e) => setGapPx(Number(e.target.value))} />
          </label>
          <CopyActionButton text={css} copyKey="layout-css" />
        </div>

        <div
          className="rounded-2xl border border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)] p-4"
          style={
            mode === 'grid'
              ? { display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gap: `${gapPx}px`, alignItems: align }
              : { display: 'flex', flexWrap: 'wrap', justifyContent: justify, alignItems: align, gap: `${gapPx}px` }
          }
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="min-w-[68px] h-14 rounded-xl bg-[var(--ydc-accent-soft)] border border-[var(--ydc-border-strong)] flex items-center justify-center text-xs font-bold font-mono-tabular text-[var(--ydc-accent-text)]"
            >
              {n}
            </div>
          ))}
        </div>

        <ReadonlyOutputBox id="layout-css-out" labelAr="قواعد التوزيع الجاهزة" labelEn="Layout CSS" value={css} rows={4} />
      </div>
    </ToolShell>
  );
};
