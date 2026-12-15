# Authentication, API Keys & Production Setup Guide (`nitikorn-blogs`)

> **Demo Mode Ready:** โปรเจกต์นี้รันได้ **100% บนเครื่อง (Local / Demo Mode)** ทันทีโดย **ไม่ต้องใส่ API Key ใดๆ** ระบบ Stripe Checkout, HTTP 402 (`x402`) Micro-payments, Remote MCP Server, OpenAlex Citations, และ Analytics Funnel มีโหมด Sandbox จำลองการทำงานครบทุกเส้นทาง

เมื่อคุณพร้อมเปิดรับเงินจริง (**USD, SGD, Apple Pay, Singapore PayNow, Base USDC**) และเชื่อมฐานข้อมูลจริง ให้ตั้งค่าตามรายการด้านล่างในไฟล์ `.env.local` (คัดลอกจาก `.env.example`):

---

## 1. Human Payments & Research Patronage — Stripe (แนะนำอันดับ 1 สำหรับ US & Singapore)
รองรับบัตรเครดิต/เดบิตทั่วโลก, **Apple Pay / Google Pay** (จ่ายใน 5 วินาที), **PayNow** (สแกน QR จ่ายเป็น SGD สำหรับผู้อ่านในสิงคโปร์), และ Subscription รายเดือน/รายปี

- **สิ่งที่ต้องสมัคร/ยืนยันตัวตน (KYC):**
  1. บัญชี **Stripe** ([dashboard.stripe.com](https://dashboard.stripe.com)) — เปิดใช้งานนิติบุคคลหรือบุคคลธรรมดา (หากต้องการเปิด **PayNow SGD** แนะนำจดทะเบียนในสิงคโปร์ผ่าน Stripe SG หรือเปิด Multi-currency settlement)
  2. สร้าง Products & Prices ใน Stripe Dashboard สำหรับ:
     - `Pro Insight Monthly` (`$29/mo`)
     - `Pro Insight Annual` (`$290/yr`)
     - `Institutional / VC Team` (`$149/mo`)
  3. ตั้งค่า Webhook Endpoint ชี้มาที่ `https://yourdomain.com/api/webhooks/stripe` (เลือก Event: `checkout.session.completed`, `customer.subscription.deleted`, `invoice.paid`)
- **Env Variables ที่ต้องใส่:**
  - `STRIPE_SECRET_KEY` (`sk_live_...` หรือ `sk_test_...`)
  - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (`pk_live_...` หรือ `pk_test_...`)
  - `STRIPE_WEBHOOK_SECRET` (`whsec_...`)
  - `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_ANNUAL`, `STRIPE_PRICE_INSTITUTIONAL`

---

## 2. AI Agent Micropayments — HTTP 402 / `x402` (Base Mainnet USDC)
สำหรับให้ AI Agents ซื้อบทความและ Raw Dataset อัตโนมัติแบบ Pay-per-Request (`$0.10 – $0.50 USDC`)

- **สิ่งที่ต้องเตรียม (ไม่ต้องมี KYC ยุ่งยาก — Self-Custody หรือ Multisig):**
  1. **EVM Receiving Wallet Address** บนเครือข่าย **Base (`eip155:8453`)** (แนะนำใช้ Safe Multisig หรือ Coinbase Smart Wallet)
  2. **x402 Facilitator หรือ Edge Gateway:**
     - ใช้ Public Facilitator (`https://x402.org/facilitator`) หรือเปิด **Cloudflare Monetization Gateway** หน้าโดเมนของคุณเพื่อจัดการ settlement อัตโนมัติ
  3. ปรับ `X402_DEMO_MODE=false` เมื่อขึ้น Production เพื่อให้ระบบบังคับตรวจลายเซ็นบน Facilitator จริงแทน Sandbox
- **Env Variables ที่ต้องใส่:**
  - `X402_PAY_TO_ADDRESS` (`0x...`)
  - `X402_NETWORK=eip155:8453`
  - `X402_FACILITATOR_URL=https://x402.org/facilitator`
  - `X402_DEMO_MODE=false`
  - `PRO_API_KEY` (คีย์ลับสำหรับทีมงานหรือ Institutional Client ใช้แนบ `Authorization: Bearer <key>`)

---

## 3. Database, Auth & Persistent Replay Guard — Supabase (Postgres)
ในโหมด Local ระบบเก็บ Nonce กัน Replay (HTTP 402) และ Analytics Funnel ไว้ใน Memory — เมื่อขึ้น Production ควรย้ายลง Database ถาวรเพื่อรองรับ Serverless/Multi-instance

- **สิ่งที่ต้องสมัคร:**
  1. โปรเจกต์ **Supabase** ([supabase.com](https://supabase.com)) — ฟรีสำหรับเริ่มต้น
  2. สร้างตาราง `memberships`, `x402_nonces` (Unique index บน `nonce` + `expires_at`), `patron_grants`, และ `analytics_events`
  3. เปิด Supabase Auth (Magic Link / Google / GitHub Sign-in) สำหรับสมาชิก Pro Insight
- **Env Variables ที่ต้องใส่:**
  - `SUPABASE_URL`
  - `SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`

---

## 4. Scientific Literature Verification — OpenAlex API (ไม่บังคับ)
สคริปต์ `npm run enrich:citations` ใช้ OpenAlex API เพื่อดึงยอด Citation จริงและตรวจสอบ DOI

- **สถานะ:** ใช้งานได้ **ฟรีแบบไม่ต้องใช้ Key** (แชร์โควตา IP ละ `$0.10/วัน`)
- **หากต้องการโควตาสูงขึ้น (`$1/วัน` ฟรี):** สมัครบัญชีที่ [openalex.org](https://openalex.org) → Account Settings → คัดลอก API Key มาใส่ใน `OPENALEX_API_KEY`

---

## 5. SEO, AEO & Growth Telemetry (ไม่บังคับ)
- **Google Search Console & Bing Webmaster Tools:** ยืนยันโดเมนแล้วส่ง `https://yourdomain.com/sitemap.xml`
- **PostHog (Optional):** สมัคร [posthog.com](https://posthog.com) แล้วใส่ `NEXT_PUBLIC_POSTHOG_KEY` หากต้องการ Funnel Dashboard เพิ่มเติมจาก `/api/analytics` ในตัวเว็บ
