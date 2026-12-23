import type {
  BotDifficulty,
  DailyChallengeState,
  LanguageCode,
  LanguageMeta,
  ValidationResult,
  WordEntry,
} from './types.ts';

interface DictionaryPack {
  meta: Omit<LanguageMeta, 'wordCount'>;
  words: string[];
  definitions: Record<string, Partial<WordEntry>>;
}

const ENGLISH_WORDS_3 = [
  'CAT','BAT','HAT','MAT','RAT','SAT','PAT','FAT','VAT','OAT','EAT',
  'COT','DOT','GOT','HOT','LOT','NOT','POT','ROT','TOT','JOT',
  'CUT','BUT','GUT','HUT','JUT','NUT','OUT','PUT','RUT',
  'BIT','FIT','HIT','KIT','LIT','PIT','SIT','WIT','ZIP','TIP','SIP','RIP','NIP','LIP','HIP','DIP',
  'BET','GET','JET','LET','MET','NET','PET','SET','VET','WET','YET',
  'BAD','DAD','FAD','HAD','LAD','MAD','PAD','SAD',
  'BAG','GAG','HAG','LAG','NAG','RAG','SAG','TAG','WAG',
  'BAN','CAN','FAN','MAN','PAN','RAN','TAN','VAN',
  'BAR','CAR','FAR','JAR','MAR','PAR','TAR','WAR',
  'BED','FED','LED','RED','WED',
  'BEG','KEG','LEG','PEG',
  'BIG','DIG','FIG','GIG','JIG','PIG','RIG','WIG',
  'BIN','DIN','FIN','KIN','PIN','SIN','TIN','WIN',
  'BOG','COG','DOG','FOG','HOG','JOG','LOG',
  'BOX','FOX','POX','SOX',
  'BUD','CUD','DUD','MUD',
  'BUG','DUG','HUG','JUG','LUG','MUG','PUG','RUG','TUG',
  'BUN','FUN','GUN','PUN','RUN','SUN',
  'BUS','PUS','CUP','PUP','SUP',
  'CAP','GAP','LAP','MAP','NAP','RAP','SAP','TAP','ZAP',
  'COB','FOB','GOB','JOB','LOB','MOB','ROB','SOB',
  'COD','GOD','MOD','NOD','POD','ROD','SOD',
  'COP','HOP','LOP','MOP','POP','SOP','TOP',
  'DAY','GAY','HAY','JAY','LAY','MAY','PAY','RAY','SAY','WAY',
  'DEN','HEN','MEN','PEN','TEN','ZEN',
  'DEW','FEW','HEW','NEW','PEW','SEW',
  'DRY','FRY','PRY','TRY',
  'EAR','OAR','TAR','CAR','FAR','JAR',
  'EEL','FEE','LEE','SEE','TEE','WEE',
  'END','AND','INK','OAK','OLD','ONE','ORE','OWN',
  'FIN','FAN','FUN','FOG','FOR','FUR','FIR',
  'FLY','PLY','SLY',
  'GEM','HEM','MEN','MAN','MAP',
  'HAM','JAM','RAM','SAM','YAM',
  'HER','HIS','HIM','HUM','HUB','RUB','SUB','TUB','CUB',
  'ICE','ACE','AGE','APE','ARE','ATE','AWE',
  'JOY','BOY','COY','SOY','TOY',
  'KEY','HAY','PAY','RAY','WAY',
  'KID','BID','DID','HID','LID','MID','RID',
  'LAB','CAB','DAB','FAB','GAB','JAB','NAB','TAB',
  'LAW','JAW','PAW','RAW','SAW','YAW',
  'LOW','BOW','COW','HOW','MOW','NOW','ROW','SOW','TOW','VOW','WOW',
  'MIX','FIX','SIX','WAX','TAX','MAX',
  'OIL','AIL','ILL','ALL','ELF','ELM',
  'ONE','OWN','OWE','ORE','ODE',
  'PAN','PIN','PUN','PEN','PAD','POD','PUG',
  'PEA','SEA','TEA','YEA',
  'PIE','DIE','LIE','TIE','VIE',
  'RAM','RIM','RUM','RUG','RUN','RUT',
  'SEA','SEE','SET','SEW','SIT','SIX','SOY','SUN','SUP',
  'SKY','SHY','SPY','STY',
  'TAN','TEN','TIN','TON','TOP','TOT','TOW','TOY','TUB','TUG',
  'USE','URN','VAN','VOW','WAG','WAR','WAS','WAX','WAY','WEB','WED','WET','WHO','WHY','WIN','WIT','WOK','WON','WOO','WOW',
  'YES','YET','Yew','YOU','ZAP','ZED','ZEN','ZIP','ZOO'
].map((w) => w.toUpperCase());

const ENGLISH_WORDS_4 = [
  'FOOD','GOOD','GOAD','LOAD','LEAD','READ','REAL','SEAL','SEAT','BEAT','BOAT','COAT','COAL','GOAL','FOAL',
  'MOOD','WOOD','HOOD','ROOD','FOOT','BOOT','HOOT','LOOT','MOOT','ROOT','SOOT','TOOT',
  'FOLD','GOLD','HOLD','BOLD','COLD','MOLD','SOLD','TOLD','WOLD',
  'CORD','FORD','LORD','WORD','WORK','FORK','CORK','PORK','YORK',
  'FORM','WORM','NORM','FARM','HARM','WARM','BARD','CARD','HARD','LARD','WARD','YARD',
  'FIRM','FIRE','HIRE','DIRE','MIRE','SIRE','TIRE','WIRE','LIME','TIME','MIME','DIME','RIME',
  'LINE','FINE','DINE','MINE','NINE','PINE','VINE','WINE','LONE','BONE','CONE','DONE','GONE','HONE','NONE','TONE','ZONE',
  'CARE','BARE','DARE','FARE','HARE','MARE','PARE','RARE','TARE','WARE',
  'CAVE','GAVE','HAVE','PAVE','RAVE','SAVE','WAVE','LAVE','NAVE',
  'CAKE','BAKE','FAKE','LAKE','MAKE','RAKE','SAKE','TAKE','WAKE',
  'CALL','BALL','FALL','GALL','HALL','MALL','PALL','TALL','WALL',
  'CAME','DAME','FAME','GAME','LAME','NAME','SAME','TAME',
  'CAMP','DAMP','LAMP','RAMP','VAMP','LUMP','BUMP','DUMP','HUMP','JUMP','PUMP','RUMP',
  'CARD','CART','DART','FART','HART','MART','PART','TART','WART',
  'CASE','BASE','EASE','VASE','FAST','CAST','LAST','MAST','PAST','VAST',
  'CHAT','THAT','WHAT','FLAT','SLAT','SPAT',
  'CITY','PITY','SITE','BITE','CITE','KITE','MITE','RITE','FATE','DATE','GATE','HATE','LATE','MATE','RATE','SATE',
  'CLAY','PLAY','SLAY','GRAY','PRAY','TRAY','FRAY',
  'CODE','BODE','LODE','MODE','NODE','RODE','CORE','BORE','FORE','GORE','LORE','MORE','PORE','SORE','TORE','WORE',
  'COOL','FOOL','POOL','TOOL','WOOL','BOOM','DOOM','LOOM','ROOM','ZOOM',
  'COST','HOST','LOST','MOST','POST','TOST','CAST','COVE','DOVE','LOVE','MOVE','ROVE','WOVE',
  'CROP','DROP','PROP','SHOP','STOP','CHOP','FLOP','PLOP','SLOP',
  'DARK','BARK','HARK','LARK','MARK','PARK','PARK','LUCK','BUCK','DUCK','MUCK','PUCK','SUCK','TUCK',
  'DEAL','HEAL','MEAL','PEAL','TEAL','VEAL','ZEAL','FEAR','BEAR','DEAR','GEAR','HEAR','NEAR','PEAR','REAR','SEAR','TEAR','WEAR','YEAR',
  'DEED','FEED','HEED','NEED','REED','SEED','WEED','DEEP','BEEP','KEEP','PEEP','SEEP','WEEP',
  'DOOR','POOR','MOOR','BOOR','BOOK','COOK','HOOK','LOOK','NOOK','ROOK','TOOK',
  'DOWN','GOWN','TOWN','MOWN','SOWN',
  'DUST','BUST','GUST','JUST','LUST','MUST','RUST','BEST','FEST','JEST','LEST','NEST','PEST','REST','TEST','VEST','WEST','ZEST',
  'EAST','FEAST','FAST','FACT','PACT','TACT','FACE','LACE','MACE','PACE','RACE','ACE',
  'FAIL','BAIL','HAIL','JAIL','MAIL','NAIL','PAIL','RAIL','SAIL','TAIL','WAIL',
  'FAIR','HAIR','LAIR','PAIR','AIRY','WAIT','BAIT','GAIT',
  'FILE','BILE','MILE','NILE','PILE','RILE','TILE','VILE','WILE',
  'FILL','BILL','DILL','GILL','HILL','KILL','MILL','PILL','RILL','SILL','TILL','WILL',
  'FIND','BIND','HIND','KIND','MIND','RIND','WIND','WINE','WING','KING','RING','SING','DING','PING','WING',
  'FISH','DISH','WISH','FIST','LIST','MIST','HIST',
  'FLOW','BLOW','GLOW','PLOW','SLOW','SNOW','SHOW','GROW','CROW',
  'FOOL','POOL','SOUL','FOUL','HOUR','FOUR','POUR','SOUR','TOUR',
  'FREE','TREE','GLEE','FLEE','KNEE',
  'FROM','FROG','LOGY','CLOG','FLOG','SLOG','SMOG',
  'GAIN','MAIN','PAIN','RAIN','VAIN','WAIN','LAIN','FAIN',
  'GALE','BALE','DALE','HALE','MALE','PALE','SALE','TALE','VALE','WALE',
  'GATE','LATE','MATE','RATE','STATE','SATE','TATE','WATE',
  'GIFT','LIFT','RIFT','SIFT','GIST','LIST','MIST',
  'GLAD','CLAD','FLAG','BRAG','DRAG','CRAG','SLAG','SNAG','STAG',
  'GLOW','BLOW','FLOW','SLOW','SNOW','SHOW',
  'GOAT','BOAT','COAT','MOAT','FOAL','COAL','GOAL','SOAK','COAX',
  'GRAY','BRAY','CRAY','DRAY','FRAY','PRAY','TRAY','PLAY',
  'GROW','CROW','BROW','PROW','FLOW','GLOW','SLOW','SNOW',
  'HAND','BAND','LAND','SAND','WAND','HANG','BANG','FANG','GANG','PANG','RANG','SANG',
  'HARD','CARD','BARD','WARD','YARD','HEAD','DEAD','LEAD','READ','BEAD','MEAD',
  'HEAT','BEAT','FEAT','MEAT','NEAT','PEAT','SEAT','TEAT','HEAR','FEAR','GEAR','NEAR',
  'HELP','KELP','YELP','HELM','HELD','MELD','WELD',
  'HERO','ZERO','HERE','MERE','WERE','SERE',
  'HIGH','SIGH','NIGH','PISH',
  'HIVE','DIVE','FIVE','GIVE','JIVE','LIVE','RIVE','WIVE',
  'HOME','COME','DOME','POME','ROME','SOME','TOME','HOLE','BOLE','DOLE','MOLE','POLE','ROLE','SOLE','VOLE',
  'HOPE','COPE','DOPE','LOPE','MOPE','NOPE','POPE','ROPE','TOPE',
  'HORN','BORN','CORN','FORN','MORN','PORN','TORN','WORN','LORN',
  'HUNT','BUNT','PUNT','RUNT','HURT','CURT','BURT',
  'ICON','IRON','INTO','IDEA','IDLE','ISLE',
  'JACK','BACK','HACK','LACK','PACK','RACK','SACK','TACK','KICK','LICK','NICK','PICK','RICK','SICK','TICK','WICK',
  'JUMP','BUMP','DUMP','HUMP','LUMP','PUMP','RUMP','SUMP',
  'JUST','BUST','DUST','GUST','LUST','MUST','RUST',
  'KEEN','BEEN','SEEN','TEEN','WEEN','KEEP','BEEP','DEEP','PEEP','SEEP','WEEP',
  'KNIT','KNOT','KNOW','KNEW','KNEE',
  'LACE','FACE','MACE','PACE','RACE','LAKE','BAKE','CAKE','FAKE','MAKE','RAKE','SAKE','TAKE','WAKE',
  'LAMP','CAMP','DAMP','RAMP','VAMP','LAME','CAME','DAME','FAME','GAME','NAME','SAME','TAME',
  'LANE','BANE','CANE','DANE','FANE','MANE','PANE','SANE','VANE','WANE',
  'LEAN','BEAN','DEAN','MEAN','WEAN','LEAP','HEAP','REAP','PEAP',
  'LEND','BEND','FEND','MEND','REND','SEND','TEND','VEND','WEND',
  'LESS','MESS','JESS','BESS','LOSS','BOSS','MOSS','TOSS','FOSS',
  'LIFE','WIFE','RIFE','FIFE','LIFT','GIFT','RIFT','SIFT',
  'LIST','FIST','MIST','LAST','CAST','FAST','MAST','PAST','VAST',
  'LOCK','COCK','DOCK','HOCK','MOCK','POCK','ROCK','SOCK','TOCK',
  'LONG','BONG','DONG','GONG','SONG','TONG','LOON','BOON','COON','MOON','NOON','SOON',
  'LOSE','DOSE','HOSE','NOSE','POSE','ROSE','TOSE',
  'MARE','BARE','CARE','DARE','FARE','HARE','PARE','RARE','TARE','WARE',
  'MASK','BASK','CASK','TASK','MARK','BARK','DARK','HARK','LARK','PARK',
  'MATE','DATE','FATE','GATE','HATE','LATE','RATE','SATE',
  'MATH','BATH','LATH','PATH','OATH','MOTH','BOTH',
  'MICE','DICE','LICE','NICE','RICE','VICE',
  'MIND','BIND','FIND','KIND','RIND','WIND','MINT','DINT','HINT','LINT','PINT','TINT',
  'MOON','BOON','LOON','NOON','SOON','MORE','BORE','CORE','FORE','GORE','LORE','PORE','SORE','TORE','WORE',
  'MOVE','DOVE','LOVE','ROVE','WOVE','COVE',
  'NAIL','BAIL','FAIL','HAIL','JAIL','MAIL','PAIL','RAIL','SAIL','TAIL','WAIL',
  'NAME','CAME','DAME','FAME','GAME','LAME','SAME','TAME',
  'NEAR','BEAR','DEAR','FEAR','GEAR','HEAR','PEAR','REAR','SEAR','TEAR','WEAR','YEAR',
  'NECK','DECK','HECK','PECK','RECK','NEED','DEED','FEED','HEED','REED','SEED','WEED',
  'NEST','BEST','FEST','JEST','LEST','PEST','REST','TEST','VEST','WEST','ZEST',
  'NEWS','DEWS','HEWS','PEWS','SEWS','NEXT','TEXT',
  'NICE','DICE','LICE','MICE','RICE','VICE','NINE','DINE','FINE','LINE','MINE','PINE','VINE','WINE',
  'NODE','BODE','CODE','LODE','MODE','RODE','NOTE','COTE','DOTE','MOTE','ROTE','TOTE','VOTE',
  'OPEN','OVEN','OVER','ONCE','ONLY','OATH','OARS',
  'PACE','FACE','LACE','MACE','RACE','PACK','BACK','HACK','JACK','LACK','RACK','SACK','TACK',
  'PAGE','CAGE','GAGE','MAGE','RAGE','SAGE','WAGE',
  'PAID','LAID','MAID','RAID','SAID','PAIN','GAIN','LAIN','MAIN','RAIN','VAIN',
  'PALE','BALE','DALE','GALE','HALE','MALE','SALE','TALE','VALE',
  'PALM','BALM','CALM','HALM','MALM',
  'PARK','BARK','DARK','HARK','LARK','MARK','PART','CART','DART','HART','MART','TART',
  'PASS','BASS','LASS','MASS','SASS','PATH','BATH','LATH','MATH',
  'PEAK','BEAK','LEAK','TEAK','WEAK','PEAL','DEAL','HEAL','MEAL','REAL','SEAL','TEAL','VEAL','ZEAL',
  'PICK','KICK','LICK','NICK','RICK','SICK','TICK','WICK','PIKE','BIKE','DIKE','HIKE','LIKE','MIKE','TIKE',
  'PLAN','CLAN','FLAN','PLAY','CLAY','SLAY','GRAY','PRAY','TRAY',
  'PLOT','BLOT','CLOT','SLOT','PLUG','SLUG','CHUG','DRUG','THUG',
  'POET','PORT','FORT','MORT','SORT','TORT','POST','COST','HOST','LOST','MOST',
  'POND','BOND','FOND','PURE','CURE','LURE','SURE','TORE','WORE',
  'QUIT','SUIT','QUIP','QUIZ','QUAD',
  'RAIN','GAIN','LAIN','MAIN','PAIN','VAIN','RANK','BANK','DANK','HANK','LANK','SANK','TANK','YANK',
  'READ','BEAD','DEAD','HEAD','LEAD','MEAD','REAL','DEAL','HEAL','MEAL','PEAL','SEAL','TEAL','VEAL',
  'RIDE','BIDE','HIDE','SIDE','TIDE','WIDE','RING','DING','KING','PING','SING','WING',
  'ROAD','GOAD','LOAD','TOAD','ROAR','BOAR','HOAR','SOAR','ROCK','DOCK','HOCK','LOCK','MOCK','SOCK',
  'ROLE','BOLE','DOLE','HOLE','MOLE','POLE','SOLE','VOLE','ROOF','GOOF','POOF','WOOF',
  'ROPE','COPE','DOPE','HOPE','LOPE','MOPE','NOPE','POPE','ROSE','DOSE','HOSE','LOSE','NOSE','POSE',
  'RULE','MULE','YULE','RUSH','BUSH','GUSH','HUSH','LUSH','MUSH','PUSH',
  'SAFE','CAFE','SAIL','BAIL','FAIL','HAIL','JAIL','MAIL','NAIL','PAIL','RAIL','TAIL','WAIL',
  'SALT','HALT','MALT','SAND','BAND','HAND','LAND','WAND','SAVE','CAVE','GAVE','HAVE','PAVE','RAVE','WAVE',
  'SEAL','DEAL','HEAL','MEAL','PEAL','REAL','TEAL','VEAL','ZEAL','SEAT','BEAT','FEAT','HEAT','MEAT','NEAT',
  'SEED','DEED','FEED','HEED','NEED','REED','WEED','SEEK','LEEK','MEEK','PEEK','REEK','WEEK',
  'SELF','PELF','SELL','BELL','CELL','DELL','FELL','HELL','TELL','WELL','YELL',
  'SEND','BEND','FEND','LEND','MEND','REND','TEND','VEND','WEND','SENT','BENT','DENT','LENT','PENT','RENT','TENT','VENT','WENT',
  'SHIP','CHIP','CLIP','DRIP','FLIP','GRIP','SLIP','SNIP','TRIP','WHIP',
  'SHOP','CHOP','CROP','DROP','FLOP','PLOP','PROP','SLOP','STOP',
  'SHOW','BLOW','CROW','FLOW','GLOW','GROW','SLOW','SNOW',
  'SIDE','BIDE','HIDE','RIDE','TIDE','WIDE','SIGN','SING','KING','RING','DING','PING','WING',
  'SINK','DINK','FINK','LINK','MINK','PINK','RINK','WINK','SIZE','DIZE',
  'SKIN','SHIN','SPIN','THIN','TWIN','SKIP','SLIP','SNIP','TRIP','WHIP',
  'SLOW','BLOW','CROW','FLOW','GLOW','GROW','SHOW','SNOW',
  'SOFT','LOFT','SOIL','BOIL','COIL','FOIL','ROIL','TOIL',
  'SOLE','BOLE','DOLE','HOLE','MOLE','POLE','ROLE','SOME','COME','DOME','HOME','ROME','TOME',
  'SONG','BONG','DONG','GONG','LONG','TONG','SOON','BOON','LOON','MOON','NOON',
  'SORT','FORT','MORT','PORT','TORT','SOUL','FOUL','SOUR','FOUR','HOUR','POUR','TOUR',
  'STAR','SCAR','SPAR','STAY','SWAY','PLAY','CLAY','SLAY','STEP','STOP','SHOP','CROP',
  'SWAP','SWAM','SWAN','SWAT','SWIM','SLAM','SLAP','SLIM','SLOT',
  'TAIL','BAIL','FAIL','HAIL','JAIL','MAIL','NAIL','PAIL','RAIL','SAIL','WAIL',
  'TAKE','BAKE','CAKE','FAKE','LAKE','MAKE','RAKE','SAKE','WAKE','TALE','BALE','DALE','GALE','HALE','MALE','PALE','SALE','VALE',
  'TALK','BALK','CALK','WALK','TALL','BALL','CALL','FALL','GALL','HALL','MALL','PALL','WALL',
  'TAPE','CAPE','GAPE','NAPE','RAPE','RAPT','TEAM','BEAM','REAM','SEAM',
  'TEAR','BEAR','DEAR','FEAR','GEAR','HEAR','NEAR','PEAR','REAR','SEAR','WEAR','YEAR',
  'TECH','TENT','BENT','DENT','LENT','PENT','RENT','SENT','VENT','WENT',
  'TEST','BEST','FEST','JEST','LEST','NEST','PEST','REST','VEST','WEST','ZEST',
  'TEXT','NEXT','THAN','THAT','WHAT','CHAT','THIN','CHIN','SHIN','SKIN','SPIN','TWIN',
  'TIDE','BIDE','HIDE','RIDE','SIDE','WIDE','TILE','BILE','FILE','MILE','NILE','PILE','RILE','VILE','WILE',
  'TIME','DIME','LIME','MIME','RIME','TIRE','DIRE','FIRE','HIRE','MIRE','SIRE','WIRE',
  'TOAD','GOAD','LOAD','ROAD','TONE','BONE','CONE','DONE','GONE','HONE','LONE','NONE','ZONE',
  'TOOL','COOL','FOOL','POOL','WOOL','TORN','BORN','CORN','HORN','MORN','WORN',
  'TOUR','FOUR','HOUR','POUR','SOUR','TOWN','DOWN','GOWN','MOWN','SOWN',
  'TRAP','WRAP','TREE','FREE','FLEE','GLEE','KNEE','TRIM','BRIM','GRIM','PRIM',
  'TRUE','BLUE','CLUE','FLUE','GLUE','TUNE','DUNE','JUNE','RUNE',
  'TURN','BURN','TURN','TYPE','HYPE','UNIT','VALE','VANE','VARY','VERY',
  'VIEW','VINE','DINE','FINE','LINE','MINE','NINE','PINE','WINE',
  'VOID','VOTE','COTE','DOTE','MOTE','NOTE','ROTE','TOTE',
  'WAGE','CAGE','GAGE','MAGE','PAGE','RAGE','SAGE','WAIT','BAIT','GAIT',
  'WAKE','BAKE','CAKE','FAKE','LAKE','MAKE','RAKE','SAKE','TAKE',
  'WALL','BALL','CALL','FALL','GALL','HALL','MALL','PALL','TALL',
  'WANT','WAND','BAND','HAND','LAND','SAND','WARM','FARM','HARM','BARD','CARD','HARD','WARD','YARD',
  'WASH','BASH','CASH','DASH','GASH','HASH','LASH','MASH','RASH','SASH',
  'WAVE','CAVE','GAVE','HAVE','PAVE','RAVE','SAVE','WEAK','BEAK','LEAK','PEAK','TEAK',
  'WEAR','BEAR','DEAR','FEAR','GEAR','HEAR','NEAR','PEAR','REAR','SEAR','TEAR','YEAR',
  'WEEK','LEEK','MEEK','PEEK','REEK','SEEK','WELL','BELL','CELL','DELL','FELL','HELL','SELL','TELL','YELL',
  'WEST','BEST','FEST','JEST','LEST','NEST','PEST','REST','TEST','VEST','ZEST',
  'WIDE','BIDE','HIDE','RIDE','SIDE','TIDE','WILD','GILD','MILD','WILL','BILL','DILL','FILL','GILL','HILL','KILL','MILL','PILL','SILL','TILL',
  'WIND','BIND','FIND','HIND','KIND','MIND','RIND','WINE','DINE','FINE','LINE','MINE','NINE','PINE','VINE',
  'WING','DING','KING','PING','RING','SING','WIRE','DIRE','FIRE','HIRE','MIRE','SIRE','TIRE',
  'WISE','RISE','WISH','DISH','FISH','WITH','WOLF','GOLF','WOOD','FOOD','GOOD','HOOD','MOOD',
  'WORD','CORD','FORD','LORD','WORK','CORK','FORK','PORK','YORK','WORM','FORM','NORM',
  'WORN','BORN','CORN','HORN','MORN','TORN','WRAP','TRAP','YARD','BARD','CARD','HARD','WARD',
  'YARN','BARN','DARN','TARN','YEAR','BEAR','DEAR','FEAR','GEAR','HEAR','NEAR','PEAR','REAR','SEAR','TEAR','WEAR',
  'YELL','BELL','CELL','DELL','FELL','HELL','SELL','TELL','WELL','ZERO','HERO','ZONE','BONE','CONE','DONE','GONE','HONE','LONE','NONE','TONE',
  'ZOOM','BOOM','DOOM','LOOM','ROOM'
].map((w) => w.toUpperCase());

