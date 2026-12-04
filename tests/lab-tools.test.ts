import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SAMPLE_BASE64_TEXT,
  SAMPLE_COLOR_HEX,
  SAMPLE_CSV_INPUT,
  SAMPLE_GRADIENT,
  SAMPLE_HASH_TEXT,
  SAMPLE_HTML_ENTITIES,
  SAMPLE_JSON_INPUT,
  SAMPLE_JWT_TOKEN,
  SAMPLE_MARKDOWN_INPUT,
  SAMPLE_REGEX_PRESET,
  SAMPLE_SEO_INPUT,
  SAMPLE_SQL_FORMATTER,
  SAMPLE_SQL_PLAYGROUND,
  SAMPLE_SQL_TABLES,
  SAMPLE_TEXT_CASE_INPUT,
  SAMPLE_TIMESTAMP_INPUT,
  SAMPLE_URL_INPUT,
  analyzeCodeMetricsAndConvert,
  analyzeHexColor,
  analyzeTextStats,
  auditSecurityHeaders,
  buildCssGradient,
  buildSeoBundle,
  calculateIpv4Subnet,
  cleanDuplicateLines,
  computeLineDiff,
  computeSriIntegrity,
  computeTextHashes,
  convertJsonToCsv,
  convertJsonToTypeScript,
  convertJsonToYamlAndXml,
  convertTimestampInput,
  decodeBase64Text,
  decodeHtmlEntities,
  decodeJwtToken,
  decodeUrlText,
  encodeBase64Text,
  encodeHtmlEntities,
  encodeUrlText,
  evaluateCronExpression,
  evaluateRegexPattern,
  executeLocalSqlStatements,
  formatJsonText,
  formatSqlQuery,
  generateAlgorithmFrames,
  generateQrMatrix,
  generateStrongPassword,
  generateUuidBatch,
  minifyJsonText,
  parseCsvToJson,
  parseCurlCommand,
  parseMarkdownBlocks,
  parseUrlAnatomy,
  qrMatrixToSvg,
  runLocalAiCodeAnalysis,
  transformTextCases,
  validateHttpRequestConfig,
} from '../src/layers/08-domain';
import { filterLabTools } from '../src/layers/09-business-rules';
import { LAB_TOOL_REGISTRY } from '../src/layers/12-data-adapters';

test('LAB_TOOL_REGISTRY exposes 58 unique beginner-friendly tools across 6 categories without code symbols', () => {
  assert.equal(LAB_TOOL_REGISTRY.length, 58);
  const ids = new Set(LAB_TOOL_REGISTRY.map((t) => t.id));
  assert.equal(ids.size, 58);

  for (const tool of LAB_TOOL_REGISTRY) {
    assert.ok(tool.nameAr.trim().length > 0);
    assert.ok(tool.nameEn.trim().length > 0);
    assert.ok(tool.descriptionAr.trim().length > 0);
    assert.ok(tool.usageGuideAr.trim().length > 0);
    assert.ok(tool.tooltipAr.trim().length > 0);
    assert.equal(/[{}<>$*]/.test(tool.nameAr), false);
    assert.equal(/[{}<>$*]/.test(tool.nameEn), false);
  }

  assert.equal(filterLabTools(LAB_TOOL_REGISTRY, 'data', '').length, 18);
  assert.equal(filterLabTools(LAB_TOOL_REGISTRY, 'security', '').length, 6);
  assert.equal(filterLabTools(LAB_TOOL_REGISTRY, 'web', '').length, 18);
  assert.equal(filterLabTools(LAB_TOOL_REGISTRY, 'network', '').length, 8);
  assert.equal(filterLabTools(LAB_TOOL_REGISTRY, 'devops', '').length, 7);
  assert.equal(filterLabTools(LAB_TOOL_REGISTRY, 'ai', '').length, 1);

  assert.ok(filterLabTools(LAB_TOOL_REGISTRY, 'all', 'JSON').length >= 1);

  const favs = new Set(['json-formatter', 'qr-generator'] as const);
  const favResults = filterLabTools(LAB_TOOL_REGISTRY, 'favorites', '', favs);
  assert.equal(favResults.length, 2);
});

test('JSON tool formats, minifies, and reports syntax errors cleanly', () => {
  const formatted = formatJsonText(SAMPLE_JSON_INPUT, 2);
  assert.equal(formatted.ok, true);
  if (formatted.ok) {
    assert.ok(formatted.data.keyCount >= 6);
    assert.ok(formatted.data.lineCount > 5);
  }

  const minified = minifyJsonText(SAMPLE_JSON_INPUT);
  assert.equal(minified.ok, true);
  if (minified.ok) {
    assert.equal(minified.data.lineCount, 1);
  }

  const invalid = formatJsonText('{broken');
  assert.equal(invalid.ok, false);
});

