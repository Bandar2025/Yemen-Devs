import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Button, ErrorAlert, Input, Textarea } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_QR_TEXT,
  SAMPLE_SEO_INPUT,
  SAMPLE_SVG_CODE,
  buildSamplePixelGrid,
  buildSeoBundle,
  extractPaletteFromRgba,
  formatByteSize,
  generateQrMatrix,
  optimizeSvgMarkup,
  pixelGridToSvg,
  qrMatrixToSvg,
  type QrEccLevel,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import {
  CopyActionButton,
  DownloadActionButton,
  MetricTileGrid,
  ReadonlyOutputBox,
  type LabToolProps,
} from './ToolWorkbenchPrimitives';

/* ── 1. SVG Viewer & Optimizer ──────────────────────────────────────────── */

export const SvgViewerTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [svgInput, setSvgInput] = useState(SAMPLE_SVG_CODE);
  const res = useMemo(() => optimizeSvgMarkup(svgInput), [svgInput]);

  const previewUrl = useMemo(() => {
    if (!res.ok) return null;
    const blob = new Blob([res.data.optimized], { type: 'image/svg+xml;charset=utf-8' });
    return URL.createObjectURL(blob);
  }, [res]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => setSvgInput(SAMPLE_SVG_CODE)}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <Textarea
            id="svg-in"
            label={isRtl ? 'شيفرة SVG' : 'SVG Markup'}
            rows={9}
            dir="ltr"
            value={svgInput}
            onChange={(e) => setSvgInput(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <div className="rounded-xl ydc-glass-control p-6 flex flex-col items-center justify-center min-h-[220px] gap-3">
            {previewUrl ? (
              <img src={previewUrl} alt="SVG Preview" className="max-h-40 max-w-full object-contain" />
            ) : (
              <p className="text-xs text-[var(--ydc-text-muted)]">
                {isRtl ? 'أدخل رسم SVG صالحاً للمعاينة' : 'Enter valid SVG to preview'}
              </p>
            )}
          </div>
        </div>

        {!res.ok ? (
          <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} />
        ) : (
          <div className="space-y-3">
            <MetricTileGrid
              items={[
                { label: isRtl ? 'الحجم الأصلي' : 'Original', value: formatByteSize(res.data.originalBytes) },
                { label: isRtl ? 'بعد التنظيف' : 'Optimized', value: formatByteSize(res.data.optimizedBytes) },
              ]}
            />
            <ReadonlyOutputBox
              id="svg-opt-out"
              labelAr="النسخة المنظفة الآمنة"
              labelEn="Sanitized SVG"
              value={res.data.optimized}
              rows={5}
              extraAction={<DownloadActionButton content={res.data.optimized} filename="graphic.svg" mimeType="image/svg+xml" />}
            />
          </div>
        )}
      </div>
    </ToolShell>
  );
};

/* ── 2. Smart Browser Image Compressor ──────────────────────────────────── */

function drawSampleGradientCanvas(): { dataUrl: string; size: number } {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 640, 360);
    grad.addColorStop(0, '#0b1020');
    grad.addColorStop(0.55, '#14b8a6');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 360);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Yemen Devs Image Lab', 150, 190);
  }
  const url = canvas.toDataURL('image/png');
  return { dataUrl: url, size: Math.round((url.length * 3) / 4) };
}

