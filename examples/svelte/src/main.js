// Das ist alles, was ein Projekt einbindet: Tokens, das CSS aller Komponenten, das Verhalten.
import '@zeitonline/zds/dist/tokens.css';
import '@zeitonline/zds/dist/zds.css';
import '@zeitonline/zds/dist/behaviors.js';
import './page.css';
// Wie auf zeit.de: Ohne die Klasse js am <html> klappt das Accordion nicht zu (.js .z-accordion …).
document.documentElement.classList.add('js');
import { mount } from 'svelte';
import App from './App.svelte';

mount(App, { target: /** @type {HTMLElement} */ (document.getElementById('app')) });
