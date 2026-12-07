import { centralDate, isAvailable } from '../lib/cocktail-availability.js';
import { hoursStatus, hoursMessage, upcomingHoursDate } from '../lib/business-hours.js';

const hoursNodes=[...document.querySelectorAll<HTMLElement>('[data-hours-config]')].flatMap(node=>{
  try{return [{node,config:JSON.parse(node.dataset.hoursConfig||'')}];}catch{return [];}
});
const hoursNotices=document.querySelector<HTMLElement>('[data-hours-notices]');
function refreshBusinessHours(){
  const now=new Date();
  for(const {node,config} of hoursNodes){
    try{
      const result=hoursStatus(config.weekly,config.exceptions,now);
      const text=hoursMessage(result),label=node.querySelector('[data-hours-status]');
      if(label&&label.textContent!==text)label.textContent=text;
      node.dataset.state=result.open?'open':'closed';
    }catch{
      const label=node.querySelector('[data-hours-status]');
      if(label)label.textContent='See posted hours for opening and closing times.';
      delete node.dataset.state;
    }
  }
  if(hoursNotices){
    for(const notice of hoursNotices.querySelectorAll<HTMLElement>('[data-hours-date]'))notice.hidden=!upcomingHoursDate(notice.dataset.hoursDate||'',now);
    hoursNotices.hidden=!hoursNotices.querySelector('[data-hours-date]:not([hidden])');
  }
}
if(hoursNodes.length){
  refreshBusinessHours();
  window.setInterval(refreshBusinessHours,30000);
  window.addEventListener('pageshow',refreshBusinessHours);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBusinessHours();});
}

const navButton = document.querySelector<HTMLButtonElement>('#nav-toggle');
const nav = document.querySelector<HTMLElement>('#mobile-nav');
const header = document.querySelector<HTMLElement>('.site-header');
const mobile = window.matchMedia('(max-width: 820px)');
const navIsOpen = () => navButton?.getAttribute('aria-expanded') === 'true';
const navBackground = [...document.querySelectorAll<HTMLElement>('main, body > footer')];
function setNavBackgroundInert(inert:boolean) {
  for(const element of navBackground)element.inert = inert;
}

function closeNav(restoreFocus = false) {
  if (!navButton || !nav) return;
  navButton.setAttribute('aria-expanded', 'false');
  navButton.setAttribute('aria-label', 'Open navigation');
  nav.hidden = true;
  document.body.classList.remove('nav-open');
  setNavBackgroundInert(false);
  if (restoreFocus) navButton.focus({preventScroll:true});
}
navButton?.addEventListener('click', () => {
  if (!nav) return;
  if (navIsOpen()) { closeNav(true); return; }
  navButton.setAttribute('aria-expanded','true');
  navButton.setAttribute('aria-label','Close navigation');
  nav.hidden = false;
  document.body.classList.add('nav-open');
  setNavBackgroundInert(true);
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeNav()));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navIsOpen()) {
    event.preventDefault();
    closeNav(true);
  }
});
document.addEventListener('pointerdown', event => {
  if (navIsOpen() && event.target instanceof Node && !header?.contains(event.target)) closeNav(true);
}, {passive:true});
document.addEventListener('focusin', event => {
  if (navIsOpen() && event.target instanceof Node && !header?.contains(event.target)) closeNav();
});
function syncNavBreakpoint() {
  if (mobile.matches || !navIsOpen()) return;
  const focusedInNav = nav?.contains(document.activeElement) || document.activeElement === navButton;
  closeNav();
  if (focusedInNav) {
    const desktopLink = header?.querySelector<HTMLElement>('.desktop-nav [aria-current="page"]') || header?.querySelector<HTMLElement>('.desktop-nav a');
    desktopLink?.focus({preventScroll:true});
  }
}
mobile.addEventListener?.('change',syncNavBreakpoint);
window.addEventListener('resize',syncNavBreakpoint);
window.addEventListener('pageshow',event=>{ if(event.persisted)closeNav(); });

