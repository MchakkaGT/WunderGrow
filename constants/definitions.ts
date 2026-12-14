export interface Definition {
  term: string;
  definition: string;
}

// Alphabetical. Terms are matched case-insensitively against lesson body text.
// Longer / more specific terms are matched first (sorted in AnnotatedText).
export const DEFINITIONS: Definition[] = [
  {
    term: 'Tenebrio molitor',
    definition: 'The scientific name for the yellow mealworm — the most commonly farmed species of darkling beetle, valued for its high protein content and fast growth rate.',
  },
  {
    term: 'Tenebrio obscurus',
    definition: 'The dark mealworm — a less-farmed relative of Tenebrio molitor. Similar care requirements but slower-growing and less nutritionally dense.',
  },
  {
    term: 'Tenebrionidae',
    definition: 'The darkling beetle family. Contains over 20,000 species found on every continent except Antarctica, many of which thrive in dry, dark environments.',
  },
  {
    term: 'Coleoptera',
    definition: 'The order of insects containing all beetles. With over 400,000 known species it is the largest order in the animal kingdom — roughly 40% of all insects.',
  },
  {
    term: 'metamorphosis',
    definition: 'The biological process of transformation between life stages. Mealworms undergo complete metamorphosis (holometabolous): egg → larva → pupa → adult beetle.',
  },
  {
    term: 'larvae',
    definition: 'Plural of larva. The worm-like juvenile stage of an insect between egg and pupa. In mealworms this is the farmed stage — it has the highest protein and fat content.',
  },
  {
    term: 'larval',
    definition: 'Relating to the larva (worm-like juvenile) stage of an insect\'s lifecycle.',
  },
  {
    term: 'pupa',
    definition: 'The inactive stage between larva and adult insect. The mealworm larva encases itself while its body completely reorganises internally into a beetle.',
  },
  {
    term: 'pupae',
    definition: 'Plural of pupa. Non-feeding and immobile, pupae are vulnerable to cannibalism and should be separated into their own tray.',
  },
  {
    term: 'substrate',
    definition: 'The bedding material mealworms live and feed in — usually wheat bran or oats at a depth of 2–10 cm. It provides both food and a burrowing environment.',
  },
  {
    term: 'frass',
    definition: 'Mealworm manure mixed with shed exoskeleton fragments. Rich in nitrogen, phosphorus, and potassium — used directly as a high-performance plant fertilizer.',
  },
  {
    term: 'chitin',
    definition: 'A tough natural polymer that forms the insect exoskeleton. Extracted from mealworm shells for use in pharmaceuticals, biodegradable packaging, and cosmetics.',
  },
  {
    term: 'detritivores',
    definition: 'Animals that feed on dead or decaying organic matter. Mealworms are natural detritivores, making them highly effective at converting food scraps and agricultural waste.',
  },
  {
    term: 'exoskeleton',
    definition: 'The hard outer shell of an insect, composed of chitin. It provides structure and protection, and is shed (moulted) multiple times as the larva grows.',
  },
  {
    term: 'molt',
    definition: 'To shed the outer exoskeleton to allow for growth. Mealworm larvae molt 9–20 times over their development, each time emerging slightly larger and softer.',
  },
  {
    term: 'biomass',
    definition: 'The total harvestable mass of living organisms. In mealworm farming, maximising larval biomass before pupation is the primary commercial goal.',
  },
  {
    term: 'aquaculture',
    definition: 'The controlled farming of fish, shellfish, and aquatic plants. Mealworms are used as a sustainable protein substitute for traditional fishmeal in aquaculture diets.',
  },
  {
    term: 'holometabolous',
    definition: 'Undergoing complete metamorphosis with four distinct life stages: egg, larva, pupa, and adult. Beetles, moths, and flies are all holometabolous insects.',
  },
  {
    term: 'ventilation',
    definition: 'Air circulation through the farming container. Essential for preventing excess moisture, mold growth, and ammonia build-up from decomposing frass.',
  },
  {
    term: 'humidity',
    definition: 'The concentration of water vapour in the air. For mealworms, 50–70% relative humidity is optimal — too low causes dehydration, too high causes mold.',
  },
];
