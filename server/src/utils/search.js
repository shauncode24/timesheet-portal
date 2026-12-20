// Matches the user's text literally: regex characters in it have no special meaning.
export const containsText = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
