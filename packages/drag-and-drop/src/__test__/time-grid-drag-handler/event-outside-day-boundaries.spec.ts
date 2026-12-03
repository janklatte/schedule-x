import {
  beforeEach,
  describe,
  expect,
  it,
} from '@schedule-x/shared/src/utils/stateless/testing/unit/unit-testing-library.impl'
import { __createAppWithViews__ } from '@schedule-x/calendar/src/utils/stateless/testing/__create-app-with-views__'
import CalendarEventBuilder from '@schedule-x/shared/src/utils/stateless/calendar/calendar-event/calendar-event.builder'
import { Mock, vi } from 'vitest'
import TimeGridDragHandlerImpl from '../../time-grid-drag-handler.impl'
import CalendarAppSingleton from '@schedule-x/shared/src/interfaces/calendar/calendar-app-singleton'
import { deepCloneEvent } from '@schedule-x/shared/src'
import { waitFor } from '@testing-library/preact'
import { dragEventNQuarters, getEventWithId } from './utils'
import 'temporal-polyfill/global'

const PIXEL_PER_QUARTER_IN_10_HOUR_GRID = 40

const at = (time: string) =>
  Temporal.ZonedDateTime.from(`2024-02-02T${time}:00+00:00[UTC]`)

describe('Dragging an event in a day with boundaries 08:00 to 18:00', () => {
  let $app: CalendarAppSingleton
  let clickEvent: MouseEvent
  let updateCopyFn: Mock
  let copyElement: HTMLDivElement
  const dayBoundariesDateTime = { start: at('08:00'), end: at('18:00') }

  const startDrag = (start: string, end: string, resourceId?: string) => {
    const calendarEvent = new CalendarEventBuilder(
      $app.config,
      1,
      at(start),
      at(end)
    ).build()
    calendarEvent.resourceId = resourceId
    $app.calendarEvents.list.value = [calendarEvent]
    const eventCopy = deepCloneEvent(calendarEvent, $app)
    new TimeGridDragHandlerImpl(
      $app,
      clickEvent,
      eventCopy,
      updateCopyFn,
      dayBoundariesDateTime,
      25
    )
    return eventCopy
  }

  const drag = (quarters: number, direction: 'up' | 'down') =>
    dragEventNQuarters(
      clickEvent,
      quarters,
      direction,
      PIXEL_PER_QUARTER_IN_10_HOUR_GRID
    )

  beforeEach(() => {
    $app = __createAppWithViews__({
      selectedDate: Temporal.PlainDate.from('2024-02-02'),
      timezone: 'UTC',
      dayBoundaries: { start: '08:00', end: '18:00' },
      resources: new Map([
        ['r1', 'Leihwagen'],
        ['r2', 'Udo'],
      ]),
    })
    $app.calendarState.range.value = {
      start: at('08:00'),
      end: at('18:00'),
    }
    copyElement = document.createElement('div')
    $app.elements.calendarWrapper = {
      querySelector: (selector: string) => {
        if (selector === '.sx__time-grid-day')
          return { clientWidth: 100 } as HTMLDivElement
        if (selector === '.sx__resource-week-date-axis')
          return document.createElement('div')
        if (selector.startsWith('#time-grid-event-copy-')) return copyElement
      },
    } as HTMLDivElement
    clickEvent = { clientX: 1000, clientY: 1000 } as MouseEvent
    updateCopyFn = vi.fn()
  })

  it('moves an event ending after the day boundary up from the first step, keeping its length', async () => {
    const eventCopy = startDrag('14:00', '18:30')

    drag(1, 'up')
    expect(eventCopy.start).toEqual(at('13:45'))
    expect(eventCopy.end).toEqual(at('18:15'))

    drag(2, 'up')
    expect(eventCopy.start).toEqual(at('13:30'))
    expect(eventCopy.end).toEqual(at('18:00'))

    document.dispatchEvent(new MouseEvent('mouseup'))
    await waitFor(() => {
      expect(getEventWithId(1, $app)?.start).toEqual(at('13:30'))
      expect(getEventWithId(1, $app)?.end).toEqual(at('18:00'))
    })
  })

  it('does not move an event ending after the day boundary further down', () => {
    const eventCopy = startDrag('14:00', '18:30')

    drag(1, 'down')

    expect(eventCopy.start).toEqual(at('14:00'))
    expect(eventCopy.end).toEqual(at('18:30'))
  })

  it('still does not drag an event inside the day past the day boundary', () => {
    const eventCopy = startDrag('17:00', '18:00')

    drag(1, 'down')

    expect(eventCopy.start).toEqual(at('17:00'))
    expect(eventCopy.end).toEqual(at('18:00'))
  })

  it('moves an event ending after the day boundary to another resource on the same day', () => {
    const eventCopy = startDrag('08:00', '18:30', 'r1')

    document.dispatchEvent(
      new MouseEvent('mousemove', {
        clientX: clickEvent.clientX + 100,
        clientY: clickEvent.clientY,
      })
    )

    expect(eventCopy.resourceId).toBe('r2')
    expect(eventCopy.start).toEqual(at('08:00'))
    expect(eventCopy.end).toEqual(at('18:30'))
  })
})
