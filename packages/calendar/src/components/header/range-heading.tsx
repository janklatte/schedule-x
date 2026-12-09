import { AppContext } from '../../utils/stateful/app-context'
import { useContext, useState } from 'preact/hooks'
import { DateRange } from '@schedule-x/shared/src/types/date-range'
import { InternalViewName } from '@schedule-x/shared/src/enums/calendar/internal-view.enum'
import {
  getMonthAndYearForSelectedDate,
  getMonthAndYearForDateRange,
} from '../../utils/stateless/range-heading'
import { useSignalEffect } from '@preact/signals'

export default function RangeHeading() {
  const $app = useContext(AppContext)

  const [currentHeading, setCurrentHeading] = useState<string>('' as string)

  useSignalEffect(() => {
    const view = $app.calendarState.view.value
    const range = $app.calendarState.range.value as DateRange | null

    if (
      view === InternalViewName.MonthGrid ||
      view === InternalViewName.Day ||
      view === InternalViewName.MonthAgenda
    ) {
      setCurrentHeading(getMonthAndYearForSelectedDate($app))
    } else if (range) {
      setCurrentHeading(
        getMonthAndYearForDateRange($app, range.start, range.end)
      )
    }
  })

  return <span className={'sx__range-heading'}>{currentHeading}</span>
}