test('Base64 tool round-trips Arabic UTF-8 strings accurately', () => {
  const encoded = encodeBase64Text(SAMPLE_BASE64_TEXT);
  assert.equal(encoded.ok, true);
  if (encoded.ok) {
    const decoded = decodeBase64Text(encoded.data.output);
    assert.equal(decoded.ok, true);
    if (decoded.ok) {
      assert.equal(decoded.data.output, SAMPLE_BASE64_TEXT);
    }
  }

  const badDecode = decodeBase64Text('!not-base64!');
  assert.equal(badDecode.ok, false);
});

test('URL codec encodes, decodes, and extracts query parameters', () => {
  const encoded = encodeUrlText(SAMPLE_URL_INPUT, 'full-url');
  assert.equal(encoded.ok, true);
  if (encoded.ok) {
    assert.equal(encoded.data.origin, 'https://yemendevs.org');
    assert.equal(encoded.data.params.length, 3);
    const decoded = decodeUrlText(encoded.data.output, 'full-url');
    assert.equal(decoded.ok, true);
    if (decoded.ok) {
      assert.equal(decoded.data.output, SAMPLE_URL_INPUT);
    }
  }
});

test('Hash generator computes deterministic SHA-256, SHA-384, and SHA-512 digests', async () => {
  const result = await computeTextHashes(SAMPLE_HASH_TEXT);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.sha256.length, 64);
    assert.equal(result.data.sha384.length, 96);
    assert.equal(result.data.sha512.length, 128);
  }
});

test('UUID generator creates requested count with formatting flags', () => {
  const batch = generateUuidBatch({ count: 5, uppercase: true, withoutHyphens: true });
  assert.equal(batch.ok, true);
  if (batch.ok) {
    assert.equal(batch.data.length, 5);
    assert.equal(new Set(batch.data).size, 5);
    for (const id of batch.data) {
      assert.equal(/^[0-9A-F]{32}$/.test(id), true);
    }
  }
});

test('Markdown parser builds structured blocks and strips unsafe link protocols', () => {
  const blocks = parseMarkdownBlocks(SAMPLE_MARKDOWN_INPUT);
  assert.ok(blocks.some((b) => b.type === 'heading' && b.level === 1));
  assert.ok(blocks.some((b) => b.type === 'code-block'));

  const unsafeBlocks = parseMarkdownBlocks('[click](javascript:alert(1))');
  assert.equal(unsafeBlocks.length, 1);
  if (unsafeBlocks[0].type === 'paragraph') {
    assert.equal(unsafeBlocks[0].spans[0].type, 'text');
  }
});

test('Color converter converts HEX to RGB/HSL and computes WCAG contrast', () => {
  const result = analyzeHexColor(SAMPLE_COLOR_HEX);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.data.hex, '#14B8A6');
    assert.deepEqual(result.data.rgb, { r: 20, g: 184, b: 166 });
    assert.ok(result.data.contrastOnDark > 1);
  }
});

test('Timestamp converter translates Unix timestamps and ISO dates', () => {
  const fromUnix = convertTimestampInput(SAMPLE_TIMESTAMP_INPUT, 'seconds');
  assert.equal(fromUnix.ok, true);
  if (fromUnix.ok) {
    assert.equal(fromUnix.data.unixSeconds, Number(SAMPLE_TIMESTAMP_INPUT));
    const fromIso = convertTimestampInput(fromUnix.data.isoUtc, 'auto');
    assert.equal(fromIso.ok, true);
    if (fromIso.ok) {
      assert.equal(fromIso.data.unixSeconds, Number(SAMPLE_TIMESTAMP_INPUT));
    }
  }
});

test('Regex tester guards zero-length matches and highlights spans safely', () => {
  const res = evaluateRegexPattern(
    SAMPLE_REGEX_PRESET.pattern,
    SAMPLE_REGEX_PRESET.flags,
    SAMPLE_REGEX_PRESET.text,
  );
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.ok(res.data.totalMatches > 5);
    assert.ok(res.data.segments.some((s) => s.matched));
  }

  const zeroLen = evaluateRegexPattern('a*', 'g', 'aba');
  assert.equal(zeroLen.ok, true);
});

test('Text case converter transforms identifiers across all naming styles', () => {
  const res = transformTextCases(SAMPLE_TEXT_CASE_INPUT);
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.camelCase, 'yemenDevsDeveloperLabPhaseOne');
    assert.equal(res.data.pascalCase, 'YemenDevsDeveloperLabPhaseOne');
    assert.equal(res.data.snakeCase, 'yemen_devs_developer_lab_phase_one');
    assert.equal(res.data.kebabCase, 'yemen-devs-developer-lab-phase-one');
    assert.equal(res.data.constantCase, 'YEMEN_DEVS_DEVELOPER_LAB_PHASE_ONE');
  }
});

