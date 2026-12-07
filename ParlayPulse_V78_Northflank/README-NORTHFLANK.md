# ParlayPulse V78 on Northflank

1. Extract this ZIP and commit its contents to your GitHub repository.
   Keep `Dockerfile`, `.dockerignore` and `site/` at the repository root.
2. In your Northflank Developer Sandbox project, create a combined service.
   Connect your repository and select its `main` branch, or the branch you
   committed the files to.
3. Select Dockerfile as the build method. Use `/Dockerfile` with the
   repository root as the build context.
4. Expose public HTTP port `3000`. The Dockerfile sets `PORT=3000`.
   Use `/healthz` for the HTTP health check.
5. Add runtime variables in Northflank as needed, then open the service URL
   and check the scanner before pointing a live domain at it.

| Runtime variable | When it is needed |
|---|---|
| `TENNIS_ATP_CSV_URL` | ATP historical match statistics |
| `TENNIS_WTA_CSV_URL` | WTA historical match statistics |
| `TABLE_TENNIS_API_KEY` | Optional table tennis data provider |
| `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` | Optional server-side tennis profile cache |

Use the actual licensed tennis feed URLs. Store secret values in the
dashboard. The ZIP contains no feed credentials. The browser continues to
use the existing Supabase integration. The included settlement workflow
uses your existing GitHub Actions secrets.

To run locally, use `node site/server.mjs` and open `http://localhost:3000/`.
