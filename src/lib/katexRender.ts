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

function hasBareVietnameseText(text: string): boolean {
  const withoutLatexText = text.replace(/\\text\{[^}]*\}/g, '');
  return VIETNAMESE_LETTER_RE.test(withoutLatexText);
}

/**
 * Formats safe inline math subscripts/superscripts (e.g. U_d, m_a, u_{AN}, |u_{D,AK}|_max, e^{...})
 * on already HTML-escaped prose without mangling multi-letter identifiers.
 */
function formatInlineMathMarkup(escapedText: string): string {
  return escapedText
    .replace(/([A-Za-zΔÛα-ωΑ-Ω|])_\{([^}]+)\}/g, '$1<sub>$2</sub>')
    .replace(/([A-Za-z0-9)])\^\{([^}]+)\}/g, '$1<sup>$2</sup>')
    .replace(
      /(^|[^A-Za-z_])((?:PF|Δ[A-Za-z]|[A-Za-zΔÛα-ωΑ-Ω])|\|)_([A-Za-z0-9]+(?:,[A-Za-z0-9]+)*)(?![A-Za-z0-9_])/g,
      '$1$2<sub>$3</sub>',
    );
}

/**
 * Heuristic to detect if an option string (e.g. in formula_questions.json) is a pure LaTeX expression
 * rather than plain Vietnamese prose/number.
 */
export function looksLikeLatex(text: string): boolean {
  if (!text) return false;
  if (hasBareVietnameseText(text)) return false;
  if (/\\[a-zA-Z]+/.test(text)) return true;
  if (/[_^]{/.test(text) || /[A-Za-z]_[A-Za-z0-9]/.test(text)) return true;
  if (/[=<>]\s*[-+\\A-Za-z0-9]/.test(text)) {
    return true;
  }
  return false;
}

/**
 * Renders option text: uses KaTeX if it contains pure LaTeX math syntax (or when sibling options are math
 * and this option is a pure math formula without Vietnamese prose), otherwise renders rich inline prose.
 */
export function renderOptionHtml(text: string, siblingHasLatex = false): string {
  if (looksLikeLatex(text)) {
    return renderLatex(text, false);
  }
  if (siblingHasLatex && !VIETNAMESE_LETTER_RE.test(text) && !/\s(Hz|V|A|W|Ω)\b/.test(text)) {
    return renderLatex(text, false);
  }
  return renderRichText(text);
}

/**
 * Renders plain text with inline $...$ LaTeX segments and clean subscript/superscript formatting,
 * escaping all raw HTML outside math spans.
 */
export function renderRichText(text: string): string {
  if (!text.includes('$')) {
    return formatInlineMathMarkup(escapeHtml(text));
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
      return formatInlineMathMarkup(escapeHtml(part));
    })
    .join('');
}