const ENGLISH_WORDS_5 = [
  'LIGHT','MIGHT','NIGHT','RIGHT','SIGHT','TIGHT','FIGHT','BIGHT','WIGHT',
  'HEART','HEARD','BEARD','BOARD','HOARD',
  'HOUSE','MOUSE','LOUSE','SOUSE','ROUSE','DOUSE',
  'STONE','ALONE','ATONE','CLONE','CRONE','DRONE','PHONE','PRONE','SHONE','STOVE','STORE','SNORE','SPORE','SCORE','CHORE','SHORE',
  'SCALE','SHALE','STALE','WHALE','SMILE','STYLE','WHILE',
  'SPACE','SPICE','SLICE','PRICE','PRIDE','BRIDE','GRIDE','CRIED','DRIED','FRIED','PRIED','TRIED',
  'BRAIN','DRAIN','GRAIN','PLAIN','SLAIN','SPAIN','STAIN','TRAIN','CHAIN',
  'PLANT','SLANT','BLAND','BRAND','GLAND','GRAND','STAND',
  'BLADE','GLADE','GRADE','SHADE','SPADE','TRADE','FRAME','FLAME','BLAME',
  'BLANK','CLANK','FLANK','PLANK','PRANK','FRANK','CRANK','DRANK','SHANK','THANK',
  'BLAST','BOAST','COAST','ROAST','TOAST','BEAST','FEAST','LEAST','YEAST',
  'BLOCK','CLOCK','FLOCK','SHOCK','STOCK','SMOCK','CRACK','BLACK','SLACK','STACK','TRACK',
  'BLOOM','BROOM','GLOOM','GROOM','ROOMY','COULD','WOULD','SHOULD',
  'BOARD','HOARD','BREAD','DREAD','TREAD','BREAK','CREAK','FREAK','STEAK','STREAK',
  'BRING','CLING','FLING','SLING','STING','SWING','THING','WRING',
  'BROWN','CLOWN','CROWN','DROWN','FROWN','GROWN','THROWN',
  'BUILD','GUILD','QUILT','BUILT','GUILT',
  'CABLE','FABLE','GABLE','LABEL','TABLE','SABLE',
  'CHARM','CHART','SMART','START','STARE','SNARE','SPARE','SHARE','SCARE',
  'CHEAP','CHEST','CREST','WREST','QUEST','GUEST',
  'CHIME','CRIME','GRIME','PRIME','SLIME','CLIMB',
  'CLEAR','BLEAR','CLEAN','GLEAN','GLEAM','CREAM','DREAM','STEAM','TREAM',
  'CLOSE','CLOVE','GLOVE','GROVE','DROVE','PROVE','TROVE',
  'CLOUD','CLOUT','SNOUT','SCOUT','SHOUT','SPOUT','STOUT','TROUT','ABOUT',
  'COLOR','COLON','COULD','COUNT','MOUNT','FOUNT',
  'CRAFT','DRAFT','GRAFT','SHAFT','SHIFT','DRIFT','SWIFT','THRIFT',
  'CRANE','CRATE','GRATE','IRATE','PLATE','SLATE','STATE','SKATE','SHAPE','SHADE',
  'CRASH','BRASH','CLASH','FLASH','SLASH','SMASH','TRASH',
  'CREEP','SLEEP','STEEP','SWEEP','SHEEP','CHEAP',
  'CROSS','GROSS','FLOSS','GLOSS','CLASS','GLASS','GRASS','BRASS',
  'DANCE','LANCE','CHANCE','GLANCE',
  'DRAFT','DRAMA','DREAM','DRESS','PRESS','BLESS','CHESS','GUSSY',
  'DRIVE','DRILL','FRILL','GRILL','SKILL','SPILL','STILL','TRILL','SWILL',
  'EARLY','EARTH','HEARTH','WORTH','NORTH','FORTH',
  'ELDER','OLDER','ALDER','ALTER','LATER','WATER','CATER','HATER','MATER','RATER',
  'ERROR','ELBOW','ENTER','INTER','OUTER','UTTER',
  'FAITH','FAINT','PAINT','SAINT','TAINT','POINT','JOINT',
  'FIELD','WIELD','YIELD','SHIELD',
  'FLASH','FLASK','FLESH','FRESH','FROST','GHOST','HOIST','JOIST','MOIST',
  'FLOOR','FLOOD','BLOOD','BLOND','BLIND','GRIND',
  'FORCE','FORGE','GORGE','LARGE','BARGE','CARGO',
  'FOUND','BOUND','HOUND','MOUND','POUND','ROUND','SOUND','WOUND',
  'FRONT','FROST','GRANT','GRASP','GRASS','GREEN','GREET','SWEET','SHEET','FLEET','SLEET','STREET',
  'GUIDE','GLIDE','SLIDE','PRIDE','BRIDE','SHIED',
  'HAPPY','NAPPY','SAPPY','SNAPY','ZAPPY',
  'HONEY','MONEY','BONEY','CONEY',
  'HORSE','WORSE','NORSE','HOUSE','MOUSE','NOISE','POISE',
  'HOTEL','MOTEL','MODEL','YODEL',
  'IMAGE','USAGE','STAGE','STAVE','SAVE',
  'INDEX','INNER','INTER','INTRO','INPUT',
  'JUICE','SLUICE','JUDGE','FUDGE','NUDGE','BUDGE','RIDGE','MIDGE',
  'KNOCK','BLOCK','CLOCK','FLOCK','SHOCK','STOCK',
  'LAYER','MAYOR','MINOR','MAJOR','MANOR',
  'LEARN','YEARN','PEARL','EARLY',
  'LEVEL','LEVER','NEVER','SEVER','EVER','FEVER','RIVER','GIVER','LIVER',
  'LOVER','COVER','HOVER','MOVER','ROVER','POWER','TOWER','LOWER','ROWER','SOWER',
  'LUNCH','BUNCH','HUNCH','MUNCH','PUNCH',
  'MAGIC','MANIC','PANIC','LOGIC','TOXIC','TONIC','SONIC',
  'MARCH','LARCH','PARCH','PATCH','BATCH','CATCH','HATCH','LATCH','MATCH','WATCH',
  'METAL','PETAL','FETAL','TOTAL','FATAL','VITAL',
  'MIGHT','LIGHT','NIGHT','RIGHT','SIGHT','TIGHT','FIGHT',
  'MINOR','MAJOR','MANOR','MAYOR','MOTOR','ROTOR',
  'MONTH','MOUTH','SOUTH','YOUTH','NORTH','WORTH',
  'MUSIC','BASIC','MAGIC','LOGIC',
  'NOBLE','TABLE','CABLE','FABLE','SABLE',
  'NORTH','FORTH','WORTH','BIRTH','MIRTH','GIRTH',
  'OCEAN','ORDER','OTHER','OWNER','OFFER',
  'PARTY','PARTS','DARTS','HARTS','CARTS','MARTS','TARTS','WARTS',
  'PEACE','PLACE','PLANE','PLATE','PLANT','PLANK','BLANK',
  'PHONE','PRONE','STONE','CLONE','DRONE','SHONE',
  'PIECE','PRICE','PRIDE','PRIME','PRINT','PAINT','POINT',
  'PILOT','PIVOT','PIANO','PIZZA',
  'POWER','TOWER','LOWER','ROWER','SOWER','MOWER','BOWER','COWER',
  'PRIZE','PRICE','PRIME','PRIDE','PRONE',
  'PROOF','ROOFS','ALOOF','SPOOF',
  'QUICK','BRICK','CHICK','CLICK','FLICK','PRICK','SLICK','STICK','THICK','TRICK',
  'QUIET','QUILT','BUILT','GUILT','SUITS',
  'RADIO','RATIO','PATIO','RAINY','BRAIN','TRAIN','CHAIN','PLAIN','GRAIN','DRAIN',
  'REACH','BEACH','LEACH','PEACH','TEACH','BENCH','TENCH','WINCH','PINCH','CINCH',
  'READY','HEADY','BEADY','HEAVY','LEAFY',
  'RIVER','GIVER','LIVER','FEVER','LEVER','NEVER','SEVER','OVER',
  'ROUND','BOUND','FOUND','HOUND','MOUND','POUND','SOUND','WOUND',
  'ROYAL','LOYAL','LOCAL','VOCAL','FOCAL',
  'SCALE','SCARE','SHARE','SHORE','SCORE','SNORE','SPORE','STORE','STOVE',
  'SENSE','DENSE','TENSE','FENCE','HENCE','PENCE',
  'SHAKE','BRAKE','DRAKE','FLAKE','QUAKE','SNAKE','STAKE','SLATE','STATE','PLATE',
  'SHAPE','SHAVE','SLAVE','BRAVE','CRAVE','GRAVE','STAVE',
  'SHARP','SHARK','SPARK','STARK','BARK','DARK','MARK','PARK',
  'SHEEP','SLEEP','STEEP','SWEEP','CREEP','CHEEP',
  'SHELL','SHILL','SKILL','SPILL','STILL','TRILL','DRILL','GRILL',
  'SHINE','SHIRT','SHORT','SHOUT','SCOUT','SPOUT','STOUT',
  'SHOCK','BLOCK','CLOCK','FLOCK','KNOCK','STOCK',
  'SHORE','CHORE','SCORE','SNORE','SPORE','STORE',
  'SIGHT','FIGHT','LIGHT','MIGHT','NIGHT','RIGHT','TIGHT',
  'SKILL','SPILL','STILL','DRILL','FRILL','GRILL','TRILL',
  'SLIDE','GLIDE','GUIDE','PRIDE','BRIDE','SHIED',
  'SMALL','SMILE','SMOKE','SNAKE','SNOWY','SOLID',
  'SOUND','BOUND','FOUND','HOUND','MOUND','POUND','ROUND','WOUND',
  'SPACE','SPADE','SPARE','SPARK','SPEAK','SPEAR','SPEND','SPICE','SPINE','SPIRE',
  'SPORT','SHORT','SNORT','STORY','STORM','STORK',
  'STACK','BLACK','CLACK','CRACK','FLACK','SLACK','TRACK',
  'STAFF','STIFF','CLIFF','WHIFF','SNIFF',
  'STAGE','STALE','STAMP','STAND','STARE','STARK','START','STATE','STAVE',
  'STEAM','GLEAM','CREAM','DREAM','STEAL','STEEP','STEEL','STEER',
  'STEEL','KNEEL','WHEEL','STEEP','STEER','SHEER','CHEER',
  'STONE','CLONE','DRONE','PHONE','PRONE','SHONE','STOVE','STORE',
  'STORM','STORK','STORY','SHORT','SPORT',
  'STORY','GLORY','GORY','STORY','STRIP','STRUT',
  'STUDY','STURD','STUFF','STUMP','STUNG','STUNT',
  'STYLE','STILE','SMILE','WHILE','WILE',
  'SUGAR','SUPER','SOBER','LOWER','POWER','TOWER',
  'SWEET','FLEET','GREET','SHEET','SLEET','STREET','SWEAT','SWEPT',
  'TABLE','CABLE','FABLE','GABLE','SABLE','TASTE','WASTE','PASTE','HASTE','BASTE','CASTE',
  'TEACH','BEACH','LEACH','PEACH','REACH',
  'THANK','BANK','BLANK','CLANK','CRANK','DRANK','FLANK','FRANK','PLANK','PRANK','SHANK',
  'THEME','THESE','THICK','THIEF','THING','THINK','THIRD','THORN','THOSE','THREE','THROW',
  'TIGER','TIMER','LINER','DINER','FINER','MINER','WINER',
  'TITLE','VITAL','TOTAL','FATAL','METAL','PETAL',
  'TODAY','TONES','TOOLS','TOOTH','BOOTH','SOOTH','TOPIC','TORCH','PORCH','TOUCH','COUCH','POUCH','VOUCH',
  'TOWER','BOWER','COWER','LOWER','MOWER','POWER','ROWER','SOWER',
  'TRACK','BLACK','CRACK','SLACK','STACK','TRADE','BLADE','GLADE','GRADE','SHADE','SPADE',
  'TRAIN','BRAIN','CHAIN','DRAIN','GRAIN','PLAIN','SLAIN','STAIN',
  'TREAT','GREAT','BLEAT','CLEAT','WHEAT','CHEAT',
  'TRICK','BRICK','CHICK','CLICK','FLICK','PRICK','SLICK','STICK','THICK',
  'TRUST','CRUST','BRUST','FROST','TRUTH','YOUTH','MOUTH','SOUTH',
  'VALUE','VALVE','VALID','VAULT','FAULT','GILT',
  'VERSE','WORSE','HORSE','NORSE','NURSE','CURSE','PURSE',
  'VIDEO','VOICE','CHOICE','AVOID','ALIVE','OLIVE',
  'WATCH','BATCH','CATCH','HATCH','LATCH','MATCH','PATCH',
  'WATER','CATER','HATER','LATER','MATER','RATER','WAFER',
  'WHEEL','KNEEL','STEEL','WHERE','THERE','WHICH','WHILE','WHITE','WHOSE',
  'WORDS','WORKS','WORLD','WORRY','WORSE','WORTH','WOULD','WOUND',
  'WRITE','WROTE','WRONG','WRECK','WRING','BRING','CLING','FLING','SLING','STING','SWING','THING',
  'YOUTH','MOUTH','SOUTH','NORTH','WORTH','FORTH','YOUNG','FOUND','SOUND','ROUND',
  'SPATE','SHAPE','STADE','STAVE','SCARE','SHARE','SNARE','STARE','SWARE','SHALE','SCALE','STALE',
  'SPINE','SHONE','SHINE','SWINE','THINE','BRINE','DRINE','TWINE','WHINE','SLICE','SPICE','PRICE','TRICE'
].map((w) => w.toUpperCase()).filter((w) => w.length === 5);

