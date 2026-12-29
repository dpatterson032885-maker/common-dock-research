-- A cell is a stack of 500,000 unit pixels. Untouched stacks need no rows.
-- The high part of the primary key encodes the 40 by 40 block.
CREATE TABLE planet_cells (
  sid INTEGER PRIMARY KEY CHECK(sid BETWEEN 0 AND 1999999),
  depth INTEGER NOT NULL CHECK(depth BETWEEN 1 AND 500000)
);
--> statement-breakpoint

-- bid -1 is the planet, the other ids correspond to blocks.
CREATE TABLE planet_counts (
  bid INTEGER PRIMARY KEY CHECK(bid BETWEEN -1 AND 1249),
  n INTEGER NOT NULL CHECK(n BETWEEN 1 AND CASE WHEN bid=-1 THEN 1000000000000 ELSE 800000000 END)
);
--> statement-breakpoint

CREATE TABLE planet_miners (
  uid TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  team TEXT NOT NULL,
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  dx INTEGER,
  dy INTEGER,
  joined INTEGER NOT NULL,
  seen INTEGER NOT NULL,
  dig INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0 CHECK(total BETWEEN 0 AND 1000000000000),
  ready INTEGER NOT NULL,
  posted INTEGER NOT NULL DEFAULT 0,
  ticket TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX planet_seen ON planet_miners(seen DESC);
--> statement-breakpoint
CREATE INDEX planet_joined ON planet_miners(joined);
--> statement-breakpoint
CREATE INDEX planet_waiting ON planet_miners(seen) WHERE total=0;
--> statement-breakpoint

CREATE TABLE planet_teams (
  team TEXT PRIMARY KEY NOT NULL,
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  n INTEGER NOT NULL CHECK(n BETWEEN 1 AND 1000000000000),
  founded INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX planet_top ON planet_teams(n DESC,team ASC);
--> statement-breakpoint
CREATE INDEX planet_founded ON planet_teams(founded);
--> statement-breakpoint

CREATE TABLE planet_messages (
  mid INTEGER PRIMARY KEY AUTOINCREMENT,
  uid TEXT NOT NULL,
  name TEXT NOT NULL,
  team TEXT NOT NULL,
  x INTEGER NOT NULL,
  y INTEGER NOT NULL,
  text TEXT NOT NULL,
  at INTEGER NOT NULL,
  nonce TEXT NOT NULL,
  UNIQUE(uid,nonce)
);
