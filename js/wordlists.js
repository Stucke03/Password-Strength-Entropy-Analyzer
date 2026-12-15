// Curated client-side dictionary of common breached passwords, base words,
// and keyboard adjacency graphs for spatial walk detection.

export const TOP_BREACHED_PASSWORDS = new Set([
  "123456", "password", "12345678", "qwerty", "123456789", "12345", "1234",
  "111111", "1234567", "dragon", "123123", "baseball", "abc123", "football",
  "monkey", "letmein", "696969", "shadow", "master", "666666", "qwertyuiop",
  "123321", "mustang", "1234567890", "michael", "654321", "pussy", "superman",
  "1qaz2wsx", "7777777", "fuckyou", "121212", "000000", "qazwsx", "123qwe",
  "killer", "trustno1", "jordan", "jennifer", "zxcvbnm", "asdfgh", "hunter",
  "buster", "soccer", "harley", "batman", "andrew", "tigger", "sunshine",
  "iloveyou", "fuckme", "2000", "charlie", "robert", "thomas", "hockey",
  "ranger", "daniel", "starwars", "klaster", "112233", "george", "asshole",
  "computer", "michelle", "jessica", "pepper", "1111", "zxcvbn", "555555",
  "11111111", "131313", "freedom", "777777", "pass", "fuck", "maggie",
  "159753", "aaaaaa", "ginger", "princess", "joshua", "cheese", "amanda",
  "summer", "love", "ashley", "6969", "nicole", "chelsea", "biteme",
  "matthew", "access", "yankees", "987654321", "dallas", "austin", "thunder",
  "taylor", "matrix", "william", "corvette", "hello", "martin", "heather",
  "secret", "fucker", "merlin", "diamond", "1234qwer", "gfhjkm", "hammer",
  "silver", "222222", "88888888", "anthony", "justin", "test", "bailey",
  "q1w2e3r4t5", "patrick", "internet", "scooter", "orange", "11111", "golfer",
  "cookie", "richard", "samantha", "bigdog", "guitar", "jackson", "whatever",
  "iceman", "morgan", "star", "123456a", "qwe123", "admin", "welcome",
  "root", "toor", "guest", "default", "changeme", "passw0rd", "p@ssword",
  "p@ssw0rd", "password1", "password123", "qwerty123", "admin123", "letmein1",
  "welcome1", "monkey1", "dragon1", "sunshine1", "iloveyou1", "shadow1",
  "hunter2", "asdfghjkl", "qwerty1", "1q2w3e4r", "1q2w3e4r5t", "zaq12wsx",
  "qazwsxedc", "0987654321", "999999", "888888", "55555", "444444", "333333"
]);

