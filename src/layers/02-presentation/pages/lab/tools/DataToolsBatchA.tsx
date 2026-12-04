import React, { useMemo, useState } from 'react';
import {
  Button,
  ErrorAlert,
  Input,
  SegmentedTabs,
  Textarea,
} from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_CSV_INPUT,
  SAMPLE_EXTRACTOR_TEXT,
  SAMPLE_JSON_FOR_CSV,
  SAMPLE_JSON_TO_TS,
  SAMPLE_JSON_TREE_A,
  SAMPLE_JSON_TREE_B,
  SAMPLE_JSON_YAML_XML,
  SAMPLE_XML_INPUT,
  analyzeJsonTreeAndSchema,
  compareJsonDocuments,
  convertJsonToCsv,
  convertJsonToTypeScript,
  convertJsonToYamlAndXml,
  convertNumberBases,
  extractUrlsAndEmails,
  formatXmlCode,
  generateFakeDataset,
  parseCsvToJson,
  type JsonTreeNode,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import {
  CopyActionButton,
  DownloadActionButton,
  MetricTileGrid,
  ReadonlyOutputBox,
  type LabToolProps,
} from './ToolWorkbenchPrimitives';

/* ── 1. JSON Tree, Schema & Structural Diff ─────────────────────────────── */

const TreeNodeItem: React.FC<{ readonly node: JsonTreeNode; readonly depth?: number }> = ({
  node,
  depth = 0,
}) => {
  const [open, setOpen] = useState(depth < 2);
  const hasChildren = node.children.length > 0;
  return (
    <div className="text-xs font-mono-tabular">
      <div
        className="flex items-center gap-2 py-1 px-2 rounded-lg hover:bg-[var(--ydc-surface-muted)]"
        style={{ paddingInlineStart: `${depth * 14 + 8}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setOpen((p) => !p)}
            className="w-5 h-5 rounded border border-[var(--ydc-border)] text-[10px] flex items-center justify-center cursor-pointer"
          >
            {open ? '−' : '+'}
          </button>
        ) : (
          <span className="w-5 text-center text-[var(--ydc-text-muted)]">·</span>
        )}
        <span className="font-semibold text-[var(--ydc-accent-text)]">{node.key}:</span>
        <span className="text-[var(--ydc-text-secondary)] truncate">{node.preview}</span>
        <span className="text-[10px] text-[var(--ydc-text-muted)] ms-auto">{node.valueType}</span>
      </div>
      {hasChildren && open
        ? node.children.map((child) => (
            <TreeNodeItem key={child.path} node={child} depth={depth + 1} />
          ))
        : null}
    </div>
  );
};

export const JsonSchemaTreeTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [mode, setMode] = useState<'tree' | 'schema' | 'diff'>('tree');
  const [rawA, setRawA] = useState(SAMPLE_JSON_TREE_A);
  const [rawB, setRawB] = useState(SAMPLE_JSON_TREE_B);

  const parsed = useMemo(() => analyzeJsonTreeAndSchema(rawA), [rawA]);
  const diffRes = useMemo(() => compareJsonDocuments(rawA, rawB), [rawA, rawB]);

  const handleLoadSample = () => {
    setRawA(SAMPLE_JSON_TREE_A);
    setRawB(SAMPLE_JSON_TREE_B);
  };

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={handleLoadSample}>
      <div className="space-y-4">
        <SegmentedTabs<'tree' | 'schema' | 'diff'>
          ariaLabel={isRtl ? 'وضع الاستكشاف' : 'Explorer mode'}
          value={mode}
          onChange={setMode}
          options={[
            { id: 'tree', label: isRtl ? 'شجرة البيانات' : 'Tree Explorer' },
            { id: 'schema', label: isRtl ? 'مولد المخطط' : 'JSON Schema' },
            { id: 'diff', label: isRtl ? 'مقارنة نسختين' : 'Structural Diff' },
          ]}
        />

        {mode === 'diff' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Textarea
                id="json-diff-a"
                label={isRtl ? 'النسخة الأولى' : 'Document A'}
                rows={8}
                dir="ltr"
                value={rawA}
                onChange={(e) => setRawA(e.target.value)}
                className="font-mono-tabular text-xs"
              />
              <Textarea
                id="json-diff-b"
                label={isRtl ? 'النسخة الثانية' : 'Document B'}
                rows={8}
                dir="ltr"
                value={rawB}
                onChange={(e) => setRawB(e.target.value)}
                className="font-mono-tabular text-xs"
              />
            </div>

            {!diffRes.ok ? (
              <ErrorAlert errors={[isRtl ? diffRes.errorAr : diffRes.errorEn]} />
            ) : diffRes.data.length === 0 ? (
              <p className="text-xs text-[var(--ydc-success-text)]">
                {isRtl ? 'الوثيقتان متطابقتان تماماً.' : 'Both JSON documents are identical.'}
              </p>
            ) : (
              <div className="rounded-xl border border-[var(--ydc-border)] divide-y divide-[var(--ydc-border)] overflow-hidden" dir="ltr">
                {diffRes.data.map((d) => (
                  <div key={d.path} className="p-3 text-xs font-mono-tabular flex flex-wrap items-center justify-between gap-2 bg-[var(--ydc-surface-muted)]/60">
                    <span className="font-semibold text-[var(--ydc-text)]">{d.path}</span>
                    <span
                      className={
                        d.status === 'added'
                          ? 'text-[var(--ydc-success-text)]'
                          : d.status === 'removed'
                            ? 'text-[var(--ydc-error-text)]'
                            : 'text-[var(--ydc-accent-text)]'
                      }
                    >
                      {d.status === 'added'
                        ? `+ ${d.after}`
                        : d.status === 'removed'
                          ? `- ${d.before}`
                          : `${d.before} -> ${d.after}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Textarea
              id="json-tree-input"
              label={isRtl ? 'بيانات JSON' : 'JSON Input'}
              rows={10}
              dir="ltr"
              value={rawA}
              onChange={(e) => setRawA(e.target.value)}
              className="font-mono-tabular text-xs"
            />
            {!parsed.ok ? (
              <div className="pt-6">
                <ErrorAlert errors={[isRtl ? parsed.errorAr : parsed.errorEn]} />
              </div>
            ) : mode === 'schema' ? (
              <ReadonlyOutputBox
                id="json-schema-out"
                labelAr="مخطط التحقق المولد"
                labelEn="Generated JSON Schema"
                value={parsed.data.schemaJson}
                rows={10}
              />
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[var(--ydc-text-secondary)] text-start">
                  {isRtl ? 'العرض الشجري التفاعلي' : 'Interactive Node Tree'}
                </span>
                <div
                  dir="ltr"
                  className="rounded-xl ydc-glass-control p-2.5 max-h-[260px] overflow-y-auto"
                >
                  <TreeNodeItem node={parsed.data.tree} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </ToolShell>
  );
};

/* ── 2. JSON to YAML / XML ──────────────────────────────────────────────── */

export const JsonYamlXmlTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [input, setInput] = useState(SAMPLE_JSON_YAML_XML);
  const [target, setTarget] = useState<'yaml' | 'xml'>('yaml');

  const res = useMemo(() => convertJsonToYamlAndXml(input, target), [input, target]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => setInput(SAMPLE_JSON_YAML_XML)}
    >
      <div className="space-y-4">
        <SegmentedTabs<'yaml' | 'xml'>
          ariaLabel={isRtl ? 'صيغة الإخراج' : 'Output format'}
          value={target}
          onChange={setTarget}
          options={[
            { id: 'yaml', label: 'YAML' },
            { id: 'xml', label: 'XML' },
          ]}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="yaml-xml-input"
            label={isRtl ? 'بيانات JSON' : 'JSON Input'}
            rows={10}
            dir="ltr"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="yaml-xml-output"
            labelAr={target === 'yaml' ? 'مخرجات YAML' : 'مخرجات XML'}
            labelEn={target === 'yaml' ? 'YAML Output' : 'XML Output'}
            value={res.ok ? res.data : ''}
            extraAction={
              res.ok ? (
                <DownloadActionButton
                  content={res.data}
                  filename={target === 'yaml' ? 'config.yaml' : 'data.xml'}
                />
              ) : null
            }
          />
        </div>
        {!res.ok ? <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} /> : null}
      </div>
    </ToolShell>
  );
};

/* ── 3. JSON to TypeScript ──────────────────────────────────────────────── */

export const JsonToTsTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [input, setInput] = useState(SAMPLE_JSON_TO_TS);
  const [rootName, setRootName] = useState('DeveloperProfile');

  const res = useMemo(() => convertJsonToTypeScript(input, rootName), [input, rootName]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setInput(SAMPLE_JSON_TO_TS);
        setRootName('DeveloperProfile');
      }}
    >
      <div className="space-y-4">
        <Input
          id="ts-root-name"
          label={isRtl ? 'اسم الواجهة الرئيسية' : 'Root Interface Name'}
          dir="ltr"
          value={rootName}
          onChange={(e) => setRootName(e.target.value)}
          className="max-w-xs font-mono-tabular text-xs"
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="json-ts-in"
            label={isRtl ? 'عينة JSON' : 'JSON Sample'}
            rows={10}
            dir="ltr"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="json-ts-out"
            labelAr="واجهات TypeScript"
            labelEn="TypeScript Interfaces"
            value={res.ok ? res.data : ''}
          />
        </div>
        {!res.ok ? <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} /> : null}
      </div>
    </ToolShell>
  );
};

