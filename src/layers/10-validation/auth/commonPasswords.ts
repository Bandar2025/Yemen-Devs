// ==============================================================================
// Local Common Passwords Blacklist (SecLists-inspired top common passwords)
// Used by Layer 10 Validation (Section 6.1 Password Policy)
// ==============================================================================

const COMMON_PASSWORDS_LIST = [
  '123456',
  '123456789',
  '1234567890',
  '12345678',
  '1234567',
  'password',
  'password1',
  'password123',
  'password1234',
  'qwerty',
  'qwerty123',
  'qwertyuiop',
  '111111',
  '1111111111',
  '0000000000',
  '123123123',
  '123456123456',
  'abc1234567',
  'iloveyou12',
  'admin12345',
  'administrator',
  'letmein123',
  'welcome123',
  'monkey1234',
  'dragon1234',
  'sunshine12',
  'princess12',
  'football12',
  'baseball12',
  'superman12',
  'trustno123',
  'passw0rd12',
  'p@ssword12',
  'p@ssw0rd12',
  'yemen12345',
  'yemendevs1',
  'sanaa12345',
  'aden123456',
  'changeme12',
  'test123456',
  'user123456',
  'guest12345',
  'master1234',
  'shadow1234',
  'ashley1234',
  'bailey1234',
  'charlie123',
  'donald1234',
  'flower1234',
  'freedom123',
  'hannah1234',
  'hunter1234',
  'jennifer12',
  'jessica123',
  'jordan1234',
  'joshua1234',
  'killer1234',
  'lovely1234',
  'loving1234',
  'matthew123',
  'michael123',
  'nicole1234',
  'pepper1234',
  'purple1234',
  'qazwsxedc1',
  '1qaz2wsx3e',
  'zaq12wsx3e',
  'asdfghjkl1',
  'zxcvbnm123',
];

export const COMMON_PASSWORDS = new Set<string>(COMMON_PASSWORDS_LIST);

export function isCommonPassword(password: string): boolean {
  const normalized = password.trim().toLowerCase();
  if (COMMON_PASSWORDS.has(normalized)) {
    return true;
  }
  // Reject repeated single character or pure sequential digits
  if (/^(.)\1{9,}$/.test(normalized)) {
    return true;
  }
  if ('01234567890123456789'.includes(normalized)) {
    return true;
  }
  if ('abcdefghijklmnopqrstuvwxyz'.includes(normalized)) {
    return true;
  }
  return false;
}