export const ImageCompressorTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [originalBytes, setOriginalBytes] = useState<number>(0);
  const [compressedUrl, setCompressedUrl] = useState<string>('');
  const [compressedBytes, setCompressedBytes] = useState<number>(0);
  const [quality, setQuality] = useState<number>(0.75);

  const recompress = (url: string, q: number) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0);
      const out = canvas.toDataURL('image/jpeg', q);
      setCompressedUrl(out);
      setCompressedBytes(Math.round((out.length * 3) / 4));
    };
    img.src = url;
  };

  const handleLoadSample = () => {
    const sample = drawSampleGradientCanvas();
    setSourceUrl(sample.dataUrl);
    setOriginalBytes(sample.size);
    recompress(sample.dataUrl, quality);
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setOriginalBytes(file.size);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSourceUrl(reader.result);
        recompress(reader.result, quality);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleFile(e.target.files?.[0])}
            className="text-xs text-[var(--ydc-text-secondary)]"
          />
          <label className="inline-flex items-center gap-2 text-xs">
            <span>{isRtl ? `الجودة (${Math.round(quality * 100)}%)` : `Quality (${Math.round(quality * 100)}%)`}</span>
            <input
              type="range"
              min={0.2}
              max={0.95}
              step={0.05}
              value={quality}
              onChange={(e) => {
                const nextQ = Number(e.target.value);
                setQuality(nextQ);
                if (sourceUrl) recompress(sourceUrl, nextQ);
              }}
            />
          </label>
        </div>

        {compressedUrl ? (
          <div className="space-y-4">
            <MetricTileGrid
              items={[
                { label: isRtl ? 'الحجم الأصلي' : 'Original Size', value: formatByteSize(originalBytes) },
                { label: isRtl ? 'بعد الضغط' : 'Compressed Size', value: formatByteSize(compressedBytes) },
                {
                  label: isRtl ? 'نسبة التوفير' : 'Saved',
                  value:
                    originalBytes > 0
                      ? `${Math.max(0, Math.round(((originalBytes - compressedBytes) / originalBytes) * 100))}%`
                      : '—',
                },
              ]}
            />
            <div className="rounded-xl ydc-glass-control p-4 flex flex-col items-center gap-3">
              <img src={compressedUrl} alt="Compressed preview" className="max-h-56 rounded-xl" />
              <a
                href={compressedUrl}
                download="compressed-yemendevs.jpg"
                className="text-xs font-bold text-[var(--ydc-accent-text)] hover:underline"
              >
                {isRtl ? 'تنزيل الصورة المضغوطة' : 'Download Compressed JPEG'}
              </a>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[var(--ydc-text-muted)]">
            {isRtl
              ? 'اختر صورة من جهازك أو اضغط "تجربة مثال جاهز" لبدء الضغط الفوري.'
              : 'Upload an image or click Try Sample to compress locally.'}
          </p>
        )}
      </div>
    </ToolShell>
  );
};

/* ── 3. Pure QR Code Generator ──────────────────────────────────────────── */

export const QrGeneratorTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [text, setText] = useState(SAMPLE_QR_TEXT);
  const [fg, setFg] = useState('#111322');
  const [bg, setBg] = useState('#ffffff');
  const [ecc, setEcc] = useState<QrEccLevel>('M');

  const qrRes = useMemo(() => generateQrMatrix(text, ecc), [text, ecc]);
  const svgString = useMemo(
    () => (qrRes.ok ? qrMatrixToSvg(qrRes.data.matrix, fg, bg) : ''),
    [qrRes, fg, bg],
  );

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setText(SAMPLE_QR_TEXT)}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
          <div className="space-y-4">
            <Input
              id="qr-text"
              label={isRtl ? 'الرابط أو النص' : 'URL or Text'}
              dir="ltr"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-2">
                <span>{isRtl ? 'لون الرمز' : 'Foreground'}</span>
                <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="h-8 w-10 rounded" />
              </label>
              <label className="inline-flex items-center gap-2">
                <span>{isRtl ? 'الخلفية' : 'Background'}</span>
                <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="h-8 w-10 rounded" />
              </label>
              <select
                value={ecc}
                onChange={(e) => setEcc(e.target.value as QrEccLevel)}
                className="rounded-xl ydc-glass-control px-3 py-1.5 text-xs"
              >
                <option value="L">ECC L (7%)</option>
                <option value="M">ECC M (15%)</option>
                <option value="Q">ECC Q (25%)</option>
                <option value="H">ECC H (30%)</option>
              </select>
            </div>
            {!qrRes.ok ? <ErrorAlert errors={[isRtl ? qrRes.errorAr : qrRes.errorEn]} /> : null}
          </div>

          <div className="rounded-2xl ydc-glass-control p-6 flex flex-col items-center justify-center gap-3">
            {qrRes.ok ? (
              <>
                <svg
                  viewBox={`0 0 ${qrRes.data.size + 6} ${qrRes.data.size + 6}`}
                  className="w-48 h-48 rounded-xl border border-[var(--ydc-border)]"
                  shapeRendering="crispEdges"
                >
                  <rect width={qrRes.data.size + 6} height={qrRes.data.size + 6} fill={bg} />
                  {qrRes.data.matrix.map((row, rIdx) =>
                    row.map((dark, cIdx) =>
                      dark ? (
                        <rect
                          key={`${rIdx}-${cIdx}`}
                          x={cIdx + 3}
                          y={rIdx + 3}
                          width={1}
                          height={1}
                          fill={fg}
                        />
                      ) : null,
                    ),
                  )}
                </svg>
                <DownloadActionButton
                  content={svgString}
                  filename="yemendevs-qr.svg"
                  mimeType="image/svg+xml"
                  labelAr="تنزيل رمز QR بصيغة SVG"
                  labelEn="Download QR SVG"
                />
              </>
            ) : null}
          </div>
        </div>
      </div>
    </ToolShell>
  );
};

