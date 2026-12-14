// Conservative synonym table for medication names.
//
// Keys and values are already in normalized form (see normalizeText in normalize.js: lowercase,
// diacritics and apostrophes removed, other punctuation turned into single spaces).
//
// Rules for adding an entry:
//   1. The key must name exactly the SAME medicine as the value: an international or older
//      name for the same molecule, a spacing/hyphen variant of a brand, a device/pack name of
//      the same product, or a common misspelling that fuzzy matching cannot reach
//      (inputs under 4 characters, or more edits than the fuzzy threshold allows).
//   2. Never map one drug to another. Biosimilars, follow-on products, different salts,
//      different strengths of a combination product, and members of the same class are
//      different medicines. For example "adalimumab-atto" (Amjevita), "adalimumab-adaz"
//      (Hyrimoz) and the other "adalimumab-xxxx" biosimilars are NOT synonyms of Humira,
//      and "insulin glargine-yfgn" (Semglee) is NOT a synonym of Lantus.
//   3. Never map a drug class or condition to a drug ("glp1", "blood thinner", "statin").
//   4. If an entry could plausibly mean two medicines, leave it out: an unmatched name is
//      better than a wrong match.
//
// A synonym only resolves if its value exists as a brand or generic in the catalog passed to
// the engine; otherwise the input stays unmatched.

export const SYNONYMS = new Map([
  // International (INN/BAN) names and older names for the same molecule.
  ['paracetamol', 'acetaminophen'],
  ['salbutamol', 'albuterol'],
  ['adrenaline', 'epinephrine'],
  ['frusemide', 'furosemide'],
  ['lignocaine', 'lidocaine'],
  ['glyceryl trinitrate', 'nitroglycerin'],
  ['ciclosporin', 'cyclosporine'],
  ['aciclovir', 'acyclovir'],
  ['amoxycillin', 'amoxicillin'],
  ['colecalciferol', 'cholecalciferol'],
  ['levothyroxine sodium', 'levothyroxine'],

  // Spacing / hyphen variants of a single brand (the hyphen becomes a space when normalized).
  ['epi pen', 'epipen'],
  ['flex pen', 'flexpen'],

  // Device or presentation names of the same product.
  ['humira pen', 'humira'],
  ['enbrel sureclick', 'enbrel'],
  ['lantus solostar', 'lantus'],
  ['ozempic pen', 'ozempic'],

  // Common lay misspellings. Most single-typo errors are already handled by fuzzy matching;
  // these are listed because they are further from the brand than the fuzzy threshold allows
  // (or because a table entry is cheaper and cannot tie with another name).
  ['zeralto', 'xarelto'],
  ['humeera', 'humira'],
  ['eloquis', 'eliquis'],
])
