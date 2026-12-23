/* ── Tokens thème centralisés (mêmes surfaces que l'accueil) ── */
export function useTokens(isDark: boolean) {
  return {
    sidebarBg:      'var(--h-surface)',
    sidebarBdr:     'var(--h-border)',
    fieldBg:        isDark ? 'rgba(255,255,255,0.05)' : '#FFFFFF',
    fieldBdr:       'var(--h-border)',
    divider:        'var(--h-border)',
    textClr:        'var(--h-text)',
    labelClr:       'var(--h-muted)',
    pageBg:         'var(--h-page)',
    headerBg:       'var(--h-surface)',
    headerBdr:      'var(--h-border)',
    suggestBg:      'var(--h-surface)',
    suggestBdr:     'var(--h-border)',
    suggestHover:   isDark ? 'rgba(75,107,255,0.14)' : 'rgba(75,107,255,0.08)',
    pillIdle: {
      background: isDark ? 'rgba(255,255,255,0.05)' : 'var(--h-surface)',
      border: '1px solid var(--h-border)',
      color: 'var(--h-muted)',
    } as React.CSSProperties,
    pillActive: {
      background: 'var(--h-active-bg)',
      border: '1px solid var(--h-active-bg)',
      color: 'var(--h-active-fg)',
    } as React.CSSProperties,
    chipStyle: {
      background: 'rgba(75,107,255,0.10)',
      border: '1px solid rgba(75,107,255,0.30)',
      color: 'var(--tx-blue)',
    } as React.CSSProperties,
  }
}

export type Tokens = ReturnType<typeof useTokens>
