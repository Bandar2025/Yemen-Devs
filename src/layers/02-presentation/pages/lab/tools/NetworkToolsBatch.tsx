import React, { useMemo, useState } from 'react';
import { Globe, Play, Search, ShieldCheck } from 'lucide-react';
import {
  Button,
  ErrorAlert,
  Input,
  SegmentedTabs,
  Textarea,
} from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  DNS_RECORD_GUIDES,
  SAMPLE_CIDR_INPUT,
  SAMPLE_CRON_EXPR,
  SAMPLE_CURL_CMD,
  SAMPLE_HTTP_CONFIG,
  SAMPLE_OPENAPI_JSON,
  SAMPLE_SECURITY_HEADERS,
  SAMPLE_UA_INPUT,
  SAMPLE_URL_PARSER,
  auditSecurityHeaders,
  calculateIpv4Subnet,
  evaluateCronExpression,
  inspectUserAgentString,
  parseCurlCommand,
  parseUrlAnatomy,
  sanitizeDomainInput,
  validateHttpRequestConfig,
  validateOpenApiSpec,
  type DnsRecordType,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import {
  MetricTileGrid,
  ReadonlyOutputBox,
  type LabToolProps,
} from './ToolWorkbenchPrimitives';

/* ── 1. HTTP Request Tester ─────────────────────────────────────────────── */

