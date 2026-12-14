-- Migration: places — remove a non-tourist POI cached for Manila.
-- Date: 2026-12-14
--
-- WHY:
--   Suggested Spots for Manila surfaced "Al Ray De Carlos", which TomTom
--   classifies as an Artist, not a tourist attraction. The row was already
--   persisted in `places` when the read path had no category filter.
--
--   The read path now re-validates cached rows through
--   selectTouristPois/isTouristPoi, so this row is masked on read. The row
--   still occupies the cache and would resurface if the filter is ever
--   weakened, so it is removed here rather than left to the TTL.
--
-- DESIGN NOTES:
--   - The delete is identity-scoped: it matches both the city and the exact
--     name, so no other Manila row is touched.
--   - The title is normalized with the same trim/regex that
--     touristPoiService uses for identity, because TomTom has returned this
--     POI with differing whitespace and casing.
--   - Re-running is safe: once the row is gone the delete matches nothing.
--   - No RLS change, no schema change, no cascade: this is a one-row data fix.

DELETE FROM places
WHERE city_id = 'manila'
  AND lower(regexp_replace(title, '\s+', ' ', 'g')) = 'al ray de carlos'
  AND lower(coalesce(category, '')) = 'artist';