/* ── 4. Image Base64 & Palette Extractor ────────────────────────────────── */

export const ImagePaletteTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [dataUrl, setDataUrl] = useState('');
  const [palette, setPalette] = useState<readonly string[]>([]);

  const processDataUrl = (url: string) => {
    setDataUrl(url);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(120, img.width);
      canvas.height = Math.min(120, img.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      setPalette(extractPaletteFromRgba(rgba, 6));
    };
    img.src = url;
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') processDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => processDataUrl(drawSampleGradientCanvas().dataUrl)}
    >
      <div className="space-y-4">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => handleFile(e.target.files?.[0])}
          className="text-xs text-[var(--ydc-text-secondary)]"
        />
        {palette.length > 0 ? (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[var(--ydc-text-secondary)]">
              {isRtl ? 'الألوان المستخرجة من الصورة:' : 'Extracted Dominant Palette:'}
            </p>
            <div className="flex flex-wrap gap-3">
              {palette.map((hex) => (
                <div key={hex} className="rounded-xl border border-[var(--ydc-border)] p-2 flex items-center gap-2 bg-[var(--ydc-surface-muted)]">
                  <span className="w-6 h-6 rounded-lg border border-black/10" style={{ backgroundColor: hex }} />
                  <span className="text-xs font-mono-tabular">{hex}</span>
                  <CopyActionButton text={hex} copyKey={hex} labelAr="نسخ" labelEn="Copy" />
                </div>
              ))}
            </div>
          </div>
        ) : null}
        {dataUrl ? (
          <ReadonlyOutputBox
            id="img-b64-out"
            labelAr="نص Data URI المضمّن"
            labelEn="Base64 Data URI"
            value={dataUrl}
            rows={4}
          />
        ) : null}
      </div>
    </ToolShell>
  );
};

/* ── 5. SEO & Open Graph Studio ─────────────────────────────────────────── */

