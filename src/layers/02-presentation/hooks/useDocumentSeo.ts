import { useEffect } from 'react';

export interface DocumentSeoOptions {
  readonly title: string;
  readonly description: string;
  readonly path?: string;
}

const SITE_ORIGIN = 'https://yemen-devs.vercel.app';
const BRAND_SUFFIX = 'Yemen Devs — ملتقى مبرمجي اليمن';

function setMetaContent(selector: string, content: string): void {
  const el = document.querySelector(selector);
  if (el instanceof HTMLMetaElement) {
    el.setAttribute('content', content);
  }
}

export function applyDocumentSeo(options: DocumentSeoOptions): void {
  if (typeof document === 'undefined') return;

  const cleanTitle = options.title.includes('Yemen Devs')
    ? options.title
    : `${options.title} | ${BRAND_SUFFIX}`;
  const cleanDescription = options.description.trim();
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : SITE_ORIGIN;
  const targetPath =
    options.path ??
    (typeof window !== 'undefined' ? window.location.pathname || '/' : '/');
  const normalizedPath = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
  const canonicalUrl = `${origin}${normalizedPath}`;

  document.title = cleanTitle;
  setMetaContent('meta[name="description"]', cleanDescription);
  setMetaContent('meta[property="og:title"]', cleanTitle);
  setMetaContent('meta[property="og:description"]', cleanDescription);
  setMetaContent('meta[property="og:url"]', canonicalUrl);
  setMetaContent('meta[name="twitter:title"]', cleanTitle);
  setMetaContent('meta[name="twitter:description"]', cleanDescription);

  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical instanceof HTMLLinkElement) {
    canonical.setAttribute('href', canonicalUrl);
  }
}

export function useDocumentSeo(options: DocumentSeoOptions): void {
  useEffect(() => {
    applyDocumentSeo(options);
  }, [options.title, options.description, options.path]);
}
