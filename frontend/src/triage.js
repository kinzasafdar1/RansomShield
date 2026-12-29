const KEY = 'ransomshield-triage';

export const severityOf = (score) => (score >= 0.9 ? 'high' : score >= 0.5 ? 'medium' : 'low');

export function loadTriage() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}

export function setTriage(id, value) {
    const all = loadTriage();
    if (value) all[id] = value; else delete all[id];
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage unavailable */ }
    return all;
}