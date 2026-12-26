// Starting data, taken from the party doc. Only used once, when a new party is created.
// After that everything lives in the shared database and is edited in the app.

const item = (name, qty, cat, who, have, note) =>
  ({ name, qty: qty || '', cat, who: who || null, have: !!have, note: note || '' });

const drink = (name, base, ing, note) =>
  ({ name, type: 'drink', base, ing, note: note || '', who: null });

const SEED = {
  rangers: {
    sz: { nick: 'sz', color: 'red' },
    dd: { nick: 'dd', color: 'blue' },
    magda: { nick: 'Magda', color: 'pink' },
  },

  items: [
    // Co już mamy
    item('Triple sec', 'połowa', 'alko', 'sz', true),
    item('Bacardi', 'połowa', 'alko', 'sz', true),
    item('Havana rum ciemny', 'połowa', 'alko', 'sz', true),
    item('Havana rum jasny', 'połowa', 'alko', 'sz', true),
    item('Jägermeister', 'cały', 'alko', 'sz', true),
    item('Wódka wiśniowa', '', 'alko', 'dd', true),
    item('Bitters', '', 'alko', 'sz', true),
    item('Cola', '2 × 1,5 l', 'napoje', 'sz', true),
    item('Blue curaçao (syrop)', 'połowa', 'napoje', 'sz', true),
    item('Syrop cukrowy', '', 'napoje', 'dd', true),
    item('Sok jabłkowy', '3 l', 'napoje', 'dd', true),
    item('Sok grejpfrutowy', '2 l', 'napoje', 'dd', true),
    // Zakupy alko
    item('Tequila silver', '', 'alko'),
    item('Tequila gold', '', 'alko'),
    item('Wódka?', '', 'alko'),
    // Zakupy non alko
    item('Sok z limonki', '0,75', 'napoje', 'dd'),
    item('Sok z cytryny', '0,75', 'napoje', 'dd'),
    item('Grenadyna', '0,75', 'napoje', 'dd'),
    item('Sok żurawinowy', '2', 'napoje', 'magda'),
    item('Sok pomarańczowy', '2', 'napoje', 'magda'),
    item('Sprite', '', 'napoje'),
    item('Piwo imbirowe', '', 'napoje'),
    item('Mięta', '2', 'napoje', 'magda'),
    item('Mięso mielone WOŁOWE', '2 kg', 'jedzenie', null, false, 'najlepiej DUŻO'),
    item('Bułki borgerowe', '12 albo 16', 'jedzenie', null, false, 'im większe, tym lepsze'),
    item('Mix sałat', 'tak z 2 paczki', 'jedzenie'),
    item('Korniszonki', '', 'jedzenie', null, false, 'takie małe mini tyci tyci'),
    item('Pomidory', 'tak kilka', 'jedzenie'),
    item('Ketchup', '', 'jedzenie'),
    item('Majonez', '', 'jedzenie', null, false, 'najlepiej Winiary, ale jak ktoś ma wszczynać wojnę, to może być Kielecki…'),
    item('Zioła prowansalskie / bazylia / oregano', '', 'jedzenie'),
    item('Czosnek zwykły i granulowany', '', 'jedzenie'),
    item('Papryka słodka lub/i ostra', '', 'jedzenie'),
    item('Przyprawa do mięs', '', 'jedzenie'),
  ],

  menu: [
    { name: 'Borgery', type: 'food', base: '', who: null, note: '',
      ing: ['mięso mielone wołowe', 'bułki borgerowe', 'mix sałat', 'korniszonki', 'pomidory',
        'ketchup', 'majonez', 'czosnek', 'papryka', 'zioła', 'przyprawa do mięs'] },

    drink('Margarita', 'Tequila', ['50 ml tequila silver', '20 ml triple sec', '15 ml sok z limonki', 'lód', 'sól na rant (opcjonalnie)']),
    drink('Golden Margarita', 'Tequila', ['tequila gold', 'triple sec', 'limonka', 'sól na rant (opcjonalnie)']),
    drink('Blue Margarita', 'Tequila', ['40 ml tequila', '30 ml blue curaçao', '15 ml triple sec', '20 ml sok z cytryny', 'lód']),
    drink('Tequila Sunrise', 'Tequila', ['60 ml tequila', '120 ml sok pomarańczowy', '20 ml grenadyna', 'kostki lodu']),
    drink('Tequila Sour', 'Tequila', ['tequila', 'cytryna', 'syrop cukrowy']),
    drink('Batanga', 'Tequila', ['50 ml tequila', '15 ml sok z limonki', 'cola do dopełnienia', 'sól na rant', 'kostki lodu']),
    drink('The Jackie Welles', 'Tequila', ['60 ml tequila', '25 ml sok z limonki', '80 ml piwo imbirowe', 'kostki lodu', '5 ml grenadyna (opcjonalnie)'], 'Afterlife, ale z tequilą'),
    drink('Tequila + rum', 'Tequila', ['30 ml tequila', '30 ml rum', '30 ml sok ananasowy', '30 ml sok grejpfrutowy', 'lód']),

    drink('Cuba Libre', 'Rum', ['rum', 'cola', 'limonka']),
    drink('Old Fashioned Cuba Libre', 'Rum', ['60 ml rum', '15 ml Cointreau', '120 ml cola', 'pół limonki', '3 krople bitters pomarańczowy (opcjonalnie)']),
    drink('Daiquiri', 'Rum', ['jasny rum', 'limonka', 'syrop cukrowy']),
    drink('Hemingway Daiquiri', 'Rum', ['jasny rum', 'limonka', 'sok grejpfrutowy'], 'Uproszczony. Klasyk wymaga maraskino, więc to tylko namiastka'),
    drink('Rum Sour', 'Rum', ['rum', 'cytryna', 'syrop cukrowy']),
    drink('Dark ’n’ Stormy', 'Rum', ['ciemny rum', 'piwo imbirowe', 'limonka']),
    drink('Caipirissima', 'Rum', ['rum', 'limonka', 'cukier'], 'Mutacja caipirinhi na rumie'),
    drink('Mai Tai', 'Rum', ['jasny rum', 'ciemny rum', 'triple sec', 'limonka', 'grenadyna'], 'Uproszczony, grenadyna zamiast orgeat'),
    drink('Zombie', 'Rum', ['jasny rum', 'ciemny rum', 'triple sec', 'soki cytrusowe', 'grenadyna'], 'Uproszczony, wszystkie rumy na raz'),
    drink('Planter’s Punch', 'Rum', ['rum', 'sok pomarańczowy', 'grenadyna', 'limonka'], 'Uproszczony'),
    drink('Añejo Highball', 'Rum', ['30 ml dojrzały rum kubański', '30 ml triple sec', '10 ml sok z limonki', '120 ml piwo imbirowe', '2 krople bitters', 'cząstka limonki', 'cząstka pomarańczy', 'lód']),
    drink('Red Kraken', 'Rum', ['50 ml rum Kraken', '15 ml sok z limonki', '80 ml sok ananasowy', '20 ml grenadyna', 'kruszony lód']),
    drink('Coffee Kraken', 'Rum', ['50–60 ml rum Kraken', 'kawa z ekspresu', 'kruszony lód']),

    drink('Wiśniowa Cola', 'Wiśniówka', ['wódka wiśniowa', 'cola', 'cytryna'], 'Prosta, bardzo przyzwoita'),
    drink('Cherry Sour', 'Wiśniówka', ['wódka wiśniowa', 'cytryna', 'syrop cukrowy']),
    drink('Wiśniowy Cosmopolitan', 'Wiśniówka', ['wódka wiśniowa', 'triple sec', 'sok żurawinowy', 'limonka']),

    drink('Jäger Cola', 'Jägermeister', ['Jägermeister', 'cola']),
    drink('Jägermeister z limonką', 'Jägermeister', ['Jägermeister', 'limonka'], 'Shot na czysto, mocno schłodzony'),
  ],
};

