// The wordbook: the words the game accepts. A curated list of common English words,
// 3 to 8 letters, written for this game — no borrowed word list. The grid generator plants
// words from this list into the board, so a fresh board always has words to find.
export const WORDS = [
  // 3 letters
  'cat', 'dog', 'sun', 'run', 'fun', 'top', 'map', 'cup', 'hat', 'pen', 'box', 'key', 'egg',
  'ant', 'bee', 'owl', 'fox', 'pig', 'cow', 'hen', 'bat', 'rat', 'bug', 'fly', 'sky', 'sea',
  'red', 'big', 'hot', 'new', 'old', 'far', 'low', 'day', 'now', 'way', 'try', 'ask', 'say',
  'see', 'get', 'put', 'end', 'win', 'joy', 'art', 'car', 'bus', 'bed', 'leg', 'arm', 'eye',
  'ear', 'toe', 'lip', 'tea', 'pie', 'jam', 'ice', 'mud', 'web', 'net', 'pin', 'zoo', 'kid',
  'man', 'boy', 'one', 'two', 'six', 'ten', 'air', 'ash', 'oak', 'elm', 'fig', 'pea', 'oat',
  'rye', 'yam',
  // 4 letters
  'word', 'play', 'game', 'echo', 'link', 'star', 'moon', 'fish', 'bird',
  'tree', 'leaf', 'rain', 'snow', 'wind', 'fire', 'gold', 'song', 'book', 'door', 'wall',
  'road', 'king', 'hero', 'wolf', 'bear', 'lion', 'frog', 'duck', 'goat', 'deer', 'cake',
  'milk', 'rice', 'corn', 'bean', 'soup', 'salt', 'ball', 'kite', 'ship', 'boat', 'bike',
  'bell', 'drum', 'jump', 'swim', 'sing', 'read', 'draw', 'cook', 'fast', 'slow', 'soft',
  'hard', 'warm', 'cool', 'dark', 'deep', 'high', 'blue', 'pink', 'gray', 'home', 'town',
  'farm', 'park', 'shop', 'love', 'hope', 'luck', 'calm', 'brave', 'kind', 'wise', 'true',
  'free', 'safe', 'fair', 'time', 'year', 'week', 'hour', 'night', 'iron', 'silk', 'wool',
  'clay', 'sand', 'rock', 'hill', 'lake', 'tower', 'flute', 'banjo',
  // 5 letters
  'apple', 'grape', 'lemon', 'melon', 'berry', 'peach', 'mango', 'piano', 'flute', 'banjo',
  'dance', 'music', 'ocean', 'river', 'beach', 'forest', 'tower', 'happy', 'smile', 'laugh',
  'dream', 'magic', 'brave', 'quiet', 'eager', 'proud', 'silly', 'funny', 'jolly', 'merry',
  'bread', 'sugar', 'honey', 'spice', 'pizza', 'pasta', 'salad', 'tiger', 'eagle', 'shark',
  'whale', 'snake', 'mouse', 'zebra', 'panda', 'koala', 'camel', 'horse', 'sheep', 'table',
  'chair', 'couch', 'lamp', 'clock', 'phone', 'paper', 'scarf', 'glove', 'boots', 'shirt',
  'dress', 'socks', 'cloud', 'storm', 'sunny', 'windy', 'winter', 'summer', 'spring',
  'world', 'earth', 'space', 'comet', 'light', 'shine', 'spark', 'flame', 'ember', 'frost',
  'pearl', 'coral', 'amber', 'stone', 'chain', 'bridge', 'castle', 'garden', 'market',
  'melody', 'singer', 'island', 'valley',
  // 6 letters
  'guitar', 'violin', 'melody', 'rhythm', 'singer', 'dancer', 'artist', 'planet', 'rocket',
  'comet', 'galaxy', 'cosmos', 'nebula', 'meteor', 'saturn', 'island', 'desert', 'castle',
  'garden', 'market', 'village', 'bridge', 'tunnel', 'forest', 'jungle', 'meadow', 'canyon',
  'winter', 'summer', 'autumn', 'season', 'spring', 'breeze', 'thunder', 'rainbow', 'monkey',
  'rabbit', 'donkey', 'jaguar', 'turtle', 'falcon', 'cheese', 'pencil', 'jacket', 'silver',
  'copper', 'marble', 'crystal', 'velvet', 'clever', 'gentle', 'honest', 'humble', 'loyal',
  'puzzle', 'riddle', 'secret', 'pirate', 'dragon', 'wizard', 'knight', 'banana', 'orange',
  'cherry', 'carrot', 'potato', 'tomato', 'onion', 'garlic', 'pepper', 'celery', 'school',
  'lesson', 'window', 'ladder', 'banana',
  // 7 letters
  'giraffe', 'leopard', 'dolphin', 'penguin', 'sparrow', 'apricot', 'coconut', 'treasure',
  'princess', 'warrior', 'mystery', 'playful', 'patient', 'teacher', 'student', 'kitchen',
  'bedroom', 'glacier', 'prairie', 'journey', 'morning', 'evening', 'sunrise', 'sunset',
  'lantern', 'candle', 'emerald', 'diamond', 'whisper', 'thunder', 'rainbow', 'snowman',
  'popcorn', 'cupcake', 'pancake', 'muffin', 'waffle', 'biscuit', 'elephant', 'kangaroo',
  'butterfly', 'firefly', 'ladybug', 'seahorse', 'starfish', 'backpack', 'notebook',
  'umbrella',
  // 8 letters
  'adventure', 'twilight', 'midnight', 'lightning', 'sapphire', 'elephant', 'kangaroo',
  'butterfly', 'seahorse', 'umbrella', 'chocolate', 'pineapple', 'blueberry', 'raspberry',
  'playground', 'basketball', 'volleyball', 'skateboard', 'motorcycle', 'helicopter',
  'telescope', 'microscope', 'calculator', 'kindness',
];

/** De-duplicated, lower-case word list. */
export const WORD_LIST = [...new Set(WORDS.map((w) => w.toLowerCase()))].filter(
  (w) => w.length >= 3 && w.length <= 8,
);

/** Fast membership test for submitted words. */
export const WORD_SET = new Set(WORD_LIST);

/** Words grouped by first letter, for chain-aware hints and planting. */
export const WORDS_BY_FIRST = new Map();
for (const word of WORD_LIST) {
  const key = word[0];
  if (!WORDS_BY_FIRST.has(key)) WORDS_BY_FIRST.set(key, []);
  WORDS_BY_FIRST.get(key).push(word);
}
