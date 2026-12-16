import type { CatalogItem, StorageCategory } from '../types';

export const HERO_IMAGE_URL = '/src/assets/images/cold_storage_hero_1797441183126.jpg';

export const STORAGE_CATEGORIES: StorageCategory[] = [
  {
    id: 'vegetables',
    name: 'Vegetables',
    tagline: 'Crisper drawer greens, roots, and daily produce',
    idealTemp: '1°C – 7°C',
    zoneName: 'High-Humidity Crisper',
    coverImage: '/src/assets/images/cat_fruits_veg_1797441185996.jpg',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-800',
  },
  {
    id: 'fruits',
    name: 'Fruits',
    tagline: 'Orchard, tropical, citrus, and delicate berries',
    idealTemp: '1°C – 15°C',
    zoneName: 'Low-Humidity Crisper / Cool Shelf',
    coverImage: '/src/assets/images/cat_fruits_veg_1797441185996.jpg',
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-800',
  },
  {
    id: 'medicines',
    name: 'Medicines',
    tagline: 'Vaccines, insulin, syrups, drops, and tablets',
    idealTemp: '2°C – 25°C',
    zoneName: 'Dedicated Medical Shelf / Cool Cabinet',
    coverImage: '/src/assets/images/cat_medicines_cold_1797441184955.jpg',
    accentBg: 'bg-blue-50',
    accentText: 'text-blue-900',
  },
  {
    id: 'boiled-food',
    name: 'Boiled Food',
    tagline: 'Cooked rice, dals, curries, and meal prep',
    idealTemp: '1°C – 4°C',
    zoneName: 'Upper & Middle Fridge Shelves',
    coverImage: '/src/assets/images/cat_cooked_beverages_1797441187782.jpg',
    accentBg: 'bg-cyan-50',
    accentText: 'text-cyan-900',
  },
  {
    id: 'raw-food',
    name: 'Raw Food Materials',
    tagline: 'Eggs, grains, pulses, nuts, and dry seeds',
    idealTemp: '2°C – 18°C',
    zoneName: 'Inner Shelf / Dry Cool Pantry',
    coverImage: '/src/assets/images/cat_cooked_beverages_1797441187782.jpg',
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-800',
  },
  {
    id: 'dairy',
    name: 'Dairy Products',
    tagline: 'Milk, butter, curd, paneer, cheese, and cream',
    idealTemp: '1°C – 4°C',
    zoneName: 'Coldest Inner Middle Shelf',
    coverImage: '/src/assets/images/cat_dairy_bakery_1797441185475.jpg',
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-900',
  },
  {
    id: 'meat-fish',
    name: 'Meat and Fish',
    tagline: 'Fresh poultry, mutton, fish fillets, and prawns',
    idealTemp: '-1°C – 2°C',
    zoneName: 'Bottom Chiller Compartment',
    coverImage: '/src/assets/images/cat_meat_frozen_1797441185745.jpg',
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-900',
  },
  {
    id: 'bakery',
    name: 'Bakery Products',
    tagline: 'Artisan bread, cream cakes, pastries, and biscuits',
    idealTemp: '2°C – 20°C',
    zoneName: 'Airtight Shelf or Chilled Pastry Box',
    coverImage: '/src/assets/images/cat_dairy_bakery_1797441185475.jpg',
    accentBg: 'bg-blue-50',
    accentText: 'text-blue-800',
  },
  {
    id: 'beverages',
    name: 'Beverages',
    tagline: 'Fresh juices, cold coffee, milkshakes, coconut water',
    idealTemp: '2°C – 5°C',
    zoneName: 'Fridge Door & Upper Rack',
    coverImage: '/src/assets/images/cat_cooked_beverages_1797441187782.jpg',
    accentBg: 'bg-teal-50',
    accentText: 'text-teal-900',
  },
  {
    id: 'frozen-food',
    name: 'Frozen Food',
    tagline: 'Deep-frozen peas, berries, ice cream, parathas',
    idealTemp: '-18°C or below',
    zoneName: 'Deep Freezer Compartment',
    coverImage: '/src/assets/images/cat_meat_frozen_1797441185745.jpg',
    accentBg: 'bg-sky-100',
    accentText: 'text-blue-950',
  },
  {
    id: 'other-food',
    name: 'Other Food Items',
    tagline: 'Condiments, pickles, tofu, chocolate, leftovers',
    idealTemp: '2°C – 15°C',
    zoneName: 'Door Racks & Sealed Boxes',
    coverImage: '/src/assets/images/cold_storage_hero_1797441183126.jpg',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-900',
  },
];

