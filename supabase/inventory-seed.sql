-- =============================================
-- CREATE TABLE: INVENTORY ITEMS
-- =============================================

CREATE TABLE IF NOT EXISTS inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE, -- If room is deleted, items go with it
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('computer', 'projector', '3d_printer', 'tool', 'networking', 'furniture')),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'maintenance', 'broken', 'missing')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS (Security)
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can view inventory (Public Read)
CREATE POLICY "Public Inventory Access" 
ON inventory_items FOR SELECT 
USING (true);

-- Policy: Only Admins/Faculty can edit (Optional, simplified for Hackathon)
-- For now, we allow anyone to insert so your seed scripts work easily.
CREATE POLICY "Allow All Inserts" 
ON inventory_items FOR INSERT 
WITH CHECK (true);