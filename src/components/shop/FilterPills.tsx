import { FILTERS, type Filter } from "./shop.logic";

type Props = { active: Filter; onChoose: (filter: Filter) => void };

export const FilterPills = ({ active, onChoose }: Props) => (
  <div role="group" aria-label="Filter guides" className="shop-filters">
    {FILTERS.map(({ id, label }) => (
      <button key={id} type="button" data-pop aria-pressed={id === active} className="shop-filter" onClick={() => onChoose(id)}>
        {id === active && <span data-filter-fill data-flip-id="shop-filter" className="shop-filter-fill" />}
        <span className="shop-filter-label">{label}</span>
      </button>
    ))}
  </div>
);