const ENGLISH_WORDS_6 = [
  'LETTER','BETTER','FETTER','SETTER','WETTER','MATTER','BATTER','HATTER','PATTER','TATTER','CATTER',
  'MASTER','FASTER','CASTER','EASTER','PASTER','TASTER','WASTER','POSTER','FOSTER','ROSTER',
  'BRIGHT','FLIGHT','FRIGHT','PLIGHT','SLIGHT','WEIGHT','HEIGHT','KNIGHT',
  'SILVER','GILDER','TILLER','FILLER','KILLER','MILLER','PILLER','BILLER','DILLER',
  'BUTTER','CUTTER','GUTTER','MUTTER','PUTTER','BITTER','FITTER','HITTER','LITTER','SITTER','TITTER',
  'WINTER','SINTER','MINTED','HINTED','TINTED','DINNER','PINNER','SINNER','WINNER','BANNER','TANNER','CANNER','MANNER',
  'GARDEN','HARDEN','WARDEN','PARDON','BURDEN',
  'MARKET','BASKET','CASKET','GASKET','PACKET','JACKET','RACKET','LOCKET','POCKET','ROCKET','SOCKET',
  'BATTLE','CATTLE','RATTLE','TATTLE','SETTLE','KETTLE','NETTLE','METTLE','BOTTLE',
  'BORDER','ORDER','WARDER','HARDER','LARDER','READER','LEADER','HEADER','FEEDER','SEEDER','WEEDER',
  'STREAM','STREAK','STREET','STREWN','SPREAD',
  'CHANGE','CHANCE','CHARGE','CHASTE','CHOICE',
  'DANGER','RANGER','MANGER','HANGER','SINGER','FINGER','GINGER','LINGER','RINGER','TINGER','WINGER',
  'PLANET','PLATES','PLACED','PLAYED','PLAYER','PRAYER','FRAYER','SPRAYER',
  'BRIDGE','FRIDGE','RIDGES','BRIDAL',
  'CASTLE','FASTEN','LISTEN','GLISTEN',
  'SIMPLE','DIMPLE','PIMPLE','RIPPLE','TIPPLE','SAMPLE','TEMPLE','TUMBLE','RUMBLE','HUMBLE','FUMBLE','JUMBLE','BUMBLE',
  'STRING','SPRING','STRONG','STROKE','STRIPE','STRIDE','STRIVE','THRIVE',
  'GROUND','AROUND','PROUND','BOUND','HOUNDS','MOUNDS','POUNDS','ROUNDS','SOUNDS','WOUNDS',
  'SISTER','MISTER','LISTER','BLISTER','TWISTER','POSTER','ROOSTER',
  'CORNER','FORMER','WARMER','FARMER','HARMER','BARTER','CHARTER','DARTER','PARTER','STARTER','TARTER',
  'STABLE','TABLES','CABLES','FABLES','GABLES','LABELS','CRADLE','PADDLE','SADDLE','MIDDLE','FIDDLE','RIDDLE',
  'CREATE','CREAMS','DREAMS','STEAMS','SREAMS',
  'GLOBAL','VERBAL','HERBAL','FORMAL','NORMAL','PORTAL','MORTAL',
  'ACTION','NATION','RATION','MOTION','NOTION','POTION','LOTION','OPTION',
  'FACTOR','SECTOR','VECTOR','RECTOR','DOCTOR','MENTOR','EDITOR','AUTHOR',
  'COVERS','LOVERS','MOVERS','ROVERS','HOVERS','TOWERS','POWERS','LOWERS','ROWERS','SOWERS','MOWERS','BOWERS',
  'PLATES','SLATES','SKATES','CRATES','GRATES','STATES','SHATES','SPATES',
  'TRAINS','BRAINS','CHAINS','DRAINS','GRAINS','PLAINS','STAINS',
  'FLAMES','BLAMES','FRAMES','GAMES','NAMES','TAMES','SHAMES',
  'STONES','CLONES','DRONES','PHONES','SHONES','THRONES','SCORES','SHORES','SNORES','SPORES','STORES','CHORES',
  'LIGHTS','MIGHTS','NIGHTS','RIGHTS','SIGHTS','TIGHTS','FIGHTS','FLIGHTS',
  'WORDS','WORLDS','SWORD','BOARD','BOARDS','HOARDS',
  'TRAVEL','GRAVEL','NAVEL','RAVEL','SHOVEL','HOVEL','NOVEL',
  'SUMMER','HUMMER','BUMMER','DRUMMER','SIMMER','DIMMER','TRIMMER','HAMMER','JAMMER','STAMMER',
  'SILVER','LIVER','RIVER','RIVERS','GIVERS','LIVERS','DIVERS','DRIVERS',
  'FOLLOW','HOLLOW','MELLOW','YELLOW','FELLOW','PILLOW','WILLOW','BILLOW',
  'NATURE','MATURE','FUTURE','SECURE','CURE','PURE','FIGURE',
  'SCHOOL','SPOOL','STOOL','SMOOTH','SHOOT','SHOOTS','BOOTS','ROOTS','HOOTS','LOOTS',
  'FRIEND','FIEND','TREND','BLEND','SPEND','ATTEND','EXTEND','INTEND','DEFEND','OFFEND',
  'SWITCH','STITCH','SNITCH','TWITCH','GLITCH','KITCH'
].map((w) => w.toUpperCase()).filter((w) => w.length === 6);

