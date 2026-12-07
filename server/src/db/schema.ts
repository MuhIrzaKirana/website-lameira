/**
 * PostgreSQL schema (PRD §4.2). Idempotent: safe to run on every boot.
 */
export const schemaSql = `
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(120) NOT NULL,
  whatsapp_number VARCHAR(20) UNIQUE NOT NULL,
  email VARCHAR(150) UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(50) UNIQUE NOT NULL,
  name_id VARCHAR(100) NOT NULL,
  name_en VARCHAR(100) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id INT NOT NULL REFERENCES categories(id),
  sku VARCHAR(40) UNIQUE NOT NULL,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(170) UNIQUE NOT NULL,
  transaction_type VARCHAR(10) NOT NULL CHECK (transaction_type IN ('sewa', 'beli')),
  price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
  total_stock INT NOT NULL DEFAULT 0 CHECK (total_stock >= 0),
  cleaning_buffer_hours INT NOT NULL DEFAULT 12 CHECK (cleaning_buffer_hours >= 0),
  short_spec VARCHAR(255) NOT NULL,
  description TEXT,
  included_items TEXT,
  replacement_cost NUMERIC(12,2) NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);

CREATE TABLE IF NOT EXISTS product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  alt_text VARCHAR(160),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);

CREATE TABLE IF NOT EXISTS rentals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code VARCHAR(25) UNIQUE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_whatsapp VARCHAR(20) NOT NULL,
  pickup_at TIMESTAMPTZ NOT NULL,
  return_at TIMESTAMPTZ NOT NULL,
  actual_pickup_at TIMESTAMPTZ,
  actual_return_at TIMESTAMPTZ,
  duration_days INT NOT NULL CHECK (duration_days >= 1),
  total_amount NUMERIC(12,2) NOT NULL,
  agreed_amount NUMERIC(12,2),
  penalty_fee NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_method VARCHAR(20) CHECK (payment_method IN ('tunai', 'qris', 'transfer')),
  guarantee_type VARCHAR(30) CHECK (guarantee_type IN ('E-KTP', 'SIM', 'KTM', 'PASPOR')),
  guarantee_number VARCHAR(50),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'booked', 'active', 'returned', 'cancelled')),
  customer_notes TEXT,
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (return_at > pickup_at)
);
CREATE INDEX IF NOT EXISTS idx_rentals_status_window ON rentals(status, pickup_at, return_at);
CREATE INDEX IF NOT EXISTS idx_rentals_user ON rentals(user_id);

CREATE TABLE IF NOT EXISTS rental_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rental_id UUID NOT NULL REFERENCES rentals(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  transaction_type VARCHAR(10) NOT NULL CHECK (transaction_type IN ('sewa', 'beli')),
  quantity INT NOT NULL CHECK (quantity >= 1),
  unit_price NUMERIC(12,2) NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL,
  checkout_condition VARCHAR(100) NOT NULL DEFAULT 'Lengkap & Baik',
  return_condition VARCHAR(100)
);
CREATE INDEX IF NOT EXISTS idx_rental_items_rental ON rental_items(rental_id);
CREATE INDEX IF NOT EXISTS idx_rental_items_product ON rental_items(product_id);

CREATE TABLE IF NOT EXISTS mountains (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  province VARCHAR(80) NOT NULL,
  elevation_masl INT NOT NULL,
  latitude DECIMAL(9,6) NOT NULL,
  longitude DECIMAL(9,6) NOT NULL
);

CREATE TABLE IF NOT EXISTS open_trips (
  id SERIAL PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  mountain_name VARCHAR(120) NOT NULL,
  departure_date DATE NOT NULL,
  duration_text VARCHAR(60) NOT NULL,
  price_per_pax NUMERIC(12,2) NOT NULL,
  quota_total INT NOT NULL,
  quota_booked INT NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'soon' CHECK (status IN ('available', 'soon', 'full')),
  poster_url TEXT
);

CREATE TABLE IF NOT EXISTS faqs (
  id SERIAL PRIMARY KEY,
  question_id TEXT NOT NULL,
  answer_id TEXT NOT NULL,
  question_en TEXT NOT NULL,
  answer_en TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS store_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  city_label VARCHAR(80) NOT NULL,
  address TEXT NOT NULL,
  operating_hours_id VARCHAR(120) NOT NULL,
  operating_hours_en VARCHAR(120) NOT NULL,
  latitude DECIMAL(9,6) NOT NULL,
  longitude DECIMAL(9,6) NOT NULL,
  google_maps_url TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`
