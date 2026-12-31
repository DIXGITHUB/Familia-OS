import { initials } from '../lib/helpers'
import { useSignedUrl } from '../lib/media'
import type { FamilyMember } from '../lib/types'

export function Avatar({ member, size = 38 }: { member?: FamilyMember | null; size?: number }) {
  const url = useSignedUrl(member?.avatar_path)
  return (
    <span
      className="avatar-circle"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(size * 0.36)),
        background: member?.color || '#22c55e',
      }}
      title={member?.name}
    >
      {url ? <img src={url} alt={member?.name || ''} /> : initials(member?.name || 'F')}
    </span>
  )
}
