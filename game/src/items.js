// Things worth carrying: collectibles scattered over shore and summit, fishing catches by
// rarity, campfire cooking recipes with real buffs, crafting for potions and glider cloth,
// and shop goods with honest gold prices for the trading system.
export const ITEMS = {
  'tide-pearl': { name: 'Tide Pearl', price: 12, icon: 'pearl', blurb: 'Glints gold on wet sand. Juno pays twelve gold, no haggling.' },
  'meteor-shard': { name: 'Meteor Shard', price: 60, icon: 'shard', blurb: 'Still warm from the sky. Sixty gold to any smith.' },
  'ember-ore': { name: 'Ember Ore', price: 18, icon: 'ore', blurb: 'Veins of fire in black stone from the ashfields.' },
  'singing-crystal': { name: 'Singing Crystal', price: 34, icon: 'crystal', blurb: 'Hums in B-flat when the tide is pleased.' },
  'glow-herb': { name: 'Glow-Herb', price: 6, icon: 'herb', blurb: 'Marshlight leaves that shine faintly at dusk.' },
  'wild-berry': { name: 'Wild Berries', price: 4, icon: 'berry', blurb: 'Sweet, staining, and beloved by bakers.' },
  'pine-resin': { name: 'Pine Resin', price: 7, icon: 'resin', blurb: 'Torch fuel and boat sealant in one sticky lump.' },
  'sunloaf': { name: 'Sunloaf', price: 14, icon: 'loaf', heal: 30, blurb: 'Bram\'s golden loaf. Restores 30 health when eaten (Q).' },
  'berry-tart': { name: 'Berry Tart', price: 12, icon: 'tart', heal: 22, blurb: 'A small tart with a large opinion of itself.' },
  'honey-milk': { name: 'Honey Milk', price: 10, icon: 'milk', heal: 16, blurb: 'Warm, sweet, and faintly soporific.' },
  'salt-fish': { name: 'Salt Fish', price: 11, icon: 'fish', heal: 20, blurb: 'Harbor provisions that keep through any storm.' },
  'river-trout': { name: 'River Trout', price: 9, icon: 'fish', blurb: 'Fresh-caught; cook it before it judges you.' },
  'golden-koi': { name: 'Golden Koi', price: 55, icon: 'koi', blurb: 'Only bites at golden hour. Poetry with fins.' },
  'ember-eel': { name: 'Ember Eel', price: 28, icon: 'eel', blurb: 'Warm to the touch, found near volcanic shores.' },
  'frost-perch': { name: 'Frost Perch', price: 22, icon: 'fish', blurb: 'Blue-finned and unbothered by cold water.' },
  'spice-tea': { name: 'Spice Tea', price: 13, icon: 'tea', heal: 14, blurb: 'Zafira\'s caravan blend. Tea first, business second.' },
  'marsh-tea': { name: 'Marsh Tea', price: 11, icon: 'tea', heal: 14, blurb: 'Mira\'s herbalist brew; tastes of rain and mint.' },
  'dates': { name: 'Oasis Dates', price: 8, icon: 'dates', heal: 12, blurb: 'Sunspill sweetness, travel-proof.' },
  'trail-mix': { name: 'Trail Mix', price: 9, icon: 'mix', heal: 15, blurb: 'Ranger Holt\'s pocket rations.' },
  'lamp-oil': { name: 'Lamp Oil', price: 16, icon: 'oil', blurb: 'Keeps the Tideglass beam burning bright.' },
  'rope': { name: 'Harbor Rope', price: 8, icon: 'rope', blurb: 'Good rope. Every sailor says so, twice.' },
  'bait': { name: 'Fisher\'s Bait', price: 3, icon: 'bait', blurb: 'Old Tam swears by it. The fish agree.' },
  'spyglass': { name: 'Brass Spyglass', price: 80, icon: 'glass', blurb: 'See Emberwatch from the lighthouse yard.' },
  'silk-scarf': { name: 'Silk Scarf', price: 45, icon: 'scarf', blurb: 'Caravan silk in sunset coral.' },
  'pearl-necklace': { name: 'Pearl Necklace', price: 120, icon: 'pearl', blurb: 'Juno\'s finest string of tide pearls.' },
  'sturdy-boots': { name: 'Sturdy Boots', price: 65, icon: 'boots', blurb: 'Sable\'s ash-road boots. Sprint longer, complain less.' },
  'glider-cloth': { name: 'Glider Cloth', price: 50, icon: 'cloth', blurb: 'Fresh wing cloth; glides fall slower and fly farther.' },
  'healing-potion': { name: 'Healing Potion', price: 30, icon: 'potion', heal: 55, blurb: 'Brewed from glow-herbs. Restores 55 health (Q).' },
  'ember-stew': { name: 'Ember Stew', price: 26, icon: 'stew', heal: 45, buff: 'sword', blurb: 'Cooked stew: heals 45 and sharpens your sword arm.' },
  'koi-sashimi': { name: 'Koi Sashimi', price: 40, icon: 'sashimi', heal: 40, buff: 'speed', blurb: 'Golden-hour delicacy: heals 40, feet feel lighter.' },
  'frost-soup': { name: 'Frost Soup', price: 24, icon: 'soup', heal: 38, buff: 'stamina', blurb: 'Perch and herbs; cold never felt so warm.' },
};

