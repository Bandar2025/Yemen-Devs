import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT_LAYERS = path.resolve(process.cwd(), 'src', 'layers');

function collectTsFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

function readImports(filePath: string): string[] {
  const content = fs.readFileSync(filePath, 'utf8');
  const matches = [...content.matchAll(/from\s+['"]([^'"]+)['"]/g)];
  return matches.map((m) => m[1]);
}

const FORBIDDEN_RUNTIME_IMPORTS = ['react', 'react-dom', 'express', '@supabase/supabase-js'];

test('Layer 08 (Domain) has zero external or upward layer dependencies', () => {
  const files = collectTsFiles(path.join(ROOT_LAYERS, '08-domain'));
  assert.ok(files.length > 0, 'Domain layer should contain TypeScript files');

  for (const file of files) {
    const imports = readImports(file);
    for (const imp of imports) {
      assert.equal(
        FORBIDDEN_RUNTIME_IMPORTS.includes(imp),
        false,
        `Forbidden runtime import "${imp}" in Domain file ${file}`,
      );
      assert.equal(
        imp.startsWith('..'),
        false,
        `Domain must not depend on other layers ("${imp}" in ${file})`,
      );
    }
    const content = fs.readFileSync(file, 'utf8');
    assert.equal(/\b(window|document|localStorage)\b/.test(content), false, `DOM reference found in ${file}`);
  }
});

test('Layers 09, 10, 11 depend strictly on Domain (08) and have zero React/Express/Supabase', () => {
  const pureLayers = ['09-business-rules', '10-validation', '11-repository-contracts'];
  for (const layer of pureLayers) {
    const files = collectTsFiles(path.join(ROOT_LAYERS, layer));
    assert.ok(files.length > 0, `${layer} should contain files`);

    for (const file of files) {
      const imports = readImports(file);
      for (const imp of imports) {
        assert.equal(
          FORBIDDEN_RUNTIME_IMPORTS.includes(imp),
          false,
          `Forbidden runtime import "${imp}" in ${layer}/${path.basename(file)}`,
        );
        if (imp.startsWith('..')) {
          assert.ok(
            imp.includes('08-domain'),
            `${layer} may only reference 08-domain, found "${imp}" in ${file}`,
          );
        }
      }
    }
  }
});

test('Layer 07 (Application) does not depend on React or 12-data-adapters directly', () => {
  const files = collectTsFiles(path.join(ROOT_LAYERS, '07-application'));
  assert.ok(files.length > 0);
  for (const file of files) {
    const imports = readImports(file);
    for (const imp of imports) {
      assert.equal(
        FORBIDDEN_RUNTIME_IMPORTS.includes(imp),
        false,
        `Application layer must stay framework-agnostic, found "${imp}"`,
      );
      assert.equal(
        imp.includes('12-data-adapters'),
        false,
        `Application layer must depend on 11-repository-contracts, not 12-data-adapters`,
      );
    }
  }
});

test('Layer 02 (Presentation) never bypasses UI State/Application to import 12-data-adapters or 13-persistence', () => {
  const files = collectTsFiles(path.join(ROOT_LAYERS, '02-presentation'));
  assert.ok(files.length > 0);
  for (const file of files) {
    const imports = readImports(file);
    for (const imp of imports) {
      assert.equal(
        imp.includes('12-data-adapters') || imp.includes('demoSeedData'),
        false,
        `Presentation file ${file} must not import 12-data-adapters directly`,
      );
      assert.equal(
        imp.includes('13-persistence'),
        false,
        `Presentation file ${file} must not import 13-persistence directly`,
      );
    }
  }
});
