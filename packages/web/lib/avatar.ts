export function avatarAddress({ id, avatar }: { id: string; avatar: string | null }, size: number): string {
  if (avatar === null) return 'https://cdn.discordapp.com/embed/avatars/0.png'
  return `https://cdn.discordapp.com/avatars/${id}/${avatar}.png?size=${size}`
}
