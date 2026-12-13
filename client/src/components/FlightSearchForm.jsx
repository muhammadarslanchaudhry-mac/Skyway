import { useEffect, useId, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight,
  CalendarDays,
  ChevronDown,
  CircleAlert,
  Minus,
  Plus,
  PlaneLanding,
  PlaneTakeoff,
  Search,
  Users,
} from 'lucide-react'
import { airports, cabinClasses, passengerLimits } from '../data/flights.js'
import { useBooking } from '../context/BookingContext.jsx'
import { addDays, todayInputDate, toInputDate } from '../utils/format.js'
import { defaultSearch, passengerSummary, searchToQuery } from '../utils/search.js'

const fieldOrder = ['from', 'to', 'departDate', 'returnDate']

function validate(values) {
  const errors = {}
  const today = todayInputDate()

  if (!values.from) errors.from = 'Choose where you are flying from.'
  if (!values.to) errors.to = 'Choose where you are flying to.'
  else if (values.to === values.from) errors.to = 'Your destination must be different from your departure city.'

  // YYYY-MM-DD strings sort the same way as the dates they hold, so plain comparison works.
  if (!values.departDate) errors.departDate = 'Choose a departure date.'
  else if (values.departDate < today) errors.departDate = 'Departure date cannot be in the past.'

  if (values.tripType === 'round') {
    if (!values.returnDate) errors.returnDate = 'Choose a return date.'
    else if (values.departDate && values.returnDate < values.departDate) {
      errors.returnDate = 'Return date must be on or after the departure date.'
    }
  }

  return errors
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          <CircleAlert className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 truncate text-xs text-muted">{hint}</p>
      )}
    </div>
  )
}

