# Winter 2027 rollout

Apply the winter_2027 migration to the ICG Supabase project before releasing this branch. It retains Fall records and uses junior-associate-winter-2027 as the Winter position. Deploy the ATS to apply.irvineconsultinggroup.com using the existing project configuration. Confirm the Winter card is available and submit a designated test account with a PDF. Check the officer dashboard, resume download, receipt email and any configured spreadsheet integration. Confirm Fall applicants are absent from Winter lists.

The application window starts December 28 at midnight Pacific. The countdown ends January 6 at 11:59 PM Pacific. Creation and editing stop at January 7 at 12:05 AM Pacific. Confirm interview times and rooms before sending invitations. The dates have changed and the prior time blocks and room mapping remain.

## Booking

Leave NEXT_PUBLIC_COFFEE_CHATS_ENABLED (ATS) and REACT_APP_COFFEE_CHATS_ENABLED (website) unset until the team opens booking. On approval, set both to true and rebuild both projects. The window is restricted to December 29 through January 6 Pacific. Confirm each of the five hosts has available slots in Calendly. The website and ATS controls do not change external Calendly availability.

## Local submission check

Run from the ATS root after npm ci. This uses a disposable database with a minimal base schema and substitutes for auth, storage, email and the spreadsheet hook. No live accounts or appointments are used.

```sh
qa=$(mktemp -d)
npm install --prefix "$qa" tsx@4.23.16 @electric-sql/pglite@0.6.4
NODE_PATH="$qa/node_modules" "$qa/node_modules/.bin/tsx" scripts/test-winter-2027.cjs
```
