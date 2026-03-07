import { store } from '../store/pubsub';
import { generateId } from './index';

/**
 * Extracts all unique tags from a given text string (e.g., "#idea #todo #idea" -> ["idea", "todo"]).
 * Tags must start with '#' followed by alphanumeric characters or underscores.
 */
export function extractTags(text: string): string[] {
    const matches = text.match(/(^|\s)#([a-z0-9_]+)/gi);
    if (!matches) return [];

    const rawTags = matches.map(m => m.trim().substring(1).toLowerCase());
    return Array.from(new Set(rawTags)); // Unique only
}

/**
 * Syncs the tags found in a note's content with the global store.
 * - Extracts tags from the note's text.
 * - Creates any missing tags in the global store.
 * - Updates the note's `tags` array to contain the correct tag IDs.
 * - Cleans up (deletes) any tags from the store that are no longer associated with ANY notes.
 */
export function syncTagsForNote(noteId: string, content: string, title: string) {
    const state = store.getState();
    const note = state.notes[noteId];
    if (!note) return;

    // 1. Extract raw tag strings from both title and content
    const combinedText = `${content} ${title}`;
    const extractedTagNames = extractTags(combinedText);

    // 2. Map names to existing Tag IDs, or create new Tags
    const newTagIdsForNote: string[] = [];

    // Temporary map of name -> id for easier lookup
    const tagNameToId = Object.values(state.tags).reduce((acc, tag) => {
        acc[tag.name.toLowerCase()] = tag.id;
        return acc;
    }, {} as Record<string, string>);

    for (const name of extractedTagNames) {
        if (tagNameToId[name]) {
            newTagIdsForNote.push(tagNameToId[name]);
        } else {
            // Tag doesn't exist, create it
            const newId = generateId();
            store.upsertTag({ id: newId, name: name.toLowerCase() });
            newTagIdsForNote.push(newId);
            // Update temporary map in case the same tag appears multiple times (already handled by unique extraction though)
            tagNameToId[name] = newId;
        }
    }

    // 3. Update the note with the new tag IDs
    store.upsertNote({
        ...note,
        tags: newTagIdsForNote
    });

    // 4. Cleanup orphaned tags
    // After updating the note, we need to check if any tags in the store are now completely unreferenced by ANY note.
    const updatedState = store.getState();

    // Build a set of all tag IDs currently in use by ALL notes
    const activeTagIds = new Set<string>();
    for (const n of Object.values(updatedState.notes)) {
        for (const tagId of n.tags) {
            activeTagIds.add(tagId);
        }
    }

    // Compare against the global tag list and delete the ones not in activeTagIds
    for (const tagId in updatedState.tags) {
        if (!activeTagIds.has(tagId)) {
            // Note: Our store.deleteTag normally cleans up Note references, but here we KNOW they are orphaned.
            store.deleteTag(tagId);
        }
    }
}
