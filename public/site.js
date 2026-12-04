'use strict';
// These controls only change the local page. No storage, analytics or remote API.
const yardTabs = [...document.querySelectorAll('[data-yard]')];
const yardTabList = document.querySelector('.yard-tabs');

function selectYard(tab) {
  for (const item of yardTabs) {
    const active = item === tab;
    const panel = document.getElementById(item.getAttribute('aria-controls'));
    item.setAttribute('aria-selected', String(active));
    item.tabIndex = active ? 0 : -1;
    panel.hidden = !active;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', item.id);
  }
  // Scroll only the tab strip, not the page, when a selected house is offscreen.
  const strip = yardTabList.getBoundingClientRect();
  const selected = tab.getBoundingClientRect();
  if (selected.left < strip.left) yardTabList.scrollLeft += selected.left - strip.left - 6;
  if (selected.right > strip.right) yardTabList.scrollLeft += selected.right - strip.right + 6;
}

function linkedTab() {
  return yardTabs.find(tab => tab.getAttribute('aria-controls') === location.hash.slice(1));
}

function openLinkedYard() {
  const tab = linkedTab();
  if (!tab) return;
  selectYard(tab);
  const panel = document.getElementById(tab.getAttribute('aria-controls'));
  panel.focus({ preventScroll: true });
  panel.scrollIntoView({ block: 'start', behavior: 'instant' });
}

yardTabList.hidden = false;
selectYard(linkedTab() || yardTabs[0]);
if (linkedTab()) openLinkedYard();
window.addEventListener('hashchange', openLinkedYard);

yardTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => {
    const hash = '#' + tab.getAttribute('aria-controls');
    selectYard(tab);
    if (location.hash !== hash) history.pushState(history.state, '', hash);
  });
  tab.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % yardTabs.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + yardTabs.length) % yardTabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = yardTabs.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    const choice = yardTabs[next];
    selectYard(choice);
    history.replaceState(history.state, '', '#' + choice.getAttribute('aria-controls'));
    choice.focus();
  });
});

const lawnStates = {
  before: {
    image: 'mowing-before.jpg',
    alt: "Buttercup House before mowing, with an uncut lawn.",
    caption: 'Buttercup House before mowing.'
  },
  after: {
    image: 'mowing-after.jpg',
    alt: "The same Buttercup House lawn after mowing, with visible freshly cut lines.",
    caption: 'Buttercup House after mowing.'
  }
};
function wirePictureChoices(buttonSelector, imageSelector, captionSelector, stateFor) {
  const buttons = [...document.querySelectorAll(buttonSelector)];
  let selection = 0;
  for (const button of buttons) {
    button.addEventListener('click', async () => {
      const request = ++selection;
      if (button.getAttribute('aria-pressed') === 'true') return;
      const state = stateFor(button);
      const current = document.querySelector(imageSelector);
      const next = current.cloneNode(false);
      next.loading = 'eager';
      next.alt = state.alt;
      next.src = `assets/${state.image}`;
      try {
        await next.decode();
      } catch {
        return; // Keep the visible choice selected and available for another try.
      }
      if (request !== selection) return;
      current.replaceWith(next);
      document.querySelector(captionSelector).textContent = state.caption;
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    });
  }
}
wirePictureChoices('[data-cut]', '#comparison-image', '#comparison-caption', button => lawnStates[button.dataset.cut]);
document.querySelector('.segmented-controls').hidden = false;

// The poster and native player work without JavaScript. Fetch the clip on play.
const mowingVideo = document.querySelector('#mowing-video');
const soundtrack = document.querySelector('#soundtrack audio');
soundtrack.addEventListener('play', () => mowingVideo.pause());
mowingVideo.addEventListener('play', () => soundtrack.pause());
const playClip = document.querySelector('.play-clip');
if (mowingVideo && playClip) {
  const sound = document.querySelector('.clip-sound');
  const play = () => {
    mowingVideo.controls = true;
    mowingVideo.play().catch(() => {
      playClip.hidden = true;
      mowingVideo.focus();
    });
  };
  document.querySelectorAll('a[href="#gameplay"]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      if (location.hash !== '#gameplay') history.pushState(history.state, '', '#gameplay');
      document.querySelector('#gameplay').scrollIntoView({ block: 'start', behavior: 'instant' });
      play();
      mowingVideo.focus({ preventScroll: true });
    });
  });
  sound.hidden = false;
  sound.addEventListener('click', () => {
    mowingVideo.muted = !mowingVideo.muted;
    if (!mowingVideo.muted && mowingVideo.paused) play();
  });
  mowingVideo.addEventListener('volumechange', () => {
    sound.textContent = mowingVideo.muted ? 'Sound on' : 'Mute sound';
  });
  mowingVideo.controls = false;
  playClip.hidden = false;
  playClip.addEventListener('click', play);
  mowingVideo.addEventListener('playing', () => {
    if (document.activeElement === playClip) mowingVideo.focus();
    playClip.hidden = true;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) mowingVideo.pause();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        // A queued offscreen entry can arrive just after the gameplay link scrolls here.
        const rect = mowingVideo.getBoundingClientRect();
        if (rect.bottom <= 0 || rect.top >= window.innerHeight) mowingVideo.pause();
      }
    }).observe(mowingVideo);
  }
}

const moods = {
  afternoon: { name: 'Afternoon', image: 'mood-v11-afternoon.jpg', alt: 'Pumpkin Porch in afternoon light, with autumn trees and pumpkins.' },
  sunset: { name: 'Sunset', image: 'mood-v11-sunset.jpg', alt: 'The same Pumpkin Porch lawn in warm sunset light, with glowing windows and pumpkins.' },
  moonlight: { name: 'Moonlight', image: 'mood-v11-moonlight.jpg', alt: 'The same Pumpkin Porch lawn in soft moonlight, with warm windows and glowing jack-o-lanterns.' }
};
wirePictureChoices('[data-mood]', '#mood-image', '#mood-caption', button => {
  const mood = moods[button.dataset.mood];
  return { ...mood, caption: `Pumpkin Porch · ${mood.name}` };
});
document.querySelector('.mood-controls').hidden = false;
