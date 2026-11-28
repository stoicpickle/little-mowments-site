'use strict';
// These controls only change the local page. No storage, analytics or remote API.
const yards = {
  classic: {
    name: 'Buttercup House', number: '01 / 06', image: 'property-buttercup.jpg',
    alt: "Buttercup House and its sunny front lawn.",
    description: "A sunny front lawn with a cat keeping watch by the door. Out back, there's a ball to bump around."
  },
  orchard: {
    name: 'Orchard Loop', number: '02 / 06', image: 'property-orchard.jpg',
    alt: 'Orchard Loop, with fruit trees, a parked car and a broad lawn to mow.',
    description: 'Fruit trees to steer around, room for long mowing lines, and a sprinkler working away in the backyard.'
  },
  cottage: {
    name: 'Bluebell Cottage', number: '03 / 06', image: 'property-cottage.jpg',
    alt: 'Bluebell Cottage, with a curved stone path through its front lawn.',
    description: 'A blue cottage, flower beds and a winding stone walk. Follow the edges or make your own curves in the grass.'
  },
  pumpkin: {
    name: 'Pumpkin Porch', number: '04 / 06', image: 'property-pumpkin.jpg',
    alt: 'Pumpkin Porch, with curved lawns, autumn trees and pumpkins.',
    description: 'Orange leaves, curved lawn borders and pumpkins that glow when the light gets low. Autumn whenever you feel like it.'
  },
  creekside: {
    name: 'Creekside Cottage', number: '06 / 06', image: 'property-creekside.webp',
    alt: 'Creekside Cottage with its blue roof and a garden beside the stream.',
    description: 'Mow beside the creek, then take the side gate to the backyard. A small wooden dock looks out over the water and its resident ducks.'
  },
  fernwood: {
    name: 'Fernwood Cabin', number: '05 / 06', image: 'property-fernwood-front.jpg',
    alt: 'Fernwood Cabin with a cedar porch, moss-green roof and stepping-stone walk through the front lawn.',
    description: 'A cedar cabin tucked into the trees. Follow the winding stones out front, then find a curious squirrel and a gently swaying hammock in the backyard.'
  }
};

const yardTabs = [...document.querySelectorAll('[data-yard]')];
function chooseYard(button) {
  const yard = yards[button.dataset.yard];
  if (!yard) return;
  yardTabs.forEach(tab => {
    const selected = tab === button;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  const image = document.querySelector('#yard-image');
  image.src = `assets/${yard.image}`;
  image.alt = yard.alt;
  document.querySelector('#yard-name').textContent = yard.name;
  document.querySelector('#yard-number').textContent = yard.number;
  document.querySelector('#yard-description').textContent = yard.description;
  document.querySelector('#yard-panel').setAttribute('aria-labelledby', button.id);
}
yardTabs.forEach((button, index) => {
  button.addEventListener('click', () => chooseYard(button));
  button.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % yardTabs.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + yardTabs.length) % yardTabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = yardTabs.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    chooseYard(yardTabs[next]);
    yardTabs[next].focus();
  });
});
document.querySelector('.yard-tabs').hidden = false;

document.querySelectorAll('[data-explore-yard]').forEach(link => {
  link.addEventListener('click', () => {
    const tab = yardTabs.find(item => item.dataset.yard === link.dataset.exploreYard);
    if (!tab) return;
    chooseYard(tab);
    tab.focus({ preventScroll: true });
  });
});

const lawnStates = {
  before: {
    image: 'mowing-before.jpg',
    alt: "Buttercup House before mowing, with an uncut lawn.",
    caption: 'A fresh lawn, ready for a few passes.'
  },
  after: {
    image: 'mowing-after.jpg',
    alt: "The same Buttercup House lawn after mowing, with visible freshly cut lines.",
    caption: 'Same lawn. Your mowing lines.'
  }
};
const cutButtons = [...document.querySelectorAll('[data-cut]')];
cutButtons.forEach(button => button.addEventListener('click', () => {
  const state = lawnStates[button.dataset.cut];
  if (!state) return;
  cutButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  const image = document.querySelector('#comparison-image');
  image.src = `assets/${state.image}`;
  image.alt = state.alt;
  document.querySelector('#comparison-caption').textContent = state.caption;
}));
document.querySelector('.segmented-controls').hidden = false;

// Keep the still image for reduced motion, data-saving and no-JavaScript visits.
const mowingVideo = document.querySelector('#mowing-video');
const clipControl = document.querySelector('.clip-control');
if (mowingVideo && clipControl) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  let inView = false;
  let manuallyPaused = false;
  let requestedPlayback = false;
  clipControl.hidden = false;
  mowingVideo.muted = true;

  function showPlaybackState() {
    clipControl.textContent = mowingVideo.paused ? 'Play mowing clip' : 'Pause mowing clip';
  }
  function syncPlayback() {
    const mayAutoplay = !reducedMotion.matches && !connection?.saveData;
    if (!manuallyPaused && inView && !document.hidden && (mayAutoplay || requestedPlayback)) {
      if (!mowingVideo.getAttribute('src')) mowingVideo.src = mowingVideo.dataset.src;
      // Safari/Low Power Mode can reject autoplay; the play button stays usable.
      mowingVideo.play().catch(showPlaybackState);
    } else {
      mowingVideo.pause();
    }
  }
  mowingVideo.addEventListener('playing', () => {
    mowingVideo.hidden = false;
    showPlaybackState();
  });
  mowingVideo.addEventListener('pause', showPlaybackState);
  mowingVideo.addEventListener('error', () => {
    mowingVideo.hidden = true;
    clipControl.hidden = true;
  });
  clipControl.addEventListener('click', () => {
    manuallyPaused = !mowingVideo.paused;
    requestedPlayback = !manuallyPaused;
    syncPlayback();
  });
  reducedMotion.addEventListener('change', () => {
    requestedPlayback = false;
    if (reducedMotion.matches) mowingVideo.hidden = true;
    syncPlayback();
  });
  connection?.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    }, { threshold: 0.15 }).observe(document.querySelector('.hero-picture'));
  } else {
    inView = true;
    syncPlayback();
  }
}

const moods = {
  afternoon: { name: 'Afternoon', image: 'mood-v11-afternoon.jpg', alt: 'Pumpkin Porch in afternoon light, with autumn trees and pumpkins.' },
  sunset: { name: 'Sunset', image: 'mood-v11-sunset.jpg', alt: 'The same Pumpkin Porch lawn in warm sunset light, with glowing windows and pumpkins.' },
  moonlight: { name: 'Moonlight', image: 'mood-v11-moonlight.jpg', alt: 'The same Pumpkin Porch lawn in soft moonlight, with warm windows and glowing jack-o-lanterns.' }
};
const moodButtons = [...document.querySelectorAll('[data-mood]')];
moodButtons.forEach(button => button.addEventListener('click', () => {
  const mood = moods[button.dataset.mood];
  if (!mood) return;
  moodButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  const image = document.querySelector('#mood-image');
  image.src = `assets/${mood.image}`;
  image.alt = mood.alt;
  document.querySelector('#mood-caption').textContent = `Pumpkin Porch · ${mood.name}`;
}));
document.querySelector('.mood-controls').hidden = false;