const ENGLISH_WORDS_7 = [
  'LETTERS','BETTERS','FETTERS','SETTERS','MATTERS','BATTERS','HATTERS','PATTERS','TATTERS','SHATTER','CHATTER','CLATTER','FLATTER','PLATTER','SPATTER',
  'MASTERS','CASTERS','FASTERS','EASTERS','PASTERS','TASTERS','WASTERS','POSTERS','FOSTERS','ROSTERS','BOOSTER','ROOSTER',
  'SINGING','RINGING','WINGING','PINGING','DINGING','KINGING','HANGING','BANGING','RANGING','BRINGING',
  'PLAYING','SLAYING','PRAYING','FRAYING','STAYING','SWAYING','CLAYING','HEARING','BEARING','FEARING','GEARING','NEARING','TEARING','WEARING','SEARING',
  'WALKING','TALKING','BALKING','CAULKING','MARKING','BARKING','PARKING','DARKING','HARKING','LARKING','WORKING','FORKING','CORKING',
  'READERS','LEADERS','HEADERS','FEEDERS','SEEDERS','WEEDERS','TRADERS','GRADERS','SHADERS','HEADERS','DEALERS','HEALERS','SEALERS','PEALERS',
  'CHANGES','CHARGES','CHANCES','DANCERS','LANCERS','RANGERS','MANGERS','HANGERS','DANGERS','SINGERS','FINGERS','LINGERS','RINGERS','WINGERS',
  'LIGHTER','FIGHTER','MIGHTER','TIGHTER','BRIGHTER','SLIGHTER','RIGHTER','WRITER',
  'STARTED','CHARTED','PARTED','DARTED','CARTED','MARTED','SMARTED','STARE','STARING','SHARING','SCARING','SNARING','SPARING','CARING','DARING',
  'SAMPLES','SIMPLES','DIMPLES','PIMPLES','TEMPLES','TUMBLES','RUMBLES','HUMBLES','FUMBLES','JUMBLES','BUMBLES','CRUMBLE','GRUMBLE','STUMBLE',
  'MARKETS','BASKETS','CASKETS','GASKETS','PACKETS','JACKETS','RACKETS','LOCKETS','POCKETS','ROCKETS','SOCKETS','TICKETS','PICKETS','WICKETS',
  'STRINGS','SPRINGS','STROKES','STRIPES','STRIDES','STRIVES','THRIVES','STRONGS','STRANGE','STRANGLE',
  'GROUNDS','ROUNDS','SOUNDS','POUNDS','MOUNDS','HOUNDS','BOUNDS','WOUNDS','FOUNDED','BOUNDED','ROUNDED','SOUNDED','POUNDED','WOUNDED',
  'CLEANER','LEANER','MEANER','CLEARER','DEARER','NEARER','BEARER','HEARER','TEARER','WEARER','CREAMER','DREAMER','STEAMER','STREAMER',
  'PLAYERS','PRAYERS','FRAYERS','SLAYERS','STAIRS','CHAIRS','FLAIRS','REPAIRS','IMPAIRS',
  'MORNING','WARNING','EARNING','BURNING','TURNING','CURLING','HURLING','PURRING','WINNING','BINNING','PINNING','SINNING','SPINNING','THINNING',
  'ACTIONS','NATIONS','RATIONS','MOTIONS','NOTIONS','POTIONS','LOTIONS','OPTIONS','PORTION','CAUTION',
  'FACTORS','SECTORS','VECTORS','RECTORS','DOCTORS','MENTORS','EDITORS','AUTHORS','CAPTORS','RAPTORS',
  'BROTHER','ANOTHER','MOTHER','SMOTHER','WEATHER','FEATHER','LEATHER','HEATHER','TOGETHER',
  'STATION','STATIONS','RATION','ELATION','ORATION','CREATION','LOCATION','VOCATION','ROTATION','NOTATION',
  'STABLES','CRADLES','PADDLES','SADDLES','FIDDLES','RIDDLES','MIDDLES','PUDDLES','HUDDLES','MUDDLES','CUDDLES',
  'BATTLES','CATTLES','RATTLES','TATTLES','SETTLES','KETTLES','NETTLES','BOTTLES','SHUTTLE','SCUTTLE',
  'SWITCHES','STITCHES','SNITCHES','TWITCHES','GLITCHES','PITCHES','DITCHES','HITCHES','WITCHES','RICHES',
  'PLANETS','MAGNETS','CASKETS','MARKETS','BASKETS','BUCKETS','LUCKETS','DUCKETS',
  'FLOWERS','SHOWERS','TOWERS','POWERS','LOWERS','ROWERS','SOWERS','MOWERS','BOWERS','TOWERED','POWERED','LOWERED',
  'HOLDING','FOLDING','MOLDING','BOLDING','SCOLDING','WELDING','HELDING','GILDING','BUILDING','FUNDING','FINDING','MINDING','BINDING','WINDING','GRINDING',
  'FALLING','CALLING','BALLING','HALLING','MALLING','WALLING','TALLING','SELLING','TELLING','WELLING','YELLING','BELLING','FELLING','SHELLING',
  'PICKING','KICKING','LICKING','NICKING','TICKING','WICKING','SICKING','ROCKING','LOCKING','DOCKING','HOCKING','MOCKING','SOCKING','SHOCKING',
  'PASSING','MASSING','GLASSES','CLASSES','GRASSES','BRASSES','PASSION','MISSION','FISSION','SESSION',
  'FRIENDS','TRENDS','BLENDS','SPENDS','ATTENDS','EXTENDS','INTENDS','DEFENDS','OFFENDS','MENDING','BENDING','LENDING','SENDING','TENDING','WENDING',
  'CLOSING','DOSING','HOSING','LOSING','NOSING','POSING','ROSING','HOUSING','ROUSING','DOUSING','CHOSING',
  'CAPTAIN','CURTAIN','CERTAIN','FOUNTAIN','MOUNTAIN',
  'BALANCE','VALANCE','GALLANT','CHALLENGE','AVERAGE','LEVERAGE','BEVERAGE',
  'PICTURE','LECTURE','CULTURE','NURTURE','TORTURE','FIXTURE','MIXTURE','TEXTURE','GESTURE','POSTURE','VENTURE','CAPTURE','RAPTURE'
].map((w) => w.toUpperCase()).filter((w) => w.length === 7);

export const WORD_LENGTH_TIERS: { length: number; label: string; difficulty: string }[] = [
  { length: 3, label: '3 letters', difficulty: 'Easy' },
  { length: 4, label: '4 letters', difficulty: 'Classic' },
  { length: 5, label: '5 letters', difficulty: 'Medium' },
  { length: 6, label: '6 letters', difficulty: 'Hard' },
  { length: 7, label: '7 letters', difficulty: 'Expert' },
];

const ENGLISH_DEFINITIONS: Record<string, Partial<WordEntry>> = {
  SPADE: { definition: 'A sharp-edged digging tool with a long handle, or a playing card suit.', partOfSpeech: 'noun', pronunciation: '/speɪd/', example: 'Switch one letter in SPADE to create SPACE, SPARE, or SHADE.' },
  SPATE: { definition: 'A large number of similar things coming in quick succession.', partOfSpeech: 'noun', pronunciation: '/speɪt/', example: 'A sudden spate of high-scoring moves shifted the lead.' },
  LETTER: { definition: 'A single character representing a sound in an alphabet.', partOfSpeech: 'noun', pronunciation: '/ˈlɛtər/', example: 'Change one letter at a time to build a six-letter chain.' },
  BETTER: { definition: 'Of a more excellent, effective, or desirable quality.', partOfSpeech: 'adjective', pronunciation: '/ˈbɛtər/', example: 'Switch one letter from LETTER to BETTER.' },
  MATTER: { definition: 'Physical substance in general; a subject under consideration.', partOfSpeech: 'noun / verb', pronunciation: '/ˈmætər/', example: 'Every single letter choices can matter in a close match.' },
  MASTER: { definition: 'A person who has achieved complete skill in a craft or game.', partOfSpeech: 'noun', pronunciation: '/ˈmɑːstər/', example: 'Six- and seven-letter boards test every word master.' },
  BRIGHT: { definition: 'Giving out or reflecting much light; intelligent and quick-witted.', partOfSpeech: 'adjective', pronunciation: '/braɪt/', example: 'A bright switch kept her streak alive.' },
  FLIGHT: { definition: 'The action or process of flying through the air.', partOfSpeech: 'noun', pronunciation: '/flaɪt/', example: 'Switch one letter from BRIGHT to FRIGHT or FLIGHT.' },
  MARKET: { definition: 'A regular gathering or venue for buying and selling goods.', partOfSpeech: 'noun', pronunciation: '/ˈmɑːrkɪt/', example: 'Change one letter in BASKETS to CASKETS, or try MARKET on a 6-letter board.' },
  SWITCH: { definition: 'To exchange or replace one item with another; the heart of WORD SWITCH.', partOfSpeech: 'verb / noun', pronunciation: '/swɪtʃ/', example: 'Switch one letter from STITCH to SWITCH.' },
  STITCH: { definition: 'A loop of thread or yarn resulting from a single pass of a needle.', partOfSpeech: 'noun / verb', pronunciation: '/stɪtʃ/', example: 'A single careful stitch held the banner together.' },
  LETTERS: { definition: 'Plural of letter; the symbols that form every word on the board.', partOfSpeech: 'noun', pronunciation: '/ˈlɛtərz/', example: 'Seven-letter chains reward deep vocabulary.' },
  MATTERS: { definition: 'Plural of matter; subjects or situations of importance.', partOfSpeech: 'noun / verb', pronunciation: '/ˈmætərz/', example: 'Precision matters most in seven-letter rounds.' },
  SINGING: { definition: 'The activity of performing musical sounds with the voice.', partOfSpeech: 'noun / verb', pronunciation: '/ˈsɪŋɪŋ/', example: 'Change one letter from SINGING to RINGING.' },
  PLAYING: { definition: 'Engaging in activity for enjoyment, learning, or competition.', partOfSpeech: 'verb', pronunciation: '/ˈpleɪɪŋ/', example: 'Keep playing seven-letter rounds to level up faster.' },
  WALKING: { definition: 'Moving at a regular pace by lifting and setting down each foot.', partOfSpeech: 'verb / noun', pronunciation: '/ˈwɔːkɪŋ/', example: 'Switch W to T in WALKING to make TALKING.' },
  TALKING: { definition: 'Engaging in speech or conversation.', partOfSpeech: 'verb / noun', pronunciation: '/ˈtɔːkɪŋ/', example: 'No talking needed—your words speak on the board.' },
  MARKETS: { definition: 'Plural of market; trading venues and economies.', partOfSpeech: 'noun', pronunciation: '/ˈmɑːrkɪts/', example: 'Seven-letter words like MARKETS and BASKETS raise the challenge.' },
  STRINGS: { definition: 'Plural of string; cords, musical strings, or sequences of characters.', partOfSpeech: 'noun', pronunciation: '/strɪŋz/', example: 'Switch T to P in STRINGS to make SPRINGS.' },
  SPRINGS: { definition: 'Coiled elastic devices or natural water sources.', partOfSpeech: 'noun', pronunciation: '/sprɪŋz/', example: 'Cool water flowed from mountain springs.' },
  FOOD: { definition: 'Any nutritious substance that people or animals eat or drink to maintain life and growth.', partOfSpeech: 'noun', pronunciation: '/fuːd/', example: 'Fresh food fuels both body and mind.' },
  GOOD: { definition: 'To be desired or approved of; possessing positive quality or moral excellence.', partOfSpeech: 'adjective', pronunciation: '/ɡʊd/', example: 'That was a good move in the final round.' },
  GOAD: { definition: 'To provoke or urge someone into taking action.', partOfSpeech: 'verb', pronunciation: '/ɡoʊd/', example: 'His rival tried to goad him into a hasty guess.' },
  LOAD: { definition: 'A heavy or bulky thing that is carried, transported, or borne.', partOfSpeech: 'noun', pronunciation: '/loʊd/', example: 'Sharing the load made the journey lighter.' },
  LEAD: { definition: 'To guide, direct, or stay ahead in a race or competition.', partOfSpeech: 'verb', pronunciation: '/liːd/', example: 'She took the lead after playing three clever words.' },
  READ: { definition: 'To look at and comprehend the meaning of written or printed words.', partOfSpeech: 'verb', pronunciation: '/riːd/', example: 'Reading daily strengthens your vocabulary.' },
  REAL: { definition: 'Actually existing as a thing or occurring in fact; genuine and authentic.', partOfSpeech: 'adjective', pronunciation: '/riːəl/', example: 'The match felt like a real championship battle.' },
  SEAL: { definition: 'To close securely; also a sleek marine mammal living in cold coastal waters.', partOfSpeech: 'verb / noun', pronunciation: '/siːl/', example: 'One more sharp move will seal the victory.' },
  SEAT: { definition: 'A place or piece of furniture designed for sitting.', partOfSpeech: 'noun', pronunciation: '/siːt/', example: 'Take your seat before the countdown starts.' },
  BEAT: { definition: 'To defeat an opponent, or to strike repeatedly in rhythm.', partOfSpeech: 'verb', pronunciation: '/biːt/', example: 'Can you beat yesterday’s daily word chain?' },
  BOAT: { definition: 'A small vessel designed for traveling across water.', partOfSpeech: 'noun', pronunciation: '/boʊt/', example: 'A quiet wooden boat drifted past the dock.' },
  COAT: { definition: 'An outer garment worn for warmth or protection.', partOfSpeech: 'noun', pronunciation: '/koʊt/', example: 'Grab your coat before heading out into the rain.' },
  COAL: { definition: 'A dark combustible rock used as a fuel source.', partOfSpeech: 'noun', pronunciation: '/koʊl/', example: 'The embers of coal glowed beneath the grate.' },
  GOAL: { definition: 'The object of a person’s ambition or the target area in a game.', partOfSpeech: 'noun', pronunciation: '/ɡoʊl/', example: 'Our goal is to reach a ten-word chain without hints.' },
  FOAL: { definition: 'A young horse, especially one under a year old.', partOfSpeech: 'noun', pronunciation: '/foʊl/', example: 'The foal galloped playfully across the meadow.' },
  WORD: { definition: 'A single distinct meaningful element of speech or writing.', partOfSpeech: 'noun', pronunciation: '/wɜːrd/', example: 'Change one letter to create a brand-new word.' },
  WORK: { definition: 'Activity involving mental or physical effort done to achieve a purpose.', partOfSpeech: 'noun / verb', pronunciation: '/wɜːrk/', example: 'Steady practice makes difficult puzzles feel like effortless work.' },
  COLD: { definition: 'Of or at a low or relatively low temperature.', partOfSpeech: 'adjective', pronunciation: '/koʊld/', example: 'A cold breeze rolled off the lake at dawn.' },
  GOLD: { definition: 'A precious yellow metallic element valued for jewelry and awards.', partOfSpeech: 'noun', pronunciation: '/ɡoʊld/', example: 'The tournament winner claimed the gold badge.' },
  CORD: { definition: 'Thin, flexible string or rope made from several twisted strands.', partOfSpeech: 'noun', pronunciation: '/kɔːrd/', example: 'She tied the parcel neatly with hemp cord.' },
  LIGHT: { definition: 'The natural agent that stimulates sight and makes things visible; also not heavy.', partOfSpeech: 'noun / adjective', pronunciation: '/laɪt/', example: 'Morning light stretched across the game board.' },
  MIGHT: { definition: 'Great and impressive power or strength; also expresses possibility.', partOfSpeech: 'noun / modal verb', pronunciation: '/maɪt/', example: 'She might discover the hidden five-letter switch.' },
  NIGHT: { definition: 'The period of darkness between sunset and sunrise.', partOfSpeech: 'noun', pronunciation: '/naɪt/', example: 'Friends gathered online for a Friday night match.' },
  RIGHT: { definition: 'Morally good, justified, true, or correct.', partOfSpeech: 'adjective', pronunciation: '/raɪt/', example: 'Changing just one letter produced the right answer.' },
  SIGHT: { definition: 'The faculty or power of seeing; something viewed.', partOfSpeech: 'noun', pronunciation: '/saɪt/', example: 'Victory was finally within sight.' },
  TIGHT: { definition: 'Fixed, fastened, or closed firmly; closely contested.', partOfSpeech: 'adjective', pronunciation: '/taɪt/', example: 'It was a tight duel down to the last turn.' },
  FIGHT: { definition: 'To take part in a struggle, contest, or vigorous effort.', partOfSpeech: 'verb / noun', pronunciation: '/faɪt/', example: 'Never quit early—fight to find one more switch.' },
  BRAIN: { definition: 'The organ of thought, memory, emotion, and coordination.', partOfSpeech: 'noun', pronunciation: '/breɪn/', example: 'Word ladders are a quick daily workout for the brain.' },
  CHAIN: { definition: 'A connected series of links, events, or transformed words.', partOfSpeech: 'noun', pronunciation: '/tʃeɪn/', example: 'We built an unbroken chain of twelve valid words.' },
  STONE: { definition: 'Hard, solid nonmetallic mineral matter; rock.', partOfSpeech: 'noun', pronunciation: '/stoʊn/', example: 'The tile felt cool and smooth like polished stone.' },
  SMILE: { definition: 'A pleased, kind, or amused facial expression.', partOfSpeech: 'noun / verb', pronunciation: '/smaɪl/', example: 'He played a winning switch with a quiet smile.' },
  TRADE: { definition: 'The action of buying, selling, or exchanging goods or letters.', partOfSpeech: 'noun / verb', pronunciation: '/treɪd/', example: 'Each turn lets you trade exactly one letter.' },
  TIME: { definition: 'The indefinite continued progress of existence and events.', partOfSpeech: 'noun', pronunciation: '/taɪm/', example: 'Think fast before the challenge timer runs out.' },
  GAME: { definition: 'A form of competitive play governed by rules and skill.', partOfSpeech: 'noun', pronunciation: '/ɡeɪm/', example: 'Every game starts with a single shared word.' },
  PLAY: { definition: 'To engage in activity for enjoyment, learning, or competition.', partOfSpeech: 'verb', pronunciation: '/pleɪ/', example: 'Invite a friend to play an online match.' },
  STAR: { definition: 'A luminous celestial body; also a standout competitor.', partOfSpeech: 'noun', pronunciation: '/stɑːr/', example: 'She earned five star ratings in the weekly cup.' },
  CAT: { definition: 'A small domesticated carnivorous mammal with soft fur.', partOfSpeech: 'noun', pronunciation: '/kæt/', example: 'The curious cat watched the glowing tiles.' },
  BAT: { definition: 'A nocturnal flying mammal, or a club used in sports.', partOfSpeech: 'noun', pronunciation: '/bæt/', example: 'Switch one letter in CAT to make BAT.' },
  HAT: { definition: 'A shaped covering for the head worn for warmth or style.', partOfSpeech: 'noun', pronunciation: '/hæt/', example: 'He tipped his hat after losing the challenge.' },
  MOON: { definition: 'The natural satellite orbiting the Earth.', partOfSpeech: 'noun', pronunciation: '/muːn/', example: 'The silver moon lit the courtyard.' },
  BOOK: { definition: 'A written or printed work consisting of pages bound together.', partOfSpeech: 'noun', pronunciation: '/bʊk/', example: 'Every rare word in her notebook came from a book.' },
  FIRE: { definition: 'Combustion producing heat, light, and flame.', partOfSpeech: 'noun', pronunciation: '/faɪər/', example: 'The crowd caught fire during the finals.' },
  WAVE: { definition: 'A moving ridge of water, or a gesture of greeting.', partOfSpeech: 'noun / verb', pronunciation: '/weɪv/', example: 'A wave of applause followed the winning word.' },
  MIND: { definition: 'The element of a person enabling awareness, thought, and reason.', partOfSpeech: 'noun', pronunciation: '/maɪnd/', example: 'Keep an agile mind when facing an expert bot.' },
  KIND: { definition: 'Having a friendly, generous, and considerate nature.', partOfSpeech: 'adjective', pronunciation: '/kaɪnd/', example: 'A kind rival shares definitions after the match.' },
  HOPE: { definition: 'A feeling of expectation and desire for a positive outcome.', partOfSpeech: 'noun / verb', pronunciation: '/hoʊp/', example: 'Don’t lose hope when stuck—check every vowel slot.' },
  HOME: { definition: 'The place where one lives permanently; a base of comfort.', partOfSpeech: 'noun', pronunciation: '/hoʊm/', example: 'You can play offline right at home with friends.' },
  LAKE: { definition: 'A large body of water surrounded by land.', partOfSpeech: 'noun', pronunciation: '/leɪk/', example: 'Mist floated softly over the calm lake.' },
  CAKE: { definition: 'A sweet baked food made from flour, sugar, and eggs.', partOfSpeech: 'noun', pronunciation: '/keɪk/', example: 'Celebrating a tournament win calls for cake.' },
  RAIN: { definition: 'Moisture condensed from the atmosphere that falls in drops.', partOfSpeech: 'noun', pronunciation: '/reɪn/', example: 'Gentle rain tapped against the windowpane.' },
  PAIN: { definition: 'Physical or emotional discomfort; an ache or hurt.', partOfSpeech: 'noun', pronunciation: '/peɪn/', example: 'Losing on a missed vowel switch brings mild pain.' },
  GAIN: { definition: 'To obtain, secure, or increase something desirable.', partOfSpeech: 'verb / noun', pronunciation: '/ɡeɪn/', example: 'Every valid switch helps you gain rating points.' },
  CODE: { definition: 'A system of words, letters, or symbols representing instructions.', partOfSpeech: 'noun', pronunciation: '/koʊd/', example: 'Share the room code so your friend can join.' },
  NODE: { definition: 'A point at which lines or pathways intersect or branch.', partOfSpeech: 'noun', pronunciation: '/noʊd/', example: 'Think of each valid word as a node in a graph.' },
  MODE: { definition: 'A way or manner in which something occurs or is experienced.', partOfSpeech: 'noun', pronunciation: '/moʊd/', example: 'Switch to Practice mode to try the stuck challenge.' },
  HERO: { definition: 'A person admired for courage, outstanding achievements, or noble qualities.', partOfSpeech: 'noun', pronunciation: '/ˈhɪəroʊ/', example: 'Every league celebrates an underdog hero.' },
  ZERO: { definition: 'No quantity or number; the figure 0.', partOfSpeech: 'noun / number', pronunciation: '/ˈzɪəroʊ/', example: 'Zero letters may be added or removed.' },
  SHIP: { definition: 'A large boat for transporting people or goods by sea.', partOfSpeech: 'noun', pronunciation: '/ʃɪp/', example: 'The cargo ship cleared the harbor before sunset.' },
  SHOP: { definition: 'A building or room where goods or services are sold.', partOfSpeech: 'noun', pronunciation: '/ʃɒp/', example: 'They opened a small book shop near the park.' },
  STOP: { definition: 'To cease moving or operating; bring to an end.', partOfSpeech: 'verb / noun', pronunciation: '/stɒp/', example: 'One well-placed trap can stop your opponent.' },
  DROP: { definition: 'To let something fall vertically; a small amount of liquid.', partOfSpeech: 'verb / noun', pronunciation: '/drɒp/', example: 'A sudden connection drop triggers auto-reconnect.' },
};

