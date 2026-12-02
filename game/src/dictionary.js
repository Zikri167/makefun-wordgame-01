// Echo Chain dictionary: common English words, grouped for easy checking.
// Every word here is 3 to 9 letters and typed without spaces or hyphens.

const WORD_GROUPS = [
  // A
  "about above across action actor afraid after again agent agree ahead alarm album alert alike alive alley allow almost alone aloud alpha already also alter always amber amount amuse anchor ancient angel angle angry animal ankle answer antique anxiety apart apple apply apron arch arena argue arise armor aroma around arrive arrow artist ash ask asleep aspect assess asset assign assist assume atlas atom attack attempt attend attract auction audio august aunt author autumn average avocado avoid awake award aware awful awkward axle axis",
  // B
  "baby bacon badge bake balance ball balloon bamboo banana band bank banner barber bargain barn barrel base basic basin basket bath battle beach beam bean bear beast beauty become beef before begin behave behind belief bell belong below belt bench benefit berry beside best better between beyond bicycle bill bird birth biscuit bite bitter blade blame blanket blast blend bless blind block blood bloom blossom blouse blow blue blur blush board boast boat body boil bold bolt bomb bond bone bonus book boost boot border borrow boss bottle bottom bounce bound bowl brain branch brave bread break breath breeze brick bride bridge brief bright bring brisk broad broken broom brother brown brush bubble bucket budget build bulb bulk bullet bundle burden burn burst bury bush business busy butter button buyer buzz",
  // C
  "cabin cable cactus cage cake calm camel camera camp canal candle candy cannon canvas canyon cap captain capture carbon cargo carpet carrot carry cart case cash castle casual cat catch cattle cause cave ceiling cell cement center century cereal certain chain chair chalk champion chance change channel chaos chapter charge charm chart chase cheap check cheese cherry chest chicken chief child chill chip chocolate choice choose circle circus citizen civil claim class claw clay clean clear clerk clever click client cliff climb clock cloth cloud clown club coach coast coconut code coffee coin cold collar collect color column comb comedy comfort comic command comment common company compare compass compete complain complete compose concert conduct cone confess connect consent consist contact contain content contest context control cook cookie cool copper copy coral corn corner correct cosmic costume cottage cotton couch count county couple courage course cousin cover crack craft crash crater crawl crazy cream credit creek crew cricket crime crisp critic crop cross crowd crown crucial cruise crumb crush crystal culture cupboard curious current curtain curve cushion custom cycle",
  // D
  "daily dairy daisy damage dance danger dare dark dash data dawn dazzle debate decay decide declare decorate decrease defeat defend define degree delay delight deliver demand dentist deny depart depend deposit depth deputy derive desert design desk despair detail detect develop device devote diamond diary dice diesel diet differ digest digital dinner direct dirt dirty discover discuss disease dish dismiss display distance ditch dive dizzy doctor dolphin domain donate door dose double doubt dove dozen draft dragon drain drama drastic draw dream dress drift drill drink drive drop drum dry duck dull dust dutch duty dwarf dwell dynamic",
  // E
  "each eager eagle early earn earth easily east easy eat echo ecology edge edit effort egg eight either elbow elder elect elegant element elephant elevator elite else embark emerge emit emotion employ empty enable enact end enemy energy engine enjoy enough enter entire entry envelope equal equip era erase error erupt escape essay estate ethic evening event every exact exam example excess exchange excite excuse exercise exhibit exile exist exit exotic expand expect expert explain explode explore export expose express extend extra eye",
  // F
  "fabric face factor fade faint faith fall false fame family famous fancy farm fashion fatal fate father faucet fault favor fear feast feather feature february federal fee feel fellow fence festival fetch fever fiber fiction field fierce fiery figure file film filter final finance find fine finger finish fire firm first fiscal fish fitness fix flag flame flash flat flavor flee fleet flesh flex flick flight flip float flock flood floor flour flow fluent fluid flush fly foam focus fog foil fold folk follow fond food fool foot force forest forget fork form formal former fortune forum forward fossil foster found fox frame free freeze frequent fresh friction friend frog front frost fruit fuel full fun funny furnace future",
  // G
  "gadget gain galaxy gallery game gap garage garden garlic garment gasp gate gather gauge gaze gear gem gender general genius gentle genuine gesture ghost giant gift giggle ginger giraffe girl give glad glance glare glass glide glimpse globe glory glove glow glue goal goat goblet goddess gold golf good goose gorge gossip govern gown grab grace grade grain grand grant grape grasp grass gravity graze great greed green greet grief grin grip grit grocery ground group grove grow guard guess guest guide guild guilt guitar gulp gum gust",
  // H
  "habit hair half hall hammer hamster hand handle hang happen happy harbor hard harm harvest hat hatch have hawk hazard head heal health hear heart heat heaven heavy hedge heel height helicopter hello helmet help herb hero hidden high highway hill hint hip hire history hit hobby hockey hold hole hollow holy home honest honey honor hook hope horizon horn horse hose hospital host hotel hour house hover hub huge human humble humor hungry hunt hurry hurt husband hybrid hymn",
  // I
  "ice icon idea ideal identify idle igloo ignore ill image imagine immense immune impact imply import impose impress improve impulse inch include income increase index indoor infant infect inform ingredient initial inject injury inner input insect inside insight insist inspire install instant instead insult intact intake integer intend intense interact interest internal invent invest invite involve iron island issue item ivory",
  // J
  "jacket jaguar jam jar jazz jeans jelly jewel job join joint joke jolly journal journey joy judge juice jump jungle junior junk just justify",
  // K
  "kangaroo kayak keep kernel kettle key kick kid kidney kind king kiss kitchen kitten kiwi knee knife knock know koala",
  // L
  "label labor lace ladder lady lake lamp land lane language lantern lap large laser last late laugh laundry lava law lawn layer lazy leader leaf league lean learn leather leave lecture ledger lemon lend length lens lesson letter level lever liberty library license lid life lift light lightning like limb limit line linen link lion lip liquid list listen little live lizard load loan lobster local locate lock lodge logic lonely long look loose lord lose loss lot loud lounge love loyal lucid luggage lumber lunar lunch luxury lyric",
  // M
  "machine magic magnet maid mail main major make mammal manage mango manner mansion maple marble march margin marine market marriage marsh mask master match material math matrix matter maximum maze meadow meal mean measure meat medal media melody melt member memory mental mention menu mercy merge merit merry metal meter method middle might mild milk mill mimic mind mine minimum minor mint minute miracle mirror misery miss mistake mix mobile model modern modest moment monitor monkey monster month mood moon moral morning mosquito mother motion motor motto mountain mouse mouth move movie much muffin mule museum mushroom music must mutual mystery myth",
  // N
  "nail name napkin narrow nation native nature navy near neat neck nectar need needle negative neglect neighbor neither neon nephew nerve nest net neutral never new next nice night noble noise nominee noodle noon normal north nose notable note nothing notice notion novel now nuclear number nurse nut",
  // O
  "oak oasis obey object observe obtain obvious ocean october odd offer office often oil old olive olympic omit once onion only open opera opinion oppose optic option orange orbit orchard order ordinary organ origin ornament other otter ounce outcome outer output oval oven over owl own oxygen oyster",
  // P
  "pace pack paddle page pain paint pair palace palm panda panel panic paper parade parcel pardon parent park parrot part party pass past patch path patient patrol pattern pause pave pay peace peach peak peanut pearl peasant pedal peel peer pelican pen pencil people pepper perfect perform perfume perhaps period permit person pest pet phase phone photo phrase piano pick picnic picture pie piece pig pigeon pill pilot pine pink pioneer pipe pirate pitch pity pizza place plain plan plane planet plant plastic plate play plaza please pledge plenty plot plow plug plum plunge plus pocket poem poet point poison polar pole police policy polish polite pond pony pool popular porch port portion pose position possess post potato pottery pouch pound pour powder power praise pray precise predict prefer prepare present press pretty prevent price pride priest prime prince print prior prison private prize problem process produce profit program project promise prompt proof proper protect proud prove prune public pudding puff pull pulp pulse pumpkin punch pupil puppy purchase pure purple purse push put puzzle pyramid",
  // Q
  "quack quail quake qualm quality quantum quarrel quarry quart quarter quartz quash quasi queen query quest question queue quick quiet quill quilt quirk quit quite quota quote quiver quorum quaint quiche quince quiz",
  // R
  "rabbit raccoon race radar radio rage raid rail rain raise rally ram ranch random range rapid rare rate rather raven raw reach react read ready real realm reason rebel recall receive recent recipe record recycle reduce reflect reform refuse region regret regular rehearse reign relax release relief rely remain remark remedy remind remote render rent repair repeat replace reply report rescue research reserve resist resolve resort resource respect respond rest result resume retain retire return reunion reveal review reward rhythm ribbon rice rich ride ridge rifle right rigid ring rinse riot ripe ripple risk ritual rival river road roam roar roast robe robot robust rocket rocky role roll roof rookie room root rope rose rotate rough round route royal rub rude rug rule run rural rush rust",
  // S
  "sad safe sail salad sale salon salt salute same sample sand sapphire sarcasm sash satellite sauce savage save scale scan scare scarf scene scent schedule school science scissors score scout scrap screen script scrub sea search season seat secret section secure seed seek seem segment seize select sell send senior sense sentence separate series serious serve session set settle seven severe sew shade shadow shaft shake shallow share shark sharp shave sheep sheet shelf shell shield shift shine ship shirt shock shoe shoot shop shore short shout show shower shrimp shrug shuffle shy sick side sigh sight sign signal silence silk silly silver similar simple since sing single sink siren sister sit six size skate sketch ski skill skin skirt sky slam sleep slice slide slim slip slogan slope slow small smart smash smell smile smoke smooth snack snail snake snap snow soap soccer social sock soda sofa soft soil solar soldier solid solve some song soon sorrow sort soul sound soup source south space spare spark speak special speed spell spend sphere spice spider spike spin spirit split sponsor spoon sport spot spray spread spring sprout square squash squeeze squirrel stable stack stadium staff stage stair stamp stand star stare start state station statue stay steady steak steal steam steel steep steer stem step stick still sting stir stock stomach stone stop store storm story stove straight strange strap straw stream street stress stretch strict strike string strip strong structure struggle student studio study stuff stump style subject submit suburb succeed such sudden suffer sugar suggest suit summer sun super supply supreme sure surface surge surprise surround survey suspect sustain sunset swamp swap swarm swear sweat sweep sweet swell swift swim swing switch sword symbol symptom syrup system",
  // T
  "table tackle taco tail take tale talent talk tall tame tank tap tape target task taste tattoo taxi teach team tear tease technical teen tell temper temple tempo ten tenant tennis tension tent term terrible test text thank theater theme theory therapy thick thief thing think third thirst thirty thorn thorough thought thousand thread threat three thrill thrive throw thumb thunder ticket tide tidy tie tiger tight tile till timber time tin tiny tire tissue title toast today toddler toe together toilet token tomato tomorrow tone tongue tonight tool tooth top topic torch tornado tortoise toss total touch tough tour towel tower town toy trace track trade traffic trail train trait transfer trap travel tray treasure treat tree tremble trend trial tribe trick trigger trim trio trip triumph troop trouble truck true trumpet trunk trust truth try tube tuition tumble tuna tune tunnel turkey turn turtle tutor twelve twenty twice twin twist two type typical",
  // U
  "ugly ultimate umbrella unable unaware uncle uncover under undo uniform union unique unit unite universe unknown unless unlock until unusual update upgrade uphold upon upper upset urban urge usage use usual utensil utility utmost utter",
  // V
  "vacuum vague valley valid value van vapor vast vault vegetable vehicle velvet vendor venture venue verb verdict verse version very vessel veteran veto vibe victory video view village vine vintage vinyl violin violet virtual virus visa vision visit visual vital vivid vocal voice volcano volume vote voyage",
  // W
  "wade wage wagon waist wait wake walk wall walnut wander want ward warm warn wash waste watch water wave wax way weak wealth weapon wear weather weave web wedding weed week weigh weird welcome well west wet whale what wheat wheel when where whip whisper whistle white whole wide wife wild will win wind window wine wing wink winter wipe wire wisdom wise wish wit withdraw witness wolf woman wonder wood wool word work world worry worth wrap wrist write wrong",
  // X
  "xenon xenia xeric xerox xylem xylophone xylitol xeroxes",
  // Y
  "yard yarn yawn year yearly yeast yellow yesterday yield yoga yogurt yodel yolk yonder young youthful youth yummy",
  // Z
  "zany zap zebra zeal zealous zen zenith zeppelin zero zest zesty zigzag zinc zip zipper zippy zircon zodiac zombie zone zoology zoo zoom zucchini zephyr zinnia",
];