function makeItem(
  id: string,
  name: string,
  categoryId: string,
  recommendedTemp: string,
  storageLocation: string,
  instructions: string,
  lowHours: number,
  medHours: number,
  maxHours: number,
  defaultUnit = '500 g',
  isMedicine = false
): CatalogItem {
  const fmt = (hrs: number): string => {
    if (hrs < 24) return `${hrs} Hours`;
    const days = Math.round(hrs / 24);
    if (days >= 30 && days % 30 === 0) {
      const months = days / 30;
      return months === 1 ? '1 Month (30 Days)' : `${months} Months (${days} Days)`;
    }
    return days === 1 ? '1 Day' : `${days} Days`;
  };
  return {
    id,
    name,
    categoryId,
    isMedicine,
    recommendedTemp,
    storageLocation,
    instructions,
    defaultUnit,
    durations: [
      {
        tier: 'low',
        label: 'Low Duration',
        durationText: fmt(lowHours),
        hours: lowHours,
        note: 'Peak freshness window for immediate quality.',
      },
      {
        tier: 'medium',
        label: 'Medium Duration',
        durationText: fmt(medHours),
        hours: medHours,
        note: 'Standard recommended household storage window.',
      },
      {
        tier: 'max',
        label: 'Maximum Recommended Duration',
        durationText: fmt(maxHours),
        hours: maxHours,
        note: 'Upper safe limit under steady temperature and clean sealing.',
      },
    ],
  };
}

