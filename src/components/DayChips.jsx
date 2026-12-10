import { DAYS } from '../helpers'

const TODAY = new Date().getDay()

// labels="letter" shows S M T W..., labels="short" shows Sun Mon Tue...
export default function DayChips({ day, setDay, labels = 'letter' }) {
  return (
    <div className={`day-chips ${labels}`} role="group" aria-label="Day of the week">
      {DAYS.map((name, i) => {
        const classes = ['day-chip']
        if (i === day) classes.push('selected')
        if (i === TODAY) classes.push('today')

        return (
          <button
            key={name}
            type="button"
            className={classes.join(' ')}
            onClick={() => setDay(i)}
            aria-label={i === TODAY ? `${name} (today)` : name}
            aria-pressed={i === day}
            title={name}
          >
            {labels === 'short' ? name.slice(0, 3) : name[0]}
          </button>
        )
      })}
    </div>
  )
}