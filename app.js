const $ = (id) => document.getElementById(id);

const DEFAULT_SETTINGS = {
  bank: 'vpbank',
  rateType: 'transfer',
  fromCurrency: 'USD',
  toCurrency: 'VND',
  corsProxy: '',
  activeTab: 'standard',
  konbiniPreset: 'jp',
  konbiniTargetCurrency: 'VND'
};

let state = {
  settings: { ...DEFAULT_SETTINGS },
  customBanks: [],
  rateData: null,
  expandedKey: null,
  deferredInstallPrompt: null,
  // Stores quantities per preset & item index: { jp: { 0: 2, 1: 1 }, ... }
  konbiniQuantities: {}
};

/**
 * Konbini Presets:
 * Real-world convenience store & everyday tourist price points for top destinations.
 */
const KONBINI_PRESETS = [
  {
    id: 'jp',
    flag: '🇯🇵',
    label: 'Nhật Bản',
    currency: 'JPY',
    storeTag: '7-Eleven · FamilyMart · Lawson',
    taxNote: 'Giá phổ biến đã gồm thuế tiêu dùng 8%–10% tại konbini',
    items: [
      { amount: 120, emoji: '💧', name: 'Nước suối 550ml / Trà xanh đóng chai', note: 'Máy bán hàng tự động & kệ nước' },
      { amount: 160, emoji: '🍙', name: 'Cơm nắm Onigiri cá hồi / cá ngừ', note: 'Bữa sáng gọn nhẹ chuẩn Nhật' },
      { amount: 240, emoji: '🍗', name: 'Gà rán Famichiki / Karaage-kun', note: 'Quầy đồ nóng cạnh quầy thu ngân' },
      { amount: 350, emoji: '🥪', name: 'Sandwich trứng Tamago Sando / Bánh ngọt', note: 'Kệ đồ ăn nguội' },
      { amount: 550, emoji: '🍱', name: 'Cơm hộp Bento / Mì Ramen hộp ăn liền', note: 'Bữa trưa tiêu chuẩn tại konbini' },
      { amount: 1000, emoji: '🍜', name: '1 tô Ramen quán bình dân / Vé tàu nội đô 1 ngày', note: 'Mức chi tiêu ăn ngoài cơ bản' },
      { amount: 3000, emoji: '🚄', name: 'Vé tàu sân bay Narita / Haruka Express', note: 'Di chuyển liên vùng' },
      { amount: 10000, emoji: '🛍️', name: '1 tờ 1 man (¥10.000) · Mua sắm miễn thuế', note: 'Mức tối thiểu hoàn thuế (từ ¥5.500)' }
    ]
  },
  {
    id: 'us',
    flag: '🇺🇸',
    label: 'Mỹ',
    currency: 'USD',
    storeTag: '7-Eleven · CVS · Walgreens · Trader Joe’s',
    taxNote: 'Lưu ý: Giá niêm yết tại Mỹ thường chưa gồm thuế bang (Sales Tax 6%–10%)',
    items: [
      { amount: 2, emoji: '💧', name: 'Nước suối chai lớn / Nước ngọt lon', note: 'Kệ đồ uống lạnh' },
      { amount: 4, emoji: '☕', name: 'Cà phê pha sẵn / Bánh donut / Snack', note: 'Bữa sáng nhanh tại cửa hàng tiện lợi' },
      { amount: 7, emoji: '🌭', name: 'Hotdog Big Bite + Nước ngọt / Sandwich', note: 'Combo ăn nhanh tại 7-Eleven' },
      { amount: 12, emoji: '🥗', name: 'Hộp salad / Suất ăn trưa đóng hộp', note: 'CVS / Trader Joe’s' },
      { amount: 18, emoji: '🍔', name: 'Combo Burger + Khoai tây (Five Guys / Shake Shack)', note: 'Bữa ăn nhanh ngoài phố (chưa tip)' },
      { amount: 30, emoji: '🚕', name: 'Chặng Uber ngắn trong phố / SIM du lịch', note: 'Chi phí di chuyển & kết nối cơ bản' },
      { amount: 60, emoji: '🎟️', name: 'Vé bảo tàng / Đài quan sát thành phố', note: 'Vé tham quan điểm nổi bật' },
      { amount: 100, emoji: '💵', name: '1 tờ 100 USD · Ngân sách ăn chơi 1 ngày', note: 'Mức tiêu dùng trọn ngày tiết kiệm' }
    ]
  },
  {
    id: 'de',
    flag: '🇩🇪',
    label: 'Đức & Trung Âu',
    currency: 'EUR',
    storeTag: 'REWE To Go · Edeka · Lidl · DM',
    taxNote: 'Áp dụng chung cho Đức, Áo, Hà Lan, Bỉ (giá đã gồm thuế VAT & tiền cọc vỏ chai Pfand €0,25)',
    items: [
      { amount: 1.5, emoji: '🥨', name: 'Bánh mì vòng Pretzel / Nước suối 1,5L (Lidl)', note: 'Quầy bánh tươi siêu thị' },
      { amount: 3, emoji: '☕', name: 'Cà phê mang đi / Xúc xích Currywurst', note: 'Quầy ăn nhanh ga tàu' },
      { amount: 5.5, emoji: '🥙', name: 'Bánh mì kẹp Döner Kebab / Sandwich cỡ lớn', note: 'Món ăn đường phố quốc dân tại Đức' },
      { amount: 9, emoji: '🚇', name: 'Vé tàu điện & bus nội đô cả ngày (Tageskarte)', note: 'Đi không giới hạn trong vùng trung tâm' },
      { amount: 15, emoji: '🍺', name: '1 bữa tối bình dân + 1 cốc bia tươi 0,5L', note: 'Quán bia địa phương (Biergarten)' },
      { amount: 25, emoji: '🧴', name: 'Giỏ mỹ phẩm & đồ dùng cá nhân tại DM', note: 'Chuỗi drugstore nổi tiếng nhất Đức' },
      { amount: 50, emoji: '🚄', name: 'Vé tàu cao tốc ICE đặt sớm / Mua sắm nhỏ', note: 'Di chuyển giữa các thành phố' },
      { amount: 100, emoji: '💶', name: '1 tờ 100 EUR · Ngân sách du lịch 1 ngày', note: 'Ăn uống, vé tham quan & đi lại' }
    ]
  },
  {
    id: 'it_es',
    flag: '🇮🇹🇪🇸',
    label: 'Ý · Tây Ban Nha · Pháp',
    currency: 'EUR',
    storeTag: 'Carrefour Express · Coop · Mercadona · Monoprix',
    taxNote: 'Mức giá phổ biến tại các thành phố du lịch Nam Âu & Tây Âu (Rome, Milan, Barcelona, Madrid, Paris)',
    items: [
      { amount: 1.5, emoji: '☕', name: '1 ly Espresso đứng quầy Bar (Ý) / Bánh Croissant', note: 'Văn hóa cà phê sáng bản địa' },
      { amount: 3.5, emoji: '🍨', name: '1 cây kem Gelato 2 vị / Chai nước + bánh ngọt', note: 'Quán kem & cửa hàng tiện lợi' },
      { amount: 6, emoji: '🍕', name: '1 miếng Pizza cắt lát lớn / Bocadillo (Tây Ban Nha)', note: 'Bữa trưa dạo phố nhanh gọn' },
      { amount: 12, emoji: '🍝', name: '1 phần Pasta / Paella trưa bình dân (Menu del Día)', note: 'Quán ăn địa phương gần điểm tham quan' },
      { amount: 20, emoji: '🏛️', name: 'Vé vào cổng Colosseum / Bảo tàng Louvre / Sagrada', note: 'Vé tham quan di tích nổi tiếng' },
      { amount: 35, emoji: '🍷', name: 'Bữa tối 2 món kèm ly rượu vang địa phương', note: 'Trattoria / Tapas Bar' },
      { amount: 60, emoji: '🚕', name: 'Taxi trọn gói từ sân bay về trung tâm (Rome/Paris)', note: 'Giá niêm yết cố định sân bay' },
      { amount: 100, emoji: '💶', name: '1 tờ 100 EUR · Mua sắm & hoàn thuế Tax-Free', note: 'Ngưỡng hoàn thuế tại nhiều nước EU' }
    ]
  },
  {
    id: 'gb',
    flag: '🇬🇧',
    label: 'Anh Quốc',
    currency: 'GBP',
    storeTag: 'Tesco Express · Sainsbury’s Local · Boots · Pret',
    taxNote: 'Giá đã gồm thuế VAT (London thường cao hơn các thành phố khác khoảng 15%–20%)',
    items: [
      { amount: 1.5, emoji: '💧', name: 'Nước suối / Sữa tươi / Chuối lẻ', note: 'Tesco Express / Sainsbury’s' },
      { amount: 4, emoji: '🥪', name: 'Combo Meal Deal (Sandwich + Snack + Nước)', note: 'Đặc sản tiết kiệm nhất tại siêu thị Anh' },
      { amount: 4.5, emoji: '☕', name: '1 ly Flat White / Cappuccino tại Pret A Manger', note: 'Chuỗi cà phê góc phố khắp London' },
      { amount: 8.5, emoji: '🚇', name: 'Trần vé tàu điện ngầm Tube Zone 1–2 cả ngày', note: 'Chạm thẻ Oyster / Contactless không giới hạn' },
      { amount: 15, emoji: '🐟', name: '1 suất Fish & Chips / Bữa ăn tại Pub bình dân', note: 'Món truyền thống Anh Quốc' },
      { amount: 30, emoji: '🚆', name: 'Vé tàu Heathrow Express / Tàu đi ngoại ô', note: 'Kết nối sân bay & trung tâm' },
      { amount: 50, emoji: '🎭', name: 'Vé xem nhạc kịch West End / Tham quan tháp London', note: 'Trải nghiệm văn hóa đặc trưng' },
      { amount: 100, emoji: '💷', name: '100 Bảng Anh · Chi tiêu trọn ngày tại London', note: 'Ăn uống, đi lại & vé tham quan' }
    ]
  },
  {
    id: 'kr',
    flag: '🇰🇷',
    label: 'Hàn Quốc',
    currency: 'KRW',
    storeTag: 'CU · GS25 · 7-Eleven · Olive Young',
    taxNote: 'Thanh toán cực tiện bằng thẻ T-money hoặc thẻ quốc tế tại mọi cửa hàng tiện lợi',
    items: [
      { amount: 1200, emoji: '🍌', name: 'Sữa chuối Binggrae / Nước suối 500ml', note: 'Món uống biểu tượng tại CU & GS25' },
      { amount: 1500, emoji: '🍙', name: 'Cơm nắm tam giác Samgak-gimbap', note: 'Ăn sáng siêu nhanh tại konbini Hàn' },
      { amount: 2500, emoji: '☕', name: 'Cà phê túi đá (Ice Americano) + Ly đá viên', note: 'Combo giải nhiệt quốc dân tại Hàn' },
      { amount: 4500, emoji: '🍜', name: 'Mì ly Shin Ramyun + Xúc xích / Trứng luộc', note: 'Ăn trực tiếp tại quầy nước nóng cửa hàng' },
      { amount: 9000, emoji: '🍲', name: '1 phần Kimbap + Tteokbokki / Cơm trộn Bibimbap', note: 'Quán ăn bình dân (Bunsik)' },
      { amount: 15000, emoji: '🍗', name: '1 hộp gà rán nửa con / Thẻ T-money kèm tiền đi lại', note: 'Ăn tối & di chuyển tàu điện ngầm Seoul' },
      { amount: 30000, emoji: '💄', name: 'Giỏ mặt nạ & mỹ phẩm tại Olive Young', note: 'Được hoàn thuế ngay tại quầy từ ₩15.000' },
      { amount: 50000, emoji: '💵', name: '1 tờ 50.000 Won (tờ tiền mệnh giá lớn nhất)', note: 'Ngân sách ăn uống & vui chơi cả ngày' }
    ]
  },
  {
    id: 'th',
    flag: '🇹🇭',
    label: 'Thái Lan',
    currency: 'THB',
    storeTag: '7-Eleven Thailand · Tops Daily · Big C',
    taxNote: '7-Eleven tại Thái Lan có mặt ở mọi ngã tư và hỗ trợ hâm nóng đồ ăn miễn phí 24/7',
    items: [
      { amount: 15, emoji: '💧', name: 'Nước suối 600ml / Trà sữa Thái đóng chai', note: 'Kệ đồ uống 7-Eleven' },
      { amount: 32, emoji: '🥪', name: 'Bánh mì kẹp nướng phô mai xúc xích (Toastie)', note: 'Món "must-try" được nhân viên ép nóng tại chỗ' },
      { amount: 45, emoji: '🍱', name: 'Cơm hộp Pad Kra Pao / Cơm gà Teriyaki 7-Eleven', note: 'Bữa ăn nóng hổi giá bình dân' },
      { amount: 65, emoji: '🍜', name: '1 tô Pad Thai / Mì thuyền Boat Noodle ngoài phố', note: 'Quán ăn địa phương & chợ đêm' },
      { amount: 120, emoji: '🥤', name: 'Trà sữa ChaTraMue + Bánh xoài xôi (Mango Sticky Rice)', note: 'Combo ăn vặt chiều tại Bangkok' },
      { amount: 250, emoji: '💆', name: '1 giờ Massage chân truyền thống Thái', note: 'Thư giãn sau ngày dài đi bộ' },
      { amount: 500, emoji: '🚕', name: 'Taxi / Grab từ sân bay Suvarnabhumi về trung tâm', note: 'Đã gồm phí cao tốc' },
      { amount: 1000, emoji: '💵', name: '1 tờ 1.000 Baht · Xài thả ga trọn ngày ở Thái', note: 'Ăn uống, BTS/MRT & mua sắm vặt' }
    ]
  }
];

