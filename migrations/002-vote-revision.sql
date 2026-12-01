CREATE TRIGGER IF NOT EXISTS record_vote
AFTER INSERT ON votes
BEGIN
  UPDATE projects SET revision = revision + 1 WHERE id = NEW.project_id;
END;

CREATE TRIGGER IF NOT EXISTS remove_vote
AFTER DELETE ON votes
BEGIN
  UPDATE projects SET revision = revision + 1 WHERE id = OLD.project_id;
END;
