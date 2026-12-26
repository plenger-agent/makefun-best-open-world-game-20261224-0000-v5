// The Tidewarden quest chain: fourteen linked tasks that pull the hero from the Overlook
// through market, harbor, shrines and snows to the lava lake — each with a giver, a route
// target, a reward and the line the HUD shows while it is active.
export const QUEST_CHAIN = [
  { id: 'first-light', title: 'First Light over Lanternwick', giver: 'Elder Maren', target: 'lanternwick',
    objective: 'Follow the golden road down to Lanternwick Village',
    detail: 'Elder Maren waits by the festival square. The road is marked with gold route dots; sprint with Shift, and mind the market carts.',
    rewardGold: 25, rewardXp: 40 },
  { id: 'market-favours', title: 'Market Favours', giver: 'Bram the Baker', target: 'market-cross',
    objective: 'Buy a Sunloaf at Market Cross and bring word of the caravan',
    detail: 'Bram needs a Sunloaf for the festival table. Trade with B near a stall; reputation makes every price kinder.',
    rewardGold: 30, rewardXp: 45 },
  { id: 'cart-license', title: 'A Cart of One\'s Own', giver: 'Pell the Carter', target: 'windmill-row',
    objective: 'Take the sail-cart to Windmill Row and back before the wind turns',
    detail: 'Press E at the sail-cart to drive. The sail catches the same breeze that turns the mill sails.',
    rewardGold: 45, rewardXp: 60 },
  { id: 'harbor-news', title: 'News for Gullharbor', giver: 'Captain Ines', target: 'gullharbor',
    objective: 'Carry the tide-chart to Captain Ines at Gullharbor',
    detail: 'The harbor road runs south-east past the Old Stone Bridge. Gulls will announce you long before you arrive.',
    rewardGold: 50, rewardXp: 70 },
  { id: 'first-catch', title: 'The First Catch', giver: 'Old Tam', target: 'gullharbor',
    objective: 'Fish from the Gullharbor pier (R) and land any fish',
    detail: 'Cast with R near water, then press R again as the marker crosses the green. Cook your catch at a campfire with C.',
    rewardGold: 40, rewardXp: 65 },
  { id: 'sailors-arch', title: 'Beneath the Sailor\'s Arch', giver: 'Captain Ines', target: 'stone-arch',
    objective: 'Sail the boat from Gullharbor beneath the Sailor\'s Arch',
    detail: 'Press E at the boat to take the tiller. Sunset through the arch is worth the whole voyage.',
    rewardGold: 70, rewardXp: 90 },
  { id: 'shrine-tides', title: 'The Shrine of Tides', giver: 'Sister Wren', target: 'shrine-tide',
    objective: 'Wake the Shrine of Tides: repeat its rune order with 1, 2, 3',
    detail: 'Watch the three rune stones glow in sequence, then answer in kind. The marsh road leads west from Lanternwick.',
    rewardGold: 80, rewardXp: 110 },
  { id: 'castle-audience', title: 'Audience at Emberhold', giver: 'Warden-Captain Sera', target: 'emberhold',
    objective: 'Climb the golden road to Castle Emberhold',
    detail: 'Sera keeps the watchfires lit and the banners bright. She has a harder road in mind for you.',
    rewardGold: 90, rewardXp: 120 },
  { id: 'lighthouse-keeper', title: 'The Lighthouse Keeper', giver: 'Keeper Odile', target: 'lighthouse',
    objective: 'Deliver lamp oil to the Tideglass Lighthouse',
    detail: 'The east road hugs the cliffs. At dusk the beam will sweep the sea you crossed.',
    rewardGold: 95, rewardXp: 130 },
  { id: 'oasis-tea', title: 'Tea at Sunspill Oasis', giver: 'Caravan-Mother Zafira', target: 'oasis',
    objective: 'Cross the Sunspill Dunes to the oasis caravan',
    detail: 'Sand slows boots but not sail-carts. Zafira trades fairly and remembers every kindness.',
    rewardGold: 110, rewardXp: 150 },
  { id: 'crystal-hum', title: 'The Crystal Hum', giver: 'Juno the Lapidary', target: 'crystal-cove',
    objective: 'Gather a singing crystal at Crystal Cove',
    detail: 'Teal crystals ring when the tide pools catch light. Watch for reef crabs with opinions.',
    rewardGold: 120, rewardXp: 160 },
  { id: 'snow-shoulder', title: 'The Shoulder of Veyra', giver: 'Ranger Holt', target: 'veyra',
    objective: 'Reach the Shrine of Frost and glide from Mount Veyra',
    detail: 'Leap from the shoulder and hold Space to spread the glider. Petals, snow and storm winds all push differently.',
    rewardGold: 150, rewardXp: 220 },
  { id: 'ember-road', title: 'The Ember Road', giver: 'Warden-Captain Sera', target: 'shrine-ember',
    objective: 'Wake the Shrine of Embers on the ash road',
    detail: 'Ash husks nest along the road. Cook a meal first — a fed warden is a brave warden. Press Q to eat.',
    rewardGold: 170, rewardXp: 260 },
  { id: 'cindervault', title: 'The Warden of Cindervault', giver: 'Elder Maren', target: 'cindervault',
    objective: 'Face Pyrrhos, the Cindervault Warden, at the lava lake',
    detail: 'The old guardian has mistaken every visitor for a thief for three hundred years. Bring a full belly and a bright sword.',
    rewardGold: 400, rewardXp: 600 },
];

export const SIDE_TASKS = [
  'Collect tide pearls along any shore (they glint gold).',
  'Catch a meteor shard when the sky streaks — follow the falling light.',
  'Trade with the caravan when it stops at Market Cross for honest prices.',
  'Cook every recipe once; the journal keeps your tasting notes.',
  'Discover all twenty-eight landmarks to complete the parchment chart.',
  'Help the shepherds: shoo wolves from the meadow flocks.',
  'Light every campfire on the golden road before nightfall.',
  'Sail to each satellite isle and plant a warden banner.',
];

export function questById(id) {
  return QUEST_CHAIN.find((q) => q.id === id);
}

export function questProgressText(state) {
  const quest = QUEST_CHAIN[state.questIndex];
  if (!quest) return 'The Ember Tide is at peace — free-roam the isles';
  return quest.objective;
}