export const HttpTesterTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>(SAMPLE_HTTP_CONFIG.method);
  const [url, setUrl] = useState(SAMPLE_HTTP_CONFIG.url);
  const [headersJson, setHeadersJson] = useState(SAMPLE_HTTP_CONFIG.headersJson);
  const [body, setBody] = useState(SAMPLE_HTTP_CONFIG.body);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [responseMeta, setResponseMeta] = useState<{
    status: number;
    durationMs: number;
    contentType: string;
    payload: string;
  } | null>(null);

  const sendRequest = async () => {
    const check = validateHttpRequestConfig({ method, url, headersJson });
    if (!check.ok) {
      setError(isRtl ? check.errorAr : check.errorEn);
      return;
    }

    setError(null);
    setIsSending(true);
    const started = performance.now();
    try {
      const init: RequestInit = {
        method,
        headers: check.data.headers,
      };
      if (method !== 'GET' && body.trim()) {
        init.body = body;
      }
      const res = await fetch(check.data.normalizedUrl, init);
      const elapsed = Math.round(performance.now() - started);
      const rawText = await res.text();
      let formatted = rawText;
      try {
        formatted = JSON.stringify(JSON.parse(rawText), null, 2);
      } catch {
        // Keep raw text payload when not JSON
      }
      setResponseMeta({
        status: res.status,
        durationMs: elapsed,
        contentType: res.headers.get('content-type') || 'text/plain',
        payload: formatted,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error';
      setError(
        isRtl
          ? `تعذر إتمام الطلب من المتصفح (غالباً بسبب سياسة CORS على الخادم المستهدف): ${msg}`
          : `Request blocked or failed in browser (often due to target CORS policy): ${msg}`,
      );
      setResponseMeta(null);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setMethod(SAMPLE_HTTP_CONFIG.method);
        setUrl(SAMPLE_HTTP_CONFIG.url);
        setHeadersJson(SAMPLE_HTTP_CONFIG.headersJson);
        setBody(SAMPLE_HTTP_CONFIG.body);
        setError(null);
      }}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-3 space-y-1.5">
            <label htmlFor="http-method" className="text-xs font-semibold text-[var(--ydc-text-secondary)] block">
              {isRtl ? 'الطريقة (Method)' : 'Method'}
            </label>
            <select
              id="http-method"
              value={method}
              onChange={(e) => setMethod(e.target.value as 'GET' | 'POST' | 'PUT' | 'DELETE')}
              className="w-full min-h-[42px] px-3 rounded-xl ydc-glass-control text-xs font-mono-tabular text-[var(--ydc-text)]"
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
            </select>
          </div>
          <div className="md:col-span-7">
            <Input
              id="http-url"
              label={isRtl ? 'رابط نقطة الاتصال' : 'Endpoint URL'}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              dir="ltr"
              className="font-mono-tabular text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <Button
              variant="primary"
              size="md"
              className="w-full"
              disabled={isSending}
              onClick={() => void sendRequest()}
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>{isSending ? (isRtl ? 'جاري...' : 'Sending') : isRtl ? 'إرسال' : 'Send'}</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="http-headers"
            label={isRtl ? 'الترويسات (JSON)' : 'Headers (JSON)'}
            rows={4}
            dir="ltr"
            value={headersJson}
            onChange={(e) => setHeadersJson(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <Textarea
            id="http-body"
            label={isRtl ? 'محتوى الطلب (Body اختياري)' : 'Request Body (optional)'}
            rows={4}
            dir="ltr"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="font-mono-tabular text-xs"
          />
        </div>

        {error ? <ErrorAlert errors={[error]} onDismiss={() => setError(null)} /> : null}

        {responseMeta ? (
          <div className="space-y-3">
            <MetricTileGrid
              items={[
                { label: isRtl ? 'رمز الحالة' : 'HTTP Status', value: responseMeta.status },
                { label: isRtl ? 'زمن الاستجابة' : 'Duration', value: `${responseMeta.durationMs} ms` },
                { label: isRtl ? 'نوع المحتوى' : 'Content-Type', value: responseMeta.contentType.split(';')[0] },
              ]}
            />
            <ReadonlyOutputBox
              id="http-res"
              labelAr="استجابة الخادم"
              labelEn="Server Response"
              value={responseMeta.payload}
              rows={9}
            />
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};

/* ── 2. DNS Records Lookup (via Cloudflare DoH) ─────────────────────────── */

export const DnsLookupTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [domain, setDomain] = useState('cloudflare.com');
  const [recordType, setRecordType] = useState<DnsRecordType>('A');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<readonly { name: string; ttl: number; data: string }[]>([]);

  const lookupDns = async () => {
    const clean = sanitizeDomainInput(domain);
    if (!clean.ok) {
      setError(isRtl ? clean.errorAr : clean.errorEn);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(clean.data)}&type=${recordType}`,
        { headers: { Accept: 'application/dns-json' } },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        Answer?: { name: string; TTL: number; data: string }[];
      };
      setAnswers(
        (json.Answer ?? []).map((item) => ({
          name: item.name,
          ttl: item.TTL,
          data: item.data,
        })),
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lookup failed';
      setError(
        isRtl
          ? `تعذر جلب سجلات DNS عبر الإنترنت: ${msg}`
          : `Unable to query DNS-over-HTTPS resolver: ${msg}`,
      );
      setAnswers([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setDomain('cloudflare.com');
        setRecordType('MX');
        setError(null);
      }}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6">
            <Input
              id="dns-domain"
              label={isRtl ? 'اسم النطاق (Domain)' : 'Domain Name'}
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              dir="ltr"
              className="font-mono-tabular text-xs"
            />
          </div>
          <div className="sm:col-span-3 space-y-1.5">
            <label htmlFor="dns-type" className="text-xs font-semibold text-[var(--ydc-text-secondary)] block">
              {isRtl ? 'نوع السجل' : 'Record Type'}
            </label>
            <select
              id="dns-type"
              value={recordType}
              onChange={(e) => setRecordType(e.target.value as DnsRecordType)}
              className="w-full min-h-[42px] px-3 rounded-xl ydc-glass-control text-xs font-mono-tabular text-[var(--ydc-text)]"
            >
              {(['A', 'AAAA', 'MX', 'TXT', 'CNAME', 'NS'] as const).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <Button
              variant="primary"
              size="md"
              className="w-full"
              disabled={loading}
              onClick={() => void lookupDns()}
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{loading ? (isRtl ? 'جاري الفحص...' : 'Checking...') : isRtl ? 'فحص السجلات' : 'Lookup DNS'}</span>
            </Button>
          </div>
        </div>

        <div className="rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3 text-xs text-[var(--ydc-text-secondary)]">
          <span className="font-bold text-[var(--ydc-accent-text)] me-2">{recordType}:</span>
          {isRtl ? DNS_RECORD_GUIDES[recordType].ar : DNS_RECORD_GUIDES[recordType].en}
        </div>

        {error ? <ErrorAlert errors={[error]} onDismiss={() => setError(null)} /> : null}

        {answers.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-[var(--ydc-border)]">
            <table className="w-full text-xs text-start" dir="ltr">
              <thead className="bg-[var(--ydc-surface-muted)] text-[var(--ydc-text-muted)]">
                <tr>
                  <th className="p-2.5 text-start">Name</th>
                  <th className="p-2.5 text-start">TTL</th>
                  <th className="p-2.5 text-start">Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ydc-border)] font-mono-tabular">
                {answers.map((a, idx) => (
                  <tr key={`${a.data}-${idx}`}>
                    <td className="p-2.5 text-[var(--ydc-text)]">{a.name}</td>
                    <td className="p-2.5 text-[var(--ydc-text-secondary)]">{a.ttl}s</td>
                    <td className="p-2.5 text-[var(--ydc-accent-text)] break-all">{a.data}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </ToolShell>
  );
};

/* ── 3. URL Anatomy Parser ──────────────────────────────────────────────── */

export const UrlParserTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [rawUrl, setRawUrl] = useState(SAMPLE_URL_PARSER);
  const parsed = useMemo(() => parseUrlAnatomy(rawUrl), [rawUrl]);

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setRawUrl(SAMPLE_URL_PARSER)}>
      <div className="space-y-4">
        <Input
          id="url-anatomy-in"
          label={isRtl ? 'الرابط الكامل' : 'Full URL'}
          value={rawUrl}
          onChange={(e) => setRawUrl(e.target.value)}
          dir="ltr"
          className="font-mono-tabular text-xs"
        />

        {!parsed.ok ? (
          <ErrorAlert errors={[isRtl ? parsed.errorAr : parsed.errorEn]} />
        ) : (
          <div className="space-y-4">
            <MetricTileGrid
              items={[
                { label: isRtl ? 'البروتوكول' : 'Protocol', value: parsed.data.protocol },
                { label: isRtl ? 'المضيف' : 'Hostname', value: parsed.data.hostname },
                { label: isRtl ? 'المنفذ' : 'Port', value: parsed.data.port },
                { label: isRtl ? 'المسار' : 'Pathname', value: parsed.data.pathname },
                { label: isRtl ? 'الجزء (#)' : 'Hash', value: parsed.data.hash },
                { label: isRtl ? 'الأصل' : 'Origin', value: parsed.data.origin },
              ]}
            />

            {parsed.data.params.length > 0 ? (
              <div className="rounded-xl border border-[var(--ydc-border)] overflow-hidden">
                <div className="px-3.5 py-2 bg-[var(--ydc-surface-muted)] text-xs font-semibold text-[var(--ydc-text-secondary)]">
                  {isRtl ? `معاملات البحث (${parsed.data.params.length})` : `Query Parameters (${parsed.data.params.length})`}
                </div>
                <div className="divide-y divide-[var(--ydc-border)] font-mono-tabular text-xs" dir="ltr">
                  {parsed.data.params.map((p, idx) => (
                    <div key={`${p.key}-${idx}`} className="px-3.5 py-2 flex items-center justify-between gap-3">
                      <span className="font-bold text-[var(--ydc-accent-text)]">{p.key}</span>
                      <span className="text-[var(--ydc-text)] break-all">{p.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </ToolShell>
  );
};

/* ── 4. cURL Converter & OpenAPI Studio ─────────────────────────────────── */

export const CurlOpenApiStudioTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [mode, setMode] = useState<'curl' | 'openapi'>('curl');
  const [curlInput, setCurlInput] = useState(SAMPLE_CURL_CMD);
  const [specInput, setSpecInput] = useState(SAMPLE_OPENAPI_JSON);

  const curlParsed = useMemo(() => parseCurlCommand(curlInput), [curlInput]);
  const specParsed = useMemo(() => validateOpenApiSpec(specInput), [specInput]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setCurlInput(SAMPLE_CURL_CMD);
        setSpecInput(SAMPLE_OPENAPI_JSON);
      }}
    >
      <div className="space-y-4">
        <SegmentedTabs<'curl' | 'openapi'>
          ariaLabel={isRtl ? 'وضع أداة الطلبات' : 'API Studio Mode'}
          value={mode}
          onChange={setMode}
          options={[
            { id: 'curl', label: isRtl ? 'تحويل أمر cURL' : 'cURL to Fetch' },
            { id: 'openapi', label: isRtl ? 'فحص مواصفة OpenAPI' : 'OpenAPI Spec' },
          ]}
        />

        {mode === 'curl' ? (
          <div className="space-y-4">
            <Textarea
              id="curl-in"
              label={isRtl ? 'أمر الطرفية (cURL)' : 'cURL Command'}
              rows={4}
              dir="ltr"
              value={curlInput}
              onChange={(e) => setCurlInput(e.target.value)}
              className="font-mono-tabular text-xs"
            />
            {!curlParsed.ok ? (
              <ErrorAlert errors={[isRtl ? curlParsed.errorAr : curlParsed.errorEn]} />
            ) : (
              <div className="space-y-3">
                <MetricTileGrid
                  items={[
                    { label: isRtl ? 'الطريقة' : 'Method', value: curlParsed.data.method },
                    { label: isRtl ? 'الرابط' : 'Target', value: curlParsed.data.url },
                    {
                      label: isRtl ? 'الترويسات' : 'Headers',
                      value: Object.keys(curlParsed.data.headers).length,
                    },
                  ]}
                />
                <ReadonlyOutputBox
                  id="curl-fetch"
                  labelAr="كود JavaScript Fetch الجاهز"
                  labelEn="Generated Fetch Snippet"
                  value={curlParsed.data.fetchSnippet}
                  rows={8}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <Textarea
              id="openapi-in"
              label={isRtl ? 'مواصفة OpenAPI JSON' : 'OpenAPI Specification JSON'}
              rows={7}
              dir="ltr"
              value={specInput}
              onChange={(e) => setSpecInput(e.target.value)}
              className="font-mono-tabular text-xs"
            />
            {!specParsed.ok ? (
              <ErrorAlert errors={[isRtl ? specParsed.errorAr : specParsed.errorEn]} />
            ) : (
              <div className="space-y-3">
                <MetricTileGrid
                  items={[
                    { label: isRtl ? 'الواجهة' : 'API Title', value: specParsed.data.title },
                    { label: isRtl ? 'الإصدار' : 'Version', value: specParsed.data.version },
                    { label: isRtl ? 'نقاط الاتصال' : 'Endpoints', value: specParsed.data.endpoints.length },
                  ]}
                />
                <div className="rounded-xl border border-[var(--ydc-border)] divide-y divide-[var(--ydc-border)] text-xs" dir="ltr">
                  {specParsed.data.endpoints.map((ep, idx) => (
                    <div key={`${ep.method}-${ep.path}-${idx}`} className="p-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tabular font-bold text-[var(--ydc-accent-text)]">
                        {ep.method} {ep.path}
                      </span>
                      <span className="text-[var(--ydc-text-secondary)]">{ep.summary}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </ToolShell>
  );
};

/* ── 5. IPv4 Subnet Calculator & User-Agent Inspector ───────────────────── */

export const NetworkSubnetCalcTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [cidr, setCidr] = useState(SAMPLE_CIDR_INPUT);
  const [ua, setUa] = useState(SAMPLE_UA_INPUT);

  const subnet = useMemo(() => calculateIpv4Subnet(cidr), [cidr]);
  const uaInfo = useMemo(() => inspectUserAgentString(ua), [ua]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setCidr(SAMPLE_CIDR_INPUT);
        setUa(SAMPLE_UA_INPUT);
      }}
    >
      <div className="space-y-5">
        <div className="space-y-3">
          <Input
            id="cidr-in"
            label={isRtl ? 'عنوان الشبكة بصيغة CIDR' : 'IPv4 CIDR Block'}
            value={cidr}
            onChange={(e) => setCidr(e.target.value)}
            dir="ltr"
            className="font-mono-tabular text-xs"
          />
          {!subnet.ok ? (
            <ErrorAlert errors={[isRtl ? subnet.errorAr : subnet.errorEn]} />
          ) : (
            <MetricTileGrid
              items={[
                { label: isRtl ? 'عنوان الشبكة' : 'Network', value: subnet.data.network },
                { label: isRtl ? 'قناع الشبكة' : 'Subnet Mask', value: subnet.data.mask },
                { label: isRtl ? 'البث' : 'Broadcast', value: subnet.data.broadcast },
                { label: isRtl ? 'الأجهزة المتاحة' : 'Usable Hosts', value: subnet.data.usableHosts },
                { label: isRtl ? 'أول مضيف' : 'First Host', value: subnet.data.firstHost },
                { label: isRtl ? 'آخر مضيف' : 'Last Host', value: subnet.data.lastHost },
                { label: isRtl ? 'الفئة' : 'Class', value: subnet.data.ipClass },
                {
                  label: isRtl ? 'النطاق' : 'Scope',
                  value: subnet.data.isPrivate ? (isRtl ? 'شبكة خاصة' : 'Private') : isRtl ? 'عام' : 'Public',
                },
              ]}
            />
          )}
        </div>

        <div className="pt-4 border-t border-[var(--ydc-border)] space-y-3">
          <Input
            id="ua-in"
            label={isRtl ? 'محلل معرف المتصفح (User-Agent)' : 'User-Agent Inspector'}
            value={ua}
            onChange={(e) => setUa(e.target.value)}
            dir="ltr"
            className="font-mono-tabular text-xs"
          />
          <MetricTileGrid
            items={[
              { label: isRtl ? 'المتصفح' : 'Browser', value: uaInfo.browser },
              { label: isRtl ? 'النظام' : 'OS', value: uaInfo.os },
              { label: isRtl ? 'نوع الجهاز' : 'Device', value: isRtl ? uaInfo.deviceAr : uaInfo.deviceEn },
            ]}
          />
        </div>
      </div>
    </ToolShell>
  );
};

/* ── 6. SSL & Security Headers Inspector ────────────────────────────────── */

export const SslSecurityHeadersTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [headersRaw, setHeadersRaw] = useState(SAMPLE_SECURITY_HEADERS);
  const report = useMemo(() => auditSecurityHeaders(headersRaw), [headersRaw]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => setHeadersRaw(SAMPLE_SECURITY_HEADERS)}
    >
      <div className="space-y-4">
        <Textarea
          id="sec-headers-in"
          label={isRtl ? 'ترويسات الاستجابة (HTTP Response Headers)' : 'HTTP Response Headers'}
          rows={6}
          dir="ltr"
          value={headersRaw}
          onChange={(e) => setHeadersRaw(e.target.value)}
          className="font-mono-tabular text-xs"
        />

        <div className="flex items-center justify-between rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3.5">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--ydc-text)]">
            <ShieldCheck className="w-4 h-4 text-[var(--ydc-accent-text)]" aria-hidden="true" />
            <span>{isRtl ? 'نتيجة فحص الترويسات الأمنية' : 'Security Hardening Score'}</span>
          </div>
          <span className="text-lg font-bold font-mono-tabular text-[var(--ydc-accent-text)]">
            {report.score}%
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {report.checks.map((item) => (
            <div
              key={item.header}
              className="rounded-xl border border-[var(--ydc-border)] bg-[var(--ydc-surface)] p-3.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold font-mono-tabular text-[var(--ydc-text)]" dir="ltr">
                  {item.header}
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                    item.present
                      ? 'bg-[var(--ydc-success-bg)] text-[var(--ydc-success-text)]'
                      : 'bg-[var(--ydc-warning-bg)] text-[var(--ydc-warning-text)]'
                  }`}
                >
                  {item.present ? (isRtl ? 'مفعّل' : 'Present') : isRtl ? 'مفقود' : 'Missing'}
                </span>
              </div>
              <p className="text-xs text-[var(--ydc-text-secondary)]">
                {isRtl ? item.tipAr : item.tipEn}
              </p>
            </div>
          ))}
        </div>
      </div>
    </ToolShell>
  );
};

