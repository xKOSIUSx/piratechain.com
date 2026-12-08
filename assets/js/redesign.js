const mobileMenu = document.querySelector('.mobile-menu');
if (mobileMenu) {
  mobileMenu.addEventListener('click', event => {
    if (event.target.closest('a')) mobileMenu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileMenu.open) {
      mobileMenu.open = false;
      mobileMenu.querySelector('summary').focus();
    }
  });
  const desktop = window.matchMedia('(min-width: 49.01rem)');
  desktop.addEventListener('change', event => {
    if (event.matches) mobileMenu.open = false;
  });
}

const wallets = {
  stashi: { repository: 'PirateNetwork/Stashi-Wallet', installerOnly: true },
  treasureChest: { repository: 'PirateNetwork/pirate', assetType: 'qt' },
  cli: { repository: 'PirateNetwork/pirate', assetType: 'cli' }
};
const releaseRequests = new Map();

async function fetchRelease(repository) {
  const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(7000)
  });
  if (!response.ok) throw new Error('GitHub release unavailable');
  const release = await response.json();
  if (!Array.isArray(release.assets)) throw new Error('Invalid release response');
  return release;
}

function getRelease(repository) {
  if (!releaseRequests.has(repository)) {
    const request = fetchRelease(repository).catch(error => {
      releaseRequests.delete(repository);
      throw error;
    });
    releaseRequests.set(repository, request);
  }
  return releaseRequests.get(repository);
}

function detectDownloadPlatform() {
  const { userAgentData, platform, userAgent, maxTouchPoints } = navigator;
  const os = userAgentData?.platform || platform;
  const device = `${os} ${userAgent}`;

  if (/android/i.test(device)) return 'Android APK';
  if (/\b(?:ios|iphone|ipad|ipod)\b/i.test(device) ||
      (platform === 'MacIntel' && maxTouchPoints > 1)) return 'iOS';
  if (/^win/i.test(os)) return 'Windows';
  if (/^mac/i.test(os)) return 'Mac OS';
  if (/^linux/i.test(os) && !/\bCrOS\b/.test(userAgent)) {
    return /\b(?:aarch64|arm64|armv[78]l?)\b/i.test(`${platform} ${userAgent}`) ? 'ARM Linux' : 'Linux';
  }
  return '';
}

function showDownloads(panel, downloads) {
  const platforms = [...new Set(downloads.map(file => file.os))];
  const label = document.createElement('label');
  label.textContent = 'Platform';
  const select = document.createElement('select');
  const detectedPlatform = detectDownloadPlatform();
  const hasDetectedPlatform = platforms.includes(detectedPlatform);
  if (!hasDetectedPlatform) {
    const prompt = new Option('Select a platform', '');
    prompt.disabled = true;
    select.add(prompt);
  }
  for (const platform of platforms) select.add(new Option(platform, platform));
  select.value = hasDetectedPlatform ? detectedPlatform : '';
  label.append(select);

  const items = document.createElement('ul');
  function showPlatform() {
    items.replaceChildren();
    for (const file of downloads.filter(file => file.os === select.value)) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = file.link;
      link.textContent = file.label;
      link.title = file.name;
      row.append(link);
      items.append(row);
    }
  }
  select.addEventListener('change', showPlatform);
  panel.replaceChildren(label, items);
  showPlatform();
}

for (const picker of document.querySelectorAll('[data-release]')) {
  const wallet = wallets[picker.dataset.release];
  const panel = picker.querySelector('[data-release-files]');
  let state = 'idle';
  picker.hidden = false;
  picker.addEventListener('toggle', async () => {
    if (!picker.open || state !== 'idle') return;
    state = 'loading';
    panel.textContent = 'Checking GitHub for the latest release…';
    try {
      const downloads = walletReleaseTools.releaseLinks(await getRelease(wallet.repository), wallet)
        .filter(file => !file.isResource && file.os !== 'Resources');
      if (!downloads.length) throw new Error('No matching downloads');
      showDownloads(panel, downloads);
      state = 'loaded';
    } catch {
      panel.textContent = 'Open the GitHub release above to see all files. Reopen this list to retry.';
      state = 'idle';
    }
  });
}

