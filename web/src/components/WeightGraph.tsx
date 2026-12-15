import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { WeightEntry } from '../api/entries'
import { shortDate } from '../dates'
import { buildGraph, nearestPoint, RANGES } from '../graph'
import { kgToLb } from '../units'

type Props = { weights: WeightEntry[]; today: string }

// The drawing's own units. The browser scales it to fit the phone's width.
const WIDTH = 388
const HEIGHT = 210
const LEFT = 34 // room for the weights up the side
const RIGHT = 10
const TOP = 10
const BOTTOM = 26 // room for the dates

const monthYear = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })

export function WeightGraph({ weights, today }: Props) {
  const [range, setRange] = useState(RANGES[1])
  const [picked, setPicked] = useState<number | null>(null) // the point being read, if any

  const graph = buildGraph(weights, range.days, today)

  return (
    <section className="graph" aria-label="Weight graph">
      <div className="ranges" role="group" aria-label="Time range">
        {RANGES.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-label={option.name}
            aria-pressed={option === range}
            onClick={() => {
              setRange(option)
              setPicked(null)
            }}
          >
            {option.label}
          </button>
        ))}
      </div>
      {graph ? drawing() : <p className="graph-empty">No weights in this range.</p>}
    </section>
  )

  function drawing() {
    if (!graph) return null
    const { points, ticks, days } = graph

    // Turn a day and a weight into a place on the drawing. Up is smaller in SVG, hence the flip.
    const lowest = ticks[0]
    const highest = ticks[ticks.length - 1]
    const x = (day: number) => LEFT + (day / days) * (WIDTH - LEFT - RIGHT)
    const y = (lb: number) => TOP + ((highest - lb) / (highest - lowest)) * (HEIGHT - TOP - BOTTOM)

    const line = points.map((point) => `${x(point.day).toFixed(1)},${y(point.lb).toFixed(1)}`).join(' ')
    // Dots help when there are few. With many they would hide the line, so only the last gets one.
    const dots = points.length <= 31 ? points : points.slice(-1)
    const selected = picked === null ? null : points[picked]
    const asDate = (date: string) => (days > 300 ? monthYear.format(Date.parse(date)) : shortDate(date))

    function handlePointer(event: PointerEvent<SVGSVGElement>) {
      const box = event.currentTarget.getBoundingClientRect()
      const place = ((event.clientX - box.left) / box.width) * WIDTH
      setPicked(nearestPoint(points, ((place - LEFT) / (WIDTH - LEFT - RIGHT)) * days))
    }

    function handleKey(event: KeyboardEvent) {
      const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
      if (step === 0) return
      event.preventDefault()
      setPicked(Math.max(0, Math.min(points.length - 1, (picked ?? points.length) + step)))
    }

    return (
      <>
        {/* Above the drawing, where a finger can't cover it. */}
        <p className="graph-reading" aria-live="polite">
          {selected ? <><strong>{selected.lb} lb</strong> {selected.label}</> : summary()}
        </p>
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label={`Weight over ${range.name}. Use the left and right arrow keys to read each point.`}
          tabIndex={0}
          onPointerDown={handlePointer}
          onPointerMove={handlePointer}
          // A mouse moving away clears the reading. After a touch it stays, so you can read it.
          onPointerLeave={(event) => event.pointerType === 'mouse' && setPicked(null)}
          onKeyDown={handleKey}
          onBlur={() => setPicked(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line className="graph-grid" x1={LEFT} x2={WIDTH - RIGHT} y1={y(tick)} y2={y(tick)} />
              <text className="graph-label" x={LEFT - 8} y={y(tick)} dy="0.35em" textAnchor="end">{tick}</text>
            </g>
          ))}
          <text className="graph-label" x={LEFT} y={HEIGHT - 6}>{asDate(graph!.start)}</text>
          <text className="graph-label" x={WIDTH - RIGHT} y={HEIGHT - 6} textAnchor="end">{asDate(graph!.end)}</text>

          {selected && <line className="graph-cursor" x1={x(selected.day)} x2={x(selected.day)} y1={TOP} y2={HEIGHT - BOTTOM} />}
          <polyline className="graph-line" points={line} />
          {dots.map((point) => <circle key={point.label} className="graph-dot" cx={x(point.day)} cy={y(point.lb)} r={4} />)}
          {selected && <circle className="graph-dot" cx={x(selected.day)} cy={y(selected.lb)} r={6} />}
        </svg>
        {graph!.average && <p className="graph-note">Each point is the average for one {graph!.average}.</p>}
      </>
    )
  }

  // The change across the range, from real weigh-ins rather than averages.
  function summary() {
    const inRange = weights.filter((entry) => entry.date >= graph!.start)
    const first = kgToLb(inRange[0].weightKg)
    const last = kgToLb(inRange[inRange.length - 1].weightKg)
    if (inRange.length === 1) return 'One weight in this range. Two make a line.'
    const change = Math.round((last - first) * 10) / 10
    return change === 0
      ? <>No change, still <strong>{last} lb</strong></>
      : <><strong>{change < 0 ? 'Down' : 'Up'} {Math.abs(change)} lb</strong> from {first} to {last}</>
  }
}
