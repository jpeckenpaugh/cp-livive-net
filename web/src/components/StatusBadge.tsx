import { titleCase } from '../utils';

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge badge--${status}`} title={titleCase(status)}>
      {titleCase(status)}
    </span>
  );
}
