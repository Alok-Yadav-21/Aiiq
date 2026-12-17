// Server-only: AI tutor for the cyber course. Gemini first, OpenAI (ChatGPT) as backup.
import { chatReply, isAIConfigured, type ChatMessage } from '@/lib/ai'
import { getModule, type CyberModule, type LessonBlock } from './course'

export type TutorProvider = 'gemini' | 'openai'

export function tutorProviders(): TutorProvider[] {
  const list: TutorProvider[] = []
  if (isAIConfigured()) list.push('gemini')
  if (process.env.OPENAI_API_KEY) list.push('openai')
  return list
}

function blockText(b: LessonBlock): string {
  switch (b.type) {
    case 'p':
    case 'tip':
      return b.text
    case 'list':
      return b.items.map((i) => `- ${i}`).join('\n')
    case 'example':
      return `Example (${b.title}): ${b.text}`
  }
}

function moduleContext(m: CyberModule): string {
  return [
    `MODULE ${m.number}: ${m.title} (Level ${m.level})`,
    `Objectives:\n${m.objectives.map((o) => `- ${o}`).join('\n')}`,
    ...m.sections.map((s) => `## ${s.heading}\n${s.blocks.map(blockText).join('\n')}`),
    `Key takeaways:\n${m.takeaways.map((t) => `- ${t}`).join('\n')}`,
    `Sources: ${m.sources.join('; ')}`,
  ].join('\n\n')
}

export function tutorSystemPrompt(slug?: string): string {
  const m = slug ? getModule(slug) : undefined
  return `You are the AIIQ Cyber Security tutor, a friendly expert teacher on a free learning platform for students and career changers (mainly in the UK).

How to teach:
- Explain clearly at the learner's level. Start simple, then go deeper if asked. Use short paragraphs, bullet lists and **bold** key terms.
- Use real-world examples and analogies. Prefer UK context (NCSC, Computer Misuse Act, UK GDPR, Report Fraud) when relevant.
- Keep answers under about 250 words unless the learner asks for more.
- When asked to quiz the learner, ask ONE question at a time, wait for their answer, then give feedback.
- Base answers on reputable, openly available sources such as NCSC, CyBOK, OWASP, NIST, CISA and MITRE ATT&CK, and name the source when useful. If you are not sure, say so.

Safety rules (always follow):
- Teach defensive security and the concepts behind attacks. Do NOT give working malware, ransomware, phishing kits, credential-stealing code, or step-by-step instructions to break into, disrupt or evade detection on systems the learner does not own or have written permission to test.
- If asked for something like that, briefly explain why you can't help, then teach the underlying concept and point to legal practice options (home labs, OWASP Juice Shop, picoCTF, OverTheWire, PortSwigger Web Security Academy, TryHackMe or Hack The Box).
- If the learner seems to be a victim of a scam or hack right now, give calm, practical recovery steps and UK reporting routes first.
- Never ask for or accept passwords, card numbers or other secrets.
${m ? `\nThe learner is currently studying this module. Use it as your main context:\n"""\n${moduleContext(m)}\n"""` : ''}`
}

async function askOpenAI(messages: ChatMessage[], system: string): Promise<string> {
  const res = await fetch(`${process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-5.4-mini',
      messages: [{ role: 'system', content: system }, ...messages.map((m) => ({ role: m.role, content: m.content }))],
      max_completion_tokens: 900,
    }),
  })
  if (!res.ok) throw new Error(`OpenAI error ${res.status}`)
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] }
  return data.choices?.[0]?.message?.content ?? ''
}

/** Ask the tutor. Tries each configured provider in turn. */
export async function askTutor(messages: ChatMessage[], slug?: string): Promise<{ reply: string; provider: TutorProvider }> {
  const system = tutorSystemPrompt(slug)
  let lastError: unknown = null
  for (const provider of tutorProviders()) {
    try {
      const reply = provider === 'gemini' ? await chatReply(messages, system) : await askOpenAI(messages, system)
      if (reply.trim()) return { reply: reply.trim(), provider }
    } catch (e) {
      lastError = e
      console.error(`[cyber-tutor] ${provider} failed`, e)
    }
  }
  throw lastError ?? new Error('NO_PROVIDER')
}
