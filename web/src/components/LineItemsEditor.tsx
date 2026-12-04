import type { LineItemInput } from '../types';

interface Props {
  items: LineItemInput[];
  onChange: (items: LineItemInput[]) => void;
}

const EMPTY: LineItemInput = {
  description: '',
  quantity: 1,
  unit: '',
  unit_price: 0,
};

export function LineItemsEditor({ items, onChange }: Props) {
  const update = (index: number, patch: Partial<LineItemInput>) => {
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const add = () => onChange([...items, { ...EMPTY }]);

  const remove = (index: number) =>
    onChange(items.filter((_, i) => i !== index));

  return (
    <div className="line-items">
      <div className="line-items__header">
        <span className="line-items__label">Line items</span>
        <button type="button" className="btn btn--ghost" onClick={add}>
          + Add item
        </button>
      </div>

      {items.length === 0 && (
        <p className="hint">No line items yet — add one to get started.</p>
      )}

      {items.map((item, index) => (
        <div className="line-item" key={index}>
          <input
            type="text"
            className="line-item__description"
            placeholder="Description"
            value={item.description}
            onChange={(e) => update(index, { description: e.target.value })}
          />
          <input
            type="number"
            min={0}
            step="any"
            className="line-item__qty"
            placeholder="Qty"
            value={item.quantity}
            onChange={(e) => update(index, { quantity: Number(e.target.value) })}
          />
          <input
            type="text"
            className="line-item__unit"
            placeholder="Unit"
            value={item.unit}
            onChange={(e) => update(index, { unit: e.target.value })}
          />
          <input
            type="number"
            min={0}
            step="any"
            className="line-item__price"
            placeholder="Price ($)"
            value={item.unit_price}
            onChange={(e) => update(index, { unit_price: Number(e.target.value) })}
          />
          <button
            type="button"
            className="btn btn--ghost line-item__remove"
            onClick={() => remove(index)}
            aria-label="Remove item"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
