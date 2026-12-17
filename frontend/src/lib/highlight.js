/**
 * Partition text into consecutive UTF-16 segments, assigning each span to the
 * shortest covering item (or an unused line when showUnused is enabled).
 * @param {string} text
 * @param {Array<object>} items
 * @param {Array<object>} [unusedLines]
 * @param {boolean} [showUnused]
 * @param {string} [targetSource]
 * @returns {Array<{text: string, itemId: string|null, unusedId?: string, status: string|null}>}
 */
export function buildSegments(
  text,
  items,
  unusedLines = [],
  showUnused = false,
  targetSource = "request"
) {
  if (!text) return [];

  const spans = (items || [])
    .filter(
      (it) =>
        it.status !== "missing" &&
        (!it.source || it.source === targetSource) &&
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

  const unusedSpans = showUnused
    ? (unusedLines || [])
        .filter(
          (u) =>
            (!u.source || u.source === targetSource) &&
            typeof u.start === "number" &&
            typeof u.end === "number" &&
            u.start >= 0 &&
            u.end > u.start &&
            u.end <= text.length
        )
        .map((u) => ({
          id: u.id,
          start: u.start,
          end: u.end,
        }))
    : [];

  if (spans.length === 0 && unusedSpans.length === 0) {
    return [{ text, itemId: null, status: null }];
  }

  const boundarySet = new Set([0, text.length]);
  for (const span of spans) {
    boundarySet.add(span.start);
    boundarySet.add(span.end);
  }
  for (const u of unusedSpans) {
    boundarySet.add(u.start);
    boundarySet.add(u.end);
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

    let matchedUnused = null;
    if (!best && unusedSpans.length > 0) {
      matchedUnused = unusedSpans.find((u) => u.start <= segStart && u.end >= segEnd) || null;
    }

    const piece = text.slice(segStart, segEnd);
    const itemId = best ? best.id : null;
    const unusedId = matchedUnused ? matchedUnused.id : null;
    const status = best ? best.status : matchedUnused ? "unused" : null;

    const prev = segments[segments.length - 1];
    const sameUnused = (prev?.unusedId || null) === unusedId;
    if (prev && prev.itemId === itemId && prev.status === status && sameUnused) {
      prev.text += piece;
    } else {
      const seg = { text: piece, itemId, status };
      if (unusedId) {
        seg.unusedId = unusedId;
      }
      segments.push(seg);
    }
  }

  return segments;
}