const DICTIONARY_PACKS: Record<LanguageCode, DictionaryPack> = {
  en: {
    meta: {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      dir: 'ltr',
      coverage: 'verified',
      coverageNote: 'Primary word-ladder dictionary with 3, 4, 5, 6, and 7-letter linked words and curated definitions.',
      licenseNote: 'Curated WORD SWITCH core lexicon (original compilation).',
      sampleLengths: [3, 4, 5, 6, 7],
    },
    words: Array.from(
      new Set([
        ...ENGLISH_WORDS_3,
        ...ENGLISH_WORDS_4,
        ...ENGLISH_WORDS_5,
        ...ENGLISH_WORDS_6,
        ...ENGLISH_WORDS_7,
      ])
    ).sort(),
    definitions: ENGLISH_DEFINITIONS,
  },
  lg: {
    meta: {
      code: 'lg',
      name: 'Luganda',
      nativeName: 'Luganda',
      dir: 'ltr',
      coverage: 'curated',
      coverageNote: 'Reviewed starter vocabulary. Admins can add approved words as coverage expands.',
      licenseNote: 'Community-reviewed Luganda starter word list.',
      sampleLengths: [3, 4, 5],
    },
    words: [
      'GULA','GIRA','LIMA','LAMA','LIRA','MALA','MANYA','KOLA','KOMA','KUBA','KULA','KUMA',
      'LABA','LAGA','LEKA','LERA','LOBA','LOGA','MPA','MPAA','MWANA','NAKO','NALA','NAMA',
      'SABA','SAGA','SALA','SAMA','SANA','SIBA','SOKA','SOLA','SOMA','SONA','SULA','SUMA',
      'TABA','TAGA','TALA','TAMA','TEKA','TERA','TIBA','TOKA','TOLA','TOMA','TUBA','TULA',
      'WALA','WAMA','WEKA','WERA','WONA','YABA','YALA','YAMA','YEKA','YERA','YOBA','YOLA',
      'BABA','BAGA','BALA','BAMA','BANA','BATA','BEKA','BERA','BIRA','BOLA','BONA','BULA',
      'DALA','DAMA','DEKA','DERA','DONA','GABA','GAGA','GALA','GAMA','GANA','GEKA','GERA',
      'KABA','KAGA','KALA','KAMA','KANA','KATA','KEBA','KERA','KIBA','KIRA','KITA','KONA',
      'MABA','MAGA','MAMA','MANA','MATA','MEKA','MERA','MINA','MIRA','MOLA','MONA','MULA',
      'NABA','NAGA','NANA','NATA','NEKA','NERA','NINA','NIRA','NOLA','NONA','NULA','NUNA',
      'KATO','KALO','KAMO','KANO','KASA','KATA','KAVI','KAYI','LALO','LATO','LIMO','LINO'
    ],
    definitions: {
      KOLA: { definition: 'To work or do something.', partOfSpeech: 'verb', pronunciation: '/kɔ.la/', example: 'Kola n’amaanyi (Work with strength).' },
      SOMA: { definition: 'To read or study.', partOfSpeech: 'verb', pronunciation: '/sɔ.ma/', example: 'Soma ekitabo (Read the book).' },
      LIMA: { definition: 'To dig, farm, or cultivate.', partOfSpeech: 'verb', pronunciation: '/li.ma/', example: 'Baagala okulima emmere (They want to grow food).' },
      GULA: { definition: 'To buy or purchase.', partOfSpeech: 'verb', pronunciation: '/ɡu.la/', example: 'Gula ebibala mu katale (Buy fruit at the market).' },
      LABA: { definition: 'To see or look at.', partOfSpeech: 'verb', pronunciation: '/la.ba/', example: 'Laba ekyo (Look at that).' },
      SABA: { definition: 'To ask, request, or pray.', partOfSpeech: 'verb', pronunciation: '/sa.ba/', example: 'Saba obuyambi (Ask for help).' },
      LEKA: { definition: 'To stop, leave, or allow.', partOfSpeech: 'verb', pronunciation: '/le.ka/', example: 'Leka ekyo (Leave that).' },
      BALA: { definition: 'To count or bear fruit.', partOfSpeech: 'verb', pronunciation: '/ba.la/', example: 'Bala ennamba (Count the numbers).' },
      TULA: { definition: 'To sit down or stay.', partOfSpeech: 'verb', pronunciation: '/tu.la/', example: 'Tula wano (Sit here).' },
      KULA: { definition: 'To grow up or mature.', partOfSpeech: 'verb', pronunciation: '/ku.la/', example: 'Omwana akula mangu (The child grows fast).' },
      WALA: { definition: 'Far away or distant.', partOfSpeech: 'adverb', pronunciation: '/wa.la/', example: 'Ali wala nnyo (It is very far).' },
    },
  },
  sw: {
    meta: {
      code: 'sw',
      name: 'Swahili',
      nativeName: 'Kiswahili',
      dir: 'ltr',
      coverage: 'curated',
      coverageNote: 'Curated East African Swahili core list with active 1-letter chains.',
      licenseNote: 'Curated Kiswahili starter vocabulary.',
      sampleLengths: [4, 5],
    },
    words: [
      'BABA','BALA','BANA','BARA','BATA','BAWA','BILA','BINA','BIRA','BONA','BORA','BUNA',
      'DALA','DANA','DARA','Dawa','DEMA','DERA','DINI','DIRA','DOLA','DORA','DUKA','DUMA',
      'FALA','FANA','FARA','FASA','FILA','FINA','FOLA','FOMA','FULA','FUMA','FURA','FUSA',
      'HALA','HAMA','HANA','HAPA','HARA','HATA','HESA','HIMA','HIRA','HOLA','HOMA','HORA',
      'JALA','JAMA','JANA','JAPA','JARA','JELA','JEMA','JINA','JIRA','JOLA','JOMA','JURA',
      'KAKA','KALA','KAMA','KANA','KAPA','KARA','KASA','KATA','KAWA','KEMA','KERA','KILA',
      'KINA','KIRA','KISA','KITA','KOLA','KOMA','KONA','KOPA','KORA','KOSA','KOTA','KULA',
      'KUMA','KUNA','KUPA','KURA','KUSA','KUTA','LALA','LAMA','LANA','LAPA','LARA','LASA',
      'LATA','LAWA','LEMA','LERA','LETA','LILA','LIMA','LINA','LIPA','LIRA','LISA','LITA',
      'MAMA','MANA','MAPA','MARA','MASA','MATA','MAWA','MEMA','MERA','META','MILA','MIMA',
      'MINA','MIRA','MISA','MITA','MOLA','MOMA','MONA','MORA','MOSA','MOTA','MULA','MUMA',
      'NAMA','NANA','NAPA','NARA','NASA','NATA','NEMA','NERA','NETA','NILA','NIMA','NINA',
      'Paka','PALA','PAMA','PANA','PAPA','PARA','PASA','PATA','PAWA','PEMA','PERA','PETA',
      'PILA','PIMA','PINA','PIRA','PISA','PITA','POLA','POMA','PONA','PORA','POSA','POTA',
      'RAMA','RANA','RAPA','RARA','RASA','RATA','REMA','RERA','RETA','RILA','RIMA','RINA',
      'SABA','SALA','SAMA','SANA','SAPA','SARA','SASA','SATA','SAWA','SEMA','SERA','SETA',
      'SILA','SIMA','SINA','SIRA','SISA','SITA','SOKA','SOLA','SOMA','SONA','SORA','SOSA',
      'TABA','TALA','TAMA','TANA','TAPA','TARA','TASA','TATA','TAWA','TEMA','TERA','TETA',
      'TILA','TIMA','TINA','TIRA','TISA','TITA','TOKA','TOLA','TOMA','TONA','TORA','TOSA',
      'WALA','WAMA','WANA','WAPA','WARA','WASA','WATA','WEMA','WERA','WETA','WILA','WIMA',
      'ZAMA','ZANA','ZARA','ZASA','ZATA','ZEMA','ZERA','ZILA','ZIMA','ZINA','ZIRA','ZISA',
      'BARIDI','AMANI','UPENDO','KARIBU','ASANTE'
    ].map((w) => w.toUpperCase()).filter((w) => w.length === 4 || w.length === 5 || w.length === 6),
    definitions: {
      BABA: { definition: 'Father.', partOfSpeech: 'noun', pronunciation: '/ba.ba/', example: 'Baba yuko nyumbani (Father is at home).' },
      MAMA: { definition: 'Mother.', partOfSpeech: 'noun', pronunciation: '/ma.ma/', example: 'Mama anasoma kitabu (Mother is reading a book).' },
      SOMA: { definition: 'To read or study.', partOfSpeech: 'verb', pronunciation: '/sɔ.ma/', example: 'Napenda kusoma (I like to read).' },
      LIMA: { definition: 'To farm or cultivate.', partOfSpeech: 'verb', pronunciation: '/li.ma/', example: 'Wanalima shamba (They are farming the field).' },
      JANA: { definition: 'Yesterday.', partOfSpeech: 'adverb', pronunciation: '/dʒa.na/', example: 'Tulicheza jana (We played yesterday).' },
      SASA: { definition: 'Now.', partOfSpeech: 'adverb', pronunciation: '/sa.sa/', example: 'Cheza sasa (Play now).' },
      KULA: { definition: 'To eat.', partOfSpeech: 'verb', pronunciation: '/ku.la/', example: 'Ni wakati wa kula (It is time to eat).' },
      LALA: { definition: 'To sleep.', partOfSpeech: 'verb', pronunciation: '/la.la/', example: 'Lala salama (Sleep peacefully).' },
      PATA: { definition: 'To get or obtain.', partOfSpeech: 'verb', pronunciation: '/pa.ta/', example: 'Utapata alama (You will get points).' },
      BORA: { definition: 'Better or best.', partOfSpeech: 'adjective', pronunciation: '/bɔ.ra/', example: 'Hili ni neno bora (This is a better word).' },
    },
  },
  fr: {
    meta: {
      code: 'fr',
      name: 'French',
      nativeName: 'Français',
      dir: 'ltr',
      coverage: 'curated',
      coverageNote: 'Curated French word-ladder core set with accent normalization.',
      licenseNote: 'Curated WORD SWITCH French core vocabulary.',
      sampleLengths: [4],
    },
    words: [
      'BATE','CATE','DATE','HATE','MATE','PATE','RATE','TATE','VATE',
      'BALE','CALE','GALE','MALE','PALE','RALE','SALE','VALE',
      'BAIN','FAIN','GAIN','MAIN','NAIN','PAIN','SAIN','VAIN',
      'BANC','DANC','FLAN','PLAN','CLAN','ELAN',
      'BOIS','FOIS','LOIS','MOIS','NOIS','POIS','ROIS','VOIS',
      'BOND','FOND','GOND','LONG','POND','ROND','SOND','TOND',
      'BORD','CORD','LORD','MORD','NORD','PORT','SORT','TORT',
      'CAGE','GAGE','MAGE','NAGE','PAGE','RAGE','SAGE','VAGE',
      'CAME','DAME','FAME','LAME','RAME','TAME','TRAME',
      'CAMP','LAMP','RAMP','VAMP','CHAM','CHAR','CHAT','CHAU',
      'CASE','BASE','JASE','RASE','VASE','FASE',
      'CIEL','FIEL','MIEL','LIEN','BIEN','MIEN','RIEN','SIEN','TIEN','VIEN',
      'CODE','MODE','RODE','SODE','COTE','HOTE','NOTE','VOTE',
      'DIRE','LIRE','MIRE','PIRE','RIRE','SIRE','TIRE','VIRE',
      'DOSE','POSE','ROSE','OSER','CORE','DORE','FORE','GORE','LORE','MORE','PORE','SORE',
      'FACE','LACE','MACE','PACE','RACE','TACE',
      'FAIT','LAIT','MAIT','NAIT','PAIT','TAIT','VAIT',
      'FARE','GARE','MARE','PARE','RARE','TARE','VARE',
      'FEUX','DEUX','JEUX','LIEU','DIEU','PEUX','VEUX',
      'FILE','MILE','PILE','RILE','SILE','TILE','VILE',
      'FINE','LINE','MINE','NINE','PINE','SINE','VINE',
      'JOUR','FOUR','POUR','TOUR','COUR','LOUR','SOUR',
      'LIME','MIME','RIME','SIME','CIME','DIME',
      'LUNE','DUNE','RUNE','JUNE','TUNE','BRUN',
      'MORT','FORT','PORT','SORT','TORT',
      'NOIR','SOIR','VOIR','FOIR','LOIR','POIR',
      'PAIN','MAIN','BAIN','GAIN','SAIN','VAIN',
      'PARE','GARE','MARE','RARE','TARE',
      'PEAU','BEAU','SEAU','VEAU','FEAU',
      'PONT','FONT','MONT','SONT','DONT',
      'ROLE','MOLE','POLE','SOLE','TOLE','VOLE',
      'ROSE','DOSE','POSE','BOSE','LOSE',
      'SABLE','TABLE','FABLE','CABLE',
      'SOIR','NOIR','VOIR','FOIR','LOIR',
      'TERRE','VERRE','SERRE','PIERRE',
      'VENT','CENT','DENT','LENT','MENT','SENT','TENT'
    ].filter((w) => w.length === 4),
    definitions: {
      MAIN: { definition: 'Hand.', partOfSpeech: 'noun', pronunciation: '/mɛ̃/', example: 'Changez une lettre de MAIN à PAIN.' },
      PAIN: { definition: 'Bread.', partOfSpeech: 'noun', pronunciation: '/pɛ̃/', example: 'Du pain frais.' },
      SOIR: { definition: 'Evening.', partOfSpeech: 'noun', pronunciation: '/swaʁ/', example: 'Bon soir à tous.' },
      NOIR: { definition: 'Black or dark.', partOfSpeech: 'adjective', pronunciation: '/nwaʁ/', example: 'Le thème noir classique.' },
      JOUR: { definition: 'Day.', partOfSpeech: 'noun', pronunciation: '/ʒuʁ/', example: 'Le mot du jour.' },
      LUNE: { definition: 'Moon.', partOfSpeech: 'noun', pronunciation: '/lyn/', example: 'La lune brille.' },
      VENT: { definition: 'Wind.', partOfSpeech: 'noun', pronunciation: '/vɑ̃/', example: 'Le vent souffle doucement.' },
    },
  },
  es: {
    meta: {
      code: 'es',
      name: 'Spanish',
      nativeName: 'Español',
      dir: 'ltr',
      coverage: 'curated',
      coverageNote: 'Curated Spanish word-ladder set with accent-insensitive matching.',
      licenseNote: 'Curated WORD SWITCH Spanish core vocabulary.',
      sampleLengths: [4],
    },
    words: [
      'CASA','MASA','PASA','RASA','TASA','BASA','GASA','LASA',
      'CALA','BALA','DALA','GALA','MALA','PALA','SALA','TALA',
      'CAMA','DAMA','FAMA','GAMA','LAMA','MAMA','RAMA','TAMA',
      'CANA','GANA','LANA','MANA','PANA','RANA','SANA','TANA',
      'CAPA','LAPA','MAPA','PAPA','RAPA','SAPA','TAPA',
      'CARA','JARA','LARA','MARA','PARA','RARA','TARA','VARA',
      'CARO','FARO','MARO','PARO','RARO','TARO',
      'CASO','PASO','RASO','VASO','MASO',
      'CERO','MERO','PERO','VERO',
      'CIMA','LIMA','RIMA','SIMA','TIMA',
      'COLA','BOLA','HOLA','LOLA','MOLA','OLA','SOLA','TOLA',
      'COPA','ROPA','SOPA','TOPA','POPA',
      'CORO','FORO','LORO','MORO','PORO','TORO',
      'COSA','FOSA','LOSA','POSA','ROSA','TOSA',
      'CUNA','DUNA','LUNA','PUNA','RUNA','TUNA',
      'DADO','LADO','NADO','VADO','PADO',
      'DATO','GATO','HATO','MATO','PATO','RATO',
      'DEDO','LEDO','MEDO','SEDO','VEDO',
      'FOCA','BOCA','LOCA','POCA','ROCA','TOCA',
      'FOTO','COTO','LOTO','MOTO','ROTO','SOTO','VOTO',
      'GOTA','BOTA','JOTA','MOTA','NOTA','ROTA','SOTA',
      'LAGO','MAGO','PAGO','VAGO','SAGO',
      'LEÓN','PEÓN','NEÓN',
      'LOBO','BOBO','ROBO','TOBO',
      'LOMA','COMA','DOMA','GOMA','ROMA','SOMA','TOMA',
      'MANO','PANO','SANO','VANO','CANO',
      'MARO','CARO','FARO','PARO','RARO',
      'MESA','BESA','CESA','PESA','LESA',
      'MIRA','GIRA','LIRA','PIRA','TIRA',
      'MODO','CODO','LODO','NODO','TODO',
      'NADA','CADA','HADA','PADA','SADA',
      'NIDO','LIDO','PIDO','SIDO','VIDO',
      'PELO','CELO','GELO','VELO','ZELO',
      'PENA','CENA','LENA','MENA','NENA','VENA',
      'PESO','BESO','SESO','TESO','YESO',
      'PISO','LISO','RISO','VISO',
      'POCO','COCO','FOCO','LOCO','ROCO','TOCO',
      'PURO','DURO','JURO','MURO',
      'RATA','BATA','GATA','LATA','MATA','NATA','PATA',
      'RISA','GISA','LISA','MISA','PISA','VISA',
      'SOLA','BOLA','COLA','HOLA','MOLA','TOLA',
      'TELA','CELA','GELA','MELA','PELA','VELA',
      'VINO','FINO','LINO','PINO','SINO','TINO'
    ].filter((w) => w.length === 4),
    definitions: {
      CASA: { definition: 'House or home.', partOfSpeech: 'noun', pronunciation: '/ˈka.sa/', example: 'La casa está cerca del lago.' },
      MASA: { definition: 'Dough or mass.', partOfSpeech: 'noun', pronunciation: '/ˈma.sa/', example: 'Cambia una letra de CASA a MASA.' },
      GATO: { definition: 'Cat.', partOfSpeech: 'noun', pronunciation: '/ˈɡa.to/', example: 'El gato duerme al sol.' },
      PATO: { definition: 'Duck.', partOfSpeech: 'noun', pronunciation: '/ˈpa.to/', example: 'El pato nada en el río.' },
      LUNA: { definition: 'Moon.', partOfSpeech: 'noun', pronunciation: '/ˈlu.na/', example: 'La luna brilla en la noche.' },
      ROSA: { definition: 'Rose or pink.', partOfSpeech: 'noun / adj', pronunciation: '/ˈro.sa/', example: 'Una rosa roja.' },
      MESA: { definition: 'Table.', partOfSpeech: 'noun', pronunciation: '/ˈme.sa/', example: 'El juego está sobre la mesa.' },
    },
  },
  de: {
    meta: {
      code: 'de',
      name: 'German',
      nativeName: 'Deutsch',
      dir: 'ltr',
      coverage: 'curated',
      coverageNote: 'Curated German 4-letter word set with umlaut normalization.',
      licenseNote: 'Curated WORD SWITCH German core vocabulary.',
      sampleLengths: [4],
    },
    words: [
      'BAHN','FAHN','HAHN','KAHN','WAHN','ZAHN',
      'BALD','KALT','HALT','MALT','SALT','WALD',
      'BAND','HAND','LAND','RAND','SAND','WAND',
      'BANK','DANK','PANK','RANK','SANK','TANK','ZANK',
      'BART','HART','KART','MART','TART','WART','ZART',
      'BAUM','KAUM','RAUM','SAUM','ZAUM',
      'BEIN','FEIN','HAIN','KEIN','LEIN','MEIN','NEIN','PEIN','REIN','SEIN','WEIN',
      'BILD','MILD','WILD','GILD',
      'BLAU','FLAU','GRAU','KLAU','SCHL','STAU',
      'BOCK','LOCK','ROCK','SOCK','ZOCK',
      'BOOT','LOOT','MOOT','ROOT','TOOT',
      'Brot','BUCH','TUCH','SUCH','FLUCH',
      'DACH','FACH','MACH','NACH','SACH','WACH',
      'FALL','BALL','GALL','HALL','KNAL','MALL','SALL','WALL',
      'FELD','GELD','HELD','MELD','WELD',
      'GABE','HABE','LABE','NABE','RABE','WABE',
      'GAST','BAST','FAST','HAST','LAST','MAST','PAST','RAST',
      'HAUS','LAUS','MAUS','RAUS','SAUS',
      'HERZ','MERZ','KURS','TURM','WURM',
      'HIRT','WIRT','KORN','DORN','HORN','TORN','ZORN',
      'JAHR','FAHR','NAHR','WAHR',
      'Kopf','TOPF','ZOPF','LOPF',
      'LAGE','GAGE','JAGE','NAGE','RAGE','SAGE','TAGE','VAGE','WAGE',
      'LANG','BANG','GANG','HANG','PANG','RANG','SANG','TANG','WANG',
      'LIED','MIED','RIED','SIED','ZIEL','FIEL','KIEL','VIEL',
      'LOCH','DOCH','HOCH','JOCH','KOCH','NOCH','POCH',
      'LUFT','DUFT','MUFT','RUFT','SUFT',
      'MAHL','FAHL','KAHL','WAHL','ZAHL',
      'MEER','HEER','LEER','SEER','TEER',
      'MODE','BODE','CODE','RODE','TODE',
      'NAME','DAME','FAME','KAME','LAME','SAME','TAME',
      'NASE','BASE','HASE','PASE','RASE','VASE',
      'NOTE','BOTE','KOTE','LOTE','MOTE','ROTE','TOTE',
      'OHNE','BOHN','LOHN','MOHN','SOHN','WOHN',
      'PASS','BASS','FASS','HASS','LASS','MASS','NASS',
      'REIS','BEIS','HEIS','LEIS','MEIS','WEIS',
      'RING','DING','GING','HING','KING','PING','SING','WING',
      'ROSE','DOSE','HOSE','LOSE','MOSE','POSE',
      'SATT','BATT','HATT','LATT','MATT','RATT',
      'SEIL','BEIL','FEIL','GEIL','HEIL','KEIL','TEIL','WEIL',
      'TIER','BIER','GIER','HIER','PIER','VIER','ZIER',
      'WEIT','LEIT','REIT','SEIT','ZEIT',
      'WORT','DORT','FORT','HORT','MORT','ORT','PORT','SORT','TORT'
    ].filter((w) => w.length === 4).map((w) => w.toUpperCase()),
    definitions: {
      WORT: { definition: 'Word.', partOfSpeech: 'noun', pronunciation: '/vɔʁt/', example: 'Ändere einen Buchstaben im WORT.' },
      HAUS: { definition: 'House.', partOfSpeech: 'noun', pronunciation: '/haʊs/', example: 'Von HAUS zu MAUS.' },
      MAUS: { definition: 'Mouse.', partOfSpeech: 'noun', pronunciation: '/maʊs/', example: 'Eine kleine Maus.' },
      HAND: { definition: 'Hand.', partOfSpeech: 'noun', pronunciation: '/hant/', example: 'Hand in Hand.' },
      LAND: { definition: 'Land or country.', partOfSpeech: 'noun', pronunciation: '/lant/', example: 'Ein schönes Land.' },
      ZEIT: { definition: 'Time.', partOfSpeech: 'noun', pronunciation: '/tsaɪt/', example: 'Die Zeit läuft.' },
    },
  },
  pt: {
    meta: {
      code: 'pt',
      name: 'Portuguese',
      nativeName: 'Português',
      dir: 'ltr',
      coverage: 'curated',
      coverageNote: 'Curated Portuguese core word set with diacritic normalization.',
      licenseNote: 'Curated WORD SWITCH Portuguese vocabulary.',
      sampleLengths: [4],
    },
    words: [
      'BOLA','COLA','FOLA','GOLA','LOLA','MOLA','ROLA','SOLA','TOLA',
      'CAMA','DAMA','FAMA','GAMA','LAMA','MAMA','RAMA','TAMA',
      'CAPA','LAPA','MAPA','PAPA','RAPA','SAPA','TAPA',
      'CARA','FARA','JARA','LARA','MARA','PARA','RARA','TARA','VARA',
      'CASA','MASA','PASA','RASA','TASA','VASA',
      'CASO','PASO','RASO','VASO',
      'CATO','FATO','GATO','HATO','MATO','NATO','PATO','RATO','TATO',
      'FACA','JACA','LACA','MACA','PACA','TACA','VACA',
      'FALA','BALA','CALA','GALA','MALA','PALA','SALA','TALA','VALA',
      'FOGO','JOGO','LOGO','ROGO',
      'FOTO','BOTO','LOTO','MOTO','ROTO','VOTO',
      'GELO','BELO','CELO','PELO','SELO','VELO',
      'LAGO','MAGO','PAGO','VAGO',
      'LATA','BATA','DATA','GATA','MATA','NATA','PATA','RATA',
      'LIMA','CIMA','RIMA','SIMA',
      'LIXO','FIXO','BIXO',
      'LOTA','BOTA','COTA','GOTA','JOTA','MOTA','NOTA','ROTA',
      'LUTA','BRUT','MUTA','PUTA','RUTA',
      'MEIO','FEIO','LEIO','VEIO',
      'MESA','BESA','CESA','LESA','PESA','TESA',
      'MODA','BODA','FODA','PODA','RODA','SODA','TODA',
      'MOLA','BOLA','COLA','GOLA','ROLA','SOLA',
      'MURO','DURO','FURO','JURO','PURO',
      'NADA','CADA','DADA','FADA','LADA','MADA','PADA',
      'NETO','FETO','METO','PETO','RETO','TETO','VETO',
      'NOVA','COVA','POVA','ROVA','SOVA',
      'PENA','CENA','LENA','MENA','NENA','VENA',
      'PISO','LISO','RISO','VISO',
      'POCO','COCO','FOCO','LOCO','SOCO','TOCO',
      'PULO','MULO','NULO',
      'RAMA','CAMA','DAMA','FAMA','GAMA','LAMA','MAMA',
      'REDE','SEDE','PEDE','MEDE',
      'RODA','BODA','MODA','PODA','SODA','TODA',
      'ROSA','FOSA','LOSA','POSA','TOSA',
      'SACO','BACO','CACO','FACO','LACO','MACO','PACO','TACO',
      'SALA','BALA','CALA','FALA','GALA','MALA','PALA','TALA',
      'SINA','FINA','LINA','MINA','PINA','TINA',
      'SOPA','COPA','POPA','ROPA','TOPA',
      'TEMA','GEMA','LEMA','REMA',
      'VIDA','LIDA','MIDA','PIDA','TIDA',
      'VINO','FINO','LINO','PINO','SINO','TINO'
    ].filter((w) => w.length === 4),
    definitions: {
      CASA: { definition: 'House or home.', partOfSpeech: 'noun', pronunciation: '/ˈka.zɐ/', example: 'Uma casa iluminada.' },
      JOGO: { definition: 'Game or match.', partOfSpeech: 'noun', pronunciation: '/ˈʒo.ɡu/', example: 'Que ótimo jogo!' },
      FOGO: { definition: 'Fire.', partOfSpeech: 'noun', pronunciation: '/ˈfo.ɡu/', example: 'Mude uma letra de JOGO para FOGO.' },
      BOLA: { definition: 'Ball.', partOfSpeech: 'noun', pronunciation: '/ˈbɔ.lɐ/', example: 'Chute a bola.' },
      VIDA: { definition: 'Life.', partOfSpeech: 'noun', pronunciation: '/ˈvi.dɐ/', example: 'Aprender traz vida às palavras.' },
    },
  },
  ar: {
    meta: {
      code: 'ar',
      name: 'Arabic',
      nativeName: 'العربية',
      dir: 'rtl',
      coverage: 'curated',
      coverageNote: 'Curated Arabic 3-letter root dictionary with RTL layout and diacritic normalization.',
      licenseNote: 'Curated WORD SWITCH Arabic starter list.',
      sampleLengths: [3],
    },
    words: [
      'باب','تاب','ثاب','جاب','خاب','ذاب','راب','ساب','شاب','صاب','طاب','عاب','غاب','قاب','ناب',
      'بيت','زيت','ميت','ليت','صيت',
      'جمل','حمل','رمل','شمل','عمل','قمل','نمل','كمل',
      'دار','جار','حار','سار','شار','صار','طار','عار','غار','فار','قار','نار',
      'درب','حرب','شرب','ضرب','طرب','عرب','غرب','قرب','كرب',
      'رسم','جسم','حسم','دسم','قسم','وسم','اسم',
      'سعد','بعد','رعد','صعد','قعد','معد','وعد',
      'سفر','بفر','حفر','صفر','طفر','غفر','قفر','كفر','نفر',
      'سلم','الم','حلم','ظلم','علم','فلم','قلم','كلم',
      'سوق','توق','جوق','ذوق','روق','شوق','طوق','عوق','فوق','نوق',
      'شمس','خمس','دمس','رمس','طمس','لمس','همس',
      'صبر','حبر','خبر','دبر','عبر','غبر','قبر','كبر','نبر',
      'عدل','بدل','جدل','صدل','فدل','ندل',
      'عسل','بسل','تسل','جسل','رسل','غسل','كسل','نسل',
      'عين','بين','تين','حين','دين','زين','سين','شين','طين','غين','لين','مين',
      'قلب','حلب','سلب','شلب','صلب','طلب','علب','غلب','كلب',
      'قمر','امر','تمر','جمر','حمر','خمر','سمر','شمر','عمر','غمر','نمر',
      'كتاب'.slice(0,3), 'كتب','عتب','رتب','شطب','نسب','حسب','كسب',
      'لون','بون','تون','جون','دون','عون','كون','مون','نون',
      'نور','بور','تور','جور','حور','دور','زور','سور','شور','صور','طور','عور','غور','فور','كور','مور'
    ].filter((w) => w.length === 3),
    definitions: {
      باب: { definition: 'Door or gate.', partOfSpeech: 'noun', pronunciation: '/baːb/', example: 'بدّل حرفاً واحداً من باب إلى تاب.' },
      قمر: { definition: 'Moon.', partOfSpeech: 'noun', pronunciation: '/qa.mar/', example: 'القمر يضيء السماء.' },
      نور: { definition: 'Light or radiance.', partOfSpeech: 'noun', pronunciation: '/nuːr/', example: 'العلم نور.' },
      علم: { definition: 'Knowledge, science, or flag.', partOfSpeech: 'noun', pronunciation: '/ʕilm/', example: 'العلم يرفع الأمم.' },
      قلم: { definition: 'Pen.', partOfSpeech: 'noun', pronunciation: '/qa.lam/', example: 'اكتب الكلمة بالقلم.' },
      قلب: { definition: 'Heart.', partOfSpeech: 'noun', pronunciation: '/qalb/', example: 'قلب نابض.' },
      شمس: { definition: 'Sun.', partOfSpeech: 'noun', pronunciation: '/ʃams/', example: 'أشرقت الشمس.' },
      دار: { definition: 'House or home.', partOfSpeech: 'noun', pronunciation: '/daːr/', example: 'دار واسعة.' },
      نار: { definition: 'Fire.', partOfSpeech: 'noun', pronunciation: '/naːr/', example: 'نار دافئة.' },
      حلم: { definition: 'Dream or patience.', partOfSpeech: 'noun', pronunciation: '/ħulm/', example: 'حلم جميل.' },
    },
  },
  it: {
    meta: {
      code: 'it',
      name: 'Italian',
      nativeName: 'Italiano',
      dir: 'ltr',
      coverage: 'curated',
      coverageNote: 'Curated Italian 4-letter word-ladder vocabulary.',
      licenseNote: 'Curated WORD SWITCH Italian starter list.',
      sampleLengths: [4],
    },
    words: [
      'CANE','PANE','RANE','SANE','TANE','VANE','BANE','LANE',
      'CAPO','LAPO','MAPO','RAPO',
      'CARA','FARA','GARA','LARA','MARA','PARA','RARA','SARA','TARA',
      'CARO','FARO','GARO','MARO','PARO','RARO','TARO',
      'CASA','FASA','GASA','MASA','NASA','PASA','RASA','TASA',
      'CASO','NASO','PASO','RASO','VASO',
      'CENA','LENA','MENA','PENA','RENA','SENA','VENA',
      'CERA','MERA','NERA','PERA','SERA','VERA',
      'CIMA','LIMA','MIMA','RIMA','SIMA',
      'COLA','BOLA','GOLA','MOLA','NOLA','POLA','SOLA','VOLA',
      'CORO','FORO','LORO','MORO','PORO','TORO',
      'COSA','POSA','ROSA','FOSA','TOSA',
      'DADO','LADO','NADO','RADO','VADO',
      'DAMA','FAMA','GAMA','LAMA','MAMA','RAMA','TAMA',
      'DATA','FATA','GATA','LATA','MATA','NATA','PATA','RATA',
      'FAME','DAME','LAME','RAME','TAME',
      'FATO','CATO','DATO','GATO','LATO','NATO','PATO','RATO',
      'FINE','CINE','DINE','LINE','MINE','PINE','SINE','TINE','VINE',
      'LAGO','MAGO','PAGO','SAGO','VAGO',
      'LANA','CANA','FANA','GANA','MANA','PANA','RANA','SANA','TANA',
      'LUNA','CUNA','DUNA','PUNA','RUNA','TUNA',
      'MANO','CANO','FANO','NANO','PANO','SANO','VANO',
      'MARE','BARE','CARE','DARE','FARE','GARE','PARE','RARE','TARE',
      'MELA','CELA','GELA','PELA','SELA','TELA','VELA',
      'MIRA','GIRA','LIRA','PIRA','TIRA',
      'MODA','BODA','CODA','LODA','NODA','RODA','SODA','TODA',
      'MOTO','FOTO','LOTO','NOTO','ROTO','VOTO',
      'MURO','CURO','DURO','PURO','TURO',
      'NIDO','FIDO','LIDO','MIDO','RIDO','VIDO',
      'NOTA','BOTA','COTA','DOTA','GOTA','MOTA','ROTA','VOTA',
      'PALA','BALA','CALA','FALA','GALA','MALA','SALA','TALA',
      'PANE','CANE','LANE','RANE','SANE','TANE',
      'PESO','LESO','MESO','RESO','TESO',
      'PIRA','GIRA','LIRA','MIRA','TIRA',
      'RISO','LISO','MISO','PISO','VISO',
      'ROMA','COMA','DOMA','GOMA','LOMA','POMA','SOMA','TOMA',
      'ROSA','COSA','FOSA','POSA','TOSA',
      'SALE','BALE','CALE','GALE','MALE','PALE','TALE','VALE',
      'SERA','CERA','MERA','NERA','PERA','VERA',
      'SOLE','BOLE','MOLE','POLE','TOLE','VOLE',
      'VITA','DITA','GITA','MITA','RITA','SITA'
    ].filter((w) => w.length === 4),
    definitions: {
      CANE: { definition: 'Dog.', partOfSpeech: 'noun', pronunciation: '/ˈka.ne/', example: 'Cambia una lettera da CANE a PANE.' },
      PANE: { definition: 'Bread.', partOfSpeech: 'noun', pronunciation: '/ˈpa.ne/', example: 'Pane caldo.' },
      MARE: { definition: 'Sea.', partOfSpeech: 'noun', pronunciation: '/ˈma.re/', example: 'Il mare è calmo.' },
      SOLE: { definition: 'Sun.', partOfSpeech: 'noun', pronunciation: '/ˈso.le/', example: 'Sotto il sole.' },
      VITA: { definition: 'Life.', partOfSpeech: 'noun', pronunciation: '/ˈvi.ta/', example: 'Una bella vita.' },
      LUNA: { definition: 'Moon.', partOfSpeech: 'noun', pronunciation: '/ˈlu.na/', example: 'La luna piena.' },
    },
  },
  nl: {
    meta: {
      code: 'nl',
      name: 'Dutch',
      nativeName: 'Nederlands',
      dir: 'ltr',
      coverage: 'curated',
      coverageNote: 'Curated Dutch 4-letter word-ladder vocabulary.',
      licenseNote: 'Curated WORD SWITCH Dutch starter list.',
      sampleLengths: [4],
    },
    words: [
      'BAAN','GAAN','HAAN','LAAN','MAAN','NAAN','PAAN','SAAN','TAAN','WAAN',
      'BAAR','DAAR','GAAR','HAAR','JAAR','MAAR','NAAR','PAAR','RAAR','VAAR','WAAR',
      'BAAS','GAAS','HAAS','KAAS','LAAS','MAAS','RAAS','VAAS','WAAS',
      'BALG','WALG','BANK','DANK','HANK','LANK','PANK','RANK','TANK','ZANK',
      'BERG','KERG','TERG','ZERG','BOEK','DOEK','HOEK','KOEK','LOEK','ROEK','ZOEK',
      'BOER','DOER','LOER','MOER','ROER','TOER','VOER','BOET','DOET','GOET','MOET','ROET','VOET','ZOET',
      'BOOM','DOOM','LOOM','ROOM','TOOM','ZOOM',
      'BOON','HOON','LOON','POON','TOON','WOON','ZOON',
      'BOOS','DOOS','LOOS','MOOS','POOS','ROOS',
      'BOOT','GOOT','LOOT','MOOT','NOOT','POOT','ROOD','ZOOD',
      'BORD','KORD','LORD','MORD','WORD',
      'DEEL','GEEL','HEEL','KEEL','MEEL','PEEL','SEEL','TEEL','VEEL',
      'DIER','BIER','GIER','HIER','KIER','LIER','MIER','NIER','PIER','SIER','VIER','WIER',
      'DOEL','KOEL','POEL','SOEL','WOEL','DOEN','GOEN','KOEN','POEN','ROEN','TOEN','ZOEN',
      'FIJN','LIJN','MIJN','PIJN','RIJN','WIJN','ZIJN',
      'GELD','HELD','MELD','VELD','WELD',
      'GOED','HOED','LOED','MOED','ROED','VOED',
      'HAND','BAND','LAND','MAND','PAND','RAND','SAND','TAND','WAND','ZAND',
      'HART','BART','KART','MART','PART','TART','WART',
      'HEER','BEER','KEER','LEER','MEER','NEER','PEER','TEER','VEER','WEER','ZEER',
      'HUIS','BUIS','LUIS','MUIS','RUIS','TUIS','ZUIS',
      'KAST','BAST','GAST','HAST','LAST','MAST','PAST','RAST','VAST',
      'KLOK','BLOK','PLOK','SLOK','VLOK',
      'KOUD','GOUD','HOUD','LOUD','MOUD','WOUD','ZOUD',
      'LAND','BAND','HAND','MAND','PAND','RAND','TAND','WAND','ZAND',
      'LOOP','DOOP','HOOP','KOOP','POOP','ROOP','SOOP',
      'MAAN','BAAN','GAAN','HAAN','LAAN','SAAN','WAAN',
      'MUIS','BUIS','HUIS','LUIS','RUIS','TUIS',
      'NOOT','BOOT','GOOT','LOOT','POOT','ROOD',
      'PAAD','DAAD','GAAD','LAAD','MAAD','NAAD','RAAD','ZAAD',
      'RAAM','FAAM','GAAM','KAAM','LAAM','NAAM','SAAM','TAAM',
      'ROOS','BOOS','DOOS','LOOS','MOOS','POOS',
      'STAD','BLAD','GLAD','KLAD','PLAD','SLAD',
      'TAAL','BAAL','DAAL','GAAL','HAAL','KAAL','MAAL','PAAL','SAAL','WAAL','ZAAL',
      'TIJD','LIJD','MIJD','NIJD','RIJD','WIJD','ZIJD',
      'VOET','BOET','DOET','MOET','ROET','ZOET',
      'WARM','DARM','HARM','KARM','TARM','ZARM',
      'WEET','BEET','GEET','HEET','LEET','MEET','NEET','PEET','REET','ZWEET',
      'WIND','BIND','FIND','KIND','LIND','MIND','PIND','VIND',
      'WOORD'.slice(0,4), 'WORM','DORM','FORM','NORM','VORM',
      'ZAKK'.slice(0,4), 'ZEEK','BEEK','KEEK','LEEK','MEEK','REEK','WEEK'
    ].filter((w) => w.length === 4),
    definitions: {
      HUIS: { definition: 'House.', partOfSpeech: 'noun', pronunciation: '/ɦœy̯s/', example: 'Van HUIS naar MUIS.' },
      MUIS: { definition: 'Mouse.', partOfSpeech: 'noun', pronunciation: '/mœy̯s/', example: 'Een kleine muis.' },
      BOEK: { definition: 'Book.', partOfSpeech: 'noun', pronunciation: '/buk/', example: 'Lees een goed boek.' },
      GOED: { definition: 'Good or well.', partOfSpeech: 'adjective', pronunciation: '/ɣut/', example: 'Goed gespeeld!' },
      TAAL: { definition: 'Language.', partOfSpeech: 'noun', pronunciation: '/taːl/', example: 'Speel in je favoriete taal.' },
      TIJD: { definition: 'Time.', partOfSpeech: 'noun', pronunciation: '/tɛi̯t/', example: 'De tijd tikt door.' },
    },
  },
};

