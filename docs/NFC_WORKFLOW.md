# NFC & QR Card Provisioning Workflow — NexTap

This guide explains how to program physical NFC cards, stands, and QR codes for **NexTap** digital business cards using standard external mobile apps.

---

## Why URLs Never Need Rewriting

Every physical NFC tag and printed QR code stores **only** the permanent public URL of the business:

```text
https://yourbrand.com/<slug>
```

(Or, if you want to attribute taps and scans accurately in analytics, use `?src=nfc` on NFC chips and `?src=qr` on printed QR codes—check your deployed app's event tracking query param convention before printing batches.)

Because all business details live in Supabase and render dynamically at `/{slug}`:

- Updating a **phone number, WhatsApp, menu, website, or Google Reviews link** takes effect immediately on the next tap.
- Updating **colors, logo, cover image, font, or template** requires zero card changes.
- Pausing a card (e.g., expired subscription or lost card) is a single toggle (`is_active = false`) in `/admin`.
- **Never write** raw vCards, phone numbers, or third-party links directly onto the NFC chip—always point to your controlled primary domain URL.

---

## Recommended NFC Hardware

- **Chips:** `NTAG213` (144 bytes usable — ideal for short URLs), `NTAG215` (504 bytes), or `NTAG216` (888 bytes).
- **Short URL check:** A typical NexTap URL like `https://yourbrand.com/maison-cafe` is ~35 characters, fitting easily on `NTAG213`.
- **Metal surfaces:** Standard stickers fail on metal tables/doors. Use **anti-metal (on-metal / ferrite-backed)** NFC tags for metallic counters or signage.
- **Form factors:** PVC business cards, epoxy table stands, acrylic Google Review plaques, or counter stickers.

---

## External NFC Writing Apps

You do not need custom hardware or desktop encoders. Use either free mobile app:

1. **NFC Tools** (by Wakdev — iOS App Store & Google Play)
2. **NXP TagWriter** (by NXP Semiconductors — iOS App Store & Google Play)

---

## Step-by-Step Provisioning Workflow

### Step 1: Create the Business & Copy the URL in `/admin`

1. Sign in to `/admin` as `super_admin`.
2. Create the business profile, upload logo/cover imagery, configure links, and verify the slug (e.g., `bella-salon`).
3. Ensure the business status is **Active** (`is_active = true`).
4. Confirm the card record exists in `business_cards` (initially `nfc_status = 'ready'`).
5. Copy the exact canonical `public_url`: e.g. `https://yourbrand.com/bella-salon`.
6. Open the URL on a mobile browser first to verify branding, buttons, and HTTPS.

### Step 2: Write the URL Using NFC Tools

1. Open **NFC Tools**.
2. Go to **Write → Add a record → URL / URI**.
3. Select the **`https://`** prefix (do **not** type `https://` twice!).
4. Paste the domain and path: `yourbrand.com/bella-salon`.
5. Tap **OK**.
6. Tap **Write / [X] Bytes**.
7. Hold the back of your phone steady against the blank NFC card/tag until you see **Write complete**.

### Alternative: Write Using NXP TagWriter

1. Open **NXP TagWriter**.
2. Tap **Write tags → New dataset → Link**.
3. Choose URI type **`https://`** and enter `yourbrand.com/bella-salon`.
4. Tap **Save & Write**.
5. Hold the phone flat on the tag until confirmation appears.

### Step 3: Test Before Locking (Mandatory)

**Always test on real devices before locking any tag.**

- Test on **at least one iPhone** (iOS) and **one Android phone** with screen unlocked.
- Confirm the banner/link opens the exact business page over HTTPS.
- Confirm there is no double protocol (`https://https://...`) or typo in the slug.
- Test key buttons (WhatsApp, Google Reviews, Instagram, Google Maps).
- Confirm the scan/tap appears in `/admin` analytics (when enabled).

### Step 4: Update Card Status in `/admin`

- After writing and verifying: update `nfc_status` from `ready` → **`programmed`**.
- After delivering/deploying the card to the business: update `nfc_status` → **`active`**.
- If a card is lost or retired: update `nfc_status` → **`disabled`** (and toggle `is_active = false` if the entire page should be paused).

---

## Card Locking Best Practices

Locking prevents strangers or customers with NFC writer apps from overwriting your client's business card with malicious links or spam.

| Method | Pros | Cons | Recommended For |
| :--- | :--- | :--- | :--- |
| **Permanent Read-Only Lock** | Cannot be overwritten by anyone, ever; universally supported | **Irreversible** — a typo ruins the tag | Delivered client table stands, counter plaques, permanent PVC cards |
| **Password Protection** (in NFC Tools) | You can unlock & reuse the tag later if a client leaves | Slightly more complex; password must be tracked; minor app quirks | Reusable sample/demo cards, rental stands, testing batches |
| **Unlocked** | Easily reprogrammed | Anyone with NFC Tools can overwrite it | Internal desk testing only — **do not ship unlocked** |

**Rule of thumb:**
- For **shipped customer hardware**, verify on iOS + Android, then apply **Lock tag** (permanent read-only) in NFC Tools (**Other → Lock tag**).
- For **sales demo kits**, use **Set password** instead so you can rotate demos freely.

> **Warning:** Double-check the URL *three times* before permanently locking. Once locked, neither you nor the manufacturer can rewrite the tag.

---

## iOS & Android Tap Behavior

### iPhone (iOS)
- **iPhone XS / XR and newer:** Background NFC reading works automatically whenever the screen is awake/unlocked—no app required.
- **Antenna position:** Top back edge of the iPhone (near the rear camera bar).
- **Result:** A notification banner drops down; tapping it opens Safari (or default browser) directly to `https://yourbrand.com/<slug>`.
- **Note:** Older iPhones (iPhone 7/8/X) require an NFC reader control or app, and iPhones do not read NFC while the screen is locked or the camera/Apple Pay is active.

### Android
- **NFC enabled:** Works automatically on unlocked screens—no app required.
- **Antenna position:** Usually the center-back or upper-middle back of the device (varies by manufacturer).
- **Note:** If a customer's Android has NFC turned off in Quick Settings, they will not get a prompt—that's where the **QR fallback** is essential.

---

## QR Code Fallback Rules

Every physical card, plaque, or table tent should include a **printed QR code** alongside the NFC icon:

1. **Why:** Covers older phones, Android devices with NFC disabled, cases blocking the antenna, and users unfamiliar with tap-to-scan.
2. **Minimum size:**
   - Business cards: at least **2.0 × 2.0 cm** (0.8 × 0.8 in)
   - Table stands / signage: at least **3.5 × 3.5 cm** (1.4 × 1.4 in)
   - Shop windows / distant signs: larger based on ~10:1 distance-to-size ratio
3. **Quiet zone:** Keep a blank margin (at least 4 modules wide) around all four sides of the QR code.
4. **Contrast:** Dark foreground on a light, matte background. Avoid glossy overlays that reflect café/salon lighting or inverted low-contrast color combos.
5. **Format:** Export SVG for print/engraving (infinitely sharp) or high-resolution PNG from `/admin`.
6. **Test the proof:** Scan a test printout from both iOS Camera and Android Camera/Google Lens *before* bulk printing.

---

## Quick Troubleshooting

| Issue | Likely Cause | Fix |
| :--- | :--- | :--- |
| Tag won't write in NFC Tools | Tag already permanently locked, or wrong chip type | Use a fresh writable `NTAG213`/`NTAG215`/`NTAG216` tag |
| Phone doesn't react when tapping | Screen locked, NFC off (Android), thick metal case, or metal table | Unlock screen, enable NFC, remove metal case, use anti-metal sticker |
| Browser shows 404 | Typo in slug, or slug is reserved | Verify exact slug in `/admin` and retest URL in browser |
| Browser shows "Unavailable" | Business has `is_active = false` | Re-enable the business in `/admin` |
| Works on Android but not iPhone | Invalid NDEF record or double `https://` prefix | Rewrite as a proper URI record using the `https://` prefix dropdown |
| QR scans slowly or fails | Too small, glare, missing quiet zone, or low contrast | Increase size, use matte finish, restore white margin and high contrast |
