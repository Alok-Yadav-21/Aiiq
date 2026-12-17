/** Opens WhatsApp (app on phones, WhatsApp Web on computers) with the message ready to send. */
export function whatsappUrl(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}

export function inviteMessage(subject: string, code: string | null, link: string, duel = false) {
  return `${duel ? "I challenge you to a 1-on-1 quiz battle" : "Join my quiz battle"} on ${subject} on AIIQ! ⚔️\nTap to join: ${link}${code ? `\nRoom code: ${code}` : ''}`
}