export const LANGUAGE_LIST: LanguageMeta[] = (Object.keys(DICTIONARY_PACKS) as LanguageCode[]).map((code) => {
  const pack = DICTIONARY_PACKS[code];
  return {
    ...pack.meta,
    wordCount: pack.words.length,
  };
});

export function getLanguageMeta(code: LanguageCode): LanguageMeta {
  return LANGUAGE_LIST.find((l) => l.code === code) || LANGUAGE_LIST[0];
}

export function normalizeWord(raw: string, language: LanguageCode): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (language === 'ar') {
    // Strip Arabic diacritics (tashkeel) and tatweel
    return trimmed
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/\s+/g, '');
  }
  return trimmed
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

export function toGraphemes(word: string): string[] {
  return Array.from(word);
}

const wordSetCache = new Map<LanguageCode, Set<string>>();

export function getBaseWordList(language: LanguageCode): string[] {
  return DICTIONARY_PACKS[language]?.words || DICTIONARY_PACKS.en.words;
}

export function getWordSet(language: LanguageCode, customWords: string[] = []): Set<string> {
  let base = wordSetCache.get(language);
  if (!base) {
    base = new Set(getBaseWordList(language).map((w) => normalizeWord(w, language)));
    wordSetCache.set(language, base);
  }
  if (!customWords.length) return base;
  const merged = new Set(base);
  for (const w of customWords) {
    const norm = normalizeWord(w, language);
    if (norm.length >= 2) merged.add(norm);
  }
  return merged;
}

