'use strict';

const screens = [...document.querySelectorAll('.screen')];
const navItems = [...document.querySelectorAll('.nav-item')];
const sideMenu = document.getElementById('sideMenu');
const menuToggle = document.getElementById('menuToggle');
let serviceMap = null;
let mapMarkers = [];
let activeMapFilter = 'all';

function showScreen(screenId) {
  const target = document.getElementById(screenId);
  if (!target) return;
  screens.forEach(screen => screen.classList.toggle('active', screen.id === screenId));
  navItems.forEach(item => item.classList.toggle('active', item.dataset.screen === screenId));
  sideMenu.classList.remove('open');
  sideMenu.setAttribute('aria-hidden', 'true');
  menuToggle.setAttribute('aria-expanded', 'false');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (screenId === 'map') {
    initializeMap();
    window.setTimeout(() => serviceMap && serviceMap.invalidateSize(), 120);
  }
}

document.addEventListener('click', event => {
  const screenButton = event.target.closest('[data-screen]');
  if (screenButton) showScreen(screenButton.dataset.screen);
});

menuToggle.addEventListener('click', () => {
  const isOpen = sideMenu.classList.toggle('open');
  sideMenu.setAttribute('aria-hidden', String(!isOpen));
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});

// Επιλογή υπηρεσίας: μεταφέρει τον χρήστη στη φόρμα και συμπληρώνει την κατηγορία.
document.querySelectorAll('[data-service]').forEach(card => {
  card.addEventListener('click', () => {
    showScreen('support');
    const category = document.getElementById('category');
    const selected = card.dataset.service;
    const option = [...category.options].find(item => item.textContent.toLowerCase().includes(selected.toLowerCase().split(' ')[0]));
    if (option) category.value = option.value;
  });
});

document.querySelectorAll('[data-category]').forEach(tile => {
  tile.addEventListener('click', () => {
    showScreen('services');
    const search = document.getElementById('homeSearch');
    search.value = tile.dataset.category;
  });
});

// Αναζήτηση αρχικής: φιλτράρει τις κάρτες υπηρεσιών και τεχνικών με βάση το κείμενο.
document.getElementById('homeSearch').addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    const term = event.currentTarget.value.trim().toLocaleLowerCase('el');
    showScreen('services');
    document.querySelectorAll('.service-card').forEach(card => {
      card.hidden = term && !card.innerText.toLocaleLowerCase('el').includes(term);
    });
  }
});