/* ── 7. Cron Expression Helper ──────────────────────────────────────────── */

export const CronHelperTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [expr, setExpr] = useState(SAMPLE_CRON_EXPR);
  const parsed = useMemo(() => evaluateCronExpression(expr), [expr]);

  const presets = [
    { labelAr: 'كل 15 دقيقة', labelEn: 'Every 15 min', value: '*/15 * * * *' },
    { labelAr: 'منتصف كل ليلة', labelEn: 'Daily Midnight', value: '0 0 * * *' },
    { labelAr: 'أيام العمل كل 6 ساعات', labelEn: 'Weekdays / 6h', value: '0 */6 * * 1-5' },
  ];

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setExpr(SAMPLE_CRON_EXPR)}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setExpr(p.value)}
              className="text-xs px-3 py-1.5 rounded-xl ydc-glass-control text-[var(--ydc-text-secondary)] hover:text-[var(--ydc-text)] cursor-pointer"
            >
              {isRtl ? p.labelAr : p.labelEn}
            </button>
          ))}
        </div>

        <Input
          id="cron-in"
          label={isRtl ? 'تعبير الجدولة (5 خانات)' : 'Cron Expression (5 fields)'}
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          dir="ltr"
          className="font-mono-tabular text-sm"
        />

        {!parsed.ok ? (
          <ErrorAlert errors={[isRtl ? parsed.errorAr : parsed.errorEn]} />
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-[var(--ydc-accent-soft)] border border-[var(--ydc-border-strong)] p-4 flex items-center gap-3">
              <Globe className="w-5 h-5 text-[var(--ydc-accent-text)] shrink-0" aria-hidden="true" />
              <p className="text-sm font-semibold text-[var(--ydc-text)]">
                {isRtl ? parsed.data.summaryAr : parsed.data.summaryEn}
              </p>
            </div>
            <MetricTileGrid
              items={[
                { label: isRtl ? 'الدقيقة' : 'Minute', value: parsed.data.minute },
                { label: isRtl ? 'الساعة' : 'Hour', value: parsed.data.hour },
                { label: isRtl ? 'اليوم بالشهر' : 'Day / Month', value: parsed.data.dayOfMonth },
                { label: isRtl ? 'الشهر' : 'Month', value: parsed.data.month },
                { label: isRtl ? 'يوم الأسبوع' : 'Weekday', value: parsed.data.dayOfWeek },
              ]}
            />
          </div>
        )}
      </div>
    </ToolShell>
  );
};
