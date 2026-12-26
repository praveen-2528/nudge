export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export function formatErrorCategoryLabel(cat: string): string {
  switch (cat) {
    case 'omission':
      return 'Omission'
    case 'leftover':
      return 'Left-over Matter'
    case 'addition':
      return 'Addition'
    case 'repetition':
      return 'Repetition'
    case 'substitution':
      return 'Substitution'
    case 'incomplete':
      return 'Incomplete Word'
    case 'abbreviation':
      return 'Abbreviation / Expansion'
    case 'all_caps':
      return 'ALL CAPS'
    case 'spelling':
      return 'Spelling Error'
    case 'singular_plural':
      return 'Singular / Plural'
    case 'capitalization':
      return 'Capitalization'
    case 'punctuation':
      return 'Punctuation'
    case 'acceptable_variation':
      return 'Acceptable Variation'
    case 'info_punctuation':
      return 'Minor Punctuation Note'
    default:
      return cat
  }
}
