import { escapeHtml } from '../escapeHtml'

describe('escapeHtml', () => {
  it('renders markup in a place name inert', () => {
    expect(escapeHtml('<img src=x onerror=alert(1)>')).toBe(
      '&lt;img src=x onerror=alert(1)&gt;',
    )
  })

  it('escapes ampersands and quotes', () => {
    expect(escapeHtml(`A & "B" 'C'`)).toBe('A &amp; &quot;B&quot; &#39;C&#39;')
  })

  it('leaves plain text unchanged', () => {
    expect(escapeHtml('Burnham Park')).toBe('Burnham Park')
  })
})