function collectWords(groups) {
  const seen = new Set();
  const words = [];
  for (const group of groups) {
    for (const word of group.split(" ")) {
      const clean = word.trim().toLowerCase();
      if (clean.length >= 3 && clean.length <= 9 && !seen.has(clean)) {
        seen.add(clean);
        words.push(clean);
      }
    }
  }
  return words;
}

export const WORDS = collectWords(WORD_GROUPS);
export const WORD_SET = new Set(WORDS);

export function isDictionaryWord(word) {
  return WORD_SET.has(String(word || "").trim().toLowerCase());
}

export function wordsStartingWith(letter) {
  const first = String(letter || "").toLowerCase();
  return WORDS.filter((word) => word.startsWith(first));
}

// Friendly opening prompts: their last letters open many continuations.
export const START_WORDS = [
  "apple", "tiger", "river", "banana", "ocean", "lemon", "garden", "window",
  "silver", "planet", "orange", "monkey", "castle", "dragon", "forest",
  "harbor", "island", "kitten", "lantern", "mirror", "nectar", "pirate",
  "rocket", "sunset", "turtle", "velvet", "winter", "yellow", "zebra",
];

export function pickStartWord(randomValue) {
  const index = Math.floor(Math.abs(randomValue) * START_WORDS.length) % START_WORDS.length;
  return START_WORDS[index];
}
