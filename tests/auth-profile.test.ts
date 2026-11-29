import assert from 'node:assert/strict';
import test from 'node:test';
import { AuthUseCases, ProfileUseCases } from '../src/layers/07-application';
import {
  isValidEmailFormat,
  isValidUsername,
  normalizeUsername,
} from '../src/layers/08-domain';
import {
  detectImageMimeFromMagicBytes,
  profileUpdateSchema,
  registerSchema,
} from '../src/layers/10-validation';
import {
  DemoAuthAdapter,
  DemoProfileRepository,
} from '../src/layers/12-data-adapters';
import { LocalStorageBioDraftAdapter } from '../src/layers/13-persistence';

test('Domain helpers normalize usernames and validate email/username formats', () => {
  assert.equal(normalizeUsername('  Ahmed_Dev!@# '), 'ahmed_dev');
  assert.equal(isValidUsername('ahmed_dev'), true);
  assert.equal(isValidUsername('ab'), false);
  assert.equal(isValidUsername('invalid-dash'), false);
  assert.equal(isValidEmailFormat('dev@yemendevs.org'), true);
  assert.equal(isValidEmailFormat('invalid-email'), false);
});

test('Zod registerSchema rejects common passwords, short passwords, and email-as-password', () => {
  const valid = registerSchema.safeParse({
    email: 'ali@yemendevs.org',
    password: 'StrongYemeniPassword2026!',
    username: 'ali_sanaa',
    displayName: 'علي الصنعاني',
  });
  assert.equal(valid.success, true);

  const tooShort = registerSchema.safeParse({
    email: 'ali@yemendevs.org',
    password: 'short',
    username: 'ali_sanaa',
    displayName: 'علي',
  });
  assert.equal(tooShort.success, false);

  const commonPw = registerSchema.safeParse({
    email: 'ali@yemendevs.org',
    password: 'password123',
    username: 'ali_sanaa',
    displayName: 'علي',
  });
  assert.equal(commonPw.success, false);

  const emailAsPw = registerSchema.safeParse({
    email: 'ali@yemendevs.org',
    password: 'ali@yemendevs.org',
    username: 'ali_sanaa',
    displayName: 'علي',
  });
  assert.equal(emailAsPw.success, false);
});

test('Profile validation rejects unsafe URLs and verifies real image magic bytes', () => {
  const invalidUrl = profileUpdateSchema.safeParse({
    website: 'javascript:alert(1)',
  });
  assert.equal(invalidUrl.success, false);

  const validProfile = profileUpdateSchema.safeParse({
    displayName: 'مطور يمني',
    website: 'https://yemendevs.org',
    isPublic: true,
  });
  assert.equal(validProfile.success, true);

  // Valid PNG header
  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.equal(detectImageMimeFromMagicBytes(pngBytes), 'image/png');

  // Fake PNG (actually HTML/script text)
  const fakeBytes = new TextEncoder().encode('<script>alert(1)</script>');
  assert.equal(detectImageMimeFromMagicBytes(fakeBytes), null);
});

test('AuthUseCases and ProfileUseCases orchestrate register -> verify -> login -> profile update -> bio draft clear', async () => {
  const authUseCases = new AuthUseCases({ authContract: new DemoAuthAdapter() });
  const bioDraftStorage = new LocalStorageBioDraftAdapter();
  const profileUseCases = new ProfileUseCases({
    profileRepository: new DemoProfileRepository(),
    bioDraftStorage,
  });

  const reg = await authUseCases.register({
    email: 'tareq@yemendevs.org',
    password: 'SecurePassword2026!',
    username: 'tareq_aden',
    displayName: 'طارق العدني',
  });
  assert.equal(reg.requiresEmailVerification, true);

  // Login before verification fails with unified error
  await assert.rejects(
    () => authUseCases.login({ email: 'tareq@yemendevs.org', password: 'SecurePassword2026!' }),
    /بيانات الدخول غير صحيحة/,
  );

  // Verify email then login
  const verified = await authUseCases.verifyEmail(reg.demoVerificationToken ?? 'token');
  assert.equal(verified.verified, true);

  const session = await authUseCases.login({
    email: 'tareq@yemendevs.org',
    password: 'SecurePassword2026!',
  });
  assert.equal(session.user.username, 'tareq_aden');

  // ProfileUseCases rejects invalid magic bytes on avatar upload
  await assert.rejects(
    () =>
      profileUseCases.uploadAvatar(session.user.id, {
        bytes: new TextEncoder().encode('not-an-image-at-all'),
        fileName: 'evil.png',
        mimeType: 'image/png',
      }),
    /صيغة الصورة غير صالحة/,
  );

  // Private profile returns null
  const privateProfile = await profileUseCases.getPublicProfile('private_dev');
  assert.equal(privateProfile, null);

  // Update profile
  const updated = await profileUseCases.updateProfile('demo-user-1', {
    displayName: 'طارق المحدث',
    bio: 'مطور أنظمة موزعة',
  });
  assert.equal(updated.displayName, 'طارق المحدث');
});

test('LocalStorageBioDraftAdapter safely handles non-browser environment and clears drafts', () => {
  const adapter = new LocalStorageBioDraftAdapter();
  adapter.saveBioDraft('مسودة سيرة ذاتية');
  assert.equal(adapter.loadBioDraft(), null); // window is undefined in Node test runner
  adapter.clearBioDraft();
});

const hasLocalSupabase = Boolean(process.env.SUPABASE_INTEGRATION_TEST && process.env.VITE_SUPABASE_URL);

test(
  'Live Supabase integration test (requires running local Supabase instance)',
  { skip: !hasLocalSupabase },
  async () => {
    const res = await fetch(`${process.env.VITE_SUPABASE_URL}/rest/v1/profiles?select=id&limit=1`, {
      headers: {
        apikey: process.env.VITE_SUPABASE_ANON_KEY || '',
      },
    });
    assert.ok(res.ok);
  },
);
