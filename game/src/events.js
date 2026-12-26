// Living-world events and the warden's journal: falling meteor shards, the travelling
// caravan with honest prices, campfire lighting, achievements with progress, and the
// discovery log that fills the parchment chart landmark by landmark.
export const ACHIEVEMENTS = [
  { id: 'first-steps', name: 'First Steps', detail: 'Reach Lanternwick Village', goal: 1 },
  { id: 'cartographer', name: 'Cartographer', detail: 'Discover 14 landmarks', goal: 14 },
  { id: 'chart-complete', name: 'The Whole Chart', detail: 'Discover all 28 landmarks', goal: 28 },
  { id: 'pearl-diver', name: 'Pearl Diver', detail: 'Collect 15 tide pearls', goal: 15 },
  { id: 'angler', name: 'Golden Angler', detail: 'Land 8 fish of any kind', goal: 8 },
  { id: 'chef', name: 'Campfire Chef', detail: 'Cook or craft 6 recipes', goal: 6 },
  { id: 'shrine-keeper', name: 'Shrine Keeper', detail: 'Wake all three rune shrines', goal: 3 },
  { id: 'glider', name: 'Veyra Glider', detail: 'Glide for 30 seconds in total', goal: 30 },
  { id: 'sailor', name: 'Arch Sailor', detail: 'Sail beneath the Sailor\'s Arch', goal: 1 },
  { id: 'merchant-friend', name: 'Merchant\'s Friend', detail: 'Trade 10 times', goal: 10 },
  { id: 'meteor-chaser', name: 'Meteor Chaser', detail: 'Claim 3 meteor shards', goal: 3 },
  { id: 'fire-lighter', name: 'Road Fire-Lighter', detail: 'Light 6 campfires', goal: 6 },
  { id: 'wolf-shooer', name: 'Shepherd\'s Shield', detail: 'Defeat 6 thorn wolves', goal: 6 },
  { id: 'boss-warden', name: 'Warden of Cindervault', detail: 'Befriend Pyrrhos at the lava lake', goal: 1 },
  { id: 'rich-warden', name: 'Rich Warden', detail: 'Hold 500 gold at once', goal: 500 },
  { id: 'night-owl', name: 'Night Owl', detail: 'See the lighthouse beam at midnight', goal: 1 },
];

export const EVENT_DEFS = {
  meteor: {
    label: 'A meteor shard streaks down!',
    detail: 'Follow the falling light and claim the shard before it cools.',
    everySeconds: [150, 260],
  },
  caravan: {
    label: 'The Sunspill caravan reaches Market Cross',
    detail: 'Honest prices and spice tea while the caravan is in town.',
    everySeconds: [240, 380],
  },
  festival: {
    label: 'Lanterns rise over Lanternwick',
    detail: 'Dusk festival: reputation gains double in the village.',
    everySeconds: [420, 420],
  },
};

export const JOURNAL_PAGES = [
  'Day one: the Overlook at golden hour. Castle, lighthouse, snow peak, volcano — the whole chart in one held breath.',
  'The golden road is real: gold dots, worn dirt, lamps lit before dusk. Follow it and the isles explain themselves.',
  'Shrines glow their rune order before they ask. Wave, ember, frost. Listen first, answer second.',
  'Old Tam is right about the green marker. Bram is right about the sunloaf. Zafira is right about tea.',
  'Pyrrhos is not a monster. Pyrrhos is a guardian who has been alone with a misunderstanding for three hundred years.',
];

export function achievementProgress(state, id) {
  const counters = state.counters;
  switch (id) {
    case 'first-steps': return state.discovered.has('lanternwick') ? 1 : 0;
    case 'cartographer': case 'chart-complete': return state.discovered.size;
    case 'pearl-diver': return counters.pearls;
    case 'angler': return counters.fishCaught;
    case 'chef': return counters.recipesMade;
    case 'shrine-keeper': return counters.shrinesWoken;
    case 'glider': return Math.floor(counters.glideSeconds);
    case 'sailor': return counters.archSailed;
    case 'merchant-friend': return counters.trades;
    case 'meteor-chaser': return counters.meteors;
    case 'fire-lighter': return counters.campfiresLit;
    case 'wolf-shooer': return counters.wolvesDefeated;
    case 'boss-warden': return counters.bossBefriended;
    case 'rich-warden': return state.gold;
    case 'night-owl': return counters.midnightBeam;
    default: return 0;
  }
}

export function checkAchievements(state, announce) {
  for (const achievement of ACHIEVEMENTS) {
    if (state.achievements.has(achievement.id)) continue;
    if (achievementProgress(state, achievement.id) >= achievement.goal) {
      state.achievements.add(achievement.id);
      announce(`Achievement: ${achievement.name} — ${achievement.detail}`);
    }
  }
}
