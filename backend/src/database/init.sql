CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS plants (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  latin_name VARCHAR(255),
  category_id INTEGER REFERENCES categories(id),
  price DECIMAL(10,2) CHECK (price >= 0),
  image_svg TEXT,
  tags TEXT[],
  description TEXT,
  care_watering VARCHAR(50),
  care_light VARCHAR(50),
  care_humidity VARCHAR(50),
  care_temp VARCHAR(50),
  care_growth VARCHAR(50),
  mood VARCHAR(100),
  seasonal_month VARCHAR(20),
  is_featured BOOLEAN DEFAULT false,
  stock INTEGER DEFAULT 0 CHECK (stock >= 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_plants_category ON plants(category_id);
CREATE INDEX idx_plants_mood ON plants(mood);
CREATE INDEX idx_plants_seasonal_month ON plants(seasonal_month);
CREATE INDEX idx_plants_is_featured ON plants(is_featured);
CREATE INDEX idx_plants_name ON plants(name);

CREATE TABLE IF NOT EXISTS plant_varieties (
  id SERIAL PRIMARY KEY,
  plant_id INTEGER REFERENCES plants(id) ON DELETE CASCADE,
  variety_name VARCHAR(255),
  price DECIMAL(10,2) CHECK (price >= 0),
  stock INTEGER DEFAULT 0 CHECK (stock >= 0)
);

CREATE INDEX idx_plant_varieties_plant ON plant_varieties(plant_id);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20),
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'super_admin')),
  is_banned BOOLEAN DEFAULT false,
  banned_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);

CREATE TABLE IF NOT EXISTS addresses (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  label VARCHAR(50),
  street VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(100),
  zip VARCHAR(20),
  country VARCHAR(100) DEFAULT 'Nepal',
  is_default BOOLEAN DEFAULT false
);

CREATE INDEX idx_addresses_user ON addresses(user_id);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  total DECIMAL(10,2) CHECK (total >= 0),
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
  shipping_address_id INTEGER REFERENCES addresses(id),
  payment_method VARCHAR(20) DEFAULT 'cod',
  payment_status VARCHAR(20) DEFAULT 'pending',
  khalti_transaction_id VARCHAR(255),
  order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  plant_id INTEGER REFERENCES plants(id),
  quantity INTEGER DEFAULT 1 CHECK (quantity > 0),
  price DECIMAL(10,2) CHECK (price >= 0)
);

CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_plant ON order_items(plant_id);

CREATE TABLE IF NOT EXISTS subscription_plans (
  id SERIAL PRIMARY KEY,
  tier VARCHAR(50) UNIQUE NOT NULL CHECK (tier IN ('Seed', 'Bloom', 'Garden')),
  price DECIMAL(10,2) CHECK (price >= 0),
  features TEXT[],
  icon VARCHAR(10),
  tagline VARCHAR(255),
  header_bg VARCHAR(255),
  header_color VARCHAR(50),
  cta_text VARCHAR(100),
  cta_bg VARCHAR(50),
  cta_color VARCHAR(50) DEFAULT '#fff',
  is_popular BOOLEAN DEFAULT false
);

CREATE TABLE IF NOT EXISTS user_subscriptions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  plan_id INTEGER REFERENCES subscription_plans(id),
  start_date DATE DEFAULT CURRENT_DATE,
  next_delivery DATE,
  payment_method VARCHAR(20) DEFAULT 'cod',
  payment_status VARCHAR(20) DEFAULT 'pending',
  khalti_transaction_id VARCHAR(255),
  status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'paused', 'cancelled', 'expired', 'pending')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  cancelled_at TIMESTAMP
);

CREATE INDEX idx_user_subscriptions_user ON user_subscriptions(user_id);
CREATE INDEX idx_user_subscriptions_status ON user_subscriptions(status);

CREATE TABLE IF NOT EXISTS workshops (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL CHECK (status IN ('LIVE', 'Upcoming', 'Monthly', 'Past', 'Cancelled')),
  date DATE,
  time VARCHAR(50),
  duration VARCHAR(50),
  location VARCHAR(255),
  seats_available INTEGER CHECK (seats_available >= 0),
  price DECIMAL(10,2) CHECK (price >= 0),
  host_name VARCHAR(255),
  host_role VARCHAR(255),
  host_initials VARCHAR(10),
  host_color VARCHAR(50),
  description TEXT,
  is_free BOOLEAN DEFAULT false,
  has_kit BOOLEAN DEFAULT false,
  kit_price DECIMAL(10,2) CHECK (kit_price >= 0),
  viewer_count INTEGER DEFAULT 0 CHECK (viewer_count >= 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_workshops_status ON workshops(status);
CREATE INDEX idx_workshops_date ON workshops(date);

CREATE TABLE IF NOT EXISTS workshop_registrations (
  id SERIAL PRIMARY KEY,
  workshop_id INTEGER REFERENCES workshops(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(workshop_id, user_id)
);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  plant_id INTEGER REFERENCES plants(id),
  reviewer_initials VARCHAR(10),
  reviewer_name VARCHAR(255),
  rating INTEGER DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  content TEXT,
  avatar_bg VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_reviews_plant ON reviews(plant_id);
CREATE INDEX idx_reviews_user ON reviews(user_id);

CREATE TABLE IF NOT EXISTS contacts (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  message TEXT,
  status VARCHAR(20) DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'replied')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_contacts_status ON contacts(status);

CREATE TABLE IF NOT EXISTS cart_items (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  session_id VARCHAR(255),
  plant_id INTEGER REFERENCES plants(id) ON DELETE CASCADE,
  variety_id INTEGER REFERENCES plant_varieties(id) ON DELETE CASCADE,
  quantity INTEGER DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_cart_items_user ON cart_items(user_id);
CREATE INDEX idx_cart_items_session ON cart_items(session_id);

CREATE TABLE IF NOT EXISTS newsletters (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  subscribed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_active BOOLEAN DEFAULT true
);

CREATE INDEX idx_newsletters_email ON newsletters(email);

-- Audit log for tracking admin actions
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  user_email VARCHAR(255),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(50),
  entity_id INTEGER,
  details JSONB,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at);
