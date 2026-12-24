export type EmojiGroup = {
  id: string;
  label: string;
  emojis: string[];
};

/** Emoji picker groups: cats, left/right, laughing, crying, and theme emojis. */
export const EMOJI_GROUPS: EmojiGroup[] = [
  {
    id: 'cats',
    label: 'Cats 🐱',
    emojis: ['🐱', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '🐈', '🐈‍⬛'],
  },
  {
    id: 'left-right',
    label: 'Left / Right ⬅️➡️',
    emojis: ['⬅️', '➡️', '↔️', '↕️', '⬆️', '⬇️', '↩️', '↪️', '🔙', '🔚', '🔛', '🔜'],
  },
  {
    id: 'laugh',
    label: 'Laughing 😂',
    emojis: ['😂', '🤣', '😆', '😅', '😄', '😁', '😃', '😀', '🤪', '😜', '😝', '🤭'],
  },
  {
    id: 'cry',
    label: 'Crying 😭',
    emojis: ['😭', '😢', '😥', '😓', '🥲', '😿', '💧', '🥹', '😔', '😞', '😟', '😩'],
  },
  {
    id: 'themes',
    label: 'Themes ✨',
    emojis: ['🌸', '🌙', '⭐', '💎', '🔥', '🦋', '🌊', '🍀', '🌺', '🌷', '✨', '💫'],
  },
];

export const ALL_EMOJIS: string[] = EMOJI_GROUPS.flatMap((g) => g.emojis);
