import Icon from './Icon.jsx';

const STATUS = {
  quarantined: { cls: 'red', label: 'Blocked' },
  blocked: { cls: 'red', label: 'Blocked' },
  allowed: { cls: 'green', label: 'Allowed' },
  flagged: { cls: 'amber', label: 'Suspicious' },
  failed: { cls: 'amber', label: 'Block failed' },
  restored: { cls: 'teal', label: 'Restored' },
};

export const isBlocked = (status) => status === 'quarantined' || status === 'blocked';

export function StatusBadge({ status }) {
  const s = STATUS[status] || { cls: 'teal', label: status };
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

export function ScoreBadge({ score }) {
  const cls = score >= 0.5 ? 'red' : 'green';
  return <span className={`badge ${cls}`}>{score.toFixed(2)}</span>;
}

const SRC = { usb: ['usb', 'USB drive'], email: ['mail', 'Email'], download: ['download', 'Download'], local: ['folder', 'This PC'] };

export function Source({ source }) {
  const [icon, label] = SRC[source] || ['file', source];
  return <span className="src"><Icon name={icon} size={16} />{label}</span>;
}
