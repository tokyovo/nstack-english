// The Fluent Emoji 3D picture of each empty or not-found state (design.md: every empty state has
// an illustration). Imports by path with the extension, so Node can load it for `npm run pictures`.

export const illustrations = {
  /** Review, before any lesson is finished: learn one first. */
  nothingLearned: 'open_book',
  /** Review, words just learned: they come up in a few minutes. */
  reviewSoon: 'hourglass_not_done',
  /** Review, every due word reviewed. */
  allReviewed: 'thumbs_up',
  /** A track, lesson or address that does not exist. */
  notFound: 'thinking_face',
  /** Profiles, no child profile yet. */
  noChildren: 'people_hugging',
} as const;
