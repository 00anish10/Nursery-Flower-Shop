import bcrypt from 'bcryptjs';
import pool from './database/connection';

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Truncate all tables in dependency order
    await client.query('TRUNCATE TABLE cart_items, workshop_registrations, order_items, orders, reviews, user_subscriptions, subscription_plans, contacts, newsletters, plant_varieties, plants, categories, addresses, workshops, users RESTART IDENTITY CASCADE');

    // Seed categories
    const categories = [
      { name: 'Indoor Plants', slug: 'indoor' },
      { name: 'Outdoor Plants', slug: 'outdoor' },
      { name: 'Rare & Exotic', slug: 'rare-exotic' },
      { name: 'Statement Plants', slug: 'statement' },
      { name: 'Succulents', slug: 'succulents' },
      { name: 'Flowering Plants', slug: 'flowering' },
      { name: 'Air Purifying', slug: 'air-purifying' },
      { name: 'Pet Safe', slug: 'pet-safe' },
      { name: 'Hanging Plants', slug: 'hanging' },
      { name: 'Bouquets & Arrangements', slug: 'bouquets' },
      { name: 'Gift Sets', slug: 'gift-sets' },
    ];

    for (const cat of categories) {
      await client.query(
        'INSERT INTO categories (name, slug) VALUES ($1, $2)',
        [cat.name, cat.slug]
      );
    }

    // Seed subscription plans
    await client.query(
      `INSERT INTO subscription_plans (tier, price, features, icon, tagline, header_bg, header_color, cta_text, cta_bg, cta_color, is_popular)
       VALUES
       ('Seed', 999, ARRAY['2 easy-care starter plants', 'Premium potting mix (500g)', 'Illustrated care guide booklet', '1 seasonal bloom cutting', 'Plant parent tips newsletter'], '🌱', 'Perfect for beginners', 'linear-gradient(135deg, var(--g100), var(--g50))', 'var(--g900)', 'Start Seed Box', 'var(--g100)', 'var(--g900)', false),
       ('Bloom', 1899, ARRAY['4 curated indoor plants', 'Signature soil blend (1kg)', '1 rare / collector''s plant', 'Handmade ceramic pot (monthly)', 'Exclusive member discounts 15%', 'Priority workshop access'], '🌸', 'Most loved — best value', 'linear-gradient(135deg, var(--g700), var(--g500))', '#fff', 'Start Bloom Box', 'var(--g700)', '#fff', true),
       ('Garden', 3499, ARRAY['6–8 premium & rare plants', 'Full soil + fertiliser kit', 'Hand-thrown artisan pots (2)', 'Dedicated plant consultant', 'Free same-day delivery always', '25% discount storewide', 'VIP workshop + event access'], '🌳', 'The ultimate plant parent', 'linear-gradient(135deg, var(--bark), var(--g900))', '#fff', 'Start Garden Box', 'var(--bark)', '#fff', false)`
    );

    // Seed demo users
    const demoPassword = await bcrypt.hash('demo123456', 12);
    await client.query(
      `INSERT INTO users (name, email, password_hash, role) VALUES
       ('Demo Customer', 'demo@bloomroots.com', $1, 'customer'),
       ('Admin User', 'admin@bloomroots.com', $1, 'admin'),
       ('Super Admin', 'super@bloomroots.com', $1, 'super_admin')`,
      [demoPassword]
    );

    // Seed plants with category mapping
    const plantData = [
      { name: 'Monstera Deliciosa', latin_name: 'Monstera deliciosa', category: 'Indoor Plants', mood: 'calm', seasonal_month: 'june', featured: true, stock: 25, tags: ['Low Light', 'Air Purifier', 'Pet Safe', 'Rare'], price: 2400, care: ['Moderate', 'Bright Indirect', 'High (60-80%)', '18-28°C', 'Fast'] },
      { name: 'Bird of Paradise', latin_name: 'Strelitzia reginae', category: 'Statement Plants', mood: 'energetic', seasonal_month: 'april', featured: true, stock: 15, tags: ['Bright Light', 'Statement'], price: 1600, care: ['Moderate', 'Bright Direct', 'Medium (40-60%)', '18-30°C', 'Moderate'] },
      { name: 'Purple Orchid', latin_name: 'Cattleya purpurata', category: 'Indoor Plants', mood: 'romantic', seasonal_month: 'march', featured: true, stock: 20, tags: ['Rare', 'Fragrant'], price: 1300, care: ['Low', 'Bright Indirect', 'High (60-80%)', '18-26°C', 'Slow'] },
      { name: 'Peace Lily', latin_name: 'Spathiphyllum wallisii', category: 'Indoor Plants', mood: 'calm', seasonal_month: 'march', featured: true, stock: 40, tags: ['Beginner', 'Indoor'], price: 700, care: ['Moderate', 'Low Light', 'Medium (40-60%)', '18-28°C', 'Moderate'] },
      { name: 'Snake Plant', latin_name: 'Sansevieria trifasciata', category: 'Indoor Plants', mood: 'focus', seasonal_month: 'august', featured: false, stock: 50, tags: ['Beginner', 'Low Light', 'Air Purifier'], price: 900, care: ['Low', 'Low Light', 'Low (20-40%)', '15-30°C', 'Slow'] },
      { name: 'Hibiscus', latin_name: 'Hibiscus rosa-sinensis', category: 'Outdoor Plants', mood: 'energetic', seasonal_month: 'august', featured: false, stock: 30, tags: ['Bright Light', 'Flowering'], price: 1100, care: ['Moderate', 'Bright Direct', 'Medium (40-60%)', '20-32°C', 'Fast'] },
      { name: 'Rare Monstera Albo', latin_name: 'Monstera deliciosa Albo Borsigiana', category: 'Rare & Exotic', mood: 'wild', seasonal_month: 'june', featured: false, stock: 5, tags: ['Rare', 'Collector', 'Variegated'], price: 6000, care: ['Moderate', 'Bright Indirect', 'High (60-80%)', '18-28°C', 'Moderate'] },
      { name: 'Lavender', latin_name: 'Lavandula angustifolia', category: 'Outdoor Plants', mood: 'calm', seasonal_month: 'october', featured: false, stock: 60, tags: ['Fragrant', 'Outdoor'], price: 400, care: ['Low', 'Bright Direct', 'Low (20-40%)', '15-28°C', 'Moderate'] },
      { name: 'Fiddle Leaf Fig', latin_name: 'Ficus lyrata', category: 'Statement Plants', mood: 'focus', seasonal_month: 'june', featured: false, stock: 12, tags: ['Statement', 'Indoor', 'Trending'], price: 2750, care: ['Moderate', 'Bright Indirect', 'Medium (40-60%)', '18-28°C', 'Moderate'] },
      { name: 'Anthurium', latin_name: 'Anthurium andraeanum', category: 'Indoor Plants', mood: 'romantic', seasonal_month: 'june', featured: false, stock: 22, tags: ['Flowering', 'Indoor'], price: 1400, care: ['Moderate', 'Bright Indirect', 'High (60-80%)', '18-28°C', 'Moderate'] },
      { name: 'String of Pearls', latin_name: 'Curio rowleyanus', category: 'Succulents', mood: 'wild', seasonal_month: 'april', featured: false, stock: 18, tags: ['Hanging', 'Succulent'], price: 800, care: ['Low', 'Bright Indirect', 'Low (20-40%)', '18-28°C', 'Fast'] },
      { name: 'Jasmine', latin_name: 'Jasminum officinale', category: 'Outdoor Plants', mood: 'romantic', seasonal_month: 'august', featured: false, stock: 35, tags: ['Fragrant', 'Climbing'], price: 750, care: ['Moderate', 'Bright Direct', 'Medium (40-60%)', '18-28°C', 'Fast'] },
      { name: 'Calathea Orbifolia', latin_name: 'Calathea orbifolia', category: 'Indoor Plants', mood: 'calm', seasonal_month: 'march', featured: false, stock: 10, tags: ['Rare', 'Pet Safe', 'Indoor'], price: 1700, care: ['Moderate', 'Low Light', 'High (60-80%)', '18-26°C', 'Moderate'] },
      { name: 'Cherry Blossom', latin_name: 'Prunus serrulata', category: 'Outdoor Plants', mood: 'romantic', seasonal_month: 'march', featured: false, stock: 8, tags: ['Seasonal', 'Statement', 'Fragrant'], price: 3750, care: ['Moderate', 'Bright Direct', 'Medium (40-60%)', '5-25°C', 'Moderate'] },
      { name: 'Aloe Vera', latin_name: 'Aloe barbadensis miller', category: 'Succulents', mood: 'focus', seasonal_month: 'april', featured: false, stock: 45, tags: ['Succulent', 'Medicinal', 'Beginner'], price: 450, care: ['Very Low', 'Bright Direct', 'Low (20-40%)', '15-30°C', 'Moderate'] },
      { name: 'Boston Fern', latin_name: 'Nephrolepis exaltata', category: 'Hanging Plants', mood: 'calm', seasonal_month: 'june', featured: false, stock: 28, tags: ['Hanging', 'Air Purifier', 'Pet Safe'], price: 600, care: ['Moderate', 'Indirect', 'High (60-80%)', '18-24°C', 'Fast'] },
      { name: 'ZZ Plant', latin_name: 'Zamioculcas zamiifolia', category: 'Indoor Plants', mood: 'focus', seasonal_month: 'march', featured: false, stock: 35, tags: ['Low Light', 'Air Purifier', 'Beginner'], price: 800, care: ['Low', 'Low Light', 'Medium (40-60%)', '18-28°C', 'Slow'] },
      { name: 'Pothos Golden', latin_name: 'Epipremnum aureum', category: 'Hanging Plants', mood: 'calm', seasonal_month: 'june', featured: false, stock: 50, tags: ['Hanging', 'Beginner', 'Air Purifier'], price: 350, care: ['Low', 'Low Light', 'Medium (40-60%)', '15-30°C', 'Fast'] },
      { name: 'Chinese Money Plant', latin_name: 'Pilea peperomioides', category: 'Indoor Plants', mood: 'calm', seasonal_month: 'april', featured: false, stock: 22, tags: ['Trending', 'Pet Safe', 'Indoor'], price: 750, care: ['Moderate', 'Bright Indirect', 'Medium (40-60%)', '18-26°C', 'Fast'] },
      { name: 'Venus Flytrap', latin_name: 'Dionaea muscipula', category: 'Rare & Exotic', mood: 'wild', seasonal_month: 'june', featured: false, stock: 10, tags: ['Carnivorous', 'Unique', 'Rare'], price: 1250, care: ['Special', 'Bright Direct', 'High (60-80%)', '15-30°C', 'Moderate'] },
    ];

    for (const plant of plantData) {
      const cat = await client.query('SELECT id FROM categories WHERE name = $1', [plant.category]);
      const categoryId = cat.rows[0]?.id || null;
      await client.query(
        `INSERT INTO plants (name, latin_name, category_id, mood, seasonal_month, is_featured, stock, tags, price, care_watering, care_light, care_humidity, care_temp, care_growth)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [plant.name, plant.latin_name, categoryId, plant.mood, plant.seasonal_month, plant.featured, plant.stock, plant.tags, plant.price, ...plant.care]
      );
    }

    // Seed flower bouquets & arrangements
    const bouquetData = [
      { name: 'Classic Romance Bouquet', category: 'Bouquets & Arrangements', mood: 'romantic', seasonal_month: 'february', featured: true, stock: 15, tags: ['Best Seller', 'Roses', 'Same-Day Delivery'], price: 1750, desc: '12 premium red roses wrapped in silk with eucalyptus accents.' },
      { name: 'Sunshine Burst Arrangement', category: 'Bouquets & Arrangements', mood: 'energetic', seasonal_month: 'march', featured: true, stock: 20, tags: ['Sunflowers', 'Bright', 'Cheerful'], price: 1400, desc: 'Yellow sunflowers, white daisies, and golden chrysanthemums in a ceramic vase.' },
      { name: 'Wildflower Meadow Bouquet', category: 'Bouquets & Arrangements', mood: 'wild', seasonal_month: 'june', featured: false, stock: 18, tags: ['Wildflowers', 'Rustic', 'Seasonal'], price: 1100, desc: 'Hand-picked seasonal wildflowers wrapped in kraft paper with jute twine.' },
      { name: 'Elegant Orchid Cascade', category: 'Bouquets & Arrangements', mood: 'calm', seasonal_month: 'april', featured: true, stock: 10, tags: ['Orchids', 'Luxury', 'Premium'], price: 2750, desc: 'Cascading Phalaenopsis orchids with white dendrobiums in a sculptural arrangement.' },
      { name: 'Blush & Bloom Bridal Set', category: 'Bouquets & Arrangements', mood: 'romantic', seasonal_month: 'march', featured: false, stock: 8, tags: ['Bridal', 'Peonies', 'Wedding'], price: 4250, desc: 'Premium bridal bouquet with peonies, garden roses, and trailing ivy.' },
      { name: 'Tropical Paradise Arrangement', category: 'Bouquets & Arrangements', mood: 'energetic', seasonal_month: 'august', featured: false, stock: 12, tags: ['Tropical', 'Bold', 'Exotic'], price: 2100, desc: 'Birds of paradise, protea, and tropical foliage in a modern glass vase.' },
      { name: 'Lavender Dreams Bundle', category: 'Bouquets & Arrangements', mood: 'calm', seasonal_month: 'july', featured: false, stock: 25, tags: ['Lavender', 'Dried', 'Long-Lasting'], price: 900, desc: 'Dried lavender bundles with eucalyptus and pampas grass — lasts months.' },
      { name: 'Monochrome White Elegance', category: 'Bouquets & Arrangements', mood: 'calm', seasonal_month: 'december', featured: false, stock: 14, tags: ['White', 'Minimal', 'Modern'], price: 1600, desc: 'White calla lilies, anemones, and wax flowers in a minimalist wrap.' },
      { name: 'Get Well Soon Gift Set', category: 'Gift Sets', mood: 'energetic', seasonal_month: 'june', featured: false, stock: 20, tags: ['Gift', 'Plant + Flowers', 'Get Well'], price: 1450, desc: 'Mini peace lily in a decorative pot + cheerful mixed bouquet + handwritten card.' },
      { name: 'Birthday Blooms Basket', category: 'Gift Sets', mood: 'romantic', seasonal_month: 'may', featured: true, stock: 16, tags: ['Gift', 'Birthday', 'Chocolate'], price: 2250, desc: 'Mixed floral arrangement with artisanal chocolates and a birthday balloon.' },
      { name: 'Apology & Make-Up Box', category: 'Gift Sets', mood: 'romantic', seasonal_month: 'march', featured: false, stock: 12, tags: ['Gift', 'Apology', 'Luxury'], price: 3250, desc: 'Premium rose bouquet + luxury candle + personalized note in a keepsake box.' },
      { name: 'Housewarming Plant & Bloom Set', category: 'Gift Sets', mood: 'focus', seasonal_month: 'april', featured: false, stock: 18, tags: ['Gift', 'Housewarming', 'Plant + Flowers'], price: 1900, desc: 'Low-maintenance ZZ plant + fresh sunflower bouquet + terracotta pot.' },
      // 12 new bouquets
      { name: 'Crimson & Velvet Rose Box', category: 'Bouquets & Arrangements', mood: 'romantic', seasonal_month: 'february', featured: true, stock: 12, tags: ['Roses', 'Luxury', 'Premium Box'], price: 2100, desc: '24 long-stem red roses in a velvet-lined hat box with baby\'s breath.' },
      { name: 'Autumn Harvest Bouquet', category: 'Bouquets & Arrangements', mood: 'energetic', seasonal_month: 'october', featured: false, stock: 16, tags: ['Seasonal', 'Autumn', 'Warm Tones'], price: 1300, desc: 'Orange dahlias, yellow chrysanthemums, and dried wheat in rustic wrap.' },
      { name: 'Spring Fling Posy', category: 'Bouquets & Arrangements', mood: 'energetic', seasonal_month: 'april', featured: true, stock: 22, tags: ['Spring', 'Pastel', 'Tulips'], price: 950, desc: 'Tulips, daffodils, and hyacinths in a cheerful pastel palette.' },
      { name: 'Midsummer Night\'s Dream', category: 'Bouquets & Arrangements', mood: 'romantic', seasonal_month: 'july', featured: false, stock: 10, tags: ['Evening', 'Fragrant', 'Garden Roses'], price: 2400, desc: 'Deep purple garden roses, lavender, and moonflowers with fairy lights.' },
      { name: 'Minimalist Scandinavian', category: 'Bouquets & Arrangements', mood: 'calm', seasonal_month: 'september', featured: false, stock: 20, tags: ['Minimal', 'Modern', 'Neutral'], price: 1200, desc: 'Eucalyptus, white tulips, and dried pampas in a sleek ceramic vase.' },
      { name: 'Rainbow Burst Bouquet', category: 'Bouquets & Arrangements', mood: 'energetic', seasonal_month: 'june', featured: true, stock: 18, tags: ['Colorful', 'Fun', 'Children'], price: 1050, desc: 'Assorted rainbow flowers — gerberas, irises, and carnations in bright wrap.' },
      { name: 'Bohemian Rhapsody', category: 'Bouquets & Arrangements', mood: 'wild', seasonal_month: 'may', featured: false, stock: 14, tags: ['Boho', 'Dried', 'Pampas'], price: 1550, desc: 'Pampas grass, bunny tails, dried roses, and cotton stems in earthy tones.' },
      { name: 'Luxury Hydrangea Tower', category: 'Bouquets & Arrangements', mood: 'calm', seasonal_month: 'august', featured: false, stock: 8, tags: ['Hydrangeas', 'Statement', 'Luxury'], price: 3600, desc: 'Tiered arrangement of blue and white hydrangeas in a tall glass vase.' },
      { name: 'Sweet Pea & Lace', category: 'Bouquets & Arrangements', mood: 'romantic', seasonal_month: 'march', featured: false, stock: 15, tags: ['Vintage', 'Lace', 'Delicate'], price: 1450, desc: 'Sweet peas, ranunculus, and lace ribbon in a vintage mason jar.' },
      { name: 'Tropical Monsoon', category: 'Bouquets & Arrangements', mood: 'wild', seasonal_month: 'july', featured: false, stock: 11, tags: ['Tropical', 'Monstera Leaves', 'Bold'], price: 1900, desc: 'Monstera leaves, anthuriums, and heliconia in a bamboo container.' },
      { name: 'Winter Wonderland', category: 'Bouquets & Arrangements', mood: 'calm', seasonal_month: 'december', featured: true, stock: 9, tags: ['Winter', 'White', 'Frost'], price: 1750, desc: 'White amaryllis, silver brunia, frosted pine cones, and cedar sprigs.' },
      { name: 'Peony Paradise', category: 'Bouquets & Arrangements', mood: 'romantic', seasonal_month: 'may', featured: true, stock: 7, tags: ['Peonies', 'Limited', 'Premium'], price: 3250, desc: 'Premium peony bouquet in blush, coral, and cream — limited seasonal harvest.' },
      // 12 new gift sets
      { name: 'Thank You Gift Bundle', category: 'Gift Sets', mood: 'focus', seasonal_month: 'june', featured: false, stock: 20, tags: ['Gift', 'Thank You', 'Plants'], price: 1250, desc: 'Snake plant in decorative pot + gratitude card + organic tea set.' },
      { name: 'New Baby Bloom Box', category: 'Gift Sets', mood: 'calm', seasonal_month: 'march', featured: false, stock: 14, tags: ['Baby', 'Gift', 'Pastel'], price: 1600, desc: 'Mini rose plant in pastel pot + soft toy + baby-safe flower arrangement.' },
      { name: 'Corporate Thank You Set', category: 'Gift Sets', mood: 'focus', seasonal_month: 'may', featured: false, stock: 25, tags: ['Corporate', 'Business', 'Bulk'], price: 2750, desc: 'Large arrangement + branded planter + premium chocolates in gift box.' },
      { name: 'Valentine\'s Day Special', category: 'Gift Sets', mood: 'romantic', seasonal_month: 'february', featured: true, stock: 30, tags: ['Valentine', 'Roses', 'Chocolate'], price: 2400, desc: 'Red rose bouquet + artisanal chocolates + rose-scented candle + card.' },
      { name: 'Mother\'s Day Basket', category: 'Gift Sets', mood: 'romantic', seasonal_month: 'may', featured: true, stock: 20, tags: ['Mother\'s Day', 'Basket', 'Luxury'], price: 2750, desc: 'Mixed floral arrangement + scented candle + skincare kit + photo frame.' },
      { name: 'Sympathy & Remembrance', category: 'Gift Sets', mood: 'calm', seasonal_month: 'september', featured: false, stock: 15, tags: ['Sympathy', 'White Flowers', 'Gentle'], price: 1500, desc: 'White lily arrangement + memorial candle + sympathy card in elegant box.' },
      { name: 'Congratulations Bundle', category: 'Gift Sets', mood: 'energetic', seasonal_month: 'april', featured: false, stock: 18, tags: ['Congratulations', 'Celebration', 'Bright'], price: 1750, desc: 'Colorful bouquet + champagne bottle + confetti poppers.' },
      { name: 'Self-Care Sunday Box', category: 'Gift Sets', mood: 'calm', seasonal_month: 'november', featured: false, stock: 22, tags: ['Self Care', 'Wellness', 'Lavender'], price: 1400, desc: 'Lavender plant + aromatherapy candle + bath salts + mindfulness journal.' },
      { name: 'Anniversary Rose Set', category: 'Gift Sets', mood: 'romantic', seasonal_month: 'june', featured: false, stock: 12, tags: ['Anniversary', 'Roses', 'Luxury'], price: 3750, desc: 'Premium long-stem roses + champagne flutes + silver keepsake box + wine.' },
      { name: 'Friendship Day Bouquet', category: 'Gift Sets', mood: 'energetic', seasonal_month: 'august', featured: false, stock: 25, tags: ['Friendship', 'Yellow', 'Sunny'], price: 900, desc: 'Sunflowers and yellow roses with a friendship bracelet and cheerful card.' },
      { name: 'Festival of Lights Box', category: 'Gift Sets', mood: 'energetic', seasonal_month: 'november', featured: true, stock: 20, tags: ['Diwali', 'Festival', 'Marigold'], price: 2000, desc: 'Marigold garland + flower arrangement + tea light holders + sweets box.' },
      { name: 'Just Because Surprise', category: 'Gift Sets', mood: 'wild', seasonal_month: 'july', featured: false, stock: 30, tags: ['Surprise', 'Mixed', 'Fun'], price: 750, desc: 'Surprise mixed bouquet + small plant + handwritten note — no reason needed!' },
      // 6 more flowering plants
      { name: 'Gardenia', latin_name: 'Gardenia jasminoides', category: 'Flowering Plants', mood: 'romantic', seasonal_month: 'may', featured: false, stock: 14, tags: ['Fragrant', 'White Flowers', 'Indoor'], price: 1100, care: ['Moderate', 'Bright Indirect', 'High', '18-24°C', 'Moderate'] },
      { name: 'Bougainvillea', latin_name: 'Bougainvillea spectabilis', category: 'Outdoor Plants', mood: 'energetic', seasonal_month: 'april', featured: false, stock: 20, tags: ['Colorful', 'Climbing', 'Drought Tolerant'], price: 900, care: ['Low', 'Full Sun', 'Low', '15-30°C', 'Fast'] },
      { name: 'Camellia Japonica', latin_name: 'Camellia japonica', category: 'Outdoor Plants', mood: 'calm', seasonal_month: 'march', featured: true, stock: 10, tags: ['Evergreen', 'Pink Flowers', 'Statement'], price: 2250, care: ['Moderate', 'Partial Shade', 'Medium', '10-25°C', 'Slow'] },
      { name: 'Desert Rose', latin_name: 'Adenium obesum', category: 'Succulents', mood: 'wild', seasonal_month: 'july', featured: false, stock: 16, tags: ['Cauliflower Trunk', 'Pink', 'Bonsai'], price: 1750, care: ['Low', 'Full Sun', 'Very Low', '20-35°C', 'Slow'] },
      { name: 'Frangipani', latin_name: 'Plumeria rubra', category: 'Rare & Exotic', mood: 'romantic', seasonal_month: 'august', featured: false, stock: 8, tags: ['Fragrant', 'Tropical', 'Exotic'], price: 2600, care: ['Low', 'Full Sun', 'Low', '18-30°C', 'Moderate'] },
      { name: 'African Violet', latin_name: 'Saintpaulia ionantha', category: 'Flowering Plants', mood: 'calm', seasonal_month: 'march', featured: false, stock: 30, tags: ['Indoor', 'Purple', 'Compact'], price: 450, care: ['Moderate', 'Indirect', 'Medium', '18-24°C', 'Moderate'] },
      // 6 more indoor/statement plants
      { name: 'Rubber Plant Burgundy', latin_name: 'Ficus elastica burgundy', category: 'Indoor Plants', mood: 'focus', seasonal_month: 'june', featured: false, stock: 18, tags: ['Dark Leaves', 'Statement', 'Air Purifier'], price: 1400, care: ['Moderate', 'Bright Indirect', 'Medium', '18-28°C', 'Moderate'] },
      { name: 'Swiss Cheese Plant', latin_name: 'Monstera adansonii', category: 'Indoor Plants', mood: 'wild', seasonal_month: 'may', featured: false, stock: 22, tags: ['Hanging', 'Rare', 'Trending'], price: 1000, care: ['Moderate', 'Indirect', 'High', '18-28°C', 'Fast'] },
      { name: 'Parlor Palm', latin_name: 'Chamaedorea elegans', category: 'Indoor Plants', mood: 'calm', seasonal_month: 'april', featured: false, stock: 35, tags: ['Beginner', 'Pet Safe', 'Elegant'], price: 600, care: ['Low', 'Low Light', 'Medium', '15-28°C', 'Slow'] },
      { name: 'Dragon Tree', latin_name: 'Dracaena marginata', category: 'Statement Plants', mood: 'focus', seasonal_month: 'september', featured: false, stock: 12, tags: ['Tall', 'Architectural', 'Air Purifier'], price: 1900, care: ['Low', 'Low Light', 'Low', '18-28°C', 'Slow'] },
      { name: 'Jade Plant', latin_name: 'Crassula ovata', category: 'Succulents', mood: 'focus', seasonal_month: 'october', featured: false, stock: 40, tags: ['Lucky', 'Bonsai', 'Beginner'], price: 550, care: ['Very Low', 'Bright Direct', 'Very Low', '15-28°C', 'Slow'] },
      { name: 'Areca Palm', latin_name: 'Dypsis lutescens', category: 'Air Purifying', mood: 'calm', seasonal_month: 'july', featured: true, stock: 20, tags: ['Tall', 'Air Purifier', 'Pet Safe'], price: 2100, care: ['Moderate', 'Bright Indirect', 'High', '18-28°C', 'Fast'] },
    ];

    for (const b of bouquetData) {
      const cat = await client.query('SELECT id FROM categories WHERE name = $1', [b.category]);
      const categoryId = cat.rows[0]?.id || null;
      if ('latin_name' in b) {
        await client.query(
          `INSERT INTO plants (name, latin_name, category_id, mood, seasonal_month, is_featured, stock, tags, price, description, care_watering, care_light, care_humidity, care_temp, care_growth)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
          [b.name, b.latin_name, categoryId, b.mood, b.seasonal_month, b.featured, b.stock, b.tags, b.price, b.desc || null, ...(b.care || [])]
        );
      } else {
        await client.query(
          `INSERT INTO plants (name, category_id, mood, seasonal_month, is_featured, stock, tags, price, description)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
          [b.name, categoryId, b.mood, b.seasonal_month, b.featured, b.stock, b.tags, b.price, b.desc]
        );
      }
    }

    // Seed workshops
    const workshops = [
      { title: 'Terrarium Building Masterclass', status: 'LIVE', date: new Date().toISOString().split('T')[0], time: '2h 30m remaining', duration: '3 hours', location: 'Online', seats: null, price: 0, host: 'Priya Maharjan', role: 'Senior Horticulturist', initials: 'PM', color: '#e76f51', desc: 'Build your own terrarium with expert guidance.', free: true, viewers: 247 },
      { title: 'Rare Monstera Propagation Workshop', status: 'Upcoming', date: '2026-06-15', time: 'Sun 15 Jun', duration: '3 hours', location: 'Thamel Studio', seats: 8, price: 750, host: 'Rajan KC', role: 'Plant Propagation Specialist', initials: 'RK', color: '#2d6a4f', desc: 'Learn to propagate rare monsteras.', free: false, viewers: 0 },
      { title: 'Seasonal Bouquet Design & Floral Art', status: 'Upcoming', date: '2026-06-21', time: 'Sat 21 Jun', duration: '2 hours', location: 'Online + Kit Delivered', seats: 15, price: 1100, host: 'Sushila Tamang', role: 'Floral Design Lead', initials: 'ST', color: '#c77dff', desc: 'Create stunning seasonal bouquets from home.', free: false, hasKit: true, kitPrice: 2200, viewers: 0 },
      { title: 'Plant Care Clinic — Free Q&A', status: 'Monthly', date: null, time: 'Every Sunday', duration: '1 hour', location: 'Online', seats: 100, price: 0, host: 'Bloom & Roots Team', role: 'Plant Care Experts', initials: 'BR', color: '#74c69d', desc: 'Free plant care advice from our expert team.', free: true, viewers: 0 },
    ];

    for (const w of workshops) {
      await client.query(
        `INSERT INTO workshops (title, status, date, time, duration, location, seats_available, price, host_name, host_role, host_initials, host_color, description, is_free, has_kit, kit_price, viewer_count)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
        [w.title, w.status, w.date, w.time, w.duration, w.location, w.seats, w.price, w.host, w.role, w.initials, w.color, w.desc, w.free, w.hasKit || false, w.kitPrice || null, w.viewers]
      );
    }

    // Seed reviews
    const reviews = [
      { initials: 'SM', name: 'Sunita M.', plantId: 1, rating: 5, content: 'Absolutely thrilled with my Monstera! It arrived in perfect health and the care card was so detailed. The plant has already put out three new leaves with beautiful fenestrations.', bg: '#d8f3dc' },
      { initials: 'AK', name: 'Arun K.', plantId: 3, rating: 5, content: 'The Bloom subscription is the best gift I\'ve given myself. Every month brings a new surprise plant. The rare orchid they sent last month was absolutely stunning!', bg: '#e8f5e9' },
      { initials: 'PL', name: 'Priya L.', plantId: 4, rating: 5, content: 'My bridal bouquet was a dream come true! I sent them photos of my dress and color palette, and they created the most perfect arrangement. Same-morning delivery, too.', bg: '#fce4ec' },
      { initials: 'BT', name: 'Binay T.', plantId: 9, rating: 5, content: 'The AR feature is genius! I placed a Fiddle Leaf Fig in my living room virtually before buying. No guessing — I knew exactly how it would look. A game-changer!', bg: '#e3f2fd' },
      { initials: 'RG', name: 'Rima G.', plantId: 1, rating: 5, content: 'Priya\'s terrarium workshop was incredible! I learned so much about layering soil, choosing plants, and creating miniature landscapes. My terrarium is thriving!', bg: '#f3e5f5' },
    ];

    for (const r of reviews) {
      await client.query(
        `INSERT INTO reviews (user_id, plant_id, reviewer_initials, reviewer_name, rating, content, avatar_bg)
         VALUES (1, $1, $2, $3, $4, $5, $6)`,
        [r.plantId, r.initials, r.name, r.rating, r.content, r.bg]
      );
    }

    await client.query('COMMIT');

    // Count results
    const counts = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM plants) as plants,
        (SELECT COUNT(*) FROM categories) as categories,
        (SELECT COUNT(*) FROM workshops) as workshops,
        (SELECT COUNT(*) FROM reviews) as reviews,
        (SELECT COUNT(*) FROM subscription_plans) as plans,
        (SELECT COUNT(*) FROM users) as users
    `);

    console.log('✅ Seed data inserted successfully!');
    console.log(`   🌱 ${counts.rows[0].plants} plants`);
    console.log(`   📂 ${counts.rows[0].categories} categories`);
    console.log(`   🎪 ${counts.rows[0].workshops} workshops`);
    console.log(`   ⭐ ${counts.rows[0].reviews} reviews`);
    console.log(`   📦 ${counts.rows[0].plans} subscription plans`);
    console.log(`   👤 ${counts.rows[0].users} users`);
    console.log(`   🎀 ${12 + 12 + 6 + 6} bouquets, gift sets & plants added`);
    console.log(`   \n   Demo login: demo@bloomroots.com / demo123456`);
    console.log(`   Admin login: admin@bloomroots.com / demo123456`);
    console.log(`   Super Admin login: super@bloomroots.com / demo123456`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seed failed:', err);
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
