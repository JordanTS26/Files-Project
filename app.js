const STARTING_CREDITS = 12480;
const STORAGE_KEY = "apex-hunters-shop";

const CATALOG = [
  {
    id: "razor-mantle",
    name: "Razor Mantle",
    category: "hunters",
    rarity: "legendary",
    kind: "hunter",
    price: 2000,
    blurb: "Matte black composite armor with a single amber visor slit. Limited through December 12.",
    featured: true
  },
  {
    id: "spinebreaker",
    name: "Spinebreaker",
    category: "weapons",
    rarity: "rare",
    kind: "rifle",
    price: 800,
    blurb: "A short hunting rifle built for close ruins. Stable burst, quiet report.",
    shelf: true
  },
  {
    id: "hollow-fang",
    name: "Hollow Fang",
    category: "weapons",
    rarity: "epic",
    kind: "blade",
    price: 1200,
    blurb: "Curved blade with a hollow spine. The edge sings when an apex is near.",
    shelf: true
  },
  {
    id: "ash-warden",
    name: "Ash Warden",
    category: "armor",
    rarity: "epic",
    kind: "armor",
    price: 1600,
    blurb: "Plate soaked in kiln ash. Heat from a beast's breath beads off the chest.",
    shelf: true
  },
  {
    id: "night-kite",
    name: "Night Kite",
    category: "armor",
    rarity: "rare",
    kind: "cloak",
    price: 650,
    blurb: "A field cloak cut to break a silhouette against floodlights.",
    shelf: true
  },
  {
    id: "volt-pike",
    name: "Volt Pike",
    category: "weapons",
    rarity: "legendary",
    kind: "spear",
    price: 2100,
    blurb: "A conducting spear. One planted strike dumps the cell into the target.",
    shelf: true
  },
  {
    id: "dusk-pack",
    name: "Hunter Pack: Dusk",
    category: "bundles",
    rarity: "legendary",
    kind: "bundle",
    price: 2500,
    blurb: "Dusk cloak, sidearm skin, and the low-light visor. Sold only as a set.",
    shelf: true
  },
  {
    id: "marrow",
    name: "Marrow",
    category: "hunters",
    rarity: "legendary",
    kind: "hunter",
    price: 2000,
    blurb: "A second hunter frame. Bone-pale plating, no squad markings."
  },
  {
    id: "low-howl",
    name: "Low Howl",
    category: "emotes",
    rarity: "rare",
    kind: "emote",
    price: 350,
    blurb: "A short call used to pull a pack off a downed teammate."
  },
  {
    id: "signal-flare",
    name: "Signal Flare",
    category: "emotes",
    rarity: "epic",
    kind: "emote",
    price: 400,
    blurb: "An amber flare burst. Visible across the ruin line."
  },
  {
    id: "apex-pass",
    name: "Apex Pass",
    category: "pass",
    rarity: "epic",
    kind: "pass",
    price: 800,
    blurb: "Unlocks the paid track from tier 48 through the season reward.",
    hiddenFromGrid: true
  }
];

const byId = Object.fromEntries(CATALOG.map((item) => [item.id, item]));

const state = load();
let filter = "all";
let pendingId = null;

const balanceEl = document.querySelector("#balance");
const gridEl = document.querySelector("#grid");
const receiptsEl = document.querySelector("#receipts");
const dialog = document.querySelector("#buy-dialog");
const form = document.querySelector("#buy-form");

function load() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "");
    if (saved && Number.isFinite(saved.balance) && Array.isArray(saved.owned)) {
      return {
        balance: saved.balance,
        owned: new Set(saved.owned),
        receipts: Array.isArray(saved.receipts) ? saved.receipts : []
      };
    }
  } catch (_) {
    /* fresh visit */
  }
  return { balance: STARTING_CREDITS, owned: new Set(), receipts: [] };
}

function persist() {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
    balance: state.balance,
    owned: [...state.owned],
    receipts: state.receipts
  }));
}

function credits(amount) {
  return `${amount.toLocaleString("en-US")} Credits`;
}

