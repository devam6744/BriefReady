# Round 3 Improvements

All three deferred Round 3 features named in `docs/SPEC.md` Section 3 are now built, unit-tested, and verified end-to-end.

## 1. Reply Update
- **What it does:** Adds a **Reply Update** workspace tab (`ReplyPanel.jsx`) backed by `POST /api/analyze-reply/` (`backend/analysis/reply.py`). Freelancers paste a client's follow-up WhatsApp or email reply, review verified proposals (`Settles item`, `New detail`, `Still unclear`, or `Conflict`) quoting the exact words from the reply (`source: "reply"`), and click **Accept**, **Reject**, or **Accept non-conflicting**.
- **Why it is meaningful:** Client clarification rarely happens in one message. Freelancers can pull settled dates, budgets, and scope straight into the Draft Brief, Checklist, and Questions without re-pasting the whole thread or losing manual edits.
- **Modules:** `backend/analysis/reply.py`, `backend/analysis/views.py` (`ReplyAnalyzeView`), `frontend/src/api.js` (`analyzeReply`), `frontend/src/lib/reconcile.js` (`applyReplyProposal`), `frontend/src/components/ReplyPanel.jsx`.
- **How it is tested:**
  - Backend: `test_reply_resolves_missing_and_unclear_items_with_verified_quotes`, `test_reply_conflicting_with_confirmed_emits_conflict_never_auto_picks`, `test_reply_rejects_fake_ai_quotes_and_handles_ai_unavailable`, `test_analyze_reply_endpoint_validation_shape_and_throttle`.
  - Frontend: `reconcile.test.js` (`applies accepted reply proposal while preserving manually edited brief fields`) and live browser E2E verification.

## 2. Conflict Review
- **What it does:** Deterministically detects disagreeing confirmed values in `deadline`, `budget`, `pages`, and `content_owner` — either within the original request or between original request and client reply. Both exact quotes are displayed side-by-side (`Option A` vs `Option B` with source badges) in `ConflictPanel.jsx`. BriefReady **never auto-picks**: conflicted Brief fields stay `"To be confirmed"` until the user selects Option A, Option B, or enters a settled custom value.
- **Why it is meaningful:** Silent guesswork between contradicting client messages (e.g., `"₹25,000"` vs `"₹40,000"`) leads to scope disputes and rework.
- **Modules:** `backend/analysis/conflicts.py` (`detect_conflicts`), `backend/analysis/builder.py`, `backend/analysis/checklist.py`, `frontend/src/lib/reconcile.js` (`resolveConflict`), `frontend/src/components/ConflictPanel.jsx`.
- **How it is tested:**
  - Backend: `test_budget_and_deadline_disagreements_emit_conflicts`, `test_pages_count_matching_pages_list_no_false_conflict` (ensures `"5 page"` + 5-item list does not trigger a false positive), `test_pages_disagreeing_counts_emit_conflict`, `test_content_owner_disagreement_between_request_and_reply`, `test_conflicted_category_keeps_brief_to_be_confirmed`, `test_conflict_generates_p1_question_and_respects_max_7`.
  - Frontend: `reconcile.test.js` (`resolves conflict only after user selects an option...`) and live browser E2E.

## 3. Unused Lines Highlight
- **What it does:** Scans the normalised request (and client reply) for non-trivial sentences/lines not covered by any Confirmed or Unclear quote (ignoring short greetings/signatures), computing UTF-16 spans (`unused.py`). In `OriginalPanel.jsx`, a **Highlight unused (N)** toggle displays uncovered sentences with a dotted underline (`bg-unused-bg text-unused-fg`). Users can click any unused sentence to **Keep as Note**, **Flag Unclear**, or **Dismiss**.
- **Why it is meaningful:** Ensures edge requirements hidden in background paragraphs are never silently dropped during extraction.
- **Modules:** `backend/analysis/unused.py` (`find_unused_lines`), `frontend/src/lib/highlight.js` (`buildSegments`), `frontend/src/lib/reconcile.js` (`promoteUnusedLine`, `dismissUnusedLine`), `frontend/src/components/OriginalPanel.jsx`.
- **How it is tested:**
  - Backend: `test_uncovered_sentence_detected_with_exact_utf16_offsets`, `test_covered_sentence_and_greeting_signature_ignored`, `test_only_same_source_items_mask_sentences`, `test_pipeline_emits_conflicts_and_unused_lines`.
  - Frontend: `highlight.test.js` (`marks non-overlapping unused lines when showUnused is true and skips reply-source items`), `reconcile.test.js` (`promotes an unused line...`), and live browser E2E.
