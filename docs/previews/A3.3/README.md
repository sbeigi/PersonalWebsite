# A3.3 — Reader identity and discussion previews

Status: **In review, awaiting owner approval.** All examples and user names are fictional; the interface is an isolated design preview. No login, CAPTCHA verification, persistence, messaging, SMS or real moderation takes place.

Start from the repository root:

```powershell
python -m http.server 4193 --bind 127.0.0.1 --directory docs/previews
```

- Login: http://127.0.0.1:4193/A3.3/account.html?view=login
- Registration / verification / recovery: `account.html?view=register`, `?view=verify`, `?view=recover` under the same path.
- Profile: http://127.0.0.1:4193/A3.3/profile.html
- Settings / sessions / notifications: `profile.html?view=settings`, `?view=sessions`, `?view=notifications`.
- Standalone article/project discussion: http://127.0.0.1:4193/A3.3/discussion.html?kind=article and `?kind=project`.
- Integrated article and project design previews: http://127.0.0.1:4193/A3.3/article-discussion.html and http://127.0.0.1:4193/A3.3/project-discussion.html. These copies preserve the earlier templates and mount the shared discussion on stable content IDs; earlier files are untouched.
- Moderation: http://127.0.0.1:4193/A3.3/moderation.html

A2 header/fonts/palette, A3.1 reading layout and A3.2 admin workspace are reused. The “display signed-in state” button only demonstrates comment UX; it performs no authentication. New sample comments/replies remain pending; fake CAPTCHA boxes do not validate anything. Moderation actions and session controls change local preview state only. All state disappears on reload. Opt-in settings default off; SMS disabled until verified phone. No message, email, SMS, account or CAPTCHA token is sent. Public examples are not actual reader data. See `../../A3.3_REQUIREMENTS.md` for mandatory server-side security and phase implications.

## Validation

Chrome: 11 standalone views at 1440/1024/768/390/320, plus two integrated views at 1440/768/390/320; no page-level overflow or runtime/HTTP errors. Exercised recovery channel, session revocation, signed-in demo, reply/pending and pagination, moderation filtering/approve/reply/spam. axe-core WCAG 2/2.1 A/AA automated checks found zero violations on registration, notification settings, discussion and moderation at 1440/390. Desktop/mobile screenshots in `evidence/`. `node --check`, TypeScript `--strict --noEmit` for contracts/typed fixtures and `git diff --check` passed. Static previews have no framework build/lint. No physical-device, screen-reader, full WCAG, cross-browser, real security, delivery or performance validation claimed.
