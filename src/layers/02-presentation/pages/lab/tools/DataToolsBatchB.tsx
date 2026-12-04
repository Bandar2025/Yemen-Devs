import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import {
  Button,
  ErrorAlert,
  Input,
  SegmentedTabs,
  Textarea,
} from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_CITATION_INPUT,
  SAMPLE_CSV_INPUT,
  SAMPLE_DIFF_LEFT,
  SAMPLE_DIFF_RIGHT,
  SAMPLE_DUPLICATE_LINES,
  SAMPLE_SQL_FORMATTER,
  SAMPLE_SQL_PLAYGROUND,
  SAMPLE_SQL_TABLES,
  SAMPLE_WORD_COUNTER_TEXT,
  analyzeTextStats,
  cleanDuplicateLines,
  computeLineDiff,
  csvToSqlInserts,
  executeLocalSqlStatements,
  formatAcademicCitation,
  formatSqlQuery,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import {
  CopyActionButton,
  MetricTileGrid,
  ReadonlyOutputBox,
  type LabToolProps,
} from './ToolWorkbenchPrimitives';

/* ── 1. SQL Query Formatter ─────────────────────────────────────────────── */

export const SqlFormatterTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [sql, setSql] = useState(SAMPLE_SQL_FORMATTER);
  const [mode, setMode] = useState<'pretty' | 'minify'>('pretty');
  const res = useMemo(() => formatSqlQuery(sql, mode), [sql, mode]);

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setSql(SAMPLE_SQL_FORMATTER)}>
      <div className="space-y-4">
        <SegmentedTabs<'pretty' | 'minify'>
          ariaLabel={isRtl ? 'وضع التنسيق' : 'SQL format mode'}
          value={mode}
          onChange={setMode}
          options={[
            { id: 'pretty', label: isRtl ? 'تنسيق مقروء' : 'Prettify' },
            { id: 'minify', label: isRtl ? 'سطر واحد' : 'Minify' },
          ]}
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="sql-fmt-in"
            label={isRtl ? 'استعلام SQL' : 'SQL Input'}
            rows={9}
            dir="ltr"
            value={sql}
            onChange={(e) => setSql(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="sql-fmt-out"
            labelAr="الاستعلام المنسق"
            labelEn="Formatted SQL"
            value={res.ok ? res.data : ''}
            rows={9}
          />
        </div>
        {!res.ok ? <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} /> : null}
      </div>
    </ToolShell>
  );
};

/* ── 2. Interactive SQL Playground & CSV -> SQL ─────────────────────────── */

