ALTER TABLE members
  ADD COLUMN IF NOT EXISTS full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 60),
  ADD COLUMN IF NOT EXISTS bio text NOT NULL DEFAULT '' CHECK (char_length(bio) <= 160),
  ADD COLUMN IF NOT EXISTS birthday date,
  ADD COLUMN IF NOT EXISTS avatar bytea,
  ADD COLUMN IF NOT EXISTS avatar_type text CHECK (avatar_type IN ('image/webp', 'image/jpeg', 'image/png')),
  ADD COLUMN IF NOT EXISTS avatar_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS joined_at timestamptz NOT NULL DEFAULT now();
