import { DEPTS, brandPages, cutsOf, deptList, families, inDept } from '../lib/catalog';
import { guides } from '../data/guides';
/** Pages worth jumping to from search: [name, path, what it holds, extra words to match]. */
const places = [
  ...families.map(f => [f.name, `models/${f.id}/`, `${f.all.length} models`, `${f.many} ${f.dept}`]),
  ...deptList.map(d => [DEPTS[d].title, `${d}/`, `${inDept(d).length} items`, '']),
  ...deptList.flatMap(d => Object.entries(DEPTS[d].types).map(([t, n]) => [n, `${d}/${t}/`, inDept(d).filter(p => p.type === t).length, DEPTS[d].title] as const).filter(x => x[2]).map(([n, u, c, w]) => [n, u, `${c} item${c === 1 ? '' : 's'}`, w])),
  ...brandPages.map(b => [b.name, `brands/${b.id}/`, `${b.items.length} items`, '']),
  ...deptList.flatMap(d => cutsOf(d).map(c => [c.title, `${d}/${c.id}/`, `${c.items.length} items`, ''])),
  ...guides.map(g => [g.title, `guides/${g.slug}/`, 'Guide', '']),
];
export const GET = () => new Response(`export default ${JSON.stringify(places)};`, { headers: { 'content-type': 'text/javascript' } });