export const SqlPlaygroundTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [tab, setTab] = useState<'query' | 'csv2sql'>('query');
  const [queryText, setQueryText] = useState(SAMPLE_SQL_PLAYGROUND);
  const [csvSource, setCsvSource] = useState(SAMPLE_CSV_INPUT);
  const [tableName, setTableName] = useState('developers');
  const [executedSql, setExecutedSql] = useState(SAMPLE_SQL_PLAYGROUND);

  const execRes = useMemo(
    () => executeLocalSqlStatements(executedSql, SAMPLE_SQL_TABLES),
    [executedSql],
  );
  const insertsOut = useMemo(() => csvToSqlInserts(csvSource, tableName), [csvSource, tableName]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setQueryText(SAMPLE_SQL_PLAYGROUND);
        setExecutedSql(SAMPLE_SQL_PLAYGROUND);
        setCsvSource(SAMPLE_CSV_INPUT);
      }}
    >
      <div className="space-y-4">
        <SegmentedTabs<'query' | 'csv2sql'>
          ariaLabel={isRtl ? 'وضع مختبر SQL' : 'SQL lab mode'}
          value={tab}
          onChange={setTab}
          options={[
            { id: 'query', label: isRtl ? 'تنفيذ استعلام محلي' : 'Run SQL Query' },
            { id: 'csv2sql', label: isRtl ? 'تحويل جدول CSV إلى إدخالات' : 'CSV to SQL Inserts' },
          ]}
        />

        {tab === 'query' ? (
          <div className="space-y-4">
            <Textarea
              id="sql-play-in"
              label={isRtl ? 'الجدول المتاح: developers (id, name, city, stack, years)' : 'Available table: developers (id, name, city, stack, years)'}
              rows={4}
              dir="ltr"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              className="font-mono-tabular text-xs"
            />
            <Button variant="primary" size="sm" onClick={() => setExecutedSql(queryText)}>
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>{isRtl ? 'تنفيذ الاستعلام' : 'Run Query'}</span>
            </Button>

            {!execRes.ok ? (
              <ErrorAlert errors={[isRtl ? execRes.errorAr : execRes.errorEn]} />
            ) : (
              execRes.data.results.map((res, idx) => (
                <div key={idx} className="space-y-2">
                  <p className="text-xs font-semibold text-[var(--ydc-accent-text)]">
                    {isRtl ? res.infoAr : res.infoEn}
                  </p>
                  <div className="overflow-x-auto rounded-xl border border-[var(--ydc-border)]">
                    <table className="w-full text-xs text-start" dir="ltr">
                      <thead className="bg-[var(--ydc-surface-muted)]">
                        <tr>
                          {res.columns.map((c) => (
                            <th key={c} className="px-3 py-2 font-mono-tabular font-semibold text-[var(--ydc-text)]">
                              {c}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--ydc-border)]">
                        {res.rows.map((r, rIdx) => (
                          <tr key={rIdx}>
                            {res.columns.map((c) => (
                              <td key={c} className="px-3 py-2 font-mono-tabular text-[var(--ydc-text-secondary)]">
                                {String(r[c] ?? 'NULL')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <Input
              id="csv-sql-table"
              label={isRtl ? 'اسم الجدول الهدف' : 'Target Table Name'}
              dir="ltr"
              value={tableName}
              onChange={(e) => setTableName(e.target.value)}
              className="max-w-xs font-mono-tabular text-xs"
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Textarea
                id="csv-sql-in"
                label={isRtl ? 'جدول CSV' : 'CSV Input'}
                rows={8}
                dir="ltr"
                value={csvSource}
                onChange={(e) => setCsvSource(e.target.value)}
                className="font-mono-tabular text-xs"
              />
              <ReadonlyOutputBox
                id="csv-sql-out"
                labelAr="أوامر الإدخال الجاهزة"
                labelEn="Generated SQL Inserts"
                value={insertsOut}
                rows={8}
              />
            </div>
          </div>
        )}
      </div>
    </ToolShell>
  );
};

/* ── 3. Text Diff Checker ───────────────────────────────────────────────── */

export const TextDiffTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [leftText, setLeftText] = useState(SAMPLE_DIFF_LEFT);
  const [rightText, setRightText] = useState(SAMPLE_DIFF_RIGHT);

  const diff = useMemo(() => computeLineDiff(leftText, rightText), [leftText, rightText]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setLeftText(SAMPLE_DIFF_LEFT);
        setRightText(SAMPLE_DIFF_RIGHT);
      }}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="diff-left"
            label={isRtl ? 'النص الأصلي' : 'Original Text'}
            rows={7}
            dir="ltr"
            value={leftText}
            onChange={(e) => setLeftText(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <Textarea
            id="diff-right"
            label={isRtl ? 'النص المعدّل' : 'Modified Text'}
            rows={7}
            dir="ltr"
            value={rightText}
            onChange={(e) => setRightText(e.target.value)}
            className="font-mono-tabular text-xs"
          />
        </div>

        <MetricTileGrid
          items={[
            { label: isRtl ? 'أسطر مضافة' : 'Added Lines', value: `+${diff.added}` },
            { label: isRtl ? 'أسطر محذوفة' : 'Removed Lines', value: `-${diff.removed}` },
            { label: isRtl ? 'أسطر متطابقة' : 'Unchanged', value: diff.unchanged },
          ]}
        />

        <div className="rounded-xl border border-[var(--ydc-border)] overflow-hidden font-mono-tabular text-xs" dir="ltr">
          {diff.rows.map((row, idx) => (
            <div
              key={idx}
              className={`px-3 py-1.5 flex items-start gap-3 ${
                row.type === 'added'
                  ? 'bg-[var(--ydc-success-bg)] text-[var(--ydc-success-text)]'
                  : row.type === 'removed'
                    ? 'bg-[var(--ydc-error-bg)] text-[var(--ydc-error-text)]'
                    : 'text-[var(--ydc-text-secondary)]'
              }`}
            >
              <span className="w-4 shrink-0 font-bold">
                {row.type === 'added' ? '+' : row.type === 'removed' ? '−' : ' '}
              </span>
              <span className="whitespace-pre-wrap break-all">{row.text || ' '}</span>
            </div>
          ))}
        </div>
      </div>
    </ToolShell>
  );
};

/* ── 4. Word & Character Counter ────────────────────────────────────────── */

export const WordCounterTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [text, setText] = useState(SAMPLE_WORD_COUNTER_TEXT);
  const stats = useMemo(() => analyzeTextStats(text), [text]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => setText(SAMPLE_WORD_COUNTER_TEXT)}
    >
      <div className="space-y-4">
        <Textarea
          id="word-counter-input"
          label={isRtl ? 'النص المراد قياسه' : 'Text to Measure'}
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <MetricTileGrid
          items={[
            { label: isRtl ? 'الكلمات' : 'Words', value: stats.words },
            { label: isRtl ? 'الأحرف (الكل)' : 'Characters', value: stats.characters },
            { label: isRtl ? 'الأحرف دون مسافات' : 'No Spaces', value: stats.charactersNoSpaces },
            { label: isRtl ? 'الأسطر' : 'Lines', value: stats.lines },
            { label: isRtl ? 'الفقرات' : 'Paragraphs', value: stats.paragraphs },
            {
              label: isRtl ? 'زمن القراءة التقديري' : 'Est. Read Time',
              value: isRtl ? `${stats.readingMinutes} د` : `${stats.readingMinutes} min`,
            },
          ]}
        />
      </div>
    </ToolShell>
  );
};

/* ── 5. Duplicate Lines Cleaner ─────────────────────────────────────────── */

export const DuplicateLinesTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [raw, setRaw] = useState(SAMPLE_DUPLICATE_LINES);
  const [sortMode, setSortMode] = useState<'none' | 'asc' | 'desc'>('asc');
  const [trimLines, setTrimLines] = useState(true);
  const [removeEmpty, setRemoveEmpty] = useState(true);

  const res = useMemo(
    () =>
      cleanDuplicateLines(raw, {
        trimLines,
        removeEmpty,
        sortMode,
        caseSensitive: false,
      }),
    [raw, trimLines, removeEmpty, sortMode],
  );

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => setRaw(SAMPLE_DUPLICATE_LINES)}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedTabs<'none' | 'asc' | 'desc'>
            ariaLabel={isRtl ? 'الترتيب' : 'Sort order'}
            value={sortMode}
            onChange={setSortMode}
            options={[
              { id: 'none', label: isRtl ? 'دون فرز' : 'Original' },
              { id: 'asc', label: isRtl ? 'أبجدي تصاعدي' : 'Sort A-Z' },
              { id: 'desc', label: isRtl ? 'أبجدي تنازلي' : 'Sort Z-A' },
            ]}
          />
          <label className="inline-flex items-center gap-2 text-xs text-[var(--ydc-text-secondary)] cursor-pointer">
            <input type="checkbox" checked={trimLines} onChange={(e) => setTrimLines(e.target.checked)} />
            <span>{isRtl ? 'حذف المسافات الزائدة' : 'Trim spaces'}</span>
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--ydc-text-secondary)] cursor-pointer">
            <input type="checkbox" checked={removeEmpty} onChange={(e) => setRemoveEmpty(e.target.checked)} />
            <span>{isRtl ? 'إزالة الأسطر الفارغة' : 'Drop empty lines'}</span>
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="dup-lines-in"
            label={isRtl ? 'القائمة الأصلية' : 'Original List'}
            rows={9}
            dir="ltr"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="dup-lines-out"
            labelAr="القائمة المنظفة"
            labelEn="Deduplicated List"
            value={res.output}
            rows={9}
          />
        </div>

        <p className="text-xs text-[var(--ydc-text-muted)] tabular-nums-data">
          {isRtl
            ? `الأصل: ${res.originalCount} · الفريدة: ${res.uniqueCount} · المحذوفة: ${res.removedCount}`
            : `Original: ${res.originalCount} · Unique: ${res.uniqueCount} · Removed: ${res.removedCount}`}
        </p>
      </div>
    </ToolShell>
  );
};

/* ── 6. Academic Citations Formatter ────────────────────────────────────── */

export const AcademicCitationsTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [author, setAuthor] = useState(SAMPLE_CITATION_INPUT.author);
  const [title, setTitle] = useState(SAMPLE_CITATION_INPUT.title);
  const [venue, setVenue] = useState(SAMPLE_CITATION_INPUT.venue);
  const [year, setYear] = useState(SAMPLE_CITATION_INPUT.year);
  const [url, setUrl] = useState(SAMPLE_CITATION_INPUT.url ?? '');

  const citations = useMemo(
    () => formatAcademicCitation({ author, title, venue, year, url }),
    [author, title, venue, year, url],
  );

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setAuthor(SAMPLE_CITATION_INPUT.author);
        setTitle(SAMPLE_CITATION_INPUT.title);
        setVenue(SAMPLE_CITATION_INPUT.venue);
        setYear(SAMPLE_CITATION_INPUT.year);
        setUrl(SAMPLE_CITATION_INPUT.url ?? '');
      }}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input id="cite-author" label={isRtl ? 'المؤلف' : 'Author'} value={author} onChange={(e) => setAuthor(e.target.value)} />
          <Input id="cite-year" label={isRtl ? 'سنة النشر' : 'Year'} value={year} onChange={(e) => setYear(e.target.value)} />
          <Input id="cite-title" label={isRtl ? 'عنوان البحث أو المقال' : 'Paper Title'} value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input id="cite-venue" label={isRtl ? 'المجلة أو المؤتمر' : 'Journal / Venue'} value={venue} onChange={(e) => setVenue(e.target.value)} />
        </div>
        <Input id="cite-url" label={isRtl ? 'الرابط (اختياري)' : 'URL (Optional)'} dir="ltr" value={url} onChange={(e) => setUrl(e.target.value)} />

        <div className="space-y-3">
          {[
            { key: 'ieee', title: 'IEEE', text: citations.ieee },
            { key: 'apa', title: 'APA', text: citations.apa },
            { key: 'bibtex', title: 'BibTeX', text: citations.bibtex },
          ].map((item) => (
            <div key={item.key} className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--ydc-accent-text)]">{item.title}</span>
                <CopyActionButton text={item.text} copyKey={item.key} />
              </div>
              <pre className="text-xs font-mono-tabular text-[var(--ydc-text)] whitespace-pre-wrap break-words" dir="ltr">
                {item.text}
              </pre>
            </div>
          ))}
        </div>
      </div>
    </ToolShell>
  );
};