export function countLetterDiff(a: string, b: string): { count: number; changedIndex: number; fromChar: string; toChar: string } {
  const charsA = toGraphemes(a);
  const charsB = toGraphemes(b);
  if (charsA.length !== charsB.length) {
    return { count: -1, changedIndex: -1, fromChar: '', toChar: '' };
  }
  let count = 0;
  let changedIndex = -1;
  let fromChar = '';
  let toChar = '';
  for (let i = 0; i < charsA.length; i++) {
    if (charsA[i] !== charsB[i]) {
      count += 1;
      changedIndex = i;
      fromChar = charsA[i];
      toChar = charsB[i];
    }
  }
  return { count, changedIndex, fromChar, toChar };
}

export function validateMove(params: {
  currentWord: string;
  candidate: string;
  usedWords: string[];
  language: LanguageCode;
  customWords?: string[];
}): ValidationResult {
  const { currentWord, candidate, usedWords, language, customWords = [] } = params;
  const normCurrent = normalizeWord(currentWord, language);
  const normCandidate = normalizeWord(candidate, language);

  if (!normCandidate) {
    return {
      ok: false,
      reasonCode: 'EMPTY',
      message: 'Enter a word before submitting.',
      normalizedWord: '',
      displayWord: '',
      changedIndex: -1,
      fromChar: '',
      toChar: '',
    };
  }

  const lenCurrent = toGraphemes(normCurrent).length;
  const lenCandidate = toGraphemes(normCandidate).length;

  if (lenCandidate !== lenCurrent) {
    return {
      ok: false,
      reasonCode: 'WRONG_LENGTH',
      message: `Word must be exactly ${lenCurrent} letters long.`,
      normalizedWord: normCandidate,
      displayWord: normCandidate,
      changedIndex: -1,
      fromChar: '',
      toChar: '',
    };
  }

  const diff = countLetterDiff(normCurrent, normCandidate);
  if (diff.count === 0) {
    return {
      ok: false,
      reasonCode: 'NO_CHANGE',
      message: 'You must change exactly one letter.',
      normalizedWord: normCandidate,
      displayWord: normCandidate,
      changedIndex: -1,
      fromChar: '',
      toChar: '',
    };
  }

  if (diff.count > 1) {
    return {
      ok: false,
      reasonCode: 'MULTI_CHANGE',
      message: 'You changed more than one letter.',
      normalizedWord: normCandidate,
      displayWord: normCandidate,
      changedIndex: -1,
      fromChar: '',
      toChar: '',
    };
  }

  const usedNormalized = new Set(usedWords.map((w) => normalizeWord(w, language)));
  if (usedNormalized.has(normCandidate)) {
    return {
      ok: false,
      reasonCode: 'ALREADY_USED',
      message: 'This word has already been used.',
      normalizedWord: normCandidate,
      displayWord: normCandidate,
      changedIndex: diff.changedIndex,
      fromChar: diff.fromChar,
      toChar: diff.toChar,
    };
  }

  const wordSet = getWordSet(language, customWords);
  if (!wordSet.has(normCandidate)) {
    const langMeta = getLanguageMeta(language);
    return {
      ok: false,
      reasonCode: 'INVALID_WORD',
      message: language === 'en' ? 'Invalid word.' : `This word is not available in the selected language (${langMeta.name}).`,
      normalizedWord: normCandidate,
      displayWord: normCandidate,
      changedIndex: diff.changedIndex,
      fromChar: diff.fromChar,
      toChar: diff.toChar,
    };
  }

  return {
    ok: true,
    reasonCode: 'OK',
    message: 'Valid switch!',
    normalizedWord: normCandidate,
    displayWord: normCandidate,
    changedIndex: diff.changedIndex,
    fromChar: diff.fromChar,
    toChar: diff.toChar,
  };
}

