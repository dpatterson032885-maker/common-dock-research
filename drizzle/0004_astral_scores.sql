-- One best per three-character arcade tag in each active period.
CREATE TABLE astral_best (
  period TEXT NOT NULL,
  initials TEXT NOT NULL CHECK (initials GLOB '[A-Z0-9][A-Z0-9][A-Z0-9]'),
  score INTEGER NOT NULL CHECK (score >= 0),
  tier INTEGER NOT NULL CHECK (tier BETWEEN 1 AND 3),
  achieved INTEGER NOT NULL,
  PRIMARY KEY (period, initials)
);
--> statement-breakpoint
CREATE INDEX astral_order ON astral_best(period, score DESC, achieved, initials);
--> statement-breakpoint
-- Temporary single-use tickets and receipts. No player accounts or network identifiers.
CREATE TABLE astral_runs (
  ticket TEXT PRIMARY KEY NOT NULL,
  started INTEGER NOT NULL,
  initials TEXT,
  score INTEGER,
  tier INTEGER,
  seconds INTEGER,
  improved INTEGER,
  best INTEGER,
  rank INTEGER
);
--> statement-breakpoint
CREATE INDEX astral_expiry ON astral_runs(started);
