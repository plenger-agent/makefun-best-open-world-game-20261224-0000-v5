// The people of the Ember Tide: named villagers, merchants, keepers and rangers with homes,
// factions for reputation, shop stock, daily wander anchors and spoken lines for dialogue.
export const FACTIONS = {
  lanternwick: 'Lanternwick Folk',
  harbor: 'Gullharbor Sailors',
  castle: 'Emberhold Wardens',
  caravan: 'Sunspill Caravan',
  marsh: 'Marshlight Kin',
};

export const NPCS = [
  { id: 'maren', name: 'Elder Maren', role: 'Village Elder', faction: 'lanternwick', home: [-58, 142], hue: '#8a5aa8', hat: 'hood',
    lines: ['The lanterns are lit, warden. Now we only need the wind to behave.', 'Follow the gold dots when the road forgets itself.', 'Pyrrhos was our guardian once. Something soured in that mountain.'] },
  { id: 'bram', name: 'Bram the Baker', role: 'Baker', faction: 'lanternwick', home: [-38, 162], hue: '#e8a83d', hat: 'cap', shop: ['sunloaf', 'berry-tart', 'honey-milk'],
    lines: ['Sunloaf at dawn, berry tarts by noon, regrets by dusk.', 'A fed hero swings twice as brave. Science.', 'Mind the flour sacks, they bruise easier than knights.'] },
  { id: 'pell', name: 'Pell the Carter', role: 'Sail-Cartwright', faction: 'lanternwick', home: [-95, 168], hue: '#2a7a72', hat: 'cap',
    lines: ['A sail-cart is a boat that got tired of being wet.', 'Whistle with V and your cart will trundle to you. Mostly.', 'Wheels love roads. Cliffs, not so much.'] },
  { id: 'wren', name: 'Sister Wren', role: 'Shrine Keeper', faction: 'marsh', home: [-462, 92], hue: '#4db2ff', hat: 'hood',
    lines: ['The shrines remember orders: wave, ember, frost.', 'Listen first. The stones glow in the order they wish to be answered.', 'Marsh mushrooms glow brighter when you are kind. True story.'] },
  { id: 'ines', name: 'Captain Ines', role: 'Harbor Captain', faction: 'harbor', home: [322, 292], hue: '#c65a3a', hat: 'tricorn', shop: ['salt-fish', 'rope', 'lamp-oil'],
    lines: ['Sail under the Arch at sunset. Thank me after.', 'Storm coming? The gulls go quiet and the bell reef tolls.', 'My boat is yours, warden. Bring her back with stories.'] },
  { id: 'tam', name: 'Old Tam', role: 'Fisher', faction: 'harbor', home: [348, 318], hue: '#5a7a9a', hat: 'cap', shop: ['bait', 'river-trout'],
    lines: ['Press R to cast, R again when the marker crosses green.', 'Golden koi only bite at golden hour. Poetry, that.', 'Cook at a campfire with C. Raw fish is a young person\'s game.'] },
  { id: 'sera', name: 'Warden-Captain Sera', role: 'Castle Captain', faction: 'castle', home: [162, -58], hue: '#b83a4a', hat: 'helm',
    lines: ['Banners up, watchfires lit, road patrolled. That is the job.', 'The ember road is no place for an empty stomach.', 'When Pyrrhos wakes, the whole isle holds its breath.'] },
  { id: 'odile', name: 'Keeper Odile', role: 'Lighthouse Keeper', faction: 'harbor', home: [556, -126], hue: '#f2e3c2', hat: 'hood', shop: ['lamp-oil', 'spyglass'],
    lines: ['I polish the tideglass until the sea looks back.', 'Every ship that passes owes me a wave. House rules.', 'At night my beam is the isles\' heartbeat.'] },
  { id: 'zafira', name: 'Caravan-Mother Zafira', role: 'Caravan Master', faction: 'caravan', home: [38, 538], hue: '#d97b3f', hat: 'scarf', shop: ['spice-tea', 'dates', 'silk-scarf', 'sunloaf'],
    lines: ['Tea first, business second, gossip always.', 'The caravan stops at Market Cross when the road is kind.', 'Reputation is just a price that remembers you.'] },
  { id: 'juno', name: 'Juno the Lapidary', role: 'Crystal Cutter', faction: 'lanternwick', home: [536, 292], hue: '#7fd8d0', hat: 'cap', shop: ['singing-crystal', 'pearl-necklace'],
    lines: ['Crystals hum in B-flat when the tide is pleased.', 'Tide pearls fetch twelve gold. Shards fetch sixty. Choose your errands.', 'Crabs here have opinions and the claws to file them.'] },
  { id: 'holt', name: 'Ranger Holt', role: 'Pinewatch Ranger', faction: 'castle', home: [116, -328], hue: '#3e7d46', hat: 'hood', shop: ['pine-resin', 'trail-mix'],
    lines: ['Glide from Veyra\'s shoulder: leap, hold Space, steer with A and D.', 'Snow weather up high, petals in the grove, embers near the vault.', 'Wolves respect a warden who protects the flocks.'] },
  { id: 'fenn', name: 'Fenn the Shepherd', role: 'Shepherd', faction: 'lanternwick', home: [-215, 225], hue: '#a8bf57', hat: 'cap',
    lines: ['My sheep have seen the whole isle from one hill. Content.', 'Shoo the wolves and I will owe you a cheese. A whole cheese.', 'Dragon\'s Rest? Only sleeping. Probably.'] },
  { id: 'pip', name: 'Pip', role: 'Lantern Runner', faction: 'lanternwick', home: [-78, 128], hue: '#ff7a59', hat: 'cap',
    lines: ['I run lanterns faster than the wind. Almost.', 'Meteor shards fall with a whistle. Follow the light!', 'When I grow up I will glide off Veyra. Twice.'] },
  { id: 'sable', name: 'Sable the Smith', role: 'Blacksmith', faction: 'castle', home: [188, -44], hue: '#5a4a4c', hat: 'cap', shop: ['ember-ore', 'sturdy-boots', 'glider-cloth'],
    lines: ['Ember ore makes blades that remember the forge.', 'Craft at any campfire: potions, meals, glider cloth.', 'A bright sword and a full belly. That is armour enough.'] },
  { id: 'mira', name: 'Mira of the Marsh', role: 'Herbalist', faction: 'marsh', home: [-482, 68], hue: '#69b455', hat: 'hood', shop: ['glow-herb', 'marsh-tea', 'berry-tart'],
    lines: ['Glow-herbs for potions, berries for tarts, patience for everything.', 'Fireflies gather where the air is sweet. Follow them at dusk.', 'The marsh keeps its paths for those who walk softly.'] },
  { id: 'dario', name: 'Dario the Bard', role: 'Wandering Bard', faction: 'caravan', home: [12, 108], hue: '#8a5aa8', hat: 'scarf',
    lines: ['I am composing the Ballad of the Tidewarden. Verse one: you arrived.', 'Every landmark deserves a chorus. Twenty-eight choruses, then.', 'Trade fairly, cook often, glide whenever possible.'] },
];

export const npcById = (id) => NPCS.find((n) => n.id === id);

export const REPUTATION_TITLES = [
  { min: 12, title: 'Beloved of the Isles' },
  { min: 7, title: 'Trusted Friend' },
  { min: 3, title: 'Good Neighbour' },
  { min: 0, title: 'New Face' },
  { min: -99, title: 'Suspect Stranger' },
];

export function reputationTitle(points) {
  return REPUTATION_TITLES.find((t) => points >= t.min).title;
}
