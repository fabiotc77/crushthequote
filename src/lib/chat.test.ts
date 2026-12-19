import { describe, expect, it } from 'vitest'
import {
  chatReadsByMessage,
  isChatMessageReadBy,
  isOwnChatMessageRead,
  mergeEarlierChatPage,
  mergeLatestChatPage,
  sortChatMessages,
  unreadChatCount,
  type ChatMessageLike,
} from './chat'

function message(id: string, createdAt: string, extra: Partial<ChatMessageLike> = {}): ChatMessageLike {
  return {
    id,
    sender_id: 'ana',
    recipient_id: null,
    created_at: createdAt,
    read_at: null,
    ...extra,
  }
}

const at = (minute: number) => `2026-12-19T10:${String(minute).padStart(2, '0')}:00.000Z`

describe('chat paging (latest first)', () => {
  it('sorts a desc page back to chronological order', () => {
    const page = [message('c', at(3)), message('a', at(1)), message('b', at(2))]
    expect(sortChatMessages(page).map((item) => item.id)).toEqual(['a', 'b', 'c'])
  })

  it('poll keeps older pages loaded earlier and refreshes the latest window', () => {
    const existing = [message('a', at(1)), message('b', at(2)), message('c', at(3))]
    const latest = [message('d', at(4)), message('c', at(3), { read_at: at(5) })]
    const merged = mergeLatestChatPage(existing, latest, 2)
    expect(merged.map((item) => item.id)).toEqual(['a', 'b', 'c', 'd'])
    expect(merged.find((item) => item.id === 'c')?.read_at).toBe(at(5))
  })

  it('a non-full latest page is the whole history (deleted messages do not linger)', () => {
    const existing = [message('a', at(1)), message('b', at(2))]
    const merged = mergeLatestChatPage(existing, [message('b', at(2))], 300)
    expect(merged.map((item) => item.id)).toEqual(['b'])
  })

  it('earlier pages prepend without duplicates', () => {
    const existing = [message('c', at(3)), message('d', at(4))]
    const earlier = [message('b', at(2)), message('c', at(3))]
    expect(mergeEarlierChatPage(existing, earlier).map((item) => item.id))
      .toEqual(['b', 'c', 'd'])
  })
})

describe('per-user group reads', () => {
  const group = message('g1', at(1), { read_at: at(2) })
  const reads = chatReadsByMessage([{ message_id: 'g1', user_id: 'bia' }])

  it('one member reading the group does not mark it read for another', () => {
    expect(isChatMessageReadBy(group, 'bia', reads)).toBe(true)
    expect(isChatMessageReadBy(group, 'caio', reads)).toBe(false)
  })

  it('legacy mode (before the chat_reads SQL) still uses global read_at', () => {
    expect(isChatMessageReadBy(group, 'caio', null)).toBe(true)
    expect(isChatMessageReadBy(message('g2', at(1)), 'caio', null)).toBe(false)
  })

  it('own messages are never unread and deleted ones do not count', () => {
    const mine = message('m1', at(1), { sender_id: 'caio' })
    const deleted = message('m2', at(2), { deleted_at: at(3) })
    const directToOther = message('m3', at(3), { recipient_id: 'bia' })
    expect(unreadChatCount([mine, deleted, directToOther, group], 'caio', reads)).toBe(1)
  })

  it('blue ticks: group needs another reader, direct needs the recipient', () => {
    const myGroup = message('g9', at(1), { sender_id: 'ana' })
    const onlyMe = chatReadsByMessage([{ message_id: 'g9', user_id: 'ana' }])
    const someoneElse = chatReadsByMessage([{ message_id: 'g9', user_id: 'bia' }])
    expect(isOwnChatMessageRead(myGroup, onlyMe)).toBe(false)
    expect(isOwnChatMessageRead(myGroup, someoneElse)).toBe(true)

    const myDirect = message('d9', at(1), { sender_id: 'ana', recipient_id: 'bia' })
    const thirdParty = chatReadsByMessage([{ message_id: 'd9', user_id: 'caio' }])
    const recipient = chatReadsByMessage([{ message_id: 'd9', user_id: 'bia' }])
    expect(isOwnChatMessageRead(myDirect, thirdParty)).toBe(false)
    expect(isOwnChatMessageRead(myDirect, recipient)).toBe(true)
  })
})
