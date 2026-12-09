# Project implementation rules

- Keep browser image selection and size validation in `src/utils/scanImage.ts`, and server-side AI image validation in the Edge Function-local `image.ts`; separate trust-boundary checks make the server validation independently testable.
- Apply Lovable Database schema and permission changes through Drizzle Kit custom migrations; keep its generated journal and snapshots with each migration so database history remains reproducible.
- Complete focus sessions and update trusted study totals through authenticated Edge Functions and server-validated database operations; client timers are display-only for reward eligibility.
- Keep focus countdowns deadline-based and separate study time from breaks; route app focus controls through an origin-checked extension bridge so distractions block only during active sessions.