CREATE TABLE IF NOT EXISTS event (
  id integer PRIMARY KEY CHECK (id = 1),
  selected_date date,
  finalized_at timestamptz,
  CHECK ((selected_date IS NULL) = (finalized_at IS NULL))
);

INSERT INTO event (id) VALUES (1) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS members (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 32),
  name_key text NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  member_id uuid REFERENCES members(id) ON DELETE CASCADE,
  is_organizer boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL,
  CHECK ((member_id IS NOT NULL) <> is_organizer)
);

CREATE TABLE IF NOT EXISTS ballots (
  member_id uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  day date NOT NULL,
  status text NOT NULL CHECK (status IN ('available', 'busy')),
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 240),
  PRIMARY KEY (member_id, day),
  CHECK (status = 'busy' OR note = '')
);
