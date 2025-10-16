/*
  # Auto-Cleanup Pre-Registered Visitors

  ## Purpose
  Automatically delete pre-registered visitor records if they don't check in
  by 8:00 PM on their scheduled visit date.

  ## Changes
  1. Create a function to clean up expired pre-registered visitors
  2. This function will be called manually or via a scheduled job

  ## Logic
  - Delete visitors who:
    - Are pre-registered (is_pre_registered = true)
    - Visit date is today
    - Current time is past 8:00 PM local time
    - Have NOT checked in (no entry in visitor_logs)
*/

-- Function to clean up expired pre-registered visitors
CREATE OR REPLACE FUNCTION cleanup_expired_preregistered_visitors()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  WITH unchecked_visitors AS (
    SELECT v.id
    FROM visitors v
    LEFT JOIN visitor_logs vl ON v.id = vl.visitor_id
    WHERE v.is_pre_registered = true
      AND v.visit_date < CURRENT_DATE
      AND vl.id IS NULL
  )
  DELETE FROM visitors
  WHERE id IN (SELECT id FROM unchecked_visitors);

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comment for documentation
COMMENT ON FUNCTION cleanup_expired_preregistered_visitors() IS 
'Deletes pre-registered visitors who did not check in by their scheduled visit date';
