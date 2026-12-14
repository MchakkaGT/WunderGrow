import { Filter } from 'bad-words';

// Create a singleton instance of the filter
const filter = new Filter();

/**
 * Robust profanity filter for kid-safe farm names.
 * Replaces forbidden words with asterisks using the bad-words library,
 * which contains a comprehensive list of profane words.
 */

export function cleanText(text: string): string {
  try {
    return filter.clean(text);
  } catch (e) {
    return text;
  }
}

export function hasProfanity(text: string): boolean {
  try {
    return filter.isProfane(text);
  } catch (e) {
    return false;
  }
}
