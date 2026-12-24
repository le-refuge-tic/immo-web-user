/* ── Tokens thème centralisés ── */
export function useTokens(isDark: boolean) {
  return {
    textPrimary:  'var(--h-text)',
    textSecond:   'var(--h-muted)',
    textMuted:    'var(--h-muted)',
    fieldBg:      isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
    fieldBdr:     'var(--h-border)',
    divider:      'var(--h-border)',
    cardBg:       'var(--h-surface)',
    cardBdr:      'var(--h-border)',
    sectionBg:    'var(--h-surface)',
    sectionBdr:   'var(--h-border)',
    pillIdle: {
      background: 'var(--h-surface)',
      border: '1px solid var(--h-border)',
      color: 'var(--h-muted)',
    } as React.CSSProperties,
    pillActive: {
      background: 'var(--h-active-bg)',
      border: '1px solid var(--h-active-bg)',
      color: 'var(--h-active-fg)',
    } as React.CSSProperties,
  }
}

export type Tokens = ReturnType<typeof useTokens>

/* ── Couleurs de la liste de suggestions (filtres mobiles) ── */
export function panelColors(isDark: boolean) {
  return {
    suggestBg:  'var(--h-surface)',
    suggestBdr: 'var(--h-border)',
    suggestRow: 'var(--h-border)',
    suggestHov: isDark ? 'rgba(75,107,255,0.14)' : 'rgba(75,107,255,0.08)',
  }
}
