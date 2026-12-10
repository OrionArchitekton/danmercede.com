import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// Review finding on #290: the homepage "Open live gate simulator" link routes
// to /proof#gate-simulator, but the scroll reset on navigation always went to
// the top, so the simulator never came into view.
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'https://www.danmercede.com/',
});
const globals = globalThis as Record<string, unknown>;
globals.window = dom.window;
globals.document = dom.window.document;
globals.IS_REACT_ACT_ENVIRONMENT = true;
if (!('navigator' in globalThis)) {
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true, writable: true });
}

const React = await import('react');
const { act } = await import('react');
const { createRoot } = await import('react-dom/client');
const { MemoryRouter, Routes, Route, useNavigate } = await import('react-router-dom');
const { ScrollToTop } = await import('../scrollOnNavigate');

test('navigating to a route with a fragment scrolls to the fragment, not to the top', async () => {
  let navigate!: ReturnType<typeof useNavigate>;
  function Probe() {
    navigate = useNavigate();
    return null;
  }
  const scrolledInto: string[] = [];
  let toTop = 0;
  dom.window.scrollTo = (() => { toTop += 1; }) as typeof dom.window.scrollTo;
  dom.window.HTMLElement.prototype.scrollIntoView = function scrollIntoView(this: HTMLElement) { scrolledInto.push(this.id); };
  const Proof = () => React.createElement('section', { id: 'gate-simulator' }, 'sim');
  const Home = () => React.createElement('p', null, 'home');
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  await act(async () => {
    root.render(React.createElement(MemoryRouter, { initialEntries: ['/'] },
      React.createElement(ScrollToTop), React.createElement(Probe),
      React.createElement(Routes, null,
        React.createElement(Route, { path: '/', element: React.createElement(Home) }),
        React.createElement(Route, { path: '/proof', element: React.createElement(Proof) }),
        React.createElement(Route, { path: '/about', element: React.createElement(Home) }))));
  });
  assert.equal(toTop, 0, 'the first mount never scrolls');
  await act(async () => { navigate('/proof#gate-simulator'); });
  await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
  assert.deepEqual(scrolledInto, ['gate-simulator'], 'the fragment target is scrolled into view');
  assert.equal(toTop, 0, 'no scroll to the top when the fragment target exists');
  await act(async () => { navigate('/about'); });
  await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
  assert.equal(toTop, 1, 'a plain navigation still starts at the top');
  await act(async () => root.unmount());
});

test('a malformed fragment never crashes the page', async () => {
  let navigate!: ReturnType<typeof useNavigate>;
  function Probe() {
    navigate = useNavigate();
    return null;
  }
  dom.window.scrollTo = (() => {}) as typeof dom.window.scrollTo;
  const Page = () => React.createElement('p', { id: 'page' }, 'still here');
  const container = dom.window.document.getElementById('root')!;
  const root = createRoot(container);
  await act(async () => {
    root.render(React.createElement(MemoryRouter, { initialEntries: ['/proof'] },
      React.createElement(ScrollToTop), React.createElement(Probe),
      React.createElement(Routes, null,
        React.createElement(Route, { path: '/proof', element: React.createElement(Page) }),
        React.createElement(Route, { path: '/about', element: React.createElement(Page) }))));
  });
  await act(async () => { navigate('/proof#100%'); });
  await act(async () => { await new Promise((r) => setTimeout(r, 250)); });
  assert.equal(dom.window.document.getElementById('page')?.textContent, 'still here', 'same-page malformed hash');
  await act(async () => { navigate('/about#%E0%A4%A'); });
  await act(async () => { await new Promise((r) => setTimeout(r, 250)); });
  assert.equal(dom.window.document.getElementById('page')?.textContent, 'still here', 'new route with a malformed hash');
  await act(async () => root.unmount());
});
