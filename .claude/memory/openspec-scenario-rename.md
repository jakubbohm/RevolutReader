---
name: openspec-scenario-rename
description: OpenSpec 1.14.3 refuses a MODIFIED requirement that drops or renames a scenario; a renamed scenario needs the requirement REMOVED and a new one ADDED
metadata:
  type: reference
---

`openspec validate` (1.14.3, seen 2026-11-28 in c020) fails a MODIFIED requirement whose block lacks any scenario name the main spec has: "MODIFIED … omits scenario(s) the current spec still has … archive refuses to drop them". A RENAMED requirement doesn't help: the check follows the rename to the old block's scenarios.

**How to apply:** when a scenario's name must change (e.g. it holds a number that changes, "after 30 seconds" → "after 45 seconds"), put the old requirement under `## REMOVED Requirements` with **Reason** and **Migration**, and add the new one under `## ADDED Requirements` with a new requirement name and the new scenario name. Rename the frontend or API test's claim in the change's acceptance group; the traceability check drops the removed scenario and demands the new one. Say so in the proposal's TL;DR ("Removed …, replaced by …"), so the owner doesn't read it as dropped behaviour.
