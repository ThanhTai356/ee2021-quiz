import katex from 'katex';

/**
 * Escapes HTML special characters to prevent XSS or broken DOM.
 */
export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders a pure LaTeX string safely using bundled local KaTeX.
 * Never alters or double-escapes slashes; trust: false; throwOnError: false.
 */
export function renderLatex(latex: string, displayMode = false): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
      output: 'html',
    });
  } catch {
    return `<code class="latex-fallback">${escapeHtml(latex)}</code>`;
  }
}

const VIETNAMESE_LETTER_RE = /[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]/i;

/**
 * Heuristic to detect if an option string (e.g. in formula_questions.json) is a LaTeX expression
 * rather than plain Vietnamese prose/number.
 */
export function looksLikeLatex(text: string): boolean {
  if (!text) return false;
  if (/\\[a-zA-Z]+/.test(text)) return true;
  if (/[_^]{/.test(text) || /[A-Za-z]_[A-Za-z0-9]/.test(text)) return true;
  if (/[=<>]\s*[-+\\A-Za-z0-9]/.test(text) && !VIETNAMESE_LETTER_RE.test(text)) {
    return true;
  }
  return false;
}

/**
 * Renders option text: uses KaTeX if it contains LaTeX math syntax (or when sibling options are math
 * and this option is a pure math formula without Vietnamese prose), otherwise safely escapes text.
 */
export function renderOptionHtml(text: string, siblingHasLatex = false): string {
  if (looksLikeLatex(text)) {
    return renderLatex(text, false);
  }
  if (siblingHasLatex && !VIETNAMESE_LETTER_RE.test(text) && !/\s(Hz|V|A|W|Ω)\b/.test(text)) {
    return renderLatex(text, false);
  }
  return escapeHtml(text);
}

/**
 * Renders plain text with inline $...$ LaTeX segments if present, escaping everything outside.
 */
export function renderRichText(text: string): string {
  if (!text.includes('$')) {
    return escapeHtml(text);
  }
  const parts = text.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g);
  return parts
    .map((part) => {
      if (part.startsWith('$$') && part.endsWith('$$')) {
        return renderLatex(part.slice(2, -2), true);
      }
      if (part.startsWith('$') && part.endsWith('$')) {
        return renderLatex(part.slice(1, -1), false);
      }
      return escapeHtml(part);
    })
    .join('');
}
