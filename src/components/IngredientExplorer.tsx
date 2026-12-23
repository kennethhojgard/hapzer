import { useMemo, useState } from "react";
import type { Recipe } from "../types";
import { useData, useRecipes, useSuitable, pantryOf } from "../store";
import { isLeftoverDish } from "../lib/leftovers";
import { cap, guessAisle, inPantry } from "../lib/ingredients";
import { ingredientIconSlug } from "../lib/ingredientIcons";
import { IngredientIcon } from "./IngredientIcon";
import { RecipeCard } from "./RecipeCard";
import { Sheet } from "./Sheet";
import { Icon } from "./Icon";
import { ingredientSeason } from "../lib/season";

type Group =
  | "koed"
  | "fjerkrae"
  | "fisk"
  | "groent"
  | "frugt"
  | "mejeri"
  | "kolonial"
  | "broed";

const GROUPS: { id: Group; label: string; chip: string }[] = [
  { id: "koed", label: "Kød", chip: "Kød" },
  { id: "fjerkrae", label: "Fjerkræ", chip: "Fjerkræ" },
  { id: "fisk", label: "Fisk og skaldyr", chip: "Fisk" },
  { id: "groent", label: "Grøntsager og krydderurter", chip: "Grønt" },
  { id: "frugt", label: "Frugt og bær", chip: "Frugt" },
  { id: "mejeri", label: "Mejeri og æg", chip: "Mejeri" },
  { id: "kolonial", label: "Pasta, ris, bønner og nødder", chip: "Kolonial" },
  { id: "broed", label: "Brød", chip: "Brød" },
];

const FOWL = /kylling|kalkun|^and\b|ande|perlehøne/;
const SEA =
  /laks|torsk|sej|rødspætte|helleflynder|pighvar|makrel|sild|tun|rejer|muslinger|kammusling|hummer|krabbe|fisk|kulmule|ørred|blæksprutte|ansjos/;
const FRUIT =
  /æble|pære|citron|lime|appelsin|banan|bær|mango|ananas|melon|granatæble|kiwi|blomme|fersken|abrikos|vindrue|rabarber|dadler|rosiner|svesker|figner/;

function groupOf(name: string): Group | null {
  if (FOWL.test(name)) return "fjerkrae";
  if (SEA.test(name)) return "fisk";
  const aisle = guessAisle(name);
  if (aisle === "koed-fisk") return "koed";
  if (aisle === "frugt-groent") return FRUIT.test(name) ? "frugt" : "groent";
  if (aisle === "mejeri") return "mejeri";
  if (aisle === "broed") return "broed";
  if (aisle === "kolonial" || aisle === "frost") return "kolonial";
  return null;
}

interface Item {
  slug: string;
  label: string;
  group: Group;
  recipes: Recipe[];
}

