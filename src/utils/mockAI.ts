/**
 * A simple dummy AI sentence completion utility.
 * Since we strictly cannot use backends or APIs, this maintains a basic Markov-like dictionary 
 * or simple hardcoded sentence continuations for demonstration purposes.
 */

const COMPLETION_DB: Record<string, string[]> = {
    "the quick brown": ["fox jumps over the lazy dog."],
    "i think therefore": ["i am."],
    "react is a": ["javascript library for building user interfaces.", "popular choice for single-page applications."],
    "to be or not": ["to be, that is the question."],
    "hello": ["world!", "there, how can I help you?"]
};

/**
 * Very basic mock AI string completer.
 * Looks for recognized trailing phrases and returns a suggested completion.
 */
export function getMockAICompletion(currentText: string): string | null {
    if (!currentText || currentText.trim().length === 0) return null;

    const textProcess = currentText.toLowerCase().trim();

    for (const [trigger, completions] of Object.entries(COMPLETION_DB)) {
        if (textProcess.endsWith(trigger)) {
            // Pick a random completion if multiple exist
            const choice = completions[Math.floor(Math.random() * completions.length)];
            return " " + choice;
        }
    }

    // Generic fallback randomizer for demonstration if typing long enough without a match
    const words = textProcess.split(/\s+/);
    if (words.length > 5 && Math.random() > 0.8) {
        const fillers = [
            " in my opinion.",
            " but let's consider the alternatives.",
            " as previously mentioned.",
            " moving forward.",
            " which is quite interesting."
        ];
        return fillers[Math.floor(Math.random() * fillers.length)];
    }

    return null;
}
