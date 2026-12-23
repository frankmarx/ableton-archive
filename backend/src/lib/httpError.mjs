// An error whose message is safe and useful to show in the app.
export function httpError(status, message) {
  return Object.assign(new Error(message), { status })
}
