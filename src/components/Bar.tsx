

export const Bar = ({ pct }: { pct: number }) => {
  return (
    <div className="bar" aria-hidden="true">
      <div className="bar-fill" style={{ width: `${pct}%` }} />
    </div>
  )
}
