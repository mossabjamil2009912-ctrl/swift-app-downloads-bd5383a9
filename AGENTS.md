<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Preserve the target TanStack bootstrap and pinned framework versions when importing source; only merge application dependencies.
- Store migrated media through asset pointers and resolve dynamic public paths centrally so the imported app does not depend on the original deployment.
- Orders use Lovable authenticated ownership and server-verified roles; phone numbers and browser flags never establish access.
- Standalone SLD entry uses a pure input adapter and the existing diagram renderer; this keeps load-free system entry separate from economic studies and makes preliminary protection proposals testable.
- Standalone SLD validates known battery voltage ranges and passes user-entered continuous battery current per inverter into the renderer; one shared current basis prevents false overload rejection and inconsistent protection ratings.
- Embedded/sw=off mode bypasses persisted order and media snapshots, cleans only app-owned caches/workers, and uses verified bearer auth; this avoids stale data without deleting messaging state or weakening access checks.
- Query clients remain request-scoped and non-persistent; lifecycle invalidation and private no-store API responses keep embedded data fresh without sharing account caches.
- CRM quotes use a separate route and a secret-backed server function returning only validated catalog fields; prices never come from old bot defaults, and failed refreshes block issuing PDFs.
- Quote arithmetic is isolated in a pure CRM-transcribed module with explicit live formula parameters; do not independently replace the string solver or automatic-rule quantity logic.
- Remembered quote name/phone are contact preferences only, not a verified team identity or authorization; private order/admin flows retain verified authentication.
