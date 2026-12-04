import React, { useMemo, useState } from 'react';
import { Lock, RefreshCw, ShieldCheck, Unlock } from 'lucide-react';
import { Button, ErrorAlert, Input, Textarea } from '../../../../03-design-system';
import { useCommunityState } from '../../../../04-ui-state';
import {
  SAMPLE_AES_PASSPHRASE,
  SAMPLE_AES_TEXT,
  SAMPLE_CSP_CONFIG,
  SAMPLE_JWT_TOKEN,
  buildCspHeader,
  computeSriIntegrity,
  decodeJwtToken,
  decryptAesGcmText,
  encryptAesGcmText,
  generateStrongPassword,
  type CspConfig,
} from '../../../../08-domain';
import { ToolShell } from '../ToolShell';
import {
  CopyActionButton,
  MetricTileGrid,
  ReadonlyOutputBox,
  type LabToolProps,
} from './ToolWorkbenchPrimitives';

/* ── 1. JWT Token Decoder ───────────────────────────────────────────────── */

export const JwtDecoderTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [token, setToken] = useState(SAMPLE_JWT_TOKEN);
  const decoded = useMemo(() => decodeJwtToken(token), [token]);

  return (
    <ToolShell tool={tool} icon={icon} onBack={onBack} onLoadSample={() => setToken(SAMPLE_JWT_TOKEN)}>
      <div className="space-y-4">
        <Textarea
          id="jwt-input"
          label={isRtl ? 'رمز التوكن (JWT)' : 'JWT Token'}
          rows={4}
          dir="ltr"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          className="font-mono-tabular text-xs"
        />

        {!decoded.ok ? (
          <ErrorAlert errors={[isRtl ? decoded.errorAr : decoded.errorEn]} />
        ) : (
          <div className="space-y-4">
            <MetricTileGrid
              items={[
                { label: isRtl ? 'الخوارزمية' : 'Algorithm', value: decoded.data.algorithm },
                {
                  label: isRtl ? 'حالة الصلاحية' : 'Expiration',
                  value:
                    decoded.data.expired === null
                      ? isRtl
                        ? 'بدون تاريخ انتهاء'
                        : 'No exp claim'
                      : decoded.data.expired
                        ? isRtl
                          ? 'منتهي الصلاحية'
                          : 'Expired'
                        : isRtl
                          ? 'ساري المفعول'
                          : 'Active',
                },
                {
                  label: isRtl ? 'تاريخ الانتهاء' : 'Expires At',
                  value: decoded.data.expiresAtIso?.slice(0, 19).replace('T', ' ') ?? '—',
                },
              ]}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ReadonlyOutputBox
                id="jwt-header"
                labelAr="الترويسة (Header)"
                labelEn="Decoded Header"
                value={decoded.data.headerJson}
                rows={7}
                copyKey="jwt-h"
              />
              <ReadonlyOutputBox
                id="jwt-payload"
                labelAr="البيانات (Payload)"
                labelEn="Decoded Payload"
                value={decoded.data.payloadJson}
                rows={7}
                copyKey="jwt-p"
              />
            </div>
          </div>
        )}
      </div>
    </ToolShell>
  );
};

/* ── 2. Strong Password Generator ───────────────────────────────────────── */

export const PasswordGeneratorTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [length, setLength] = useState(18);
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [nonce, setNonce] = useState(0);

  const res = useMemo(() => {
    void nonce;
    return generateStrongPassword({ length, uppercase, lowercase, numbers, symbols });
  }, [length, uppercase, lowercase, numbers, symbols, nonce]);

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setLength(20);
        setUppercase(true);
        setLowercase(true);
        setNumbers(true);
        setSymbols(true);
        setNonce((n) => n + 1);
      }}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label htmlFor="pw-len" className="text-xs font-semibold text-[var(--ydc-text-secondary)]">
              {isRtl ? `الطول (${length}):` : `Length (${length}):`}
            </label>
            <input
              id="pw-len"
              type="range"
              min={8}
              max={48}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
            />
          </div>

          {[
            { label: 'A-Z', checked: uppercase, set: setUppercase },
            { label: 'a-z', checked: lowercase, set: setLowercase },
            { label: '0-9', checked: numbers, set: setNumbers },
            { label: '!@#$', checked: symbols, set: setSymbols },
          ].map((opt) => (
            <label key={opt.label} className="inline-flex items-center gap-1.5 text-xs font-mono-tabular text-[var(--ydc-text-secondary)] cursor-pointer">
              <input type="checkbox" checked={opt.checked} onChange={(e) => opt.set(e.target.checked)} />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        {!res.ok ? (
          <ErrorAlert errors={[isRtl ? res.errorAr : res.errorEn]} />
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl ydc-glass-control p-4 flex flex-wrap items-center justify-between gap-3">
              <code className="text-sm sm:text-base font-bold font-mono-tabular text-[var(--ydc-text)] break-all" dir="ltr">
                {res.data.password}
              </code>
              <div className="flex items-center gap-3 shrink-0">
                <CopyActionButton text={res.data.password} copyKey="pw" labelAr="نسخ" labelEn="Copy" />
                <Button variant="primary" size="sm" onClick={() => setNonce((n) => n + 1)}>
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isRtl ? 'توليد جديد' : 'Regenerate'}</span>
                </Button>
              </div>
            </div>

            <MetricTileGrid
              items={[
                { label: isRtl ? 'درجة القوة' : 'Strength', value: isRtl ? res.data.strengthAr : res.data.strengthEn },
                { label: isRtl ? 'العشوائية (بت)' : 'Entropy', value: `${res.data.entropyBits} bits` },
              ]}
            />
          </div>
        )}
      </div>
    </ToolShell>
  );
};