export const FISHING_TABLE = [
  { item: 'river-trout', weight: 46, label: 'River Trout' },
  { item: 'salt-fish', weight: 24, label: 'Salt Fish' },
  { item: 'frost-perch', weight: 12, label: 'Frost Perch', coldOnly: true },
  { item: 'ember-eel', weight: 10, label: 'Ember Eel', warmOnly: true },
  { item: 'golden-koi', weight: 8, label: 'Golden Koi', goldenOnly: true },
];

export const RECIPES = [
  { id: 'cook-trout', name: 'Grilled Trout', kind: 'cooking', needs: { 'river-trout': 1 }, makes: 'salt-fish',
    note: 'Campfire-grilled until the skin crisps.' },
  { id: 'cook-stew', name: 'Ember Stew', kind: 'cooking', needs: { 'ember-eel': 1, 'wild-berry': 1 }, makes: 'ember-stew',
    note: 'Eel and berries: heals deeply, sharpens the sword arm.' },
  { id: 'cook-sashimi', name: 'Koi Sashimi', kind: 'cooking', needs: { 'golden-koi': 1 }, makes: 'koi-sashimi',
    note: 'Golden koi, sliced thin at golden hour.' },
  { id: 'cook-soup', name: 'Frost Soup', kind: 'cooking', needs: { 'frost-perch': 1, 'glow-herb': 1 }, makes: 'frost-soup',
    note: 'Perch and glow-herb simmered against the cold.' },
  { id: 'cook-tart', name: 'Berry Tart', kind: 'cooking', needs: { 'wild-berry': 2 }, makes: 'berry-tart',
    note: 'Bram would approve. Bram would also charge more.' },
  { id: 'craft-potion', name: 'Healing Potion', kind: 'crafting', needs: { 'glow-herb': 2 }, makes: 'healing-potion',
    note: 'Two glow-herbs, one steady hand, no explosions.' },
  { id: 'craft-cloth', name: 'Glider Cloth', kind: 'crafting', needs: { 'pine-resin': 2, 'silk-scarf': 1 }, makes: 'glider-cloth',
    note: 'Resin-sealed silk: your glider falls slower ever after.' },
  { id: 'craft-necklace', name: 'Pearl Necklace', kind: 'crafting', needs: { 'tide-pearl': 6 }, makes: 'pearl-necklace',
    note: 'Six tide pearls on harbor rope, Juno-grade.' },
];

export const COLLECTIBLE_KINDS = {
  pearl: { item: 'tide-pearl', count: 42, colour: '#ffe9a8', shore: true },
  herb: { item: 'glow-herb', count: 30, colour: '#a8ff7a', biomes: ['marsh', 'meadow'] },
  berry: { item: 'wild-berry', count: 26, colour: '#e5487a', biomes: ['meadow', 'autumn'] },
  ore: { item: 'ember-ore', count: 20, colour: '#ff8a3d', biomes: ['ash'] },
  crystal: { item: 'singing-crystal', count: 16, colour: '#7fd8d0', biomes: ['crystal', 'snow'] },
  resin: { item: 'pine-resin', count: 18, colour: '#ffb03d', biomes: ['pine'] },
};

export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}
