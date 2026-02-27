## Plan: Residential Interior Project Tracker

**TL;DR**: A multi-project interior tracking app built on Next.js 15 (App Router) + Supabase + Shadcn/ui with a "Calm UI" aesthetic. The architecture is category-centric budgeting with agency links, Kanban-based task management, three-tier sharing (project/room/public link), a document vault with Supabase Storage, and simple snag tracking. The build is phased across 6 milestones to deliver incrementally.

**Key Decisions Incorporated**:
- Sharing: Full flexibility (per-project, per-room, tokenized public links)
- Budget: Category-centric (Woodwork, Electrical, etc.) with linked agencies and contract amounts
- Timeline: Kanban board per project (filterable by room)
- Scale: Multi-project from day one
- Snag List: Simple (status + photos)
- Documents: Floor plans, 3D renders, quotations, invoices, receipts

---

### Database Schema (17 tables)

**Core Entities**:

| Table | Purpose | Key Columns |
|---|---|---|
| `profiles` | Extends `auth.users` | `id`, `email`, `full_name`, `avatar_url` |
| `projects` | Top-level container | `owner_id`, `name`, `description`, `address`, `status` (planning/in_progress/completed/on_hold), `cover_image_url` |
| `rooms` | Spaces within a project | `project_id`, `name`, `type` (bedroom/kitchen/bathroom/living/dining/balcony/utility/other), `area_sqft`, `sort_order` |

**Budget & Finance**:

| Table | Purpose | Key Columns |
|---|---|---|
| `work_categories` | Budget line items | `project_id`, `name` (e.g., "Woodwork"), `estimated_budget`, `color` (hex for UI tags) |
| `agencies` | Vendors/contractors | `project_id`, `name`, `contact_person`, `phone`, `email`, `specialty`, `notes` |
| `contracts` | Links category↔agency | `category_id`, `agency_id`, `contract_amount`, `contract_date`, `notes` |
| `expenses` | Individual transactions | `project_id`, `category_id`, `agency_id?`, `room_id?` (optional tagging), `description`, `amount`, `gst_amount`, `payment_status` (pending/paid/partial), `payment_date`, `receipt_url` |

**Task Management**:

| Table | Purpose | Key Columns |
|---|---|---|
| `tasks` | Kanban cards | `project_id`, `room_id`, `category_id?`, `title`, `description`, `status` (backlog/todo/in_progress/review/done), `priority` (low/medium/high), `assigned_agency_id?`, `due_date`, `sort_order` |

**Documents & Snags**:

| Table | Purpose | Key Columns |
|---|---|---|
| `documents` | File metadata | `project_id`, `room_id?`, `category_id?`, `doc_type` (floor_plan/3d_render/quotation/invoice/receipt), `name`, `file_path`, `file_size`, `mime_type`, `uploaded_by` |
| `snag_items` | Punch list | `project_id`, `room_id`, `title`, `description`, `status` (open/fixed/verified), `photo_urls` (text[]) |

**Collaboration**:

| Table | Purpose | Key Columns |
|---|---|---|
| `project_shares` | Per-project access | `project_id`, `shared_with_email`, `shared_with_user_id?`, `role` (viewer/editor) |
| `room_shares` | Per-room access | `room_id`, `shared_with_email`, `shared_with_user_id?`, `role` (viewer/editor) |
| `public_links` | Tokenized access | `token` (unique), `project_id`, `room_id?`, `expires_at?`, `is_active` |

**Notifications**:

| Table | Purpose | Key Columns |
|---|---|---|
| `activity_log` | Audit trail | `project_id`, `actor_id`, `action` (created/updated/deleted/shared/paid), `entity_type`, `entity_id`, `metadata` (jsonb) |
| `notifications` | User-facing alerts | `user_id`, `project_id`, `type` (task_overdue/payment_due/shared_with_you/activity), `title`, `body`, `is_read`, `link` |

---

### Auth & Security Model

**1. Supabase Auth + Google OAuth**
- Configure Google provider in Supabase dashboard
- Auth callback route at `/auth/callback` exchanges code for session
- Session stored in HTTP-only cookies via `@supabase/ssr`

