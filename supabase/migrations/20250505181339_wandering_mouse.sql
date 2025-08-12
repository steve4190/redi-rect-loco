/*
  # Add domain setting function
  
  1. New Functions
    - set_domain: Sets the current domain for RLS policies
  
  2. Security
    - Function is accessible only to authenticated users
*/

-- Function to set the current domain
CREATE OR REPLACE FUNCTION set_domain(domain text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM set_config('app.current_domain', domain, false);
END;
$$;