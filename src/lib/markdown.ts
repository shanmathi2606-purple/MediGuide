import { Children, cloneElement, createElement, isValidElement, type ReactElement, type ReactNode } from 'react';

export function normalizeModelMarkdown(content: string): string {
  // Normalize line-break tag variants into a single token that we can safely
  // render as <br /> in controlled markdown components.
  return content.replace(/<br\s*\/?>/gi, '<br>');
}

const VOID_HTML_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

function splitBrTokens(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split('<br>');
  if (parts.length === 1) return [text];

  const output: ReactNode[] = [];
  parts.forEach((part, index) => {
    if (part) output.push(part);
    if (index < parts.length - 1) output.push(createElement('br', { key: `${keyPrefix}-br-${index}` }));
  });
  return output;
}

export function renderModelChildren(children: ReactNode, keyPrefix = 'root'): ReactNode {
  return Children.toArray(children).flatMap((child, childIndex) => {
    const childKeyPrefix = `${keyPrefix}-${childIndex}`;

    if (typeof child === 'string') {
      return splitBrTokens(child, childKeyPrefix);
    }

    if (isValidElement(child)) {
      const typedChild = child as ReactElement<{ children?: ReactNode }>;
      const tagName = typeof typedChild.type === 'string' ? typedChild.type.toLowerCase() : '';
      if (tagName && VOID_HTML_ELEMENTS.has(tagName)) {
        // Void elements (e.g., <br>) cannot receive children.
        return typedChild;
      }
      return cloneElement(typedChild, {
        children: renderModelChildren(typedChild.props.children, childKeyPrefix),
      });
    }

    return child;
  });
}
