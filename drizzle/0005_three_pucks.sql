-- The timed game keeps its own scores and tickets in the original tables.
-- Never reinterpret them as unlimited-time three-puck results.
CREATE TABLE astral_three_best (
  period TEXT NOT NULL,
  initials TEXT NOT NULL CHECK (initials GLOB '[A-Z0-9][A-Z0-9][A-Z0-9]'),
  score INTEGER NOT NULL CHECK (score >= 0),
  orbit INTEGER NOT NULL CHECK (orbit >= 1),
  achieved INTEGER NOT NULL,
  PRIMARY KEY (period, initials)
);
--> statement-breakpoint
CREATE INDEX astral_three_order ON astral_three_best(period, score DESC, achieved, initials);
--> statement-breakpoint
CREATE TABLE astral_three_runs (
  ticket TEXT PRIMARY KEY NOT NULL,
  started INTEGER NOT NULL,
  touched INTEGER NOT NULL,
  initials TEXT,
  score INTEGER,
  orbit INTEGER,
  seconds INTEGER,
  improved INTEGER,
  best INTEGER,
  rank INTEGER
);
--> statement-breakpoint
CREATE INDEX astral_three_expiry ON astral_three_runs(touched);
--> statement-breakpoint
CREATE INDEX astral_three_starts ON astral_three_runs(started);
