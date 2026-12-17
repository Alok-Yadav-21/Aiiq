/**
 * Ready-made battle topics that need no uploaded material, so anyone can host
 * a room straight away. Safe to import from client components (no server code).
 */
export const BUILTIN_SUBJECTS = [
  { id: 'aiiq-builtin-cyber-security', title: 'Cyber Security', description: 'Questions from the AIIQ Cyber Security course', category: 'TECHNOLOGY' },
  { id: 'aiiq-builtin-general-knowledge', title: 'General knowledge', description: 'A quick mixed quiz', category: 'OTHER' },
] as const

export type BuiltinSubjectId = (typeof BUILTIN_SUBJECTS)[number]['id']

export function isBuiltinSubject(id: string): id is BuiltinSubjectId {
  return BUILTIN_SUBJECTS.some((s) => s.id === id)
}