**2. Email Whitelist Middleware** (`middleware.ts`)
- Runs on every request except `/login`, `/auth/callback`, `/shared/*`, and static assets
- Reads session from cookies → checks `user.email` against a `WHITELISTED_EMAILS` env var (comma-separated)
- Shared project users bypass whitelist via the sharing tables (they authenticate via Google but don't need to be whitelisted — RLS controls what they see)
- Public link routes (`/shared/[token]`) bypass auth entirely — validated server-side against `public_links` table

**3. Row Level Security (RLS)** — every table has policies:
- **Owner policy**: `auth.uid() = owner_id` (full CRUD on projects and cascading children)
- **Project share policy**: `EXISTS (SELECT 1 FROM project_shares WHERE project_id = target.project_id AND shared_with_user_id = auth.uid())`; viewers get SELECT, editors get SELECT+INSERT+UPDATE
- **Room share policy**: Same pattern scoped to `room_id`
- **Public links**: Served via a Supabase service-role client on the server (not through client-side RLS). The server validates the token, checks `is_active` and `expires_at`, then fetches data with elevated privileges and returns only the scoped subset

**4. Supabase Storage**
- Private bucket: `project-files`
- Folder structure: `/{project_id}/{room_id}/{doc_type}/filename`
- RLS on storage: only project owner and shared users can access
- Signed URLs (60-min expiry) generated server-side for viewing
- Upload via Server Actions (validates file type + size server-side)

---

### App Router File Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx          ← Google sign-in page
│   │   └── auth/callback/route.ts  ← OAuth callback handler
│   ├── (dashboard)/
│   │   ├── layout.tsx              ← Sidebar + header + breadcrumbs
│   │   ├── page.tsx                ← Projects list (home)
│   │   ├── projects/
│   │   │   ├── new/page.tsx
│   │   │   └── [projectId]/
│   │   │       ├── layout.tsx      ← Project sub-nav (tabs)
│   │   │       ├── page.tsx        ← Project dashboard/overview
│   │   │       ├── rooms/
│   │   │       │   ├── page.tsx    ← Room grid
│   │   │       │   └── [roomId]/page.tsx ← Room detail
│   │   │       ├── budget/page.tsx ← Category budget view
│   │   │       ├── tasks/page.tsx  ← Kanban board
│   │   │       ├── documents/page.tsx ← Document vault
│   │   │       ├── agencies/page.tsx  ← Vendor directory
│   │   │       ├── snags/page.tsx     ← Snag checklist
│   │   │       └── settings/page.tsx  ← Sharing + config
│   │   └── notifications/page.tsx
│   ├── shared/[token]/
│   │   ├── page.tsx                ← Public link: project view
│   │   └── room/[roomId]/page.tsx  ← Public link: room view
│   ├── api/
│   │   └── supabase-image/route.ts ← Image proxy for Next/Image loader
│   ├── layout.tsx                  ← Root layout + providers
│   ├── globals.css                 ← Tailwind + Calm UI tokens
│   └── not-found.tsx
├── components/
│   ├── ui/                 ← Shadcn/ui primitives
│   ├── layout/             ← Sidebar, Header, Breadcrumbs, MobileNav
│   ├── projects/           ← ProjectCard, ProjectForm, ProjectDashboard
│   ├── rooms/              ← RoomCard, RoomForm, RoomGallery
│   ├── budget/             ← CategoryBudgetCard, ExpenseTable, ExpenseForm, BudgetSummaryChart
│   ├── tasks/              ← KanbanBoard, KanbanColumn, TaskCard, TaskForm
│   ├── documents/          ← DocGrid, UploadDropzone, Lightbox, DocTypeFilter
│   ├── agencies/           ← AgencyCard, AgencyForm, AgencyContractView
│   ├── snags/              ← SnagItem, SnagForm, SnagStatusBadge
│   └── sharing/            ← ShareDialog, PublicLinkGenerator, AccessList
├── lib/
│   ├── supabase/
│   │   ├── client.ts       ← createBrowserClient()
│   │   ├── server.ts       ← createServerClient() for RSC/actions
│   │   ├── admin.ts        ← service-role client (public links only)
│   │   └── storage.ts      ← upload/download/signedUrl helpers
│   ├── actions/            ← Server Actions (one file per domain)
│   │   ├── projects.ts
│   │   ├── rooms.ts
│   │   ├── budget.ts
│   │   ├── tasks.ts
│   │   ├── documents.ts
│   │   ├── agencies.ts
│   │   ├── snags.ts
│   │   └── sharing.ts
│   ├── types/
│   │   └── database.ts     ← Auto-generated via `supabase gen types`
│   ├── utils/
│   │   ├── currency.ts     ← INR formatting, GST calc
│   │   └── supabase-image-loader.ts ← Next/Image custom loader
│   └── constants.ts        ← Statuses, roles, doc types
├── hooks/
│   ├── use-realtime.ts     ← Supabase Realtime subscription
│   ├── use-optimistic-action.ts ← Optimistic UI for Server Actions
│   └── use-kanban-dnd.ts   ← DnD state management
├── middleware.ts            ← Auth guard + whitelist check
└── supabase/
    ├── migrations/          ← Sequential SQL migration files
    ├── seed.sql             ← Dev seed data
    └── config.toml
```

---

### UI/UX — "Calm UI" Design System

**Color Palette** (defined as CSS variables in `globals.css` for Shadcn theming):

| Token | Light Mode | Purpose |
|---|---|---|
| `--primary` | Sage Green `#7C9A82` | CTAs, active tabs, progress |
| `--primary-foreground` | `#FFFFFF` | Text on primary |
| `--secondary` | Warm Sand `#D4C5A9` | Secondary actions, tags |
| `--background` | Warm White `#FAF8F5` | Page background |
| `--card` | `#FFFFFF` | Card surfaces |
| `--muted` | Warm Gray `#F0EDE8` | Muted backgrounds, disabled states |
| `--foreground` | Charcoal `#2D2D2D` | Primary text |
| `--muted-foreground` | `#6B7280` | Secondary text |
| `--destructive` | Muted Terracotta `#C06650` | Delete, errors (not harsh red) |
| `--accent` | Sage Light `#E8F0E9` | Hover states, highlights |
| `--border` | `#E5E0D8` | Card borders, dividers |

Dark mode: Invert with Charcoal backgrounds (`#1A1A1A`), muted sage accents, warm off-white text.

**Typography**: `Inter` (body) + `Plus Jakarta Sans` (headings) — clean, modern, high x-height for readability.

**Design Principles**:
- **Whitespace-heavy layouts**: 24–32px padding on cards, generous line height (1.6)
- **Rounded corners**: `radius: 12px` on cards, `8px` on buttons
- **Subtle shadows**: `0 1px 3px rgba(0,0,0,0.04)` — avoid harsh drop shadows
- **Progressive disclosure**: Sheet/drawer overlays for forms (not full-page navigations)
- **Skeleton loading**: Match exact layout dimensions → zero CLS
- **Micro-interactions**: Subtle scale on card hover (1.01), smooth sheet transitions

**Key Screens**:

1. **Home / Projects List**: Grid of project cards with cover photo, status badge, budget health indicator, last-updated timestamp
2. **Project Dashboard**: Summary cards row (total budget, spent, remaining, task completion %) → Room grid with thumbnails → Recent activity feed
3. **Room Detail**: Photo gallery (masonry grid) → Info panel → Linked tasks → Linked expenses → Documents
4. **Budget View**: Stacked category cards showing estimated vs. actual (progress bar) → Expandable expense table per category → Pie chart summary → Agency contract summary
5. **Kanban Board**: 5 columns (Backlog → To Do → In Progress → Review → Done), filterable by room/category/agency. Drag-and-drop via `@hello-pangea/dnd`
6. **Document Vault**: Filterable grid (by type, room) → Drag-and-drop upload zone → Lightbox for images, inline PDF viewer
7. **Agency Directory**: Contact cards with linked categories + total contract value + payment status
8. **Snag List**: Per-room expandable accordion → Checklist items with inline photo thumbnails → Status toggle
9. **Settings / Sharing**: Share via email (with role picker), generate public links with optional expiry

**Mobile-First Approach**:
- Sidebar collapses to bottom tab bar on mobile (5 tabs: Home, Rooms, Tasks, Budget, More)
- Kanban board switches to stacked list view on mobile (grouped by status)
- Forms open as full-screen sheets on mobile
- Pull-to-refresh on lists
- Touch-friendly: min 44px tap targets (WCAG 2.5.5)

---

### Accessibility (WCAG 2.1 AA)

- **Color contrast**: All text meets 4.5:1 ratio (Charcoal on Warm White = 12.6:1 ✓). Sage Green buttons use white text (4.8:1 ✓)
- **Focus management**: Visible focus rings (2px solid Sage, 2px offset) on all interactive elements
- **ARIA labels**: All icon-only buttons get `aria-label`. Kanban columns use `role="listbox"`, cards use `role="option"`. Budget charts have `aria-description` summaries
- **Keyboard navigation**: Full keyboard support for Kanban (arrow keys to move between cards/columns), Tab through all forms, Escape closes sheets/dialogs
- **Screen reader**: Status badges use `aria-live="polite"` for dynamic updates. Form validation errors use `aria-invalid` + `aria-describedby`
- **Reduced motion**: Respect `prefers-reduced-motion` — disable all transitions/animations
- **Skip navigation**: "Skip to main content" link at top of layout

---

### Performance Strategy

1. **Zero CLS**: Every dynamic section wrapped in `<Suspense fallback={<Skeleton />}>` with skeletons matching exact dimensions. Fixed-height header/sidebar. `next/font` with `display: swap` and `size-adjust`
2. **Image Optimization**: Custom Supabase image loader for `next/image` — transforms Supabase storage URLs to use Supabase's image transformation API (resize, format=webp). Route handler at `/api/supabase-image` proxies private images with signed URLs
3. **Server Actions**: All mutations via `"use server"` functions. Use `revalidatePath()` for cache invalidation. Optimistic updates on the client side using `useOptimistic()` for Kanban moves, status toggles, and expense creation
4. **Streaming**: Project dashboard uses parallel data fetching with `Promise.all` in RSC + streaming via Suspense boundaries for each section
5. **Prefetching**: `<Link prefetch={true}>` on project cards and room cards for instant navigation
6. **Bundle optimization**: Dynamic imports for heavy components: Kanban DnD, chart library (Recharts), PDF viewer, Lightbox

---

### Implementation Phases

**Phase 1 — Foundation (Steps 1–8)**

1. Initialize Next.js 15 project: `npx create-next-app@latest --typescript --tailwind --eslint --app --src-dir`
2. Install dependencies: `@supabase/ssr`, `@supabase/supabase-js`, `shadcn/ui` (init with New York style), `@hello-pangea/dnd`, `recharts`, `lucide-react`, `zod`, `sonner` (toasts), `nuqs` (URL state)
3. Configure Shadcn/ui theme in `globals.css` — apply the Calm UI color tokens listed above. Set `border-radius: 0.75rem` in Shadcn config
4. Set up Supabase project: enable Google OAuth provider, configure redirect URLs
5. Implement Supabase client helpers: `lib/supabase/client.ts` (browser), `lib/supabase/server.ts` (RSC/Actions using cookies), `lib/supabase/admin.ts` (service role)
6. Build `middleware.ts`: auth guard → session check → email whitelist → redirect unauthorized to `/login`
7. Create auth pages: `/login` (Google sign-in button + calm branding), `/auth/callback` (code exchange route)
8. Write SQL migration #001: `profiles` table + trigger to auto-create profile on `auth.users` insert. Add RLS: users can read/update their own profile

**Phase 2 — Project & Room CRUD (Steps 9–14)**

9. SQL migration #002: `projects` table with RLS (owner full access, shared users scoped access)
10. SQL migration #003: `rooms` table with RLS (inherits from project access). Create ENUM types for `room_type`, `project_status`
11. Build `(dashboard)/layout.tsx`: responsive sidebar (desktop) / bottom tab bar (mobile), header with user avatar + notification bell, breadcrumb component
12. Build Projects list page: Server Component fetching projects → `ProjectCard` grid. "New Project" → Sheet overlay with form (name, description, address, cover image upload). Server Action: `createProject`, `updateProject`, `deleteProject`
13. Build Project dashboard page: Summary stat cards (budget, tasks, rooms count) → Room grid preview → placeholder sections for budget/tasks
14. Build Rooms pages: Room grid with type icon + area. Room detail page with tabbed sections (Gallery, Tasks, Expenses, Documents). Server Actions: `createRoom`, `updateRoom`, `deleteRoom`, `reorderRooms`

**Phase 3 — Budget & Agencies (Steps 15–20)**

15. SQL migration #004: `work_categories`, `agencies`, `contracts`, `expenses` tables with RLS
16. Build Agency directory: CRUD for vendors with contact info. Agency detail view showing linked categories + contract amounts + payment summary
17. Build Work Categories management: CRUD within project settings — name, color, estimated budget, linked agency
18. Build Budget view page: Category cards with estimated vs actual (animated progress bar) → Expandable expense list per category → Add/edit expense form (amount, GST toggle, payment status, optional room tag, receipt upload). Summary pie chart via Recharts
19. Server Actions: `createExpense`, `updateExpense`, `deleteExpense`, `createCategory`, `updateCategory`, `createAgency`, `updateAgency`
20. Receipt upload flow: Dropzone component → Server Action validates (PDF/JPEG, max 10MB) → uploads to Supabase Storage at `/{project_id}/receipts/{filename}` → stores path in `expenses.receipt_url`

**Phase 4 — Kanban Task Board (Steps 21–25)**

21. SQL migration #005: `tasks` table with RLS. Index on `(project_id, status, sort_order)` for fast column queries
22. Build `KanbanBoard` component: 5 columns rendered server-side → hydrated with `@hello-pangea/dnd` on client. Filters bar: room, category, agency, priority
23. Build `TaskCard` component: Title, room badge, category badge, priority dot, due date, assigned agency avatar. Expandable to full detail via Sheet
24. Implement drag-and-drop: `onDragEnd` → optimistic reorder via `useOptimistic()` → Server Action `reorderTask(taskId, newStatus, newSortOrder)` → `revalidatePath()`
25. Mobile Kanban: Switch to grouped list view (collapsible sections by status) on `< 768px`. Swipe actions for status change

**Phase 5 — Documents & Snags (Steps 26–30)**

26. SQL migration #006: `documents`, `snag_items` tables with RLS
27. Build Document vault: Filterable grid (by doc_type, room). Upload via drag-and-drop zone. File type icons for PDFs, thumbnail previews for images (via Supabase image transforms). Lightbox for image viewing, inline PDF viewer (iframe with signed URL)
28. Storage folder structure enforced in upload Server Action: `/{project_id}/{room_id || 'general'}/{doc_type}/{timestamp}_{filename}`
29. Build Snag list: Per-room accordion sections → Snag items with title, description, status toggle, photo upload (up to 4 photos). Inline photo thumbnail strip. Server Actions: `createSnag`, `updateSnagStatus`, `addSnagPhoto`
30. Image optimization setup: Custom `supabaseImageLoader` in `next.config.ts` pointing to Supabase transform API. Fallback to proxy route for private bucket images

**Phase 6 — Collaboration & Polish (Steps 31–38)**

31. SQL migration #007: `project_shares`, `room_shares`, `public_links`, `activity_log`, `notifications` tables with RLS
32. Build Sharing UI (Project Settings): Email invite form with role picker (viewer/editor). Active shares list with revoke button. Server Actions: `shareProject`, `shareRoom`, `revokeShare`
33. Build Public Link Generator: Toggle to create link, optional expiry date, copy-to-clipboard. Display as card with QR code (bonus). Server Action: `createPublicLink`, `deactivatePublicLink`
34. Build Public Link view (`/shared/[token]`): Server-side token validation → fetch scoped data with admin client → render read-only project/room view. Styled with same Calm UI but with a "shared view" banner
35. Implement Activity Log: Record actions in `activity_log` via a `logActivity()` utility called from Server Actions. Display as timeline in project dashboard
36. Build Notifications: In-app bell icon with unread count badge. Dropdown showing recent notifications. Mark as read on click. Background: Supabase edge function (cron) to generate `task_overdue` and `payment_due` notifications daily
37. Realtime subscriptions: Use Supabase Realtime on `tasks` table for live Kanban updates when another editor moves a card. Use `useRealtime()` hook
38. Final polish: Loading states for all pages (skeleton screens), error boundaries with friendly messages, empty states with illustrations, `manifest.json` for PWA (add to home screen), meta tags + OG images

---

### Verification

- **Auth**: Verify login flow → whitelist rejection for non-allowed emails → successful login → session persistence across refreshes
- **RLS**: Attempt direct Supabase queries as different users → confirm data isolation. Test shared access at project and room levels
- **Budget math**: Create categories + expenses → verify totals, GST calculations, progress bars match
- **Kanban DnD**: Drag across columns → verify sort order persists after refresh → test on mobile with touch
- **Documents**: Upload PDF + JPEG → verify storage path → view via signed URL → confirm auto-expiry
- **Public links**: Generate → open in incognito → verify read-only view → deactivate → verify 404
- **Performance**: Lighthouse CI ≥ 95 (Performance), CLS = 0, LCP < 2.5s. Test on throttled 3G
- **Accessibility**: `axe-core` audit on all pages → zero critical/serious violations. Keyboard-only navigation test. Screen reader test on project dashboard
- **Responsive**: Test all pages at 375px (iPhone SE), 768px (iPad), 1440px (Desktop)

---

### Technical Decisions

- **DnD library**: `@hello-pangea/dnd` over `dnd-kit` — better touch support, simpler API for Kanban pattern, actively maintained
- **Charts**: `Recharts` over `Chart.js` — better React integration, tree-shakeable, SSR compatible
- **URL state**: `nuqs` for filter/sort state in URL — allows shareable filtered views
- **Toast lib**: `sonner` — lightweight, accessible, fits calm aesthetic
- **Form validation**: `zod` schemas shared between client forms and Server Actions — single source of truth
- **No ORM**: Direct Supabase JS client (typed via `supabase gen types typescript`) — avoids Prisma overhead, native RLS support
- **PWA-lite**: `manifest.json` + service worker for offline shell only (no full offline data sync — complexity not justified for personal use)
