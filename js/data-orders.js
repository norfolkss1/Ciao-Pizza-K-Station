// Order Board starter list — day-to-day chiller & store items seen in the Ciao Pizza recipes/prep list.
// Everyone can add items in the app; only the Head Chef (admin) can delete.
export const ORDER_CATS = ['Vegetables & Herbs', 'Fruit', 'Dairy & Eggs', 'Meat & Cured', 'Fish & Seafood', 'Pasta', 'Dry Store', 'Oils & Sauces', 'Tins & Jars', 'Bakery', 'Frozen', 'Drinks & Coffee'];
const L = {
  'Vegetables & Herbs': ['Basil', 'Flat-leaf parsley', 'Sage', 'Thyme', 'Chives', 'Rocket', 'Baby gem', 'Endives', 'Radicchio', 'Celery', 'Carrots', 'Onions', 'Red onions', 'Shallots', 'Garlic', 'Datterini tomatoes', 'Tomatoes', 'Baby tomatoes', 'Mushrooms', 'Spinach', 'Red chillies', 'Jalapeños', 'Cucumber', 'Peppers', 'Fresh truffle'],
  'Fruit': ['Lemons', 'Pineapple', 'Raspberries', 'Mixed red berries', 'Strawberries', 'Grapes', 'Melon'],
  'Dairy & Eggs': ['Fior di latte', 'Mozzarella', 'Burrata', 'Stracciatella', 'Mascarpone', 'Ricotta', 'Parmigiano Reggiano', 'Pecorino Romano', 'Double cream', 'Whole milk', 'Butter', 'Greek yoghurt', 'Eggs', 'Pasteurised egg yolks'],
  'Meat & Cured': ['Minced beef', 'Minced veal', 'Veal topside', 'Chicken breast', 'Beef bacon', 'Parma ham', 'Coppa', 'Spicy salame', '‘Nduja', 'Mortadella', 'Prosciutto cotto', 'Turkey ham'],
  'Fish & Seafood': ['Squid', 'Red prawns'],
  'Pasta': ['Rigatoni', 'Spaghetti', 'Chitarra pasta', 'Pappardelle', 'Lasagne sheets', 'Fresh egg pasta sheets'],
  'Dry Store': ['00 pizza flour', 'Plain flour', 'Cornflour', 'Caster sugar', 'Brown sugar', 'Fine sea salt', 'Flaky salt', 'Black pepper', 'Dried oregano', 'Chilli flakes', 'Nutmeg', 'Breadcrumbs', 'Savoiardi', 'Pine nuts', 'Pistachios', 'Walnuts', 'Smoked chestnuts', 'Gelatine sheets (halal)', 'Cocoa powder', 'Honey'],
  'Oils & Sauces': ['Extra-virgin olive oil', 'Light olive oil', 'Frying oil', 'White balsamic', 'White vinegar', 'Apple cider vinegar', 'Dijon mustard', 'Ketchup', 'Tomato paste', 'Black truffle paste', 'Beef stock', 'Vanilla pods'],
  'Tins & Jars': ['San Marzano tomatoes (tin)', 'Tuna in olive oil', 'Capers', 'Anchovy fillets', 'Artichoke hearts', 'Olives', 'Sweetcorn'],
  'Bakery': ['Ciabatta', 'Soft ciabatta rolls'],
  'Frozen': ['Fries', 'Sweet peas', 'Fruity ice lollies', 'Gelato', 'Lemon sorbet'],
  'Drinks & Coffee': ['Espresso coffee beans', 'Sparkling water']
};
const slug = s => 'o-' + s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const ORDER_ITEMS = Object.entries(L).flatMap(([cat, names]) => names.map(n => ({ id: slug(n), cat, n })));
