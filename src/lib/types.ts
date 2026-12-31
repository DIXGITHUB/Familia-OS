export interface FamilyGroup {
  id: string
  name: string
  code: string
  created_by: string
  created_at: string
}

export interface FamilyMember {
  id: string
  family_id: string
  user_id: string
  name: string
  avatar_path: string | null
  color: string
  role: string
  can_edit_dishes: boolean
  created_at: string
}

export type OutingStatus = 'idea' | 'confirmed' | 'done'
export type VoteValue = 'yes' | 'maybe' | 'no'

export interface Outing {
  id: string
  family_id: string
  created_by: string
  title: string
  icon: string
  ig_url: string
  tiktok_url: string
  place: string
  date: string
  time: string
  note: string
  status: OutingStatus
  created_at: string
}

export interface OutingVote {
  id: string
  outing_id: string
  family_id: string
  user_id: string
  vote: VoteValue
  updated_at: string
}

export interface Movie {
  id: string
  family_id: string
  created_by: string
  title: string
  platform: string
  genre: string
  duration: string
  link: string
  note: string
  watched: boolean
  watched_at: string | null
  rating: number | null
  votes: string[]
  created_at: string
}

export interface FamTask {
  id: string
  family_id: string
  created_by: string
  assigned_to: string
  title: string
  note: string
  due_date: string
  done: boolean
  done_at: string | null
  created_at: string
}

export interface DishDay {
  id: string
  family_id: string
  day_date: string
  assigned_to: string
  assigned_by: string
  swapped_from: string | null
  reason: string
  voucher_id: string | null
  note: string
  done: boolean
  updated_at: string
}

export interface DishVoucher {
  id: string
  family_id: string
  owner_id: string
  owed_by: string
  source_date: string
  redeemed_date: string | null
  created_at: string
}

export interface MenuDay {
  id: string
  family_id: string
  day_date: string
  meal: string
  ingredients: string
  updated_by: string
  updated_at: string
}

export interface MenuProposal {
  id: string
  family_id: string
  created_by: string
  title: string
  icon: string
  note: string
  votes_yes: string[]
  votes_no: string[]
  created_at: string
}

export interface HouseInfo {
  id: string
  family_id: string
  created_by: string
  icon: string
  title: string
  value: string
  link: string
  note: string
  created_at: string
}

export interface PollOption {
  id: string
  label: string
  votes: string[]
}

export interface FamPoll {
  id: string
  family_id: string
  created_by: string
  question: string
  options: PollOption[]
  closed: boolean
  created_at: string
}

export interface GroceryItem {
  id: string
  family_id: string
  created_by: string
  title: string
  category: string
  qty: string
  checked: boolean
  checked_by: string | null
  created_at: string
}

export interface Album {
  id: string
  family_id: string
  created_by: string
  outing_id: string | null
  title: string
  description: string
  date: string
  cover_path: string | null
  created_at: string
}

export interface AlbumPhoto {
  id: string
  album_id: string
  family_id: string
  uploaded_by: string
  path: string
  caption: string
  size: number
  created_at: string
}

export interface FamNotification {
  id: string
  family_id: string
  sender_id: string
  sender_name: string
  title: string
  body: string
  section: string
  created_at: string
}