export const CATALOG_ITEMS: CatalogItem[] = [
  // 1. FRUITS (12)
  makeItem('fruit-apple', 'Apple', 'fruits', '1°C – 4°C', 'Refrigerator Crisper Drawer', 'Keep unwashed in a perforated produce bag away from leafy greens to avoid ethylene ripening.', 7 * 24, 21 * 24, 35 * 24, '4 pcs'),
  makeItem('fruit-banana', 'Banana', 'fruits', '13°C – 15°C', 'Cool Countertop / Pantry (or Fridge when ripe)', 'Store whole bananas away from direct sunlight; refrigerate only once fully ripe to slow browning.', 48, 72, 120, '6 pcs'),
  makeItem('fruit-mango', 'Mango', 'fruits', '8°C – 12°C', 'Refrigerator Middle Shelf (when ripe)', 'Ripen firm mangoes at cool room temperature, then transfer to fridge to preserve sweetness.', 72, 120, 168, '3 pcs'),
  makeItem('fruit-orange', 'Orange', 'fruits', '3°C – 8°C', 'Mesh Bag in Refrigerator Crisper', 'Store loosely so air circulates around citrus peels; avoid trapped moisture.', 7 * 24, 14 * 24, 21 * 24, '6 pcs'),
  makeItem('fruit-grapes', 'Grapes', 'fruits', '0°C – 2°C', 'Ventilated Container in Coldest Shelf', 'Keep unwashed until just before eating; rinse and pat dry only right before serving.', 72, 120, 168, '500 g'),
  makeItem('fruit-papaya', 'Papaya', 'fruits', '7°C – 10°C', 'Refrigerator Crisper (Cut pieces sealed)', 'Wrap cut papaya tightly in food-grade wrap or airtight box and chill immediately.', 48, 72, 120, '1 whole'),
  makeItem('fruit-watermelon', 'Watermelon', 'fruits', '4°C – 10°C', 'Middle Shelf (Covered if sliced)', 'Whole melons last in cool dry shade; cut cubes must stay sealed at 4°C or below.', 48, 96, 120, '1 kg'),
  makeItem('fruit-pineapple', 'Pineapple', 'fruits', '4°C – 7°C', 'Refrigerator Shelf (Airtight once cut)', 'Peel and core before storing in a covered glass container to retain juice and aroma.', 48, 96, 120, '1 whole'),
  makeItem('fruit-guava', 'Guava', 'fruits', '5°C – 8°C', 'Paper-lined Crisper Drawer', 'Refrigerate ripe guavas in breathable paper to prevent bruising and moisture loss.', 48, 96, 144, '500 g'),
  makeItem('fruit-pomegranate', 'Pomegranate', 'fruits', '2°C – 5°C', 'Dry Crisper Drawer', 'Whole fruits keep well dry-chilled; extracted arils stay crisp in an airtight box for 4–5 days.', 7 * 24, 14 * 24, 21 * 24, '2 pcs'),
  makeItem('fruit-strawberry', 'Strawberry', 'fruits', '1°C – 3°C', 'Paper-towel Lined Berry Box', 'Line container with dry paper towel, do not wash ahead of time, and remove any soft berries.', 24, 72, 120, '250 g'),
  makeItem('fruit-lemon', 'Lemon', 'fruits', '4°C – 8°C', 'Sealed Zip Bag in Crisper', 'Store whole lemons in a sealed bag inside the crisper to prevent drying and hardening.', 7 * 24, 14 * 24, 28 * 24, '6 pcs'),

  // 2. VEGETABLES (12)
  makeItem('veg-tomato', 'Tomato', 'vegetables', '10°C – 15°C', 'Cool Shaded Shelf / Fridge once very ripe', 'Keep stem-side down away from sun; refrigerate very ripe tomatoes to pause softening.', 72, 120, 168, '500 g'),
  makeItem('veg-potato', 'Potato', 'vegetables', '7°C – 12°C', 'Cool Dark Ventilated Basket (Not Fridge)', 'Never freeze or chill below 7°C to avoid starch-to-sugar conversion; keep away from onions.', 7 * 24, 14 * 24, 30 * 24, '1 kg'),
  makeItem('veg-onion', 'Onion', 'vegetables', '10°C – 18°C', 'Dry Ventilated Mesh Basket', 'Store whole dry onions in dark airflow; cut onions must be sealed tightly in fridge for 3–5 days.', 10 * 24, 21 * 24, 30 * 24, '1 kg'),
  makeItem('veg-carrot', 'Carrot', 'vegetables', '1°C – 4°C', 'High-Humidity Crisper Drawer', 'Remove leafy tops and place carrots in a slightly dampened container or perforated bag.', 7 * 24, 14 * 24, 21 * 24, '500 g'),
  makeItem('veg-cabbage', 'Cabbage', 'vegetables', '1°C – 4°C', 'Crisper Drawer', 'Keep whole head unwashed in crisper; wrap cut edges tightly with clean wrap.', 5 * 24, 10 * 24, 14 * 24, '1 head'),
  makeItem('veg-cauliflower', 'Cauliflower', 'vegetables', '1°C – 4°C', 'Perforated Bag in Crisper', 'Store stem-side down so moisture condensation does not pool on the florets.', 72, 120, 168, '1 head'),
  makeItem('veg-beans', 'Beans', 'vegetables', '2°C – 5°C', 'Crisper Drawer in Breathable Bag', 'Keep dry and unwashed inside a paper-towel-lined bag to prevent sliminess.', 72, 120, 168, '250 g'),
  makeItem('veg-brinjal', 'Brinjal', 'vegetables', '8°C – 12°C', 'Upper Crisper Shelf', 'Sensitive to extreme cold; wrap gently in paper and use promptly before skin wrinkles.', 48, 96, 120, '500 g'),
  makeItem('veg-spinach', 'Spinach', 'vegetables', '1°C – 3°C', 'High-Humidity Crisper with Paper Towel', 'Keep dry with a paper towel inside an airtight box to absorb condensation.', 48, 72, 120, '1 bunch'),
  makeItem('veg-cucumber', 'Cucumber', 'vegetables', '7°C – 10°C', 'Upper Fridge Shelf (Away from Tomatoes)', 'Dry surface thoroughly and keep away from ethylene-emitting fruits.', 72, 120, 168, '2 pcs'),
  makeItem('veg-capsicum', 'Capsicum', 'vegetables', '4°C – 7°C', 'Dry Crisper Compartment', 'Store whole and dry in crisper drawer; sliced bell peppers last 2–3 days sealed.', 72, 120, 168, '3 pcs'),
  makeItem('veg-peas', 'Green Peas', 'vegetables', '1°C – 4°C', 'Crisper Drawer (Unshelled) / Airtight Box', 'Keep in pods inside perforated bags; shelled fresh peas spoil faster and should be cooked within 3 days.', 48, 72, 120, '500 g'),

  // 3. MEDICINES (6)
  makeItem('med-tablets', 'Tablets', 'medicines', '15°C – 25°C', 'Cool Dry Medicine Cabinet (Away from Humidity)', 'Keep inside original foil blister packs away from bathroom steam and direct sunlight.', 30 * 24, 90 * 24, 180 * 24, '1 strip', true),
  makeItem('med-capsules', 'Capsules', 'medicines', '15°C – 25°C', 'Airtight Cool Dry Shelf', 'Gelatin capsules soften in heat or moisture; tightly cap bottles with desiccant intact.', 30 * 24, 90 * 24, 180 * 24, '1 bottle', true),
  makeItem('med-syrups', 'Syrups', 'medicines', '2°C – 25°C (Check Label)', 'Cool Shelf / Fridge after reconstitution', 'Check label: reconstituted antibiotic syrups generally require 2°C–8°C refrigeration and disposal after 7–14 days.', 7 * 24, 14 * 24, 30 * 24, '100 ml', true),
  makeItem('med-eyedrops', 'Eye Drops', 'medicines', '2°C – 25°C (Some 2°C – 8°C)', 'Clean Refrigerated Door Box / Cool Shelf', 'Never touch dropper tip; most opened eye drops must be discarded 28 days after opening regardless of box expiry.', 14 * 24, 28 * 24, 30 * 24, '1 vial', true),
  makeItem('med-injections', 'Injections', 'medicines', '2°C – 8°C', 'Middle Refrigerator Shelf (Never Freeze)', 'Store insulin and biologics away from freezer vents; freezing destroys active potency.', 14 * 24, 28 * 24, 60 * 24, '1 vial', true),
  makeItem('med-ointments', 'Ointments', 'medicines', '15°C – 25°C', 'Cool Dry Drawer', 'Cap tubes tightly after every application to prevent oxidation and separation.', 30 * 24, 90 * 24, 180 * 24, '1 tube', true),

  // 4. BOILED FOOD (6)
  makeItem('boil-rice', 'Boiled Rice', 'boiled-food', '1°C – 4°C', 'Shallow Airtight Container (Top Shelf)', 'Cool rice rapidly within 1 hour of cooking before sealing; reheat thoroughly only once.', 24, 48, 72, '2 bowls'),
  makeItem('boil-eggs', 'Boiled Eggs', 'boiled-food', '1°C – 4°C', 'Covered Container on Middle Shelf', 'Unpeeled hard-boiled eggs last up to 7 days; peeled eggs should be eaten within 2–3 days.', 48, 96, 168, '4 eggs'),
  makeItem('boil-potatoes', 'Boiled Potatoes', 'boiled-food', '1°C – 4°C', 'Airtight Glass Box', 'Drain thoroughly and cool before sealing to prevent souring.', 48, 72, 96, '500 g'),
  makeItem('boil-veg', 'Cooked Vegetables', 'boiled-food', '1°C – 4°C', 'Sealed Glass Meal-Prep Container', 'Refrigerate within 2 hours of cooking; inspect smell and texture before reheating.', 24, 48, 72, '1 box'),
  makeItem('boil-dal', 'Cooked Dal', 'boiled-food', '1°C – 4°C', 'Shallow Airtight Container', 'Divide large pots into shallow containers for fast chilling; bring to rolling boil when reheating.', 24, 48, 72, '500 ml'),
  makeItem('boil-meat', 'Cooked Meat', 'boiled-food', '1°C – 4°C', 'Coldest Inner Shelf (Sealed)', 'Store cooked poultry or meat separately from raw items and consume within 3–4 days.', 48, 72, 96, '400 g'),

  // 5. RAW FOOD MATERIALS (6)
  makeItem('raw-eggs', 'Eggs', 'raw-food', '1°C – 4°C', 'Inner Refrigerator Shelf (Original Carton)', 'Keep in original carton on an inner shelf rather than the warmer fridge door.', 14 * 24, 21 * 24, 28 * 24, '12 pcs'),
  makeItem('raw-rice', 'Raw Rice', 'raw-food', '10°C – 18°C', 'Airtight Dry Container', 'Store in moisture-proof food-grade canisters away from heat and humidity.', 60 * 24, 120 * 24, 180 * 24, '2 kg'),
  makeItem('raw-wheat', 'Wheat', 'raw-food', '10°C – 18°C', 'Sealed Grain Bin / Cool Pantry', 'Keep completely dry; whole wheat flour keeps fresher longer when refrigerated.', 30 * 24, 90 * 24, 180 * 24, '2 kg'),
  makeItem('raw-pulses', 'Pulses', 'raw-food', '10°C – 18°C', 'Airtight Glass Jars', 'Protect lentils and chickpeas from moisture and pantry pests in dry sealed jars.', 60 * 24, 120 * 24, 180 * 24, '1 kg'),
  makeItem('raw-nuts', 'Nuts', 'raw-food', '1°C – 5°C', 'Airtight Jar in Refrigerator', 'Natural oils go rancid quickly at room heat; chilling preserves crunch and flavor.', 30 * 24, 90 * 24, 180 * 24, '250 g'),
  makeItem('raw-seeds', 'Seeds', 'raw-food', '1°C – 5°C', 'Sealed Dark Container in Fridge', 'Refrigerate flax, chia, and pumpkin seeds to protect delicate omega oils.', 30 * 24, 90 * 24, 180 * 24, '250 g'),

  // 6. DAIRY PRODUCTS (6)
  makeItem('dairy-milk', 'Milk', 'dairy', '1°C – 4°C', 'Coldest Inner Middle Shelf (Not Door)', 'Return milk immediately after pouring; avoid storing on the warmer door shelf.', 48, 96, 144, '1 L'),
  makeItem('dairy-butter', 'Butter', 'dairy', '1°C – 4°C', 'Covered Butter Dish / Inner Shelf', 'Keep tightly wrapped in foil or covered dish to prevent absorbing fridge odors.', 14 * 24, 30 * 24, 45 * 24, '200 g'),
  makeItem('dairy-cheese', 'Cheese', 'dairy', '1°C – 4°C', 'Cheese Drawer / Parchment + Loose Wrap', 'Wrap hard cheese in wax or parchment paper first, then loose plastic to let it breathe.', 7 * 24, 14 * 24, 28 * 24, '200 g'),
  makeItem('dairy-curd', 'Curd', 'dairy', '1°C – 4°C', 'Sealed Tub on Upper Shelf', 'Use a clean dry spoon every time to prevent premature souring or mold.', 72, 120, 168, '400 g'),
  makeItem('dairy-paneer', 'Paneer', 'dairy', '1°C – 4°C', 'Submerged in Fresh Cold Water (Changed Daily)', 'Fresh paneer stays soft when immersed in clean chilled water in a covered bowl; change water daily.', 48, 72, 120, '250 g'),
  makeItem('dairy-cream', 'Cream', 'dairy', '1°C – 4°C', 'Coldest Inner Shelf', 'Keep unopened or tightly sealed at 4°C or below; discard if curdled or sour.', 72, 120, 168, '200 ml'),

  // 7. MEAT AND FISH (4)
  makeItem('meat-chicken', 'Chicken', 'meat-fish', '0°C – 2°C', 'Bottom Chiller Tray (Leak-proof)', 'Store on the lowest shelf inside a leak-proof tray so juices never drip onto ready-to-eat foods.', 24, 36, 48, '500 g'),
  makeItem('meat-mutton', 'Mutton', 'meat-fish', '0°C – 2°C', 'Bottom Chiller Compartment', 'Keep wrapped tightly in butcher paper or sealed container; freeze if not cooking within 2–3 days.', 48, 72, 96, '500 g'),
  makeItem('meat-fish', 'Fish', 'meat-fish', '-1°C – 1°C', 'Ice-bedded Chiller Drawer', 'Fish is highly perishable; rinse, pat dry, and store over ice packs in the coldest drawer.', 24, 36, 48, '500 g'),
  makeItem('meat-prawns', 'Prawns', 'meat-fish', '-1°C – 1°C', 'Airtight Chilled Box over Ice', 'Cook fresh prawns within 24–48 hours or freeze immediately at -18°C.', 24, 36, 48, '250 g'),

  // 8. BAKERY PRODUCTS (4)
  makeItem('bake-bread', 'Bread', 'bakery', '18°C – 22°C (or -18°C Frozen)', 'Bread Box / Freezer for Long Storage', 'Chilling bread in the main fridge stales it faster; keep airtight at room temp or freeze slices.', 72, 120, 168, '1 loaf'),
  makeItem('bake-cake', 'Cake', 'bakery', '2°C – 5°C', 'Covered Cake Dome in Fridge', 'Cream or dairy-frosted cakes must be refrigerated in an airtight dome.', 48, 72, 120, '500 g'),
  makeItem('bake-biscuits', 'Biscuits', 'bakery', '15°C – 22°C', 'Airtight Tin / Glass Jar', 'Keep strictly away from moisture so biscuits stay crisp; never refrigerate dry cookies.', 14 * 24, 30 * 24, 45 * 24, '1 pack'),
  makeItem('bake-pastries', 'Pastries', 'bakery', '2°C – 5°C', 'Sealed Chilled Pastry Box', 'Custard, whipped cream, and fruit pastries require steady refrigeration.', 24, 48, 72, '4 pcs'),

  // 9. BEVERAGES (6)
  makeItem('bev-juice', 'Fruit Juice', 'beverages', '2°C – 4°C', 'Upper Shelf / Sealed Glass Bottle', 'Freshly pressed juice oxidizes quickly; fill bottles to reduce air gap and drink within 48 hours.', 24, 48, 72, '500 ml'),
  makeItem('bev-coffee', 'Cold Coffee', 'beverages', '2°C – 4°C', 'Sealed Glass Bottle on Upper Shelf', 'Milk-based cold coffee follows dairy safety; black cold brew lasts longer.', 24, 48, 72, '350 ml'),
  makeItem('bev-milkshake', 'Milkshakes', 'beverages', '1°C – 4°C', 'Coldest Inner Shelf', 'Consume dairy shakes within 24 hours for best texture and safety.', 12, 24, 36, '300 ml'),
  makeItem('bev-coconut', 'Coconut Water', 'beverages', '1°C – 4°C', 'Sealed Glass Jar in Fridge', 'Fresh tender coconut water ferments quickly; chill immediately after opening.', 24, 48, 72, '500 ml'),
  makeItem('bev-softdrink', 'Soft Drinks', 'beverages', '2°C – 6°C', 'Fridge Door Rack', 'Keep tightly capped to preserve carbonation after opening.', 72, 120, 168, '1 L'),
  makeItem('bev-buttermilk', 'Buttermilk', 'beverages', '1°C – 4°C', 'Inner Shelf in Covered Pitcher', 'Shake gently before serving and keep below 4°C.', 24, 48, 72, '500 ml'),

  // 10. FROZEN FOOD (6)
  makeItem('frz-peas', 'Frozen Peas', 'frozen-food', '-18°C or below', 'Deep Freezer Drawer', 'Keep pouch tightly clipped to prevent freezer burn and ice crystals.', 30 * 24, 90 * 24, 180 * 24, '500 g'),
  makeItem('frz-icecream', 'Ice Cream', 'frozen-food', '-18°C or below', 'Back of Deep Freezer (Not Door)', 'Press parchment paper directly onto surface before closing lid to avoid crystallization.', 14 * 24, 30 * 24, 60 * 24, '500 ml'),
  makeItem('frz-parathas', 'Frozen Parathas', 'frozen-food', '-18°C or below', 'Flat Freezer Shelf', 'Keep frozen flat without thawing and refreezing.', 30 * 24, 60 * 24, 120 * 24, '1 pack'),
  makeItem('frz-nuggets', 'Frozen Nuggets', 'frozen-food', '-18°C or below', 'Deep Freezer Basket', 'Reseal zip pouch tightly after taking portions.', 30 * 24, 60 * 24, 90 * 24, '400 g'),
  makeItem('frz-berries', 'Frozen Berries', 'frozen-food', '-18°C or below', 'Deep Freezer Drawer', 'Pour out needed portions while still frozen to keep remaining berries loose.', 30 * 24, 90 * 24, 180 * 24, '400 g'),
  makeItem('frz-corn', 'Frozen Corn', 'frozen-food', '-18°C or below', 'Deep Freezer Drawer', 'Avoid temperature swings near the freezer door.', 30 * 24, 90 * 24, 180 * 24, '500 g'),

  // 11. OTHER FOOD ITEMS (6)
  makeItem('oth-pickles', 'Pickles', 'other-food', '4°C – 15°C', 'Clean Dry Glass Jar (Fridge after opening)', 'Always use a clean, moisture-free spoon and ensure brine or oil covers ingredients.', 30 * 24, 90 * 24, 180 * 24, '300 g'),
  makeItem('oth-sauces', 'Sauces & Ketchup', 'other-food', '2°C – 6°C', 'Fridge Door Shelf (Once Opened)', 'Wipe bottle neck clean before capping; refrigerate after opening for consistent flavor.', 30 * 24, 60 * 24, 120 * 24, '400 g'),
  makeItem('oth-jams', 'Jams & Honey', 'other-food', '4°C – 20°C', 'Fridge for Jams / Dry Pantry for Honey', 'Refrigerate opened fruit jams; keep raw honey at cool room temp so it does not crystallize.', 30 * 24, 90 * 24, 180 * 24, '350 g'),
  makeItem('oth-chocolate', 'Chocolate', 'other-food', '14°C – 18°C', 'Cool Dry Cabinet (Airtight Box in Fridge if hot)', 'Wrap in foil inside an airtight box if refrigerating to avoid sugar bloom from condensation.', 14 * 24, 45 * 24, 90 * 24, '150 g'),
  makeItem('oth-pizza', 'Leftover Pizza', 'other-food', '1°C – 4°C', 'Parchment-layered Airtight Container', 'Do not leave cardboard boxes in the fridge; seal slices flat with parchment between layers.', 24, 48, 72, '3 slices'),
  makeItem('oth-tofu', 'Tofu', 'other-food', '1°C – 4°C', 'Submerged in Fresh Water (Sealed Box)', 'Once opened, submerge unused tofu in fresh cold water and replace water daily.', 48, 72, 120, '200 g'),
];

