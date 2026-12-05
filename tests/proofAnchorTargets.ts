// The fragment targets on a rendered /proof page: the sticky sub-nav targets,
// the gate simulator, every in-page link target, and every other id in the
// page body (shared links and legacy hashes land on those too).
export function proofAnchorTargetIds(doc: Document): Set<string> {
  const ids = new Set<string>();
  const subNav = doc.querySelector('div.sticky nav');
  if (subNav) {
    for (const a of subNav.querySelectorAll('a[href^="#"]')) ids.add(a.getAttribute('href')!.slice(1));
  }
  ids.add('gate-simulator');
  for (const a of doc.querySelectorAll('#root a[href^="#"]')) {
    const id = a.getAttribute('href')!.slice(1);
    if (id && id !== 'main-content') ids.add(id);
  }
  // Every id in the page body except React-generated ids and form fields: a
  // form id (such as the env-gated newsletter input) exists for its label, not
  // for fragment navigation.
  for (const el of doc.querySelectorAll('#main-content [id]')) {
    if (/^_R|:/.test(el.id)) continue;
    if (el.closest('form') || el.matches('input, select, textarea, button, label')) continue;
    ids.add(el.id);
  }
  return ids;
}