/** Råvarerne i kogebogen, samlet efter ikon: tryk på en råvare og se retterne med den */
export function IngredientExplorer({
  onOpenRecipe,
}: {
  onOpenRecipe: (id: string) => void;
}) {
  const recipes = useRecipes();
  const suitable = useSuitable();
  const pantry = useData((d) => pantryOf(d.settings));
  const [q, setQ] = useState("");
  const [pick, setPick] = useState<Item | null>(null);
  const [group, setGroup] = useState<Group | null>(null);
  const [season, setSeason] = useState(false);

  const items = useMemo(() => {
    const bySlug = new Map<
      string,
      { names: Map<string, number>; recipes: Map<string, Recipe> }
    >();
    const seenTitle = new Set<string>();
    for (const r of recipes) {
      const t = r.title.toLowerCase();
      if (isLeftoverDish(r) || seenTitle.has(t) || !suitable(r)) continue;
      seenTitle.add(t);
      for (const ing of r.ingredients) {
        if (ing.leftover) continue;
        const name = ing.name.toLowerCase().split(",")[0].trim();
        if (!name || inPantry(name, pantry)) continue;
        const slug = ingredientIconSlug(name);
        if (!slug) continue;
        const e = bySlug.get(slug) ?? { names: new Map(), recipes: new Map() };
        e.names.set(name, (e.names.get(name) ?? 0) + 1);
        e.recipes.set(r.id, r);
        bySlug.set(slug, e);
      }
    }
    const out: Item[] = [];
    for (const [slug, e] of bySlug) {
      if (e.recipes.size < 2) continue;
      // Navnet de fleste retter bruger, fx "kyllingebryst" frem for "kyllingebryst uden skind"
      const label = [...e.names].sort(
        (a, b) => b[1] - a[1] || a[0].length - b[0].length,
      )[0][0];
      const group = groupOf(label);
      if (!group) continue;
      out.push({
        slug,
        label: cap(label),
        group,
        recipes: [...e.recipes.values()],
      });
    }
    return out.sort((a, b) => b.recipes.length - a.recipes.length);
  }, [recipes, suitable, pantry]);

  const needle = q.trim().toLowerCase();
  const month = new Date().getMonth() + 1;
  const inSeason = (i: Item) =>
    !!ingredientSeason(i.label)?.months.includes(month) &&
    (ingredientSeason(i.label)?.months.length ?? 12) < 12;
  const shown = items.filter(
    (i) =>
      (!needle || i.label.toLowerCase().includes(needle)) &&
      (!group || i.group === group) &&
      (!season || inSeason(i)),
  );

  return (
    <>
      <div className="search-row">
        <div className="search-box">
          <Icon name="sog" size={20} />
          <input
            type="search"
            placeholder="Søg efter en råvare, fx porre"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Søg efter en råvare"
          />
          {q && (
            <button
              className="icon-btn small subtle"
              onClick={() => setQ("")}
              aria-label="Ryd søgning"
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </div>
      </div>
      <div className="chip-row scroll" aria-label="Vis">
        <button
          aria-pressed={!group && !season}
          className={`chip${!group && !season ? " on" : ""}`}
          onClick={() => {
            setGroup(null);
            setSeason(false);
          }}
        >
          Alle
        </button>
        <button
          aria-pressed={season}
          className={`chip${season ? " on" : ""}`}
          onClick={() => setSeason(!season)}
        >
          I sæson
        </button>
        {GROUPS.map((g) => (
          <button
            key={g.id}
            aria-pressed={group === g.id}
            className={`chip${group === g.id ? " on" : ""}`}
            onClick={() => setGroup(group === g.id ? null : g.id)}
          >
            {g.chip}
          </button>
        ))}
      </div>
      <p className="subtle">
        {shown.length === items.length
          ? `${items.length} råvarer · tryk og se retterne med dem`
          : `${shown.length} af ${items.length} råvarer`}
      </p>
      {GROUPS.map((g) => {
        const list = shown.filter((i) => i.group === g.id);
        if (!list.length) return null;
        return (
          <section key={g.id} className="ing-group">
            <h3>{g.label}</h3>
            <div className="ing-grid">
              {list.map((i) => (
                <button
                  key={i.slug}
                  className="ing-tile"
                  onClick={() => setPick(i)}
                >
                  <IngredientIcon name={i.label} size="large" />
                  <strong>{i.label}</strong>
                  <small>
                    {i.recipes.length}{" "}
                    {i.recipes.length === 1 ? "ret" : "retter"}
                  </small>
                </button>
              ))}
            </div>
          </section>
        );
      })}
      {!shown.length && (
        <p className="hint">
          {needle
            ? `Ingen råvarer passer på "${q}".`
            : "Ingen råvarer passer på filteret."}
        </p>
      )}
      {pick && (
        <Sheet title={pick.label} onClose={() => setPick(null)}>
          <p className="subtle">
            {pick.recipes.length} {pick.recipes.length === 1 ? "ret" : "retter"}{" "}
            med {pick.label.toLowerCase()}
          </p>
          <div className="card-list">
            {pick.recipes.map((r) => (
              <RecipeCard
                key={r.id}
                recipe={r}
                onClick={() => {
                  setPick(null);
                  onOpenRecipe(r.id);
                }}
              />
            ))}
          </div>
        </Sheet>
      )}
    </>
  );
}
