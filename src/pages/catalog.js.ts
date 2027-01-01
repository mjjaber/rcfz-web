import { slim } from '../lib/catalog';
export const GET = () => new Response(`export default ${JSON.stringify(slim())};`, { headers: { 'content-type': 'text/javascript' } });
