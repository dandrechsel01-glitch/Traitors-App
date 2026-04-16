export function generateGameCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

export async function generateUniqueCode(supabase: any): Promise<string> {
  let attempts = 0
  while (attempts < 10) {
    const code = generateGameCode()
    const { data } = await supabase
      .from('games')
      .select('id')
      .eq('code', code)
      .maybeSingle()
    if (\!data) return code
    attempts++
  }
  throw new Error('Could not generate unique game code')
}
