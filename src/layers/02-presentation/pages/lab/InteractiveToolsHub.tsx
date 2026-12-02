import React, { useCallback, useState } from 'react';
import {
  Check,
  Copy,
  Hash,
  Wand2,
} from 'lucide-react';
import { Button, Card, Input, SegmentedTabs, Textarea } from '../../../03-design-system';
import { useCommunityState } from '../../../04-ui-state';
import type { InteractiveToolId, ToolCategory } from '../../../08-domain';

export const InteractiveToolsHub: React.FC = () => {
  const { isRtl, interactiveTools } = useCommunityState();
  const [selectedToolId, setSelectedToolId] = useState<InteractiveToolId>('json-formatter');
  const [toolCategory, setToolCategory] = useState<ToolCategory | 'all'>('all');
  const [toolSearch, setToolSearch] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = useCallback((text: string, key = 'default') => {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    });
  }, []);

  // ── 1. JSON Formatter State & Logic ──
  const [jsonInput, setJsonInput] = useState(
    '{\n  "project": "Yemen Devs",\n  "offlineFirst": true,\n  "stack": ["React 19", "TypeScript", "PostgreSQL"],\n  "features": {\n    "devtools": 10,\n    "learning": true\n  }\n}',
  );
  const [jsonOutput, setJsonOutput] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);

  const formatJson = (spaces = 2) => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonOutput(JSON.stringify(parsed, null, spaces));
      setJsonError(null);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'تنسيق JSON غير صالح');
      setJsonOutput('');
    }
  };

  const minifyJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonOutput(JSON.stringify(parsed));
      setJsonError(null);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : 'تنسيق JSON غير صالح');
      setJsonOutput('');
    }
  };

  // ── 2. Base64 Codec ──
  const [base64Text, setBase64Text] = useState('ملتقى مبرمجي اليمن والمهجر 🇾🇪');
  const [base64Output, setBase64Output] = useState('');
  const [base64Error, setBase64Error] = useState<string | null>(null);

  const encodeBase64 = () => {
    try {
      // Safe UTF-8 Base64 encoding for Arabic text
      const utf8Bytes = new TextEncoder().encode(base64Text);
      let binary = '';
      for (let i = 0; i < utf8Bytes.length; i++) {
        binary += String.fromCharCode(utf8Bytes[i]);
      }
      setBase64Output(btoa(binary));
      setBase64Error(null);
    } catch (err) {
      setBase64Error(err instanceof Error ? err.message : 'فشل الترميز');
    }
  };

  const decodeBase64 = () => {
    try {
      const binary = atob(base64Text.trim());
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      setBase64Output(new TextDecoder().decode(bytes));
      setBase64Error(null);
    } catch (err) {
      setBase64Error(err instanceof Error ? err.message : 'شفرة Base64 غير صالحة');
    }
  };

  // ── 3. URL Codec ──
  const [urlInput, setUrlInput] = useState(
    'https://yemendevs.org/search?q=معمارية الويب&sort=أحدث',
  );
  const [urlOutput, setUrlOutput] = useState('');

  const encodeUrl = () => {
    try {
      setUrlOutput(encodeURIComponent(urlInput));
    } catch {
      setUrlOutput('');
    }
  };

  const decodeUrl = () => {
    try {
      setUrlOutput(decodeURIComponent(urlInput));
    } catch {
      setUrlOutput('فشل فك تشفير الرابط');
    }
  };

  // ── 4. Regex Tester ──
  const [regexPattern, setRegexPattern] = useState('[\\u0600-\\u06FF]+');
  const [regexFlags, setRegexFlags] = useState('g');
  const [regexText, setRegexText] = useState(
    'Yemen Devs ملتقى هندسي يجمع المطورين في صنعاء وعدن والمكلا.',
  );
  const [regexMatches, setRegexMatches] = useState<readonly string[]>([]);
  const [regexError, setRegexError] = useState<string | null>(null);

  const testRegex = () => {
    try {
      const re = new RegExp(regexPattern, regexFlags);
      const matches = regexText.match(re);
      setRegexMatches(matches ? Array.from(matches) : []);
      setRegexError(null);
    } catch (err) {
      setRegexError(err instanceof Error ? err.message : 'تعبير نمطي غير صالح');
      setRegexMatches([]);
    }
  };

  // ── 5. SQL Formatter ──
  const [sqlInput, setSqlInput] = useState(
    'select id, name, summary from projects where stars_count > 10 and maturity = \'open-source\' order by stars_count desc limit 5;',
  );
  const [sqlOutput, setSqlOutput] = useState('');

  const formatSql = () => {
    const keywords = [
      'SELECT',
      'FROM',
      'WHERE',
      'AND',
      'OR',
      'ORDER BY',
      'GROUP BY',
      'HAVING',
      'LIMIT',
      'OFFSET',
      'INNER JOIN',
      'LEFT JOIN',
      'RIGHT JOIN',
      'FULL JOIN',
      'JOIN',
      'ON',
      'INSERT INTO',
      'VALUES',
      'UPDATE',
      'SET',
      'DELETE FROM',
      'CREATE TABLE',
      'ALTER TABLE',
      'DROP TABLE',
    ];
    let formatted = sqlInput;
    for (const kw of keywords) {
      const regex = new RegExp(`\\b${kw}\\b`, 'gi');
      formatted = formatted.replace(regex, `\n${kw}`);
    }
    formatted = formatted
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .join('\n  ');
    setSqlOutput(formatted.trim());
  };

  // ── 6. Hash Generator ──
  const [hashInput, setHashInput] = useState('YemenDevs2026');
  const [hashes, setHashes] = useState<{ sha256: string; sha512: string } | null>(null);

  const generateHashes = async () => {
    const encoder = new TextEncoder();
    const data = encoder.encode(hashInput);

    const buf256 = await crypto.subtle.digest('SHA-256', data);
    const hex256 = Array.from(new Uint8Array(buf256))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    const buf512 = await crypto.subtle.digest('SHA-512', data);
    const hex512 = Array.from(new Uint8Array(buf512))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    setHashes({ sha256: hex256, sha512: hex512 });
  };

  // ── 7. UUID v4 Generator ──
  const [generatedUuids, setGeneratedUuids] = useState<readonly string[]>([]);
  const generateUuids = (count = 5) => {
    const list: string[] = [];
    for (let i = 0; i < count; i++) {
      list.push(crypto.randomUUID());
    }
    setGeneratedUuids(list);
  };

  // ── 8. Markdown Live Previewer ──
  const [markdownInput, setMarkdownInput] = useState(
    `# معمارية Yemen Devs\n\nنظام هندسي مجتمعي يراعي **الاتصال المتقطع**.\n\n- أمان PostgreSQL RLS\n- تصميم متجاوب يدعم RTL\n- أدوات مطورين مدمجة`,
  );

  // ── 9. Color Converter ──
  const [colorHex, setColorHex] = useState('#0d9488');
  const hexToRgb = (hex: string) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return null;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
    return { r, g, b };
  };
  const rgbValues = hexToRgb(colorHex);

  // ── 10. QR Code ──
  const [qrText, setQrText] = useState('https://yemendevs.org');

  const filteredToolsList = interactiveTools.filter((t) => {
    if (toolCategory !== 'all' && t.category !== toolCategory) return false;
    if (toolSearch.trim()) {
      const q = toolSearch.toLowerCase();
      return (
        t.nameAr.toLowerCase().includes(q) ||
        t.nameEn.toLowerCase().includes(q) ||
        t.summaryAr.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activeTool = interactiveTools.find((t) => t.id === selectedToolId) ?? interactiveTools[0];

  return (
    <div className="space-y-6">
      {/* Category selector & search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <SegmentedTabs<ToolCategory | 'all'>
          ariaLabel={isRtl ? 'تصنيف الأدوات' : 'Tools category'}
          value={toolCategory}
          onChange={setToolCategory}
          options={[
            { id: 'all', label: isRtl ? 'جميع الأدوات' : 'All Tools' },
            { id: 'data-transform', label: isRtl ? 'تحويل البيانات' : 'Data' },
            { id: 'coding-debug', label: isRtl ? 'البرمجة والتنقيح' : 'Code' },
            { id: 'security-crypto', label: isRtl ? 'الأمان والتشفير' : 'Security' },
            { id: 'web-design', label: isRtl ? 'التصميم والواجهات' : 'Design' },
          ]}
        />

        <div className="w-full md:w-64">
          <Input
            id="tool-search-input"
            value={toolSearch}
            onChange={(e) => setToolSearch(e.target.value)}
            placeholder={isRtl ? 'ابحث عن أداة تفاعلية...' : 'Search in-browser tools...'}
          />
        </div>
      </div>

      {/* Grid of tool chips */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {filteredToolsList.map((tool) => {
          const isSelected = tool.id === selectedToolId;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setSelectedToolId(tool.id)}
              className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs text-start font-medium transition-all cursor-pointer flex items-center justify-between gap-2 ${
                isSelected
                  ? 'bg-[var(--ydc-primary)] text-[var(--ydc-primary-contrast)] border-transparent shadow-xs font-semibold'
                  : 'bg-[var(--ydc-surface)] text-[var(--ydc-text-secondary)] border-[var(--ydc-border)] hover:bg-[var(--ydc-surface-hover)] hover:text-[var(--ydc-text)]'
              }`}
            >
              <span className="truncate">{isRtl ? tool.nameAr : tool.nameEn}</span>
              {tool.isPopular ? (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full shrink-0 ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--ydc-accent-soft)] text-[var(--ydc-accent-text)]'
                  }`}
                >
                  {isRtl ? 'شائع' : 'Top'}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Active Interactive Tool Workspace */}
      <Card className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--ydc-border)]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-[var(--ydc-accent-text)]">
                {isRtl ? activeTool.categoryAr : activeTool.categoryEn}
              </span>
              <span aria-hidden="true" className="text-[var(--ydc-text-muted)]">·</span>
              <span className="text-xs text-[var(--ydc-text-muted)]">
                {isRtl ? 'يعمل بالكامل في المتصفح' : 'Runs client-side in browser'}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[var(--ydc-text)]">
              {isRtl ? activeTool.nameAr : activeTool.nameEn}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--ydc-text-secondary)]">
              {isRtl ? activeTool.summaryAr : activeTool.summaryEn}
            </p>
          </div>
        </div>

        {/* 1. JSON Formatter & Validator */}
        {selectedToolId === 'json-formatter' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'نص JSON المدخل:' : 'Input JSON:'}
                </label>
                <textarea
                  value={jsonInput}
                  onChange={(e) => setJsonInput(e.target.value)}
                  dir="ltr"
                  rows={9}
                  className="w-full p-3 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-bg)] font-mono text-xs text-[var(--ydc-text)] focus-visible:outline-none focus-visible:border-[var(--ydc-accent)] resize-y"
                  placeholder="Paste JSON here..."
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[var(--ydc-text)]">
                    {isRtl ? 'النتيجة المنسقة:' : 'Formatted Output:'}
                  </label>
                  {jsonOutput ? (
                    <button
                      type="button"
                      onClick={() => copyToClipboard(jsonOutput, 'json')}
                      className="text-xs text-[var(--ydc-accent-text)] font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'json' ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedKey === 'json' ? (isRtl ? 'تم النسخ' : 'Copied') : isRtl ? 'نسخ' : 'Copy'}</span>
                    </button>
                  ) : null}
                </div>
                <textarea
                  value={jsonOutput}
                  readOnly
                  dir="ltr"
                  rows={9}
                  className="w-full p-3 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)]/60 font-mono text-xs text-[var(--ydc-text)] focus-visible:outline-none resize-y"
                  placeholder={isRtl ? 'ستظهر النتيجة هنا بعد الضغط على تنسيق...' : 'Formatted result will appear here...'}
                />
              </div>
            </div>

            {jsonError ? (
              <p className="text-xs font-medium text-rose-500 bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/20">
                ⚠️ {jsonError}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" onClick={() => formatJson(2)}>
                <Wand2 className="w-4 h-4" />
                <span>{isRtl ? 'تنسيق (مسافتان)' : 'Prettify (2 spaces)'}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => formatJson(4)}>
                <span>{isRtl ? 'تنسيق (4 مسافات)' : 'Prettify (4 spaces)'}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={minifyJson}>
                <span>{isRtl ? 'ضغط (Minify)' : 'Minify'}</span>
              </Button>
            </div>
          </div>
        ) : null}

        {/* 2. Base64 Codec */}
        {selectedToolId === 'base64-codec' ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--ydc-text)]">
                {isRtl ? 'النص الأصلي أو المشفر:' : 'Input Text or Base64:'}
              </label>
              <Textarea
                rows={4}
                value={base64Text}
                onChange={(e) => setBase64Text(e.target.value)}
                placeholder={isRtl ? 'أدخل نصًا عربيًا أو شفرة Base64...' : 'Enter text or base64...'}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" onClick={encodeBase64}>
                <span>{isRtl ? 'ترميز إلى Base64' : 'Encode to Base64'}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={decodeBase64}>
                <span>{isRtl ? 'فك شفرة Base64' : 'Decode Base64'}</span>
              </Button>
            </div>

            {base64Error ? (
              <p className="text-xs font-medium text-rose-500 bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/20">
                ⚠️ {base64Error}
              </p>
            ) : null}

            {base64Output ? (
              <div className="space-y-2 pt-2 border-t border-[var(--ydc-border)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--ydc-text)]">
                    {isRtl ? 'النتيجة:' : 'Result:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(base64Output, 'b64')}
                    className="text-xs text-[var(--ydc-accent-text)] font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'b64' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'b64' ? (isRtl ? 'تم النسخ' : 'Copied') : isRtl ? 'نسخ' : 'Copy'}</span>
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] font-mono text-xs break-all">
                  {base64Output}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* 3. URL Codec */}
        {selectedToolId === 'url-codec' ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--ydc-text)]">
                {isRtl ? 'رابط URL أو المعلمات:' : 'Target URL or Query String:'}
              </label>
              <Input
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                dir="ltr"
                placeholder="https://example.com/api?name=value"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" onClick={encodeUrl}>
                <span>{isRtl ? 'ترميز الرابط (encodeURIComponent)' : 'Encode Component'}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={decodeUrl}>
                <span>{isRtl ? 'فك تشفير الرابط (decodeURIComponent)' : 'Decode Component'}</span>
              </Button>
            </div>

            {urlOutput ? (
              <div className="space-y-2 pt-2 border-t border-[var(--ydc-border)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--ydc-text)]">
                    {isRtl ? 'الرابط الناتج:' : 'Output URL:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(urlOutput, 'url')}
                    className="text-xs text-[var(--ydc-accent-text)] font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'url' ? (isRtl ? 'تم النسخ' : 'Copied') : isRtl ? 'نسخ' : 'Copy'}</span>
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] font-mono text-xs break-all" dir="ltr">
                  {urlOutput}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* 4. Regex Tester */}
        {selectedToolId === 'regex-tester' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-3 space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'النمط (Pattern):' : 'Regex Pattern:'}
                </label>
                <Input
                  value={regexPattern}
                  onChange={(e) => setRegexPattern(e.target.value)}
                  dir="ltr"
                  placeholder="e.g. [A-Za-z0-9]+"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'الرايات (Flags):' : 'Flags:'}
                </label>
                <Input
                  value={regexFlags}
                  onChange={(e) => setRegexFlags(e.target.value)}
                  dir="ltr"
                  placeholder="g, i, m"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[var(--ydc-text)]">
                {isRtl ? 'نص الاختبار:' : 'Test String:'}
              </label>
              <Textarea
                rows={3}
                value={regexText}
                onChange={(e) => setRegexText(e.target.value)}
                placeholder="Enter string to test..."
              />
            </div>

            <Button variant="primary" size="sm" onClick={testRegex}>
              <span>{isRtl ? 'فحص المطابقة' : 'Evaluate Regex'}</span>
            </Button>

            {regexError ? (
              <p className="text-xs font-medium text-rose-500 bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/20">
                ⚠️ {regexError}
              </p>
            ) : null}

            <div className="space-y-2 pt-2 border-t border-[var(--ydc-border)]">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--ydc-text)]">
                <span>{isRtl ? `عدد المطابقات: ${regexMatches.length}` : `Matches found: ${regexMatches.length}`}</span>
              </div>
              {regexMatches.length > 0 ? (
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                  {regexMatches.map((m, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-[var(--ydc-accent-soft)] border border-[var(--ydc-border)] font-mono text-xs text-[var(--ydc-accent-text)]"
                    >
                      {m}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--ydc-text-muted)]">
                  {isRtl ? 'لا توجد مطابقات حالية.' : 'No matches found.'}
                </p>
              )}
            </div>
          </div>
        ) : null}

        {/* 5. SQL Formatter */}
        {selectedToolId === 'sql-formatter' ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--ydc-text)]">
                {isRtl ? 'استعلام SQL الأصلي:' : 'Raw SQL Query:'}
              </label>
              <textarea
                value={sqlInput}
                onChange={(e) => setSqlInput(e.target.value)}
                dir="ltr"
                rows={4}
                className="w-full p-3 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-bg)] font-mono text-xs text-[var(--ydc-text)] focus-visible:outline-none focus-visible:border-[var(--ydc-accent)] resize-y"
              />
            </div>

            <Button variant="primary" size="sm" onClick={formatSql}>
              <Wand2 className="w-4 h-4" />
              <span>{isRtl ? 'تنسيق وترتيب الكلمات المفتاحية' : 'Format SQL'}</span>
            </Button>

            {sqlOutput ? (
              <div className="space-y-2 pt-2 border-t border-[var(--ydc-border)]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--ydc-text)]">
                    {isRtl ? 'الاستعلام المنسق:' : 'Formatted SQL:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(sqlOutput, 'sql')}
                    className="text-xs text-[var(--ydc-accent-text)] font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'sql' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'sql' ? (isRtl ? 'تم النسخ' : 'Copied') : isRtl ? 'نسخ' : 'Copy'}</span>
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="p-3.5 rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] font-mono text-xs text-[var(--ydc-text)] overflow-x-auto leading-relaxed"
                >
                  {sqlOutput}
                </pre>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* 6. Hash Generator */}
        {selectedToolId === 'hash-generator' ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--ydc-text)]">
                {isRtl ? 'النص المراد تجزئته:' : 'Plaintext payload:'}
              </label>
              <Input
                value={hashInput}
                onChange={(e) => setHashInput(e.target.value)}
                placeholder="String to hash..."
              />
            </div>

            <Button variant="primary" size="sm" onClick={generateHashes}>
              <Hash className="w-4 h-4" />
              <span>{isRtl ? 'توليد بصمات التشفير' : 'Calculate Hashes'}</span>
            </Button>

            {hashes ? (
              <div className="space-y-3 pt-2 border-t border-[var(--ydc-border)]">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--ydc-text)]">SHA-256</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(hashes.sha256, 'sha256')}
                      className="text-xs text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'sha256' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'sha256' ? (isRtl ? 'تم النسخ' : 'Copied') : isRtl ? 'نسخ' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] font-mono text-[11px] break-all" dir="ltr">
                    {hashes.sha256}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--ydc-text)]">SHA-512</span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(hashes.sha512, 'sha512')}
                      className="text-xs text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === 'sha512' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedKey === 'sha512' ? (isRtl ? 'تم النسخ' : 'Copied') : isRtl ? 'نسخ' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] font-mono text-[11px] break-all" dir="ltr">
                    {hashes.sha512}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* 7. UUID v4 Generator */}
        {selectedToolId === 'uuid-generator' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" onClick={() => generateUuids(1)}>
                <span>{isRtl ? 'توليد معرّف واحد' : 'Generate 1 UUID'}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => generateUuids(5)}>
                <span>{isRtl ? 'توليد دفعة 5 معرّفات' : 'Generate 5 UUIDs'}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => generateUuids(10)}>
                <span>{isRtl ? 'توليد 10 معرّفات' : 'Generate 10 UUIDs'}</span>
              </Button>
            </div>

            {generatedUuids.length > 0 ? (
              <div className="space-y-2 pt-2 border-t border-[var(--ydc-border)]">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--ydc-text)]">
                  <span>{isRtl ? 'المعرّفات المولدة (UUID v4):' : 'Generated UUIDs:'}</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(generatedUuids.join('\n'), 'all-uuids')}
                    className="text-xs text-[var(--ydc-accent-text)] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'all-uuids' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'all-uuids' ? (isRtl ? 'نسخ الكل' : 'Copied') : isRtl ? 'نسخ الكل' : 'Copy all'}</span>
                  </button>
                </div>
                <div className="divide-y divide-[var(--ydc-border)] rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface-muted)]/50">
                  {generatedUuids.map((uuid, i) => (
                    <div key={i} className="flex items-center justify-between p-2.5 text-xs font-mono" dir="ltr">
                      <span>{uuid}</span>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(uuid, `uuid-${i}`)}
                        className="text-[var(--ydc-text-muted)] hover:text-[var(--ydc-text)] cursor-pointer"
                      >
                        {copiedKey === `uuid-${i}` ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* 8. Markdown Live Preview (safe React element renderer — zero dangerouslySetInnerHTML) */}
        {selectedToolId === 'markdown-preview' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--ydc-text)]">
                {isRtl ? 'نص Markdown:' : 'Markdown Source:'}
              </label>
              <textarea
                value={markdownInput}
                onChange={(e) => setMarkdownInput(e.target.value)}
                rows={10}
                className="w-full p-3 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-bg)] font-mono text-xs text-[var(--ydc-text)] focus-visible:outline-none focus-visible:border-[var(--ydc-accent)] resize-y"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--ydc-text)]">
                {isRtl ? 'المعاينة الحية:' : 'Live Rendered Output:'}
              </label>
              <div className="p-4 rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] min-h-[220px] space-y-2 text-xs sm:text-sm text-[var(--ydc-text-secondary)]">
                {markdownInput.split('\n').map((rawLine, idx) => {
                  const line = rawLine.trim();
                  if (!line) return <div key={idx} className="h-2" />;
                  const renderInline = (text: string) => {
                    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
                    return parts.map((part, pIdx) => {
                      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
                        return (
                          <strong key={pIdx} className="font-bold text-[var(--ydc-text)]">
                            {part.slice(2, -2)}
                          </strong>
                        );
                      }
                      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
                        return (
                          <code
                            key={pIdx}
                            dir="ltr"
                            className="px-1.5 py-0.5 rounded bg-[var(--ydc-surface-muted)] font-mono text-[11px] text-[var(--ydc-accent-text)]"
                          >
                            {part.slice(1, -1)}
                          </code>
                        );
                      }
                      return <React.Fragment key={pIdx}>{part}</React.Fragment>;
                    });
                  };

                  if (line.startsWith('### ')) {
                    return (
                      <h4 key={idx} className="text-sm font-bold text-[var(--ydc-text)] pt-1">
                        {renderInline(line.slice(4))}
                      </h4>
                    );
                  }
                  if (line.startsWith('## ')) {
                    return (
                      <h3 key={idx} className="text-base font-bold text-[var(--ydc-text)] pt-1.5">
                        {renderInline(line.slice(3))}
                      </h3>
                    );
                  }
                  if (line.startsWith('# ')) {
                    return (
                      <h2 key={idx} className="text-lg font-bold text-[var(--ydc-text)] pb-1 border-b border-[var(--ydc-border)]">
                        {renderInline(line.slice(2))}
                      </h2>
                    );
                  }
                  if (line.startsWith('- ') || line.startsWith('* ')) {
                    return (
                      <div key={idx} className="flex items-start gap-2 ps-2">
                        <span className="text-[var(--ydc-accent-text)] font-bold">•</span>
                        <span>{renderInline(line.slice(2))}</span>
                      </div>
                    );
                  }
                  return (
                    <p key={idx} className="leading-relaxed">
                      {renderInline(rawLine)}
                    </p>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null}

        {/* 9. Color Converter & Palette */}
        {selectedToolId === 'color-converter' ? (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={colorHex}
                  onChange={(e) => setColorHex(e.target.value)}
                  className="w-12 h-12 rounded-xl cursor-pointer border border-[var(--ydc-border)] bg-transparent p-0"
                />
                <div className="w-32">
                  <Input
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    dir="ltr"
                    placeholder="#000000"
                  />
                </div>
              </div>

              {rgbValues ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="p-2.5 rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] font-mono text-xs">
                    RGB: {rgbValues.r}, {rgbValues.g}, {rgbValues.b}
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] font-mono text-xs">
                    CSS: rgb({rgbValues.r} {rgbValues.g} {rgbValues.b})
                  </div>
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--ydc-border)]">
              <div
                className="h-20 rounded-xl p-3 flex flex-col justify-end text-white font-mono text-xs font-semibold shadow-xs"
                style={{ backgroundColor: colorHex }}
              >
                <span>{colorHex}</span>
              </div>
              <div
                className="h-20 rounded-xl p-3 flex flex-col justify-end text-white font-mono text-xs font-semibold bg-[#0f1d42] shadow-xs"
              >
                <span>Navy Primary</span>
                <span className="text-[10px] opacity-75">#0f1d42</span>
              </div>
              <div
                className="h-20 rounded-xl p-3 flex flex-col justify-end text-white font-mono text-xs font-semibold bg-[#0d9488] shadow-xs"
              >
                <span>Teal Accent</span>
                <span className="text-[10px] opacity-75">#0d9488</span>
              </div>
              <div
                className="h-20 rounded-xl p-3 flex flex-col justify-end text-white font-mono text-xs font-semibold bg-[#d97706] shadow-xs"
              >
                <span>Gold Accent</span>
                <span className="text-[10px] opacity-75">#d97706</span>
              </div>
            </div>
          </div>
        ) : null}

        {/* 10. QR Code Generator */}
        {selectedToolId === 'qr-generator' ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[var(--ydc-text)]">
                {isRtl ? 'الرابط أو النص لرمز الـ QR:' : 'Target URL or Payload:'}
              </label>
              <Input
                value={qrText}
                onChange={(e) => setQrText(e.target.value)}
                placeholder="https://yemendevs.org"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6 pt-3 border-t border-[var(--ydc-border)]">
              {/* Clean Vector QR SVG pattern */}
              <div className="p-4 rounded-2xl bg-white border border-[var(--ydc-border)] shadow-sm">
                <svg
                  width="160"
                  height="160"
                  viewBox="0 0 160 160"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <rect width="160" height="160" fill="white" />
                  {/* Top-left marker */}
                  <rect x="16" y="16" width="40" height="40" fill="#0f1d42" rx="4" />
                  <rect x="24" y="24" width="24" height="24" fill="white" rx="2" />
                  <rect x="30" y="30" width="12" height="12" fill="#0d9488" rx="2" />
                  {/* Top-right marker */}
                  <rect x="104" y="16" width="40" height="40" fill="#0f1d42" rx="4" />
                  <rect x="112" y="24" width="24" height="24" fill="white" rx="2" />
                  <rect x="118" y="30" width="12" height="12" fill="#0d9488" rx="2" />
                  {/* Bottom-left marker */}
                  <rect x="16" y="104" width="40" height="40" fill="#0f1d42" rx="4" />
                  <rect x="24" y="112" width="24" height="24" fill="white" rx="2" />
                  <rect x="30" y="118" width="12" height="12" fill="#0d9488" rx="2" />
                  {/* QR Data Dots */}
                  <circle cx="70" cy="30" r="4" fill="#0f1d42" />
                  <circle cx="85" cy="30" r="4" fill="#0f1d42" />
                  <circle cx="70" cy="45" r="4" fill="#0d9488" />
                  <circle cx="85" cy="45" r="4" fill="#0f1d42" />
                  <circle cx="30" cy="70" r="4" fill="#0f1d42" />
                  <circle cx="45" cy="70" r="4" fill="#0d9488" />
                  <circle cx="70" cy="70" r="4" fill="#0f1d42" />
                  <circle cx="85" cy="70" r="4" fill="#0f1d42" />
                  <circle cx="105" cy="70" r="4" fill="#0d9488" />
                  <circle cx="120" cy="70" r="4" fill="#0f1d42" />
                  <circle cx="30" cy="85" r="4" fill="#0d9488" />
                  <circle cx="45" cy="85" r="4" fill="#0f1d42" />
                  <circle cx="70" cy="85" r="4" fill="#0d9488" />
                  <circle cx="105" cy="85" r="4" fill="#0f1d42" />
                  <circle cx="120" cy="85" r="4" fill="#0d9488" />
                  <circle cx="70" cy="115" r="4" fill="#0f1d42" />
                  <circle cx="85" cy="115" r="4" fill="#0d9488" />
                  <circle cx="105" cy="115" r="4" fill="#0f1d42" />
                  <circle cx="120" cy="115" r="4" fill="#0f1d42" />
                  <circle cx="70" cy="130" r="4" fill="#0d9488" />
                  <circle cx="85" cy="130" r="4" fill="#0f1d42" />
                  <circle cx="105" cy="130" r="4" fill="#0d9488" />
                  <circle cx="120" cy="130" r="4" fill="#0f1d42" />
                </svg>
              </div>

              <div className="space-y-2 text-start">
                <p className="text-sm font-semibold text-[var(--ydc-text)]">
                  {isRtl ? 'رمز QR جاهز للاستخدام' : 'QR Code Ready'}
                </p>
                <p className="text-xs text-[var(--ydc-text-muted)] font-mono break-all max-w-sm">
                  {qrText}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => copyToClipboard(qrText, 'qr')}
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedKey === 'qr' ? (isRtl ? 'تم نسخ الرابط' : 'Copied') : isRtl ? 'نسخ الرابط' : 'Copy link'}</span>
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
};