function renderBalance() {
  balanceEl.textContent = state.balance.toLocaleString("en-US");
}

function renderFeature() {
  const label = document.querySelector("[data-owned-label]");
  const owned = state.owned.has("razor-mantle");
  label.textContent = owned ? "Owned" : "Acquire";
  label.dataset.state = owned ? "owned" : "sale";
}

function renderGrid() {
  const items = CATALOG.filter((item) => {
    if (item.hiddenFromGrid) return false;
    if (filter === "all") return item.shelf;
    return item.category === filter;
  });

  gridEl.innerHTML = items.map((item) => {
    const owned = state.owned.has(item.id);
    return `
      <button class="card" type="button" data-buy="${item.id}" data-rarity="${item.rarity}" data-kind="${item.kind}">
        <span class="card-art" aria-hidden="true"><i></i></span>
        <span class="card-body">
          <span class="rarity" data-rarity="${item.rarity}">${item.rarity}</span>
          <span class="card-name">${item.name}</span>
          <span class="card-foot">
            <span class="price">${credits(item.price)}</span>
            ${owned ? '<span class="owned-flag">Owned</span>' : ""}
          </span>
        </span>
      </button>`;
  }).join("");
}

function renderReceipts() {
  if (state.receipts.length === 0) {
    receiptsEl.innerHTML = "<li>Nothing acquired this session.</li>";
    return;
  }
  receiptsEl.innerHTML = state.receipts.map((line) => `<li>${line}</li>`).join("");
}

function render() {
  renderBalance();
  renderFeature();
  renderGrid();
  renderReceipts();
}

function openBuy(id) {
  const item = byId[id];
  if (!item) return;
  pendingId = id;
  const owned = state.owned.has(id);
  const short = state.balance < item.price;
  document.querySelector("#buy-rarity").textContent = item.rarity;
  document.querySelector("#buy-name").textContent = item.name;
  document.querySelector("#buy-blurb").textContent = item.blurb;
  document.querySelector("#buy-price").textContent = credits(item.price);
  const note = document.querySelector("#buy-note");
  const confirm = document.querySelector("#buy-confirm");
  if (owned) {
    note.textContent = "Already in your locker. Credits were not charged again.";
    confirm.disabled = true;
  } else if (short) {
    note.textContent = `You need ${credits(item.price - state.balance)} more.`;
    confirm.disabled = true;
  } else {
    note.textContent = `Balance after purchase: ${credits(state.balance - item.price)}.`;
    confirm.disabled = false;
  }
  dialog.showModal();
}

function completePurchase() {
  const item = byId[pendingId];
  if (!item || state.owned.has(item.id) || state.balance < item.price) return;
  state.balance -= item.price;
  state.owned.add(item.id);
  state.receipts.unshift(`${item.name} · ${credits(item.price)}`);
  persist();
  render();
  document.querySelector("#buy-note").textContent = `${item.name} is yours. ${credits(state.balance)} left.`;
  document.querySelector("#buy-confirm").disabled = true;
}

document.querySelector("#catalog").addEventListener("click", (event) => {
  const tab = event.target.closest("[data-filter]");
  if (tab) {
    filter = tab.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach((button) => {
      button.setAttribute("aria-selected", String(button === tab));
    });
    renderGrid();
    return;
  }
  const buy = event.target.closest("[data-buy]");
  if (buy) openBuy(buy.dataset.buy);
});

document.querySelector(".hero").addEventListener("click", (event) => {
  const buy = event.target.closest("[data-buy]");
  if (buy) openBuy(buy.dataset.buy);
});

document.querySelectorAll("[data-jump]").forEach((link) => {
  link.addEventListener("click", () => {
    const target = link.dataset.jump;
    if (target === "pass") {
      openBuy("apex-pass");
      return;
    }
    const tab = document.querySelector(`[data-filter="${target}"]`);
    if (tab) tab.click();
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  completePurchase();
});

document.querySelector("#buy-close").addEventListener("click", () => dialog.close());

dialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  dialog.close();
});

render();
