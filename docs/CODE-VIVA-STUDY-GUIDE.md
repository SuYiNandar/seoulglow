# SeoulGlow Code Viva Study Guide

Source reviewed: **`ed10221ed34ce5d9ce9f307731036d743f6a0c34` (`ed10221`)**. Prepared November 29, 2026, Asia/Bangkok.

This guide explains the actual checked-in implementation. All source paths, line ranges, function names, and verbatim code extracts refer to that commit. They are not generic replacements for your code. Markdown links open repository files; use the printed line numbers or GitHub’s commit selector to view the frozen revision. No application code, database, Git history, repository visibility, or deployment was changed to prepare this guide.

Use the short quoted answers aloud. Understand the longer explanations so you can answer follow-up questions in your own words. There are **64 main viva questions and 64 follow-up questions**.

## Read this first: what is real and what is a demo?

| Feature | Actual persistence and boundary |
| --- | --- |
| Registration, login, logout, reset and sessions | Real Supabase Auth; account profile and roles are in `public.profiles`. |
| Public product catalog | Real Supabase `products` and `product_images`; only active products are exposed through the public catalog reader. |
| Admin product create/update/status/retirement | Real Supabase-backed code when configured; server guards, validation, RLS, version checks, and an image-save RPC. The complete production write lifecycle has **not** been verified live. |
| Product image objects | Real private Supabase Storage bucket; active linked images are intentionally publicly readable through policy; non-public reads require admin authorization. |
| Cart and wishlist | Browser `localStorage`, with React contexts/hooks. Not the database cart/wishlist tables and not account-linked. |
| Customer checkout and order history | Browser-local demonstration. No payment gateway, financial transaction, stock reservation, or Supabase order creation. |
| Customer reviews, ratings, review edits/deletes | Browser-local demonstration, not verified purchases or shared database reviews. |
| Other admin dashboard/orders/customers/review moderation | Fictional records managed in React memory through `AdminDemoProvider`; not linked to customer demo checkout/reviews. Reload resets these in-memory changes. |
| Unconfigured admin product fallback | Explicit in-memory demo mode only when persistence is unavailable because Supabase is unconfigured. A configured backend failure is an error, not successful database persistence. |

**Never say:** “Everything is stored in Supabase,” “checkout takes payment,” “admin Delete permanently deletes a product,” or “all live integrations were tested.”

### Live demonstration safety

Start with read-only navigation of the existing site, **https://seoulglow-mu.vercel.app**. Open source at `ed10221` beside it. Do not display `.env` contents, cookies, session tokens, private dashboard keys, or real customer data. Do not edit product #108 or other existing records. Product/image writes, retirement, registration, password changes, and reset emails below are **walkthroughs unless a separately approved disposable fixture/test account is available**. This guide does not authorize creating that fixture. Browser-local cart/review/order actions can be demonstrated in an isolated browser profile; they still change that profile’s local demo data. Do not clear your normal browser’s data.

### Contents