export const TEMPERATURE_ZONES = [
  {
    zone: 'Deep Freezer',
    range: '-18°C or below',
    items: 'Frozen peas, ice cream, frozen berries, frozen parathas, frozen meats',
    guidance: 'Stops microbial growth and preserves nutrients for months. Keep doors closed tightly.',
  },
  {
    zone: 'Bottom Chiller Tray',
    range: '-1°C – 2°C',
    items: 'Fresh chicken, mutton, fish fillets, prawns',
    guidance: 'Coldest fresh zone slows bacteria sharply. Always use leak-proof trays.',
  },
  {
    zone: 'Inner Fridge Shelves',
    range: '1°C – 4°C',
    items: 'Milk, curd, paneer, boiled rice, cooked dal, eggs, opened tofu',
    guidance: 'Most stable cold air zone—much steadier than the refrigerator door.',
  },
  {
    zone: 'Crisper Drawers',
    range: '3°C – 7°C',
    items: 'Spinach, carrots, cabbage, apples, grapes, strawberries',
    guidance: 'High humidity keeps leafy greens crisp; separate high-ethylene fruits from greens.',
  },
  {
    zone: 'Medical Cold Shelf',
    range: '2°C – 8°C',
    items: 'Insulin vials, certain injections, reconstituted syrups, cold eye drops',
    guidance: 'Never place temperature-sensitive medicines near freezer vents where they can freeze.',
  },
  {
    zone: 'Cool Pantry / Cabinet',
    range: '13°C – 22°C',
    items: 'Bananas, potatoes, onions, raw grains, tablets, capsules, ointments',
    guidance: 'Dry, dark airflow protects tubers, dry goods, and room-temperature medicines from condensation.',
  },
];

