import { DECK } from './data-deck.js';
// Ciao Pizza recipe book. Quantities are working drafts built from the prep list and menu descriptions —
// every recipe is flagged DRAFT until the Head Chef confirms it in the app (Admin → open a recipe → "Mark confirmed").
// Each recipe has a main ingredient list + method, and optional sub-recipes (each with its own ingredients, method and YouTube link). Leading numbers scale with the ×-buttons.
// Allergen codes follow the Use Record matrix (14 allergens + yeast) plus P pork, V vegetarian, Vg vegan.
export const ALLERGENS = { G: 'Gluten', D: 'Milk / dairy', E: 'Egg', F: 'Fish', Sh: 'Crustacean', Mo: 'Molluscs', N: 'Tree nut', Pn: 'Peanut', Se: 'Sesame', Soy: 'Soy', Ce: 'Celery', Mu: 'Mustard', Su: 'Sulphites', Lu: 'Lupin', Y: 'Yeast', P: 'Pork', V: 'Vegetarian', Vg: 'Vegan' };
export const REC_CATS = ['Shared Preps', 'Starters', 'Fresh Pasta', 'Sourdough Pizza', 'Dessert', 'Kids Menu'];

const R = (id, n, cat, o) => ({ id, n, cat, draft: true, ...o });

const BASE = [
/* ═══════════ SHARED PREPS ═══════════ */
R('san-marzano-sauce', 'San Marzano pizza sauce', 'Shared Preps', {
  yield: 'about 2.5 L (≈ 35 pizzas)', store: 'Chilled ≤ 5 °C, covered, 3 days', time: 'PM shift', al: ['Vg'],
  ing: ['2.5 kg San Marzano whole peeled tomatoes (1 large tin)', '25 g fine sea salt', '30 ml extra-virgin olive oil', '6 basil leaves'],
  steps: ['Tip the tomatoes into a deep container and crush by hand, or pulse once with a stick blender. Keep some texture — never blend smooth.', 'Stir in salt, oil and torn basil. Taste: it should be sweet and bright. Do not cook.', 'Label with name, date and use-by. Chill. Stir before each service.'],
  note: 'Uncooked sauce — the pizza oven cooks it.' }),
R('marinara', 'Marinara', 'Shared Preps', {
  yield: 'about 2 L', store: 'Chilled ≤ 5 °C, 4 days', time: 'PM shift', al: ['Vg'],
  ing: ['100 ml extra-virgin olive oil', '6 garlic cloves, thinly sliced', '2 kg San Marzano whole peeled tomatoes', '2 tsp dried oregano', '20 g salt', '10 g sugar (only if tomatoes are sharp)', '1 handful basil stalks'],
  steps: ['Warm oil and garlic over low heat until fragrant — do not colour.', 'Add crushed tomatoes, oregano, salt and basil stalks. Simmer gently 25–30 minutes, stirring, until it coats a spoon.', 'Remove stalks, adjust seasoning, cool quickly, label and chill.'],
  note: 'Used on polpette, rigatoni gamberi and as the base of the stracciatella rossa.' }),
R('ragu', 'Slow beef & veal ragù', 'Shared Preps', {
  yield: 'about 3 L (≈ 30 portions)', store: 'Chilled ≤ 5 °C, 4 days · freezes 1 month', time: 'PM shift (long cook – start first)', al: ['D', 'Ce'],
  ing: ['60 ml olive oil', '1 kg minced beef', '500 g minced veal', '300 g onion, fine dice', '200 g carrot, fine dice', '200 g celery, fine dice', '150 g tomato paste', '800 g San Marzano tomatoes, crushed', '1 L beef stock', '2 bay leaves', '200 ml whole milk', '15 g salt', '2 g black pepper'],
  steps: ['Brown the beef and veal hard in batches in a wide pan; do not crowd. Set aside.', 'Sweat onion, carrot and celery in the same pan until soft and sweet (10 min). Add tomato paste and cook 3 minutes.', 'Return meat, add tomatoes, stock, bay, salt and pepper. Bring to a simmer, lid ajar.', 'Cook on the lowest heat 2½–3 hours, stirring every 20 minutes, until rich and thick.', 'Stir in milk, cook 10 more minutes. Remove bay. Cool quickly in shallow trays, label, chill.'],
  note: 'No alcohol used. Feeds pappardelle, lasagna and the kids’ spaghetti bolognese.' }),
R('hot-honey', 'Hot honey / chilli honey', 'Shared Preps', {
  yield: 'about 500 ml', store: 'Ambient in a lidded jar, 2 weeks', time: 'PM shift', al: ['V'],
  ing: ['500 g honey', '3 fresh red chillies, sliced', '10 g chilli flakes', '30 ml white vinegar'],
  steps: ['Warm honey gently to about 60 °C — it should be runny, never boiling.', 'Add chillies, flakes and vinegar. Infuse off the heat for 30 minutes.', 'Pour into a squeeze bottle or jar, label with date.'],
  note: 'Used on Diavola and as the chilli honey add-on.' }),
R('jalapeno-honey', 'Jalapeño hot honey', 'Shared Preps', {
  yield: 'about 500 ml', store: 'Ambient in a lidded jar, 2 weeks', time: 'PM shift', al: ['V'],
  ing: ['500 g honey', '4 fresh jalapeños, sliced with seeds', '20 ml apple cider or white vinegar'],
  steps: ['Warm honey gently to about 60 °C.', 'Add jalapeños and vinegar; infuse off the heat 30 minutes.', 'Bottle, label with date. Keep separate from the chilli honey — different heat.'],
  note: 'Used on Nonna’s Hawaiian.' }),
R('lemon-aioli', 'Lemon aioli', 'Shared Preps', {
  yield: 'about 1 L', store: 'Chilled ≤ 5 °C, 3 days', time: 'PM shift', al: ['E'],
  ing: ['4 pasteurised egg yolks', '1 tsp Dijon mustard', '1 garlic clove, grated', 'zest of 2 lemons and juice of 3', '700 ml light olive oil / neutral oil blend', '8 g salt'],
  steps: ['Whisk yolks, mustard, garlic, zest and half the juice.', 'Add the oil in a very thin stream, whisking constantly, until thick and glossy.', 'Season with salt and remaining juice. Label, date, chill immediately.'],
  note: 'Use pasteurised egg only. Used on fritto misto and as the base of the tuna cream.' }),
R('garlic-aioli', 'Garlic aioli', 'Shared Preps', {
  yield: 'about 1 L', store: 'Chilled ≤ 5 °C, 3 days', time: 'PM shift', al: ['E'],
  ing: ['4 pasteurised egg yolks', '1 tsp Dijon mustard', '3 garlic cloves, grated', '30 ml lemon juice', '700 ml light olive oil / neutral oil blend', '8 g salt'],
  steps: ['Whisk yolks, mustard, garlic and lemon juice.', 'Add oil in a thin stream, whisking, until thick. Season.', 'Label clearly as GARLIC aioli and store separately from lemon aioli.'],
  note: 'Pizza-crust dip / add-on.' }),
R('pesto', 'Pesto', 'Shared Preps', {
  yield: 'about 700 ml', store: 'Chilled ≤ 5 °C under a film of oil, 4 days', time: 'PM shift', al: ['D', 'N', 'V'],
  ing: ['150 g basil leaves', '50 g pine nuts, lightly toasted', '70 g grated Parmesan', '1 garlic clove', '250 ml extra-virgin olive oil', '5 g salt'],
  steps: ['Pulse basil, pine nuts, garlic and a little oil in short bursts to avoid heating the basil.', 'Add Parmesan, remaining oil and salt; pulse to a loose paste.', 'Transfer to a tub, level, cover with a thin layer of oil. Label (contains NUTS).'],
  note: 'Nut allergen — label clearly.' }),
R('truffle-cream', 'Truffle cream', 'Shared Preps', {
  yield: 'about 1 L', store: 'Chilled ≤ 5 °C, 3 days', time: 'PM shift', al: ['D', 'V'],
  ing: ['1 L double cream', '60 g shallot, finely diced', '1 garlic clove', '80 g black truffle paste', '40 g grated Parmesan', '5 g salt', '1 g white pepper'],
  steps: ['Sweat shallot and garlic in a splash of oil until soft, no colour.', 'Add cream and reduce by a quarter until it coats a spoon.', 'Off the heat stir in truffle paste, Parmesan, salt and pepper. Cool quickly, label, chill.'],
  note: 'White base for Boscaiola Bianca.' }),
R('stracciatella', 'Stracciatella', 'Shared Preps', {
  yield: 'about 1.2 kg', store: 'Chilled ≤ 5 °C, 2 days after opening', time: 'PM shift', al: ['D', 'V'],
  ing: ['1 kg stracciatella curd (bought)', '150 ml fresh cream', '6 g salt', '# Stracciatella rossa (for Mortadella & Pistachio)', '600 g stracciatella (from above)', '120 g marinara'],
  steps: ['Check delivery date and temperature (≤ 5 °C). Drain excess whey.', 'Fold cream and salt through the curd; keep it loose and ragged. Portion into labelled tubs.', 'Rossa: gently fold marinara through 600 g of the stracciatella just before use, so it ripples rather than blends.'],
  note: '“Rossa” is read as stracciatella with tomato — confirm with the Head Chef.' }),
R('parmesan', 'Parmesan, grated', 'Shared Preps', {
  yield: 'about 800 g from a 1 kg wedge', store: 'Chilled ≤ 5 °C, covered, 3 days', time: 'PM shift', al: ['D', 'V'],
  ing: ['1 kg Parmigiano Reggiano wedge'],
  steps: ['Cut away the rind (keep it for the ragù pot).', 'Grate fine. Keep in a lidded tub, labelled and dated; use a clean dry spoon only.'],
  note: 'Fine grate for pasta; shave separately for Leaves & Prosciutto e Rucola.' }),
R('pecorino', 'Pecorino Romano, grated', 'Shared Preps', {
  yield: 'about 800 g from a 1 kg wedge', store: 'Chilled ≤ 5 °C, covered, 3 days', time: 'PM shift', al: ['D', 'V'],
  ing: ['1 kg Pecorino Romano wedge'],
  steps: ['Remove rind. Grate very fine — it must melt into a cream for cacio e pepe.', 'Tub, label, date.'],
  note: 'Used on Cacio e Pepe and Carbonara Bianca.' }),

/* ═══════════ STARTERS ═══════════ */
R('burrata', 'Burrata', 'Starters', {
  yield: '1 portion', store: 'Assemble to order', time: 'Marinate datterini D-1', al: ['D', 'N', 'V'],
  ing: ['1 Puglian burrata (125 g)', '6 datterini tomatoes, halved', '3 basil leaves', '10 g pistachios, crushed', '15 ml lemon oil', '# Datterini marinade (batch of 20)', '120 datterini, halved', '60 ml olive oil', '10 ml white balsamic', '3 g salt', '# Lemon oil (batch)', '200 ml extra-virgin olive oil', 'zest of 2 lemons'],
  steps: ['Marinade: toss halved datterini with oil, balsamic and salt; rest at least 1 hour (or D-1). Lemon oil: steep zest in oil for 1 hour, strain.', 'At service check burrata date and temperature (≤ 5 °C). Temper for 10 minutes.', 'Place burrata in the centre of a shallow plate, spoon tomatoes and juices around, drizzle lemon oil.', 'Finish with crushed pistachios, basil and flaky salt.'],
  note: 'Contains tree nuts (pistachio).' }),
R('fritto-misto', 'Fritto Misto', 'Starters', {
  yield: '1 portion', store: 'Fry to order', time: 'Clean squid & peel prawns before service', al: ['G', 'Sh', 'E'],
  ing: ['80 g squid tubes, cleaned, cut into rings', '3 red prawns, peeled (tails on)', '40 g lemon aioli', '1 lemon wedge', 'flaky salt, chopped parsley', '# Light batter (batch of ~20)', '400 g 00 flour', '200 g cornflour', '600 ml ice-cold sparkling water', '10 g salt', 'frying oil, fresh'],
  steps: ['Batter: whisk just before service and keep over ice. Fryer at 180 °C — check the oil is clean.', 'Pat squid and prawns very dry. Dip in batter, shake off excess.', 'Fry 90–120 seconds until pale gold. Drain on paper, season immediately with salt.', 'Serve with lemon wedge, parsley and a ramekin of lemon aioli.'],
  note: 'Fryer used for gluten and shellfish only.' }),
R('polpette', 'Polpette di Manzo', 'Starters', {
  yield: '1 portion (3 meatballs) · batch makes about 30', store: 'Raw mix 24 h chilled; cooked balls 3 days', time: 'Roll and cook before service', al: ['D', 'G', 'E'],
  ing: ['3 meatballs (55 g each)', '80 ml marinara', '10 g grated Parmesan', '1 basil leaf', '# Meatball mix (batch of 30)', '1.2 kg minced beef', '150 g breadcrumbs soaked in 150 ml milk', '2 eggs', '100 g grated Parmesan', '2 garlic cloves, grated', '1 bunch parsley, chopped', '15 g salt, 2 g black pepper', '150 g mozzarella, 1 cm cubes (centre of each ball)'],
  steps: ['Combine mince, soaked breadcrumbs, eggs, Parmesan, garlic, parsley and seasoning — mix lightly.', 'Roll 55 g balls around a cube of mozzarella; seal fully.', 'Roast at 200 °C for 12 minutes to colour, core 75 °C. Cool and chill.', 'To order: simmer 3 balls in hot marinara for 4 minutes, plate with sauce, Parmesan and basil.'],
  note: '' }),
R('vitello-tonnato', 'Vitello Tonnato', 'Starters', {
  yield: '1 portion', store: 'Veal 3 days chilled · tuna cream 2 days', time: 'Veal roasted and chilled D-1', al: ['F', 'E', 'G', 'Ce'],
  ing: ['5 slices roast veal (≈ 70 g), sliced very thin', '40 g tuna cream', '1 tsp crispy capers', '10 g red onion, very thin', '10 g celery, shaved', '3 slices pickled chilli', '3 ciabatta croutons', '# Roast veal (batch)', '1 kg veal topside, tied', '30 ml olive oil, salt, pepper', '# Tuna cream (batch ~600 g)', '200 g tuna in olive oil, drained', '300 g lemon aioli', '3 anchovy fillets', '20 g capers', '30 ml lemon juice', '# Crispy capers & croutons', '30 g dry capers, fried 1–2 min in hot oil', '1 ciabatta, 1 cm cubes, oil and salt, baked 180 °C 8 min'],
  steps: ['Veal (D-1): season, sear on all sides, roast at 160 °C to 58 °C core. Rest, cool, chill overnight wrapped.', 'Tuna cream: blitz tuna, anchovy, capers, lemon and aioli until perfectly smooth. Chill.', 'Slice veal paper-thin on the slicer. Fan on the plate.', 'Spoon tuna cream over, then scatter capers, onion, celery, chilli and croutons.'],
  note: 'Veal core temperature 58 °C then chilled fast. Contains fish and egg.' }),
R('leaves-parmesan', 'Leaves & Parmesan', 'Starters', {
  yield: '1 portion', store: 'Leaves washed and dried, chilled 1 day', time: 'Wash & prep before service', al: ['D', 'V'],
  ing: ['40 g baby gem, torn', '30 g endive, leaves separated', '30 g radicchio, torn', '5 g mixed soft herbs', '20 g Parmesan, shaved', '10 ml white balsamic', '30 ml extra-virgin olive oil', 'pinch of salt'],
  steps: ['Dress leaves and herbs lightly with oil, balsamic and salt just before plating.', 'Pile high on a cold plate, shave Parmesan over generously.'],
  note: 'Keep leaves cold and dry — wet leaves dilute the dressing.' }),
R('cold-cuts', 'Italian Cold Cut Selection', 'Starters', {
  yield: '1 board', store: 'Slice to order or pre-slice ≤ 2 h, covered', time: 'Before service', al: ['P', 'G'],
  ing: ['25 g Parma ham', '25 g coppa', '25 g salami', '25 g mortadella', '2 slices ciabatta, warmed', '10 ml olive oil'],
  steps: ['Slice each meat thin, keeping separate until plating.', 'Fold and drape across a board, spacing the four meats.', 'Serve with warm ciabatta brushed with oil.'],
  note: 'Pork products: confirm mortadella supplier spec (pork or beef).' }),

/* ═══════════ FRESH PASTA ═══════════ */
R('rigatoni-gamberi', 'Rigatoni Gamberi Rossa', 'Fresh Pasta', {
  yield: '1 portion', store: 'Cook to order', time: 'Peel prawns before service', al: ['G', 'Sh', 'D'],
  ing: ['110 g rigatoni', '5 red prawns, peeled', '8 datterini tomatoes, halved', '80 ml marinara', '40 g stracciatella', '3 basil leaves', '½ garlic clove, sliced', '20 ml olive oil'],
  steps: ['Boil rigatoni in well-salted water until al dente (keep a cup of pasta water).', 'Sear prawns in hot oil 1 minute each side; add garlic and datterini for 1 minute.', 'Add marinara, bring to a simmer, toss in pasta with a splash of pasta water; finish on the heat until glossy.', 'Plate, top with stracciatella and basil.'],
  note: '' }),
R('cacio-e-pepe', 'Spaghetti Parma Cacio e Pepe', 'Fresh Pasta', {
  yield: '1 portion', store: 'Cook to order', time: 'Slice Parma ham just before service (PRE)', al: ['G', 'D', 'P', 'E'],
  ing: ['130 g fresh chitarra pasta', '40 g Pecorino Romano, finely grated', '2 g black pepper, coarsely cracked', '3 slices Parma ham (≈ 25 g), freshly sliced', '1 pinch salt in the water only'],
  steps: ['Toast the pepper in a dry pan 30 seconds until fragrant.', 'Mix pecorino with a splash of cool pasta water to a thick paste in a bowl.', 'Cook chitarra 2 minutes; transfer to the pepper pan with a ladle of pasta water. Off the heat, add pecorino paste and toss hard until creamy.', 'Plate in a nest, drape Parma ham over at the pass.'],
  note: 'Never add pecorino over direct heat — it will clump.' }),
R('pappardelle-ragu', 'Pappardelle al Ragù', 'Fresh Pasta', {
  yield: '1 portion', store: 'Cook to order', time: 'Before service', al: ['G', 'D', 'N', 'E'],
  ing: ['130 g fresh pappardelle', '150 g slow beef & veal ragù, hot', '20 g grated Parmesan', '1 tsp pesto'],
  steps: ['Cook pappardelle 2½–3 minutes in boiling salted water.', 'Warm ragù in a pan; add pasta and a splash of pasta water; toss until coated.', 'Plate, finish with Parmesan and a spoon of pesto on top.'],
  note: 'Pesto contains nuts.' }),
R('ravioli', 'Ricotta & Spinach Ravioli', 'Fresh Pasta', {
  yield: '1 portion (6 ravioli) · filling batch makes ≈ 40', store: 'Filled ravioli on semolina, chilled 1 day or frozen', time: 'Fill & fold before service', al: ['G', 'D', 'E', 'N', 'V'],
  ing: ['6 ravioli', '40 g butter', '4 sage leaves', '10 g walnut, toasted & broken', '3 smoked chestnuts, crumbled', '10 g grated Parmesan', '# Filling (batch)', '500 g ricotta, drained overnight', '300 g spinach, wilted & squeezed very dry, chopped', '60 g grated Parmesan', '1 egg yolk', 'nutmeg, salt, pepper', '# Pasta', '1 kg fresh egg pasta sheets (≈ 40 ravioli)'],
  steps: ['Mix filling and check seasoning. Pipe 15 g onto each pasta square, seal with a dab of water, press out air.', 'Cook ravioli 3 minutes in barely simmering water.', 'Brown the butter with sage until nutty and golden; add a splash of pasta water.', 'Toss ravioli in the butter, plate, top with walnuts, chestnuts and Parmesan.'],
  note: 'Contains tree nuts (walnut, chestnut).' }),
R('lasagna', 'Lasagna alla Bolognese', 'Fresh Pasta', {
  yield: '1 tray (12 portions)', store: 'Baked tray chilled 2 days · portion and regenerate to order', time: 'Build D-1 or early PM shift', al: ['G', 'D', 'E', 'Ce'],
  ing: ['12 fresh lasagne sheets', '1.2 kg slow beef & veal ragù', '400 g mozzarella, grated', '150 g grated Parmesan'],
  steps: ['Blanch sheets 30 seconds, refresh, lay on cloths.', 'Build in a deep tray: ragù, sheet, mozzarella, Parmesan — repeat for 5 layers. Finish with ragù, mozzarella and Parmesan.', 'Cover and bake 180 °C for 35 minutes; uncover for 10 more until golden. Core 75 °C.', 'Rest 15 minutes, chill if holding. Portion; regenerate 8 minutes at 190 °C to order.'],
  note: 'DRAFT: the prep list shows no béchamel — confirm with the Head Chef if the house lasagna uses it.' }),

/* ═══════════ SOURDOUGH PIZZA ═══════════ */
R('pizza-dough', 'Sourdough pizza dough', 'Sourdough Pizza', {
  yield: '20 balls of 250 g (kids’ balls: 120 g)', store: 'Cold proof 3–4 °C for 18–24 h; 1 day max after tempering', time: 'D-1 (PM shift)', al: ['G', 'Vg'],
  ing: ['2.9 kg 00 pizza flour', '1.9 kg cold water', '65 g fine salt', '290 g active sourdough starter (100% hydration)'],
  steps: ['D-1 PM: mix flour and water 5 minutes, rest 20 minutes (autolyse).', 'Add starter and salt; mix until smooth and elastic (about 10 minutes).', 'Bulk rest 2 hours covered, with two folds at 45-minute intervals.', 'Cut and ball 250 g (120 g for kids); tray, cover, cold proof overnight.', 'Next PM shift: take out at start of shift to temper 2 hours before service. Use within the day.'],
  note: 'Base pizza method: stretch to 30 cm, 70 ml San Marzano sauce, 100 g fior di latte, bake in the oven per spec (roughly 90–120 s at 430 °C), turn halfway, finish with basil.' }),
R('buffalina', 'Buffalina', 'Sourdough Pizza', {
  yield: '1 pizza', store: 'Bake to order', time: 'Base station set before service', al: ['G', 'D', 'V'],
  ing: ['1 dough ball (250 g)', '70 ml San Marzano sauce', '100 g fior di latte, torn', '4 basil leaves', '10 ml extra-virgin olive oil'],
  steps: ['Stretch ball, sauce, scatter fior di latte.', 'Bake until puffed and charred in spots.', 'Finish with fresh basil and a drizzle of oil.'],
  note: 'Name suggests buffalo mozzarella — prep list says fior di latte. Confirm.' }),
R('diavola', 'Diavola', 'Sourdough Pizza', {
  yield: '1 pizza', store: 'Bake to order', time: 'Before service', al: ['G', 'D', 'P'],
  ing: ['1 dough ball (250 g)', '70 ml San Marzano sauce', '100 g fior di latte', '12 slices spicy salame', '20 g ‘nduja, in small dollops', '15 ml hot honey'],
  steps: ['Stretch, sauce, fior di latte. Lay salame and ‘nduja dollops.', 'Bake until the salame cups and crisps.', 'Drizzle hot honey over as it leaves the oven.'],
  note: '' }),
R('prosciutto-rucola', 'Prosciutto e Rucola', 'Sourdough Pizza', {
  yield: '1 pizza', store: 'Bake to order', time: 'Before service', al: ['G', 'D', 'P'],
  ing: ['1 dough ball (250 g)', '70 ml San Marzano sauce', '100 g fior di latte', '4 slices cured ham (≈ 40 g)', '25 g rocket', '20 g shaved Parmesan', '10 ml extra-virgin olive oil'],
  steps: ['Stretch, sauce, fior di latte; bake.', 'Out of the oven, lay ham, pile rocket, shave Parmesan, finish with oil.'],
  note: '' }),
R('mortadella-pistachio', 'Mortadella & Pistachio', 'Sourdough Pizza', {
  yield: '1 pizza', store: 'Bake to order', time: 'Before service', al: ['G', 'D', 'N', 'P'],
  ing: ['1 dough ball (250 g)', '70 ml San Marzano sauce', '6 slices mortadella (≈ 50 g)', '60 g stracciatella rossa', '10 g pistachio dust'],
  steps: ['Stretch ball, sauce, bake until crisp and blistered.', 'Top with torn mortadella and dollops of stracciatella rossa.', 'Finish with pistachio dust.'],
  note: 'DRAFT: base and cheese for this pizza were not specified — confirm. Contains tree nuts.' }),
R('capricciosa-mare', 'Capricciosa di Mare', 'Sourdough Pizza', {
  yield: '1 pizza', store: 'Bake to order', time: 'Before service', al: ['G', 'D', 'Sh'],
  ing: ['1 dough ball (250 g)', '70 ml San Marzano sauce', '100 g fior di latte', '4 prawns, peeled', '3 artichoke hearts, quartered', '30 g mushrooms, sliced', '8 olives, pitted'],
  steps: ['Stretch, sauce, fior di latte. Arrange artichokes, mushrooms and olives.', 'Bake; add prawns for the last 2 minutes (or pre-sear) so they stay tender.', 'Finish with oil and basil.'],
  note: '' }),
R('boscaiola-bianca', 'Boscaiola Bianca', 'Sourdough Pizza', {
  yield: '1 pizza', store: 'Bake to order', time: 'Cook funghi before service', al: ['G', 'D', 'V'],
  ing: ['1 dough ball (250 g)', '60 ml truffle cream', '100 g fior di latte', '50 g funghi trifolata', '1 tsp snipped chives', '# Funghi trifolata (batch)', '500 g mushrooms, sliced', '2 garlic cloves, 1 tbsp thyme leaves', '40 ml olive oil, salt, pepper, parsley'],
  steps: ['Funghi: sauté mushrooms in very hot oil in batches until golden; add garlic, thyme, seasoning and parsley.', 'Stretch ball, spread truffle cream, add fior di latte and funghi.', 'Bake; finish with chives.'],
  note: 'White (bianca) base — no tomato.' }),
R('carbonara-bianca', 'Carbonara Bianca', 'Sourdough Pizza', {
  yield: '1 pizza', store: 'Bake to order', time: 'Before service', al: ['G', 'D', 'E'],
  ing: ['1 dough ball (250 g)', '100 g fior di latte', '40 g beef bacon, diced and pre-crisped', '1 egg (pasteurised if available)', '20 g grated Pecorino Romano', '1 g black pepper'],
  steps: ['Stretch ball; scatter fior di latte and bacon, leaving a small well in the centre.', 'Bake until 60% done, crack the egg into the well, return to finish.', 'Finish with Pecorino and plenty of black pepper.'],
  note: 'DRAFT: confirm egg method (whole egg in oven vs. yolk after bake).' }),
R('nonnas-hawaiian', 'Nonna’s Hawaiian', 'Sourdough Pizza', {
  yield: '1 pizza', store: 'Bake to order', time: 'Roast pineapple before service', al: ['G', 'D', 'P'],
  ing: ['1 dough ball (250 g)', '70 ml San Marzano sauce', '100 g fior di latte', '50 g prosciutto cotto, torn', '50 g roasted pineapple', '20 g red onion, thin', '15 ml jalapeño hot honey', '# Roasted pineapple (batch)', '1 pineapple, 2 cm pieces', '20 g brown sugar'],
  steps: ['Pineapple: toss with sugar, roast 200 °C for 20 minutes until caramelised. Cool.', 'Stretch, sauce, fior di latte, ham, pineapple, onion. Bake.', 'Drizzle jalapeño hot honey on leaving the oven.'],
  note: '' }),
R('pizza-addons', 'Add-on toppings and dips', 'Sourdough Pizza', {
  yield: 'per add-on', store: 'Chilled ≤ 5 °C, labelled', time: 'Before service', al: ['D', 'E', 'P'],
  ing: ['Fresh truffle: 2 g shaved at the table', 'Burrata: 60 g, added after bake', 'Parma ham: 3 slices after bake', 'Chilli honey: 15 ml (see hot honey)', 'Truffle parmesan: 200 g grated Parmesan + 10 g truffle paste, mixed', 'Garlic aioli dip: 40 g ramekin'],
  steps: ['Keep each add-on in its own labelled container at the pass.', 'Add-ons go on after the bake unless the menu says otherwise.'],
  note: 'Garlic aioli contains egg.' }),

/* ═══════════ DESSERT ═══════════ */
R('tiramisu', 'Tiramisù', 'Dessert', {
  yield: '12 portions', store: 'Chilled ≤ 5 °C, 2 days', time: 'Set and portion D-1', al: ['D', 'E', 'G', 'V'],
  ing: ['6 pasteurised egg yolks', '150 g caster sugar', '500 g mascarpone', '300 ml double cream, whipped', '400 ml espresso, cooled', '300 g savoiardi', 'cocoa powder for dusting'],
  steps: ['Whisk yolks and sugar until pale and thick. Fold in mascarpone, then whipped cream.', 'Dip savoiardi quickly in espresso (1 second each side); line a tray.', 'Spread half the cream, repeat layers, finish with a smooth top.', 'Chill overnight (D-1). Portion cold; dust with cocoa at service.'],
  note: 'No alcohol. Use pasteurised yolks.' }),
R('panna-cotta', 'Panna Cotta', 'Dessert', {
  yield: '12 portions', store: 'Chilled ≤ 5 °C, 3 days', time: 'Made D-1', al: ['D', 'V'],
  ing: ['1 L double cream', '250 ml whole milk', '120 g caster sugar', '1 vanilla pod, split', '6 gelatine sheets (halal-certified)', '# Raspberry coulis', '300 g raspberries', '60 g sugar', '10 ml lemon juice', '# To serve', 'fresh red berries, ≈ 30 g per portion'],
  steps: ['Soak gelatine in cold water. Heat cream, milk, sugar and vanilla to just below a simmer.', 'Off the heat, squeeze gelatine and melt in. Strain into moulds or glasses.', 'Set in the fridge overnight (D-1).', 'Coulis: blend raspberries, sugar and lemon; strain. Serve panna cotta with coulis and fresh berries.'],
  note: '' }),
R('lemon-sorbet', 'Frozen Lemon Sorbet', 'Dessert', {
  yield: '1 portion', store: 'Freezer ≤ −18 °C', time: 'Stock check + peel before service', al: ['Vg'],
  ing: ['2 scoops lemon sorbet (≈ 90 g)', '1 basil leaf', '1 tbsp candied lemon peel', '# Candied lemon peel (batch)', 'peel of 4 lemons, in strips', '200 g sugar, 200 ml water'],
  steps: ['Peel: blanch strips 3 times in fresh water, then simmer 30 minutes in sugar syrup. Drain, dry on a rack, cut thin.', 'Check sorbet stock and rotation before service.', 'Scoop into a chilled glass, top with basil and candied peel.'],
  note: '' }),
R('gelato', 'Gelato', 'Dessert', {
  yield: '1 portion', store: 'Freezer ≤ −18 °C', time: 'Before service', al: ['D', 'E', 'V'],
  ing: ['2 scoops gelato of the day (≈ 90 g)', '1 shot hot espresso (affogato only)'],
  steps: ['Rotate the daily selection; check flavours and allergens (nuts) for the day.', 'Affogato: serve one scoop in a glass and pour a shot of hot espresso over at the table.'],
  note: 'Update the allergen label each time the selection changes.' }),

/* ═══════════ KIDS MENU ═══════════ */
R('k-veal-panino', 'Veal Deal Panino', 'Kids Menu', {
  yield: '1 portion', store: 'Assemble to order', time: 'Before service', al: ['G', 'D'],
  ing: ['1 small soft ciabatta roll', '40 g roasted veal, sliced', '30 g mozzarella, sliced', '3 slices tomato'],
  steps: ['Split roll, layer veal, mozzarella and tomato.', 'Warm in the oven 3 minutes until the cheese softens. Cut in half.'],
  note: 'Uses the roast veal from Vitello Tonnato.' }),
R('k-meatballs', 'Mamma Mia Meatballs', 'Kids Menu', {
  yield: '1 portion', store: 'Cook to order', time: 'Before service', al: ['D', 'G', 'E'],
  ing: ['2 beef meatballs (55 g, plain)', '80 ml tomato sauce', '10 g grated Parmesan'],
  steps: ['Simmer meatballs in warm tomato sauce 4 minutes, core 75 °C.', 'Plate with sauce and Parmesan.'],
  note: 'Same mix as Polpette, optional to leave out the mozzarella centre.' }),
R('k-veggie', 'Crunchy Veggie Dippers', 'Kids Menu', {
  yield: '1 portion', store: 'Cut veg chilled 1 day in water-lined box', time: 'Cut before service', al: ['D', 'V'],
  ing: ['4 cucumber sticks', '4 carrot sticks', '4 pepper sticks', '4 baby tomatoes', '50 g creamy yoghurt dip', '# Yoghurt dip (batch)', '300 g Greek yoghurt', '1 tsp lemon juice', 'pinch salt, 1 tsp snipped chives'],
  steps: ['Mix dip ingredients; chill.', 'Arrange sticks and tomatoes in a cup, dip alongside.'],
  note: '' }),
R('k-tenders', 'Clucky Tenders & Fries', 'Kids Menu', {
  yield: '1 portion', store: 'Crumbed tenders chilled 1 day', time: 'Crumb before service', al: ['G', 'E'],
  ing: ['3 chicken tenders (≈ 25 g each)', '150 g fries', '30 g ketchup', '# Coating (batch)', '200 g flour', '3 eggs, beaten', '300 g breadcrumbs', 'salt, paprika'],
  steps: ['Flour, egg, crumb the strips; chill 30 minutes.', 'Fry at 170 °C for 4–5 minutes until golden, core 75 °C.', 'Serve with hot fries and ketchup.'],
  note: '' }),
R('k-margherita', 'Little Miss Margherita', 'Kids Menu', {
  yield: '1 pizza', store: 'Bake to order', time: 'Before service', al: ['G', 'D', 'V'],
  ing: ['1 small dough ball (120 g)', '40 ml San Marzano sauce', '50 g mozzarella', '2 basil leaves'],
  steps: ['Stretch to 18 cm, sauce, mozzarella. Bake until bubbling.', 'Finish with basil; cut in 4.'],
  note: '' }),
R('k-hawaiian', 'Hula Hula Hawaiian', 'Kids Menu', {
  yield: '1 pizza', store: 'Bake to order', time: 'Before service', al: ['G', 'D'],
  ing: ['1 small dough ball (120 g)', '40 ml tomato sauce', '50 g mozzarella', '30 g turkey ham', '30 g sweet pineapple'],
  steps: ['Stretch, sauce, mozzarella, ham and pineapple. Bake; cut in 4.'],
  note: 'Turkey ham — no pork.' }),
R('k-bacon', 'Bacon Boogie Pizza', 'Kids Menu', {
  yield: '1 pizza', store: 'Bake to order', time: 'Before service', al: ['G', 'D'],
  ing: ['1 small dough ball (120 g)', '40 ml tomato sauce', '50 g mozzarella', '20 g mushrooms, sliced', '25 g beef bacon', '20 g sweetcorn'],
  steps: ['Stretch, sauce, mozzarella, then toppings. Bake; cut in 4.'],
  note: 'Beef bacon — no pork.' }),
R('k-spaghetti', 'Slurpy Spaghetti Bolognese', 'Kids Menu', {
  yield: '1 portion', store: 'Cook to order', time: 'Before service', al: ['G', 'D', 'Ce'],
  ing: ['80 g spaghetti', '80 g slow-cooked beef ragù', '10 g grated Parmesan'],
  steps: ['Cook spaghetti; toss in warm ragù with a splash of water.', 'Serve in a bowl with Parmesan.'],
  note: 'Uses the shared ragù.' }),
R('k-rigatoni', 'Butter Me Up Rigatoni', 'Kids Menu', {
  yield: '1 portion', store: 'Cook to order', time: 'Before service', al: ['G', 'D'],
  ing: ['80 g rigatoni', '15 g butter', '25 g turkey ham, diced', '30 g sweet peas', '10 g grated Parmesan'],
  steps: ['Cook rigatoni. Melt butter, warm ham and peas 1 minute.', 'Toss pasta with a splash of pasta water until glossy; finish with Parmesan.'],
  note: 'Turkey ham — no pork.' }),
R('k-dolci', 'Kids dolci', 'Kids Menu', {
  yield: '1 per child', store: 'Ice lollies ≤ −18 °C · fruit cups chilled, made daily', time: 'Before service', al: ['Vg'],
  ing: ['1 fruity ice lolly', '# Fresh fruit cup', '60 g mixed fruit: melon, grapes, strawberries'],
  steps: ['One complimentary dessert per child — lolly or fruit cup.', 'Fruit cups: wash, cut small (grapes halved), portion into cups, lid and chill.'],
  note: 'Cut grapes lengthways for small children.' })
];