/* ── 3. AES-256-GCM Client-Side Vault ───────────────────────────────────── */

export const AesCryptoVaultTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [plaintext, setPlaintext] = useState(SAMPLE_AES_TEXT);
  const [passphrase, setPassphrase] = useState(SAMPLE_AES_PASSPHRASE);
  const [output, setOutput] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleEncrypt = async () => {
    const res = await encryptAesGcmText(plaintext, passphrase);
    if (res.ok) {
      setOutput(res.data);
      setError(null);
    } else {
      setError(isRtl ? res.errorAr : res.errorEn);
    }
  };

  const handleDecrypt = async () => {
    const res = await decryptAesGcmText(plaintext, passphrase);
    if (res.ok) {
      setOutput(res.data);
      setError(null);
    } else {
      setError(isRtl ? res.errorAr : res.errorEn);
    }
  };

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setPlaintext(SAMPLE_AES_TEXT);
        setPassphrase(SAMPLE_AES_PASSPHRASE);
        setError(null);
      }}
    >
      <div className="space-y-4">
        <Input
          id="aes-pass"
          label={isRtl ? 'عبارة المرور السرية' : 'Passphrase'}
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          dir="ltr"
          className="font-mono-tabular text-xs"
        />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Textarea
            id="aes-in"
            label={isRtl ? 'النص الأصلي أو الحزمة المشفرة' : 'Plaintext or Encrypted JSON'}
            rows={8}
            value={plaintext}
            onChange={(e) => setPlaintext(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <ReadonlyOutputBox
            id="aes-out"
            labelAr="الناتج المشفر / المفكوك"
            labelEn="Encrypted / Decrypted Output"
            value={output}
            rows={8}
          />
        </div>
        {error ? <ErrorAlert errors={[error]} onDismiss={() => setError(null)} /> : null}
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" onClick={() => void handleEncrypt()}>
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'تشفير محلي آمن' : 'Encrypt Locally'}</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void handleDecrypt()}>
            <Unlock className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'فك التشفير' : 'Decrypt'}</span>
          </Button>
        </div>
      </div>
    </ToolShell>
  );
};

/* ── 4. Browser CSP Policy & SRI Builder ────────────────────────────────── */

export const SecurityPolicySriTool: React.FC<LabToolProps> = ({ tool, icon, onBack }) => {
  const { isRtl } = useCommunityState();
  const [cfg, setCfg] = useState<CspConfig>(SAMPLE_CSP_CONFIG);
  const [assetText, setAssetText] = useState('console.log("Yemen Devs verified asset");');
  const [sriHash, setSriHash] = useState('');

  const cspHeader = useMemo(() => buildCspHeader(cfg), [cfg]);

  const computeSri = async () => {
    const res = await computeSriIntegrity(assetText, 'SHA-384');
    if (res.ok) setSriHash(res.data);
  };

  return (
    <ToolShell
      tool={tool}
      icon={icon}
      onBack={onBack}
      onLoadSample={() => {
        setCfg(SAMPLE_CSP_CONFIG);
        setAssetText('console.log("Yemen Devs verified asset");');
        void computeSri();
      }}
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {[
            { key: 'defaultSelf', labelAr: "حصر الافتراضي على 'self'", labelEn: "default-src 'self'" },
            { key: 'scriptSelf', labelAr: 'تقييد مصادر السكربتات', labelEn: "script-src 'self'" },
            { key: 'styleSelfInline', labelAr: 'السماح بالأنماط الداخلية', labelEn: 'Allow inline styles' },
            { key: 'imgDataHttps', labelAr: 'السماح بالصور الآمنة HTTPS', labelEn: 'img-src self/https/data' },
            { key: 'connectSelf', labelAr: 'تقييد طلبات الشبكة', labelEn: 'Restrict connect-src' },
            { key: 'frameNone', labelAr: 'منع التضمين الخارجي', labelEn: "frame-ancestors 'none'" },
          ].map((item) => (
            <label key={item.key} className="inline-flex items-center gap-2 rounded-xl bg-[var(--ydc-surface-muted)] border border-[var(--ydc-border)] p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={cfg[item.key as keyof CspConfig]}
                onChange={(e) => setCfg((prev) => ({ ...prev, [item.key]: e.target.checked }))}
              />
              <span className="text-[var(--ydc-text-secondary)]">{isRtl ? item.labelAr : item.labelEn}</span>
            </label>
          ))}
        </div>

        <ReadonlyOutputBox
          id="csp-out"
          labelAr="ترويسة سياسة أمان المحتوى (CSP)"
          labelEn="Generated CSP Header"
          value={cspHeader}
          rows={3}
          copyKey="csp"
        />

        <div className="space-y-2.5 pt-2 border-t border-[var(--ydc-border)]">
          <Textarea
            id="sri-asset"
            label={isRtl ? 'محتوى الملف لحساب بصمة التكامل (SRI SHA-384)' : 'Asset Content for SRI SHA-384'}
            rows={4}
            dir="ltr"
            value={assetText}
            onChange={(e) => setAssetText(e.target.value)}
            className="font-mono-tabular text-xs"
          />
          <Button variant="primary" size="sm" onClick={() => void computeSri()}>
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>{isRtl ? 'حساب بصمة SRI' : 'Compute SRI Digest'}</span>
          </Button>
          {sriHash ? (
            <ReadonlyOutputBox
              id="sri-out"
              labelAr="قيمة integrity الجاهزة"
              labelEn="SRI Integrity Attribute"
              value={`integrity="${sriHash}" crossorigin="anonymous"`}
              rows={2}
              copyKey="sri"
            />
          ) : null}
        </div>
      </div>
    </ToolShell>
  );
};
