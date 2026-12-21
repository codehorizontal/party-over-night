ALTER TABLE event
  ADD COLUMN IF NOT EXISTS selected_venue text,
  ADD COLUMN IF NOT EXISTS venue_finalized_at timestamptz;

CREATE TABLE IF NOT EXISTS venue_votes (
  member_id uuid PRIMARY KEY REFERENCES members(id) ON DELETE CASCADE,
  venue text NOT NULL CHECK (char_length(venue) <= 40)
);
