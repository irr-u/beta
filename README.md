# Luau Obfuscator API

API عام لتشفير/حماية سكربتات Luau (Roblox) — Lexer + Parser + Obfuscator (rename/string encode/control-flow scramble) + VM (stack أو register)، جاهز للنشر على **Vercel** كـ Serverless Functions.

## البنية

تمت إعادة هيكلة السيرفر (كان Express واحد) إلى دوال مستقلة تحت `api/` لأن Vercel تشغّل كل ملف بداخل `api/` كـ Serverless Function منفصلة:

```
api/
  obfuscate.ts   → POST /api/obfuscate
  validate.ts    → POST /api/validate
  health.ts      → GET  /api/health
lib/
  pipeline.ts    → منطق التشفير المشترك (مأخوذ من server.ts القديم)
  cors.ts        → CORS مفتوح لأي دومين (frontend خارجي مثل ZEOX)
ast/ lexer/ parser/ obfuscator/ compiler/ vm/   → المحرك الأساسي (لم يتم تعديله)
```

`server.ts` (Express) تم حذفه لأنه غير مطلوب على Vercel — كل route أصبح function مستقل. لو تحتاج تشغيله محلياً بدون Vercel CLI ممكن أضيفه لك مرة ثانية.

## النشر على Vercel

1. فك الضغط وارفع المجلد على GitHub (أو أي Git provider)، أو استخدم Vercel CLI مباشرة:
   ```bash
   npm i -g vercel
   cd luau-obfuscator-api
   vercel
   ```
2. Vercel يكتشف مجلد `api/` تلقائياً — ما تحتاج إعداد Framework Preset، اختر "Other".
3. بعد النشر بتصير عندك:
   - `https://<project>.vercel.app/api/obfuscate`
   - `https://<project>.vercel.app/api/validate`
   - `https://<project>.vercel.app/api/health`

## استخدام API

### `POST /api/obfuscate`

```json
{
  "code": "local x = 1\nprint(x)",
  "options": {
    "noRename": false,
    "noPreserve": false,
    "encodeStrings": true,
    "scramble": true,
    "oneLine": true,
    "vmType": "register",
    "vmLevel": "max"
  }
}
```

- `vmType`: `"none" | "stack" | "register"`
- `vmLevel`: `"debug" | "normal" | "max"`

الرد:
```json
{ "output": "-- الكود المشفّر" }
```

### `POST /api/validate`

```json
{ "code": "local x = 1" }
```

يرجع نفس شكل `ValidationResult` (valid/errors/stats) الموجود بالمشروع الأصلي.

### `GET /api/health`

فحص سريع إن الـ API شغال.

## ملاحظات

- CORS مفتوح (`*`) حالياً حتى تقدر تستدعيه من أي frontend. لو تبي تقفله على دومين ZEOX/Clyde فقط قلي وأعدل `lib/cors.ts`.
- في حد أقصى 500,000 حرف لكل طلب لتفادي timeout على خطة Vercel المجانية (10-60 ثانية حسب الخطة). عدّلت `maxDuration` في `vercel.json` إلى 30 ثانية — إذا محتاج أكثر، هذا يتطلب خطة Pro.
- ما فيه أي dependency خارجي غير `@vercel/node` و`typescript` (dev فقط) — كل شي داخلي (lexer/parser/obfuscator/vm) بدون مكتبات NPM.
