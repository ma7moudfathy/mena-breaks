<div dir="rtl">

# فاصل

<img src="app/images/icon.svg" width="96" alt="أيقونة فاصل">

تطبيق مجاني يذكّرك بأخذ استراحة وأنت تعمل على الكمبيوتر، ويراعي أوقات الصلاة. مبني على [Stretchly](https://github.com/hovancik/stretchly). «فاصل» اسم مؤقت.

## ماذا يفعل

- استراحة قصيرة كل 20 دقيقة، وطويلة كل ساعة، ويمكنك تغيير المواعيد.
- الاستراحة التي تقع قبل الصلاة بربع ساعة تنتظر، وتجتمع مع وقت الصلاة.
- وضع رمضان: تشغّله بنفسك، فتخلو الاقتراحات من ذكر الأكل والشرب من الفجر إلى المغرب.
- أيام عمل وساعات تناسب بلدك، إن أردت الاستراحات أثناء العمل فقط.
- واجهة عربية أو إنجليزية.

## الخصوصية

لا حساب ولا تتبّع. إعداداتك ومدينتك تبقى على جهازك. الاتصال الوحيد بالإنترنت هو البحث عن تحديث في مستودع التطبيق على GitHub، ويمكنك إيقافه من «الإعدادات» ثم «عن التطبيق».

## التثبيت على ماك (macOS 15 أو أحدث)

التطبيق غير موثّق لدى Apple، لذلك يمنعه النظام في المرة الأولى.

1. نزّل ملف `dmg` من [صفحة الإصدارات](https://github.com/ma7moudfathy/mena-breaks/releases): ملف `arm64` لأجهزة Apple Silicon، والآخر لأجهزة Intel.
2. افتح الملف واسحب `Fasil` إلى مجلد التطبيقات (Applications).
3. افتح التطبيق. ستظهر رسالة بأن النظام لم يستطع التحقق منه. اضغط «تم» (Done)، ولا تنقله إلى المهملات.
4. افتح «إعدادات النظام» (System Settings)، ثم «الخصوصية والأمن» (Privacy & Security).
5. انزل إلى قسم «الأمن» (Security)، واضغط «فتح على أي حال» (Open Anyway) بجانب `Fasil`.
6. أدخل كلمة مرور جهازك، ثم أكّد الفتح.

تحتاج هذه الخطوات مرة واحدة. تظهر أيقونة التطبيق في شريط القوائم أعلى الشاشة.

## قيود معروفة

- أوقات الصلاة تقريبية لتنظيم الاستراحات، ولا يُعتمد عليها في الأذان أو الصيام.
- لم نتأكد من الجدول الرسمي لكل بلد. يمكنك تعديل الفرق بالدقائق.
- لا يعرف التطبيق بداية رمضان، فشغّل وضع رمضان بنفسك.
- التجربة الأساسية على ماك. نسختا ويندوز ولينكس لم تُختبرا بعد.
- التحديث يدوي: يخبرك التطبيق بوجود إصدار جديد، وتنزّله بنفسك.

## الشكر والرخصة

من [محمود فتحي](https://mahmoudfathy.net). مبني على Stretchly من [Jan Hovancik](https://hovancik.net)، برخصة [BSD-2-Clause](LICENSE). حساب أوقات الصلاة من [adhan](https://github.com/batoulapps/adhan-js)، ومواقع المدن من [GeoNames](https://www.geonames.org). التفاصيل في [THIRD_PARTY.md](THIRD_PARTY.md).

</div>

---

# Fasil (working name)

A free break reminder for people who work at a computer, planned around prayer times. Built on [Stretchly](https://github.com/hovancik/stretchly).

**What it does:** a short break every 20 minutes and a long one every hour; a break due in the 15 minutes before a prayer waits and joins it; a Ramadan mode you switch on yourself; local work weeks and hours; Arabic and English.

**Privacy:** no account, no analytics. Settings and city stay on your computer. The only network request is an optional update check against this repository.

**Install on macOS 15 or later:** the app is not notarised by Apple.

1. Download the `dmg` from [Releases](https://github.com/ma7moudfathy/mena-breaks/releases) (`arm64` for Apple Silicon, the other one for Intel).
2. Drag `Fasil` to Applications.
3. Open it. When macOS says it cannot verify the app, click **Done** (not Move to Trash).
4. Open **System Settings**, then **Privacy & Security**.
5. Under **Security**, click **Open Anyway** next to Fasil.
6. Enter your password and confirm.

**Known limits:** prayer times are approximate and not for the call to prayer or fasting; official timetables are not checked for every country; Ramadan mode is manual; Windows and Linux builds are untested; updates are downloaded by hand.

**Development:** `npm install`, `npm start`, `npm test`, `npm run lint`, `npm run dist`. Icons: `npx electron graphics/make-icons.cjs`.

**Credit and licence:** by [Mahmoud Fathy](https://mahmoudfathy.net). Based on Stretchly by [Jan Hovancik](https://hovancik.net), [BSD-2-Clause](LICENSE). See [THIRD_PARTY.md](THIRD_PARTY.md).