test('Data formats engines convert JSON <-> YAML/XML/TS/CSV cleanly', () => {
  const yaml = convertJsonToYamlAndXml(SAMPLE_JSON_INPUT, 'yaml');
  assert.equal(yaml.ok, true);
  if (yaml.ok) {
    assert.ok(yaml.data.length > 0);
  }
  const xml = convertJsonToYamlAndXml(SAMPLE_JSON_INPUT, 'xml');
  assert.equal(xml.ok, true);
  if (xml.ok) {
    assert.ok(xml.data.includes('<root>'));
  }

  const ts = convertJsonToTypeScript(SAMPLE_JSON_INPUT);
  assert.equal(ts.ok, true);

  const jsonFromCsv = parseCsvToJson(SAMPLE_CSV_INPUT);
  assert.equal(jsonFromCsv.ok, true);
  if (jsonFromCsv.ok) {
    const csvBack = convertJsonToCsv(jsonFromCsv.data.json);
    assert.equal(csvBack.ok, true);
  }
});

test('Text & SQL engines format queries, run SQL playground, diff, and count text', () => {
  const formattedSql = formatSqlQuery(SAMPLE_SQL_FORMATTER, 'pretty');
  assert.equal(formattedSql.ok, true);

  const sqlRes = executeLocalSqlStatements(SAMPLE_SQL_PLAYGROUND, SAMPLE_SQL_TABLES);
  assert.equal(sqlRes.ok, true);
  if (sqlRes.ok) {
    assert.ok(sqlRes.data.results.length >= 1);
  }

  const diff = computeLineDiff('a\nb', 'a\nc');
  assert.ok(diff.added >= 1);
  assert.ok(diff.removed >= 1);
  assert.ok(diff.rows.some((r) => r.type === 'removed'));

  const metrics = analyzeTextStats('Hello world from Yemen Devs');
  assert.equal(metrics.words, 5);

  const dedup = cleanDuplicateLines('alpha\nbeta\nalpha', {
    caseSensitive: true,
    trimLines: true,
    removeEmpty: true,
    sortMode: 'asc',
  });
  assert.equal(dedup.removedCount, 1);
});

test('Security engines decode JWT, generate passwords, and compute SRI integrity', async () => {
  const jwt = decodeJwtToken(SAMPLE_JWT_TOKEN);
  assert.equal(jwt.ok, true);

  const pw = generateStrongPassword({
    length: 20,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
  });
  assert.equal(pw.ok, true);
  if (pw.ok) {
    assert.equal(pw.data.password.length, 20);
  }

  const sri = await computeSriIntegrity('console.log(1);', 'SHA-384');
  assert.equal(sri.ok, true);
  if (sri.ok) {
    assert.ok(sri.data.startsWith('sha384-'));
  }
});

test('QR code generator produces valid SVG vector markup locally', () => {
  const qr = generateQrMatrix('https://yemendevs.org', 'M');
  assert.equal(qr.ok, true);
  if (qr.ok) {
    assert.ok(qr.data.size >= 21);
    const svg = qrMatrixToSvg(qr.data.matrix, '#12141e', '#ffffff');
    assert.ok(svg.startsWith('<svg'));
  }
});

test('Web design, Network, DevOps, and AI Lab engines operate deterministically', () => {
  const ent = encodeHtmlEntities(SAMPLE_HTML_ENTITIES);
  assert.equal(decodeHtmlEntities(ent), SAMPLE_HTML_ENTITIES);

  const grad = buildCssGradient(SAMPLE_GRADIENT);
  assert.ok(grad.includes('linear-gradient'));

  const seo = buildSeoBundle(SAMPLE_SEO_INPUT);
  assert.ok(seo.metaTags.includes('og:title'));

  assert.equal(validateHttpRequestConfig({ method: 'GET', url: 'https://example.com', headersJson: '{}' }).ok, true);
  assert.equal(parseUrlAnatomy('https://yemendevs.org:8443/lab?cat=data#top').ok, true);
  assert.equal(parseCurlCommand('curl -X GET "https://example.com/api"').ok, true);

  const subnet = calculateIpv4Subnet('192.168.1.10/24');
  assert.equal(subnet.ok, true);
  if (subnet.ok) {
    assert.equal(subnet.data.usableHosts, 254);
  }

  assert.equal(auditSecurityHeaders('strict-transport-security: max-age=31536000').score, 20);
  assert.equal(evaluateCronExpression('0 */6 * * 1-5').ok, true);

  assert.equal(analyzeCodeMetricsAndConvert('function test(a) { return a; }').ok, true);
  assert.equal(generateAlgorithmFrames('10, 4, 8, 2', 'bubble-sort').ok, true);

  const ai = runLocalAiCodeAnalysis('async function load() { return await fetch("/x"); }', 'review');
  assert.equal(ai.ok, true);
});
