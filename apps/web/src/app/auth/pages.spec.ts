// SPDX-License-Identifier: AGPL-3.0-only
import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { provideTaiga } from '@taiga-ui/core';
import { AuthService } from './auth.service';
import { SetupPage } from './setup.page';
import { SignInPage } from './sign-in.page';

const USER = {
  id: '7d3f8a52-1c3e-4b8f-9a4e-2f6d1c0b5e91',
  email: 'admin@example.test',
  instanceAdmin: true,
};

function setup(next: string | null = null) {
  const auth = {
    signIn: vi.fn(async () => USER),
    setUp: vi.fn(async () => USER),
  };
  const router = { navigateByUrl: vi.fn(async () => true) };
  TestBed.configureTestingModule({
    providers: [
      provideTaiga(),
      { provide: AuthService, useValue: auth },
      { provide: Router, useValue: router },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            queryParamMap: convertToParamMap(next ? { next } : {}),
          },
        },
      },
    ],
  });
  return { auth, router };
}

function type(root: HTMLElement, name: string, value: string) {
  const input = root.querySelector<HTMLInputElement>(
    `input[formcontrolname="${name}"]`,
  );
  if (!input) throw new Error(`no input ${name}`);
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

async function submit(
  fixture: { whenStable(): Promise<unknown> },
  root: HTMLElement,
) {
  root.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
  await fixture.whenStable();
}

describe('SignInPage', () => {
  it('labels both fields and uses the browser password manager hints', async () => {
    setup();
    const fixture = TestBed.createComponent(SignInPage);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const email = root.querySelector('input[formcontrolname="email"]');
    const password = root.querySelector('input[formcontrolname="password"]');
    expect(email?.closest('label')?.textContent).toContain('Email');
    expect(password?.closest('label')?.textContent).toContain('Password');
    expect(email?.getAttribute('autocomplete')).toBe('username');
    expect(password?.getAttribute('autocomplete')).toBe('current-password');
    expect(root.querySelector('h1')?.textContent).toContain('Sign in');
  });

  it('does not call the server with an empty form', async () => {
    const { auth } = setup();
    const fixture = TestBed.createComponent(SignInPage);
    const root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    await submit(fixture, root);
    expect(auth.signIn).not.toHaveBeenCalled();
  });

  it('signs in and returns to the page the visitor came from', async () => {
    const { auth, router } = setup('/issues');
    const fixture = TestBed.createComponent(SignInPage);
    const root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    type(root, 'email', 'admin@example.test');
    type(root, 'password', 'correct horse battery');
    await submit(fixture, root);
    expect(auth.signIn).toHaveBeenCalledWith({
      email: 'admin@example.test',
      password: 'correct horse battery',
    });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/issues');
  });

  it('never follows a return address outside the app', async () => {
    const { router } = setup('//evil.test/phish');
    const fixture = TestBed.createComponent(SignInPage);
    const root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    type(root, 'email', 'admin@example.test');
    type(root, 'password', 'correct horse battery');
    await submit(fixture, root);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('shows the server message as an alert and clears the password', async () => {
    const { auth } = setup();
    auth.signIn.mockRejectedValueOnce(
      new HttpErrorResponse({
        status: 401,
        error: {
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Invalid email or password',
        },
      }),
    );
    const fixture = TestBed.createComponent(SignInPage);
    const root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    type(root, 'email', 'admin@example.test');
    type(root, 'password', 'wrong password');
    await submit(fixture, root);
    expect(root.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      'Invalid email or password',
    );
    expect(
      root.querySelector<HTMLInputElement>('input[formcontrolname="password"]')
        ?.value,
    ).toBe('');
  });
});

describe('SignInPage: accessibility and notices', () => {
  it('marks invalid fields, links their messages and focuses the first one', async () => {
    setup();
    const fixture = TestBed.createComponent(SignInPage);
    const root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    await fixture.whenStable();
    const email = root.querySelector<HTMLInputElement>(
      'input[formcontrolname="email"]',
    );
    expect(email?.getAttribute('aria-invalid')).not.toBe('true');
    await submit(fixture, root);
    expect(document.activeElement).toBe(email);
    // Taiga marks the field after its validator runs (asynchronously).
    await vi.waitFor(() =>
      expect(email?.getAttribute('aria-invalid')).toBe('true'),
    );
    await fixture.whenStable();
    // The field points at an element that holds its message.
    const described = (email?.getAttribute('aria-describedby') ?? '')
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ');
    expect(described).toContain('Required');
    root.remove();
  });

  it('explains an unreachable server and a setup someone else finished', async () => {
    for (const [query, text] of [
      [{ unavailable: '1' }, 'Cannot reach the server'],
      [{ setup: 'taken' }, 'already set up'],
    ] as const) {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideTaiga(),
          { provide: AuthService, useValue: {} },
          { provide: Router, useValue: {} },
          {
            provide: ActivatedRoute,
            useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
          },
        ],
      });
      const fixture = TestBed.createComponent(SignInPage);
      await fixture.whenStable();
      expect(
        (fixture.nativeElement as HTMLElement).querySelector('[role="status"]')
          ?.textContent,
      ).toContain(text);
    }
  });
});

describe('SetupPage', () => {
  async function fill(root: HTMLElement, password = 'correct horse battery') {
    type(root, 'setupCode', 'AB12-CD34-EF56');
    type(root, 'email', 'admin@example.test');
    type(root, 'password', password);
  }

  it('tells where the setup code is', async () => {
    setup();
    const fixture = TestBed.createComponent(SetupPage);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'docker compose logs vectora',
    );
  });

  it('refuses a password shorter than the contract minimum without calling the server', async () => {
    const { auth } = setup();
    const fixture = TestBed.createComponent(SetupPage);
    const root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    await fill(root, 'short');
    await submit(fixture, root);
    expect(auth.setUp).not.toHaveBeenCalled();
  });

  it('creates the admin and opens the app', async () => {
    const { auth, router } = setup();
    const fixture = TestBed.createComponent(SetupPage);
    const root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    await fill(root);
    await submit(fixture, root);
    expect(auth.setUp).toHaveBeenCalledWith({
      setupCode: 'AB12-CD34-EF56',
      email: 'admin@example.test',
      password: 'correct horse battery',
    });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
  });

  it('goes to sign-in when someone else finished setup first', async () => {
    const { auth, router } = setup();
    auth.setUp.mockRejectedValueOnce(
      new HttpErrorResponse({ status: 409, error: null }),
    );
    const fixture = TestBed.createComponent(SetupPage);
    const root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    await fill(root);
    await submit(fixture, root);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/sign-in?setup=taken');
  });

  it('shows a wrong setup code as an alert', async () => {
    const { auth } = setup();
    auth.setUp.mockRejectedValueOnce(
      new HttpErrorResponse({
        status: 403,
        error: {
          statusCode: 403,
          error: 'Forbidden',
          message: 'Invalid setup code',
        },
      }),
    );
    const fixture = TestBed.createComponent(SetupPage);
    const root = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();
    await fill(root);
    await submit(fixture, root);
    expect(root.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      'Invalid setup code',
    );
  });
});
