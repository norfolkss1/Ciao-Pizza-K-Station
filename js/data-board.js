// Live order board data — extracted from "Ciao Pizza: Prep List".
// Timing keys (PM shift only): D-1 = day before, PRE = before service. s = made in Shared Preps (links to a shared prep id).
export const SECTIONS = [
  { id: 'shared',   name: 'Shared Preps',   cls: 'c-shared',  note: 'Make first' },
  { id: 'starters', name: 'Starters',       cls: 'c-starters' },
  { id: 'pasta',    name: 'Fresh Pasta',    cls: 'c-pasta' },
  { id: 'pizza',    name: 'Sourdough Pizza',cls: 'c-pizza' },
  { id: 'dessert',  name: 'Dessert',        cls: 'c-dessert' },
  { id: 'kids',     name: 'Kids Menu',      cls: 'c-kids' }
];

const M = (id, n, extra = {}) => ({ id, n, ...extra });

export const DISHES = [
  /* ───────── SHARED PREPS (make first) ───────── */
  { id: 'san-marzano-sauce', sec: 'shared', n: 'San Marzano pizza sauce', rid: 'san-marzano-sauce', comps: [M('made', 'Made, labelled and dated')] },
  { id: 'marinara',          sec: 'shared', n: 'Marinara',                rid: 'marinara',          comps: [M('made', 'Made, labelled and dated')] },
  { id: 'ragu',              sec: 'shared', n: 'Slow beef & veal ragù',   rid: 'ragu',              comps: [M('made', 'Made, labelled and dated')] },
  { id: 'hot-honey',         sec: 'shared', n: 'Hot honey / chilli honey',rid: 'hot-honey',         comps: [M('made', 'Made, labelled and dated')] },
  { id: 'jalapeno-honey',    sec: 'shared', n: 'Jalapeño hot honey',      rid: 'jalapeno-honey',    comps: [M('made', 'Made, labelled and dated')] },
  { id: 'lemon-aioli',       sec: 'shared', n: 'Lemon aioli',             rid: 'lemon-aioli',       comps: [M('made', 'Made, labelled and dated')] },
  { id: 'garlic-aioli',      sec: 'shared', n: 'Garlic aioli',            rid: 'garlic-aioli',      comps: [M('made', 'Made, labelled separately')] },
  { id: 'pesto',             sec: 'shared', n: 'Pesto',                   rid: 'pesto',             comps: [M('made', 'Made, labelled and dated')] },
  { id: 'truffle-cream',     sec: 'shared', n: 'Truffle cream',           rid: 'truffle-cream',     comps: [M('made', 'Made, labelled and dated')] },
  { id: 'stracciatella',     sec: 'shared', n: 'Stracciatella',           rid: 'stracciatella',     comps: [M('made', 'Portioned, labelled and dated')] },
  { id: 'parmesan',          sec: 'shared', n: 'Parmesan, grated',        rid: 'parmesan',          comps: [M('made', 'Grated, labelled and dated')] },
  { id: 'pecorino',          sec: 'shared', n: 'Pecorino Romano, grated', rid: 'pecorino',          comps: [M('made', 'Grated, labelled and dated')] },

  /* ───────── STARTERS ───────── */
  { id: 'burrata', sec: 'starters', n: 'Burrata', rid: 'burrata', comps: [
    M('burrata', 'Puglian burrata, check date and temperature'), M('datterini', 'Datterini, marinated'), M('basil', 'Basil'),
    M('lemon-oil', 'Lemon oil'), M('pistachios', 'Pistachios')] },
  { id: 'fritto-misto', sec: 'starters', n: 'Fritto Misto', rid: 'fritto-misto', comps: [
    M('squid', 'Squid, cleaned and cut'), M('prawns', 'Red prawns, peeled'), M('aioli', 'Lemon aioli', { s: 'lemon-aioli' }),
    M('fryer', 'Fryer oil and batter station')] },
  { id: 'polpette', sec: 'starters', n: 'Polpette di Manzo', rid: 'polpette', comps: [
    M('meatballs', 'Beef & mozzarella meatballs, rolled and cooked'), M('marinara', 'Marinara', { s: 'marinara' }), M('parmesan', 'Parmesan', { s: 'parmesan' })] },
  { id: 'vitello-tonnato', sec: 'starters', n: 'Vitello Tonnato', rid: 'vitello-tonnato', comps: [
    M('veal', 'Veal, roasted, chilled, sliced thin'), M('tuna', 'Tuna cream'), M('capers', 'Crispy capers'), M('onion', 'Red onion'),
    M('celery', 'Celery'), M('chili', 'Pickled chili'), M('croutons', 'Ciabatta croutons')] },
  { id: 'leaves-parmesan', sec: 'starters', n: 'Leaves & Parmesan', rid: 'leaves-parmesan', comps: [
    M('gem', 'Baby gem'), M('endive', 'Endives'), M('radicchio', 'Radicchio'), M('herbs', 'Herbs'),
    M('parmesan', 'Parmesan', { s: 'parmesan' }), M('balsamic', 'White balsamic')] },
  { id: 'cold-cuts', sec: 'starters', n: 'Italian Cold Cut Selection', rid: 'cold-cuts', comps: [
    M('parma', 'Parma ham'), M('coppa', 'Coppa'), M('salami', 'Salami'), M('mortadella', 'Mortadella'), M('ciabatta', 'Ciabatta')] },

  /* ───────── FRESH PASTA ───────── */
  { id: 'rigatoni-gamberi', sec: 'pasta', n: 'Rigatoni Gamberi Rossa', rid: 'rigatoni-gamberi', comps: [
    M('rigatoni', 'Rigatoni'), M('prawns', 'Red prawns'), M('datterini', 'Datterini tomatoes'),
    M('strac', 'Stracciatella', { s: 'stracciatella' }), M('marinara', 'Marinara', { s: 'marinara' }), M('basil', 'Fresh basil')] },
  { id: 'cacio-e-pepe', sec: 'pasta', n: 'Spaghetti Parma Cacio e Pepe', rid: 'cacio-e-pepe', comps: [
    M('chitarra', 'Chitarra pasta'), M('pecorino', 'Pecorino Romano', { s: 'pecorino' }), M('pepper', 'Black pepper'),
    M('parma', 'Parma ham, freshly sliced', { t: 'PRE' })] },
  { id: 'pappardelle-ragu', sec: 'pasta', n: 'Pappardelle al Ragù', rid: 'pappardelle-ragu', comps: [
    M('pappardelle', 'Pappardelle pasta'), M('ragu', 'Slow beef & veal ragù', { s: 'ragu' }),
    M('parmesan', 'Parmesan', { s: 'parmesan' }), M('pesto', 'Pesto', { s: 'pesto' })] },
  { id: 'ravioli', sec: 'pasta', n: 'Ricotta & Spinach Ravioli', rid: 'ravioli', comps: [
    M('ravioli', 'Ravioli, filled'), M('butter', 'Sage brown butter'), M('walnut', 'Walnut'), M('chestnuts', 'Smoked chestnuts')] },
  { id: 'lasagna', sec: 'pasta', n: 'Lasagna alla Bolognese', rid: 'lasagna', comps: [
    M('layers', 'Millefeuille layers, built'), M('ragu', 'Ragù', { s: 'ragu' }), M('mozz', 'Mozzarella'), M('parmesan', 'Parmesan', { s: 'parmesan' })] },

  /* ───────── SOURDOUGH PIZZA ───────── */
  { id: 'pizza-base', sec: 'pizza', n: 'Pizza base station', rid: 'pizza-dough', comps: [
    M('dough', 'Pizza dough, balls proofed'), M('sauce', 'San Marzano sauce', { s: 'san-marzano-sauce' }), M('fior', 'Fior di latte'), M('basil', 'Basil')] },
  { id: 'buffalina', sec: 'pizza', n: 'Buffalina', rid: 'buffalina', comps: [
    M('sauce', 'San Marzano', { s: 'san-marzano-sauce' }), M('fior', 'Fior di latte'), M('basil', 'Basil')] },
  { id: 'diavola', sec: 'pizza', n: 'Diavola', rid: 'diavola', comps: [
    M('salame', 'Spicy salame'), M('nduja', '‘Nduja'), M('honey', 'Hot honey', { s: 'hot-honey' })] },
  { id: 'prosciutto-rucola', sec: 'pizza', n: 'Prosciutto e Rucola', rid: 'prosciutto-rucola', comps: [
    M('ham', 'Cured ham'), M('rocket', 'Rocket'), M('parmesan', 'Parmesan', { s: 'parmesan' })] },
  { id: 'mortadella-pistachio', sec: 'pizza', n: 'Mortadella & Pistachio', rid: 'mortadella-pistachio', comps: [
    M('mortadella', 'Bologna (mortadella)'), M('strac', 'Stracciatella rossa', { s: 'stracciatella' }), M('pistachio', 'Pistachio dust')] },
  { id: 'capricciosa-mare', sec: 'pizza', n: 'Capricciosa di Mare', rid: 'capricciosa-mare', comps: [
    M('prawns', 'Prawns'), M('artichokes', 'Artichokes'), M('mushrooms', 'Mushrooms'), M('olives', 'Olives')] },
  { id: 'boscaiola-bianca', sec: 'pizza', n: 'Boscaiola Bianca', rid: 'boscaiola-bianca', comps: [
    M('funghi', 'Funghi trifolata'), M('truffle', 'Truffle cream', { s: 'truffle-cream' }), M('chives', 'Chives')] },
  { id: 'carbonara-bianca', sec: 'pizza', n: 'Carbonara Bianca', rid: 'carbonara-bianca', comps: [
    M('bacon', 'Beef bacon'), M('egg', 'Egg'), M('pecorino', 'Pecorino Romano', { s: 'pecorino' }), M('pepper', 'Black pepper')] },
  { id: 'nonnas-hawaiian', sec: 'pizza', n: 'Nonna’s Hawaiian', rid: 'nonnas-hawaiian', comps: [
    M('ham', 'Prosciutto cotto'), M('pineapple', 'Roasted pineapple'), M('onions', 'Onions'), M('honey', 'Jalapeño hot honey', { s: 'jalapeno-honey' })] },
  { id: 'pizza-addons', sec: 'pizza', n: 'Add-on toppings and dips', rid: 'pizza-addons', comps: [
    M('truffle', 'Fresh truffle'), M('burrata', 'Burrata'), M('parma', 'Parma ham'), M('chilli', 'Chilli honey', { s: 'hot-honey' }),
    M('trufpar', 'Truffle parmesan'), M('aioli', 'Garlic aioli', { s: 'garlic-aioli' })] },

  /* ───────── DESSERT ───────── */
  { id: 'tiramisu', sec: 'dessert', n: 'Tiramisù', rid: 'tiramisu', comps: [
    M('mascarpone', 'Mascarpone'), M('espresso', 'Espresso'), M('savoiardi', 'Savoiardi'), M('set', 'Set and portion', { t: 'D-1' })] },
  { id: 'panna-cotta', sec: 'dessert', n: 'Panna Cotta', rid: 'panna-cotta', comps: [
    M('pc', 'Vanilla panna cotta', { t: 'D-1' }), M('berries', 'Fresh red berries'), M('coulis', 'Raspberry coulis')] },
  { id: 'lemon-sorbet', sec: 'dessert', n: 'Frozen Lemon Sorbet', rid: 'lemon-sorbet', comps: [
    M('stock', 'Sorbet stock check'), M('basil', 'Fresh basil'), M('peel', 'Candied lemon peel')] },
  { id: 'gelato', sec: 'dessert', n: 'Gelato', rid: 'gelato', comps: [
    M('selection', 'Daily selection'), M('espresso', 'Espresso for affogato')] },

  /* ───────── KIDS MENU ───────── */
  { id: 'k-veal-panino', sec: 'kids', sub: 'Little Bites', n: 'Veal Deal Panino', rid: 'k-veal-panino', comps: [
    M('veal', 'Roasted veal'), M('mozz', 'Mozzarella'), M('tomato', 'Tomato'), M('ciabatta', 'Soft ciabatta')] },
  { id: 'k-meatballs', sec: 'kids', sub: 'Little Bites', n: 'Mamma Mia Meatballs', rid: 'k-meatballs', comps: [
    M('balls', 'Two beef meatballs per portion'), M('sauce', 'Tomato sauce'), M('parmesan', 'Parmesan', { s: 'parmesan' })] },
  { id: 'k-veggie', sec: 'kids', sub: 'Little Bites', n: 'Crunchy Veggie Dippers', rid: 'k-veggie', comps: [
    M('sticks', 'Cucumber, carrot and pepper sticks'), M('tomatoes', 'Baby tomatoes'), M('dip', 'Creamy yoghurt dip')] },
  { id: 'k-tenders', sec: 'kids', sub: 'Little Bites', n: 'Clucky Tenders & Fries', rid: 'k-tenders', comps: [
    M('tenders', 'Chicken tenders, three per portion'), M('fries', 'Fries'), M('ketchup', 'Ketchup')] },
  { id: 'k-dough', sec: 'kids', sub: 'Pizza Kids', n: 'Small dough balls', rid: 'pizza-dough', comps: [M('dough', 'Small dough balls, proofed')] },
  { id: 'k-margherita', sec: 'kids', sub: 'Pizza Kids', n: 'Little Miss Margherita', rid: 'k-margherita', comps: [
    M('sauce', 'San Marzano', { s: 'san-marzano-sauce' }), M('mozz', 'Mozzarella'), M('basil', 'Basil')] },
  { id: 'k-hawaiian', sec: 'kids', sub: 'Pizza Kids', n: 'Hula Hula Hawaiian', rid: 'k-hawaiian', comps: [
    M('sauce', 'Tomato sauce'), M('mozz', 'Mozzarella'), M('ham', 'Turkey ham'), M('pineapple', 'Sweet pineapple')] },
  { id: 'k-bacon', sec: 'kids', sub: 'Pizza Kids', n: 'Bacon Boogie Pizza', rid: 'k-bacon', comps: [
    M('sauce', 'Tomato sauce'), M('mozz', 'Mozzarella'), M('mushrooms', 'Mushrooms'), M('bacon', 'Beef bacon'), M('corn', 'Sweetcorn')] },
  { id: 'k-spaghetti', sec: 'kids', sub: 'Pasta Kids', n: 'Slurpy Spaghetti Bolognese', rid: 'k-spaghetti', comps: [
    M('spaghetti', 'Spaghetti'), M('ragu', 'Slow-cooked beef ragù', { s: 'ragu' }), M('parmesan', 'Parmesan', { s: 'parmesan' })] },
  { id: 'k-rigatoni', sec: 'kids', sub: 'Pasta Kids', n: 'Butter Me Up Rigatoni', rid: 'k-rigatoni', comps: [
    M('rigatoni', 'Rigatoni'), M('butter', 'Butter'), M('ham', 'Turkey ham'), M('peas', 'Sweet peas'), M('parmesan', 'Parmesan', { s: 'parmesan' })] },
  { id: 'k-dolci', sec: 'kids', sub: 'Dolci · one complimentary dessert per child', n: 'Kids dolci', rid: 'k-dolci', comps: [
    M('lolly', 'Fruity ice lolly'), M('fruit', 'Fresh fruit cup')] }
];
