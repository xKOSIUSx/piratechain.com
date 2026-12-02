(() => {
  const calculator = document.querySelector('#mining-calculator');
  if (!calculator) return;

  const output = calculator.querySelector('output');
  calculator.addEventListener('input', () => {
    output.textContent = '';
    output.removeAttribute('data-estimate');
  });
  calculator.addEventListener('submit', event => {
    event.preventDefault();
    const miner = calculator.elements.namedItem('miner').valueAsNumber;
    const network = calculator.elements.namedItem('network').valueAsNumber;
    const reward = calculator.elements.namedItem('reward').valueAsNumber;
    if (miner > network) {
      output.removeAttribute('data-estimate');
      output.textContent = 'Your hashrate cannot exceed the network total.';
      return;
    }
    const targetBlocksPerDay = 24 * 60; // One block per minute.
    const estimate = (miner / network) * targetBlocksPerDay * reward;
    const amount = new Intl.NumberFormat('en', { maximumSignificantDigits: 5 }).format(estimate);
    output.textContent = `≈ ${amount} ARRR per day`;
    output.setAttribute('data-estimate', '');
  });
  calculator.hidden = false;
})();
