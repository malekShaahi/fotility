import { translate, DEFAULT_LANGUAGE } from '@/i18n'

/**
 * Plain-language error messages.
 *
 * Non-technical people should never see "Request failed (500)" or
 * "Failed to fetch". This maps transport / server failures to short, human
 * sentences in the active language. Validation messages written by the
 * backend for 4xx responses (e.g. "Username already taken") are kept as-is,
 * because they are specific and actionable.
 */
const currentLanguage = () =>
  (typeof document !== 'undefined' && document.documentElement.lang) || DEFAULT_LANGUAGE

const tr = (key) => translate(currentLanguage(), key)

/** Message for a failure that happened before we got a usable response. */
export const networkErrorMessage = () => tr('errors.network')

/** Generic message for an HTTP status when the backend gave us nothing useful. */
export function messageForStatus(status) {
  if (status === 401) return tr('errors.unauthorized')
  if (status === 404) return tr('errors.notFound')
  if (status === 408 || status === 504) return tr('errors.timeout')
  if (status === 429) return tr('errors.rateLimited')
  if (status >= 500) return tr('errors.server')
  return tr('errors.generic')
}

/** True when the backend message is just transport noise, not user-facing copy. */
export const isTechnicalMessage = (message) =>
  !message ||
  /^request failed/i.test(message) ||
  /failed to fetch|networkerror|load failed|internal server error|unexpected token|<html|econn|etimedout/i.test(message)

/**
 * Best message to show a person for any thrown value.
 * Pass `fallback` to override the generic sentence.
 */
export function friendlyMessage(error, fallback) {
  if (!error) return fallback || tr('errors.generic')
  if (error.name === 'TypeError' || error.isNetworkError) return networkErrorMessage()
  const message = typeof error === 'string' ? error : error.message
  if (isTechnicalMessage(message)) {
    return error.status ? messageForStatus(error.status) : fallback || tr('errors.generic')
  }
  return message
}
