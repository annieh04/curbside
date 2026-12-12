const TODAY = new Date().getDay() // 0 = Sunday ... 6 = Saturday

// The four choices. "value" is the day number saved when you click it.
const OPTIONS = [
  { label: 'Weekday', compact: 'Weekday', value: TODAY >= 1 && TODAY <= 5 ? TODAY : 1, matches: (d) => d >= 1 && d <= 5 },
  { label: 'Saturday', compact: 'Sat', value: 6, matches: (d) => d === 6 },
  { label: 'Sunday', compact: 'Sun', value: 0, matches: (d) => d === 0 },
]

// labels="short" gives the bordered search-page style; the default is the results-page style
export default function DayChips({ day, setDay, labels = 'letter' }) {
  return (
    <div className={`day-chips ${labels}`} role="group" aria-label="Day type">
      {OPTIONS.map((option) => {
        const classes = ['day-chip']
        if (option.matches(day)) classes.push('selected')
        if (option.matches(TODAY)) classes.push('today')

        return (
          <button
            key={option.label}
            type="button"
            className={classes.join(' ')}
            onClick={() => setDay(option.value)}
            aria-pressed={option.matches(day)}
            aria-label={option.label}
          >
            {/* Full names on the search page; shorter ones in the narrow results panel */}
            {labels === 'short' ? option.label : option.compact}
          </button>
        )
      })}
    </div>
  )
}