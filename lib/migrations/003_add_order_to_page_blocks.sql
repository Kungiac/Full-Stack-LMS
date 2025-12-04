-- Add order column to page_blocks table for block ordering
ALTER TABLE page_blocks
ADD COLUMN IF NOT EXISTS "order" INTEGER DEFAULT 0;

-- Create index on order for efficient sorting
CREATE INDEX IF NOT EXISTS idx_page_blocks_order ON page_blocks(page_id, "order");
