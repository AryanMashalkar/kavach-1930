/**
 * Incremental parsing of a streamed JSON object. `completedMembers` returns every top-level
 * member whose value has fully arrived, so the pipeline can reveal each section as it is parsed
 * while the model is still writing the rest of the object.
 */
const WS = /\s/;

function endOfString(text: string, start: number): number {
  for (let i = start + 1; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === '"') return i;
  }
  return -1;
}

/** Index just after a complete JSON value starting at `start`, or -1 if it is still arriving. */
function endOfValue(text: string, start: number): number {
  const c = text[start];
  if (c === '"') {
    const e = endOfString(text, start);
    return e < 0 ? -1 : e + 1;
  }
  if (c === "{" || c === "[") {
    let depth = 0;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') {
        const e = endOfString(text, i);
        if (e < 0) return -1;
        i = e;
      } else if (ch === "{" || ch === "[") depth++;
      else if (ch === "}" || ch === "]") {
        depth--;
        if (depth === 0) return i + 1;
      }
    }
    return -1;
  }
  // number, true, false, null: complete only once a delimiter follows
  for (let i = start; i < text.length; i++) {
    if (text[i] === "," || text[i] === "}" || WS.test(text[i])) return i > start ? i : -1;
  }
  return -1;
}

export function completedMembers(text: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  let i = text.indexOf("{");
  if (i < 0) return out;
  i++;
  while (i < text.length) {
    while (i < text.length && (text[i] === "," || WS.test(text[i]))) i++;
    if (text[i] !== '"') break;
    const keyEnd = endOfString(text, i);
    if (keyEnd < 0) break;
    const key = JSON.parse(text.slice(i, keyEnd + 1)) as string;
    i = keyEnd + 1;
    while (i < text.length && WS.test(text[i])) i++;
    if (text[i] !== ":") break;
    i++;
    while (i < text.length && WS.test(text[i])) i++;
    if (i >= text.length) break;
    const end = endOfValue(text, i);
    if (end < 0) break;
    try {
      out[key] = JSON.parse(text.slice(i, end));
    } catch {
      break;
    }
    i = end;
  }
  return out;
}