1. [Architecture and folders](#1-project-architecture-and-folder-structure)
2. [Login, registration, logout](#2-login-registration-and-logout)
3. [Password reset and sessions](#3-password-reset-and-session-management)
4. [Authentication and authorization](#4-authentication-and-role-based-authorization)
5. [Supabase connection](#5-supabase-database-connection)
6. [Tables and relationships](#6-database-tables-and-relationships)
7. [Product CRUD](#7-product-crud-operations)
8. [API routes and methods](#8-api-routes-and-http-methods)
9. [Images and Storage](#9-product-image-upload-and-storage)
10. [Search/filter/sort](#10-search-filtering-and-sorting)
11. [Cart and wishlist](#11-shopping-cart-and-wishlist)
12. [Checkout/orders/reviews](#12-checkout-orders-and-reviews)
13. [Validation/errors](#13-form-validation-and-error-handling)
14. [RLS](#14-row-level-security)
15. [Responsive/reusable UI](#15-responsive-ui-and-reusable-components)
16. [Testing/deployment](#16-testing-and-deployment)

## 1. Project architecture and folder structure

SeoulGlow uses the Next.js App Router, React, TypeScript, Tailwind CSS, Supabase, and Sharp. This is a full-stack application: pages and components render the UI, server Route Handlers process HTTP requests, and Supabase provides external Auth, PostgreSQL, and Storage. It is not a separately deployed Express server.

| Folder or file | Responsibility and source entry |
| --- | --- |
| `app/` | File-based pages, layouts and API handlers; root providers: [app/layout.tsx:12–24](../app/layout.tsx#L12-L24). |
| `app/admin/` | Protected admin layout: [app/admin/layout.tsx:7–34](../app/admin/layout.tsx#L7-L34). |
| `components/` | Reusable UI; shop rendering: [components/shop/ShopContent.tsx:14–49](../components/shop/ShopContent.tsx#L14-L49). |
| `context/` | Context providers exposing browser-local stores and in-memory admin demos: [context/CartContext.tsx:9–25](../context/CartContext.tsx#L9-L25), [context/AdminDemoContext.tsx:70–79](../context/AdminDemoContext.tsx#L70-L79). |
| `lib/auth/` | Auth context, authorization guards, redirects and validation: [lib/auth/context.ts:8–69](../lib/auth/context.ts#L8-L69). `lib/auth/dal.ts` is a re-export entry point, not the guard implementation. |
| `lib/supabase/` | Browser/server/proxy client configuration: [lib/supabase/server.ts:7–29](../lib/supabase/server.ts#L7-L29). |
| `lib/catalog/` | Anonymous active catalog reads, mapping and filtering: [lib/catalog/server.ts:8–17](../lib/catalog/server.ts#L8-L17). |
| `lib/product-images/` | Admin request parsing, API implementation, Sharp processing, Storage and management helpers: [lib/product-images/admin-api.ts:59–100](../lib/product-images/admin-api.ts#L59-L100). |
| `lib/stores/`, `lib/storage/` | Browser-store instances and runtime validation: [lib/browser-store.ts:7–42](../lib/browser-store.ts#L7-L42). |
| `data/` | Types, seed/demo/static content; importing a product type is not a database read. |
| `supabase/migrations/` | Historical SQL schema and policies, not code to execute during this demonstration. |
| `tests/`, `scripts/e2e/` | Node automated tests and browser verification harnesses. |
| `public/` | Static assets; not a writable persistent production upload directory. |
| `docs/` | Readiness, migration, security and release evidence. |

### Important code: the provider tree

**Source:** [app/layout.tsx:12–23](../app/layout.tsx#L12-L23). Line numbers below refer to the original file, not to this Markdown document.

```tsx
export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <CartProvider>
          <WishlistProvider>{children}</WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
```

**Line-by-line explanation**

- **L12:** Exports the root layout function used by the App Router.

- **L13:** Receives the nested route UI as `children`.

- **L14:** Uses Next.js’s generated route layout type.

- **L15:** Returns JSX: JavaScript syntax for describing UI.

- **L16:** Sets the document language to English and base utility classes.

- **L17:** Makes the page body a full-height flex column.

- **L18:** Makes cart state available to descendant client components.

- **L19:** Makes wishlist state available and renders the current route inside it.

- **L20:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L21:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L22:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L23:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

**Data flow:** browser requests a route → App Router selects its page/layout → Server Components can read server data → Client Components attach event handlers and local state → an interaction may call a Route Handler → that handler talks to Supabase. A Client Component is not permission to trust its data; sensitive checks still happen on the server.

**Live demonstration:** show `app/layout.tsx`, `app/shop/page.tsx`, and `app/api/products/route.ts` in the editor. Open Shop and a product detail page. Point to providers once rather than claiming every page creates a new cart. Explain that the admin layout adds its own guard and shell.

### Teacher questions and natural oral answers

**Q01. What architecture did you use?**

“I used Next.js App Router for the frontend and server routes, with Supabase for authentication, the database, and image storage.”

**Follow-up:** Is this a traditional separate frontend and Express backend?

“No. Next.js contains the UI and HTTP handlers in one project, while Supabase is an external backend service.”

**Q02. What is the difference between a page and a layout?**

“A page is the content for a URL. A layout wraps pages with shared structure, like my providers and admin shell.”

**Follow-up:** Why put providers in the root layout?

“It lets descendant components share the cart and wishlist without passing those values through every component.”

**Q03. What does use client mean?**

“It marks a client component boundary so I can use React state, effects, browser APIs, and event handlers.”

**Follow-up:** Does it make API calls secure?

“No. Browser code and requests are untrusted, so my server guards and database policies still enforce access.”

**Q04. Why use TypeScript?**

“It catches many mistakes with types before the application runs and makes component and data contracts clearer.”

**Follow-up:** Can TypeScript validate a network response by itself?

“No. Type annotations disappear at runtime, so I also validate requests and browser-stored data.”

## 2. Login, registration and logout

**Functions to find:** `LoginForm` and its `handleSubmit` in [app/login/login-form.tsx:22–65](../app/login/login-form.tsx#L22-L65); `POST` in [app/api/auth/login/route.ts:9–70](../app/api/auth/login/route.ts#L9-L70); registration `POST` in [app/api/auth/register/route.ts:13–86](../app/api/auth/register/route.ts#L13-L86); `RegisterForm` in [app/register/register-form.tsx:19–76](../app/register/register-form.tsx#L19-L76); `LogoutButton`/`handleSignOut` in [components/auth/LogoutButton.tsx:11–40](../components/auth/LogoutButton.tsx#L11-L40); logout `POST` in [app/api/auth/logout/route.ts:6–33](../app/api/auth/logout/route.ts#L6-L33).

### Important code: login submits to your own server route

**Source:** [app/login/login-form.tsx:40–61](../app/login/login-form.tsx#L40-L61). Line numbers below refer to the original file, not to this Markdown document.

```tsx
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          next: nextPath || undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as LoginResponse;

      if (!response.ok) {
        setError(
          data.error ?? "Could not sign in. Check your details and try again.",
        );
        return;
      }

      const redirectTo =
        typeof data.redirectTo === "string" ? data.redirectTo : "/";
      router.replace(redirectTo);
      router.refresh();
```

**Line-by-line explanation**

- **L40:** Sends the request to this app’s login Route Handler; it is not a direct client-side password comparison.

- **L41:** Uses POST because signing in changes session state.

- **L42:** Declares that the request body is JSON.

- **L43:** Converts the following JavaScript object into a JSON string.

- **L44:** Includes the controlled email field.

- **L45:** Includes the password entered by the user; do not print it in logs or your demo.

- **L46:** Sends an optional requested destination.

- **L47:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L48:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L49:** Reads the response JSON, with an empty-object fallback for malformed responses; the type cast is not runtime validation.

- **L51:** Checks the actual HTTP success status.

- **L52:** Stores a message for the UI.

- **L53:** Prefers the server’s error message and otherwise uses this fallback.

- **L54:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L55:** Stops success navigation when login fails.

- **L56:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L58:** Starts choosing the destination returned by the server.

- **L59:** Accepts a string destination, with `/` as a fallback.

- **L60:** Navigates without keeping the login page as the previous history entry.

- **L61:** Refreshes server-rendered state so the new session is reflected.

The login route normalizes email, keeps the password untrimmed, calls `supabase.auth.signInWithPassword`, looks up the profile role, and returns a sanitized role-based redirect. See [app/api/auth/login/route.ts:20–61](../app/api/auth/login/route.ts#L20-L61) and `resolveLoginRedirect` in [lib/auth/redirects.ts:32–46](../lib/auth/redirects.ts#L32-L46). Password verification is delegated to Supabase Auth; this project does not implement its own hashing algorithm.

### Important code: registration delegates to Supabase Auth

**Source:** [app/api/auth/register/route.ts:46–55](../app/api/auth/register/route.ts#L46-L55). Line numbers below refer to the original file, not to this Markdown document.

```ts
    const supabase = await createSupabaseServerClient();
    const siteUrl = getSiteUrl(request);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: `${siteUrl}/auth/callback?next=/`,
      },
    });
```

**Line-by-line explanation**

- **L46:** Creates the cookie-aware server client for this request.

- **L47:** Gets the configured site origin or request origin for email callbacks.

- **L48:** Calls Supabase Auth signup and receives data plus an error.

- **L49:** Passes the already-normalized email.

- **L50:** Passes the validated password.

- **L51:** Starts additional signup options.

- **L52:** Stores display name as signup metadata, not a user-selected administrator role.

- **L53:** Sends the email confirmation callback to this app.

- **L54:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L55:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

`needsEmailConfirmation = !data.session` determines whether the form shows a confirmation message or navigates immediately ([app/api/auth/register/route.ts:69–78](../app/api/auth/register/route.ts#L69-L78)). The Auth insert trigger `handle_new_user` creates a profile with the database’s default customer role; it does not trust `metadata.role` ([supabase/migrations/20261114000200_auth_profiles_and_rls.sql:3–38](../supabase/migrations/20261114000200_auth_profiles_and_rls.sql#L3-L38)).

`LogoutButton` posts to `/api/auth/logout`, then replaces the route and refreshes it. The route calls `auth.signOut()`. If that call returns an error, it attempts to clear `sb-` prefixed cookies; a thrown exception returns an error instead ([app/api/auth/logout/route.ts:11–31](../app/api/auth/logout/route.ts#L11-L31)). Do not claim that every possible failed logout revokes every session. Logout does **not** clear local cart/wishlist/orders/reviews.

**Data flow:** controlled login/register form → JSON POST → same-origin check → input validation → Supabase Auth → profile/role lookup or trigger → session cookies and JSON result → navigation/message. Logout follows button → POST → Auth sign-out → navigation.

**Live demonstration:** show Login’s email/password labels and the server call without revealing credentials. Use an existing approved account only. For registration, explain the form and confirmation branch without creating an account. Explain logout from source unless changing the current demonstration session is acceptable.

### Server counterpart: password sign-in and returned errors

**Source:** [app/api/auth/login/route.ts:31–43](../app/api/auth/login/route.ts#L31-L43). Line numbers below refer to the original file, not to this Markdown document.

```ts
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      const failure = getLoginFailure(error);
      console.error("[auth/login] Supabase sign-in failed.", JSON.stringify(failure.diagnostic));
      return jsonNoStore(
        { ok: false, error: failure.message },
        failure.status,
      );
```

**Line-by-line explanation**

- **L31:** Creates the server client carrying request cookies.

- **L32:** Delegates password authentication to Supabase Auth.

- **L33:** Supplies the normalized email.

- **L34:** Supplies the password without implementing a local password comparison.

- **L35:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L37:** Handles provider failure or a response without a user.

- **L38:** Classifies the failure into a safe message, status and diagnostic.

- **L39:** Logs that classified diagnostic rather than the submitted password or session token.

- **L40:** Builds a no-store JSON failure.

- **L41:** Returns only the public error message.

- **L42:** Uses the classifier’s HTTP status.

- **L43:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

### Logout counterpart: sign out and the returned-error fallback

**Source:** [app/api/auth/logout/route.ts:11–25](../app/api/auth/logout/route.ts#L11-L25). Line numbers below refer to the original file, not to this Markdown document.

```ts
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error("Supabase sign-out failed. Clearing auth cookies.", error);
      const cookieStore = await cookies();

      cookieStore.getAll().forEach((cookie) => {
        if (cookie.name.startsWith("sb-")) {
          cookieStore.delete(cookie.name);
        }
      });
    }

    return jsonNoStore({ ok: true });
```

**Line-by-line explanation**

- **L11:** Creates a session-aware server client.

- **L12:** Requests sign-out from Supabase Auth.

- **L14:** Handles an error returned by signOut; an exception instead follows the route’s outer catch.

- **L15:** Logs the sign-out failure; this is server logging, not a reason to display raw session data.

- **L16:** Obtains the writable cookie store in this Route Handler.

- **L18:** Examines the current request cookies.

- **L19:** Selects only Supabase-prefixed cookie names for fallback removal.

- **L20:** Deletes that cookie.

- **L21:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L22:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L23:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L25:** Returns the success-shaped no-store response after the normal or returned-error path.

### Teacher questions and natural oral answers

**Q05. How does login work?**

“My form posts email and password to `/api/auth/login`. The server calls Supabase Auth, reads the profile role, and returns a safe destination.”

**Follow-up:** Do you compare passwords in your own table?

“No. Supabase Auth handles password verification; my profile table stores application profile information.”

**Q06. Can someone register as admin by editing the form?**

“The signup request only supplies display-name metadata. The profile trigger uses the customer role by default.”

**Follow-up:** Is hiding an admin option enough?

“No. Database grants prevent client role changes, and the server and RLS check the stored role.”

**Q07. Why might registration not log the user in immediately?**

“If Supabase does not return a session, my form asks the user to confirm their email first.”

**Follow-up:** What determines that branch?

“The server checks whether `data.session` exists and returns `needsEmailConfirmation`.”

**Q08. What happens on logout?**

“The server asks Supabase to sign out, and the client returns to login and refreshes the page.”

**Follow-up:** Does it remove the cart?

“No. The cart is browser-local and is not cleared by my logout function.”

## 3. Password reset and session management

**Functions to find:** forgot-password `POST` in [app/api/auth/forgot-password/route.ts:8–59](../app/api/auth/forgot-password/route.ts#L8-L59), update-password `POST` in [app/api/auth/update-password/route.ts:10–74](../app/api/auth/update-password/route.ts#L10-L74), callback `GET` in [app/auth/callback/route.ts:6–43](../app/auth/callback/route.ts#L6-L43), confirmation `GET`/`isAllowedOtpType` in [app/auth/confirm/route.ts:6–57](../app/auth/confirm/route.ts#L6-L57), `updateSupabaseSession` in [lib/supabase/proxy.ts:5–40](../lib/supabase/proxy.ts#L5-L40), `useSessionUser` in [lib/auth/use-session-user.ts:14–48](../lib/auth/use-session-user.ts#L14-L48).

Forgot-password calls `resetPasswordForEmail` with `/auth/callback?next=/reset-password`. Its ordinary successful response is deliberately generic about whether an account exists. Provider rate limiting can return 429; other returned provider errors are logged while keeping that generic response, and unexpected exceptions return a service error. Confirmation/callback exchange a code or verify an allowed OTP type and use a safe internal destination.

### Important code: the actual password update authorization

**Source:** [app/api/auth/update-password/route.ts:27–44](../app/api/auth/update-password/route.ts#L27-L44). Line numbers below refer to the original file, not to this Markdown document.

```ts
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return jsonNoStore(
        {
          ok: false,
          error:
            "This password-reset link is invalid or expired. Request a new one.",
        },
        401,
      );
    }

    const { error } = await supabase.auth.updateUser({ password });
```

**Line-by-line explanation**

- **L27:** Creates the server client carrying the request’s session cookies.

- **L28:** Begins destructuring the provider response.

- **L29:** Extracts the authenticated user.

- **L30:** Renames the returned authentication error.

- **L31:** Asks Supabase Auth to validate the current user.

- **L33:** Rejects a missing user or a provider authentication error.

- **L34:** Builds a response with no-store headers.

- **L35:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L36:** Marks the operation unsuccessful.

- **L37:** Starts the human-readable error string.

- **L38:** Explains that the link/session cannot be used.

- **L39:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L40:** Uses HTTP 401 for the unauthenticated request.

- **L41:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L42:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L44:** Updates the password for the authenticated user, after password validation earlier in the route.

**Precise limitation to explain:** this endpoint checks for a valid authenticated user, not an explicit recovery-only session type. The reset page renders the form without a server recovery-type guard ([app/reset-password/page.tsx:1–24](../app/reset-password/page.tsx#L1-L24)). Therefore, do not say “the API proves this user came only from a recovery link.” The UI is a recovery flow; the authorization condition in code is a valid session. On successful password update, the route calls `signOut()` and redirects to login; it logs a sign-out error rather than claiming guaranteed revocation ([app/api/auth/update-password/route.ts:44–66](../app/api/auth/update-password/route.ts#L44-L66)).

`proxy` calls `updateSupabaseSession`; the latter reads/writes request and response cookies and calls `auth.getClaims()` to refresh/maintain the session ([proxy.ts:5–17](../proxy.ts#L5-L17), [lib/supabase/proxy.ts:9–39](../lib/supabase/proxy.ts#L9-L39)). Protected server logic separately validates the user and profile. `useSessionUser` fetches `/api/auth/session` with no-store and an AbortController; it is a UI helper, not an authorization boundary. The cookie configuration declares path, SameSite Lax, and Secure in production; it does **not** explicitly declare every cookie HttpOnly ([lib/supabase/env.ts:1–5](../lib/supabase/env.ts#L1-L5)).

**Data flow:** reset-email form → POST → Supabase sends link → callback exchanges code and sets session → reset form → authenticated POST → update password → sign-out attempt → login. Ordinary requests pass through the session proxy; guards still decide access.

**Live demonstration:** show Forgot Password and Reset Password UI, then their source. Do not send emails or change a real account merely for demonstration. If asked about expiration, show the 401 branch. Never open cookie/token values on the projector.

### Teacher questions and natural oral answers

**Q09. Why is the forgot-password message generic?**

“It avoids directly confirming whether an email address has an account.”

**Follow-up:** Does your app implement its own rate limiter?

“No. It handles provider rate-limit responses, but I do not claim a separate application rate limiter.”

**Q10. What does the auth callback do?**

“It exchanges a Supabase authorization code for a session and redirects to a validated internal path.”

**Follow-up:** How do you prevent an open redirect?

“My `safeRedirectPath` rejects external-looking destinations, backslashes, and line breaks.”

**Q11. What authorizes a password update in your code?**

“A valid Supabase user session and a valid new password are required.”

**Follow-up:** Does it specifically prove a recovery-only session?

“No. The current route does not explicitly check the session’s recovery type.”

**Q12. How do you manage sessions?**

“The Supabase SSR client uses cookies, and the proxy refreshes session information. Server guards validate the user and role again.”

**Follow-up:** Are all your cookies explicitly HttpOnly?

“I cannot claim that. My options set path, SameSite, and production Secure; the SDK manages the cookie implementation.”

## 4. Authentication and role-based authorization

Authentication answers **who the user is**. Authorization answers **what that identity may do**. `getAuthContext` calls `auth.getUser()`, loads `profiles`, normalizes the role to admin/customer, and distinguishes anonymous, authenticated, and backend error states ([lib/auth/context.ts:8–69](../lib/auth/context.ts#L8-L69)). `getCurrentViewer` is a display-friendly projection, not a substitute for a guard ([lib/auth/context.ts:73–85](../lib/auth/context.ts#L73-L85)).

### Important code: distinct API denial states

**Source:** [lib/auth/guards.ts:25–49](../lib/auth/guards.ts#L25-L49). Line numbers below refer to the original file, not to this Markdown document.

```ts
export async function requireAdminApi() {
  const auth = await getAuthContext();

  if (auth.status === "anonymous") {
    return {
      ok: false as const,
      status: 401,
      error: "Authentication required.",
    };
  }

  if (auth.status === "error") {
    return {
      ok: false as const,
      status: 503,
      error: "Authentication is temporarily unavailable.",
    };
  }

  if (auth.profile?.role !== "admin") {
    return {
      ok: false as const,
      status: 403,
      error: "Administrator access required.",
    };
```

**Line-by-line explanation**

- **L25:** Exports the API authorization guard used by admin routes.

- **L26:** Gets the server-validated authentication context.

- **L28:** Handles an anonymous caller separately.

- **L29:** Returns a typed failure object.

- **L30:** The literal `false` helps TypeScript narrow the result.

- **L31:** 401 means authentication is required.

- **L32:** Supplies a safe message.

- **L33:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L34:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L36:** Distinguishes an authentication-service failure from anonymous access.

- **L37:** Returns another failure object.

- **L38:** Keeps the same discriminated result shape.

- **L39:** 503 means the service is unavailable; it is not an incorrect password or forbidden role.

- **L40:** Supplies the service-error message.

- **L41:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L42:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L44:** Rejects any missing or non-admin profile role.

- **L45:** Builds the authorization-denied object.

- **L46:** Marks this guard result unsuccessful.

- **L47:** 403 means this identity lacks admin permission.

- **L48:** Explains the missing role without exposing private data.

- **L49:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

The successful branch returns the viewer ([lib/auth/guards.ts:52–60](../lib/auth/guards.ts#L52-L60)). `requireAdminPage` redirects anonymous users to login, service errors to login with an error, and non-admin users to `/unauthorized` ([lib/auth/guards.ts:7–23](../lib/auth/guards.ts#L7-L23)). `AdminLayout` calls it before rendering the admin shell ([app/admin/layout.tsx:22–34](../app/admin/layout.tsx#L22-L34)). The existing `instant = false` is intentional; do not present the closed development performance insight as a bug to fix.

`getAuthContext` uses React `cache` for supported server-render request deduplication. This is not a persistent cache of permissions across users or sessions. The API routes also call `requireAdminApi`; hiding links or protecting a layout alone would not protect HTTP writes. The database remains the second enforcement layer through grants and RLS.

**Data flow:** request cookies → Supabase `getUser` → profile role → page guard redirects or API guard returns 401/403/503 → permitted handler → RLS checks the JWT identity again. A profile lookup problem does not grant admin access.

**Live demonstration:** in an anonymous browser open `/admin/products` and observe login navigation; show the guard source. Do not interpret a raw streamed HTTP 200 alone as permission granted: App Router redirect behavior can be conveyed in the rendered response. A non-admin test requires a separate approved customer session, not changing a profile role.

### Teacher questions and natural oral answers

**Q13. What is authentication versus authorization?**

“Authentication identifies the user. Authorization decides whether that user can perform an action, such as editing products.”

**Follow-up:** Where do you enforce authorization?

“In server page guards, API guards, and database RLS—not only in the menu.”

**Q14. Why use both 401 and 403?**

“401 means the caller needs authentication. 403 means the user does not have the required administrator role.”

**Follow-up:** Why return 503 separately?

“An authentication-service outage should not be reported as a normal unauthorized user.”

**Q15. Where does the role come from?**

“It comes from the user’s profile in Supabase, linked to the authenticated user ID.”

**Follow-up:** Can a missing profile become admin?

“No. The guard requires the role to be exactly admin.”

**Q16. Does React cache store every user’s login permanently?**

“No. It deduplicates this server data function in its supported rendering context; it is not a persistent shared authorization cache.”

**Follow-up:** Why also guard the API?

“A caller can send an HTTP request directly without opening the protected page.”

## 5. Supabase database connection

**Functions:** `getSupabaseEnv` and `hasSupabaseEnv` ([lib/supabase/env.ts:7–27](../lib/supabase/env.ts#L7-L27)), `createSupabaseBrowserClient` ([lib/supabase/client.ts:7–18](../lib/supabase/client.ts#L7-L18)), `createSupabaseServerClient` ([lib/supabase/server.ts:7–29](../lib/supabase/server.ts#L7-L29)), `publicImageClient` ([lib/product-images/public.ts:7–19](../lib/product-images/public.ts#L7-L19)).

### Important code: a cookie-aware server client

**Source:** [lib/supabase/server.ts:7–21](../lib/supabase/server.ts#L7-L21). Line numbers below refer to the original file, not to this Markdown document.

```ts
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const { supabaseUrl, supabaseAnonKey } = getSupabaseEnv();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookieOptions: SUPABASE_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
```

**Line-by-line explanation**

- **L7:** Creates a server client asynchronously for the current request.

- **L8:** Gets Next.js’s asynchronous cookie store.

- **L9:** Reads the required Supabase URL and public anonymous key through a shared helper.

- **L11:** Creates the SSR client; this is a public-key client carrying user session cookies, not a service-role bypass.

- **L12:** Applies the shared cookie options.

- **L13:** Provides cookie adapter functions required by the SSR integration.

- **L14:** Declares how the client reads cookies.

- **L15:** Returns all cookies from this request.

- **L16:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L17:** Declares how refreshed session cookies should be written.

- **L18:** Attempts writes because some server-rendering contexts do not allow them.

- **L19:** Iterates the cookies returned by Supabase.

- **L20:** Writes each cookie with its supplied options.

- **L21:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

The remainder catches cookie writes in read-only Server Component contexts; the proxy handles refresh writes ([lib/supabase/server.ts:22–29](../lib/supabase/server.ts#L22-L29)). The browser helper holds a single client instance. The anonymous catalog/image client deliberately has no user cookies, `persistSession: false`, `autoRefreshToken: false`, and no-store fetches ([lib/product-images/public.ts:7–19](../lib/product-images/public.ts#L7-L19)). Thus an admin browsing the public shop does not turn that public read into an all-products admin query.

**Environment names only:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `NEXT_PUBLIC_SITE_URL` (site-origin helper: [lib/auth/redirects.ts:48–64](../lib/auth/redirects.ts#L48-L64)). Public-prefixed variables can appear in client bundles. The anonymous key identifies the project/API role; it is not an admin credential. Service-role/database passwords must never be placed there. Do not display actual values in the viva.

**Data flow:** environment → client factory → HTTP request to Supabase/PostgREST or Auth → session identity and RLS → selected rows or error → mapping → UI. The application is not opening a raw PostgreSQL password connection from the browser.

**Live demonstration:** show the three factory functions and variable **names**, not an environment file. Open Network for `/api/products` only if response contents are suitable for display; explain that it is a server API rather than exposing privileged SQL credentials.

### Teacher questions and natural oral answers

**Q17. How does your app connect to Supabase?**

“Shared client factories read the project URL and public key. Server clients also use the current request’s cookies.”

**Follow-up:** Is the browser directly using the database password?

“No. It uses Supabase APIs with public credentials and a user session, while RLS controls rows.”

**Q18. Why have separate browser and server clients?**

“They run in different environments. The server needs a request cookie adapter; browser components use the browser integration.”

**Follow-up:** Why not reuse one server client for all users?

“Its cookies belong to a request, so sharing it across users would be unsafe.”

**Q19. Why is the anon key allowed in the frontend?**

“It is a public project API credential, not a privileged secret. Security depends on the user identity, grants, and RLS.”

**Follow-up:** Could you use a service-role key there?

“No. A privileged key must never be exposed in a client bundle.”

**Q20. Why does the public catalog use an anonymous client?**

“It ensures that public pages read active products even when the viewer has an admin session.”

**Follow-up:** Does that remove the need for RLS?

“No. RLS is still the database enforcement layer.”

## 6. Database tables and relationships

The base schema is [supabase/migrations/20261114000100_initial_schema.sql:4–217](../supabase/migrations/20261114000100_initial_schema.sql#L4-L217). **A table existing is not proof that the current UI writes to it.** The customer cart, wishlist, orders, and reviews tables are schema capabilities; those customer flows currently use localStorage.

| Table | Key and relationship | Current application use | Exact definition |
| --- | --- | --- | --- |
| `profiles` | UUID PK/FK to `auth.users`; role customer/admin | Real identity/profile authorization | [supabase/migrations/20261114000100_initial_schema.sql:4–16](../supabase/migrations/20261114000100_initial_schema.sql#L4-L16) |
| `products` | Integer identity PK; integer-satang price; draft/active/retired status | Real catalog/admin | [supabase/migrations/20261114000100_initial_schema.sql:18–40](../supabase/migrations/20261114000100_initial_schema.sql#L18-L40) |
| `product_images` | Bigint identity PK; many images per product; unique product/position | Real galleries | [supabase/migrations/20261114000100_initial_schema.sql:51–64](../supabase/migrations/20261114000100_initial_schema.sql#L51-L64) |
| `carts` | UUID PK; unique profile user_id | Schema exists; current customer cart is local | [supabase/migrations/20261114000100_initial_schema.sql:69–74](../supabase/migrations/20261114000100_initial_schema.sql#L69-L74) |
| `cart_items` | Cart FK and product FK; unique cart/product; quantity 1–99 | Schema exists; current customer cart is local | [supabase/migrations/20261114000100_initial_schema.sql:76–85](../supabase/migrations/20261114000100_initial_schema.sql#L76-L85) |
| `wishlist_items` | Composite user/product PK | Schema exists; current wishlist is local | [supabase/migrations/20261114000100_initial_schema.sql:89–94](../supabase/migrations/20261114000100_initial_schema.sql#L89-L94) |
| `orders` | UUID PK; profile FK; unique order number/idempotency key; shipping and totals | Schema exists; current checkout creates local demo orders | [supabase/migrations/20261114000100_initial_schema.sql:98–159](../supabase/migrations/20261114000100_initial_schema.sql#L98-L159) |
| `order_items` | Order FK; nullable product FK; price/name snapshots and generated line total | Schema exists; local demo has its own item snapshots | [supabase/migrations/20261114000100_initial_schema.sql:165–180](../supabase/migrations/20261114000100_initial_schema.sql#L165-L180) |
| `reviews` | UUID PK; product/profile FKs; unique product/user; rating 1–5 | Schema exists; customer reviews are local | [supabase/migrations/20261114000100_initial_schema.sql:184–198](../supabase/migrations/20261114000100_initial_schema.sql#L184-L198) |

### Important code: one product has many ordered images

**Source:** [supabase/migrations/20261114000100_initial_schema.sql:51–64](../supabase/migrations/20261114000100_initial_schema.sql#L51-L64). Line numbers below refer to the original file, not to this Markdown document.

```sql
create table public.product_images (
  id bigint generated always as identity primary key,
  product_id integer not null references public.products (id) on delete cascade,
  url text not null,
  alt_text text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  constraint product_images_url_length check (char_length(btrim(url)) between 1 and 2048),
  constraint product_images_alt_text_length check (
    alt_text is null or char_length(btrim(alt_text)) between 1 and 200
  ),
  constraint product_images_sort_order_nonnegative check (sort_order >= 0),
  constraint product_images_product_sort_unique unique (product_id, sort_order)
);
```

**Line-by-line explanation**

- **L51:** Creates the gallery metadata table in the historical schema.

- **L52:** Generates a bigint ID automatically and makes it the primary key.

- **L53:** Links each image to a product; a hard parent deletion would cascade, but the app retires products instead.

- **L54:** Requires a delivery URL.

- **L55:** Allows optional descriptive alternative text.

- **L56:** Stores the image position as an integer.

- **L57:** Records when the metadata row was created.

- **L58:** Rejects empty or excessively long URLs.

- **L59:** Begins the alternative-text constraint.

- **L60:** Allows null, or a trimmed description of 1–200 characters.

- **L61:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L62:** Rejects negative positions in the base schema.

- **L63:** Prevents two rows from taking the same position within one product.

- **L64:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

The later image migration adds `image_version`, `image_create_key`, `storage_path`, a unique path, and a maximum sort position of 4 ([supabase/migrations/20261119000100_product_image_management.sql:3–15](../supabase/migrations/20261119000100_product_image_management.sql#L3-L15)). `image_version` is optimistic concurrency state, not a human version label. `image_create_key` makes retries of the same create request identifiable. Orders preserve item name/price snapshots so later product edits need not change historical order values.

**Migration evidence caveat:** the checked-in original image migration is **not byte-identical to the recovered approved SQL installed remotely**. The prior read-only comparison found compatible installed functionality, stricter validation and corrected Storage/trigger details; see [docs/security-schema-verification.md:1–45](../docs/security-schema-verification.md#L1-L45). The guide’s SQL excerpts describe checked-in source, not instructions to replay it. The image migration history row is missing remotely. Do not replay, push, or repair migrations as part of the viva.

**Data flow:** Auth user → profile → products owned operationally by admin permissions → image rows → Storage paths. Separately, schema-defined customer relations join profiles to shopping/order/review records, but the current customer UI bypasses those tables in favor of explicitly labeled local demos.

**Live demonstration:** show the relationship definitions in the editor or a diagram you draw. Explain one-to-many product/images and order/items, and many-to-many wishlist via a join table. Do not run installation SQL or expose raw private database exports.

### Teacher questions and natural oral answers

**Q21. What is a primary key and a foreign key in your project?**

“A primary key uniquely identifies a row. For example, `product_images.product_id` is a foreign key that links an image to `products.id`.”

**Follow-up:** What relationship does that create?

“One product can have many image rows.”

**Q22. Why store money as satang?**

“Integer minor units avoid floating-point errors when storing prices. One baht is one hundred satang.”

**Follow-up:** How is it displayed?

“The catalog mapper converts the integer amount to a baht number for the UI.”

**Q23. Why keep order item price snapshots?**

“An order should preserve the price and name at the time of ordering rather than change when a product is edited.”

**Follow-up:** Does your customer checkout use those database rows?

“Not currently. It creates a browser-local demo order with its own copied items.”

**Q24. Can you rerun the migration to fix its missing history row?**

“No. The functionality was manually installed and verified; replaying it could be unsafe. History reconciliation is a separate approved task.”

**Follow-up:** Does the local migration exactly match the installed SQL?

“No. The documented comparison identifies differences; I distinguish source history from verified remote definitions.”

## 7. Product CRUD operations

**Actual entry points:** `AdminProducts`, `reloadProducts`, `handleSaved`, and `handleRetire` in [components/admin/AdminProducts.tsx:32–76](../components/admin/AdminProducts.tsx#L32-L76), [components/admin/AdminProducts.tsx:114–164](../components/admin/AdminProducts.tsx#L114-L164); `ProductForm`/`handleSubmit` in [components/admin/products/ProductForm.tsx:46–147](../components/admin/products/ProductForm.tsx#L46-L147); `loadManagedProducts`, `saveManagedProduct`, `retireManagedProduct` in [lib/product-images/admin-client.ts:4–41](../lib/product-images/admin-client.ts#L4-L41); `getAdminProductsResponse`, `saveAdminProductResponse`, `retireAdminProductResponse` in [lib/product-images/admin-api.ts:32–100](../lib/product-images/admin-api.ts#L32-L100), [lib/product-images/admin-api.ts:297–353](../lib/product-images/admin-api.ts#L297-L353).

| Operation | Actual behavior |
| --- | --- |
| Create | POST multipart payload with id=null, new createKey, fields and images. Server validates and calls `save_product_with_images`. |
| Read | Public reads active catalog; admin GET reads all managed products after an admin guard. |
| Update | Same multipart POST with existing id and expected imageVersion; saved image IDs and new files preserve intended order. |
| Retire | PATCH changes status to retired with a version check. Preserves product row, IDs, image references and history. |

### Important code: retirement is an UPDATE, not a DELETE

**Source:** [lib/product-images/admin-api.ts:327–339](../lib/product-images/admin-api.ts#L327-L339). Line numbers below refer to the original file, not to this Markdown document.

```ts
    const client = await createSupabaseServerClient();
    const { data, error } = await client
      .from("products")
      .update({
        status: "retired",
        image_version: Number(version) + 1,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("image_version", version)
      .neq("status", "retired")
      .select(productSelect)
      .maybeSingle();
```

**Line-by-line explanation**

- **L327:** Creates the authenticated Supabase server client.

- **L328:** Begins an update query and captures the returned data/error.

- **L329:** Targets the products table.

- **L330:** Starts the new values object.

- **L331:** Sets the lifecycle state to retired.

- **L332:** Advances the version from the expected value.

- **L333:** Records the update time.

- **L334:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L335:** Targets only the requested product ID.

- **L336:** Updates only if the database version still equals the editor’s version.

- **L337:** Does not re-retire an already retired row.

- **L338:** Requests the updated product and nested image fields.

- **L339:** Allows zero or one result, so a lost version race can be detected.

No matching updated row produces 409: “Product changed. Reload before retiring.” ([lib/product-images/admin-api.ts:341–349](../lib/product-images/admin-api.ts#L341-L349)). It does not delete Storage objects or cascade-delete the product’s images. Retired products cannot be saved through the image-save workflow and the UI disables their editing.

For create/edit, the form generates and retains a `crypto.randomUUID()` create key; the server checks it and the RPC uses it for retry safety ([components/admin/products/ProductForm.tsx:110–117](../components/admin/products/ProductForm.tsx#L110-L117), [lib/product-images/admin-api.ts:117–131](../lib/product-images/admin-api.ts#L117-L131), [supabase/migrations/20261119000100_product_image_management.sql:68–83](../supabase/migrations/20261119000100_product_image_management.sql#L68-L83)). The RPC locks an existing product row (`FOR UPDATE`), checks the expected version and rejects retired products. The server validates image ownership before sending selections. The form’s initial status is **active**, while the database default is **draft** when a status is omitted ([components/admin/products/ProductForm.tsx:26–35](../components/admin/products/ProductForm.tsx#L26-L35), [supabase/migrations/20261114000100_initial_schema.sql:18–40](../supabase/migrations/20261114000100_initial_schema.sql#L18-L40)). Do not assume creation always starts in draft; deliberately select Draft for an approved fixture.

`AdminProducts` distinguishes ready/unavailable/error states. Only unconfigured unavailable mode exposes in-memory demo products; a configured error must not look like a successful database save ([components/admin/AdminProducts.tsx:34–64](../components/admin/AdminProducts.tsx#L34-L64)).

**Data flow:** admin form → client validation → FormData and expected version → POST → admin/same-origin checks → decode/re-encode files → upload new objects → transactional RPC → reload saved row → cleanup safe unreferenced objects → update UI/catalog event. Retirement uses the smaller guarded PATCH and a conditional row update.

**Live demonstration:** read-only open Admin Products with an approved admin session. Point to list/status/version and form controls, then Cancel. Describe Draft → Active → Draft and retirement from source. Only demonstrate real writes on a separately approved disposable fixture; never use #108 or existing products.

### Save counterpart: calling the real database function

**Source:** [lib/product-images/admin-api.ts:228–235](../lib/product-images/admin-api.ts#L228-L235). Line numbers below refer to the original file, not to this Markdown document.

```ts
    saving = true;
    const result = await client.rpc("save_product_with_images", {
      p_id: payload.id,
      p_expected_version: payload.version,
      p_create_key: payload.createKey,
      p_fields: validation.value,
      p_images: images,
    });
```

**Line-by-line explanation**

- **L228:** Records that database saving has begun; later exception cleanup must consider an uncertain commit.

- **L229:** Invokes the installed PostgreSQL RPC through Supabase.

- **L230:** Passes a null ID for create or the existing product ID for edit.

- **L231:** Passes the version the editor originally read.

- **L232:** Passes the UUID retry key.

- **L233:** Passes normalized validated fields rather than raw form values.

- **L234:** Passes the ordered retained-image/new-storage-path entries.

- **L235:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

### Teacher questions and natural oral answers

**Q25. How do you implement CRUD?**

“Admin reads use GET. Creation and editing share a multipart POST. The removal action retires a product with PATCH.”

**Follow-up:** Why no permanent delete?

“Retirement keeps the row, image references, and history while removing it from the active storefront.”

**Q26. How do you prevent one editor overwriting another?**

“The request includes an expected image version. The database checks that version before saving.”

**Follow-up:** What does 409 mean here?

“The product changed or cannot be saved in its current state, so the editor must reload rather than silently overwrite it.”

**Q27. Why use a create key?**

“It identifies retries of the same new-product save so a repeated request can return the existing product instead of creating another one.”

**Follow-up:** Is that the same as the product ID?

“No. The database assigns the product ID; the client’s UUID is a retry key.”

**Q28. Why use an RPC for saving product images?**

“It coordinates product fields and ordered image metadata in one database operation with validation and locking.”

**Follow-up:** Are Storage uploads inside the PostgreSQL transaction?

“No. Files are uploaded separately, so the server uses careful cleanup and preserves files when commit status is uncertain.”

## 8. API routes and HTTP methods

The App Router maps a `route.ts` file to a URL and uses its exported method functions. Here, admin handlers delegate to shared implementation functions ([app/api/admin/products/route.ts:7–17](../app/api/admin/products/route.ts#L7-L17)).

| URL | Exported method | Actual purpose and source |
| --- | --- | --- |
| `/api/products` | GET | Active catalog; [app/api/products/route.ts:4–10](../app/api/products/route.ts#L4-L10) |
| `/api/admin/products` | GET / POST / PATCH | Admin read / create-or-edit / retire; [app/api/admin/products/route.ts:7–17](../app/api/admin/products/route.ts#L7-L17) |
| `/api/auth/login` | POST | Login; [app/api/auth/login/route.ts:9–17](../app/api/auth/login/route.ts#L9-L17) |
| `/api/auth/register` | POST | Signup; [app/api/auth/register/route.ts:13–21](../app/api/auth/register/route.ts#L13-L21) |
| `/api/auth/logout` | POST | Sign out; [app/api/auth/logout/route.ts:6–12](../app/api/auth/logout/route.ts#L6-L12) |
| `/api/auth/forgot-password` | POST | Request recovery email; [app/api/auth/forgot-password/route.ts:8–20](../app/api/auth/forgot-password/route.ts#L8-L20) |
| `/api/auth/update-password` | POST | Update session user’s password; [app/api/auth/update-password/route.ts:10–31](../app/api/auth/update-password/route.ts#L10-L31) |
| `/api/auth/session` | GET | Minimal session UI information; [app/api/auth/session/route.ts:4–24](../app/api/auth/session/route.ts#L4-L24) |
| `/api/admin/session` | GET | Admin-only session probe; [app/api/admin/session/route.ts:4–18](../app/api/admin/session/route.ts#L4-L18) |
| `/api/product-images` | GET | Active product image map; [app/api/product-images/route.ts:5–21](../app/api/product-images/route.ts#L5-L21) |
| `/api/product-images/file/[...path]` | GET | Controlled image bytes; [app/api/product-images/file/[...path]/route.ts:17–56](../app/api/product-images/file/[...path]/route.ts#L17-L56) |
| `/auth/callback` | GET | Code/session exchange; [app/auth/callback/route.ts:6–43](../app/auth/callback/route.ts#L6-L43) |
| `/auth/confirm` | GET | Allowed OTP verification; [app/auth/confirm/route.ts:21–57](../app/auth/confirm/route.ts#L21-L57) |

There is **no customer checkout/payment/order/review-write API** in these flows and no product DELETE/PUT export. Do not invent REST endpoints for the viva.

### Important code: measuring the exact multipart body

**Source:** [lib/product-images/admin-client.ts:13–25](../lib/product-images/admin-client.ts#L13-L25). Line numbers below refer to the original file, not to this Markdown document.

```ts
  const body = new FormData();
  const selection = images.map((image,index) => {
    if (image.file) { const file = `file-${index}`; body.append(file,image.file); return { file }; }
    return { id: image.saved!.id };
  });
  body.append('payload', JSON.stringify({ id: product === 'new' ? null : product.id, version: product === 'new' ? 0 : product.imageVersion, createKey, fields, images: selection }));
  // Measure and send the same encoded body, including its multipart boundary,
  // filenames and JSON. File sizes alone cannot establish the request size.
  const encoded = new Response(body);
  const upload = await encoded.blob();
  if (upload.size > MAX_PRODUCT_UPLOAD_BYTES) return tooLarge();
  const response = await fetch('/api/admin/products', { method: 'POST', body: upload,
    headers: { 'Content-Type': encoded.headers.get('Content-Type')! } });
```

**Line-by-line explanation**

- **L13:** Creates the multipart form container.

- **L14:** Builds an ordered description of the image selections.

- **L15:** Appends each new File under an indexed form key and references that key in the selection.

- **L16:** Represents a retained image by its saved metadata ID, not by re-uploading its bytes.

- **L17:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L18:** Adds product ID/version/create key/fields/ordered selections as JSON; new products use a null ID.

- **L19:** Explains why the multipart envelope must be included in the measurement.

- **L20:** Notes that filenames and JSON also consume request bytes.

- **L21:** Uses Response to encode FormData with its actual multipart boundary.

- **L22:** Reads that exact encoding as a Blob.

- **L23:** Rejects a body larger than the application’s total upload limit before sending.

- **L24:** Posts the same encoded body to the admin route.

- **L25:** Preserves the matching Content-Type boundary so the server can parse the multipart data.

**HTTP/error vocabulary:** 400 invalid input; 401 missing authentication; 403 wrong role or cross-origin mutation; 404 missing/undisclosed image or page; 409 product edit conflict; 413 upload request too large; 429 provider throttling; 503 unavailable backend. The exact route determines its response. Session/auth JSON uses `jsonNoStore` ([lib/http/no-store.ts:3–14](../lib/http/no-store.ts#L3-L14)). Mutation routes check the Origin against the request URL origin ([lib/http/same-origin.ts:1–4](../lib/http/same-origin.ts#L1-L4)). Missing Origin is rejected too; this is a same-origin check, not a substitute for authentication/RLS.

**Data flow:** UI event → fetch method/headers/body → Route Handler → guard → validation → backend → HTTP status and JSON → client status check → render feedback. Returning JSON with `ok:false` does not replace selecting the appropriate HTTP status.

**Live demonstration:** use DevTools Network on a safe GET `/api/products`; show method, status and JSON. Do not replay POST/PATCH calls. For API protection, a read-only anonymous GET to `/api/admin/session` can show denial without mutating records.

### Teacher questions and natural oral answers

**Q29. Why do you use POST to edit products?**

“My implementation sends a multipart form containing fields and image files through one save endpoint. Both create and edit use POST.”

**Follow-up:** Does REST require your code to have a PUT route?

“No. I explain the actual route contract rather than claiming a method I did not implement.”

**Q30. What is the difference between JSON and multipart?**

“JSON carries structured values. Multipart can carry file bytes and a JSON payload in the same request.”

**Follow-up:** Why send the boundary header?

“The server needs the boundary matching the encoded body to separate the form parts.”

**Q31. Why check Origin?**

“It blocks mutation requests whose Origin does not match this app’s origin.”

**Follow-up:** Is it your only security control?

“No. I also check the session, role, inputs, database grants, and RLS.”

**Q32. What does no-store mean?**

“It tells caches not to store the response, which is important for session data and protected image responses.”

**Follow-up:** Can an HTTP success response contain an error in the body?

“It can in general, but my client checks HTTP status and the route’s response contract rather than assuming any JSON means success.”

## 9. Product image upload and storage

**Functions:** `ProductImagePicker` and its `select` handler ([components/admin/ProductImagePicker.tsx:9–69](../components/admin/ProductImagePicker.tsx#L9-L69)), `makePrimary`/`removeImage`/`validateImageFile` ([lib/product-images.ts:15–38](../lib/product-images.ts#L15-L38)), `readProductForm`/`parseUploadPayload`/`prepareImageEntries` ([lib/product-images/admin-request.ts:20–143](../lib/product-images/admin-request.ts#L20-L143)), `prepareProductImage` ([lib/product-images/server.ts:5–17](../lib/product-images/server.ts#L5-L17)), `removeUnreferenced` ([lib/product-images/management.ts:25–29](../lib/product-images/management.ts#L25-L29)), image-file `GET` ([app/api/product-images/file/[...path]/route.ts:17–56](../app/api/product-images/file/[...path]/route.ts#L17-L56)).

### Important code: server-side image processing

**Source:** [lib/product-images/server.ts:5–17](../lib/product-images/server.ts#L5-L17). Line numbers below refer to the original file, not to this Markdown document.

```ts
export async function prepareProductImage(file: File): Promise<Buffer> {
  const error = validateImageFile(file);
  if (error) throw new Error(error);
  const bytes = Buffer.from(await file.arrayBuffer());
  const image = sharp(bytes, { limitInputPixels: 25_000_000, failOn: 'warning', animated: false });
  const metadata = await image.metadata();
  const format = { 'image/jpeg': 'jpeg', 'image/png': 'png', 'image/webp': 'webp' }[file.type];
  if (metadata.format !== format || (metadata.pages ?? 1) > 1) throw new Error('Use a valid, non-animated JPG, PNG or WebP image.');
  // Decode and re-encode: reject corrupt/spoofed images and strip EXIF metadata.
  const result = await image.rotate().webp({ quality: 90 }).toBuffer();
  if (result.length > MAX_IMAGE_BYTES) throw new Error('Processed image exceeds 4 MiB. Choose a smaller image.');
  return result;
}
```

**Line-by-line explanation**

- **L5:** Accepts a File and promises validated processed bytes.

- **L6:** Applies the shared file type/extension/input-size checks.

- **L7:** Rejects the file when those checks return an error.

- **L8:** Reads the uploaded bytes into a Node Buffer.

- **L9:** Uses Sharp with a 25-million-pixel limit, strict decoding, and animation disabled.

- **L10:** Reads actual decoded image metadata instead of trusting the filename.

- **L11:** Maps the declared MIME type to the expected decoded format.

- **L12:** Rejects format mismatch or multiple pages/frames.

- **L13:** Documents decoding, re-encoding and metadata removal.

- **L14:** Applies orientation and outputs WebP at quality 90; it does not preserve EXIF metadata.

- **L15:** Enforces a separate maximum on the processed output.

- **L16:** Returns the safe WebP bytes for Storage upload.

- **L17:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

### Limits and lifecycle

- At most **5 images** per gallery. Total encoded upload request is **4 MiB**, including files, JSON, filenames and boundary. This is not “4 MiB per file times five.” Input and processed image caps are also 4 MiB. Constants: [lib/product-images.ts:3–10](../lib/product-images.ts#L3-L10).
- The server checks Content-Length where present **and** counts streamed body chunks; a false/missing length cannot bypass the counted limit ([lib/product-images/admin-request.ts:20–48](../lib/product-images/admin-request.ts#L20-L48)). The client recognizes a non-JSON platform 413 too ([lib/product-images/admin-client.ts:21–31](../lib/product-images/admin-client.ts#L21-L31)).
- Storage bucket is private, WebP only, 5 MiB; the app is intentionally stricter. New paths are `admin-user-uuid/random-uuid.webp` and uploads use `upsert:false` ([lib/product-images/admin-api.ts:204–225](../lib/product-images/admin-api.ts#L204-L225)). Do not quote real paths or user UUIDs in your demonstration.
- **Make primary** changes order in the selected array; index 0 is primary. Replace/remove changes the local editor selection first. Save persists it. Reordering retained images sends their existing IDs and the RPC retrieves their existing URLs/paths ([lib/product-images.ts:25–30](../lib/product-images.ts#L25-L30), [supabase/migrations/20261119000100_product_image_management.sql:89–115](../supabase/migrations/20261119000100_product_image_management.sql#L89-L115)). The RPC rebuilds image metadata rows, so metadata IDs may change even though retained **storage paths remain unchanged**.
- New objects are uploaded before the RPC. After a confirmed save, removed or unused uploaded paths are cleaned up. The helper’s name does not mean it independently queries every reference: its caller supplies candidate paths, and Storage deletion policy also requires objects to be unreferenced ([lib/product-images/admin-api.ts:269–284](../lib/product-images/admin-api.ts#L269-L284), [lib/product-images/management.ts:25–29](../lib/product-images/management.ts#L25-L29)).
- A transport exception after the RPC starts may mean a commit occurred. The code keeps uploaded files instead of risking deletion of committed images ([lib/product-images/admin-api.ts:285–293](../lib/product-images/admin-api.ts#L285-L293)). Database transactions cannot atomically include external Storage HTTP uploads.

### Private delivery and cache behavior

The file GET first validates the path and tries a deliberately anonymous Storage read. Active linked images are public by policy even though the bucket itself is private. If that fails, the handler requires an admin and retries with the authenticated client. Anonymous/non-admin access to non-public objects is returned as **404**, avoiding an existence disclosure. Every path, including errors, receives private/no-store cache headers and nosniff ([app/api/product-images/file/[...path]/route.ts:11–56](../app/api/product-images/file/[...path]/route.ts#L11-L56)). `next.config.ts` allows optimization only for static local product/image assets, excluding the authorization-sensitive proxy route ([next.config.ts:32–38](../next.config.ts#L32-L38)).

**Data flow:** picker preview/order → encoded request → admin guard/size parsing → Sharp → unique Storage object → RPC validates retained/new references → ordered metadata → saved UI → proxy GET → Storage policy → no-store WebP bytes.

**Live demonstration:** show the existing gallery and thumbnail navigation without editing it. In source, show Make primary, saved IDs and Sharp. Show Network cache headers on an existing active image. Only with a separately approved disposable fixture: select small non-sensitive files, Save, reorder, compare retained paths, replace/remove, refresh, then retire the fixture and clean only its unreferenced objects. Those live writes remain unverified; do not call this completed testing.

### Reordering counterpart: an immutable array operation

**Source:** [lib/product-images.ts:25–30](../lib/product-images.ts#L25-L30). Line numbers below refer to the original file, not to this Markdown document.

```ts
export function makePrimary<T>(images: T[], index: number): T[] {
  if (index < 0 || index >= images.length) return images;
  return [images[index], ...images.filter((_, i) => i !== index)];
}
export function removeImage<T>(images: T[], index: number): T[] {
  return images.filter((_, i) => i !== index);
```

**Line-by-line explanation**

- **L25:** Uses a generic type so the helper can reorder image selections without depending on one concrete image shape.

- **L26:** Leaves the array unchanged when the selected index is outside the valid range.

- **L27:** Puts the selected image first, then spreads every other image in its prior order into a new array.

- **L28:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L29:** Exports the matching generic removal helper.

- **L30:** Returns a new array excluding the selected index; this does not itself delete a database row or Storage object.

### Teacher questions and natural oral answers

**Q33. How does Make primary work?**

“It moves the selected image to the first position in the editor. Saving persists that ordered selection.”

**Follow-up:** Does it need to upload the same file again?

“No. Retained image IDs let the server reuse the existing storage paths.”

**Q34. Why process images with Sharp?**

“It checks the actual image, rejects unsupported or animated content, applies orientation, and re-encodes to WebP without EXIF metadata.”

**Follow-up:** Can the processed file still be too large?

“Yes. The code also checks the output size and rejects it above four MiB.”

**Q35. Is a private bucket the same as admin-only images?**

“No. My policies intentionally allow active linked product images to be read publicly, while other product images require admin authorization.”

**Follow-up:** Why return 404 for denied private images?

“It avoids telling an unauthorized caller whether the private object exists.”

**Q36. Why not delete every uploaded file after any save error?**

“A network error can happen after the database committed. Deleting those files could break the saved product.”

**Follow-up:** How is cleanup constrained?

“The server supplies only relevant candidate paths, and Storage policy allows deletion only when they are unreferenced.”

## 10. Search, filtering and sorting

`ShopContent` keeps search/sort in state and the category in the URL. It calls `useCatalog`, builds categories with `getShopCategories`, then calls `filterAndSortShopProducts` ([components/shop/ShopContent.tsx:14–49](../components/shop/ShopContent.tsx#L14-L49), [lib/catalog/shop-filters.ts:11–34](../lib/catalog/shop-filters.ts#L11-L34)).

### Important code: the exact client-side filtering algorithm

**Source:** [lib/catalog/shop-filters.ts:15–34](../lib/catalog/shop-filters.ts#L15-L34). Line numbers below refer to the original file, not to this Markdown document.

```ts
export function filterAndSortShopProducts(
  products: CatalogProduct[],
  { search, category, sortBy }: ShopFilterInput,
): CatalogProduct[] {
  const query = search.toLowerCase();

  return products
    .filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query);
      const matchesCategory = category === "All" || product.category === category;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "low-high") return a.price - b.price;
      if (sortBy === "high-low") return b.price - a.price;
      return 0;
    });
}
```

**Line-by-line explanation**

- **L15:** Exports the reusable filter/sort function.

- **L16:** Takes the current active catalog array.

- **L17:** Destructures the selected search, category, and sort values.

- **L18:** Declares the returned array type.

- **L19:** Lowercases the search for case-insensitive matching; this code does not trim it.

- **L21:** Starts a transformation of the input products.

- **L22:** Creates a filtered array rather than editing the original one.

- **L23:** Begins the text-match condition.

- **L24:** Matches a substring in the lowercase product name.

- **L25:** Also allows a match in the lowercase brand.

- **L26:** Allows all categories or one exact category.

- **L27:** Requires both the search and category conditions.

- **L28:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L29:** Sorts the newly filtered array.

- **L30:** Uses numeric ascending price order.

- **L31:** Uses numeric descending price order.

- **L32:** Keeps the source order when no price sort is selected.

- **L33:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L34:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

The public server query selects active products ordered by featured rank then ID ([lib/catalog/server.ts:8–17](../lib/catalog/server.ts#L8-L17)). `toCatalogProduct` sorts images and maps integer prices to baht ([lib/catalog/products.ts:18–29](../lib/catalog/products.ts#L18-L29)). The browser filters that returned list; this is **not SQL full-text search**, server pagination, or a separate search index. Empty search matches all names/brands. Clearing filters resets search/sort and returns to `/shop`.

`useCatalog` refetches on window focus and the same-window `product-images-saved` event ([lib/catalog/use-catalog.ts:14–39](../lib/catalog/use-catalog.ts#L14-L39)). It is not Supabase Realtime or a promise of instant updates on every other device. Refresh/focus gets current active rows; draft/retired rows disappear because they are excluded from the source query. On fetch failure it exposes an error and empty catalog instead of quietly presenting the static demo products as current stock.

**Data flow:** active database rows → GET `/api/products` → `useCatalog` state → search/category/sort state → pure array transformation → `ProductCard` grid. Category clicks change the URL; typing does not issue a database text-search query.

**Live demonstration:** open Shop, search for a visible brand/name, choose a category, sort low-to-high/high-to-low, and clear filters. Show an unmatched query and the empty result message. Explain scalability honestly: a large catalog would benefit from server filtering and pagination; those are not implemented here.

### Backend counterpart: where the active catalog comes from

**Source:** [lib/catalog/server.ts:9–17](../lib/catalog/server.ts#L9-L17). Line numbers below refer to the original file, not to this Markdown document.

```ts
export const readActiveProducts = cache(async () => {
  await connection();
  const { data, error } = await publicImageClient().from("products")
    .select(publicProductSelect).eq("status", "active")
    .order("featured_rank", { ascending: true, nullsFirst: false }).order("id")
    .abortSignal(AbortSignal.timeout(10000));
  if (error || !data) throw new Error("The live catalog is temporarily unavailable. Please try again.");
  return data.map(toCatalogProduct);
});
```

**Line-by-line explanation**

- **L9:** Wraps the server reader with React cache for supported request/render deduplication.

- **L10:** Waits for an actual request rather than treating this read as fixed prerendered data.

- **L11:** Uses the anonymous public client against products, not the logged-in admin client.

- **L12:** Selects explicit public fields and filters active status at the database query.

- **L13:** Orders featured products first and uses ID as an additional stable ordering.

- **L14:** Aborts a stalled query after ten seconds.

- **L15:** Throws an actionable availability error instead of substituting fictional stock.

- **L16:** Maps database names, prices and images to the frontend product shape.

- **L17:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

### Teacher questions and natural oral answers

**Q37. Where does search happen?**

“After fetching the active catalog, I filter the array in the browser by product name or brand.”

**Follow-up:** Is it database full-text search?

“No. It uses lowercase substring matching in JavaScript.”

**Q38. How do filtering and sorting combine?**

“I first filter by text and category, then sort the resulting array by numeric price when selected.”

**Follow-up:** Does sort mutate your original catalog?

“Not here, because filter creates a new array before sort runs.”

**Q39. How does the storefront reflect product status?**

“The public query returns only active products, so draft and retired products are excluded on the next fetch.”

**Follow-up:** Is the synchronization real time?

“Not automatically across devices. The hook refetches on focus and its local save event, and refresh also gets current data.”

**Q40. What would you change for a very large catalog?**

“I would consider server-side filtering, pagination, and indexed search rather than sending every active product to the browser.”

**Follow-up:** Did you implement those features already?

“No. My current implementation is client-side filtering of the fetched catalog.”

## 11. Shopping cart and wishlist

**Functions:** `CartProvider`/`useCart` ([context/CartContext.tsx:11–25](../context/CartContext.tsx#L11-L25)), `WishlistProvider`/`useWishlist` ([context/WishlistContext.tsx:11–27](../context/WishlistContext.tsx#L11-L27)), `useCartController` including `addToCart`, `acceptCurrentDetails`, `removeFromCart`, `updateQuantity`, `clearCart` ([lib/cart/use-cart-controller.ts:14–105](../lib/cart/use-cart-controller.ts#L14-L105)); `useWishlistController` including `toggleWishlist`, `isInWishlist`, `removeFromWishlist` ([lib/wishlist/use-wishlist-controller.ts:8–52](../lib/wishlist/use-wishlist-controller.ts#L8-L52)).

The stores use `seoulglow-cart` and `seoulglow-wishlist` keys ([lib/stores/cart-store.ts:1–6](../lib/stores/cart-store.ts#L1-L6), [lib/stores/wishlist-store.ts:1–6](../lib/stores/wishlist-store.ts#L1-L6)). React Context makes controller results available; **localStorage**, not Context by itself, provides persistence across reloads.

### Important code: validate the current catalog before adding

**Source:** [lib/cart/use-cart-controller.ts:18–29](../lib/cart/use-cart-controller.ts#L18-L29). Line numbers below refer to the original file, not to this Markdown document.

```ts
  async function addToCart(product: ProductInput, quantity = 1) {
    setCatalogError(null);
    try {
      const products = await fetchActiveProducts();
      const catalogProduct = products.find((item) => item.id === product.id);
      if (!catalogProduct) throw new Error("This product is no longer available.");
      if (catalogProduct.name !== product.name || catalogProduct.price !== product.price) {
        throw new Error("Product details changed. Reload this page before adding it to your cart.");
      }
      return await cartStore.update((current) => {
        if (!catalogProduct || !isQuantity(quantity)) {
          throw new Error("Choose a valid product and whole-number quantity.");
```

**Line-by-line explanation**

- **L18:** Accepts a product and an optional quantity defaulting to one.

- **L19:** Clears an earlier catalog error.

- **L20:** Catches failures so the UI can show feedback.

- **L21:** Fetches the current database-backed active catalog.

- **L22:** Finds the requested product by its stable ID.

- **L23:** Rejects a product that is no longer active/available.

- **L24:** Compares the displayed name and price with current catalog values.

- **L25:** Rejects stale displayed details rather than silently adding them.

- **L26:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L27:** Starts a validated browser-store update using its latest contents.

- **L28:** Ensures the quantity is a valid positive safe integer.

- **L29:** Stops invalid updates with an actionable message.

The remaining update merges a quantity into an existing line or appends a new line; removal uses filter, and quantity edits use map ([lib/cart/use-cart-controller.ts:31–91](../lib/cart/use-cart-controller.ts#L31-L91)). Local quantity validation is a positive safe integer; do not claim the database table’s maximum 99 is enforced by this local helper ([lib/storage/validation/common.ts:16–22](../lib/storage/validation/common.ts#L16-L22)). `calculateCartTotals` sums rounded minor-unit line values ([lib/cart-totals.ts:3–8](../lib/cart-totals.ts#L3-L8)).

`useStoredData` subscribes with `useSyncExternalStore` ([lib/stores/use-stored-data.ts:6–8](../lib/stores/use-stored-data.ts#L6-L8)). `createBrowserStore` reads and validates JSON, uses a stable unloaded server snapshot for hydration, notifies subscribers, and listens for other-tab storage events/focus ([lib/browser-store.ts:7–74](../lib/browser-store.ts#L7-L74)). Invalid saved entries are excluded from the usable snapshot, any valid subset may still be shown, and writes are blocked rather than overwriting the original automatically. Writes read the latest contents and use Web Locks where available; the fallback does not provide the same cross-tab serialization ([lib/browser-store.ts:76–109](../lib/browser-store.ts#L76-L109)).

Wishlist stores product IDs and checks the active catalog when adding. Removing an unavailable product can still succeed. These stores belong to the browser origin/profile, **not the signed-in account**. Signing in as another user in the same profile does not create an isolated server cart.

**Data flow:** button → context controller → current catalog check if adding → validated local store update → localStorage JSON → subscription → cart/wishlist UI. No database cart/wishlist write is made.

**Live demonstration:** use an isolated browser profile, add an active product, change quantity, refresh, and toggle wishlist. Open a second tab to explain storage-event synchronization. Do not present persistence in that profile as account synchronization or device-to-device persistence.

### Persistence counterpart: a validated localStorage write

**Source:** [lib/browser-store.ts:76–87](../lib/browser-store.ts#L76-L87). Line numbers below refer to the original file, not to this Markdown document.

```ts
  async function update(change: (current: T[]) => T[]): Promise<boolean> {
    const write = () => {
      // Re-read inside the lock: a component's rendered data may already be stale.
      const current = getSnapshot();
      if (blocked) throw new Error(current.error ?? `Cannot update ${label}.`);
      const next = change(current.data);
      if (validate(next).invalid) throw new Error(`Invalid ${label} changes were not saved.`);
      window.localStorage.setItem(key, JSON.stringify(next));
      cachedRaw = undefined;
      getSnapshot();
      emit();
      return true;
```

**Line-by-line explanation**

- **L76:** Accepts a function that produces a replacement array and returns whether saving succeeded.

- **L77:** Defines the write operation later run inside a Web Lock when supported.

- **L78:** Explains why the latest snapshot must be read inside that operation.

- **L79:** Reads the current store state, rather than only a component’s old rendered value.

- **L80:** Refuses to overwrite storage when validation or reading has blocked changes.

- **L81:** Runs the caller’s transformation on the current data.

- **L82:** Validates the transformed data before persistence.

- **L83:** Serializes and writes the new array to browser localStorage, not Supabase.

- **L84:** Invalidates the cached raw representation.

- **L85:** Rebuilds the snapshot from persisted data.

- **L86:** Notifies this tab’s subscribed components.

- **L87:** Signals successful saving.

### Teacher questions and natural oral answers

**Q41. Where is the cart stored?**

“In browser localStorage. React Context and a store subscription keep the UI updated.”

**Follow-up:** Why is Context alone insufficient for persistence?

“Context holds runtime state; localStorage is what survives a reload.”

**Q42. Why recheck a product before adding it?**

“The displayed product may be retired or have a changed price, so I compare it with the current active catalog.”

**Follow-up:** Can the browser cart be trusted as a paid order?

“No. It is editable browser data and only a demo cart; a real checkout would validate prices and inventory on the server.”

**Q43. Does the wishlist follow the user to another device?**

“No. It stores product IDs in this browser profile, not in the user’s database wishlist table.”

**Follow-up:** What happens after logout?

“The local wishlist remains because logout does not clear it.”

**Q44. Why use useSyncExternalStore?**

“It lets React subscribe consistently to an external browser store and provides a stable server snapshot for hydration.”

**Follow-up:** Do storage events fire in the same tab that writes?

“The browser store notifies its own listeners for local writes and uses storage events for other tabs.”

## 12. Checkout, orders and reviews

**Functions:** checkout `CheckoutPage`/`handlePlaceOrder` ([app/checkout/page.tsx:27–101](../app/checkout/page.tsx#L27-L101)), `withDemoCheckoutLock` ([lib/demo-checkout.ts:10–33](../lib/demo-checkout.ts#L10-L33)), `createDemoOrder` ([lib/checkout/order.ts:4–25](../lib/checkout/order.ts#L4-L25)), `OrdersPage` ([app/orders/page.tsx:8–27](../app/orders/page.tsx#L8-L27)), `ProductReviews` with `handleSubmit`, `saveEditing`, `handleDeleteReview` ([components/ProductReviews.tsx:26–46](../components/ProductReviews.tsx#L26-L46), [components/ProductReviews.tsx:85–156](../components/ProductReviews.tsx#L85-L156)), `applyReviewEdit`/`reviewSummary` ([lib/storage/validation/reviews.ts:28–51](../lib/storage/validation/reviews.ts#L28-L51)).

### Important code: what a demo order really contains

**Source:** [lib/checkout/order.ts:4–25](../lib/checkout/order.ts#L4-L25). Line numbers below refer to the original file, not to this Markdown document.

```ts
export function createDemoOrder(
  items: OrderItem[],
  now = new Date(),
): DemoOrder {
  const datePart = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");
  const randomPart = crypto.randomUUID().slice(0, 8).toUpperCase();
  const orderItems = items.map((item) => ({ ...item }));
  const totals = calculateCartTotals(orderItems);

  return {
    orderId: `SG-${datePart}-${randomPart}`,
    createdAt: now.toISOString(),
    items: orderItems,
    totalItems: totals.totalItems,
    total: totals.subtotal,
    status: "Demo Confirmed",
  };
}
```

**Line-by-line explanation**

- **L4:** Exports the local demo-order builder.

- **L5:** Accepts the cart’s order items.

- **L6:** Accepts a date for testability and defaults to the current time.

- **L7:** Declares that it returns a DemoOrder.

- **L8:** Starts building a readable calendar-date part.

- **L9:** Uses the full year.

- **L10:** Converts zero-based month to a two-digit calendar month.

- **L11:** Pads the day to two digits.

- **L12:** Joins the components without separators.

- **L13:** Adds a short random UUID-derived suffix; this is not a database-issued or payment-confirmed number.

- **L14:** Copies each item so the new order does not share the original line objects.

- **L15:** Calculates item count and subtotal from the copied items.

- **L17:** Starts the saved object.

- **L18:** Builds the SG-prefixed demo reference.

- **L19:** Stores the time as an ISO string.

- **L20:** Stores copied item snapshots.

- **L21:** Stores the summed quantities.

- **L22:** Stores the demo subtotal.

- **L23:** Explicitly labels the status Demo Confirmed.

- **L24:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L25:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

Checkout validates customer input, acquires a demo workflow lock, reads the latest cart, and rechecks the active catalog. It saves the demo order to `ordersStore` **before** clearing the expected cart ([app/checkout/page.tsx:46–101](../app/checkout/page.tsx#L46-L101)). If the cart changed meanwhile, clearing fails rather than deleting someone’s newer items. A crash between the two writes can still leave an order and cart together; this is not a database transaction or a guarantee of exactly-once processing. Web Locks support is browser-dependent.

Customer shipping/contact fields are validated in the form, but **not included in `createDemoOrder`’s saved object**. Do not claim a shipping record, actual delivery, payment receipt, or Supabase order was created. The checkout explicitly labels its local behavior ([app/checkout/page.tsx:134–135](../app/checkout/page.tsx#L134-L135), [app/checkout/page.tsx:175–176](../app/checkout/page.tsx#L175-L176)). Orders page reads the browser orders store, not the admin demo orders.

Reviews are stored per product using `seoulglow-reviews-<productId>` ([lib/stores/review-store.ts:8–19](../lib/stores/review-store.ts#L8-L19)). `buildReview` trims the name/comment and uses a UUID/date; `reviewSummary` computes count and average from local reviews. `applyReviewEdit` compares the latest review with the original editor snapshot and refuses a changed/deleted target ([lib/reviews/review-state.ts:14–46](../lib/reviews/review-state.ts#L14-L46), [lib/storage/validation/reviews.ts:28–51](../lib/storage/validation/reviews.ts#L28-L51)). Delete filters the local array after confirmation. These are neither authenticated authorship guarantees nor verified-purchase reviews; another person sharing the browser can access that data.

**Data flow:** checkout form + local cart → form validation → lock → live catalog check → local demo-order snapshot → orders localStorage → guarded cart clear → confirmation. Review form → validation → local per-product store → rating/review UI. No payment provider or Supabase customer-write endpoint participates.

**Live demonstration:** in an isolated browser profile, fill the demo checkout with fictional data and point out its disclosure before placing the browser-local order. Show `/orders`, refresh, then explain no server order exists. Add/edit a fictional local review and explain its scope. No admin dashboard order synchronization should be claimed.

### Checkout counterpart: order first, guarded cart clearing second

**Source:** [app/checkout/page.tsx:81–90](../app/checkout/page.tsx#L81-L90). Line numbers below refer to the original file, not to this Markdown document.

```tsx
        const newOrder = createDemoOrder(latest.data);

        if (!await ordersStore.update((current) => [newOrder, ...current])) return;
        orderSaved = true;

        setConfirmedOrder(newOrder);
        if (!await clearCart(newOrder.items)) {
          setError(
            "Your order was saved, but your cart could not be cleared. Review your cart before placing another order.",
          );
```

**Line-by-line explanation**

- **L81:** Builds a demo order from the latest validated cart items.

- **L83:** Prepends the order to the local orders store and stops if saving fails.

- **L84:** Records that an order was successfully saved.

- **L86:** Shows confirmation for that saved object.

- **L87:** Attempts to clear only the cart matching this order’s item snapshot.

- **L88:** Starts partial-workflow feedback if clearing failed.

- **L89:** Tells the user the order remains saved and to inspect the cart before repeating checkout.

- **L90:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

### Review counterpart: compare before updating

**Source:** [lib/storage/validation/reviews.ts:28–41](../lib/storage/validation/reviews.ts#L28-L41). Line numbers below refer to the original file, not to this Markdown document.

```ts
export function applyReviewEdit(current: Review[], original: Review, changes: ReviewChanges): Review[] {
  if (!isValidReviewEdit(changes)) {
    throw new Error("Choose a rating from 1 to 5 and enter a comment of 1 to 1,000 characters.");
  }
  const latest = current.find((review) => review.id === original.id);
  if (!latest) {
    throw new Error("This review was deleted in another tab. Your draft was not saved. Cancel to close it.");
  }
  if (!sameReview(latest, original)) {
    throw new Error("This review changed in another tab. Your draft was not saved. Load the latest version before editing again.");
  }
  return current.map((review) => review.id === original.id
    ? { ...review, rating: changes.rating, comment: changes.comment.trim() }
    : review);
```

**Line-by-line explanation**

- **L28:** Takes the latest reviews array, the editor’s original snapshot, and proposed changes.

- **L29:** Runs runtime validation of rating/comment.

- **L30:** Rejects invalid changes before touching storage.

- **L31:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L32:** Looks for the original review ID in the latest store contents.

- **L33:** Detects deletion by another tab.

- **L34:** Keeps the unsaved draft and explains that the original no longer exists.

- **L35:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L36:** Detects edits made since this editor opened.

- **L37:** Requires loading the latest version instead of overwriting it.

- **L38:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L39:** Maps the array, updating only the matching review.

- **L40:** Copies that review and replaces the editable fields with validated values.

- **L41:** Leaves other review objects unchanged.

### Teacher questions and natural oral answers

**Q45. Is checkout a real purchase?**

“No. It is clearly a browser-local demo with no payment gateway or server order creation.”

**Follow-up:** Where does its order number come from?

“My function combines a date with a short random UUID-derived suffix.”

**Q46. Why save the order before clearing the cart?**

“It avoids losing the cart when saving the demo order fails. Clearing also checks that the cart still matches the expected items.”

**Follow-up:** Is the whole operation atomic?

“No. They are separate browser-storage writes, so a crash can leave partial workflow state.”

**Q47. Are customer details saved with the demo order?**

“No. They are validated in the form, but the saved order object contains item snapshots, totals, time, ID, and demo status.”

**Follow-up:** Does the admin see this order?

“No. The admin order demo uses separate in-memory fictional data.”

**Q48. How do review edits avoid overwriting changes?**

“The update compares the latest stored review with the original snapshot and refuses a conflict.”

**Follow-up:** Does that prove review ownership?

“No. It is local conflict handling, not authenticated database ownership or a verified purchase.”

## 13. Form validation and error handling

**Functions:** `normalizeEmail`, `readPassword`, `isStrongEnoughPassword` ([lib/auth/validation.ts:1–32](../lib/auth/validation.ts#L1-L32)); `readJsonObject`/`rejectCrossOriginRequest` ([lib/auth/api-request.ts:4–33](../lib/auth/api-request.ts#L4-L33)); `validateAdminProductForm` ([lib/admin-demo/products.ts:19–82](../lib/admin-demo/products.ts#L19-L82)); `validateCheckout` ([lib/checkout-validation.ts:13–53](../lib/checkout-validation.ts#L13-L53)); `validateArray`, `isOrderItem`, `isQuantity` ([lib/storage/validation/common.ts:16–45](../lib/storage/validation/common.ts#L16-L45)); `getNewReviewError` ([lib/reviews/review-state.ts:14–20](../lib/reviews/review-state.ts#L14-L20)).

### Important code: parsing money without floating-point multiplication of a decimal string

**Source:** [lib/admin-demo/products.ts:47–66](../lib/admin-demo/products.ts#L47-L66). Line numbers below refer to the original file, not to this Markdown document.

```ts
  const priceMatch = /^(0|[1-9]\d{0,6})(?:\.(\d{1,2}))?$/.exec(price);
  let priceSatang = 0;
  if (!priceMatch) {
    errors.price = "Enter a THB price with up to 2 decimals.";
  } else {
    const whole = Number(priceMatch[1]);
    const fraction = priceMatch[2]
      ? Number(priceMatch[2].padEnd(2, "0"))
      : 0;
    priceSatang = whole * 100 + fraction;
    if (priceSatang <= 0) {
      errors.price = "Price must be greater than ฿0.";
    } else if (priceSatang > 100_000_000) {
      errors.price = "Price must be ฿1,000,000 or less.";
    }
  }

  if (!isAdminProductFormStatus(input.status)) {
    errors.status = "Choose active or draft status.";
  }
```

**Line-by-line explanation**

- **L47:** Accepts a decimal string with no unnecessary leading zero, up to seven whole digits, and one or two optional fractional digits.

- **L48:** Initializes the integer minor-unit result.

- **L49:** Handles a malformed price.

- **L50:** Adds a field-specific error instead of saving it.

- **L51:** Handles a syntactically valid price.

- **L52:** Converts the whole-baht capture to a number.

- **L53:** Starts the optional fractional-part conversion.

- **L54:** Pads a single decimal digit, so .5 means 50 satang.

- **L55:** Uses zero satang if there is no fraction.

- **L56:** Builds integer satang from whole and fractional units.

- **L57:** Checks the lower business limit.

- **L58:** Requires a positive price.

- **L59:** Checks the one-million-baht upper limit in satang.

- **L60:** Adds the upper-limit error.

- **L61:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L62:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L64:** Checks that the form status is exactly active or draft.

- **L65:** Rejects an unsupported lifecycle state.

- **L66:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

The same product validator also trims and checks name, card name, brand, category and description, then returns either field errors or normalized values ([lib/admin-demo/products.ts:19–46](../lib/admin-demo/products.ts#L19-L46), [lib/admin-demo/products.ts:68–82](../lib/admin-demo/products.ts#L68-L82)). Although its file is under `admin-demo`, the real save API calls it too. Location alone does not make this validator mock-only.

Client checks improve feedback, but the server repeats relevant validation because callers can bypass the form. The JSON helper handles parse errors and non-object values; it does **not explicitly reject arrays** before casting, so do not describe that cast as a complete runtime schema validator. Required field validators still reject ordinary array payloads. Upload payload parsing separately rejects arrays and validates IDs/version/keys/image selections ([lib/product-images/admin-request.ts:51–100](../lib/product-images/admin-request.ts#L51-L100)).

Auth email validation is a practical regex, not full RFC email verification. Password reading preserves spaces; the minimum-length check is 8 characters and is not a password-strength score. Browser confirm-password matching improves UX, but the API validates the actual password rather than receiving confirmPassword. Checkout validates contact/address fields locally. Error states retain useful input, disable duplicate submissions, and show status/field feedback; version conflict freezes the product editor pending reload ([components/admin/products/ProductForm.tsx:86–147](../components/admin/products/ProductForm.tsx#L86-L147)). React escapes ordinary text rendering; that does not make every external URL or arbitrary HTML safe.

**Data flow:** typed value → controlled state → client validator → inline errors/focus first invalid field → server validator for real mutations → provider/DB constraints → HTTP response → preserved draft and feedback. Storage JSON undergoes separate runtime validation before use.

**Live demonstration:** use invalid fields in a local demo form and show the first invalid field being focused, then correct the input. Inspect validation functions rather than sending malformed live product updates. Explain that browser errors and server failures are different cases.

### Teacher questions and natural oral answers

**Q49. Why validate on both frontend and backend?**

“Frontend validation helps the user immediately. Backend validation is required because a caller can bypass the UI.”

**Follow-up:** What else validates database writes?

“Constraints, grants, and RLS provide additional enforcement.”

**Q50. How do you convert a price to satang?**

“I parse the whole and decimal parts as strings, pad the fraction to two digits, and combine them into an integer.”

**Follow-up:** Why not just trust a formatted price string?

“It may be malformed or outside business limits, so the shared validator rejects it first.”

**Q51. Does your password function measure strength?**

“It checks the required minimum length; it is not an entropy or leaked-password analysis.”

**Follow-up:** Do you trim passwords?

“No. The password reader preserves the user’s characters, including spaces.”

**Q52. How do you handle stale edits and backend errors?**

“I show an actionable error and preserve useful input. Product conflicts require reloading rather than overwriting newer data.”

**Follow-up:** Does a TypeScript cast prove incoming JSON is valid?

“No. It only changes the static type; actual values still need runtime checks.”

## 14. Row Level Security

RLS limits which database rows a role can read/change. SQL grants first determine whether an operation/column is permitted at all; policies then constrain rows. Your server guard and database policies are complementary controls.

**Functions and locations:** `is_admin()` reads the authenticated UID’s profile role using a STABLE SECURITY DEFINER helper with an empty search path ([supabase/migrations/20261114000200_auth_profiles_and_rls.sql:79–95](../supabase/migrations/20261114000200_auth_profiles_and_rls.sql#L79-L95)). `handle_new_user()` creates customer profiles ([supabase/migrations/20261114000200_auth_profiles_and_rls.sql:3–38](../supabase/migrations/20261114000200_auth_profiles_and_rls.sql#L3-L38)). RLS is enabled for all nine public application tables ([supabase/migrations/20261114000200_auth_profiles_and_rls.sql:132–140](../supabase/migrations/20261114000200_auth_profiles_and_rls.sql#L132-L140)). Profile grants allow updating display name and timestamp, **not role** ([supabase/migrations/20261114000200_auth_profiles_and_rls.sql:142–159](../supabase/migrations/20261114000200_auth_profiles_and_rls.sql#L142-L159)).

### Important code: public active reads versus admin writes

**Source:** [supabase/migrations/20261114000200_auth_profiles_and_rls.sql:203–222](../supabase/migrations/20261114000200_auth_profiles_and_rls.sql#L203-L222). Line numbers below refer to the original file, not to this Markdown document.

```sql
create policy "Active products are publicly readable"
  on public.products for select
  to anon, authenticated
  using (status = 'active');

create policy "Admins can read all products"
  on public.products for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can create products"
  on public.products for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update products"
  on public.products for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
```

**Line-by-line explanation**

- **L203:** Names the public-read policy.

- **L204:** Applies it to SELECT on products.

- **L205:** Includes both anonymous and signed-in API roles.

- **L206:** Allows those readers to see only active rows through this policy.

- **L208:** Names the separate administrator read policy.

- **L209:** Applies it to product SELECT.

- **L210:** Limits this policy to authenticated callers.

- **L211:** Allows rows when the helper identifies this user as an admin.

- **L213:** Names the administrator insert policy.

- **L214:** Applies it to INSERT.

- **L215:** Requires the authenticated role.

- **L216:** Checks administrator permission for the new row.

- **L218:** Names the administrator update policy.

- **L219:** Applies it to UPDATE.

- **L220:** Requires the authenticated role.

- **L221:** Controls which existing rows an administrator may target.

- **L222:** Checks that the updated row is allowed too.

Policies are normally permissive OR alternatives: an admin can read all rows through the admin policy; a customer receives only active rows through the public policy. `USING` controls existing-row visibility/targeting; `WITH CHECK` validates inserted/updated rows. `is_admin` uses SECURITY DEFINER to read the trusted role despite profile policies; that is a narrow helper, not permission for arbitrary SQL. The image-save RPC uses **SECURITY INVOKER**, so caller grants/RLS still apply ([supabase/migrations/20261119000100_product_image_management.sql:50–66](../supabase/migrations/20261119000100_product_image_management.sql#L50-L66)).

Storage policies enforce admin own-prefix uploads, admin reads, deletion only when unreferenced, and public reads only for paths linked to active products ([supabase/migrations/20261119000100_product_image_management.sql:21–34](../supabase/migrations/20261119000100_product_image_management.sql#L21-L34)). **Historical-source caution:** the installed recovered SQL corrected qualification of outer Storage object names and includes additional validation/trigger details. Do not use the original local SQL as a claim of byte-identical remote policy text. See [docs/security-schema-verification.md:17–48](../docs/security-schema-verification.md#L17-L48).

### Documented remaining security limitation

The verified remote snapshot reported broad anonymous/authenticated sequence USAGE/SELECT/UPDATE privileges. Those capabilities do **not** bypass table RLS by themselves, but could affect ID availability if an exposed SQL wrapper/direct SQL path makes `nextval`/`setval` reachable. The prior review found no demonstrated public exploit in the inspected functions and did not certify every possible exposed function. This remains a disclosed least-privilege/conditional availability concern, **not fixed and not called harmless**. Its assessment is documented in [docs/security-schema-verification.md:40–48](../docs/security-schema-verification.md#L40-L48). Do not demonstrate exploitation, advance sequences, or change grants during the viva.

**Data flow:** user JWT → PostgreSQL role and `auth.uid()` → column/table grants → applicable row policies → allowed query result/write. Public anonymous client cannot promote itself by posting role=admin because role writes are denied.

**Live demonstration:** show the policy SQL and explain an active versus draft row with source. Use the previously recorded verification report for installed-schema evidence; do not rerun or alter SQL. A read-only anonymous admin API denial illustrates the application boundary, not a complete independent RLS penetration test.

### Teacher questions and natural oral answers

**Q53. What is RLS?**

“Row Level Security lets PostgreSQL decide which rows a caller can access based on policies and identity.”

**Follow-up:** Why keep server guards too?

“They provide early, clear application denials, while RLS protects the database even if an API path is misused.”

**Q54. What is USING versus WITH CHECK?**

“USING controls which existing rows are visible or targetable. WITH CHECK validates the row being inserted or updated.”

**Follow-up:** Can a policy override a denied role-column grant?

“No. A row policy does not give permission to update a column whose grant is missing.”

**Q55. What is SECURITY DEFINER versus INVOKER?**

“A definer function runs with its owner’s privileges; an invoker function runs with the caller’s privileges.”

**Follow-up:** Which does your image-save RPC use?

“Invoker. The small admin-check helper uses definer with a restricted search path.”

**Q56. Do the broad sequence privileges allow changing product rows?**

“Not by themselves. They can affect sequence state if a caller can reach a sequence operation, so they are still a documented availability concern.”

**Follow-up:** Did you prove every exposed wrapper is safe?

“No. The review had a defined scope and did not certify every possible remote function.”

## 15. Responsive UI and reusable components

Reusable components separate presentation from business behavior: `AuthField` renders linked labels and input attributes ([components/auth/AuthField.tsx:19–64](../components/auth/AuthField.tsx#L19-L64)); `WishlistButton` uses the wishlist controller ([components/WishlistButton.tsx:11–51](../components/WishlistButton.tsx#L11-L51)); `AdminDialog` uses native modal dialog behavior ([components/admin/AdminDialog.tsx:27–108](../components/admin/AdminDialog.tsx#L27-L108)); product cards/galleries reuse product data rather than querying unrelated demo tables.

### Important code: the wishlist’s accessible action

**Source:** [components/WishlistButton.tsx:24–33](../components/WishlistButton.tsx#L24-L33). Line numbers below refer to the original file, not to this Markdown document.

```tsx
    <button
      type="button"
      disabled={!isLoaded}
      onClick={() => toggleWishlist(productId)}
      aria-label={
        isFavorite
          ? `Remove from Wishlist: ${productName}`
          : `Add to Wishlist: ${productName}`
      }
      aria-pressed={isFavorite}
```

**Line-by-line explanation**

- **L24:** Uses a real semantic button rather than a clickable generic div.

- **L25:** Avoids accidentally submitting a surrounding form.

- **L26:** Disables interaction until the browser store has loaded.

- **L27:** Calls the controller with this product ID.

- **L28:** Begins an explicit accessible name.

- **L29:** Chooses the name from the current favorite state.

- **L30:** Says Remove when the next action removes the product.

- **L31:** Says Add when the next action adds it.

- **L32:** Opens or closes the surrounding structure; this punctuation does not perform a separate business operation.

- **L33:** Exposes the current toggled state to assistive technology.

The visible heart is decorative and hidden from assistive technology; visible text agrees with the current action ([components/WishlistButton.tsx:40–47](../components/WishlistButton.tsx#L40-L47)). `aria-pressed` reports state; the accessible name describes the action. This avoids the previous wishlist name mismatch.

The shop grid uses `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4` ([components/shop/ShopContent.tsx:115–119](../components/shop/ShopContent.tsx#L115-L119)): one column at the base width, then two, three, and four as breakpoints apply. These are CSS responsive rules, not a separate mobile app. Search and sorting controls wrap at narrow sizes. Product detail layout uses a large-screen two-column composition ([components/product-details/ProductDetails.tsx:31–48](../components/product-details/ProductDetails.tsx#L31-L48)).

Global focus-visible outlines and reduced-motion styles are in [app/globals.css:22–43](../app/globals.css#L22-L43). `AdminDialog` calls `showModal()`/`close()`, links its title/description, handles cancel/backdrop, and prevents closing while required ([components/admin/AdminDialog.tsx:40–64](../components/admin/AdminDialog.tsx#L40-L64)). The browser provides native modal focus semantics; do not claim a custom JavaScript focus-trap implementation. Contrast and wishlist regression tests are in [tests/product-images.test.mjs:473–514](../tests/product-images.test.mjs#L473-L514).

**Data flow:** shared props/state → semantic component → Tailwind responsive classes → CSS layout at viewport width; keyboard activation → same event handlers as pointer use → accessible feedback/state. Responsive design and accessibility are related but separate concerns.

**Live demonstration:** use desktop, tablet and mobile DevTools widths; check navigation, card grid and overflow. Tab through search, filters, links and wishlist; use Enter/Space on actual controls and verify visible focus. Open an admin dialog read-only, inspect its accessible name, press Escape when not saving, and verify focus behavior. Automated axe scans are useful evidence but not proof of complete screen-reader usability.

### Teacher questions and natural oral answers

**Q57. How is the UI responsive?**

“I use Tailwind’s mobile-first classes, such as one shop column by default and more columns at larger breakpoints.”

**Follow-up:** Is that JavaScript device detection?

“No. Those classes produce CSS media-query behavior.”

**Q58. Why use reusable components?**

“They keep repeated structure and behavior consistent, such as auth fields, product cards, and wishlist controls.”

**Follow-up:** Do reusable components have to own all data fetching?

“No. They can receive data and callbacks through props and leave fetching to a page or controller.”

**Q59. How did you make the wishlist accessible?**

“It is a real button with an action-specific accessible name, a pressed state, and matching visible text.”

**Follow-up:** Why hide the heart from screen readers?

“It is decorative; reading it separately would duplicate or confuse the useful button label.”

**Q60. What accessibility evidence do you have?**

“The recorded browser checks included ten axe scans with zero reported violations, plus targeted regression checks.”

**Follow-up:** Does zero axe violations prove complete accessibility?

“No. Keyboard use, focus behavior, real assistive technology, and human review still matter.”

## 16. Testing and deployment

**Configuration sources:** scripts in [package.json:5–11](../package.json#L5-L11), dependencies in [package.json:13–33](../package.json#L13-L33), Next configuration in [next.config.ts:3–50](../next.config.ts#L3-L50). Unit tests use Node’s test runner; isolated browser scripts live under `scripts/e2e/`. The external browser tooling used during verification is not a promise that `npm test` launches a complete production browser test suite.

### Important code: what the npm scripts actually run

**Source:** [package.json:5–11](../package.json#L5-L11). Line numbers below refer to the original file, not to this Markdown document.

```json
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "test": "node --test tests/*.test.mjs",
    "typecheck": "tsc --noEmit --incremental false"
```

**Line-by-line explanation**

- **L5:** Starts the npm scripts mapping.

- **L6:** Starts the local Next.js development server.

- **L7:** Builds the production application; it does not run a migration.

- **L8:** Starts the built application locally.

- **L9:** Runs ESLint.

- **L10:** Runs the checked-in .test.mjs files through Node’s test runner.

- **L11:** Runs TypeScript without emitting JavaScript or an incremental cache.

### Recorded evidence versus unverified behavior

| Evidence type | Recorded result and honest scope |
| --- | --- |
| Automated/local validation | 181 tests passed; TypeScript, ESLint, Webpack production build, npm audit and diff checks passed in the prior final validation. These are recorded results, **not rerun while writing this guide**. |
| Isolated browser scenarios | 14 scenarios passed and 10 axe scans reported zero violations. Mocked service workflows exercise actual UI interactions but are **not live Supabase integration tests**. |
| Image tests | Cache/security cases use provider doubles; examples: [tests/product-images.test.mjs:353–368](../tests/product-images.test.mjs#L353-L368). These test logic, not the production Storage service end-to-end. |
| Remote schema/integrity evidence | The user ran 32 read-only checks. Snapshot: 15 products, 8 active/7 retired; 10 image rows; 3 referenced Storage objects; no reported integrity/size violations. Counts are historical, not permanent guarantees. See [docs/security-schema-verification.md:1–35](../docs/security-schema-verification.md#L1-L35). |
| Production read-only release checks | Recorded anonymous browser and HTTP smoke checks passed; details in [production-release-report.md](production-release-report.md). These do not prove authenticated write workflows. |
| Not verified live | Complete product create/edit/retire lifecycle, all image write/cleanup transitions, private draft-image/customer-session integration, and hosted upload-size behavior. Browser automation limitations prevented a disposable live fixture; no fixture was created. |

The application was deployed to **Vercel** at **https://seoulglow-mu.vercel.app** with the existing Supabase project. The verified build used `npm run build -- --webpack`; package.json’s plain build script is `next build`. `next.config.ts` includes protected no-store headers, selected cache-component options, and a 26 MiB proxy body-clone allowance. That allowance is **not** the upload limit: application uploads remain capped at 4 MiB ([next.config.ts:25–38](../next.config.ts#L25-L38)).

Environment variable names: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`. Supabase Auth Site URL uses the production origin; configured redirect URLs include `/auth/callback?next=/` and `/auth/callback?next=/reset-password`, preserving approved existing entries. These are deployment configuration requirements, not instructions to expose keys or edit settings now.

No npm build/deploy lifecycle in the inspected scripts executes schema migrations. App deployment and the missing migration-history row are separate matters. Do not run `supabase db push`, replay SQL, or repair history. The repository remains private; sanitized `main` is `ed10221`; retained old commits and the unsent GitHub Support request are separate privacy/submission matters. This guide does not authorize commits, pushes, visibility changes or redeployment.

**Data flow:** source + dependency lockfile → install/build/type/lint/tests → Vercel build artifact → browser requests → Next.js server and static UI → existing Supabase APIs. Local mocked verification ends at test doubles; live read-only smoke requests reach production, but do not write records.

**Live demonstration:** open the production URL, Shop, product detail, cart, and browser-local demo orders. Explain authentication from source or use an approved session. Keep the guide/source available offline if the network fails. Show recorded reports rather than claiming fresh tests. For a source question, locate the named function and explain the lines before navigating again.

### Teacher questions and natural oral answers

**Q61. What kinds of tests did you run?**

“The recorded validation includes Node automated tests, type and lint checks, isolated browser scenarios, accessibility scans, and a production build.”

**Follow-up:** Are the mocked browser tests live database tests?

“No. They test real UI interactions with controlled services; live integration is a different evidence category.”

**Q62. Where is the project deployed?**

“The application is on Vercel, and it uses the existing Supabase project for real authentication, products, and Storage.”

**Follow-up:** Does a build apply database migrations?

“No. The inspected npm scripts do not run migrations during deployment.”

**Q63. What does npm audit prove?**

“It checks known dependency advisories at that time. It does not prove the application has no security weaknesses.”

**Follow-up:** Does a successful build prove every live workflow?

“No. It verifies compilation and build behavior, not every authenticated production integration.”

**Q64. What limitations would you explain honestly?**

“Customer shopping workflows are browser-local demos, some live write integrations remain unverified, and the documented sequence and migration-history concerns are separate follow-up work.”

**Follow-up:** What would you prioritize next?

“Approved isolated live integration tests and narrowly reviewed hardening, without touching existing products or replaying migrations.”

## A simple live-viva route through the project

1. **Architecture:** show `app/layout.tsx` and the folder tree. Explain Next.js UI/server routes and external Supabase.
2. **Public catalog:** open Shop → search → category → price sort → product detail/gallery. Trace `ShopContent` → `useCatalog` → `/api/products` → `readActiveProducts`.
3. **Local shopping demo:** in an isolated profile add to cart/wishlist, refresh, and explain localStorage. If demonstrating checkout/reviews, use fictional input and explicitly call them browser-local demos before clicking.
4. **Authentication:** show the login form → login POST → Supabase Auth → profile role → safe redirect. Do not reveal passwords or token values.
5. **Authorization:** show admin layout/API guards and RLS policy. Anonymous navigation is a read-only denial demonstration; a raw HTTP status alone is not the whole App Router redirect story.
6. **Products/images:** inspect read-only admin UI if an approved session is available. Walk through save, version checking, Make primary, Sharp, RPC and cleanup in source. Explain retirement; do not press a write action on an existing product.
7. **Quality:** demonstrate keyboard focus and viewport resizing, then cite recorded test/deployment evidence and limitations.

If the teacher asks for a write action on an existing product, explain that the deployed database is preserved and offer the code walkthrough or a separately approved disposable-fixture demonstration instead. Do not promise a production write test already passed.

## Vocabulary to say naturally

| Term | Plain explanation connected to this project |
| --- | --- |
| Component | A reusable function describing part of the UI, such as WishlistButton. |
| Props | Inputs passed to a component, such as productId and productName. |
| State | A value React tracks so the UI updates, such as the search text. |
| Hook | A function connecting React to state, effects, or a reusable controller. |
| Context | Shared values made available to descendants, used for cart/wishlist access. |
| Controlled input | An input whose value and changes are managed by React state. |
| Route Handler | A server function exported for an HTTP method in route.ts. |
| Promise / async / await | A representation of work that completes later, used for network and file operations. |
| Serialization | Turning structured values into a transport/storage form such as JSON. |
| Hydration | React attaching client behavior to server-rendered UI; stable server snapshots help browser stores avoid mismatches. |
| Primary / foreign key | A row’s unique identifier / a reference to another table’s identifier. |
| Constraint | A database rule rejecting invalid values or relationships. |
| RLS | Database rules deciding which rows a caller may access. |
| Optimistic concurrency | Sending the version read earlier and refusing an update if the row changed. |
| Transaction | Database work that commits or rolls back together; external Storage uploads are not inside it. |
| Idempotency | Making a retry avoid creating a second effect; the product create key supports this. |
| Soft delete / retirement | A lifecycle status change preserving the row instead of permanently deleting it. |
| Mock | A controlled substitute for a real service, useful for isolated tests but not proof of live integration. |

## Final revision checklist

- Can I trace one click from a component to its controller, API, Supabase operation, and UI response?
- Can I name which features are real database-backed, localStorage-backed, or in-memory?
- Can I explain 401, 403, 409, 413 and 503 using my actual branches?
- Can I explain the 4 MiB total request cap versus the private bucket’s 5 MiB limit?
- Can I explain why Make primary preserves retained paths, but image metadata IDs may change?
- Can I explain why retirement preserves rows and removes products from active catalog reads?
- Can I distinguish unit/mocked/browser/live-read-only evidence from unverified live writes?
- Can I point to the exact source instead of describing a generic implementation?

The strongest oral answer starts with what this code actually does, gives one concrete source reference, and states any boundary honestly.
