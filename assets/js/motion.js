(() => {
  const motionControls = document.querySelectorAll('[data-motion-control]');
  if (motionControls.length) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    for (const control of motionControls) {
      const visual = document.getElementById(control.getAttribute('aria-controls'));
      if (!visual) continue;

      function updateControl() {
        const paused = visual.hasAttribute('data-motion-paused');
        const action = paused ? 'Resume' : 'Pause';
        const label = action + ' ' + control.dataset.motionControl + ' animation';
        control.setAttribute('aria-label', label);
        control.title = label;
        control.hidden = reducedMotion.matches;
      }

      control.addEventListener('click', () => {
        visual.toggleAttribute('data-motion-paused');
        updateControl();
      });
      reducedMotion.addEventListener('change', updateControl);
      visual.classList.add('motion-ready');
      updateControl();
    }
  }
})();
