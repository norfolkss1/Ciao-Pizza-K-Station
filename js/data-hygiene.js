// Daily hygiene walk-through. Rounds → areas → checks. Edit freely; ids must stay unique.
export const ROUNDS = [
  { id: 'open', name: 'Opening', icon: '🌅', hint: 'Before PM service' },
  { id: 'mid',  name: 'Mid-service', icon: '🔥', hint: 'During service' },
  { id: 'close', name: 'Closing', icon: '🌙', hint: 'After service' }
];

export const CHECKS = {
  open: [
    { area: 'Pizza section & oven', items: [
      ['op-oven', 'Oven lit, at temperature and floor/deck swept'],
      ['op-pizza-bench', 'Pizza bench, peel and dough trays clean and sanitised'],
      ['op-dough', 'Dough balls tempered, labelled with date'],
      ['op-pizza-fridge', 'Toppings in date, covered and labelled']] },
    { area: 'Pasta section', items: [
      ['op-pasta-water', 'Pasta water and boilers clean, filled and heating'],
      ['op-pasta-prep', 'Sauces, ragù and shared preps labelled and in date'],
      ['op-pasta-bench', 'Bench and boards clean, colour-coded boards in use']] },
    { area: 'Cold section & pass', items: [
      ['op-cold-bench', 'Bench, slicer and boards clean and sanitised'],
      ['op-seafood', 'Raw seafood and meat stored separately below ready-to-eat'],
      ['op-pass', 'Pass, heat lamps and plates clean']] },
    { area: 'Dessert & fridges', items: [
      ['op-dessert', 'Dessert fridge in date, tiramisù and panna cotta covered'],
      ['op-gelato', 'Gelato / sorbet freezer clean, lids on, labelled'] ] },
    { area: 'Walk-in & dry store', items: [
      ['op-walkin', 'Walk-in chiller tidy, FIFO followed, nothing on the floor'],
      ['op-drystore', 'Dry store tidy, off the floor, no pest signs']] },
    { area: 'Personal hygiene & handwash', items: [
      ['op-uniform', 'All staff in clean uniform, hair tied, no jewellery'],
      ['op-handwash', 'Handwash sinks working — soap, paper towel, sanitiser'],
      ['op-firstaid', 'First aid kit complete, blue plasters available'],
      ['op-sanitiser', 'Sanitiser buckets / sprays made up and test strips ready']] }
  ],
  mid: [
    { area: 'During service', items: [
      ['md-handwash', 'Handwashing and glove changes being followed'],
      ['md-cross', 'No cross-contamination (raw vs ready-to-eat, allergen separation)'],
      ['md-hotcold', 'Hot items hot (≥ 63 °C), cold items cold (≤ 5 °C)'],
      ['md-wipe', 'Cloths and sanitiser buckets changed every 2 hours'],
      ['md-floors', 'Floors dry and free of spills'],
      ['md-bins', 'Bins not overflowing, lids closed'],
      ['md-dishpit', 'Dish pit coping — clean plates and cutlery available'],
      ['md-allergen', 'Allergen matrix visible at the pass']] }
  ],
  close: [
    { area: 'Pizza section & oven', items: [
      ['cl-oven', 'Oven cleaned, ash/crumbs removed, safely shut down'],
      ['cl-pizza-bench', 'Bench, peels and boards cleaned and sanitised'],
      ['cl-pizza-store', 'Toppings covered, labelled, back to the fridge']] },
    { area: 'Pasta & cold section', items: [
      ['cl-pasta', 'Boilers drained, bench cleaned, sauces cooled and labelled'],
      ['cl-slicer', 'Slicer stripped, cleaned and sanitised'],
      ['cl-fryer', 'Fryer oil filtered or changed, fryer cleaned and covered']] },
    { area: 'Fridges, freezers & stores', items: [
      ['cl-fifo', 'All food covered, labelled, dated and rotated (FIFO)'],
      ['cl-walkin', 'Walk-in chiller tidy, door fully closed'],
      ['cl-freezers', 'Freezers closed, no ice build-up'],
      ['cl-drystore', 'Dry store closed and tidy']] },
    { area: 'Stewarding & waste', items: [
      ['cl-dishpit', 'Dish pit emptied, machine drained and cleaned'],
      ['cl-bins', 'Bins emptied, washed and re-lined'],
      ['cl-floors', 'Floors swept and mopped, drains clear'],
      ['cl-chem', 'Chemicals locked away, nothing decanted into food containers'],
      ['cl-deep', '__DEEP__']] },
    { area: 'Security & utilities', items: [
      ['cl-gas', 'Gas isolated, equipment switched off'],
      ['cl-lights', 'Extraction and lights off, back door locked']] }
  ]
};

// Deep-clean of the day (stewarding rota), keyed by weekday (0 = Sunday)
export const DEEP_CLEAN = {
  0: 'Deep clean: walk-in chiller shelves, floor and door seals',
  1: 'Deep clean: extraction hood filters and canopy',
  2: 'Deep clean: fryer boil-out and oil change',
  3: 'Deep clean: fridge shelves, seals and drip trays',
  4: 'Deep clean: freezers (defrost check) and dry store shelves',
  5: 'Deep clean: dish pit, machine descale and grease trap',
  6: 'Deep clean: walls, tiles, drains and behind equipment'
};

// Temperature log. max = must not exceed; min = must not be below.
export const TEMP_UNITS = [
  { id: 'walkin', name: 'Walk-in chiller', max: 5 },
  { id: 'pizzafr', name: 'Pizza prep fridge', max: 5 },
  { id: 'pastafr', name: 'Pasta section fridge', max: 5 },
  { id: 'coldfr', name: 'Cold section fridge', max: 5 },
  { id: 'dessertfr', name: 'Dessert fridge', max: 5 },
  { id: 'freezer', name: 'Freezer', max: -18 }
];

export const AREAS = ['Pizza section', 'Pasta section', 'Cold section', 'Dessert', 'Walk-in / stores', 'Dish pit', 'Bins & waste', 'Floors & drains', 'Extraction / oven', 'Staff areas', 'Other'];
export const DEPTS = { engineering: 'Engineering', stewarding: 'Stewarding', kitchen: 'Kitchen' };
