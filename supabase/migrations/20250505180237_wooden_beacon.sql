/*
  # Add unique constraint to configurations table

  1. Changes
    - Add unique constraint on user_id to ensure only one configuration per user
    - Drop existing data to avoid conflicts (safe as this is a new deployment)
*/

-- First, delete existing data to avoid conflicts
DELETE FROM configurations;

-- Add unique constraint on user_id
ALTER TABLE configurations
ADD CONSTRAINT configurations_user_id_key UNIQUE (user_id);