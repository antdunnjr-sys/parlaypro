# ParlayPulse V78 on Render

Commit the extracted folder's contents to the existing GitHub repository so
`render.yaml`, `site/`, and `.github/` are all at the repository root. The
Render configuration reads from `site/`.

In the Render dashboard, select **New > Blueprint**, connect the GitHub
repository, and deploy the `main` branch using the included `render.yaml`.
The blueprint chooses a Free Node web service. Use the Render URL shown
after deploy. The site and its API routes share this service.

The existing Supabase odds-cache and database remain in use. For tennis ratings,
copy any configured `TENNIS_ATP_CSV_URL` and `TENNIS_WTA_CSV_URL` into Render's
environment settings. `TABLE_TENNIS_API_KEY` is optional. If you use Supabase's
server-side tennis cache, also configure `SUPABASE_URL` and
`SUPABASE_SERVICE_ROLE_KEY` in Render's environment settings.
Keep secret values in the hosting dashboard or repository secrets.

For automated settlement and the cloud Accuracy Lab, add the existing
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` as GitHub Actions repository
secrets. The included workflow runs on the default branch. You can test it
from **Actions > ParlayPulse results settlement > Run workflow**. The settlement
worker reuses the existing Supabase claims and ledger.

To run locally: `node site/server.mjs`. The default address is
`http://localhost:3000/`. The health check is `/healthz`.
