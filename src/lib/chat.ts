/**
 * Team chat helpers (Phase 7).
 *
 * Read state is per user: the chat_reads table (SQL block 20) records who
 * read each message, so one member opening the group thread no longer
 * marks it read for everyone. Until that SQL runs, the client falls back
 * to the legacy global team_messages.read_at column.
 */

export interface ChatMessageLike {
  id: string
  sender_id: string
  recipient_id: string | null
  created_at: string
  read_at: string | null
  deleted_at?: string | null
}

export interface ChatRead {
  message_id: string
  user_id: string
  read_at?: string | null
}

/** Messages are fetched newest-first (desc, limit) and shown oldest-first. */
export function sortChatMessages<T extends ChatMessageLike>(messages: T[]): T[] {
  return [...messages].sort((a, b) =>
    a.created_at === b.created_at
      ? a.id.localeCompare(b.id)
      : a.created_at.localeCompare(b.created_at))
}

/**
 * Merge a freshly polled latest page into what is on screen. Older pages
 * loaded with "load earlier" survive the poll; everything inside the
 * latest page's window is replaced by the server copy (edits, deletes and
 * read state stay fresh). If the latest page is not full it IS the whole
 * history, so nothing older is kept.
 */
export function mergeLatestChatPage<T extends ChatMessageLike>(
  existing: T[],
  latestPage: T[],
  pageSize: number,
): T[] {
  const page = sortChatMessages(latestPage)
  if (page.length < pageSize) return page
  const oldestInPage = page[0]
  const older = existing.filter((message) =>
    message.created_at < oldestInPage.created_at ||
    (message.created_at === oldestInPage.created_at && message.id < oldestInPage.id))
  return sortChatMessages([...older, ...page])
}

/** Prepend an older page, dropping duplicates. */
export function mergeEarlierChatPage<T extends ChatMessageLike>(
  existing: T[],
  earlierPage: T[],
): T[] {
  const known = new Set(existing.map((message) => message.id))
  return sortChatMessages([
    ...earlierPage.filter((message) => !known.has(message.id)),
    ...existing,
  ])
}

export function chatReadsByMessage(reads: ChatRead[]): Map<string, Set<string>> {
  const byMessage = new Map<string, Set<string>>()
  for (const read of reads) {
    const readers = byMessage.get(read.message_id) ?? new Set<string>()
    readers.add(read.user_id)
    byMessage.set(read.message_id, readers)
  }
  return byMessage
}

/**
 * Has this user read the message? With chat_reads (readsByMessage given)
 * only their own row counts. In legacy mode (null) the global read_at is
 * the best signal available. Own messages are never unread.
 */
export function isChatMessageReadBy(
  message: ChatMessageLike,
  userId: string | null,
  readsByMessage: Map<string, Set<string>> | null,
): boolean {
  if (!userId || message.sender_id === userId) return true
  if (readsByMessage) return readsByMessage.get(message.id)?.has(userId) ?? false
  return Boolean(message.read_at)
}

/**
 * Blue ticks on my own message: in a direct thread the recipient read it;
 * in the group thread at least one other member did. Legacy mode uses the
 * global read_at, exactly as before.
 */
export function isOwnChatMessageRead(
  message: ChatMessageLike,
  readsByMessage: Map<string, Set<string>> | null,
): boolean {
  if (!readsByMessage) return Boolean(message.read_at)
  const readers = readsByMessage.get(message.id)
  if (!readers) return false
  if (message.recipient_id) return readers.has(message.recipient_id)
  return [...readers].some((reader) => reader !== message.sender_id)
}

export function unreadChatCount(
  messages: ChatMessageLike[],
  userId: string | null,
  readsByMessage: Map<string, Set<string>> | null,
): number {
  return messages.filter((message) =>
    !message.deleted_at &&
    (message.recipient_id === null || message.recipient_id === userId) &&
    !isChatMessageReadBy(message, userId, readsByMessage)).length
}
