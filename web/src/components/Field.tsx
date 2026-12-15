import type { ReactNode } from 'react'

type Props = {
  label: string
  hint?: string
  error?: string
  // True when the field has several controls (feet and inches, or a set of choices).
  group?: boolean
  children: ReactNode
}

// A label, its input, and the error under it if there is one.
export function Field({ label, hint, error, group = false, children }: Props) {
  // Tapping a <label> moves to its input. With several inputs, HTML wants <fieldset> and <legend>.
  const Box = group ? 'fieldset' : 'label'
  const Title = group ? 'legend' : 'span'

  return (
    <Box className="field">
      <Title className="field-label">{label}</Title>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error" role="alert">{error}</span>}
    </Box>
  )
}