/**
 * Generates the exact benchmark ladder for Standard Mode (1 -> 100K)
 */
function buildBenchmarkLadder() {
  const items = [];
  const decades = [1, 10, 100, 1000, 10000];
  for (const base of decades) {
    const subStep = base / 10;
    for (let mult = 1; mult <= 9; mult++) {
      const value = base * mult;
      const children = [];
      for (let k = 1; k <= 9; k++) {
        const childVal = Number((value + k * subStep).toFixed(4));
        children.push(childVal);
      }
      items.push({
        key: String(value),
        value,
        children
      });
    }
  }
  items.push({
    key: '100000',
    value: 100000,
    children: []
  });
  return items;
}

const BENCHMARK_LADDER = buildBenchmarkLadder();

function formatNumber(val, currencyCode) {
  if (!isFinite(val)) return '—';
  if (currencyCode === 'VND' || currencyCode === 'JPY' || currencyCode === 'KRW' || currencyCode === 'IDR') {
    const abs = Math.abs(val);
    if (abs > 0 && abs < 1) {
      return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 4 }).format(val);
    }
    if (abs < 100) {
      return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(val);
    }
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(Math.round(val));
  }
  const abs = Math.abs(val);
  if (abs === 0) return '0';
  if (abs < 0.01) return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 6 }).format(val);
  if (abs < 1) return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 4 }).format(val);
  return new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(val);
}

