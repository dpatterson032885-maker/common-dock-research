-- Only miners who explicitly enable sharing have a portable profile.
-- Existing credits, cells and anonymous browser IDs remain untouched.
CREATE TABLE planet_profiles (
 uid TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL,
 team TEXT NOT NULL,
 flags TEXT NOT NULL,
 home TEXT,
 rev INTEGER NOT NULL DEFAULT 1,
 created INTEGER NOT NULL,
 proof TEXT UNIQUE,
 expires INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE INDEX planet_profiles_created ON planet_profiles(created);
--> statement-breakpoint
CREATE TABLE planet_devices (
 token TEXT PRIMARY KEY NOT NULL,
 uid TEXT NOT NULL REFERENCES planet_profiles(uid) ON DELETE CASCADE,
 added INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX planet_devices_owner ON planet_devices(uid);
