/** Creatures: idle and moving sheets, frame size, feet. Flyers hover. */
export interface Beast {
  idle: string;
  move?: string;
  /** Its blow, played once a strike. */
  attack?: string;
  /** The attack frame where its blade connects: the sheet starts so it has played out as the wind-up ends, and a
   *  parry's window closes on it. A boss's shows as its blow lands. */
  strike?: number;
  frame: number;
  anchor: number;
  scale?: number;
  fly?: boolean;
  swim?: boolean;
  /** A colour laid over its sheets, kept through every hit flash: one pack sheet dressed as another monster. */
  tint?: number;
  /** A boss's sheets for drawing back before a move and coming out of it, if the pack has them. */
  windup?: string;
  recovery?: string;
}
export const EP = "Enemy Pack/";
export const BEAST: Record<string, Beast> = {
  torch: { idle: `${EP}Torch Goblin/Torch Goblin_Idle.png`, move: `${EP}Torch Goblin/Torch Goblin_Run.png`, attack: `${EP}Torch Goblin/Torch Goblin_Attack.png`, strike: 2, frame: 192, anchor: 132 / 192 },
  spear: { idle: `${EP}Spear Goblin/Spear Goblin_Idle.png`, move: `${EP}Spear Goblin/Spear Goblin_Run.png`, attack: `${EP}Spear Goblin/Spear Goblin_Attack Fast.png`, strike: 2, frame: 256, anchor: 174 / 256 },
  thief: { idle: `${EP}Thief/Thief_Idle.png`, move: `${EP}Thief/Thief_Run.png`, attack: `${EP}Thief/Thief_Attack.png`, strike: 2, frame: 192, anchor: 131 / 192 },
  gnoll: { idle: `${EP}Gnoll/Gnoll_Idle.png`, move: `${EP}Gnoll/Gnoll_Walk.png`, attack: `${EP}Gnoll/Gnoll_Throw.png`, frame: 192, anchor: 133 / 192 },
  // The Ember Hollow's bull, scorched by the wood it lies in.
  minotaur: { idle: `${EP}Minotaur/Minotaur_Idle.png`, move: `${EP}Minotaur/Minotaur_Walk.png`, attack: `${EP}Minotaur/Minotaur_Attack.png`, strike: 6, frame: 320, anchor: 213 / 320, scale: 1.2, tint: 0xe8a080 },
  // The Bull's Wall's boss: a goblin chief on a war boar, big, its hide iron-dark.
  rampartBull: { idle: `${EP}Extra/Pig Rider Spear Goblin/Pig Rider_Idle.png`, move: `${EP}Extra/Pig Rider Spear Goblin/Pig Rider_Run.png`, attack: `${EP}Extra/Pig Rider Spear Goblin/Pig Rider_Attack.png`, strike: 2, frame: 256, anchor: 0.7, scale: 1.5, tint: 0xc8b0a0 },
  troll: { idle: `${EP}Troll/Troll_Idle.png`, move: `${EP}Troll/Troll_Walk.png`, attack: `${EP}Troll/Troll_Attack.png`, strike: 2, windup: `${EP}Troll/Troll_Windup.png`, recovery: `${EP}Troll/Troll_Recovery.png`, frame: 384, anchor: 296 / 384, scale: 0.8 },
  // The Belfry's boss: the giant bat's sheets in stone, a gargoyle off the bell loft's eaves.
  stoneWarden: { idle: `${EP}Giant Bat/Giant Bat_Idle.png`, move: `${EP}Giant Bat/Giant Bat_Move.png`, attack: `${EP}Giant Bat/Giant Bat_Attack.png`, strike: 4, frame: 192, anchor: 0.7, scale: 2, tint: 0xa8acb4 },
  skull: { idle: `${EP}Skull/Skull_Idle.png`, move: `${EP}Skull/Skull_Run.png`, attack: `${EP}Skull/Skull_Attack.png`, strike: 2, frame: 192, anchor: 128 / 192 },
  // Crouched behind the shield until it wakes, then a skull like the rest.
  skullGuard: { idle: `${EP}Extra/Skull Guard/Skull_Guard.png`, move: `${EP}Skull/Skull_Run.png`, attack: `${EP}Skull/Skull_Attack.png`, strike: 2, frame: 192, anchor: 128 / 192 },
  shaman: { idle: `${EP}Hex Shaman/Hex Shaman_Idle.png`, move: `${EP}Hex Shaman/Hex Shaman_Run.png`, attack: `${EP}Hex Shaman/Hex Shaman_Attack.png`, frame: 192, anchor: 136 / 192 },
  spider: { idle: `${EP}Spider/Spider_Idle.png`, move: `${EP}Spider/Spider_Run.png`, attack: `${EP}Spider/Spider_Attack.png`, strike: 4, frame: 192, anchor: 0.68 },
  snake: { idle: `${EP}Snake/Snake_Idle.png`, move: `${EP}Snake/Snake_Run.png`, attack: `${EP}Snake/Snake_Attack.png`, strike: 3, frame: 192, anchor: 0.68 },
  lizard: { idle: `${EP}Lizard/Lizard_Idle.png`, move: `${EP}Lizard/Lizard_Run.png`, attack: `${EP}Lizard/Lizard_Attack.png`, frame: 192, anchor: 0.68 },
  bat: { idle: `${EP}Giant Bat/Giant Bat_Idle.png`, move: `${EP}Giant Bat/Giant Bat_Move.png`, attack: `${EP}Giant Bat/Giant Bat_Attack.png`, strike: 4, frame: 192, anchor: 0.7, fly: true },
  bee: { idle: `${EP}Bumblebee/Bumblebee_Idle.png`, move: `${EP}Bumblebee/Bumblebee_Move.png`, attack: `${EP}Bumblebee/Bumblebee_Attack.png`, strike: 6, frame: 192, anchor: 0.7, fly: true, scale: 0.7 },
  imp: { idle: `${EP}Imp/Imp_Idle.png`, move: `${EP}Imp/Imp_Move.png`, attack: `${EP}Imp/Imp_Attack_Loop.png`, frame: 192, anchor: 0.7, fly: true },
  bear: { idle: `${EP}Bear/Bear_Idle.png`, move: `${EP}Bear/Bear_Run.png`, attack: `${EP}Bear/Bear_Attack.png`, strike: 5, frame: 256, anchor: 0.68 },
  panda: { idle: `${EP}Panda/Panda_Idle.png`, move: `${EP}Panda/Panda_Run.png`, attack: `${EP}Panda/Panda_Attack.png`, strike: 5, frame: 256, anchor: 0.68 },
  pandaGuard: { idle: `${EP}Extra/Panda Guard/Panda_Guard.png`, frame: 256, anchor: 0.68, scale: 1.2 },
  minotaurGuard: { idle: `${EP}Extra/Minotaur Guard/Minotaur_Guard.png`, move: `${EP}Minotaur/Minotaur_Walk.png`, attack: `${EP}Minotaur/Minotaur_Attack.png`, frame: 320, anchor: 213 / 320, scale: 1.1 },
  // The late bosses on the sheets they share with the rank and file, set apart by size and colour.
  // The King's Barrow's boss: the hex shaman's sheets, a dead king grown huge, bone-pale.
  barrowKing: { idle: `${EP}Hex Shaman/Hex Shaman_Idle.png`, move: `${EP}Hex Shaman/Hex Shaman_Run.png`, attack: `${EP}Hex Shaman/Hex Shaman_Attack.png`, strike: 5, frame: 192, anchor: 136 / 192, scale: 2.2, tint: 0xd8d0b8 },
  // The grave totems warding the king: the skull guard's statue, ghost-green.
  graveTotem: { idle: `${EP}Extra/Skull Guard/Skull_Guard.png`, frame: 192, anchor: 128 / 192, scale: 1.1, tint: 0x8cf0b4 },
  weaver: { idle: `${EP}Spider/Spider_Idle.png`, move: `${EP}Spider/Spider_Run.png`, attack: `${EP}Spider/Spider_Attack.png`, strike: 4, frame: 192, anchor: 0.68, tint: 0xe4dccb },
  // The Shell Below draws into its shell before each move, and comes out of it after.
  shellBelow: { idle: `${EP}Turtle/Turtle_Idle.png`, move: `${EP}Turtle/Turtle_Walk.png`, attack: `${EP}Turtle/Turtle_Attack.png`, strike: 5, windup: `${EP}Extra/Turtle Guard/Turtle_Guard_In.png`, recovery: `${EP}Extra/Turtle Guard/Turtle_Guard_Out.png`, frame: 320, anchor: 0.66, scale: 1.8, tint: 0x9cc0b0 },
  // Old Bamboo, the pandas' grandsire, and the cubs he calls.
  oldBamboo: { idle: `${EP}Panda/Panda_Idle.png`, move: `${EP}Panda/Panda_Run.png`, attack: `${EP}Panda/Panda_Attack.png`, strike: 5, frame: 256, anchor: 0.68, scale: 1.9, tint: 0xe8e0d0 },
  pandaCub: { idle: `${EP}Panda/Panda_Idle.png`, move: `${EP}Panda/Panda_Run.png`, attack: `${EP}Panda/Panda_Attack.png`, strike: 5, frame: 256, anchor: 0.68, scale: 0.6 },
  // The pack joins anticipation, start and end for one two-fisted blow.
  golem: { idle: `${EP}Golem/Golem_Idle.png`, move: `${EP}Golem/Golem_Walk.png`, attack: `${EP}Golem/Golem_Attack.png`, strike: 6, frame: 256, anchor: 177 / 256 },
  // The Warden's mate, smaller, the same stone.
  gargoyle: { idle: `${EP}Giant Bat/Giant Bat_Idle.png`, move: `${EP}Giant Bat/Giant Bat_Move.png`, attack: `${EP}Giant Bat/Giant Bat_Attack.png`, strike: 4, frame: 192, anchor: 0.7, scale: 1.3, tint: 0x989ca4 },
  // The Rampart Boar's chief, thrown: a spear goblin, big, in the boar's iron-dark.
  boarChief: { idle: `${EP}Spear Goblin/Spear Goblin_Idle.png`, move: `${EP}Spear Goblin/Spear Goblin_Run.png`, attack: `${EP}Spear Goblin/Spear Goblin_Attack Fast.png`, strike: 2, frame: 256, anchor: 174 / 256, scale: 1.3, tint: 0xc8b0a0 },
  // The Sun Sentinel: the yellow guard's lancer grown huge, standing behind its shield.
  sunSentinel: { idle: "Units/Yellow Units/Lancer/Lancer_Right_Defence.png", move: "Units/Yellow Units/Lancer/Lancer_Run.png", attack: "Units/Yellow Units/Lancer/Lancer_Right_Attack.png", strike: 0, frame: 320, anchor: 0.62, scale: 1.7, tint: 0xfff0b0 },
  // The Warlord keeps his colour, warm gold, where his taken have gone grey.
  warlord: { idle: "Units/Black Units/Warrior/Warrior_Idle.png", move: "Units/Black Units/Warrior/Warrior_Run.png", attack: "Units/Black Units/Warrior/Warrior_Attack1.png", strike: 2, frame: 192, anchor: 136 / 192, scale: 1.5, tint: 0xf0d890 },
  taken: { idle: "Units/Black Units/Warrior/Warrior_Idle.png", move: "Units/Black Units/Warrior/Warrior_Run.png", attack: "Units/Black Units/Warrior/Warrior_Attack1.png", strike: 2, frame: 192, anchor: 136 / 192, tint: 0x9c9fa8 },
  gnome: { idle: `${EP}Gnome/Gnome_Idle.png`, move: `${EP}Gnome/Gnome_Run.png`, frame: 192, anchor: 0.68 },
  turtle: { idle: `${EP}Turtle/Turtle_Idle.png`, move: `${EP}Turtle/Turtle_Walk.png`, frame: 320, anchor: 0.66, scale: 0.8 },
  pig: { idle: `${EP}Extra/Pig/Pig_Idle.png`, move: `${EP}Extra/Pig/Pig_Run.png`, frame: 192, anchor: 0.68, scale: 0.8 },
  harpoonShark: { idle: `${EP}Harpoon Shark/Harpoon Shark_Idle.png`, move: `${EP}Harpoon Shark/Harpoon Shark_Run.png`, frame: 192, anchor: 0.62, swim: true },
  paddleShark: { idle: `${EP}Paddle Shark/Paddle Shark_Idle.png`, move: `${EP}Paddle Shark/Paddle Shark_Run.png`, frame: 192, anchor: 0.62, swim: true },
  bombFish: { idle: `${EP}Bomb Fish/Bomb Fish_Idle.png`, move: `${EP}Bomb Fish/Bomb Fish_Run.png`, frame: 192, anchor: 0.62, swim: true },
  seahorseBoat: { idle: `${EP}Extra/Seahorse Boat/Seahorse Boat_Paddle Shark.png`, frame: 192, anchor: 0.62, swim: true },
  rubberDuck: { idle: "Terrain/Decorations/Rubber Duck/Rubber duck.png", frame: 32, anchor: 0.6, swim: true, scale: 1.4 },
  sheep: { idle: "Resources/Sheep/HappySheep_Idle.png", move: "Resources/Sheep/HappySheep_Bouncing.png", frame: 128, anchor: 0.66 },
};
