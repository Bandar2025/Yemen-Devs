import assert from 'node:assert/strict';
import test from 'node:test';
import {
  SAMPLE_BASE64_TEXT,
  SAMPLE_COLOR_HEX,
  SAMPLE_HASH_TEXT,
  SAMPLE_JSON_INPUT,
  SAMPLE_MARKDOWN_INPUT,
  SAMPLE_REGEX_PRESET,
  SAMPLE_TEXT_CASE_INPUT,
  SAMPLE_TIMESTAMP_INPUT,
  SAMPLE_URL_INPUT,
  analyzeHexColor,
  computeTextHashes,
  convertTimestampInput,
  decodeBase64Text,
  decodeUrlText,
  encodeBase64Text,
  encodeUrlText,
  evaluateRegexPattern,
  formatJsonText,
  generateUuidBatch,
  minifyJsonText,
  parseMarkdownBlocks,
  transformTextCases,
} from '../src/layers/08-domain';
import { filterLabTools } from '../src/layers/09-business-rules';
import { LAB_TOOL_REGISTRY } from '../src/layers/12-data-adapters';

test('LAB_TOOL_REGISTRY exposes 10 unique beginner-friendly tools without code symbols in titles', () => {
  assert.equal(LAB_TOOL_REGISTRY.length, 10);
  const ids = new Set(LAB_TOOL_REGISTRY.map((t) => t.id));
  assert.equal(ids.size, 10);

  for (const tool of LAB_TOOL_REGISTRY) {
    assert.ok(tool.nameAr.trim().length > 0);
    assert.ok(tool.nameEn.trim().length > 0);
    assert.ok(tool.descriptionAr.trim().length > 0);
    assert.ok(tool.usageGuideAr.trim().length > 0);
    assert.ok(tool.tooltipAr.trim().length > 0);
    assert.equal(/[{}<>$*]/.test(tool.nameAr), false);
    assert.equal(/[{}<>$*]/.test(tool.nameEn), false);
  }

  assert.equal(filterLabTools(LAB_TOOL_REGISTRY, 'security', '').length, 2);
  assert.equal(filterLabTools(LAB_TOOL_REGISTRY, 'all', 'JSON').length, 1);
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
