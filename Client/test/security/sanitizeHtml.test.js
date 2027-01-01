import { htmlToPlainText, sanitizeHtml } from '../../src/utils/sanitizeHtml';

describe('HTML sanitization', () => {
  it('removes scripts, event handlers, and unsafe containers', () => {
    const result = sanitizeHtml(
      '<p onclick="steal()">Keep me<script>alert(1)</script></p><iframe src="https://evil.example"></iframe>'
    );

    expect(result).toBe('<p>Keep me</p>');
    expect(result).not.toMatch(/script|iframe|onclick|steal/i);
  });

  it('removes javascript links and images while preserving harmless text', () => {
    const result = sanitizeHtml(
      '<a href="javascript:alert(1)">Click</a><img src="javascript:alert(2)" alt="unsafe">'
    );
    const document = new DOMParser().parseFromString(result, 'text/html');

    expect(document.body.textContent).toBe('Click');
    expect(document.querySelector('a').hasAttribute('href')).toBe(false);
    expect(document.querySelector('img')).toBeNull();
  });

  it('keeps safe links and uploaded images with safe browser attributes', () => {
    const result = sanitizeHtml(
      '<a href="https://example.com" onclick="steal()">Site</a><img src="/uploads/photo.png" alt="Photo">'
    );
    const document = new DOMParser().parseFromString(result, 'text/html');

    expect(document.querySelector('a').getAttribute('rel')).toBe(
      'noopener noreferrer'
    );
    expect(document.querySelector('a').getAttribute('target')).toBe('_blank');
    expect(document.querySelector('a').hasAttribute('onclick')).toBe(false);
    expect(document.querySelector('img').getAttribute('src')).toBe(
      '/uploads/photo.png'
    );
    expect(document.querySelector('img').getAttribute('loading')).toBe('lazy');
  });

  it('converts HTML to plain text and handles non-string input safely', () => {
    expect(htmlToPlainText('<p>Hello <strong>world</strong></p>')).toBe('Hello world');
    expect(sanitizeHtml(null)).toBe('');
    expect(htmlToPlainText({ html: 'unexpected' })).toBe('');
  });
});