// How ingredient text is matched to things on the list. First match wins.
// [key, pattern on lowercase text without Polish accents, name used when adding to the list, category, also satisfied by]
const DICT = [
  ['wisniowka', /wisni/, 'Wódka wiśniowa', 'alko'],
  ['kraken', /kraken|spiced/, 'Rum Kraken (spiced)', 'alko'],
  ['rumC', /rum.*(ciemn|dojrz)|(ciemn|dojrz).*rum/, 'Rum ciemny', 'alko'],
  ['rumJ', /bacardi|rum.*(jasn|bial)|(jasn|bial).*rum/, 'Rum jasny', 'alko'],
  ['rum', /\brum/, 'Rum', 'alko', ['rumC', 'rumJ', 'kraken']],
  ['tGold', /tequil.*gold/, 'Tequila gold', 'alko'],
  ['tSilver', /tequil.*silver/, 'Tequila silver', 'alko'],
  ['tequila', /tequil/, 'Tequila', 'alko', ['tGold', 'tSilver']],
  ['blue', /curacao/, 'Blue curaçao', 'napoje'],
  ['triple', /triple|cointreau|likier.*pomar/, 'Triple sec', 'alko'],
  ['jager', /jager/, 'Jägermeister', 'alko'],
  ['bitters', /bitter/, 'Bitters', 'alko'],
  ['wodka', /wodk/, 'Wódka', 'alko'],
  ['cola', /\bcol[aei]\b|pepsi/, 'Cola', 'napoje'],
  ['sprite', /sprite/, 'Sprite', 'napoje'],
  ['imbir', /imbir|ginger/, 'Piwo imbirowe', 'napoje'],
  ['cytrus', /cytrusow/, 'Sok z limonki', 'napoje', ['limS', 'limF', 'cytS', 'cytF', 'pomS', 'grejp']],
  ['limC', /czastk.*limon/, 'Limonki', 'napoje', ['limF']],
  ['limS', /sok.*limon/, 'Sok z limonki', 'napoje', ['limF']],
  ['limF', /limon/, 'Limonki', 'napoje', ['limS']],
  ['cytS', /sok.*cytryn/, 'Sok z cytryny', 'napoje', ['cytF']],
  ['cytF', /cytryn/, 'Cytryny', 'napoje', ['cytS']],
  ['pomC', /czastk.*pomar/, 'Pomarańcze', 'napoje', ['pomF']],
  ['pomS', /sok.*pomar/, 'Sok pomarańczowy', 'napoje'],
  ['pomF', /pomarancz/, 'Pomarańcze', 'napoje'],
  ['ananas', /ananas/, 'Sok ananasowy', 'napoje'],
  ['grejp', /grejp|grape/, 'Sok grejpfrutowy', 'napoje'],
  ['zurawina', /zurawin/, 'Sok żurawinowy', 'napoje'],
  ['jablko', /jablk/, 'Sok jabłkowy', 'napoje'],
  ['grenadyna', /grenad/, 'Grenadyna', 'napoje'],
  ['cukier', /cukr|cukier/, 'Syrop cukrowy', 'napoje'],
  ['mieta', /\bmiet/, 'Mięta', 'napoje'],
  ['kawa', /\bkaw/, 'Kawa', 'napoje'],
  ['lod', /\blod(u|y)?\b/, 'Lód', 'napoje'],
  ['sol', /\bsol(i)?\b/, 'Sól', 'napoje'],
  ['przyprawa', /przypraw/, 'Przyprawa do mięs', 'jedzenie'],
  ['mieso', /mielon|wolow/, 'Mięso mielone wołowe', 'jedzenie'],
  ['bulki', /\bbul(k|ek)/, 'Bułki borgerowe', 'jedzenie'],
  ['salata', /salat[ay]?\b/, 'Mix sałat', 'jedzenie'],
  ['korniszon', /kornisz/, 'Korniszonki', 'jedzenie'],
  ['pomidor', /pomidor/, 'Pomidory', 'jedzenie'],
  ['ketchup', /ketchup|keczup/, 'Ketchup', 'jedzenie'],
  ['majonez', /majonez/, 'Majonez', 'jedzenie'],
  ['ziola', /\bziol|bazyl|oregano/, 'Zioła', 'jedzenie'],
  ['czosnek', /czosn/, 'Czosnek', 'jedzenie'],
  ['papryka', /papryk/, 'Papryka', 'jedzenie'],
];
