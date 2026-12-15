type Props = {
  name: string
  value: string
  detail?: string
  // How full the bar is, from 0 to 1. Leave it out for rows without a bar.
  progress?: number
}

// One tracked thing on the home screen: its name, today's number, and a line of detail.
export function Row({ name, value, detail, progress }: Props) {
  return (
    <li className="row">
      <h2 className="row-name">{name}</h2>
      <p className="row-value">{value}</p>
      {detail && <p className="row-detail">{detail}</p>}
      {progress !== undefined && (
        // Hidden from screen readers, because the value already says the same thing in words.
        <div className="bar" aria-hidden="true">
          <div className="bar-fill" style={{ width: `${Math.min(progress, 1) * 100}%` }} />
        </div>
      )}
    </li>
  )
}
