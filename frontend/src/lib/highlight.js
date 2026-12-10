/**
 * Partition text into consecutive segments, assigning each UTF-16 span
 * to the shortest covering non-missing item.
 * @param {string} text
 * @param {Array<object>} items
 * @returns {Array<{text: string, itemId: string|null, status: string|null}>}
 */
export function buildSegments(text, items) {
  if (!text) return [];

  const spans = (items || [])
    .filter(
      (it) =>
        it.status !== "missing" &&
        typeof it.quote_start === "number" &&
        typeof it.quote_end === "number" &&
        it.quote_start >= 0 &&
        it.quote_end > it.quote_start &&
        it.quote_end <= text.length
    )
    .map((it) => ({
      id: it.id,
      status: it.status,
      start: it.quote_start,
      end: it.quote_end,
      length: it.quote_end - it.quote_start,
    }));

  if (spans.length === 0) {
    return [{ text, itemId: null, status: null }];
  }

  const boundarySet = new Set([0, text.length]);
  for (const span of spans) {
    boundarySet.add(span.start);
    boundarySet.add(span.end);
  }
  const boundaries = Array.from(boundarySet).sort((a, b) => a - b);

  const segments = [];
  for (let i = 0; i < boundaries.length - 1; i += 1) {
    const segStart = boundaries[i];
    const segEnd = boundaries[i + 1];
    if (segStart >= segEnd) continue;

    let best = null;
    for (const span of spans) {
      if (span.start <= segStart && span.end >= segEnd) {
        if (!best || span.length < best.length) {
          best = span;
        }
      }
    }

    const piece = text.slice(segStart, segEnd);
    const itemId = best ? best.id : null;
    const status = best ? best.status : null;

    const prev = segments[segments.length - 1];
    if (prev && prev.itemId === itemId && prev.status === status) {
      prev.text += piece;
    } else {
      segments.push({ text: piece, itemId, status });
    }
  }

  return segments;
}
