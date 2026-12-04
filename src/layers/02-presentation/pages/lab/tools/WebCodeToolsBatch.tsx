import React, { useMemo, useState } from 'react';
import {
  ErrorAlert,
  SegmentedTabs,
  Textarea,
} from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_CSS_CODE,
  SAMPLE_HTML_CODE,
  SAMPLE_HTML_ENTITIES,
  SAMPLE_JS_CODE,
  SAMPLE_WEB_SANDBOX,
  buildWebSandboxDocument,
  decodeHtmlEntities,
  encodeHtmlEntities,
  formatCssCode,
  formatHtmlCode,
  formatJsCode,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import { ReadonlyOutputBox, type LabToolProps } from './ToolWorkbenchPrimitives';

/* ── 1. HTML Entities Converter ─────────────────────────────────────────── */

export const HtmlEntitiesTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [input, setInput] = useState(SAMPLE_HTML_ENTITIES);
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');

  const output = useMemo(
    () => (mode === 'encode' ? encodeHtmlEntities(input) : decodeHtmlEntities(input)),
    [input, mode],
  );

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => setInput(SAMPLE_HTML_ENTITIES)}
    >
      <div className="space-y-4">
        <SegmentedTabs<'encode' | 'decode'>
          ariaLabel={isRtl ? 'وضع التحويل' : 'Conversion mode'}
          value={mode}
          onChange={setMode}
          options={[
            { id: 'encode', label: isRtl ? 'ترميز آمن للعرض' : 'Encode Entities' },
            { id: 'decode', label: isRtl ? 'فك الترميز للنص الأصلي' : 'Decode Entities' },
          ]}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="html-ent-in"
            label={isRtl ? 'النص المدخل' : 'Input Text'}
            rows={8}
            dir="ltr"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="html-ent-out"
            labelAr="النتيجة"
            labelEn="Converted Output"
            value={output}
            rows={8}
          />
        </div>
      </div>
    </ToolShell>
  );
};

/* ── 2. HTML Formatter ──────────────────────────────────────────────────── */

export const HtmlFormatterTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [html, setHtml] = useState(SAMPLE_HTML_CODE);
  const [mode, setMode] = useState<'pretty' | 'minify'>('pretty');
  const res = useMemo(() => formatHtmlCode(html, mode), [html, mode]);

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setHtml(SAMPLE_HTML_CODE)}>
      <div className="space-y-4">
        <SegmentedTabs<'pretty' | 'minify'>
          ariaLabel={isRtl ? 'وضع التنسيق' : 'HTML mode'}
          value={mode}
          onChange={setMode}
          options={[
            { id: 'pretty', label: isRtl ? 'تنسيق بمسافات مرتبة' : 'Prettify' },
            { id: 'minify', label: isRtl ? 'ضغط لسطر واحد' : 'Minify' },
          ]}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="html-fmt-in"
            label={isRtl ? 'شيفرة HTML' : 'HTML Input'}
            rows={10}
            dir="ltr"
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="html-fmt-out"
            labelAr="النتيجة المنسقة"
            labelEn="Formatted HTML"
            value={res.ok ? res.data : ''}
            rows={10}
          />
        </div>
        {!res.ok ? <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} /> : null}
      </div>
    </ToolShell>
  );
};

/* ── 3. CSS Formatter ───────────────────────────────────────────────────── */

export const CssFormatterTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [css, setCss] = useState(SAMPLE_CSS_CODE);
  const [mode, setMode] = useState<'pretty' | 'minify'>('pretty');
  const res = useMemo(() => formatCssCode(css, mode), [css, mode]);

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setCss(SAMPLE_CSS_CODE)}>
      <div className="space-y-4">
        <SegmentedTabs<'pretty' | 'minify'>
          ariaLabel={isRtl ? 'وضع التنسيق' : 'CSS mode'}
          value={mode}
          onChange={setMode}
          options={[
            { id: 'pretty', label: isRtl ? 'تنسيق مقروء' : 'Prettify' },
            { id: 'minify', label: isRtl ? 'تصغير الحجم' : 'Minify' },
          ]}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="css-fmt-in"
            label={isRtl ? 'أنماط CSS' : 'CSS Input'}
            rows={10}
            dir="ltr"
            value={css}
            onChange={(e) => setCss(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="css-fmt-out"
            labelAr="الأنماط المنسقة"
            labelEn="Formatted CSS"
            value={res.ok ? res.data : ''}
            rows={10}
          />
        </div>
        {!res.ok ? <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} /> : null}
      </div>
    </ToolShell>
  );
};

/* ── 4. JS Formatter ────────────────────────────────────────────────────── */

export const JsFormatterTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [js, setJs] = useState(SAMPLE_JS_CODE);
  const [mode, setMode] = useState<'pretty' | 'minify'>('pretty');
  const res = useMemo(() => formatJsCode(js, mode), [js, mode]);

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setJs(SAMPLE_JS_CODE)}>
      <div className="space-y-4">
        <SegmentedTabs<'pretty' | 'minify'>
          ariaLabel={isRtl ? 'وضع التنسيق' : 'JavaScript mode'}
          value={mode}
          onChange={setMode}
          options={[
            { id: 'pretty', label: isRtl ? 'تنسيق منظم' : 'Prettify' },
            { id: 'minify', label: isRtl ? 'تصغير مضغوط' : 'Minify' },
          ]}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="js-fmt-in"
            label={isRtl ? 'شيفرة JavaScript' : 'JavaScript Input'}
            rows={10}
            dir="ltr"
            value={js}
            onChange={(e) => setJs(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="js-fmt-out"
            labelAr="الشيفرة المنسقة"
            labelEn="Formatted JavaScript"
            value={res.ok ? res.data : ''}
            rows={10}
          />
        </div>
        {!res.ok ? <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} /> : null}
      </div>
    </ToolShell>
  );
};

/* ── 5. Web Playground (Sandboxed Preview) ──────────────────────────────── */

export const WebPlaygroundTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [html, setHtml] = useState<string>(SAMPLE_WEB_SANDBOX.html);
  const [css, setCss] = useState<string>(SAMPLE_WEB_SANDBOX.css);
  const [js, setJs] = useState<string>(SAMPLE_WEB_SANDBOX.js);

  const srcDoc = useMemo(() => buildWebSandboxDocument(html, css, js), [html, css, js]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setHtml(SAMPLE_WEB_SANDBOX.html);
        setCss(SAMPLE_WEB_SANDBOX.css);
        setJs(SAMPLE_WEB_SANDBOX.js);
      }}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <Textarea
            id="sandbox-html"
            label="HTML"
            rows={7}
            dir="ltr"
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <Textarea
            id="sandbox-css"
            label="CSS"
            rows={7}
            dir="ltr"
            value={css}
            onChange={(e) => setCss(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <Textarea
            id="sandbox-js"
            label="JavaScript"
            rows={7}
            dir="ltr"
            value={js}
            onChange={(e) => setJs(e.target.value)}
            className="font-mono-tabular text-xs"
          />
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-[var(--ydc-text-secondary)]">
            {isRtl ? 'المعاينة المعزولة الحية' : 'Live Sandboxed Preview'}
          </p>
          <iframe
            title={isRtl ? 'معاينة ساحة الويب' : 'Web Sandbox Output'}
            sandbox="allow-scripts"
            srcDoc={srcDoc}
            className="w-full h-64 rounded-xl border border-[var(--ydc-border-strong)] bg-[#12141e]"
          />
        </div>
      </div>
    </ToolShell>
  );
};