function syncHeaderHeight() {
  if(header)document.documentElement.style.setProperty('--sticky-header-height', Math.ceil(header.getBoundingClientRect().height)+'px');
}
syncHeaderHeight();
if(header && 'ResizeObserver' in window)new ResizeObserver(syncHeaderHeight).observe(header);
else window.addEventListener('resize',syncHeaderHeight,{passive:true});

const search = document.querySelector<HTMLInputElement>('#menu-search');
const categories = document.querySelector<HTMLElement>('#menu-filters');
const cards = [...document.querySelectorAll<HTMLElement>('.menu-item')];
const resultCount = document.querySelector<HTMLElement>('#menu-results-count');
const emptyState = document.querySelector<HTMLElement>('#menu-empty');
const unavailableState = document.querySelector<HTMLElement>('#menu-unavailable');
const menuToolbar = document.querySelector<HTMLElement>('[data-menu-toolbar]');
const menuResets = [...document.querySelectorAll<HTMLButtonElement>('[data-menu-reset]')];
const categoryButtons = [...(categories?.querySelectorAll<HTMLButtonElement>('button[data-filter]') || [])];
const menuCollections = [...document.querySelectorAll<HTMLElement>('[data-menu-collection]')];
const featuredFallback = document.querySelector<HTMLElement>('[data-featured-fallback]');
const featuredGrid = document.querySelector<HTMLElement>('[data-featured-grid]');
const featuredCards = [...(featuredGrid?.querySelectorAll<HTMLElement>('.featured-card') || [])];
function availableCard(card:HTMLElement,day:string){
  return isAvailable({available_from:card.dataset.availableFrom,available_until:card.dataset.availableUntil},day);
}
let filter = 'all';
function refreshMenu() {
  if(!cards.length)return;
  const day=centralDate();
  const available=cards.filter(card=>availableCard(card,day));
  const liveCategories=new Set(available.map(card=>card.dataset.category));
  if(filter!=='all'&&!liveCategories.has(filter))filter='all';
  for(const button of categoryButtons){
    button.hidden=button.dataset.filter!=='all'&&!liveCategories.has(button.dataset.filter);
    button.setAttribute('aria-pressed',String(button.dataset.filter===filter));
  }
  const q = (search?.value || '').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase().trim();
  let shown = 0;
  for (const card of cards) {
    const matchCategory = filter === 'all' || card.dataset.category === filter;
    const matchText = (card.dataset.search || '').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase().includes(q);
    const visible = availableCard(card,day) && matchCategory && matchText;
    card.hidden = !visible;
    if (visible) shown++;
  }
  for(const collection of menuCollections) collection.hidden = !collection.querySelector('.menu-item:not([hidden])');
  if (resultCount) {
    const next=`${shown} ${shown === 1 ? 'cocktail' : 'cocktails'}`;
    if(resultCount.textContent!==next)resultCount.textContent=next;
    resultCount.hidden=available.length===0;
  }
  if(menuToolbar)menuToolbar.hidden=available.length===0;
  if(unavailableState)unavailableState.hidden=available.length>0;
  if (emptyState) emptyState.hidden = shown > 0 || available.length === 0;
  for (const reset of menuResets) reset.hidden = available.length === 0 || (filter === 'all' && !search?.value);
}
search?.addEventListener('input', refreshMenu);
for (const reset of menuResets) reset.addEventListener('click', () => {
  filter = 'all';
  if (search) search.value = '';
  refreshMenu();
  // The clicked reset is hidden after clearing, so return focus to the search control.
  search?.focus({preventScroll:true});
});
categories?.addEventListener('click', event => {
  const target = event.target as HTMLElement;
  const button = target.closest<HTMLButtonElement>('button[data-filter]');
  if (!button) return;
  filter = button.dataset.filter || 'all';
  categories.querySelectorAll<HTMLButtonElement>('button[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  refreshMenu();
});
function refreshFeatured(){
  if(!featuredGrid)return;
  const day=centralDate();
  let shown=0;
  for(const card of featuredCards){
    const visible=availableCard(card,day)&&shown<3;
    card.hidden=!visible;
    if(visible){
      shown++;
      const ordinal=card.querySelector('.featured-ordinal');
      if(ordinal)ordinal.textContent=String(shown).padStart(2,'0');
    }
  }
  featuredGrid.hidden=shown===0;
  if(featuredFallback)featuredFallback.hidden=shown>0;
}
function refreshAvailability(){refreshMenu();refreshFeatured();}
refreshAvailability();
// Only pages with scheduled entries need a date check while left open.
if([...cards,...featuredCards].some(card=>card.dataset.availableFrom||card.dataset.availableUntil)){
  window.setInterval(refreshAvailability,60000);
  window.addEventListener('pageshow',refreshAvailability);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAvailability();});
}

