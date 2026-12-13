import { Check } from 'lucide-react'

const STEPS = [
  { id: 1, label: 'Flight & Seats' },
  { id: 2, label: 'Passengers' },
  { id: 3, label: 'Payment' },
  { id: 4, label: 'Confirmation' },
]

export default function BookingSteps({ currentStep = 1 }) {
  return (
    <nav aria-label="Booking progress" className="mb-8">
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STEPS.map((step) => {
          const isCompleted = step.id < currentStep
          const isCurrent = step.id === currentStep
          return (
            <li
              key={step.id}
              className={[
                'flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm font-medium',
                isCurrent
                  ? 'border-sky-brand-500 bg-sky-brand-50 text-navy-900'
                  : isCompleted
                    ? 'border-success/30 bg-success-soft text-success'
                    : 'border-line bg-white text-muted',
              ].join(' ')}
              aria-current={isCurrent ? 'step' : undefined}
            >
              <span
                className={[
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  isCurrent
                    ? 'bg-sky-brand-500 text-white'
                    : isCompleted
                      ? 'bg-success text-white'
                      : 'bg-navy-100 text-navy-700',
                ].join(' ')}
              >
                {isCompleted ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : step.id}
              </span>
              <span className="truncate">{step.label}</span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
