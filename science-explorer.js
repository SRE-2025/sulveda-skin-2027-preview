'use strict';
(() => {
  const explorer = document.querySelector('[data-science-explorer]');
  if (!explorer) return;
  const controls = explorer.querySelector('[data-science-controls]');
  const buttons = [...explorer.querySelectorAll('[data-science-select]')];
  const panels = [...explorer.querySelectorAll('[data-science-panel]')];
  const announcement = explorer.querySelector('[data-science-announcement]');
  if (!controls || buttons.length !== 3 || panels.length !== 3) return;
  if (!buttons.every(button => panels.some(panel => panel.id === button.getAttribute('aria-controls')))) return;

  const selectStage = (button, announce = true) => {
    const selected = button.dataset.scienceSelect;
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    panels.forEach(panel => { panel.hidden = panel.dataset.sciencePanel !== selected; });
    explorer.dataset.scienceStage = selected;
    if (announce && announcement) {
      const index = buttons.indexOf(button) + 1;
      announcement.textContent = `Stage ${index} of ${buttons.length}: ${button.dataset.scienceLabel}.`;
    }
  };

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => selectStage(button));
    button.addEventListener('keydown', event => {
      let nextIndex;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % buttons.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + buttons.length) % buttons.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = buttons.length - 1;
      else return;
      event.preventDefault();
      buttons[nextIndex].focus();
      selectStage(buttons[nextIndex]);
    });
  });
  selectStage(buttons[0], false);
  explorer.classList.add('science-is-enhanced');
  controls.hidden = false;
})();
