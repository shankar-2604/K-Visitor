/*
  # Auto Check-Out Visitors at Midnight

  ## Purpose
  Automatically check out all visitors who are still in 'checked_in' status
  at the end of the day (11:59 PM).

  ## Changes
  1. Create a function to check out all active visitors
  2. This function will be called via scheduled job at 11:59 PM daily

  ## Logic
  - Update all visitor_logs where:
    - Status is 'checked_in'
    - Check-in date is today or earlier
    - Set check_out_time to current timestamp
    - Set status to 'checked_out'
*/

-- Function to auto check-out all active visitors
CREATE OR REPLACE FUNCTION auto_checkout_visitors_at_midnight()
RETURNS INTEGER AS $$
DECLARE
  checked_out_count INTEGER;
BEGIN
  WITH updated_logs AS (
    UPDATE visitor_logs
    SET 
      check_out_time = CURRENT_TIMESTAMP,
      status = 'checked_out',
      checked_out_by = NULL
    WHERE status = 'checked_in'
      AND DATE(check_in_time) <= CURRENT_DATE
    RETURNING id
  )
  SELECT COUNT(*) INTO checked_out_count FROM updated_logs;
  
  RETURN checked_out_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add comment for documentation
COMMENT ON FUNCTION auto_checkout_visitors_at_midnight() IS 
'Automatically checks out all visitors still in checked_in status at end of day. Returns count of checked out visitors.';
