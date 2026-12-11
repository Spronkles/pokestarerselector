const TYPE_COLORS = {
  Normal:"#A8A77A", Fire:"#EE8130", Water:"#6390F0", Electric:"#F7D02C",
  Grass:"#7AC74C", Ice:"#96D9D6", Fighting:"#C22E28", Poison:"#A33EA1",
  Ground:"#E2BF65", Flying:"#A98FF3", Psychic:"#F95587", Bug:"#A6B91A",
  Rock:"#B6A136", Ghost:"#735797", Dragon:"#6F35FC", Dark:"#705746",
  Steel:"#B7B7CE", Fairy:"#D685AD"
};

let allPokemon = [];
let eligiblePokemon = [];
let selectedPokemon = [];
let chosenPokemon = null;
let spinning = false;
let timers = [];

const slots = [...document.querySelectorAll(".slot")];
const spinButton = document.getElementById("spinButton");
const resetButton = document.getElementById("resetButton");
const message = document.getElementById("message");
const selectionPanel = document.getElementById("selectionPanel");
const choiceButtons = document.getElementById("choiceButtons");
const installButton = document.getElementById("installButton");
const offlineStatus = document.getElementById("offlineStatus");
let installPrompt = null;

window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});

installButton.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.hidden = true;
});

window.addEventListener("appinstalled", () => {
  installButton.hidden = true;
  offlineStatus.textContent = "Installed on this device";
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("./service-worker.js");
      offlineStatus.textContent = "Offline support is enabled";
    } catch (error) {
      console.warn("Service worker registration failed:", error);
      offlineStatus.textContent = "Offline support could not be enabled";
    }
  });
}

async function init() {
  const response = await fetch("pokemon.json");
  allPokemon = await response.json();
  eligiblePokemon = [...allPokemon];
  document.getElementById("poolCount").textContent = `${allPokemon.length} Pokémon in the pool`;
  spinButton.addEventListener("click", startDraw);
  resetButton.addEventListener("click", resetDraw);
  renderIdleSlots();
}

function randomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function renderPokemon(slotElement, pokemon) {
  const img = slotElement.querySelector("img");
  img.style.display = pokemon.image ? "block" : "none";
  const portrait = slotElement.querySelector(".portrait");
  portrait.classList.toggle("no-art", !pokemon.image);
  img.onerror = () => {
    img.style.display = "none";
    portrait.classList.add("no-art");
  };
  img.onload = () => portrait.classList.remove("no-art");
  if (pokemon.image) img.src = pokemon.image;
  else img.removeAttribute("src");
  img.alt = pokemon.name;
  slotElement.querySelector(".pokemon-name").textContent = pokemon.name;
  const typeBox = slotElement.querySelector(".types");
  typeBox.innerHTML = "";
  pokemon.types.forEach(type => {
    const pill = document.createElement("span");
    pill.className = "type";
    pill.textContent = type;
    pill.style.background = TYPE_COLORS[type] || "#778899";
    typeBox.appendChild(pill);
  });
}

function renderIdleSlots() {
  slots.forEach((slot, i) => {
    slot.classList.remove("spinning", "locked");
    slot.querySelector(".pokemon-name").textContent = "READY?";
    slot.querySelector("img").removeAttribute("src");
    slot.querySelector("img").alt = "";
    slot.querySelector(".types").innerHTML = "";
    slot.querySelector(".slot-status").textContent = "Waiting";
  });
}

function getEligible() {
  const excludedTypes = new Set(selectedPokemon.flatMap(p => p.types));
  return allPokemon.filter(p =>
    !selectedPokemon.some(selected => selected.name === p.name) &&
    p.types.every(type => !excludedTypes.has(type))
  );
}

function updateEligibility() {
  eligiblePokemon = getEligible();
}

function cycleSlot(slot, duration) {
  return new Promise(resolve => {
    slot.classList.add("spinning");
    slot.querySelector(".slot-status").textContent = "Selecting…";
    const started = Date.now();
    let delay = 65;
    function tick() {
      const pool = getEligible();
      if (!pool.length) {
        slot.classList.remove("spinning");
        resolve(null);
        return;
      }
      renderPokemon(slot, randomItem(pool));
      const elapsed = Date.now() - started;
      if (elapsed >= duration) {
        const finalPool = getEligible();
        const winner = randomItem(finalPool);
        renderPokemon(slot, winner);
        slot.classList.remove("spinning");
        slot.classList.add("locked");
        slot.querySelector(".slot-status").textContent = "Locked in";
        selectedPokemon.push(winner);
        updateEligibility();
        resolve(winner);
        return;
      }
      delay = Math.min(190, delay + (elapsed > duration * .65 ? 10 : 0));
      timers.push(setTimeout(tick, delay));
    }
    tick();
  });
}

async function startDraw() {
  if (spinning) return;
  spinning = true;
  selectedPokemon = [];
  chosenPokemon = null;
  selectionPanel.hidden = true;
  choiceButtons.innerHTML = "";
  renderIdleSlots();
  spinButton.disabled = true;
  resetButton.disabled = true;
  message.textContent = "The first option is spinning…";

  const durations = [1800, 2200, 2600];
  for (let i = 0; i < 3; i++) {
    const pool = getEligible();
    if (!pool.length) {
      message.textContent = "There aren't enough different types left to fill all three slots.";
      break;
    }
    if (i > 0) message.textContent = `Option ${i + 1} is spinning…`;
    await cycleSlot(slots[i], durations[i]);
    if (i < 2) await new Promise(resolve => setTimeout(resolve, 450));
  }

  spinning = false;
  spinButton.disabled = false;
  resetButton.disabled = false;
  if (selectedPokemon.length === 3) {
    message.textContent = "Your three options are ready. Choose your partner!";
    showChoices();
  } else {
    message.textContent = "Draw complete.";
  }
}

function showChoices() {
  selectionPanel.hidden = false;
  selectedPokemon.forEach(pokemon => {
    const button = document.createElement("button");
    button.textContent = `Choose ${pokemon.name}`;
    button.addEventListener("click", () => {
      chosenPokemon = pokemon;
      [...choiceButtons.children].forEach(b => b.classList.remove("chosen"));
      button.classList.add("chosen");
      message.textContent = `${pokemon.name} is your new partner!`;
    });
    choiceButtons.appendChild(button);
  });
}

function resetDraw() {
  timers.forEach(clearTimeout);
  timers = [];
  spinning = false;
  selectedPokemon = [];
  chosenPokemon = null;
  updateEligibility();
  selectionPanel.hidden = true;
  choiceButtons.innerHTML = "";
  renderIdleSlots();
  message.textContent = "Press SPIN to reveal three different types of Pokémon!";
  spinButton.disabled = false;
  resetButton.disabled = true;
}

init().catch(error => {
  console.error(error);
  message.textContent = "Couldn't load the Pokémon list. Please check your connection and reload the app.";
  spinButton.disabled = true;
});