const modal = document.querySelector<HTMLDialogElement>('#gallery-dialog');
const modalImage = modal?.querySelector<HTMLImageElement>('img');
const modalCaption = modal?.querySelector<HTMLElement>('[data-dialog-caption]');
const modalCount = modal?.querySelector<HTMLElement>('[data-dialog-count]');
const tiles = [...document.querySelectorAll<HTMLButtonElement>('[data-gallery-src]')];
let galleryTrigger: HTMLButtonElement | null = null;
let galleryIndex = 0;
let backdropDown = false;
function showGalleryPhoto(index:number) {
  if (!modalImage || !modalCaption || !tiles.length) return;
  galleryIndex = ((index%tiles.length)+tiles.length)%tiles.length;
  const tile = tiles[galleryIndex];
  const src = tile.dataset.gallerySrc;
  if (!src) return;
  modalImage.alt = tile.dataset.galleryAlt || '';
  modalImage.src = src;
  modalCaption.textContent = tile.dataset.galleryAlt || '';
  if(modalCount)modalCount.textContent = 'Photo '+(galleryIndex+1)+' of '+tiles.length;
}
modal?.addEventListener('close', () => {
  // A queued close event must not unlock a dialog that has already reopened.
  if(modal.open)return;
  document.body.classList.remove('gallery-open');
  galleryTrigger?.focus({preventScroll:true});
  galleryTrigger = null;
  backdropDown = false;
});
tiles.forEach((button,index) => {
  button.addEventListener('click', () => {
    if (!modal || !modalImage || !modalCaption || !button.dataset.gallerySrc) return;
    galleryTrigger = button;
    showGalleryPhoto(index);
    if (!modal.open) modal.showModal();
    document.body.classList.add('gallery-open');
    modal.querySelector<HTMLButtonElement>('[data-dialog-close]')?.focus({preventScroll:true});
  });
});
modal?.querySelector<HTMLButtonElement>('[data-dialog-close]')?.addEventListener('click', () => modal.close());
modal?.querySelector<HTMLButtonElement>('[data-dialog-prev]')?.addEventListener('click',()=>showGalleryPhoto(galleryIndex-1));
modal?.querySelector<HTMLButtonElement>('[data-dialog-next]')?.addEventListener('click',()=>showGalleryPhoto(galleryIndex+1));
modal?.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    event.preventDefault();
    showGalleryPhoto(galleryIndex+(event.key==='ArrowLeft'?-1:1));
  }
});
function outsideDialog(event:MouseEvent|PointerEvent) {
  if (!modal || event.target!==modal) return false;
  const r=modal.getBoundingClientRect();
  return event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom;
}
modal?.addEventListener('pointerdown',event=>{backdropDown=outsideDialog(event);});
modal?.addEventListener('pointercancel',()=>{backdropDown=false;});
modal?.addEventListener('click',event=>{
  if(backdropDown&&outsideDialog(event))modal.close();
  backdropDown=false;
});

// Prevent a just-expired event from lingering between successful static rebuilds.
const eventSection = document.querySelector<HTMLElement>('#upcoming-events');
if (eventSection) {
  const now = Date.now();
  eventSection.querySelectorAll<HTMLElement>('[data-event-end]').forEach(item => {
    const end = Date.parse(item.dataset.eventEnd || '');
    if (!Number.isNaN(end) && end < now) item.hidden = true;
  });
  if (!eventSection.querySelector('[data-event-end]:not([hidden])')) eventSection.hidden = true;
}