export const SeoMetaStudioTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [title, setTitle] = useState(SAMPLE_SEO_INPUT.title);
  const [description, setDescription] = useState(SAMPLE_SEO_INPUT.description);
  const [url, setUrl] = useState(SAMPLE_SEO_INPUT.url);
  const [siteName, setSiteName] = useState(SAMPLE_SEO_INPUT.siteName);
  const [imageUrl, setImageUrl] = useState(SAMPLE_SEO_INPUT.imageUrl);

  const bundle = useMemo(
    () => buildSeoBundle({ title, description, url, siteName, imageUrl }),
    [title, description, url, siteName, imageUrl],
  );

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setTitle(SAMPLE_SEO_INPUT.title);
        setDescription(SAMPLE_SEO_INPUT.description);
        setUrl(SAMPLE_SEO_INPUT.url);
        setSiteName(SAMPLE_SEO_INPUT.siteName);
        setImageUrl(SAMPLE_SEO_INPUT.imageUrl);
      }}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input id="seo-title" label={isRtl ? 'عنوان الصفحة' : 'Page Title'} value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input id="seo-site" label={isRtl ? 'اسم الموقع' : 'Site Name'} value={siteName} onChange={(e) => setSiteName(e.target.value)} />
          <Input id="seo-url" label={isRtl ? 'رابط الصفحة' : 'Canonical URL'} dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} />
          <Input id="seo-img" label={isRtl ? 'صورة المشاركة' : 'OG Image URL'} dir="ltr" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
        </div>
        <Textarea id="seo-desc" label={isRtl ? 'الوصف المختصر لمحركات البحث' : 'Meta Description'} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />

        <div className="space-y-2">
          {bundle.auditFindings.map((f, i) => (
            <div key={i} className="flex items-center gap-2 text-xs">
              {f.passed ? (
                <CheckCircle2 className="w-4 h-4 text-[var(--ydc-success-text)] shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="w-4 h-4 text-[var(--ydc-warning-text)] shrink-0" aria-hidden="true" />
              )}
              <span className="text-[var(--ydc-text-secondary)]">{isRtl ? f.labelAr : f.labelEn}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ReadonlyOutputBox id="seo-meta-out" labelAr="وسوم Meta و Open Graph" labelEn="HTML Meta Tags" value={bundle.metaTags} rows={7} copyKey="seo-meta" />
          <ReadonlyOutputBox id="seo-ld-out" labelAr="البيانات المهيكلة (Schema)" labelEn="JSON-LD Schema" value={bundle.jsonLd} rows={7} copyKey="seo-ld" />
        </div>
      </div>
    </ToolShell>
  );
};

/* ── 6. Interactive Pixel Art Studio ────────────────────────────────────── */

export const PixelArtStudioTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [grid, setGrid] = useState<string[][]>(() => buildSamplePixelGrid(8));
  const [activeColor, setActiveColor] = useState('#14b8a6');
  const [erasing, setErasing] = useState(false);

  const svgOutput = useMemo(() => pixelGridToSvg(grid, 24), [grid]);

  const toggleCell = (r: number, c: number) => {
    setGrid((prev) =>
      prev.map((row, ri) =>
        ri === r ? row.map((cell, ci) => (ci === c ? (erasing ? '' : activeColor) : cell)) : row,
      ),
    );
  };

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => setGrid(buildSamplePixelGrid(8))}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-2">
            <span>{isRtl ? 'لون الفرشاة' : 'Brush Color'}</span>
            <input type="color" value={activeColor} onChange={(e) => { setActiveColor(e.target.value); setErasing(false); }} className="h-8 w-10 rounded" />
          </label>
          <Button variant={erasing ? 'primary' : 'secondary'} size="sm" onClick={() => setErasing((p) => !p)}>
            {isRtl ? (erasing ? 'وضع المسح مفعل' : 'ممحاة') : erasing ? 'Eraser On' : 'Eraser'}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setGrid(Array.from({ length: 8 }, () => Array<string>(8).fill('')))}>
            {isRtl ? 'تفريغ اللوحة' : 'Clear Grid'}
          </Button>
          <DownloadActionButton content={svgOutput} filename="pixel-sprite.svg" mimeType="image/svg+xml" />
        </div>

        <div className="inline-grid grid-cols-8 gap-1 p-3 rounded-2xl ydc-glass-control border border-[var(--ydc-border-strong)]">
          {grid.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                aria-label={`Cell ${r},${c}`}
                onClick={() => toggleCell(r, c)}
                className="w-8 h-8 rounded-md border border-[var(--ydc-border)] cursor-pointer transition-transform hover:scale-105"
                style={{ backgroundColor: cell || 'transparent' }}
              />
            )),
          )}
        </div>
      </div>
    </ToolShell>
  );
};
