CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  base_count INTEGER NOT NULL CHECK(base_count >= 0),
  revision INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS votes (
  project_id TEXT NOT NULL REFERENCES projects(id),
  visitor_id TEXT NOT NULL,
  PRIMARY KEY(project_id, visitor_id)
);
INSERT OR IGNORE INTO projects (id, base_count) VALUES
  ('in-mates', 932), ('em-depilacion', 1255), ('lm-tienda-deco', 1082);

