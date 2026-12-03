// SPDX-License-Identifier: AGPL-3.0-only
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  TUI_DARK_MODE,
  TuiButton,
  TuiError,
  TuiIcon,
  TuiInput,
  TuiLabel,
  TuiNotification,
  TuiTextfield,
} from '@taiga-ui/core';
import { TuiButtonLoading, TuiPassword } from '@taiga-ui/kit';
import { safeReturnUrl } from './auth.guards';
import { AuthService } from './auth.service';
import { errorMessage } from './error-message';
import { validationErrors } from './validation-errors';

@Component({
  selector: 'vec-sign-in-page',
  imports: [
    ReactiveFormsModule,
    TuiButton,
    TuiButtonLoading,
    TuiError,
    TuiIcon,
    TuiInput,
    TuiLabel,
    TuiNotification,
    TuiPassword,
    TuiTextfield,
  ],
  providers: [validationErrors],
  template: `
    <main class="card" aria-labelledby="sign-in-title">
      <img class="logo" alt="" width="59" height="32" [src]="logo()" />
      <h1 id="sign-in-title" class="title">Sign in to Vectora OS</h1>
      <p class="lead">Use the email and password of your account.</p>
      @if (error(); as message) {
        <div
          appearance="negative"
          class="alert"
          role="alert"
          size="m"
          tuiNotification
        >
          {{ message }}
        </div>
      }
      <form class="form" novalidate [formGroup]="form" (ngSubmit)="submit()">
        <label class="field" tuiLabel>
          Email
          <tui-textfield>
            <input
              autocomplete="username"
              formControlName="email"
              tuiInput
              type="email"
            />
          </tui-textfield>
        </label>
        <tui-error formControlName="email" />
        <label class="field" tuiLabel>
          Password
          <tui-textfield>
            <input
              autocomplete="current-password"
              formControlName="password"
              tuiInput
              type="password"
            />
            <tui-icon tuiPassword />
          </tui-textfield>
        </label>
        <tui-error formControlName="password" />
        <button
          class="submit"
          size="l"
          tuiButton
          type="submit"
          [loading]="submitting()"
        >
          Sign in
        </button>
      </form>
    </main>
  `,
  styleUrl: './auth-page.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignInPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly darkMode = inject(TUI_DARK_MODE);

  protected readonly logo = computed(() =>
    this.darkMode()
      ? 'assets/brand/vectora-mark.svg'
      : 'assets/brand/vectora-mark-light.svg',
  );
  protected readonly submitting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  protected async submit(): Promise<void> {
    if (this.submitting()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.error.set(null);
    try {
      await this.auth.signIn(this.form.getRawValue());
      await this.router.navigateByUrl(
        safeReturnUrl(this.route.snapshot.queryParamMap.get('next')),
      );
    } catch (error) {
      this.form.controls.password.reset();
      this.error.set(errorMessage(error, 'Sign-in failed. Try again.'));
    } finally {
      this.submitting.set(false);
    }
  }
}