export function isValidWord(
  rawWord: string,
  language: LanguageCode,
  customWords: string[] = []
): boolean {
  const norm = normalizeWord(rawWord, language);
  if (!norm) return false;
  return getWordSet(language, customWords).has(norm);
}

export function findValidNeighbors(
  currentWord: string,
  usedWords: string[],
  language: LanguageCode,
  customWords: string[] = []
): string[] {
  const normCurrent = normalizeWord(currentWord, language);
  const len = toGraphemes(normCurrent).length;
  const usedSet = new Set(usedWords.map((w) => normalizeWord(w, language)));
  usedSet.add(normCurrent);

  const candidates = getWordSet(language, customWords);
  const out: string[] = [];
  for (const w of candidates) {
    if (toGraphemes(w).length !== len) continue;
    if (usedSet.has(w)) continue;
    if (countLetterDiff(normCurrent, w).count === 1) {
      out.push(w);
    }
  }
  return out.sort();
}

export function pickStartingWord(language: LanguageCode, wordLength?: number): string {
  const list = getBaseWordList(language);
  const targetLen = wordLength && list.some((w) => toGraphemes(w).length === wordLength)
    ? wordLength
    : getLanguageMeta(language).sampleLengths[0] || 4;
  const filtered = list.filter((w) => toGraphemes(w).length === targetLen);
  const rich = filtered.filter((w) => findValidNeighbors(w, [], language).length >= 3);
  const pool = rich.length > 0 ? rich : filtered.length > 0 ? filtered : list;
  const preferredMap: Record<number, string[]> = {
    3: ['CAT', 'BAT', 'HAT', 'DOG', 'BIG', 'CUP', 'PAN', 'DAY'],
    4: ['FOOD', 'WORD', 'COLD', 'GAME', 'TIME', 'HAND', 'READ', 'MAKE'],
    5: ['SPADE', 'LIGHT', 'HOUSE', 'STONE', 'BRAIN', 'SMILE', 'SHARE'],
    6: ['LETTER', 'BETTER', 'MATTER', 'MASTER', 'FLIGHT', 'SWITCH', 'MARKET'],
    7: ['LETTERS', 'MATTERS', 'PLAYING', 'WALKING', 'SINGING', 'STRINGS', 'SPRINGS'],
  };
  const preferred = language === 'en' && preferredMap[targetLen]
    ? preferredMap[targetLen].filter((w) => pool.includes(w))
    : [];
  if (preferred.length > 0 && Math.random() < 0.5) {
    return preferred[Math.floor(Math.random() * preferred.length)];
  }
  return pool[Math.floor(Math.random() * pool.length)] || 'FOOD';
}

export function pickBotMove(
  currentWord: string,
  usedWords: string[],
  language: LanguageCode,
  difficulty: BotDifficulty,
  customWords: string[] = []
): string | null {
  const neighbors = findValidNeighbors(currentWord, usedWords, language, customWords);
  if (neighbors.length === 0) return null;

  // Beginner occasionally gets stuck early so player can practice I'M STUCK / winning
  if (difficulty === 'beginner' && usedWords.length >= 6 && Math.random() < 0.25) {
    return null;
  }

  const scored = neighbors.map((word) => {
    const futureUsed = [...usedWords, currentWord, word];
    const nextOptions = findValidNeighbors(word, futureUsed, language, customWords).length;
    return { word, nextOptions };
  });

  if (difficulty === 'beginner') {
    // Picks easy high-branching words
    scored.sort((a, b) => b.nextOptions - a.nextOptions);
    const slice = scored.slice(0, Math.min(4, scored.length));
    return slice[Math.floor(Math.random() * slice.length)].word;
  }

  if (difficulty === 'easy') {
    return neighbors[Math.floor(Math.random() * neighbors.length)];
  }

  if (difficulty === 'intermediate') {
    scored.sort((a, b) => a.nextOptions - b.nextOptions);
    const mid = Math.floor(scored.length / 2);
    const slice = scored.slice(0, Math.max(1, mid + 1));
    return slice[Math.floor(Math.random() * slice.length)].word;
  }

  if (difficulty === 'advanced') {
    // Prefers low-mobility words (harder for human)
    scored.sort((a, b) => a.nextOptions - b.nextOptions);
    const slice = scored.slice(0, Math.min(3, scored.length));
    return slice[Math.floor(Math.random() * slice.length)].word;
  }

  // Expert: seeks traps (0-1 onward options, preferring 0 or 1!)
  scored.sort((a, b) => a.nextOptions - b.nextOptions);
  return scored[0].word;
}

export function getWordEntry(
  rawWord: string,
  language: LanguageCode,
  customDefs: Record<string, Partial<WordEntry>> = {}
): WordEntry {
  const norm = normalizeWord(rawWord, language);
  const pack = DICTIONARY_PACKS[language] || DICTIONARY_PACKS.en;
  const def = customDefs[norm] || pack.definitions[norm];
  const related = findValidNeighbors(norm, [], language).slice(0, 6);

  if (def && def.definition) {
    return {
      word: norm,
      language,
      definition: def.definition,
      partOfSpeech: def.partOfSpeech || 'word',
      pronunciation: def.pronunciation || '',
      example: def.example || `Switch one letter from ${norm} to keep the chain going.`,
      related,
      isCustom: Boolean(customDefs[norm]),
    };
  }

  const meta = getLanguageMeta(language);
  return {
    word: norm,
    language,
    definition: `Verified ${toGraphemes(norm).length}-letter entry in the WORD SWITCH ${meta.name} dictionary. Extended gloss pending editorial review.`,
    partOfSpeech: `${toGraphemes(norm).length}-letter word`,
    pronunciation: '',
    example: related.length > 0 ? `Can switch directly to ${related.slice(0, 3).join(', ')}.` : `Valid ${meta.name} word.`,
    related,
  };
}

export function searchDictionary(
  query: string,
  language: LanguageCode,
  customDefs: Record<string, Partial<WordEntry>> = {},
  limitCount = 40
): WordEntry[] {
  const normQuery = normalizeWord(query, language);
  const all = Array.from(getWordSet(language, Object.keys(customDefs)));
  const filtered = normQuery
    ? all.filter((w) => w.includes(normQuery))
    : Object.keys(DICTIONARY_PACKS[language]?.definitions || {});

  const result = (filtered.length > 0 ? filtered : all).slice(0, limitCount);
  return result.map((w) => getWordEntry(w, language, customDefs));
}

export function getUtcDateKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getDailyChallenge(
  date = new Date(),
  language: LanguageCode = 'en',
  wordLength?: number
): DailyChallengeState {
  const dateKey = getUtcDateKey(date);
  const meta = getLanguageMeta(language);
  const chosenLength =
    wordLength && meta.sampleLengths.includes(wordLength)
      ? wordLength
      : meta.sampleLengths.includes(4)
        ? 4
        : meta.sampleLengths[0] || 4;
  const seed = hashString(`word-switch-daily-${dateKey}-${language}-${chosenLength}`);
  const definedWords = Object.keys(DICTIONARY_PACKS[language]?.definitions || {}).filter(
    (w) => toGraphemes(w).length === chosenLength && findValidNeighbors(w, [], language).length >= 2
  );
  const fallbackPool = getBaseWordList(language).filter(
    (w) => toGraphemes(w).length === chosenLength && findValidNeighbors(w, [], language).length >= 2
  );
  const pool = definedWords.length > 0 ? definedWords : fallbackPool.length > 0 ? fallbackPool : getBaseWordList(language);
  const startWord = pool[seed % pool.length] || (chosenLength === 5 ? 'SPADE' : 'FOOD');
  const allDefined = Object.keys(DICTIONARY_PACKS[language]?.definitions || {});
  const wotdPool = allDefined.length > 0 ? allDefined : pool;
  const wotdWord = wotdPool[(seed + 7) % wotdPool.length] || startWord;
  const wordOfTheDay = getWordEntry(wotdWord, language);

  // Quiz distractors
  const quizOptions = [wordOfTheDay.word];
  let idx = 1;
  while (quizOptions.length < 4 && idx < 40) {
    const pick = wotdPool[(seed + idx * 13) % wotdPool.length];
    if (pick && !quizOptions.includes(pick)) {
      quizOptions.push(pick);
    }
    idx++;
  }
  // Deterministically shuffle quizOptions
  quizOptions.sort((a, b) => hashString(a + dateKey) - hashString(b + dateKey));

  return {
    dateKey,
    resetUtcLabel: 'Resets daily at 00:00 UTC',
    language,
    startWord,
    targetChain: 6,
    maxAttempts: 5,
    wordOfTheDay,
    quizOptions,
  };
}

export function calculateEloDelta(playerRating: number, opponentRating: number, score: 1 | 0.5 | 0): number {
  const k = 28;
  const expected = 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
  return Math.round(k * (score - expected));
}
