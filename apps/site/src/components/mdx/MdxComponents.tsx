import type { AnchorHTMLAttributes, ReactNode } from 'react';
import { MDXProvider } from '@mdx-js/react';
import { Link } from 'react-router-dom';
import { CodeBlock } from './CodeBlock';
import { useLocale } from '../../hooks/useLocale';

function MdxAnchor({ href, children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const { localePath } = useLocale();

  if (!href) return <a {...rest}>{children}</a>;

  // Hash-only or non-http schemes (mailto:, tel:) — render as native anchor.
  if (href.startsWith('#') || /^[a-z]+:/i.test(href)) {
    return <a href={href} {...rest}>{children}</a>;
  }

  // Absolute internal path (e.g. "/docs/troubleshoot/origin-not-allowed"):
  // prepend the active locale and route through the SPA so the click does not
  // trigger a full page reload that would hit the redirect handler.
  if (href.startsWith('/')) {
    return <Link to={localePath(href)} {...rest}>{children}</Link>;
  }

  // A sibling MDX article is relative to the document directory.
  const target = new URL(href, window.location.href);
  return <Link to={target.pathname + target.search + target.hash} {...rest}>{children}</Link>;
}

const components = {
  pre: CodeBlock,
  a: MdxAnchor,
};

export function MdxComponentsProvider({ children }: { children: ReactNode }) {
  return <MDXProvider components={components}>{children}</MDXProvider>;
}