// Φόρμα με έλεγχο πεδίων και τοπική προσομοίωση υποβολής.
const supportForm = document.getElementById('supportForm');
supportForm.addEventListener('submit', event => {
  event.preventDefault();
  const success = document.getElementById('successMessage');
  if (!supportForm.reportValidity()) {
    success.hidden = true;
    return;
  }
  const requestId = `RP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  document.getElementById('requestNumber').textContent = `Κωδικός αιτήματος: ${requestId}`;
  success.hidden = false;
  success.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

// Διαδραστικός χάρτης Leaflet / OpenStreetMap με ενδεικτικά σημεία εξυπηρέτησης στην Αθήνα.
const servicePoints = [
  { name: 'Apex Industrial Solutions', type: 'diagnostics', category: 'Διαγνωστικά & CNC', address: 'Μεταμόρφωση, Αθήνα', lat: 38.0645, lng: 23.7632, rating: '4.9', distance: '2.4 km', phone: '+30 210 000 1001' },
  { name: 'MechPro Services', type: 'mechanical', category: 'Μηχανολογική συντήρηση', address: 'Αιγάλεω, Αθήνα', lat: 37.9928, lng: 23.6785, rating: '4.8', distance: '1.7 km', phone: '+30 210 000 1002' },
  { name: 'Volt Engineering', type: 'electrical', category: 'Ηλεκτρολογικά συστήματα', address: 'Ρέντης, Αθήνα', lat: 37.9656, lng: 23.6654, rating: '4.5', distance: '3.4 km', phone: '+30 210 000 1003' }
];

function markerPopup(point) {
  return `<div class="popup-title">${point.name}</div><div>${point.category}</div><div>★ ${point.rating} · ${point.address}</div><div>${point.phone}</div><a class="popup-action" href="#support" data-popup-support>Αίτημα υπηρεσίας →</a>`;
}

function renderMarkers() {
  if (!serviceMap) return;
  mapMarkers.forEach(marker => serviceMap.removeLayer(marker));
  mapMarkers = [];
  servicePoints.filter(point => activeMapFilter === 'all' || point.type === activeMapFilter).forEach(point => {
    const marker = L.marker([point.lat, point.lng]).addTo(serviceMap).bindPopup(markerPopup(point));
    mapMarkers.push(marker);
  });
}

function initializeMap() {
  if (typeof L === 'undefined') {
    document.getElementById('serviceMap').innerHTML = '<p style="padding:20px">Δεν ήταν δυνατή η φόρτωση του χάρτη. Ελέγξτε τη σύνδεσή σας στο διαδίκτυο.</p>';
    return;
  }
  if (!serviceMap) {
    serviceMap = L.map('serviceMap', { zoomControl: false }).setView([37.997, 23.72], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
    }).addTo(serviceMap);
    serviceMap.on('popupopen', event => {
      const link = event.popup.getElement().querySelector('[data-popup-support]');
      if (link) link.addEventListener('click', clickEvent => {
        clickEvent.preventDefault();
        showScreen('support');
      });
    });
    renderMarkers();
  }
}

document.querySelectorAll('[data-map-filter]').forEach(button => {
  button.addEventListener('click', () => {
    activeMapFilter = button.dataset.mapFilter;
    document.querySelectorAll('[data-map-filter]').forEach(item => item.classList.toggle('active', item === button));
    renderMarkers();
  });
});

document.getElementById('zoomIn').addEventListener('click', () => serviceMap && serviceMap.zoomIn());
document.getElementById('zoomOut').addEventListener('click', () => serviceMap && serviceMap.zoomOut());
document.getElementById('locateButton').addEventListener('click', () => {
  if (!navigator.geolocation) return alert('Η συσκευή σας δεν υποστηρίζει εντοπισμό τοποθεσίας.');
  navigator.geolocation.getCurrentPosition(position => {
    if (!serviceMap) initializeMap();
    serviceMap.setView([position.coords.latitude, position.coords.longitude], 14);
    L.circleMarker([position.coords.latitude, position.coords.longitude], { radius: 8, color: '#fff', weight: 3, fillColor: '#3978c6', fillOpacity: 1 }).addTo(serviceMap).bindPopup('Η τοποθεσία σας').openPopup();
  }, () => alert('Δεν επιτράπηκε η πρόσβαση στην τοποθεσία. Μπορείτε να μετακινήσετε τον χάρτη χειροκίνητα.'), { enableHighAccuracy: true, timeout: 8000 });
});

document.getElementById('mapSearch').addEventListener('keydown', event => {
  if (event.key !== 'Enter') return;
  const query = event.currentTarget.value.trim();
  if (!query) return;
  // Η αναζήτηση διεύθυνσης είναι ενδεικτική: εστιάζει σε Αθήνα για το prototype.
  serviceMap.setView([37.9838, 23.7275], 13);
  event.currentTarget.blur();
});

// Λειτουργικά φίλτρα τεχνικών: κάθε επιλογή εμφανίζει μόνο τη σχετική ειδικότητα.
const providerFilterButtons = [...document.querySelectorAll('[data-provider-filter]')];
const providerCards = [...document.querySelectorAll('.provider-card[data-provider-type]')];
providerFilterButtons.forEach(button => {
  button.addEventListener('click', () => {
    const selectedFilter = button.dataset.providerFilter;
    providerFilterButtons.forEach(item => {
      const selected = item === button;
      item.classList.toggle('selected', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    providerCards.forEach(card => {
      card.hidden = selectedFilter !== 'all' && card.dataset.providerType !== selectedFilter;
    });
  });
});
