// Questions that are kept apart. They are asked with the others, but nothing in the app is ever changed because of one of them, so their result
// says honestly how the chat does on questions it was not made for. An AI that did not see the app's code wrote them on 24 December 2026, before the
// fixes of that day. The builder did not read them. Please never look for a fix in apart.json: when one of these goes wrong, find the same kind of
// mistake in the other questions, and write new ones there. `why` says why the expectation is right.
import { readFileSync } from 'node:fs';

export const APART = JSON.parse(readFileSync(new URL('./apart.json', import.meta.url)));
