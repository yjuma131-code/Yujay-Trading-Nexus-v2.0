// Turns technical failure text into a short, calm message.
const technical = /fetch|network|server|supabase|configur|unavailable|could not be loaded|unexpected token|json|timeout|api key|gemini|status \d{3}/i

export function friendly(message) {
  const text = String(message || '')
  return technical.test(text) ? 'Not available right now. Please try again shortly.' : text
}
