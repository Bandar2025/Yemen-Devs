import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_ROUTES,
  getRouteById,
  matchRouteByPath,
  matchStandalonePath,
} from '../src/layers/05-routing/routes';

test('Routing manifest defines all 13 unique platform routes with Arabic and English labels', () => {
  assert.equal(APP_ROUTES.length, 13);

  const ids = new Set(APP_ROUTES.map((r) => r.id));
  const paths = new Set(APP_ROUTES.map((r) => r.path));
  assert.equal(ids.size, 13);
  assert.equal(paths.size, 13);

  for (const route of APP_ROUTES) {
    assert.ok(route.labelAr.trim().length > 0);
    assert.ok(route.labelEn.trim().length > 0);
    assert.ok(route.path.startsWith('/'));
  }
});

test('matchRouteByPath resolves exact paths, trailing slashes, and falls back to home on unknown paths', () => {
  assert.equal(matchRouteByPath('/').id, 'home');
  assert.equal(matchRouteByPath('/discussions').id, 'discussions');
  assert.equal(matchRouteByPath('/qa/').id, 'qa');
  assert.equal(matchRouteByPath('/lab').id, 'lab');
  assert.equal(matchRouteByPath('/stacks').id, 'stacks');
  assert.equal(matchRouteByPath('/ai-updates').id, 'ai-updates');
  assert.equal(matchRouteByPath('/ai-mentor').id, 'ai-mentor');
  assert.equal(matchRouteByPath('/profile').id, 'profile');
  assert.equal(matchRouteByPath('/non-existent-route').id, 'home');
});

test('getRouteById returns requested route metadata', () => {
  const tools = getRouteById('tools');
  assert.equal(tools.path, '/tools');
  assert.equal(tools.labelAr, 'مكتبة الأدوات');
});

test('matchStandalonePath resolves public /posts/:id routes cleanly', () => {
  const matched = matchStandalonePath('/posts/30000000-0000-4000-8000-000000000001');
  assert.ok(matched);
  assert.equal(matched.id, 'post-detail');
  assert.equal(matched.params?.postId, '30000000-0000-4000-8000-000000000001');
});