export const STORAGE_TIPS = [
  {
    title: 'Separate Ethylene Producers',
    category: 'Fruits & Vegetables',
    detail: 'Apples, bananas, and tomatoes release ethylene gas that wilts leafy greens and accelerates ripening. Store them in separate drawers.',
  },
  {
    title: 'Keep Milk & Eggs Off the Door',
    category: 'Dairy & Eggs',
    detail: 'Opening the door causes temperature swings. Store milk, curd, paneer, and eggs on middle or inner shelves where temperature stays steady at 1°C–4°C.',
  },
  {
    title: 'Two-Hour Cooked Food Rule',
    category: 'Boiled & Cooked Food',
    detail: 'Cool boiled rice, dal, and curries within 1–2 hours in shallow airtight glass boxes before refrigerating to keep them out of the bacterial danger zone.',
  },
  {
    title: 'Protect Medicines from Moisture & Freezing',
    category: 'Medicines',
    detail: 'Check whether a medicine requires 2°C–8°C refrigeration or 15°C–25°C dry storage. Once opened, eye drops and reconstituted syrups often expire much sooner than the printed box date.',
  },
  {
    title: 'FIFO Rotation (First In, First Out)',
    category: 'All Categories',
    detail: 'Move older items toward the front of the shelf when adding new groceries, and use the Expiry Date Tracker weekly to prevent waste.',
  },
  {
    title: 'Safety Verification Disclaimer',
    category: 'Food & Medicine Safety',
    detail: 'A storage countdown timer is an estimate based on ideal conditions. Always inspect food for odor, mold, or texture changes, and verify medicine packaging before use.',
  },
];

export function getCategoryById(categoryId: string): StorageCategory {
  return STORAGE_CATEGORIES.find((c) => c.id === categoryId) ?? STORAGE_CATEGORIES[0];
}

export function getCatalogItemById(itemId: string): CatalogItem | undefined {
  return CATALOG_ITEMS.find((i) => i.id === itemId);
}
