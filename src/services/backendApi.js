// Every call to the backend goes through here: JSON in, JSON out. Throws an
// Error with the backend's message.
export async function callBackend(path, { method = 'GET', body, signal } = {}) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method,
      // The backend refuses changes without this, so other sites can't make them.
      headers: { 'X-Ableton-Archive': '1', ...(body && { 'Content-Type': 'application/json' }) },
      body: body ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new Error("The app's helper isn't running. Run npm start in the ableton-archive folder, then reload this page.")
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error ?? `Error ${response.status}`)
  return data
}