function formatKonbiniPrice(amount, currencyCode) {
  const meta = CURRENCY_META[currencyCode] || { symbol: currencyCode };
  const sym = meta.symbol || currencyCode;
  if (currencyCode === 'JPY' || currencyCode === 'KRW' || currencyCode === 'VND') {
    const formatted = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(amount);
    return `${sym}${formatted}`;
  }
  if (currencyCode === 'THB') {
    const formatted = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(amount);
    return `${formatted} THB`;
  }
  const hasDecimals = amount % 1 !== 0;
  const formatted = new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2
  }).format(amount);
  return `${sym}${formatted}`;
}

function getLazyVndHint(vndAmount) {
  if (!isFinite(vndAmount) || vndAmount <= 0) return '';
  if (vndAmount >= 1000000) {
    return `~ ${(vndAmount / 1000000).toFixed(2).replace('.', ',')} triệu đồng`;
  }
  if (vndAmount >= 1000) {
    return `~ ${Math.round(vndAmount / 1000)} nghìn đồng`;
  }
  return '';
}

function formatLadderSourceAmount(val) {
  if (val === 100000) return '100.000 (100K)';
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(val);
}

function loadStorage() {
  try {
    const savedSettings = JSON.parse(localStorage.getItem('kansan_pwa_settings') || 'null');
    if (savedSettings) {
      state.settings = { ...DEFAULT_SETTINGS, ...savedSettings };
    }
    const savedCustom = JSON.parse(localStorage.getItem('kansan_pwa_custom_banks') || '[]');
    if (Array.isArray(savedCustom)) {
      state.customBanks = savedCustom;
    }
  } catch {}
}

