export function getBookmarkStorageKey(userId) {
  if (typeof userId !== 'string' || !userId.trim()) {
    throw new TypeError('A signed-in user ID is required to store saved posts.');
  }
  return `ofsocio:saved-posts:${userId}`;
}

export function readBookmarkedPostIds(storage, userId) {
  if (!storage || typeof storage.getItem !== 'function') {
    throw new TypeError('Browser storage is unavailable.');
  }
  const stored = storage.getItem(getBookmarkStorageKey(userId));
  if (stored === null) return [];

  const postIds = JSON.parse(stored);
  if (!Array.isArray(postIds)) {
    throw new Error('Saved post data is not a list.');
  }
  return [...new Set(postIds.filter(postId => typeof postId === 'string' && postId.trim()))];
}

export function writeBookmarkedPostIds(storage, userId, postIds) {
  if (!storage || typeof storage.setItem !== 'function') {
    throw new TypeError('Browser storage is unavailable.');
  }
  if (!Array.isArray(postIds)) {
    throw new TypeError('Saved post IDs must be a list.');
  }
  const normalizedIds = [...new Set(postIds.filter(postId => typeof postId === 'string' && postId.trim()))];
  storage.setItem(getBookmarkStorageKey(userId), JSON.stringify(normalizedIds));
}