/* ── 4. CSV to JSON ─────────────────────────────────────────────────────── */

export const CsvToJsonTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [csv, setCsv] = useState(SAMPLE_CSV_INPUT);
  const [delimiter, setDelimiter] = useState<',' | ';' | '\t'>(',');

  const res = useMemo(() => parseCsvToJson(csv, delimiter), [csv, delimiter]);

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setCsv(SAMPLE_CSV_INPUT)}>
      <div className="space-y-4">
        <SegmentedTabs<',' | ';' | '\t'>
          ariaLabel={isRtl ? 'نوع الفاصل' : 'Delimiter'}
          value={delimiter}
          onChange={setDelimiter}
          options={[
            { id: ',', label: isRtl ? 'فاصلة (,)' : 'Comma (,)' },
            { id: ';', label: isRtl ? 'فاصلة منقوطة (;)' : 'Semicolon (;)' },
            { id: '\t', label: isRtl ? 'جدولة (Tab)' : 'Tab' },
          ]}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="csv-to-json-in"
            label={isRtl ? 'بيانات CSV' : 'CSV Rows'}
            rows={10}
            dir="ltr"
            value={csv}
            onChange={(e) => setCsv(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="csv-to-json-out"
            labelAr="مصفوفة JSON الناتجة"
            labelEn="JSON Output"
            value={res.ok ? res.data.json : ''}
            extraAction={
              res.ok ? <DownloadActionButton content={res.data.json} filename="table.json" /> : null
            }
          />
        </div>
        {res.ok ? (
          <p className="text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
            {isRtl
              ? `${res.data.rowCount} صفوف · ${res.data.columns.length} أعمدة`
              : `${res.data.rowCount} rows · ${res.data.columns.length} columns`}
          </p>
        ) : (
          <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} />
        )}
      </div>
    </ToolShell>
  );
};