// Ranked common dictionary words (rank 1 = most common)
export const COMMON_WORDS = [
  "password", "admin", "welcome", "login", "secret", "master", "shadow",
  "dragon", "monkey", "sunshine", "princess", "football", "baseball", "soccer",
  "hockey", "superman", "batman", "starwars", "matrix", "freedom", "trust",
  "hunter", "killer", "ranger", "buster", "tigger", "ginger", "pepper",
  "cookie", "cheese", "orange", "silver", "diamond", "hammer", "thunder",
  "summer", "winter", "spring", "autumn", "matrix", "internet", "computer",
  "security", "system", "network", "server", "access", "default", "guest",
  "root", "user", "test", "demo", "sample", "alpha", "bravo", "charlie",
  "delta", "echo", "foxtrot", "golf", "hotel", "india", "juliet", "kilo",
  "lima", "mike", "november", "oscar", "papa", "quebec", "romeo", "sierra",
  "tango", "uniform", "victor", "whiskey", "xray", "yankee", "zulu",
  "love", "iloveyou", "heart", "angel", "baby", "sweet", "honey", "flower",
  "rose", "lily", "daisy", "happy", "smile", "lucky", "magic", "dream",
  "star", "moon", "sun", "sky", "ocean", "river", "mountain", "forest",
  "tiger", "lion", "bear", "wolf", "eagle", "hawk", "shark", "whale",
  "falcon", "phoenix", "knight", "wizard", "ninja", "pirate", "viking",
  "spartan", "warrior", "hero", "legend", "champion", "king", "queen",
  "prince", "duke", "royal", "crown", "gold", "platinum", "bronze", "steel",
  "iron", "copper", "crystal", "emerald", "ruby", "sapphire", "pearl",
  "amber", "jade", "onyx", "cobalt", "crimson", "scarlet", "azure", "violet",
  "purple", "indigo", "yellow", "green", "blue", "black", "white", "grey",
  "gray", "brown", "pink", "coffee", "espresso", "mocha", "latte", "tea",
  "sugar", "spice", "vanilla", "chocolate", "caramel", "cinnamon", "apple",
  "banana", "cherry", "grape", "lemon", "lime", "mango", "peach", "pear",
  "plum", "berry", "melon", "pizza", "burger", "taco", "pasta", "bread",
  "butter", "bacon", "steak", "chicken", "turkey", "salmon", "shrimp",
  "guitar", "piano", "drums", "violin", "music", "rock", "jazz", "blues",
  "metal", "punk", "disco", "techno", "house", "dance", "party", "club",
  "game", "gamer", "player", "level", "quest", "boss", "raid", "guild",
  "sword", "shield", "armor", "arrow", "magic", "spell", "mana", "health",
  "mustang", "camaro", "corvette", "ferrari", "porsche", "lamborghini",
  "honda", "toyota", "ford", "chevy", "dodge", "bmw", "audi", "mercedes",
  "tesla", "subaru", "nissan", "mazda", "jeep", "truck", "harley", "yamaha",
  "suzuki", "kawasaki", "ducati", "bike", "scooter", "rocket", "space",
  "planet", "earth", "mars", "venus", "jupiter", "saturn", "galaxy", "nebula",
  "cosmos", "comet", "meteor", "orbit", "launch", "apollo", "shuttle",
  "michael", "jennifer", "jessica", "ashley", "amanda", "nicole", "chelsea",
  "maggie", "samantha", "heather", "daniel", "robert", "thomas", "george",
  "andrew", "matthew", "joshua", "william", "anthony", "justin", "patrick",
  "richard", "jackson", "martin", "david", "james", "john", "chris", "mark",
  "paul", "kevin", "brian", "steven", "edward", "jason", "ryan", "jacob",
  "nicholas", "eric", "jonathan", "stephen", "larry", "scott", "frank",
  "brandon", "benjamin", "samuel", "gregory", "alexander", "raymond", "jack",
  "dennis", "jerry", "tyler", "aaron", "jose", "adam", "nathan", "henry",
  "douglas", "zachary", "peter", "kyle", "walter", "ethan", "jeremy",
  "dallas", "austin", "chicago", "boston", "seattle", "denver", "miami",
  "atlanta", "phoenix", "vegas", "london", "paris", "tokyo", "berlin",
  "madrid", "rome", "dublin", "sydney", "toronto", "montreal", "newyork",
  "california", "texas", "florida", "colorado", "oregon", "nevada", "arizona",
  "january", "february", "march", "april", "june", "july", "august",
  "september", "october", "november", "december", "monday", "tuesday",
  "wednesday", "thursday", "friday", "saturday", "sunday",
  "hello", "world", "forever", "always", "never", "nothing", "everything",
  "something", "anything", "someone", "anyone", "everyone", "nobody",
  "change", "changeme", "pass", "word", "phrase", "correct", "horse",
  "battery", "staple", "whatever", "freedom", "liberty", "justice", "peace",
  "power", "energy", "force", "spirit", "soul", "mind", "brain", "smart",
  "genius", "clever", "bright", "light", "dark", "night", "midnight",
  "sunrise", "sunset", "twilight", "storm", "rain", "snow", "wind", "fire",
  "water", "earth", "ice", "flame", "blaze", "spark", "flash", "bolt",
  "cobra", "viper", "python", "panther", "jaguar", "cheetah", "leopard",
  "gorilla", "monkey", "panda", "koala", "dolphin", "penguin", "otter",
  "rabbit", "bunny", "puppy", "kitty", "kitten", "horse", "stallion"
];

export const DICTIONARY_RANKS = new Map();
COMMON_WORDS.forEach((word, index) => {
  if (!DICTIONARY_RANKS.has(word)) {
    DICTIONARY_RANKS.set(word, index + 1);
  }
});

// L33t substitution map (normalized character -> possible original letters)
export const L33T_MAP = {
  "4": ["a"],
  "@": ["a"],
  "8": ["b"],
  "(": ["c"],
  "3": ["e"],
  "6": ["g"],
  "9": ["g"],
  "#": ["h"],
  "1": ["i", "l"],
  "!": ["i"],
  "|": ["i", "l"],
  "0": ["o"],
  "5": ["s"],
  "$": ["s"],
  "7": ["t"],
  "+": ["t"],
  "2": ["z"]
};

// QWERTY keyboard rows for spatial walk detection
// Each entry maps a key (lowercase and shifted) to [row, col]
export const QWERTY_COORDS = (() => {
  const rows = [
    ["`~", "1!", "2@", "3#", "4$", "5%", "6^", "7&", "8*", "9(", "0)", "-_", "=+"],
    ["qQ", "wW", "eE", "rR", "tT", "yY", "uU", "iI", "oO", "pP", "[{", "]}", "\\|"],
    ["aA", "sS", "dD", "fF", "gG", "hH", "jJ", "kK", "lL", ";:", "'\""],
    ["zZ", "xX", "cC", "vV", "bB", "nN", "mM", ",<", ".>", "/?"]
  ];
  const map = new Map();
  rows.forEach((row, r) => {
    row.forEach((pair, c) => {
      for (const ch of pair) {
        map.set(ch, { r, c, shifted: ch === pair[1] });
      }
    });
  });
  return map;
})();
