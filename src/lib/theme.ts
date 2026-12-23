import { STORAGE_KEYS } from './storage';

/** Runs in <head> before first paint so the saved theme never flashes. */
export const themeScript = `(function(){var t=null;try{t=localStorage.getItem('${STORAGE_KEYS.theme}')}catch(e){}if(t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')})()`;