/* ── 5. JSON to CSV ─────────────────────────────────────────────────────── */

export const JsonToCsvTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [jsonInput, setJsonInput] = useState(SAMPLE_JSON_FOR_CSV);
  const res = useMemo(() => convertJsonToCsv(jsonInput, ','), [jsonInput]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => setJsonInput(SAMPLE_JSON_FOR_CSV)}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="json-csv-in"
            label={isRtl ? 'مصفوفة JSON' : 'JSON Array'}
            rows={10}
            dir="ltr"
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="json-csv-out"
            labelAr="ملف الجدول CSV"
            labelEn="CSV Output"
            value={res.ok ? res.data.csv : ''}
            extraAction={
              res.ok ? (
                <DownloadActionButton
                  content={res.data.csv}
                  filename="export.csv"
                  mimeType="text/csv;charset=utf-8"
                />
              ) : null
            }
          />
        </div>
        {!res.ok ? <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} /> : null}
      </div>
    </ToolShell>
  );
};

/* ── 6. XML Formatter ───────────────────────────────────────────────────── */

export const XmlFormatterTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [xml, setXml] = useState(SAMPLE_XML_INPUT);
  const [mode, setMode] = useState<'pretty' | 'minify'>('pretty');

  const res = useMemo(() => formatXmlCode(xml, mode), [xml, mode]);

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setXml(SAMPLE_XML_INPUT)}>
      <div className="space-y-4">
        <SegmentedTabs<'pretty' | 'minify'>
          ariaLabel={isRtl ? 'وضع التنسيق' : 'Format mode'}
          value={mode}
          onChange={setMode}
          options={[
            { id: 'pretty', label: isRtl ? 'تنسيق مرتب' : 'Prettify' },
            { id: 'minify', label: isRtl ? 'ضغط لسطر واحد' : 'Minify' },
          ]}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="xml-fmt-in"
            label={isRtl ? 'مستند XML' : 'XML Input'}
            rows={10}
            dir="ltr"
            value={xml}
            onChange={(e) => setXml(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="xml-fmt-out"
            labelAr="النتيجة المرتبة"
            labelEn="Formatted XML"
            value={res.ok ? res.data.output : ''}
          />
        </div>
        {res.ok ? (
          <p className="text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
            {isRtl ? `عدد الوسوم: ${res.data.tagCount}` : `Tag count: ${res.data.tagCount}`}
          </p>
        ) : (
          <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} />
        )}
      </div>
    </ToolShell>
  );
};

/* ── 7. Data Generators, Number Base & Extractors ───────────────────────── */

