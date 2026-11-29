import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT_LAYERS = path.resolve(process.cwd(), 'src', 'layers');

interface LayerPolicy {
  readonly allowedLayerImports: readonly string[];
  readonly forbiddenRuntimeImports: readonly string[];
  readonly forbidDomGlobals: boolean;
}

const LAYER_POLICIES: Record<string, LayerPolicy> = {
  '01-device-platform': {
    allowedLayerImports: ['08-domain'],
    forbiddenRuntimeImports: ['react', 'react-dom', 'express', '@supabase/supabase-js'],
    forbidDomGlobals: false,
  },
  '02-presentation': {
    allowedLayerImports: ['03-design-system', '04-ui-state', '05-routing', '08-domain'],
    forbiddenRuntimeImports: ['express', '@supabase/supabase-js'],
    forbidDomGlobals: false,
  },
  '03-design-system': {
    allowedLayerImports: ['08-domain'],
    forbiddenRuntimeImports: ['express', '@supabase/supabase-js'],
    forbidDomGlobals: false,
  },
  '04-ui-state': {
    allowedLayerImports: ['01-device-platform', '07-application', '08-domain', '10-validation'],
    forbiddenRuntimeImports: ['express', '@supabase/supabase-js'],
    forbidDomGlobals: false,
  },
  '05-routing': {
    allowedLayerImports: ['08-domain'],
    forbiddenRuntimeImports: ['express', '@supabase/supabase-js'],
    forbidDomGlobals: false,
  },
  '06-auth-boundary': {
    allowedLayerImports: ['08-domain', '11-repository-contracts'],
    forbiddenRuntimeImports: ['react', 'react-dom', 'express', '@supabase/supabase-js'],
    forbidDomGlobals: true,
  },
  '07-application': {
    allowedLayerImports: [
      '08-domain',
      '09-business-rules',
      '10-validation',
      '11-repository-contracts',
    ],
    forbiddenRuntimeImports: ['react', 'react-dom', 'express', '@supabase/supabase-js'],
    forbidDomGlobals: true,
  },
  '08-domain': {
    allowedLayerImports: [],
    forbiddenRuntimeImports: ['react', 'react-dom', 'express', '@supabase/supabase-js'],
    forbidDomGlobals: true,
  },
  '09-business-rules': {
    allowedLayerImports: ['08-domain'],
    forbiddenRuntimeImports: ['react', 'react-dom', 'express', '@supabase/supabase-js'],
    forbidDomGlobals: true,
  },
  '10-validation': {
    allowedLayerImports: ['08-domain'],
    forbiddenRuntimeImports: ['react', 'react-dom', 'express', '@supabase/supabase-js'],
    forbidDomGlobals: true,
  },
  '11-repository-contracts': {
    allowedLayerImports: ['08-domain'],
    forbiddenRuntimeImports: ['react', 'react-dom', 'express', '@supabase/supabase-js'],
    forbidDomGlobals: true,
  },
  '12-data-adapters': {
    allowedLayerImports: ['08-domain', '11-repository-contracts'],
    forbiddenRuntimeImports: ['react', 'react-dom', 'express', '@supabase/supabase-js'],
    forbidDomGlobals: true,
  },
  '13-persistence': {
    allowedLayerImports: ['01-device-platform', '08-domain', '11-repository-contracts'],
    forbiddenRuntimeImports: ['react', 'react-dom', 'express', '@supabase/supabase-js'],
    forbidDomGlobals: true,
  },
  '14-external-integrations': {
    allowedLayerImports: ['08-domain'],
    forbiddenRuntimeImports: ['react', 'react-dom', 'express', '@supabase/supabase-js'],
    forbidDomGlobals: true,
  },
};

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

function extractImports(content: string): string[] {
  const matches = [...content.matchAll(/from\s+['"]([^'"]+)['"]/g)];
  return matches.map((m) => m[1]);
}

function resolveTargetLayer(sourceFile: string, importSpec: string): string | null {
  if (!importSpec.startsWith('.')) return null;
  const resolved = path.resolve(path.dirname(sourceFile), importSpec);
  const rel = path.relative(ROOT_LAYERS, resolved);
  if (rel.startsWith('..')) return null;
  const topSegment = rel.split(path.sep)[0];
  return topSegment || null;
}