function saveSettings() {
  localStorage.setItem('kansan_pwa_settings', JSON.stringify(state.settings));
}

function saveCustomBanks() {
  localStorage.setItem('kansan_pwa_custom_banks', JSON.stringify(state.customBanks));
}

function showToast(msg) {
  const el = $('copyToast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 1600);
}

function switchTab(tabName) {
  state.settings.activeTab = tabName === 'konbini' ? 'konbini' : 'standard';
  saveSettings();

  const isKonbini = state.settings.activeTab === 'konbini';
  $('tabStandardBtn').classList.toggle('active', !isKonbini);
  $('tabStandardBtn').setAttribute('aria-selected', String(!isKonbini));
  $('tabKonbiniBtn').classList.toggle('active', isKonbini);
  $('tabKonbiniBtn').setAttribute('aria-selected', String(isKonbini));

  $('panelStandard').hidden = isKonbini;
  $('panelKonbini').hidden = !isKonbini;

  if (isKonbini) {
    renderKonbiniMode();
  }
}

function populateBankSelectors() {
  const selectors = [$('quickBank'), $('settingsBank')];
  for (const sel of selectors) {
    if (!sel) continue;
    [...sel.options].forEach((opt) => {
      if (opt.dataset.custom === '1') opt.remove();
    });
    for (const item of state.customBanks) {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = item.name;
      opt.dataset.custom = '1';
      sel.appendChild(opt);
    }
    sel.value = state.settings.bank;
  }
  if ($('quickRateType')) $('quickRateType').value = state.settings.rateType;
  if ($('settingsRateType')) $('settingsRateType').value = state.settings.rateType;
  if ($('corsProxyInput')) $('corsProxyInput').value = state.settings.corsProxy || '';
}

function populateCurrencySelectors() {
  const availableCodes = new Set(['VND', 'USD', 'EUR', 'JPY', 'GBP', 'CNY', 'KRW', 'THB', 'SGD', 'AUD', 'CAD', 'CHF', 'HKD', 'TWD']);
  if (state.rateData?.ratesVndPerUnit) {
    Object.keys(state.rateData.ratesVndPerUnit).forEach((c) => {
      if (CURRENCY_META[c]) availableCodes.add(c);
    });
  }

  const ordered = ['USD', 'VND', 'EUR', 'JPY', 'GBP', 'CNY', 'KRW', 'THB', 'SGD', 'AUD', 'CAD', 'CHF', 'HKD', 'TWD']
    .filter((c) => availableCodes.has(c));

  const fromSel = $('fromCurrency');
  const toSel = $('toCurrency');
  fromSel.innerHTML = '';
  toSel.innerHTML = '';

  for (const code of ordered) {
    const meta = CURRENCY_META[code] || { name: code };
    const label = `${code} — ${meta.name}`;
    fromSel.add(new Option(label, code));
    toSel.add(new Option(label, code));
  }

  if (!ordered.includes(state.settings.fromCurrency)) state.settings.fromCurrency = 'USD';
  if (!ordered.includes(state.settings.toCurrency)) state.settings.toCurrency = 'VND';

  fromSel.value = state.settings.fromCurrency;
  toSel.value = state.settings.toCurrency;

  // Populate Konbini target currency selector
  const konbiniTargetSel = $('konbiniTargetCurrency');
  if (konbiniTargetSel) {
    konbiniTargetSel.innerHTML = '';
    for (const code of ordered) {
      konbiniTargetSel.add(new Option(code, code));
    }
    if (!ordered.includes(state.settings.konbiniTargetCurrency)) {
      state.settings.konbiniTargetCurrency = 'VND';
    }
    konbiniTargetSel.value = state.settings.konbiniTargetCurrency;
  }

  updateUnitLabels();
}

function updateUnitLabels() {
  const { fromCurrency, toCurrency } = state.settings;
  $('calcFromTag').textContent = fromCurrency;
  $('calcToTag').textContent = toCurrency;
  $('colLeftHeader').innerHTML = `Đơn vị gốc (<span class="font-latin">${fromCurrency}</span>)`;
  $('colRightHeader').innerHTML = `Quy đổi (<span class="font-latin">${toCurrency}</span>)`;

  if (state.rateData?.ratesVndPerUnit) {
    const oneUnit = convertAmount(1, fromCurrency, toCurrency, state.rateData.ratesVndPerUnit);
    $('unitRateBadge').textContent = `1 ${fromCurrency} = ${formatNumber(oneUnit, toCurrency)} ${toCurrency}`;
  }
}

function recalculateCustomInputs(source = 'from') {
  if (!state.rateData?.ratesVndPerUnit) return;
  const { fromCurrency, toCurrency } = state.settings;
  if (source === 'from') {
    const raw = parseFloat($('customFromInput').value);
    if (isNaN(raw) || $('customFromInput').value === '') {
      $('customToInput').value = '';
      return;
    }
    const converted = convertAmount(raw, fromCurrency, toCurrency, state.rateData.ratesVndPerUnit);
    $('customToInput').value = formatNumber(converted, toCurrency);
  } else {
    const raw = parseFloat($('customToInput').value);
    if (isNaN(raw) || $('customToInput').value === '') {
      $('customFromInput').value = '';
      return;
    }
    const reversed = convertAmount(raw, toCurrency, fromCurrency, state.rateData.ratesVndPerUnit);
    $('customFromInput').value = formatNumber(reversed, fromCurrency);
  }
}

function renderParallelTable() {
  const container = $('rateRows');
  if (!state.rateData?.ratesVndPerUnit) {
    container.innerHTML = '';
    return;
  }

  const { fromCurrency, toCurrency } = state.settings;
  const rates = state.rateData.ratesVndPerUnit;

  const html = BENCHMARK_LADDER.map((item) => {
    const isExpanded = state.expandedKey === item.key;
    const hasChildren = item.children.length > 0;
    const mainConverted = convertAmount(item.value, fromCurrency, toCurrency, rates);
    const mainFormatted = formatNumber(mainConverted, toCurrency);

    const subRowsHtml = hasChildren
      ? `<div class="sub-rows">
          ${item.children
            .map((childVal) => {
              const childConv = convertAmount(childVal, fromCurrency, toCurrency, rates);
              const childConvFmt = formatNumber(childConv, toCurrency);
              const childSrcFmt = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 }).format(childVal);
              return `<div class="sub-row" data-copy="${childSrcFmt} ${fromCurrency} = ${childConvFmt} ${toCurrency}" title="Bấm để sao chép">
                <div class="sub-left">${childSrcFmt} <span class="unit-sub">${fromCurrency}</span></div>
                <div class="sub-right">${childConvFmt} <span class="unit-sub">${toCurrency}</span></div>
              </div>`;
            })
            .join('')}
        </div>`
      : '';

    return `<div class="row-group ${isExpanded ? 'expanded' : ''}" data-key="${item.key}">
      <div class="rate-row ${isExpanded ? 'active' : ''} ${hasChildren ? '' : 'no-expand'}" role="button" tabindex="0" aria-expanded="${isExpanded}">
        <div class="col-left">
          <span class="chevron" aria-hidden="true">▸</span>
          <span>${formatLadderSourceAmount(item.value)} <span class="unit-sub">${fromCurrency}</span></span>
        </div>
        <div class="col-right">
          ${mainFormatted} <span class="unit-sub">${toCurrency}</span>
        </div>
      </div>
      ${subRowsHtml}
    </div>`;
  }).join('');

  container.innerHTML = html;
}

function getKonbiniQtyMap(presetId) {
  if (!state.konbiniQuantities[presetId]) {
    state.konbiniQuantities[presetId] = {};
  }
  return state.konbiniQuantities[presetId];
}

function updateKonbiniTotalSummary() {
  const activePreset = KONBINI_PRESETS.find((p) => p.id === state.settings.konbiniPreset) || KONBINI_PRESETS[0];
  const targetCurrency = state.settings.konbiniTargetCurrency || 'VND';
  const qtyMap = getKonbiniQtyMap(activePreset.id);

  let totalItemsCount = 0;
  let totalDistinctCount = 0;
  let totalLocalAmount = 0;

  activePreset.items.forEach((item, idx) => {
    const qty = Number(qtyMap[idx] || 0);
    if (qty > 0) {
      totalItemsCount += qty;
      totalDistinctCount += 1;
      totalLocalAmount += item.amount * qty;
    }
  });

  // Round floating point noise for EUR/GBP/USD decimals
  totalLocalAmount = Number(totalLocalAmount.toFixed(2));

  const countEl = $('konbiniTotalCount');
  const localEl = $('konbiniTotalLocal');
  const convertedEl = $('konbiniTotalConverted');
  const hintEl = $('konbiniTotalLazyHint');
  const resetBtn = $('konbiniResetBtn');

  if (totalItemsCount === 0) {
    countEl.textContent = 'Chưa chọn sản phẩm nào (kéo thanh trượt bên trên)';
    localEl.textContent = `${formatKonbiniPrice(0, activePreset.currency)} ${activePreset.currency}`;
    convertedEl.textContent = `0 ${targetCurrency}`;
    hintEl.textContent = 'Kéo thanh trượt dưới từng món để cộng dồn nhanh';
    resetBtn.disabled = true;
    return;
  }

  resetBtn.disabled = false;
  countEl.textContent = `Đã chọn ${totalItemsCount} sản phẩm (${totalDistinctCount} loại món)`;
  localEl.textContent = `${formatKonbiniPrice(totalLocalAmount, activePreset.currency)} ${activePreset.currency}`;

  if (!state.rateData?.ratesVndPerUnit) {
    convertedEl.textContent = `— ${targetCurrency}`;
    hintEl.textContent = 'Đang cập nhật tỷ giá…';
    return;
  }

  const totalConverted = convertAmount(totalLocalAmount, activePreset.currency, targetCurrency, state.rateData.ratesVndPerUnit);
  convertedEl.textContent = `${formatNumber(totalConverted, targetCurrency)} ${targetCurrency}`;

  if (targetCurrency === 'VND') {
    const lazy = getLazyVndHint(totalConverted);
    hintEl.textContent = lazy ? `Tổng ước tính: ${lazy}` : 'Tổng ước tính theo tỷ giá hiện hành';
  } else {
    hintEl.textContent = 'Tổng ước tính theo tỷ giá hiện hành';
  }
}

function updateSingleKonbiniRow(idx, newQty) {
  const activePreset = KONBINI_PRESETS.find((p) => p.id === state.settings.konbiniPreset) || KONBINI_PRESETS[0];
  const targetCurrency = state.settings.konbiniTargetCurrency || 'VND';
  const qty = Math.max(0, Math.min(20, Number(newQty) || 0));

  const qtyMap = getKonbiniQtyMap(activePreset.id);
  qtyMap[idx] = qty;

  const card = document.querySelector(`.konbini-item-card[data-idx="${idx}"]`);
  if (!card) return;

  const item = activePreset.items[idx];
  const calcQty = qty > 0 ? qty : 1;
  const lineLocalAmount = Number((item.amount * calcQty).toFixed(2));
  const priceFmt = formatKonbiniPrice(lineLocalAmount, activePreset.currency);
  const unitPriceFmt = formatKonbiniPrice(item.amount, activePreset.currency);

  card.classList.toggle('selected', qty > 0);
  const slider = card.querySelector('.konbini-slider');
  if (slider && Number(slider.value) !== qty) slider.value = qty;

  const qtyPill = card.querySelector('.konbini-qty-pill');
  if (qtyPill) qtyPill.textContent = `×${qty}`;

  const priceTag = card.querySelector('.konbini-price-tag');
  if (priceTag) {
    priceTag.innerHTML = qty > 1
      ? `${priceFmt} <span class="unit-sub">${activePreset.currency} (${qty} × ${unitPriceFmt})</span>`
      : `${unitPriceFmt} <span class="unit-sub">${activePreset.currency}</span>`;
  }

  if (state.rateData?.ratesVndPerUnit) {
    const convertedVal = convertAmount(lineLocalAmount, activePreset.currency, targetCurrency, state.rateData.ratesVndPerUnit);
    const convertedFmt = formatNumber(convertedVal, targetCurrency);
    const valEl = card.querySelector('.konbini-converted-val');
    const hintEl = card.querySelector('.konbini-converted-hint');
    if (valEl) valEl.innerHTML = `${convertedFmt} <span class="unit-sub">${targetCurrency}</span>`;
    if (hintEl) {
      if (targetCurrency === 'VND') {
        const lazy = getLazyVndHint(convertedVal);
        hintEl.textContent = lazy || (qty > 0 ? `Đã chọn ${qty} món` : 'Đơn giá 1 món');
      } else {
        hintEl.textContent = qty > 0 ? `Đã chọn ${qty} món` : 'Đơn giá 1 món';
      }
    }
  }

  updateKonbiniTotalSummary();
}

function renderKonbiniMode() {
  const countryBar = $('konbiniCountryBar');
  const rowsContainer = $('konbiniRows');
  const banner = $('konbiniContextBanner');
  if (!countryBar || !rowsContainer || !banner) return;

  const activePreset = KONBINI_PRESETS.find((p) => p.id === state.settings.konbiniPreset) || KONBINI_PRESETS[0];
  const targetCurrency = state.settings.konbiniTargetCurrency || 'VND';
  const qtyMap = getKonbiniQtyMap(activePreset.id);

  // Render country pills
  countryBar.innerHTML = KONBINI_PRESETS.map((preset) => {
    const isActive = preset.id === activePreset.id;
    return `<button type="button" class="konbini-pill ${isActive ? 'active' : ''} font-vi" data-preset="${preset.id}">
      <span>${preset.flag}</span>
      <span>${preset.label}</span>
      <span class="pill-code">${preset.currency}</span>
    </button>`;
  }).join('');

  $('konbiniRightHeader').innerHTML = `Thành tiền (<span class="font-latin">${targetCurrency}</span>)`;

  if (!state.rateData?.ratesVndPerUnit) {
    banner.innerHTML = '<div class="konbini-context-main"><span class="konbini-context-title font-vi">Đang tải dữ liệu tỷ giá…</span></div>';
    rowsContainer.innerHTML = '';
    updateKonbiniTotalSummary();
    return;
  }

  const rates = state.rateData.ratesVndPerUnit;
  const baseUnit = activePreset.currency === 'JPY' || activePreset.currency === 'KRW' ? 100 : 1;
  const rateSample = convertAmount(baseUnit, activePreset.currency, targetCurrency, rates);

  banner.innerHTML = `
    <div class="konbini-context-main">
      <div class="konbini-context-title font-vi">${activePreset.flag} ${activePreset.label} · <span class="font-latin">${activePreset.storeTag}</span></div>
      <div class="konbini-context-sub font-vi">${activePreset.taxNote}</div>
    </div>
    <div class="konbini-context-rate font-latin">${baseUnit} ${activePreset.currency} ≈ ${formatNumber(rateSample, targetCurrency)} ${targetCurrency}</div>
  `;

  rowsContainer.innerHTML = activePreset.items.map((item, idx) => {
    const qty = Number(qtyMap[idx] || 0);
    const calcQty = qty > 0 ? qty : 1;
    const lineLocalAmount = Number((item.amount * calcQty).toFixed(2));
    const convertedVal = convertAmount(lineLocalAmount, activePreset.currency, targetCurrency, rates);
    const convertedFmt = formatNumber(convertedVal, targetCurrency);
    const unitPriceFmt = formatKonbiniPrice(item.amount, activePreset.currency);
    const linePriceFmt = formatKonbiniPrice(lineLocalAmount, activePreset.currency);

    let lazyHint = qty > 0 ? `Đã chọn ${qty} món` : 'Đơn giá 1 món';
    if (targetCurrency === 'VND' && isFinite(convertedVal)) {
      const lazy = getLazyVndHint(convertedVal);
      if (lazy) lazyHint = lazy;
    }

    const priceTagHtml = qty > 1
      ? `${linePriceFmt} <span class="unit-sub">${activePreset.currency} (${qty} × ${unitPriceFmt})</span>`
      : `${unitPriceFmt} <span class="unit-sub">${activePreset.currency}</span>`;

    return `<div class="konbini-item-card ${qty > 0 ? 'selected' : ''}" data-idx="${idx}">
      <div class="konbini-row-top">
        <div class="konbini-item-info">
          <span class="konbini-emoji" aria-hidden="true">${item.emoji}</span>
          <div class="konbini-item-text">
            <div class="konbini-price-tag">${priceTagHtml}</div>
            <div class="konbini-item-name">${escapeHtml(item.name)}</div>
            <div class="konbini-item-note">${escapeHtml(item.note)}</div>
          </div>
        </div>
        <div class="konbini-converted">
          <div class="konbini-converted-val">${convertedFmt} <span class="unit-sub">${targetCurrency}</span></div>
          <div class="konbini-converted-hint">${lazyHint}</div>
        </div>
      </div>

      <div class="konbini-slider-bar">
        <span class="konbini-qty-label font-vi">Số lượng</span>
        <input class="konbini-slider" type="range" min="0" max="20" step="1" value="${qty}" data-idx="${idx}" aria-label="Số lượng ${escapeHtml(item.name)}">
        <div class="konbini-qty-stepper">
          <button type="button" class="konbini-step-btn" data-step="-1" data-idx="${idx}" aria-label="Giảm số lượng">−</button>
          <span class="konbini-qty-pill">×${qty}</span>
          <button type="button" class="konbini-step-btn" data-step="1" data-idx="${idx}" aria-label="Tăng số lượng">+</button>
        </div>
      </div>
    </div>`;
  }).join('');

  updateKonbiniTotalSummary();
}

function toggleRowExpand(key) {
  const item = BENCHMARK_LADDER.find((x) => x.key === key);
  if (!item || !item.children.length) return;
  state.expandedKey = state.expandedKey === key ? null : key;
  renderParallelTable();
}

function renderCustomSourcesList() {
  const list = $('customSourcesList');
  list.innerHTML = '';
  if (!state.customBanks.length) {
    list.innerHTML = '<div class="note">Chưa có nguồn ngân hàng tùy chỉnh nào.</div>';
    return;
  }
  for (const item of state.customBanks) {
    const row = document.createElement('div');
    row.className = 'source-item';
    row.innerHTML = `<div><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.url)}</small></div>`;
    const btn = document.createElement('button');
    btn.className = 'danger';
    btn.textContent = 'Xóa';
    btn.addEventListener('click', () => {
      state.customBanks = state.customBanks.filter((x) => x.id !== item.id);
      saveCustomBanks();
      if (state.settings.bank === item.id) {
        state.settings.bank = 'vpbank';
        saveSettings();
      }
      populateBankSelectors();
      renderCustomSourcesList();
      refreshRates(true);
    });
    row.appendChild(btn);
    list.appendChild(row);
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function refreshRates(force = false) {
  $('statusText').className = '';
  $('statusText').textContent = 'Đang tải tỷ giá…';
  $('refreshBtn').disabled = true;

  try {
    const data = await fetchBankOrReferenceRates({
      bank: state.settings.bank,
      rateType: state.settings.rateType,
      customBanks: state.customBanks,
      corsProxy: state.settings.corsProxy,
      force
    });

    state.rateData = data;
    populateCurrencySelectors();
    updateUnitLabels();
    recalculateCustomInputs('from');
    renderParallelTable();
    renderKonbiniMode();

    const timeStr = new Date(data.fetchedAt).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    });
    $('updatedText').textContent = `Cập nhật: ${timeStr}`;
    $('statusText').textContent = data.note || `${data.bankName} · ${data.cached ? 'Từ bộ nhớ đệm' : 'Đã cập nhật trực tiếp'}`;
  } catch (err) {
    $('statusText').className = 'error';
    $('statusText').textContent = err.message || 'Không lấy được tỷ giá.';
  } finally {
    $('refreshBtn').disabled = false;
  }
}

function swapCurrencies() {
  const prevFrom = state.settings.fromCurrency;
  state.settings.fromCurrency = state.settings.toCurrency;
  state.settings.toCurrency = prevFrom;
  saveSettings();

  $('fromCurrency').value = state.settings.fromCurrency;
  $('toCurrency').value = state.settings.toCurrency;
  updateUnitLabels();
  recalculateCustomInputs('from');
  renderParallelTable();
}

function initEvents() {
  // Primary mode tabs
  $('tabStandardBtn').addEventListener('click', () => switchTab('standard'));
  $('tabKonbiniBtn').addEventListener('click', () => switchTab('konbini'));

  // Konbini country pills & target currency
  $('konbiniCountryBar').addEventListener('click', (e) => {
    const pill = e.target.closest('.konbini-pill');
    if (!pill) return;
    state.settings.konbiniPreset = pill.dataset.preset;
    saveSettings();
    renderKonbiniMode();
  });

  $('konbiniTargetCurrency').addEventListener('change', (e) => {
    state.settings.konbiniTargetCurrency = e.target.value;
    saveSettings();
    renderKonbiniMode();
  });

  // Konbini quantity sliders & +/- stepper buttons
  $('konbiniRows').addEventListener('input', (e) => {
    if (e.target.classList.contains('konbini-slider')) {
      const idx = Number(e.target.dataset.idx);
      updateSingleKonbiniRow(idx, e.target.value);
    }
  });

  $('konbiniRows').addEventListener('click', (e) => {
    const stepBtn = e.target.closest('.konbini-step-btn');
    if (stepBtn) {
      const idx = Number(stepBtn.dataset.idx);
      const step = Number(stepBtn.dataset.step);
      const activePreset = KONBINI_PRESETS.find((p) => p.id === state.settings.konbiniPreset) || KONBINI_PRESETS[0];
      const qtyMap = getKonbiniQtyMap(activePreset.id);
      const current = Number(qtyMap[idx] || 0);
      updateSingleKonbiniRow(idx, current + step);
    }
  });

  $('konbiniResetBtn').addEventListener('click', () => {
    const activePreset = KONBINI_PRESETS.find((p) => p.id === state.settings.konbiniPreset) || KONBINI_PRESETS[0];
    state.konbiniQuantities[activePreset.id] = {};
    renderKonbiniMode();
    showToast('Đã đặt lại số lượng về 0');
  });

  // Currency pair selectors (Standard mode)
  $('fromCurrency').addEventListener('change', (e) => {
    state.settings.fromCurrency = e.target.value;
    saveSettings();
    updateUnitLabels();
    recalculateCustomInputs('from');
    renderParallelTable();
  });

  $('toCurrency').addEventListener('change', (e) => {
    state.settings.toCurrency = e.target.value;
    saveSettings();
    updateUnitLabels();
    recalculateCustomInputs('from');
    renderParallelTable();
  });

  $('tableSwapBtn').addEventListener('click', swapCurrencies);
  $('calcSwapBtn').addEventListener('click', swapCurrencies);

  // Custom amount inputs
  $('customFromInput').addEventListener('input', () => recalculateCustomInputs('from'));
  $('customToInput').addEventListener('input', () => recalculateCustomInputs('to'));

  // Quick bank & rateType selectors
  $('quickBank').addEventListener('change', (e) => {
    state.settings.bank = e.target.value;
    saveSettings();
    populateBankSelectors();
    refreshRates(false);
  });

  $('quickRateType').addEventListener('change', (e) => {
    state.settings.rateType = e.target.value;
    saveSettings();
    populateBankSelectors();
    refreshRates(false);
  });

  $('refreshBtn').addEventListener('click', () => refreshRates(true));

  // Table row click (accordion) & sub-row click-to-copy
  $('rateRows').addEventListener('click', (e) => {
    const subRow = e.target.closest('.sub-row');
    if (subRow) {
      const text = subRow.dataset.copy;
      if (text && navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => showToast(`Đã sao chép: ${text}`));
      }
      return;
    }

    const row = e.target.closest('.rate-row');
    if (row) {
      const group = row.closest('.row-group');
      if (group?.dataset.key) {
        toggleRowExpand(group.dataset.key);
      }
    }
  });

  $('rateRows').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const row = e.target.closest('.rate-row');
      if (row) {
        e.preventDefault();
        const group = row.closest('.row-group');
        if (group?.dataset.key) toggleRowExpand(group.dataset.key);
      }
    }
  });

  // Settings modal
  $('openSettingsBtn').addEventListener('click', () => {
    populateBankSelectors();
    renderCustomSourcesList();
    $('settingsModal').classList.add('open');
  });

  $('closeSettingsBtn').addEventListener('click', () => {
    $('settingsModal').classList.remove('open');
  });

  $('settingsModal').addEventListener('click', (e) => {
    if (e.target === $('settingsModal')) {
      $('settingsModal').classList.remove('open');
    }
  });

  $('saveSettingsBtn').addEventListener('click', () => {
    state.settings.bank = $('settingsBank').value;
    state.settings.rateType = $('settingsRateType').value;
    state.settings.corsProxy = $('corsProxyInput').value.trim();
    saveSettings();
    populateBankSelectors();
    $('settingsSavedStatus').textContent = 'Đã lưu thay đổi';
    setTimeout(() => {
      $('settingsSavedStatus').textContent = '';
    }, 1800);
    refreshRates(true);
  });

  $('addSourceBtn').addEventListener('click', () => {
    const name = $('sourceNameInput').value.trim();
    const rawUrl = $('sourceUrlInput').value.trim();
    $('addSourceStatus').textContent = '';

    if (!name || !rawUrl) {
      $('addSourceStatus').textContent = 'Vui lòng nhập tên ngân hàng và địa chỉ HTTPS.';
      return;
    }
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      $('addSourceStatus').textContent = 'Địa chỉ website không hợp lệ.';
      return;
    }
    if (parsed.protocol !== 'https:') {
      $('addSourceStatus').textContent = 'Chỉ hỗ trợ địa chỉ HTTPS.';
      return;
    }

    const id = 'custom_' + Date.now().toString(36);
    state.customBanks.push({ id, name, url: parsed.href });
    saveCustomBanks();

    state.settings.bank = id;
    saveSettings();

    $('sourceNameInput').value = '';
    $('sourceUrlInput').value = '';
    populateBankSelectors();
    renderCustomSourcesList();
    $('addSourceStatus').textContent = 'Đã thêm nguồn mới.';
    refreshRates(true);
  });

  // PWA Install Prompt
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    $('installPwaBtn').style.display = 'inline-flex';
  });

  $('installPwaBtn').addEventListener('click', async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    $('installPwaBtn').style.display = 'none';
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadStorage();
  populateBankSelectors();
  populateCurrencySelectors();
  switchTab(state.settings.activeTab);
  initEvents();
  registerServiceWorker();
  refreshRates(false);
});
