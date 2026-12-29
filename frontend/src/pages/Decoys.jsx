import { useEffect, useState } from 'react';
import { getDecoys } from '../api.js';

export default function Decoys() {
  const [list, setList] = useState([]);
  useEffect(() => { getDecoys().then(setList).catch(() => {}); }, []);

  return (
    <>
      <div className="page-head"><div><h1>Decoys</h1><p className="sub">Fake files that no real program should ever touch.</p></div></div>
      <div className="card">
        <table>
          <thead><tr><th>Folder</th><th>Decoy files</th><th>Last touched</th><th>State</th></tr></thead>
          <tbody>
            {list.map((d) => (
              <tr key={d.folder}>
                <td className="mono">{d.folder}</td>
                <td>{d.count}</td>
                <td>{d.lastTouched || 'Never'}</td>
                <td>{d.lastTouched ? <span className="badge red">Triggered</span> : <span className="badge green">Intact</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
