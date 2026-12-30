const locale = 'es-MX'

const number = (digits: number) =>
  new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })

const n0 = number(0)
const n1 = number(1)
const n2 = number(2)
const dateLong = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' })
const dateShort = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric' })
const dateTime = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })

const DAY = 86_400_000

export const format = {
  integer: (value: number) => n0.format(value),
  meters: (value: number) => `${n2.format(value)} m`,
  area: (value: number) => `${n2.format(value)} m²`,
  centimeters: (value: number) => `${n1.format(value)} cm`,
  signedCentimeters: (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${n1.format(Math.abs(value))} cm`,
  degrees: (value: number) => `${n1.format(value).replace('-', '−')}°`,
  celsius: (value: number) => `${n1.format(value)} °C`,
  percent: (value: number) => `${n0.format(value)} %`,
  decimal: (value: number) => n2.format(value),
  date: (iso: string) => dateLong.format(new Date(iso)),
  dateShort: (iso: string) => dateShort.format(new Date(iso)),
  dateTime: (iso: string) => dateTime.format(new Date(iso)),
  /** «hoy», «ayer», «hace 4 días»; a partir de un mes, la fecha. */
  ago: (iso: string) => {
    const start = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
    const days = Math.round((start(new Date(iso)) - start(new Date())) / DAY)
    return days < -30 ? dateShort.format(new Date(iso)) : relative.format(days, 'day')
  },
  coordinates: (lat: number, lng: number) =>
    `${Math.abs(lat).toFixed(5)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lng).toFixed(5)}° ${lng >= 0 ? 'E' : 'O'}`,
}

/** «1 lado», «3 lados» */
export function plural(count: number, one: string, many: string) {
  return `${format.integer(count)} ${count === 1 ? one : many}`
}
