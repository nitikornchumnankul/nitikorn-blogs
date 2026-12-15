# Publishing Workflow: Drop-In Markdown & PDF/LaTeX Paper Importer (`nitikorn-blogs`)

คุณสามารถเพิ่มบทความวิจัยใหม่ขึ้นเว็บได้ 2 วิธีหลัก โดยไม่ต้องแก้ไขโค้ด TypeScript หรือหน้าเว็บเลย:

---

## วิธีที่ 1: โยนไฟล์ Markdown ลง `content/monographs/*.md` (แนะนำสำหรับงานเขียนประจำ)

1. คัดลอกไฟล์แม่แบบ [content/monographs/_TEMPLATE.md](file:///d:/nitikorn/nitikorn-blogs/content/monographs/_TEMPLATE.md) หรือสร้างไฟล์ใหม่อัตโนมัติด้วยคำสั่ง:
   ```bash
   npm run new:monograph -- "Hybrid QAOA for Energy Grids" --tier=PRO --category="QUANTUM OPTIMIZATION" --price=0.18
   ```
2. เปิดไฟล์ `content/monographs/<slug>.md` ใน VS Code หรือ Obsidian แล้วเขียนบทความ:
   - ใช้หัวข้อ `## ชื่อหัวข้อ` เพื่อแบ่งเป็นแต่ละ Section ในหน้าอ่านแบบ Distill/Tufte
   - ใส่ `<!-- PRO_GATE -->` ตรงตำแหน่งที่ต้องการให้เริ่มล็อกเป็นเนื้อหา **Pro Insight** (แนะนำที่ ~40–45% ของบทความ)
   - ใช้ ```` ```python:filename.py ```` สำหรับแนบโค้ดที่เชื่อมกับหัวข้อนั้นอัตโนมัติ
   - ใช้ `> [!NOTE] หัวข้อ` สำหรับกล่อง Callout
   - ใช้ `<!-- WIDGET:inference-simulator -->` หรือ `<!-- WIDGET:x402-anatomy -->` ถ้าต้องการฝัง Interactive Widget
3. เมื่อบันทึกไฟล์ (หรือ `git push`) เว็บจะอัปเดตทั้ง:
   - หน้าแรก (`/`) และหน้าอ่านบทความ (`/monographs/<slug>`)
   - ภาพแชร์โซเชียล (`/api/og`), `/sitemap.xml`, `/feed.xml`
   - `/llms.txt`, `/llms-full.txt`, `/.well-known/agent-pricing.json`, ประตูเก็บเงิน `HTTP 402` (`/api/v1/monographs/<slug>`), และ `/api/mcp` ให้อัตโนมัติทั้งหมด

---

## วิธีที่ 2: โยน Paper วิจัย (`.pdf` หรือ `.tex` LaTeX) เข้ามาแปลงอัตโนมัติ

1. วางไฟล์ Paper ลงในโฟลเดอร์ `drafts/` (เช่น `drafts/smart-grid-qaoa.pdf` หรือ `drafts/paper.tex`)
2. รันสคริปต์แปลงไฟล์:
   ```bash
   npm run import:paper -- drafts/smart-grid-qaoa.pdf --tier=PRO --category="QUANTUM OPTIMIZATION" --price=0.18
   ```
   *(เพิ่ม `--dry-run` เพื่อดูตัวอย่างก่อนเขียนไฟล์จริง)*
3. สคริปต์จะสกัด Title, Abstract, Sections, สมการ, และ `arXiv:` / `DOI` ที่มีอยู่ใน Paper พร้อมใส่ `<!-- PRO_GATE -->` และสร้างไฟล์ลง `content/monographs/<slug>.md` ให้ทันที
4. (แนะนำ) รัน `npm run enrich:citations` เพื่อตรวจสอบ DOI กับ OpenAlex API และรัน `npm run test:all` เพื่อตรวจรับก่อนขึ้น Production

---

## รูปโปรไฟล์ผู้เขียน (Author Portrait)
รูปโปรไฟล์ทางการถูกเก็บไว้ที่ `public/images/nitikorn-chumnankul.jpg` และตั้งค่าผ่าน `AUTHOR_PROFILE.avatarUrl` ใน `src/data/profile-and-channel.ts`
