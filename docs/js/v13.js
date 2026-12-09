/* 1.3: settings window tabs (real screenshots from the app) */
(() => {
  const tabs = document.querySelectorAll('.set-tabs button');
  const panes = document.querySelectorAll('.set-pane');
  tabs.forEach(b => b.addEventListener('click', () => {
    tabs.forEach(x => x.classList.toggle('on', x === b));
    panes.forEach(p => p.classList.toggle('on', p.dataset.pane === b.dataset.tab));
  }));
})();