function setupDonations() {
  const section = document.querySelector('#crowdfunding');
  if (!section) return;

  const picker = section.querySelector('[data-donation-picker]');
  const currencyPicker = section.querySelector('[data-donation-currency]');
  const currencySummary = currencyPicker.querySelector('summary');
  const currencyValue = section.querySelector('#donation-currency-value');
  const currencyOptions = section.querySelector('.donation-options');
  const network = section.querySelector('#donation-network');
  const networkField = section.querySelector('[data-donation-network-field]');
  const addresses = new Map();
  const choices = new Map();
  const stablecoinNetworks = new Map([
    ['USDT', ['ETH', 'BNB', 'SOL', 'TRX']],
    ['USDC', ['ETH', 'BNB', 'SOL']]
  ]);
  const status = section.querySelector('.donation-status');
  const hint = section.querySelector('[data-donation-hint]');
  const variant = section.querySelector('[data-donation-variant]');
  const qrTemplate = section.querySelector('[data-donation-qr]');
  const qrFigure = qrTemplate.content.firstElementChild.cloneNode(true);
  const qrImage = qrFigure.querySelector('canvas');
  const qrContext = qrImage.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let selectedCurrency;
  let activeCopy;
  let addressAnimation;

  function describeAddress(asset, networkName) {
    return stablecoinNetworks.has(asset) ? `${asset} on ${networkName}` : asset;
  }

  for (const row of section.querySelectorAll('[data-donation-asset]')) {
    const asset = row.dataset.donationAsset;
    const ticker = row.querySelector('.donation-asset strong');
    const networkName = row.querySelector('.donation-asset > div > span').textContent.trim();
    const logo = row.querySelector('.donation-asset-logo');
    const value = row.querySelector('.donation-value');
    const copyAction = row.querySelector('[data-copy-donation]');
    const addressCopy = document.createElement('button');
    addressCopy.type = 'button';
    addressCopy.className = 'address-copy';
    addressCopy.setAttribute('aria-describedby', value.id = `donation-address-${asset.toLowerCase()}`);
    value.replaceWith(addressCopy);
    addressCopy.append(value);

    const recipientDetails = document.createElement('div');
    recipientDetails.className = 'donation-recipient';
    recipientDetails.append(row.querySelector('.donation-row-head'), addressCopy);
    row.append(recipientDetails);
    copyAction.hidden = false;
    addresses.set(asset, { row, ticker, networkName, logo, value, copyAction, addressCopy });
    let resetLabel;

    async function copyAddress() {
      if (row.hidden) return;
      const description = describeAddress(selectedCurrency, networkName);
      const currentCopy = Symbol();
      activeCopy = currentCopy;
      const address = value.textContent.trim();
      clearTimeout(resetLabel);
      copyAction.textContent = 'Copy';

      try {
        await navigator.clipboard.writeText(address);
        if (activeCopy !== currentCopy) return;
        copyAction.textContent = 'Copied';
        resetLabel = setTimeout(() => { copyAction.textContent = 'Copy'; }, 2600);
        status.textContent = '';
      } catch {
        if (activeCopy !== currentCopy) return;
        const selection = window.getSelection();
        if (!selection) {
          status.textContent = `Could not copy. Select the ${description} address and copy it manually.`;
          return;
        }
        const range = document.createRange();
        range.selectNodeContents(value);
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = `${description} address selected. Press Ctrl+C or Command+C to copy.`;
      }
    }

    copyAction.addEventListener('click', copyAddress);
    addressCopy.addEventListener('click', copyAddress);
  }

  function addCurrency(asset, name, logo) {
    const option = document.createElement('button');
    option.type = 'button';

    const label = document.createElement('span');
    label.className = 'currency-label';
    const text = document.createElement('span');
    const ticker = document.createElement('strong');
    ticker.textContent = asset;
    const fullName = document.createElement('small');
    fullName.textContent = name;
    text.append(ticker, ' ', fullName);
    label.append(logo.cloneNode(true), text);
    option.append(label);
    option.addEventListener('click', () => {
      if (asset !== selectedCurrency) changeCurrency(asset);
      closeCurrencyPicker();
    });
    choices.set(asset, option);
    currencyOptions.append(option);
  }

  for (const [asset, { networkName, logo }] of addresses) addCurrency(asset, networkName, logo);
  for (const [asset, name] of [['USDT', 'Tether'], ['USDC', 'USD Coin']]) {
    const logo = document.createElement('img');
    logo.className = 'donation-asset-logo';
    logo.src = `assets/img/donations/${asset.toLowerCase()}.svg`;
    logo.width = 32;
    logo.height = 32;
    logo.alt = '';
    addCurrency(asset, name, logo);
  }

  function showDonationQr(recipient, description) {
    if (!qrContext || typeof window.qrcode !== 'function') return;

    const code = window.qrcode(0, 'M');
    code.addData(recipient.value.textContent.trim());
    code.make();

    const moduleSize = 6;
    const quietZone = 4 * moduleSize;
    const size = code.getModuleCount() * moduleSize + 2 * quietZone;
    qrImage.width = size;
    qrImage.height = size;
    qrImage.setAttribute('aria-label', `${description} donation address QR code`);
    qrContext.fillStyle = 'white';
    qrContext.fillRect(0, 0, size, size);
    qrContext.translate(quietZone, quietZone);
    code.renderTo2dContext(qrContext, moduleSize);

    recipient.row.append(qrFigure);
  }

  function showAddress() {
    const asset = selectedCurrency;
    const availableNetworks = stablecoinNetworks.get(asset);
    const networkCode = network.value;
    const recipient = addresses.get(availableNetworks?.includes(networkCode) ? networkCode : asset);

    addressAnimation?.cancel();
    addressAnimation = undefined;
    activeCopy = undefined;
    status.textContent = '';
    hint.hidden = !recipient;
    variant.hidden = !(asset === 'USDC' && networkCode === 'BNB');
    for (const address of addresses.values()) address.row.hidden = address !== recipient;
    if (!recipient) return;

    const description = describeAddress(asset, recipient.networkName);
    const label = `Copy ${description} donation address`;
    recipient.ticker.textContent = asset;
    recipient.logo.hidden = Boolean(availableNetworks);
    recipient.copyAction.textContent = 'Copy';
    recipient.copyAction.setAttribute('aria-label', label);
    recipient.addressCopy.setAttribute('aria-label', label);
    showDonationQr(recipient, description);
    if (!reduceMotion.matches && typeof recipient.row.animate === 'function') {
      addressAnimation = recipient.row.animate([
        { opacity: .35, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 230, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }
  }

  function changeCurrency(asset) {
    selectedCurrency = asset;
    for (const [code, option] of choices) option.setAttribute('aria-pressed', String(code === asset));
    currencyValue.replaceChildren(choices.get(asset).firstElementChild.cloneNode(true));

    const availableNetworks = stablecoinNetworks.get(asset);
    networkField.hidden = !availableNetworks;
    network.replaceChildren();
    if (availableNetworks) {
      const prompt = new Option('Select a network', '');
      prompt.disabled = true;
      network.add(prompt);
      for (const code of availableNetworks) network.add(new Option(addresses.get(code).networkName, code));
      network.value = '';
    }
    showAddress();
  }

  function closeCurrencyPicker() {
    currencySummary.focus({ preventScroll: true });
    currencyPicker.open = false;
  }

  currencyPicker.addEventListener('keydown', event => {
    if (event.key === 'Escape' && currencyPicker.open) {
      event.preventDefault();
      closeCurrencyPicker();
    }
  });
  currencyPicker.addEventListener('focusout', event => {
    if (event.relatedTarget && !currencyPicker.contains(event.relatedTarget)) currencyPicker.open = false;
  });
  document.addEventListener('click', event => {
    if (!currencyPicker.contains(event.target)) currencyPicker.open = false;
  });
  network.addEventListener('change', showAddress);
  changeCurrency('ARRR');
  section.querySelector('#donation-addresses').setAttribute('data-picker-active', '');
  section.querySelector('[data-donation-network-guide]').hidden = true;
  picker.hidden = false;
}
setupDonations();


const copyButton = document.querySelector('#copy-viewing-key');
if (copyButton) {
  copyButton.addEventListener('click', async () => {
    const command = document.querySelector('#viewing-key-command');
    try {
      await navigator.clipboard.writeText(command.textContent.trim());
      copyButton.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(command);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyButton.textContent = 'Selected. Press Ctrl/Cmd+C to copy.';
    }
  });
}

