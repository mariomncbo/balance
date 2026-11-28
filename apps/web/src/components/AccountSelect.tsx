import { useId } from "react";
import type { AccountBalance } from "../lib/types";
import { Icon } from "./Icon";

interface Props {
  label: string;
  value: string;
  accounts: AccountBalance[];
  onChange: (id: string) => void;
  allowNone?: boolean;
}

export function AccountSelect({ label, value, accounts, onChange, allowNone }: Props) {
  const id = useId();
  return (
    <div className="b-field">
      <label className="b-label" htmlFor={id}>
        {label}
      </label>
      <div className="select-face">
        <span>{value ? (accounts.find((a) => a.id === value)?.name ?? "") : "Sin cuenta"}</span>
        <Icon name="updown" />
        <select id={id} className="select-native" value={value} onChange={(e) => onChange(e.target.value)}>
          {allowNone && <option value="">Sin cuenta</option>}
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
