import { Link } from 'react-router-dom';
export function PrototypeBack({to='/prototypes'}:{to?:string}) {return <Link className="rp-prototype-back" to={to} aria-label="Back to prototypes" title="Back to prototypes">←</Link>}