function AirportSelect({ id, value, onChange, error, icon: Icon, placeholder }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-3 h-[18px] w-[18px] -translate-y-1/2 text-navy-400" aria-hidden="true" />
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="field-control appearance-none pr-9 pl-10"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        <option value="">{placeholder}</option>
        {airports.map((airport) => (
          <option key={airport.code} value={airport.code}>
            {airport.city} ({airport.code})
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden="true" />
    </div>
  )
}

function Counter({ label, description, value, min, max, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p className="text-sm font-semibold text-navy-900">{label}</p>
        <p className="text-xs text-muted">{description}</p>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange(value - 1)}
          disabled={value <= min}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-navy-200 text-navy-800 hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label={`Remove one ${label.toLowerCase()}`}
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <span className="w-5 text-center text-sm font-semibold tabular-nums" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          disabled={value >= max}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-navy-200 text-navy-800 hover:bg-navy-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label={`Add one ${label.toLowerCase()}`}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function PassengerPicker({ id, values, onChange }) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)
  const buttonRef = useRef(null)
  const panelId = `${id}-panel`

  useEffect(() => {
    if (!open) return undefined

    const onPointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const { adults, children, infants } = values
  const seatsLeft = passengerLimits.maxTotal - adults - children

  // Airlines seat one infant on each adult's lap, so infants can never outnumber adults.
  const setAdults = (next) => onChange({ adults: next, infants: Math.min(infants, next) })

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        id={id}
        ref={buttonRef}
        type="button"
        className="relative flex h-10 w-full items-center rounded-lg border border-navy-200 bg-white pr-9 pl-9 text-left text-sm font-medium text-navy-900 hover:border-navy-300 focus:border-sky-brand-500 focus:ring-2 focus:ring-sky-brand-100 focus:outline-none sm:w-auto sm:min-w-44"
        aria-label={`Passengers: ${passengerSummary(values)}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <Users className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden="true" />
        <span className="truncate">{passengerSummary(values)}</span>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden="true" />
      </button>

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label="Choose passengers"
          className="absolute left-0 z-30 mt-2 w-[min(20rem,calc(100vw-2.5rem))] rounded-card border border-line bg-white p-4 shadow-raised sm:right-0 sm:left-auto"
        >
          <div className="divide-y divide-line">
            <Counter
              label="Adults"
              description="12 years and over"
              value={adults}
              min={passengerLimits.adults.min}
              max={Math.min(passengerLimits.adults.max, adults + seatsLeft)}
              onChange={setAdults}
            />
            <Counter
              label="Children"
              description="2 to 11 years"
              value={children}
              min={passengerLimits.children.min}
              max={Math.min(passengerLimits.children.max, children + seatsLeft)}
              onChange={(next) => onChange({ children: next })}
            />
            <Counter
              label="Infants"
              description="Under 2, seated on an adult's lap"
              value={infants}
              min={passengerLimits.infants.min}
              max={Math.min(passengerLimits.infants.max, adults)}
              onChange={(next) => onChange({ infants: next })}
            />
          </div>
          <p className="mt-2 text-xs text-muted">Up to 9 seats per booking. One infant per adult.</p>
          <button
            type="button"
            className="btn btn-primary mt-4 w-full"
            onClick={() => {
              setOpen(false)
              buttonRef.current?.focus()
            }}
          >
            Done
          </button>
        </div>
      )}
    </div>
  )
}

export default function FlightSearchForm({ initialValues }) {
  const navigate = useNavigate()
  const { setSearch } = useBooking()
  const formId = useId()
  const [values, setValues] = useState(() => ({ ...defaultSearch(), ...initialValues }))
  const [errors, setErrors] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const today = todayInputDate()

  const ids = {
    from: `${formId}-from`,
    to: `${formId}-to`,
    departDate: `${formId}-depart`,
    returnDate: `${formId}-return`,
    passengers: `${formId}-passengers`,
    cabin: `${formId}-cabin`,
  }

  const update = (changes) => {
    const next = { ...values, ...changes }

    // Keep the return date valid when the departure date moves past it.
    if (changes.departDate && next.tripType === 'round' && next.returnDate && next.returnDate < next.departDate) {
      const [y, m, d] = next.departDate.split('-').map(Number)
      next.returnDate = toInputDate(addDays(new Date(y, m - 1, d), 7))
    }

    setValues(next)
    // After the first submit, re-check as the user fixes things so errors clear right away.
    if (submitted) setErrors(validate(next))
  }

  const setTripType = (tripType) => {
    if (tripType === 'round' && !values.returnDate) {
      const [y, m, d] = (values.departDate || today).split('-').map(Number)
      update({ tripType, returnDate: toInputDate(addDays(new Date(y, m - 1, d), 7)) })
    } else {
      update({ tripType })
    }
  }

  const swapAirports = () => update({ from: values.to, to: values.from })

  const handleSubmit = (event) => {
    event.preventDefault()
    const nextErrors = validate(values)
    setErrors(nextErrors)
    setSubmitted(true)

    const firstInvalid = fieldOrder.find((field) => nextErrors[field])
    if (firstInvalid) {
      document.getElementById(ids[firstInvalid])?.focus()
      return
    }

    const search = values.tripType === 'oneway' ? { ...values, returnDate: '' } : values
    setSearch(search)
    navigate(`/flights?${searchToQuery(search)}`)
  }

  const fromAirport = airports.find((airport) => airport.code === values.from)
  const toAirport = airports.find((airport) => airport.code === values.to)
  const errorCount = Object.keys(errors).length

  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Search flights">
      {/* Trip type and cabin class */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <fieldset>
          <legend className="sr-only">Trip type</legend>
          <div className="inline-flex rounded-lg bg-navy-50 p-1">
            {[
              { value: 'round', label: 'Round trip' },
              { value: 'oneway', label: 'One way' },
            ].map((option) => (
              <label
                key={option.value}
                className={[
                  'cursor-pointer rounded-md px-4 py-2 text-sm font-semibold transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-sky-brand-500',
                  values.tripType === option.value ? 'bg-white text-navy-900 shadow-sm' : 'text-navy-600 hover:text-navy-900',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name={`${formId}-trip`}
                  value={option.value}
                  checked={values.tripType === option.value}
                  onChange={() => setTripType(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center">
          <PassengerPicker id={ids.passengers} values={values} onChange={(changes) => update(changes)} />
          <div className="relative">
            <label htmlFor={ids.cabin} className="sr-only">
              Travel class
            </label>
            <select
              id={ids.cabin}
              value={values.cabin}
              onChange={(event) => update({ cabin: event.target.value })}
              className="h-10 w-full appearance-none rounded-lg border border-navy-200 bg-white pr-9 pl-3 text-sm font-medium text-navy-900 hover:border-navy-300 focus:border-sky-brand-500 focus:ring-2 focus:ring-sky-brand-100 focus:outline-none sm:w-auto"
            >
              {cabinClasses.map((cabin) => (
                <option key={cabin.value} value={cabin.value}>
                  {cabin.label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-navy-400" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Main fields */}
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div className="relative grid gap-4 sm:grid-cols-2 md:col-span-2 xl:col-span-1">
          <Field
            id={ids.from}
            label="From"
            error={errors.from}
            hint={fromAirport ? `${fromAirport.name}, ${fromAirport.country}` : 'Departure airport'}
          >
            <AirportSelect
              id={ids.from}
              value={values.from}
              onChange={(from) => update({ from })}
              error={errors.from}
              icon={PlaneTakeoff}
              placeholder="Select departure"
            />
          </Field>

          <button
            type="button"
            onClick={swapAirports}
            className="absolute top-[86px] right-4 z-10 flex h-9 w-9 rotate-90 items-center justify-center rounded-full border border-navy-200 bg-white text-navy-700 shadow-sm hover:bg-navy-50 hover:text-navy-900 sm:top-[30px] sm:right-auto sm:left-1/2 sm:-translate-x-1/2 sm:rotate-0"
            aria-label="Swap departure and destination"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <Field
            id={ids.to}
            label="To"
            error={errors.to}
            hint={toAirport ? `${toAirport.name}, ${toAirport.country}` : 'Destination airport'}
          >
            <AirportSelect
              id={ids.to}
              value={values.to}
              onChange={(to) => update({ to })}
              error={errors.to}
              icon={PlaneLanding}
              placeholder="Select destination"
            />
          </Field>
        </div>

        <Field id={ids.departDate} label="Departure" error={errors.departDate}>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute top-1/2 left-3 h-[18px] w-[18px] -translate-y-1/2 text-navy-400" aria-hidden="true" />
            <input
              id={ids.departDate}
              type="date"
              value={values.departDate}
              min={today}
              onChange={(event) => update({ departDate: event.target.value })}
              className="field-control pl-10"
              aria-invalid={Boolean(errors.departDate)}
              aria-describedby={errors.departDate ? `${ids.departDate}-error` : undefined}
            />
          </div>
        </Field>

        {values.tripType === 'round' ? (
          <Field id={ids.returnDate} label="Return" error={errors.returnDate}>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute top-1/2 left-3 h-[18px] w-[18px] -translate-y-1/2 text-navy-400" aria-hidden="true" />
              <input
                id={ids.returnDate}
                type="date"
                value={values.returnDate}
                min={values.departDate || today}
                onChange={(event) => update({ returnDate: event.target.value })}
                className="field-control pl-10"
                aria-invalid={Boolean(errors.returnDate)}
                aria-describedby={errors.returnDate ? `${ids.returnDate}-error` : undefined}
              />
            </div>
          </Field>
        ) : (
          <div className="min-w-0">
            <span className="field-label" aria-hidden="true">
              Return
            </span>
            <button
              type="button"
              onClick={() => setTripType('round')}
              className="flex h-12 w-full items-center gap-2 rounded-lg border border-dashed border-navy-300 px-3 text-sm font-medium text-navy-600 hover:border-sky-brand-500 hover:text-sky-brand-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add return flight
            </button>
          </div>
        )}

        <div className="md:col-span-2 xl:col-span-1">
          {/* On one row the button sits under an empty label slot so it lines up with the inputs. */}
          <div className="xl:pt-[22px]">
            <button type="submit" className="btn btn-accent h-12 w-full px-6 text-base">
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
              Search Flights
            </button>
          </div>
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {submitted && errorCount > 0 ? `Please fix ${errorCount} ${errorCount === 1 ? 'field' : 'fields'} to search.` : ''}
      </p>
    </form>
  )
}
