-- Database Schema for Product Features
-- This schema adds support for product features with full details

-- 1. Create features table to store centralized feature information
CREATE TABLE IF NOT EXISTS features (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  image_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_features_name ON features(name);

-- 2. Create product_features table (junction table)
-- This table links products to their features

-- Handle migration for existing table (if any)
DO $$ 
BEGIN 
    -- If product_features exists but has old feature_name column, migrate it
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='product_features' AND column_name='feature_name') THEN
        -- Add feature_id if missing
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='product_features' AND column_name='feature_id') THEN
            ALTER TABLE product_features ADD COLUMN feature_id INTEGER;
        END IF;
        
        -- Make feature_name NULLABLE so new inserts don't fail
        ALTER TABLE product_features ALTER COLUMN feature_name DROP NOT NULL;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS product_features (
  id SERIAL PRIMARY KEY,
  product_id VARCHAR(255) NOT NULL,
  feature_id INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  -- Ensure unique combination of product and feature
  UNIQUE(product_id, feature_id),
  -- Foreign key constraint to products table
  CONSTRAINT fk_product_features_product
    FOREIGN KEY (product_id)
    REFERENCES products(id)
    ON DELETE CASCADE,
  -- Foreign key constraint to features table
  CONSTRAINT fk_product_features_feature
    FOREIGN KEY (feature_id)
    REFERENCES features(id)
    ON DELETE CASCADE
);

-- Ensure constraints and indexes exist even if table was already there
ALTER TABLE product_features DROP CONSTRAINT IF EXISTS fk_product_features_feature;
ALTER TABLE product_features 
  ADD CONSTRAINT fk_product_features_feature 
  FOREIGN KEY (feature_id) REFERENCES features(id) ON DELETE CASCADE;

-- CRITICAL: Ensure unique constraint exists for ON CONFLICT to work
ALTER TABLE product_features DROP CONSTRAINT IF EXISTS product_features_product_id_feature_id_key;
ALTER TABLE product_features 
  ADD CONSTRAINT product_features_product_id_feature_id_key UNIQUE(product_id, feature_id);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_product_features_product_id ON product_features(product_id);
CREATE INDEX IF NOT EXISTS idx_product_features_feature_id ON product_features(feature_id);

-- Migration hint: If you had data in an old product_features table with feature_name:
-- 1. Insert distinct feature names into 'features' table
-- 2. Match names to get IDs and insert into new 'product_features' table

-- Example query to get all features for a product:
/*
SELECT f.* 
FROM features f
JOIN product_features pf ON pf.feature_id = f.id
WHERE pf.product_id = 'prod_123' 
ORDER BY f.name;
*/