export const DataGeneratorsTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [subTab, setSubTab] = useState<'fake' | 'bases' | 'extract'>('fake');
  const [recordCount, setRecordCount] = useState(5);
  const [baseNum, setBaseNum] = useState('2026');
  const [fromBase, setFromBase] = useState<2 | 8 | 10 | 16>(10);
  const [extractText, setExtractText] = useState(SAMPLE_EXTRACTOR_TEXT);

  const fakeRows = useMemo(() => generateFakeDataset(recordCount), [recordCount]);
  const fakeJson = useMemo(() => JSON.stringify(fakeRows, null, 2), [fakeRows]);
  const baseRes = useMemo(() => convertNumberBases(baseNum, fromBase), [baseNum, fromBase]);
  const extracted = useMemo(() => extractUrlsAndEmails(extractText), [extractText]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setRecordCount(6);
        setBaseNum('255');
        setFromBase(10);
        setExtractText(SAMPLE_EXTRACTOR_TEXT);
      }}
    >
      <div className="space-y-4">
        <SegmentedTabs<'fake' | 'bases' | 'extract'>
          ariaLabel={isRtl ? 'أقسام الأداة' : 'Generator section'}
          value={subTab}
          onChange={setSubTab}
          options={[
            { id: 'fake', label: isRtl ? 'بيانات مستخدمين للاختبار' : 'Sample Records' },
            { id: 'bases', label: isRtl ? 'محول الأنظمة العددية' : 'Number Bases' },
            { id: 'extract', label: isRtl ? 'استخراج الروابط والبريد' : 'Extractors & Slug' },
          ]}
        />

        {subTab === 'fake' ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <label htmlFor="fake-count" className="text-xs font-semibold text-[var(--ydc-text-secondary)]">
                {isRtl ? 'عدد السجلات:' : 'Record count:'}
              </label>
              <Input
                id="fake-count"
                type="number"
                min={1}
                max={25}
                value={recordCount}
                onChange={(e) => setRecordCount(Number(e.target.value) || 5)}
                className="w-24 font-mono-tabular text-xs"
              />
              <CopyActionButton text={fakeJson} copyKey="fake-json" />
            </div>
            <ReadonlyOutputBox
              id="fake-json-out"
              labelAr="بيانات JSON الجاهزة للاختبار"
              labelEn="Generated Mock JSON"
              value={fakeJson}
              rows={9}
            />
          </div>
        ) : null}

        {subTab === 'bases' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <Input
                id="base-val"
                label={isRtl ? 'الرقم' : 'Value'}
                dir="ltr"
                value={baseNum}
                onChange={(e) => setBaseNum(e.target.value)}
                className="w-48 font-mono-tabular"
              />
              <div className="flex gap-1.5">
                {([10, 2, 8, 16] as const).map((b) => (
                  <Button
                    key={b}
                    size="sm"
                    variant={fromBase === b ? 'primary' : 'secondary'}
                    onClick={() => setFromBase(b)}
                  >
                    Base {b}
                  </Button>
                ))}
              </div>
            </div>
            {baseRes.ok ? (
              <MetricTileGrid
                items={[
                  { label: isRtl ? 'عشري (Decimal)' : 'Decimal (10)', value: baseRes.data.decimal },
                  { label: isRtl ? 'ثنائي (Binary)' : 'Binary (2)', value: baseRes.data.binary },
                  { label: isRtl ? 'ثماني (Octal)' : 'Octal (8)', value: baseRes.data.octal },
                  { label: isRtl ? 'ست عشري (Hex)' : 'Hexadecimal (16)', value: baseRes.data.hex },
                ]}
              />
            ) : (
              <ErrorAlert errors={[isRtl ? baseRes.errorAr : baseRes.errorEn]} />
            )}
          </div>
        ) : null}

        {subTab === 'extract' ? (
          <div className="space-y-4">
            <Textarea
              id="extract-src"
              label={isRtl ? 'النص المصدر' : 'Source Text'}
              rows={4}
              value={extractText}
              onChange={(e) => setExtractText(e.target.value)}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3.5 space-y-2">
                <p className="font-bold text-[var(--ydc-text)]">
                  {isRtl ? `الروابط المستخرجة (${extracted.urls.length})` : `Extracted URLs (${extracted.urls.length})`}
                </p>
                {extracted.urls.map((u) => (
                  <p key={u} className="font-mono-tabular text-[var(--ydc-accent-text)] truncate" dir="ltr">
                    {u}
                  </p>
                ))}
              </div>
              <div className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3.5 space-y-2">
                <p className="font-bold text-[var(--ydc-text)]">
                  {isRtl ? `عناوين البريد (${extracted.emails.length})` : `Extracted Emails (${extracted.emails.length})`}
                </p>
                {extracted.emails.map((em) => (
                  <p key={em} className="font-mono-tabular text-[var(--ydc-text-secondary)] truncate" dir="ltr">
                    {em}
                  </p>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};
