-- One public time-trial champion per road. Replacing the winner retires
-- its previous control recording. No accounts, addresses or run history.
CREATE TABLE hyperway_champions (
  course INTEGER NOT NULL PRIMARY KEY CHECK (course BETWEEN 0 AND 13),
  car INTEGER NOT NULL CHECK (car IN (0,1,2)),
  ms INTEGER NOT NULL CHECK (ms BETWEEN 1 AND 300000),
  initials TEXT NOT NULL CHECK (initials GLOB '[A-Z0-9][A-Z0-9][A-Z0-9]'),
  tape TEXT NOT NULL CHECK (length(tape) BETWEEN 1 AND 18000 AND tape NOT GLOB '*[^0-9A-Za-z_-]*')
);
