// Twenty-eight named landmarks of the Ember Tide isles: villages, castle, lighthouse, shrines,
// windmills, arch, oasis and isles — each with a chart icon, a discovery line and a chart label
// priority so the parchment map stays readable when shrunk.
export const LANDMARKS = [
  { id: 'overlook', name: "Warden's Overlook", x: -305, z: 305, icon: 'banner', chart: 2, blurb: 'Where every Tidewarden first sees the whole archipelago at golden hour.' },
  { id: 'lanternwick', name: 'Lanternwick Village', x: -70, z: 150, icon: 'house', chart: 1, blurb: 'Market stalls, chimney smoke and the famous lantern festival square.' },
  { id: 'emberhold', name: 'Castle Emberhold', x: 170, z: -70, icon: 'castle', chart: 1, blurb: 'Bannered towers above the golden road, seat of Warden-Captain Sera.' },
  { id: 'lighthouse', name: 'Tideglass Lighthouse', x: 565, z: -135, icon: 'lighthouse', chart: 1, blurb: 'Its rotating beam stitches the night sea to the shore.' },
  { id: 'gullharbor', name: 'Gullharbor', x: 335, z: 305, icon: 'anchor', chart: 1, blurb: 'Fishing boats, rope coils and the fastest gossip on the isles.' },
  { id: 'cindervault', name: 'Mount Cindervault', x: 475, z: -455, icon: 'volcano', chart: 1, blurb: 'A smoking spire with a lava lake — and something old asleep in it.' },
  { id: 'veyra', name: 'Mount Veyra', x: -110, z: -515, icon: 'peak', chart: 1, blurb: 'The snow crown. Gliders launch from its shoulder at dawn.' },
  { id: 'windmill-row', name: 'Windmill Row', x: -190, z: 40, icon: 'windmill', chart: 2, blurb: 'Three sails turning over wheat-gold fields.' },
  { id: 'stone-arch', name: 'The Sailor\'s Arch', x: 700, z: 45, icon: 'arch', chart: 2, blurb: 'Sail beneath it at sunset and the tide grants a wish, say the fishers.' },
  { id: 'oasis', name: 'Sunspill Oasis', x: 30, z: 545, icon: 'palm', chart: 1, blurb: 'Palms, a mirror pool and caravan tea in the dune sea.' },
  { id: 'marshlight', name: 'Marshlight Village', x: -470, z: 80, icon: 'house', chart: 2, blurb: 'Stilt houses among giant glowing mushrooms.' },
  { id: 'crystal-cove', name: 'Crystal Cove', x: 545, z: 300, icon: 'crystal', chart: 1, blurb: 'Teal crystals hum where the tide pools catch the light.' },
  { id: 'emberleaf', name: 'Emberleaf Grove', x: -385, z: -225, icon: 'tree', chart: 2, blurb: 'Autumn maples shedding petals in every season.' },
  { id: 'pinewatch', name: 'Pinewatch Camp', x: 122, z: -335, icon: 'pine', chart: 2, blurb: 'Rangers, resin torches and the last warm fire before the snows.' },
  { id: 'shrine-tide', name: 'Shrine of Tides', x: -455, z: 205, icon: 'shrine', chart: 2, blurb: 'Three rune stones that remember the order of the waves.' },
  { id: 'shrine-ember', name: 'Shrine of Embers', x: 415, z: -330, icon: 'shrine', chart: 2, blurb: 'Warm stones on the ash road to Cindervault.' },
  { id: 'shrine-frost', name: 'Shrine of Frost', x: -88, z: -462, icon: 'shrine', chart: 2, blurb: 'A blue flame that never melts its own altar.' },
  { id: 'sunken-bell', name: 'Sunken Bell Reef', x: 250, z: 520, icon: 'bell', chart: 3, blurb: 'A drowned bell tolls under storm waves.' },
  { id: 'gullrest', name: 'Gullrest Isle', x: -725, z: -345, icon: 'isle', chart: 2, blurb: 'White cliffs, louder gulls, one very smug lighthouse cat.' },
  { id: 'emberwatch', name: 'Emberwatch Isle', x: 765, z: -565, icon: 'isle', chart: 2, blurb: 'Watchfires kept lit against whatever swims the deep.' },
  { id: 'saltspire', name: 'Saltspire Isle', x: 885, z: 215, icon: 'isle', chart: 3, blurb: 'A needle of white salt above turquoise shallows.' },
  { id: 'turtlebone', name: 'Turtlebone Isle', x: -765, z: 425, icon: 'isle', chart: 3, blurb: 'The ribs of a gentle giant, now a crab sanctuary.' },
  { id: 'palmshade', name: 'Palmshade Isle', x: 185, z: 825, icon: 'isle', chart: 3, blurb: 'Coconuts, hammocks and a hammock-shaped cloud, daily.' },
  { id: 'frostfall', name: 'Frostfall Isle', x: -245, z: -825, icon: 'isle', chart: 3, blurb: 'Snow falls upward here on windless nights. Nobody knows why.' },
  { id: 'lantern-isle', name: 'Lantern Isle', x: 700, z: 640, icon: 'isle', chart: 3, blurb: 'A hundred paper lanterns rise from its beach at dusk.' },
  { id: 'market-cross', name: 'Market Cross', x: 5, z: 118, icon: 'stall', chart: 3, blurb: 'Where the caravan unloads spice, silk and tall tales.' },
  { id: 'old-bridge', name: 'Old Stone Bridge', x: 128, z: 38, icon: 'bridge', chart: 3, blurb: 'Trolls retired centuries ago; the toll is now a compliment.' },
  { id: 'dragons-rest', name: "Dragon's Rest", x: -560, z: -430, icon: 'bones', chart: 3, blurb: 'Curved ribs in the grass. It is only sleeping, the shepherds insist.' },
];

export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

export const DISCOVERY_RADIUS = 95;
export const DISCOVERY_XP = 25;
