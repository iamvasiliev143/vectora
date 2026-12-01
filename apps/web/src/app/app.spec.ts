import { TestBed } from '@angular/core/testing';
import { provideTaiga } from '@taiga-ui/core';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideTaiga()],
    }).compileComponents();
  });

  it('renders the shell inside tui-root', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('tui-root')).not.toBeNull();
    expect(root.querySelector('h1')?.textContent).toContain('Vectora OS');
    expect(root.querySelector('button[tuiButton]')?.textContent).toContain(
      'Get started',
    );
  });
});