// Sub-recipes: elements that need their own recipe and method.
const PATCH = {
  'burrata': {
    ing: ['1 Puglian burrata (125 g)', '6 marinated datterini tomatoes, halved', '3 basil leaves', '10 g pistachios, crushed', '15 ml lemon oil'],
    steps: ['Check burrata date and temperature (≤ 5 °C). Temper for 10 minutes.', 'Place burrata in the centre of a shallow plate, spoon the marinated tomatoes and juices around, drizzle lemon oil.', 'Finish with crushed pistachios, basil and flaky salt.'],
    subs: [
      { n: 'Datterini marinade (batch of 20)', ing: ['120 datterini tomatoes, halved', '60 ml olive oil', '10 ml white balsamic', '3 g salt'], steps: ['Toss halved datterini with oil, balsamic and salt.', 'Rest at least 1 hour (or D-1) so they release their juices.'] },
      { n: 'Lemon oil (batch)', ing: ['200 ml extra-virgin olive oil', 'zest of 2 lemons'], steps: ['Steep the zest in the oil for 1 hour.', 'Strain, bottle, label with date.'] }] },
  'fritto-misto': {
    ing: ['80 g squid tubes, cleaned, cut into rings', '3 red prawns, peeled (tails on)', '40 g lemon aioli', '1 lemon wedge', 'flaky salt, chopped parsley'],
    steps: ['Fryer at 180 °C — check the oil is clean.', 'Pat squid and prawns very dry. Dip in batter, shake off excess.', 'Fry 90–120 seconds until pale gold. Drain on paper, season immediately with salt.', 'Serve with lemon wedge, parsley and a ramekin of lemon aioli.'],
    subs: [{ n: 'Light batter (batch ~20 portions)', ing: ['400 g 00 flour', '200 g cornflour', '600 ml ice-cold sparkling water', '10 g salt'], steps: ['Whisk everything together just before service until barely smooth — a few lumps are fine.', 'Keep the bowl over ice and re-whisk between orders.'] }] },
  'polpette': {
    ing: ['3 cooked meatballs (55 g each)', '80 ml marinara', '10 g grated Parmesan', '1 basil leaf'],
    steps: ['Simmer 3 meatballs in hot marinara for 4 minutes.', 'Plate with sauce, Parmesan and basil.'],
    subs: [{ n: 'Meatball mix (batch of 30)', ing: ['1.2 kg minced beef', '150 g breadcrumbs soaked in 150 ml milk', '2 eggs', '100 g grated Parmesan', '2 garlic cloves, grated', '1 bunch parsley, chopped', '15 g salt', '2 g black pepper', '150 g mozzarella, 1 cm cubes (centre of each ball)'], steps: ['Combine mince, soaked breadcrumbs, eggs, Parmesan, garlic, parsley and seasoning — mix lightly.', 'Roll 55 g balls around a cube of mozzarella; seal fully.', 'Roast at 200 °C for 12 minutes to colour, core 75 °C. Cool and chill.'] }] },
  'vitello-tonnato': {
    ing: ['5 slices roast veal (≈ 70 g), sliced very thin', '40 g tuna cream', '1 tsp crispy capers', '10 g red onion, very thin', '10 g celery, shaved', '3 slices pickled chilli', '3 ciabatta croutons'],
    steps: ['Slice the chilled veal paper-thin on the slicer. Fan on the plate.', 'Spoon tuna cream over, then scatter capers, onion, celery, chilli and croutons.'],
    subs: [
      { n: 'Roast veal (batch) — D-1', ing: ['1 kg veal topside, tied', '30 ml olive oil', 'salt and pepper'], steps: ['Season, sear on all sides.', 'Roast at 160 °C to 58 °C core temperature.', 'Rest, cool, chill overnight wrapped.'] },
      { n: 'Tuna cream (batch ~600 g)', ing: ['200 g tuna in olive oil, drained', '300 g lemon aioli', '3 anchovy fillets', '20 g capers', '30 ml lemon juice'], steps: ['Blitz everything until perfectly smooth.', 'Taste, adjust lemon, chill. Keep 2 days.'] },
      { n: 'Crispy capers & croutons', ing: ['30 g dry capers', '1 ciabatta, 1 cm cubes', 'oil and salt'], steps: ['Capers: fry 1–2 minutes in hot oil until open and crisp; drain.', 'Croutons: toss cubes in oil and salt, bake 180 °C for 8 minutes.'] }] },
  'ravioli': {
    ing: ['6 ravioli', '40 g butter', '4 sage leaves', '10 g walnut, toasted & broken', '3 smoked chestnuts, crumbled', '10 g grated Parmesan', '1 kg fresh egg pasta sheets (≈ 40 ravioli)'],
    steps: ['Pipe 15 g filling onto each pasta square, seal with a dab of water, press out air.', 'Cook ravioli 3 minutes in barely simmering water.', 'Brown the butter with sage until nutty and golden; add a splash of pasta water.', 'Toss ravioli in the butter, plate, top with walnuts, chestnuts and Parmesan.'],
    subs: [{ n: 'Ricotta & spinach filling (batch ≈ 40 ravioli)', ing: ['500 g ricotta, drained overnight', '300 g spinach, wilted & squeezed very dry, chopped', '60 g grated Parmesan', '1 egg yolk', 'nutmeg, salt, pepper'], steps: ['Mix all ingredients until even.', 'Check seasoning, chill, then pipe.'] }] },
  'boscaiola-bianca': {
    ing: ['1 dough ball (250 g)', '60 ml truffle cream', '100 g fior di latte', '50 g funghi trifolata', '1 tsp snipped chives'],
    steps: ['Stretch ball, spread truffle cream, add fior di latte and funghi.', 'Bake; finish with chives.'],
    subs: [{ n: 'Funghi trifolata (batch)', ing: ['500 g mushrooms, sliced', '2 garlic cloves', '1 tbsp thyme leaves', '40 ml olive oil', 'salt, pepper, parsley'], steps: ['Sauté mushrooms in very hot oil in batches until golden.', 'Add garlic, thyme and seasoning; finish with parsley. Cool.'] }] },
  'nonnas-hawaiian': {
    ing: ['1 dough ball (250 g)', '70 ml San Marzano sauce', '100 g fior di latte', '50 g prosciutto cotto, torn', '50 g roasted pineapple', '20 g red onion, thin', '15 ml jalapeño hot honey'],
    steps: ['Stretch, sauce, fior di latte, ham, pineapple, onion. Bake.', 'Drizzle jalapeño hot honey on leaving the oven.'],
    subs: [{ n: 'Roasted pineapple (batch)', ing: ['1 pineapple, 2 cm pieces', '20 g brown sugar'], steps: ['Toss with sugar, roast 200 °C for 20 minutes until caramelised.', 'Cool and store chilled.'] }] },
  'panna-cotta': {
    ing: ['1 portion panna cotta', '2 tbsp raspberry coulis', '30 g fresh red berries'],
    steps: ['Unmould or serve in the glass.', 'Spoon coulis over and top with fresh berries.'],
    subs: [
      { n: 'Vanilla panna cotta (12 portions) — D-1', ing: ['1 L double cream', '250 ml whole milk', '120 g caster sugar', '1 vanilla pod, split', '6 gelatine sheets (halal-certified)'], steps: ['Soak gelatine in cold water. Heat cream, milk, sugar and vanilla to just below a simmer.', 'Off the heat, squeeze gelatine and melt in. Strain into moulds or glasses.', 'Set in the fridge overnight.'] },
      { n: 'Raspberry coulis', ing: ['300 g raspberries', '60 g sugar', '10 ml lemon juice'], steps: ['Blend raspberries, sugar and lemon; strain through a fine sieve.', 'Chill and keep 3 days.'] }] },
  'lemon-sorbet': {
    ing: ['2 scoops lemon sorbet (≈ 90 g)', '1 basil leaf', '1 tbsp candied lemon peel'],
    steps: ['Check sorbet stock and rotation before service.', 'Scoop into a chilled glass, top with basil and candied peel.'],
    subs: [{ n: 'Candied lemon peel (batch)', ing: ['peel of 4 lemons, in strips', '200 g sugar', '200 ml water'], steps: ['Blanch strips 3 times in fresh water.', 'Simmer 30 minutes in the sugar syrup.', 'Drain, dry on a rack, cut thin.'] }] },
  'k-veggie': {
    ing: ['4 cucumber sticks', '4 carrot sticks', '4 pepper sticks', '4 baby tomatoes', '50 g creamy yoghurt dip'],
    steps: ['Arrange sticks and tomatoes in a cup, dip alongside.'],
    subs: [{ n: 'Creamy yoghurt dip (batch)', ing: ['300 g Greek yoghurt', '1 tsp lemon juice', 'pinch of salt', '1 tsp snipped chives'], steps: ['Mix all ingredients; chill.'] }] },
  'k-tenders': {
    ing: ['3 chicken tenders (≈ 25 g each)', '150 g fries', '30 g ketchup'],
    steps: ['Fry tenders at 170 °C for 4–5 minutes until golden, core 75 °C.', 'Serve with hot fries and ketchup.'],
    subs: [{ n: 'Crumb coating (batch)', ing: ['200 g flour', '3 eggs, beaten', '300 g breadcrumbs', 'salt, paprika'], steps: ['Flour, egg, crumb the chicken strips.', 'Chill 30 minutes before frying.'] }] },
  'k-dolci': {
    ing: ['1 fruity ice lolly (or a fresh fruit cup)'],
    steps: ['One complimentary dessert per child — lolly or fruit cup.'],
    subs: [{ n: 'Fresh fruit cup', ing: ['60 g mixed fruit: melon, grapes, strawberries'], steps: ['Wash and cut small (grapes halved lengthways).', 'Portion into cups, lid and chill. Make fresh daily.'] }] },
  'stracciatella': {
    ing: ['1 kg stracciatella curd (bought)', '150 ml fresh cream', '6 g salt'],
    steps: ['Check delivery date and temperature (≤ 5 °C). Drain excess whey.', 'Fold cream and salt through the curd; keep it loose and ragged. Portion into labelled tubs.'],
    subs: [] },
  'parmesan': { n: 'Grana Padano, grated', ing: ['1 kg Grana Padano wedge'], note: 'Grana Padano is used across the Use Record (garlic bread, ravioli, pappardelle, pizzas).' }
};
const PATCHED = BASE.map(r => PATCH[r.id] ? { ...r, ...PATCH[r.id] } : r);
// The Use Record deck is the source of truth: its recipes replace the drafts with the same id and add the new ones.
const DMAP = Object.fromEntries(DECK.map(r => [r.id, r]));
export const RECIPES = [...PATCHED.map(r => DMAP[r.id] || r), ...DECK.filter(r => !PATCHED.some(b => b.id === r.id))];
