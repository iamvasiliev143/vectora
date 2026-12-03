// SPDX-License-Identifier: AGPL-3.0-only
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TUI_DARK_MODE, provideTaiga } from '@taiga-ui/core';
import { App } from './app';
import { appRoutes } from './app.routes';
import { NAV_ITEMS } from './navigation';

describe('App shell', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideTaiga(), provideRouter(appRoutes)],
    }).compileComponents();
  });

  async function render() {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return {
      fixture,
      root: fixture.nativeElement as HTMLElement,
    };
  }

  it('renders the layout inside tui-root', async () => {
    const { root } = await render();
    expect(root.querySelector('tui-root')).not.toBeNull();
    expect(root.querySelector('header')).not.toBeNull();
    expect(root.querySelector('nav[aria-label="Main"]')).not.toBeNull();
    expect(root.querySelector('main#main')).not.toBeNull();
    expect(root.querySelector('a.skip-link')?.getAttribute('href')).toBe(
      '#main',
    );
    const logo = root.querySelector<HTMLImageElement>('header a.brand img');
    expect(logo?.getAttribute('alt')).toBe('Vectora OS');
    expect(logo?.getAttribute('src')).toBe(
      'assets/brand/vectora-mark-light.svg',
    );
  });

  it('links every MVP module from the sidebar', async () => {
    const { root } = await render();
    const links = [
      ...root.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Main"] a'),
    ];
    expect(links.map((link) => link.textContent?.trim())).toEqual(
      NAV_ITEMS.map((item) => item.label),
    );
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      NAV_ITEMS.map((item) => `/${item.path}`),
    );
  });

  it('toggles the theme and labels the button with the next action', async () => {
    const { fixture, root } = await render();
    const darkMode = TestBed.inject(TUI_DARK_MODE);
    const toggle = () =>
      root.querySelector<HTMLButtonElement>('header button[tuiIconButton]');

    darkMode.set(false);
    await fixture.whenStable();
    expect(toggle()?.getAttribute('aria-label')).toBe('Switch to dark theme');

    toggle()?.click();
    await fixture.whenStable();
    expect(darkMode()).toBe(true);
    expect(localStorage.getItem('tuiDark')).toBe('true');
    expect(toggle()?.getAttribute('aria-label')).toBe('Switch to light theme');
  });

  it('opens the command palette with Ctrl+K', async () => {
    const { fixture } = await render();
    document.dispatchEvent(
      new KeyboardEvent('keydown', { code: 'KeyK', key: 'k', ctrlKey: true }),
    );
    await fixture.whenStable();
    expect(document.querySelector('tui-dialog')).not.toBeNull();
    expect(document.querySelector('tui-dialog input[tuiInput]')).not.toBeNull();
  });
});
