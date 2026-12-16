import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { extractCleanSummary, stripCodeFromMarkdown } from '../src/layers/08-domain';

test('stripCodeFromMarkdown removes fenced code blocks and inline backticks while preserving prose', () => {
  const input = [
    'مقدمة هندسية حول `TypeScript` وتنظيم الطبقات.',
    '',
    '```ts',
    'const secret = 42;',
    'console.log(secret);',
    '```',
    '',
    'النتيجة النهائية واضحة للمطورين.',
  ].join('\n');

  const stripped = stripCodeFromMarkdown(input);
  assert.equal(stripped.includes('```'), false);
  assert.equal(stripped.includes('const secret'), false);
  assert.equal(stripped.includes('`TypeScript`'), false);
  assert.match(stripped, /مقدمة هندسية حول TypeScript وتنظيم الطبقات\./);
  assert.match(stripped, /النتيجة النهائية واضحة للمطورين\./);
});

test('stripCodeFromMarkdown handles unclosed trailing fences cleanly', () => {
  const truncated = 'ملخص التجربة البرمجية\n```tsx\n<Component /> without closing fence';
  const stripped = stripCodeFromMarkdown(truncated);
  assert.equal(stripped, 'ملخص التجربة البرمجية');

  const summary = extractCleanSummary('سطر أول مع `كود` واضح.\n\n```js\nlet x = 1;\n```\nوسطر ثانٍ.', 120);
  assert.equal(summary.includes('`'), false);
  assert.equal(summary.includes('let x'), false);
  assert.match(summary, /سطر أول مع كود واضح\./);
});

test('3D spatial backdrop, card depth system, and prominent Yemen Devs title are wired', () => {
  const root = process.cwd();
  const css = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8');
  const appShell = fs.readFileSync(path.join(root, 'src/layers/02-presentation/layout/AppShell.tsx'), 'utf8');
  const topbar = fs.readFileSync(path.join(root, 'src/layers/02-presentation/layout/Topbar.tsx'), 'utf8');
  const homeFeed = fs.readFileSync(path.join(root, 'src/layers/02-presentation/pages/HomeFeedPage.tsx'), 'utf8');
  const card = fs.readFileSync(path.join(root, 'src/layers/03-design-system/Card.tsx'), 'utf8');

  assert.match(css, /\.ydc-3d-backdrop/);
  assert.match(css, /\.ydc-3d-floor/);
  assert.match(css, /\.ydc-3d-card/);
  assert.match(appShell, /ydc-3d-backdrop/);
  assert.match(appShell, /100dvh/);
  assert.match(card, /usePointerTilt3D/);
  assert.match(card, /ydc-3d-card/);
  assert.match(topbar, /Yemen Devs/);
  assert.match(homeFeed, /Yemen Devs/);
});

test('Display card pages do not render raw #tags or monospace tech stack/skill dumps', () => {
  const root = process.cwd();
  const filesToCheck = [
    'src/layers/02-presentation/components/PostCard.tsx',
    'src/layers/02-presentation/pages/DiscussionsPage.tsx',
    'src/layers/02-presentation/pages/AiUpdatesPage.tsx',
    'src/layers/02-presentation/pages/MembersPage.tsx',
    'src/layers/02-presentation/pages/ProjectsPage.tsx',
    'src/layers/02-presentation/pages/stacks/WorkspaceStacksPage.tsx',
  ];

  for (const relPath of filesToCheck) {
    const content = fs.readFileSync(path.join(root, relPath), 'utf8');
    assert.equal(content.includes('`#${'), false, `${relPath} must not render #tag lists`);
    assert.equal(content.includes('.stack.join('), false, `${relPath} must not render stack.join`);
    assert.equal(content.includes('.skills.join('), false, `${relPath} must not render skills.join`);
  }
});

test('stripCodeFromMarkdown removes tilde fences, HTML code/pre tags, and #hashtags while keeping prose', () => {
  const input = [
    'تجربة <pre>const a = 1;</pre> مع <code>React</code> في C# و #TypeScript #يمن_ديفز.',
    '~~~js',
    'alert(1);',
    '~~~',
    'النتيجة النهائية مرتبة.',
  ].join('\n');

  const stripped = stripCodeFromMarkdown(input);
  assert.equal(stripped.includes('<pre>'), false);
  assert.equal(stripped.includes('<code>'), false);
  assert.equal(stripped.includes('~~~'), false);
  assert.equal(stripped.includes('alert(1)'), false);
  assert.equal(stripped.includes('#TypeScript'), false);
  assert.equal(stripped.includes('#يمن_ديفز'), false);
  assert.match(stripped, /C#/);
  assert.match(stripped, /React/);
  assert.match(stripped, /النتيجة النهائية مرتبة\./);
});

test('Curved artistic mobile navigation dock and fast 3D card styles are configured', () => {
  const root = process.cwd();
  const css = fs.readFileSync(path.join(root, 'src/index.css'), 'utf8');
  const mobileNav = fs.readFileSync(path.join(root, 'src/layers/02-presentation/layout/MobileNav.tsx'), 'utf8');
  const tilt3d = fs.readFileSync(path.join(root, 'src/layers/03-design-system/tilt3d.ts'), 'utf8');

  assert.match(mobileNav, /ydc-curved-dock-shell/);
  assert.match(mobileNav, /ydc-curved-dock-orb/);
  assert.match(mobileNav, /ydc-dock-twist/);
  assert.match(mobileNav, /ydc-mobile-wave-arc/);
  assert.match(mobileNav, /viewBox="0 0 400 76"/);

  assert.match(css, /\.ydc-curved-dock-shell/);
  assert.match(css, /\.ydc-curved-dock-orb/);
  assert.match(css, /contain:\s*layout style/);
  assert.match(tilt3d, /requestAnimationFrame/);
  assert.match(tilt3d, /cancelAnimationFrame/);
});

test('All-pages glassmorphism dock with mini previews and Home sticky sidebar widgets are wired', () => {
  const root = process.cwd();
  const mobileNav = fs.readFileSync(path.join(root, 'src/layers/02-presentation/layout/MobileNav.tsx'), 'utf8');
  const appShell = fs.readFileSync(path.join(root, 'src/layers/02-presentation/layout/AppShell.tsx'), 'utf8');
  const homeFeed = fs.readFileSync(path.join(root, 'src/layers/02-presentation/pages/HomeFeedPage.tsx'), 'utf8');

  assert.match(mobileNav, /DesktopAllPagesDock/);
  assert.match(mobileNav, /MiniPreviewCard/);
  assert.match(appShell, /DesktopAllPagesDock/);
  assert.match(homeFeed, /الوسوم الشائعة/);
  assert.match(homeFeed, /أحدث الأعضاء/);
  assert.match(homeFeed, /أفضل المنشورات/);
});