function stripCommentsAndStrings(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/.*$/gm, ' ')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/`(?:\\.|[^`\\])*`/g, '``');
}

function isServerAdapterFile(layerName: string, sourceFile: string): boolean {
  if (layerName !== '12-data-adapters') return false;
  const normalized = sourceFile.split(path.sep).join('/');
  return normalized.includes('/12-data-adapters/server/');
}

export function findLayerViolations(
  layerName: string,
  sourceFile: string,
  content: string,
): string[] {
  const policy = LAYER_POLICIES[layerName];
  if (!policy) {
    return [`Unknown layer "${layerName}"`];
  }

  const violations: string[] = [];
  const imports = extractImports(content);
  const allowSupabaseServerOnly = isServerAdapterFile(layerName, sourceFile);

  for (const imp of imports) {
    if (policy.forbiddenRuntimeImports.includes(imp)) {
      if (!(allowSupabaseServerOnly && imp === '@supabase/supabase-js')) {
        violations.push(
          `Forbidden runtime import "${imp}" inside ${layerName} (${path.basename(sourceFile)})`,
        );
      }
    }

    const targetLayer = resolveTargetLayer(sourceFile, imp);
    if (targetLayer && targetLayer !== layerName) {
      if (!policy.allowedLayerImports.includes(targetLayer)) {
        violations.push(
          `Layer boundary violation: ${layerName} (${path.basename(sourceFile)}) must not import "${targetLayer}"`,
        );
      }
    }
  }

  // Ensure client barrel 12-data-adapters/index.ts never exports server adapters
  if (layerName === '12-data-adapters' && path.basename(sourceFile) === 'index.ts' && !allowSupabaseServerOnly) {
    for (const imp of imports) {
      if (imp.includes('/server') || imp === './server') {
        violations.push('Client barrel 12-data-adapters/index.ts must NEVER export server adapters.');
      }
    }
  }

  const codeWithoutStrings = stripCommentsAndStrings(content);
  if (policy.forbidDomGlobals && /\b(window|document|localStorage)\b/.test(codeWithoutStrings)) {
    violations.push(
      `Forbidden DOM/browser global usage inside ${layerName} (${path.basename(sourceFile)})`,
    );
  }

  return violations;
}

test('All 14 architectural layer folders exist and strictly satisfy dependency rules', () => {
  const actualLayers = fs
    .readdirSync(ROOT_LAYERS, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  assert.deepEqual(actualLayers, Object.keys(LAYER_POLICIES).sort());

  const allViolations: string[] = [];
  for (const layerName of actualLayers) {
    const files = collectTsFiles(path.join(ROOT_LAYERS, layerName));
    assert.ok(files.length > 0, `Expected TypeScript files in ${layerName}`);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      allViolations.push(...findLayerViolations(layerName, file, content));
    }
  }

  assert.deepEqual(allViolations, [], `Architectural violations detected:\n${allViolations.join('\n')}`);
});

test('Architecture checker actively fails on real boundary violations (negative tests)', () => {
  const appFile = path.join(ROOT_LAYERS, '07-application', 'communityUseCases.ts');

  const appImportingPersistence = findLayerViolations(
    '07-application',
    appFile,
    `import { LocalStorageDraftAdapter } from '../13-persistence';`,
  );
  assert.equal(appImportingPersistence.length, 1);

  const appImportingAuth = findLayerViolations(
    '07-application',
    appFile,
    `import { DemoAccessBoundaryAdapter } from '../06-auth-boundary';`,
  );
  assert.equal(appImportingAuth.length, 1);

  const appUsingLocalStorage = findLayerViolations(
    '07-application',
    appFile,
    `const raw = localStorage.getItem('draft');`,
  );
  assert.equal(appUsingLocalStorage.length, 1);

  const domainImportingReact = findLayerViolations(
    '08-domain',
    path.join(ROOT_LAYERS, '08-domain', 'community.ts'),
    `import React from 'react';`,
  );
  assert.equal(domainImportingReact.length, 1);

  const uiImportingSupabase = findLayerViolations(
    '02-presentation',
    path.join(ROOT_LAYERS, '02-presentation', 'pages', 'HomeFeedPage.tsx'),
    `import { createClient } from '@supabase/supabase-js';`,
  );
  assert.equal(uiImportingSupabase.length, 1);

  const clientBarrelExportingServer = findLayerViolations(
    '12-data-adapters',
    path.join(ROOT_LAYERS, '12-data-adapters', 'index.ts'),
    `export * from './server';`,
  );
  assert.equal(clientBarrelExportingServer.length, 1);
});
