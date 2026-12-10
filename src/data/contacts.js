export const contactFields = [
  { key: 'email', label: '邮箱', maxLength: 254 },
  { key: 'instagram', label: 'Instagram', maxLength: 2048 },
  { key: 'xiaohongshu', label: '小红书', maxLength: 2048 },
  { key: 'bilibili', label: 'Bilibili', maxLength: 2048 },
  { key: 'website', label: '个人网站', maxLength: 2048 },
];

export function normalizeContact(key, input) {
  if (typeof input !== 'string') return null;
  const value = input.trim();
  if (!value) return '';

  if (key === 'email') {
    const email = value.replace(/^mailto:/i, '');
    return /^[^\s@<>:/?#]+@[a-z\d.-]+\.[a-z\d-]+$/i.test(email) ? email : null;
  }

  if (!/^https?:\/\//i.test(value)) return null;
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

export function getContacts(stored) {
  return Object.fromEntries(contactFields.map(({ key }) => {
    const fallback = key === 'email' ? 'hello@lleo.photo' : '';
    const value = Object.hasOwn(stored || {}, key) ? stored[key] : fallback;
    return [key, normalizeContact(key, value) ?? ''];
  }));
}
