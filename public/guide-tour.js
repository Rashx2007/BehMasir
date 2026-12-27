// راهنمای گام‌به‌گام هر بخش: صفحه را کدر می‌کند، بخش هدف را برجسته می‌کند و توضیح آن را نشان می‌دهد.
// محتوای هر بخش بر اساس بخش‌های در دسترس کاربر و مجوزهای حساب او انتخاب می‌شود.
(function () {
  const FA = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  const faNum = (n) => String(n).replace(/\d/g, (d) => FA[Number(d)]);
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let state = null;
  let seq = 0;

  function isVisible(el) {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el);
    return cs.display !== "none" && cs.visibility !== "hidden" && Number(cs.opacity) !== 0;
  }

  function defaultCtx() {
    const ctx = {
      user: typeof currentUser !== "undefined" ? currentUser : null,
      can: (p) => (typeof canAccess === "function" ? canAccess(p) : false),
      workflowEnabled: typeof serverWorkflowEnabled !== "undefined" && !!serverWorkflowEnabled,
      workflow: null,
    };
    try {
      ctx.workflow = typeof workflowData !== "undefined" ? workflowData : null;
    } catch {
      ctx.workflow = null;
    }
    return ctx;
  }

  function resolve(step, ctx) {
    try {
      const el = typeof step.el === "function" ? step.el(ctx) : document.querySelector(step.el);
      return el && isVisible(el) ? el : null;
    } catch {
      return null;
    }
  }

  // ─── متن راهنمای هر بخش ───
  function buildSteps(tab, ctx) {
    const user = ctx.user || {};
    const role = user.role;
    const workflowOn = !!ctx.workflowEnabled;
    const nav = {
      el: ".header-nav .tab-btn.active",
      title: "در این بخش هستید",
      text: "از منوی بالا هر زمان می‌توانید بین بخش‌های سامانه جابه‌جا شوید. فقط بخش‌هایی که برای حساب شما فعال است در این منو دیده می‌شود.",
    };
    const help = {
      el: "#helpButton",
      title: "راهنما همیشه در دسترس است",
      text: "هر زمان دکمهٔ «راهنما» را بزنید، همین راهنما دوباره از ابتدا نمایش داده می‌شود.",
    };
    const steps = tab === "workflow-settings" ? [] : [nav];
    const roleLabel = user.roleTitle || "";

    if (tab === "dashboard") {
      steps.push(
        {
          el: "#tab-dashboard .dashboard-intro",
          title: "داشبورد ناوگان",
          text: "در این صفحه نمای کلی وضعیت خودروها و درخواست‌ها را یک‌جا می‌بینید. برای شروع کار، آمار و وضعیت خودروها را بررسی کنید.",
        },
        {
          el: "#tab-dashboard .dash-sidebar",
          title: "وضعیت خودروها",
          text: "فهرست کوتاه خودروها و وضعیت هر خودرو اینجا آمده است. با دکمهٔ «مشاهده همه خودروها» به بخش خودروها می‌روید.",
        },
        {
          el: "#tab-dashboard .stats-bar",
          title: "آمار سریع",
          text: "تعداد خودروهای آماده، درخواست‌های امروز و موارد در انتظار پیگیری را یک‌جا نشان می‌دهد.",
        },
        {
          el: "#tab-dashboard .dash-boxes",
          title: "پیگیری روزانه",
          text: "کارت‌های این قسمت موارد مهم امروز را نشان می‌دهند تا سریع‌تر به آن‌ها رسیدگی کنید.",
        },
      );
    } else if (tab === "vehicles") {
      steps.push(
        {
          el: "#tab-vehicles .vehicles-toolbar",
          title: "مدیریت خودروها",
          text: "در این بخش خودروهای اداره و خودروهای قراردادی را می‌بینید. با دکمهٔ «افزودن خودرو جدید» می‌توانید خودروی تازه ثبت کنید.",
        },
        {
          el: "#vehiclesGrid",
          title: "کارت خودروها",
          text: "برای هر خودرو مشخصات و وضعیت آن آمده است. خودرویی که مأموریت باز دارد تا پایان مأموریت قابل ویرایش نیست.",
        },
      );
    } else if (tab === "requests") {
      if (role === "unit_manager") {
        steps.push({
          el: "#tab-requests .req-list-card",
          title: "درخواست‌های محدودهٔ شما",
          text: "در این بخش فقط درخواست‌های واحدهای مجاز خود را می‌بینید. ایجاد، تأیید، ویرایش یا تخصیص درخواست در این قسمت مجاز نیست.",
        });
      } else if (workflowOn) {
        steps.push({
          el: "#tab-requests .req-list-card",
          title: "مأموریت‌های ثبت‌شده",
          text:
            "درخواست جدید از بخش «گردش درخواست» ثبت و تأیید می‌شود. این بخش مأموریت‌های تخصیص‌یافته را نشان می‌دهد و اقدام‌های آن به مجوز حساب شما بستگی دارد." +
            (role === "requester" ? "\nشما فقط درخواست‌های خودتان را می‌بینید." : ""),
        });
      } else {
        steps.push(
          {
            el: "#tab-requests .form-card",
            title: "ثبت درخواست جدید",
            text: "مبدأ، مقصد، واحد، خودرو و زمان تحویل را وارد کنید و سپس دکمهٔ «بررسی و پیشنهاد مسیر» را بزنید.",
          },
          {
            el: "#tab-requests .req-list-card",
            title: "درخواست‌های امروز و پیش‌رو",
            text:
              role === "requester"
                ? "درخواست‌های خودتان را اینجا پیگیری می‌کنید. برای هر درخواست، وضعیت و خودروی پیشنهادی نمایش داده می‌شود."
                : "درخواست‌های امروز و روزهای بعد را اینجا پیگیری می‌کنید و در صورت داشتن مجوز، آن‌ها را مدیریت می‌کنید.",
          },
        );
      }
    } else if (tab === "centers") {
      steps.push(
        {
          el: "#tab-centers .vehicles-toolbar",
          title: "مراکز مبدأ و مقصد",
          text: "نام مراکز ثبت‌شده برای همهٔ کاربران در فهرست مبدأ و مقصد نمایش داده می‌شود.",
        },
        {
          el: "#tab-centers .centers-map-card",
          title: "انتخاب موقعیت روی نقشه",
          text: "برای ثبت موقعیت یک مرکز، روی نقشه نقطه‌ای را انتخاب کنید.",
        },
        {
          el: "#tab-centers .centers-side .form-card",
          title: "ثبت مرکز جدید",
          text: "نام مرکز را وارد کنید و دکمهٔ «ثبت مرکز» را بزنید. اگر نقشه در دسترس نبود، ثبت مرکز فقط با نام هم ممکن است.",
        },
        {
          el: "#tab-centers .centers-side .req-list-card",
          title: "مراکز ثبت‌شده",
          text: "فهرست مراکز ثبت‌شده اینجا آمده است. مرکزی که مأموریت فعال دارد قابل حذف نیست.",
        },
      );
    } else if (tab === "history") {
      steps.push(
        {
          el: "#tab-history .req-list-head",
          title: "سوابق سفرها",
          text:
            role === "unit_manager"
              ? "سوابق درخواست‌های انجام‌شدهٔ واحدهای مجاز شما، شامل زیرواحدها، اینجا دیده می‌شود. امکان تغییر یا حذف سوابق وجود ندارد."
              : role === "requester"
                ? "سوابق درخواست‌های خودتان را اینجا می‌بینید."
                : "سوابق سفرهای انجام‌شده را اینجا می‌بینید. از فهرست بالا می‌توانید آن‌ها را بر اساس وضعیت فیلتر کنید.",
        },
        {
          el: "#tab-history .req-table",
          title: "فهرست سوابق",
          text: "برای هر سفر، تاریخ، مسیر، زمان، خودرو و وضعیت آمده است.",
        },
      );
    } else if (tab === "units") {
      steps.push(
        {
          el: "#unitsPanel .section-heading",
          title: "واحدهای سازمانی",
          text: "ساختار واحدهای سازمانی را اینجا مدیریت می‌کنید. هر واحد می‌تواند مستقل یا زیرمجموعهٔ واحد دیگر باشد.",
        },
        {
          el: "#unitsPanel .unit-create-form",
          title: "افزودن واحد جدید",
          text: "نام واحد و در صورت نیاز واحد بالادست را انتخاب کنید و دکمهٔ «افزودن واحد» را بزنید.",
        },
        {
          el: "#unitsPanel .unit-tree-list",
          title: "فهرست واحدها",
          text: "از هر ردیف می‌توانید نام یا واحد بالادست را تغییر دهید. واحدی که زیرواحد فعال دارد یا مأموریتی برای آن ثبت شده، حذف نمی‌شود.",
        },
      );
    } else if (tab === "users") {
      steps.push(
        {
          el: "#usersPanel .section-heading",
          title: "کاربران سامانه",
          text: "برای هر کاربر نقش تعیین کنید و حساب را فعال یا غیرفعال کنید. با دکمهٔ «افزودن کاربر» حساب تازه بسازید.",
        },
        {
          el: "#usersPanel .user-grid",
          title: "فهرست حساب‌ها",
          text: "با دکمهٔ «ویرایش و تغییر رمز» مشخصات هر حساب را تغییر می‌دهید. راننده فقط خودروهای تخصیص‌یافته به خود را می‌بیند.",
        },
      );
    } else if (tab === "missions") {
      steps.push(
        {
          el: "#missionsPanel .driver-heading",
          title: "درخواست‌های شما",
          text: "خودروها و پلاک‌های تخصیص‌یافته به شما اینجا آمده است.",
        },
        {
          el: "#missionsPanel .mission-switch",
          title: "دسته‌بندی درخواست‌ها",
          text: "درخواست‌های جاری، آینده و انجام‌شده را از این دکمه‌ها جدا ببینید.",
        },
        {
          el: "#missionsPanel .mission-list",
          title: "فهرست مأموریت‌ها",
          text: "برای شروع سفر دکمهٔ «شروع مأموریت» و پس از پایان سفر دکمهٔ «پایان مأموریت» را بزنید.",
        },
      );
    } else if (tab === "unit-overview") {
      steps.push(
        {
          el: "#unitOverviewPanel .section-heading",
          title: "گزارش واحد",
          text: "واحدهای مجاز شما در این قسمت آمده است. این بخش فقط برای مشاهده است.",
        },
        {
          el: "#unitOverviewPanel .management-card",
          title: "آمار درخواست‌های محدوده",
          text: "تعداد کل درخواست‌ها و وضعیت آن‌ها را به تفکیک وضعیت و واحد می‌بینید.",
        },
      );
    } else if (tab === "workflow") {
      const wf = ctx.workflow || {};
      const isAdmin = role === "admin" || !!wf.isSystemAdmin;
      steps.push(
        {
          el: '[data-tour="wf-intro"]',
          title: "گردش درخواست و تأییدها",
          text: "مسیر هر درخواست از ثبت تا پایان مأموریت در پنج مرحله انجام می‌شود. در این راهنما این مسیر را گام‌به‌گام می‌بینید.",
        },
        {
          el: '[data-tour="wf-overview"]',
          title: "پنج مرحله از راست به چپ",
          text: "ثبت ← تأیید مدیر واحد ← تأیید مسئول ناوگان ← تخصیص ← اجرا و پایان مأموریت.\nهمهٔ رنگ‌ها از رنگ اصلی سامانه است و شدت رنگ از مرحلهٔ ۱ به ۵ کمی بیشتر می‌شود.",
        },
        {
          el: '[data-tour="wf-rules"]',
          title: "دو قاعدهٔ مهم",
          text: "خود ثبت‌کننده و بهره‌بردار نمی‌توانند همان درخواست را تأیید کنند.\nتا پیش از تخصیص، برای درخواست خودرو یا ظرفیتی رزرو نمی‌شود.",
        },
        {
          el: '[data-tour="wf-toolbar"]',
          title: isAdmin ? "ابزارهای مدیریت گردش" : "دکمه‌های این بخش",
          text: isAdmin
            ? "از این قسمت درخواست جدید ثبت می‌کنید، مجوزها را تعریف می‌کنید و بخش‌های ناوگان را مدیریت می‌کنید. فقط دکمه‌هایی را می‌بینید که مجوز آن‌ها را دارید."
            : "دکمه‌هایی که در این قسمت می‌بینید به مجوز حساب شما بستگی دارد.",
        },
        {
          el: '[data-tour="wf-create"]',
          title: "ثبت درخواست جدید",
          text: "واحد، بهره‌بردار، مبدأ، مقصد، تاریخ و ساعت را وارد کنید و در «شرح نیاز جابه‌جایی» تعداد نفرات یا نوع و تعداد بسته‌ها را انتخاب کنید؛ توضیحات متنی اختیاری است. خودرو و راننده پس از تأییدها تعیین می‌شوند.",
        },
        { when: () => !!isAdmin && !!ctx.can("users.write"),
          el: '.header-nav .tab-btn[data-tab="users"]',
          title: "نقش کاربران را تعیین کنید",
          text: "نقش هر کاربر و خودروهای هر راننده در بخش «کاربران» تعیین می‌شود. مجوز ثبت، تأیید و تخصیص در همین بخش «گردش درخواست» تعریف می‌شود." },
        {
          el: '[data-tour="wf-sections"]',
          title: "فعال‌سازی و بخش‌های ناوگان",
          text: "ابتدا مجوزها را تعریف کنید؛ با تکمیل مجوزهای لازم، گردش تأیید خودکار فعال می‌شود. پس از فعال‌سازی، ثبت مستقیم بدون تأیید بسته می‌شود.\nدر پنجرهٔ آن، دکمهٔ «راهنمای این بخش» راهنمای گام‌به‌گام را نمایش می‌دهد.",
        },
        {
          el: '[data-tour="wf-grant-btn"]',
          title: "تعریف مجوز و تأییدکننده",
          text: "برای هر شخص و واحد مشخص کنید چه کاری مجاز است: ثبت درخواست، تأیید مدیر واحد، تأیید مسئول ناوگان، تخصیص و تنظیم بخش‌ها.\nعنوان شغلی به‌تنهایی مجوز ایجاد نمی‌کند.",
        },
        {
          el: '[data-tour="wf-request"]',
          title: "کارت هر پرونده",
          text: "مشخصات درخواست، ثبت‌کننده، بهره‌بردار، تعداد نفرات یا بسته‌ها و توضیحات در کارت هر پرونده آمده است.",
        },
        {
          el: '[data-tour="wf-progress"]',
          title: "مرحلهٔ فعلی پرونده",
          text: "مرحلهٔ فعلی با رنگ کامل و برجسته دیده می‌شود، مرحله‌های طی‌شده ته‌رنگ ملایم دارند و مرحله‌های بعدی خیلی کم‌رنگ‌اند.\nزیر آن نوشته می‌شود پرونده الان در کارتابل چه کسی است تا بدانید برای پیگیری، به چه کسی مراجعه کنید. نام کاربری آن شخص هم همراه سمت او آمده است. اگر پرونده برای اصلاح بازگردانده شود، مرحلهٔ ثبت دوباره برجسته می‌شود.",
        },
        {
          el: '[data-tour="wf-request-actions"]',
          title: "اقدام‌های مجاز",
          text: "دکمه‌های هر پرونده بر اساس وضعیت آن و مجوز شما نمایش داده می‌شود؛ مانند تأیید مدیر واحد، تأیید مسئول ناوگان، بازگرداندن برای اصلاح، رد نهایی یا تخصیص خودرو و راننده.",
        },
        {
          el: '[data-tour="wf-list"]',
          onlyWhenNoRequest: true,
          title: "فهرست پرونده‌ها",
          text: "پرونده‌های محدودهٔ مجاز شما اینجا نمایش داده می‌شود. پس از ثبت اولین درخواست، کارت آن در همین فهرست دیده می‌شود.",
        },
        {
          el: '[data-tour="wf-grants"]',
          title: "مجوزهای ثبت‌شده",
          text: "فهرست مجوزهای تعریف‌شده و امکان ویرایش هر مجوز. عضویت در یک واحد به‌تنهایی مجوز تأیید یا مشاهدهٔ زیرواحدها نیست.",
        },
      );
      const hasRequest = !!(document.querySelector('[data-tour="wf-request"]'));
      for (const s of steps) {
        if (s.onlyWhenNoRequest) s.when = () => !hasRequest;
      }
    } else if (tab === "workflow-lifecycle") {
      const wf = ctx.workflow || {};
      const isAdmin = role === "admin" || !!wf.isSystemAdmin;
      const canApprove = isAdmin || !!ctx.can("workflow.unit_approve") || !!ctx.can("workflow.fleet_approve");
      const canDispatch = isAdmin || !!ctx.can("workflow.dispatch.org") || !!ctx.can("workflow.dispatch.contractor");
      const hasRequest = !!document.querySelector('[data-tour="wf-request"]');
      steps.push(
        {
          el: '[data-tour="wf-intro"]',
          title: "از ثبت تا پایان یک درخواست",
          text: "این راهنما مسیر کامل یک درخواست را نشان می‌دهد: از ثبت تا آخرین مرحله، در سه حالتِ تأیید کامل، بازگشت برای اصلاح و رد یا لغو.\nوضعیت فعلی هر پرونده و نام کسی که پرونده در کارتابل او است، روی کارت پرونده و در پیام هر مرحله دیده می‌شود.",
        },
        {
          el: '[data-tour="wf-overview"]',
          title: "پنج مرحلهٔ پرونده",
          text: "ثبت ← تأیید مدیر واحد ← تأیید مسئول ناوگان ← تخصیص خودرو و راننده ← اجرا و پایان مأموریت.\nمرحلهٔ فعلی هر پرونده با رنگ کامل برجسته می‌شود و مرحله‌های بعدی کم‌رنگ می‌مانند.",
        },
        {
          when: () => isAdmin,
          el: '[data-tour="wf-grant-btn"]',
          title: "تعریف مجوز و تأییدکننده",
          text: "پیش از ثبت اولین درخواست، از این دکمه مجوز ثبت درخواست، تأیید مدیر واحد، تأیید مسئول ناوگان و تخصیص را برای کاربران و واحدها تعریف کنید.\nبا تکمیل مجوزهای لازم، گردش درخواست خودکار فعال می‌شود.",
        },
        {
          when: () => isAdmin,
          el: '[data-tour="wf-sections"]',
          title: "فعال‌سازی و بخش‌های ناوگان",
          text: "در این پنجره بخش‌های خودروهای دولتی و پیمان‌کار را می‌بینید و در صورت نیاز فعال یا غیرفعال می‌کنید. این تنظیم مجوز «تنظیم بخش‌های ناوگان» (یا نقش مدیر سیستم) و ثبت دلیل تغییر را لازم دارد.",
        },
        {
          el: '[data-tour="wf-create"]',
          title: "گام ۱ — ثبت درخواست",
          text: "دکمهٔ «ثبت درخواست جدید» را بزنید. واحد، بهره‌بردار، مبدأ، مقصد، تاریخ و ساعت را وارد کنید و در «شرح نیاز جابه‌جایی» تعداد نفرات یا نوع و تعداد بسته‌ها را انتخاب کنید؛ توضیحات متنی اختیاری است و «ثبت و ارسال برای تأیید» را بزنید.\nپرونده ساخته می‌شود و برای تأیید مدیر واحد می‌رود؛ پیام تأیید می‌گوید برای پیگیری، به تأییدکنندهٔ واحد همراه با نام کاربری او مراجعه کنید.",
        },
        {
          el: '[data-tour="wf-progress"]',
          when: () => hasRequest,
          title: "مرحلهٔ فعلی روی کارت پرونده",
          text: "نوار پیشرفت هر پرونده مرحلهٔ فعلی را نشان می‌دهد و زیر آن نوشته می‌شود پرونده الان در کارتابل چه کسی است. با هر تأیید، مرحلهٔ بعدی برجسته می‌شود و پس از بازگشت برای اصلاح، مرحلهٔ ثبت دوباره برجسته می‌شود.",
        },
        {
          el: '[data-tour="wf-decision-reason"]',
          title: "دلیل بازگشت یا رد",
          text: "اگر پرونده برای اصلاح برگردد یا رد نهایی شود، دلیل ثبت‌شده اینجا روی کارت می‌ماند.",
        },
        {
          el: '[data-tour="wf-request-actions"]',
          when: () => hasRequest,
          title: "اقدام‌های هر مرحله",
          text:
            (canApprove || canDispatch
              ? "دکمه‌های هر پرونده به وضعیت آن و مجوز شما بستگی دارد: تأیید مدیر واحد، تأیید مسئول ناوگان، تخصیص خودرو و راننده، بازگرداندن برای اصلاح، رد نهایی، اصلاح و ارسال مجدد یا لغو درخواست."
              : "دکمه‌های هر پرونده به وضعیت آن و مجوز شما بستگی دارد؛ مانند «اصلاح و ارسال مجدد» پس از بازگشت برای اصلاح یا «لغو درخواست».") +
            "\nپس از هر اقدام، پیام بالای صفحه مرحلهٔ بعد و کاربری را که باید با او پیگیری کنید، همراه با سمت و نام کاربری او نشان می‌دهد. کارت پرونده هم وضعیت فعلی و نام و نام کاربری کسی که پرونده در کارتابل او است را نشان می‌دهد.",
        },
        {
          el: '[data-tour="wf-outcomes"]',
          title: "سه حالت پایان کار",
          text: "هر پرونده یکی از این سه مسیر را می‌رود: تأیید تا پایان، بازگشت برای اصلاح، یا رد و لغو.",
        },
        {
          el: '[data-tour="wf-overview"]',
          title: "راهنمای پیگیری در هر مرحله",
          text: "پس از ثبت درخواست: پیگیری با تأییدکنندهٔ واحد.\nپس از تأیید مدیر واحد: پیگیری با تأییدکنندهٔ ناوگان.\nپس از تأیید مسئول ناوگان: پیگیری با مسئول ناوگان، برای تخصیص خودرو و راننده.\nپس از تخصیص: شروع و پایان مأموریت توسط راننده.\nپیام هر مرحله، شمارهٔ پرونده، مسیر، تاریخ و ساعت را هم نشان می‌دهد.",
        },
        {
          el: '[data-tour="wf-outcome-approve"]',
          title: "حالت ۱ — تأیید تا پایان",
          text: "تأییدکنندهٔ واحد و سپس تأییدکنندهٔ ناوگان پرونده را تأیید می‌کنند. مدیر ناوگان بخش دولتی یا پیمان‌کار را انتخاب می‌کند و خودرو و راننده را تخصیص می‌دهد.\nپس از تخصیص، پرونده وارد مرحلهٔ اجرا می‌شود. راننده مأموریت را شروع و پایان می‌دهد و وضعیت «انجام‌شده» ثبت می‌شود.",
        },
        {
          el: '[data-tour="wf-outcome-return"]',
          title: "حالت ۲ — بازگشت برای اصلاح",
          text: "تأییدکننده می‌تواند با نوشتن دلیل، پرونده را برای اصلاح برگرداند. مرحلهٔ فعلی دوباره «ثبت» می‌شود و دلیل بازگشت روی کارت می‌ماند.\nثبت‌کننده با «اصلاح و ارسال از ابتدا» یا «اصلاح و ارسال مجدد» اطلاعات را اصلاح می‌کند و با نوشتن دلیل اصلاح، پرونده دوباره از تأیید مدیر واحد شروع می‌شود.\nاگر مدیر ناوگان پرونده را به مرحلهٔ تأیید مسئول ناوگان برگرداند، همان مرحله دوباره انجام می‌شود.",
        },
        {
          el: '[data-tour="wf-outcome-cancel"]',
          title: "حالت ۳ — رد یا لغو کامل",
          text: "«رد نهایی» پرونده را می‌بندد و برای ادامه باید درخواست تازه‌ای ثبت شود. ثبت‌کننده هم می‌تواند با نوشتن دلیل، درخواست را لغو کند.\nمسیر متوقف‌شده روی کارت با خط‌چین و برچسب وضعیت نشان داده می‌شود و دیگر تأییدی ندارد.",
        },
      );
      steps.push(help);
      return steps;
    } else if (tab === "workflow-settings") {
      steps.push(
        {
          el: '[data-tour="wf-set-intro"]',
          title: "فعال‌سازی گردش و بخش‌های ناوگان",
          text: "این پنجره گردش تأیید و بخش‌های ناوگان را فعال یا غیرفعال می‌کند. با تعریف مجوزهای ثبت، تأیید مدیر واحد، تأیید مسئول ناوگان و تخصیص، گردش خودکار فعال می‌شود.",
        },
        {
          el: '[data-tour="wf-set-perm"]',
          title: "مجوز این تنظیمات",
          text: "فعال‌سازی یا غیرفعال‌سازی دستی بخش‌ها فقط با مجوز «تنظیم بخش‌های ناوگان» یا نقش «مدیر سیستم» و ثبت دلیل تغییر ممکن است.\nفعال‌سازی خودکار اولیه پس از تکمیل مجوزهای لازم انجام می‌شود.",
        },
        {
          el: '[data-tour="wf-set-enabled"]',
          title: "گردش تأیید",
          text: "با تیک «گردش تأیید فعال باشد»، درخواست‌های جدید از مسیر ثبت ← تأیید مدیر واحد ← تأیید مسئول ناوگان ← تخصیص ← اجرا و پایان می‌روند.\nاگر تیک برداشته شود، ثبت مستقیم بخش قدیمی دوباره فعال می‌شود.",
        },
        {
          el: '[data-tour="wf-set-org"]',
          title: "بخش خودروهای دولتی",
          text: "اگر این بخش فعال باشد، در مرحلهٔ تأیید مسئول ناوگان می‌توان مسیر «دولتی» را انتخاب کرد و خودروهای دولتی تخصیص می‌یابند.",
        },
        {
          el: '[data-tour="wf-set-contractor"]',
          title: "بخش پیمان‌کار",
          text: "اگر این بخش فعال باشد، مسیر «پیمان‌کار» و خودروهای پیمان‌کار در دسترس تخصیص قرار می‌گیرند. هر بخش را جدا می‌توانید فعال یا غیرفعال کنید.",
        },
        {
          el: '[data-tour="wf-set-locks"]',
          title: "قاعدهٔ غیرفعال‌سازی و فعال‌سازی",
          text: "اگر در هر یک از بخش‌های خودروهای دولتی و یا خودروهای غیردولتی مأموریت ناتمام یا درخواست منتظر تخصیص خودرویی وجود داشته باشد، نمی‌توان آن بخش را غیر فعال کرد.\nهمچنین در صورت غیرفعال‌بودن هر یک از این بخش‌ها، فعال‌سازی آنها نیازمند مجوز و ذکر دلیل تغییر برای آن است.",
        },
        {
          el: '[data-tour="wf-reason"]',
          title: "دلیل تغییر",
          text: "دلیل تغییر تنظیمات را بین ۵ تا ۵۰۰ نویسه بنویسید. این دلیل در سابقهٔ تغییرات ثبت می‌شود.",
        },
        {
          el: '.wf-dialog .btn-primary',
          title: "ذخیرهٔ تنظیمات",
          text: "با این دکمه تنظیمات ذخیره می‌شود. «انصراف» یا بستن پنجره تغییری ذخیره نمی‌کند.",
        },
        {
          el: '[data-tour="wf-set-guide"]',
          title: "بازنمایش راهنما",
          text: "هر زمان پنجره را باز کنید، با زدن دکمهٔ «راهنمای این بخش» همین راهنما دوباره از ابتدا نمایش داده می‌شود.",
        },
      );
      return steps;
    } else {
      return [];
    }
    steps.push(help);
    return steps;
  }

  // ─── نمایش و جابه‌جایی بین گام‌ها ───
  function place(el) {
    if (!state || !el || !el.isConnected) return;
    const pad = 8;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const top = Math.max(8, r.top - pad), left = Math.max(8, r.left - pad);
    const right = Math.min(vw - 8, r.right + pad), bottom = Math.min(vh - 8, r.bottom + pad);
    const spot = state.spot, card = state.card;
    spot.style.top = top + "px";
    spot.style.left = left + "px";
    spot.style.width = Math.max(0, right - left) + "px";
    spot.style.height = Math.max(0, bottom - top) + "px";
    const toSheet = () => {
      card.classList.add("is-sheet");
      card.style.left = "";
      card.style.top = "";
      card.style.right = "";
      card.style.bottom = "";
    };
    card.classList.remove("is-sheet");
    if (vw <= 620) return toSheet();
    const cw = card.offsetWidth, ch = card.offsetHeight;
    const cl = Math.min(Math.max(12, (left + right) / 2 - cw / 2), Math.max(12, vw - cw - 12));
    if (bottom + 14 + ch <= vh - 12) {
      card.style.left = cl + "px"; card.style.top = bottom + 14 + "px"; card.style.right = "auto"; card.style.bottom = "auto";
    } else if (top - 14 - ch >= 12) {
      card.style.left = cl + "px"; card.style.top = top - 14 - ch + "px"; card.style.right = "auto"; card.style.bottom = "auto";
    } else {
      toSheet();
    }
  }

  function showStep(step, el, i, n) {
    const s = state;
    s.i = i;
    if (s.target && s.target !== el) s.target.classList.remove("tour-target");
    s.target = el;
    el.classList.add("tour-target");
    el.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" });
    s.card.innerHTML =
      `<div class="tour-card-head"><span class="tour-step-count">گام ${faNum(i + 1)} از ${faNum(n)}</span><button type="button" class="tour-close" aria-label="بستن راهنما">×</button></div>` +
      `<h2 id="tourTitle">${esc(step.title)}</h2><p>${esc(step.text)}</p>` +
      `<div class="tour-foot"><button type="button" class="tour-btn tour-skip">بستن</button><div class="tour-foot-start">` +
      (i > 0 ? '<button type="button" class="tour-btn tour-prev">قبلی</button>' : "") +
      `<button type="button" class="tour-btn tour-next">${i === n - 1 ? "پایان" : "بعدی"}</button></div></div>`;
    s.card.setAttribute("aria-label", `${step.title} — گام ${faNum(i + 1)} از ${faNum(n)}`);
    s.card.querySelector(".tour-close").onclick = () => finish();
    s.card.querySelector(".tour-skip").onclick = () => finish();
    s.card.querySelector(".tour-prev")?.addEventListener("click", () => renderStep(s.i - 1, -1));
    s.card.querySelector(".tour-next").onclick = () => (i === n - 1 ? finish() : renderStep(s.i + 1, 1));
    requestAnimationFrame(() => {
      if (!state || state.i !== i) return;
      place(el);
      const focusEl = s.card.querySelector(".tour-next") || s.card;
      try { focusEl.focus({ preventScroll: true }); } catch { focusEl.focus(); }
    });
    setTimeout(() => {
      if (state && state.i === i) place(el);
    }, 80);
  }

  function renderStep(i, dir) {
    if (!state) return;
    const n = state.steps.length;
    while (i >= 0 && i < n) {
      const step = state.steps[i];
      const el = resolve(step, state.ctx);
      if (el) return showStep(step, el, i, n);
      i += dir >= 0 ? 1 : -1;
    }
    finish();
  }

  function onKey(e) {
    if (!state) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); if (state.i < state.steps.length - 1) renderStep(state.i + 1, 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); if (state.i > 0) renderStep(state.i - 1, -1); }
  }

  function onViewport() {
    if (state && state.target) place(state.target);
  }

  function cleanup() {
    document.removeEventListener("keydown", onKey, true);
    window.removeEventListener("resize", onViewport);
    window.removeEventListener("scroll", onViewport, true);
    if (state) {
      if (state.target) state.target.classList.remove("tour-target");
      state.root.remove();
      state = null;
    }
  }

  function finish() {
    seq++;
    cleanup();
  }

  function waitFor(selector, timeout) {
    return new Promise((resolveP) => {
      const t0 = performance.now();
      (function check() {
        if (seq !== waitToken) return resolveP(false);
        const el = document.querySelector(selector);
        if (isVisible(el)) return resolveP(true);
        if (performance.now() - t0 >= timeout) return resolveP(false);
        setTimeout(check, 100);
      })();
    });
  }
  let waitToken = 0;

  function startSection(tab, ctx) {
    if (!ctx) ctx = defaultCtx();
    const source = tab === "workflow" ? "workflow-lifecycle" : tab;
    const raw = buildSteps(source, ctx);
    if (!raw.length) return false;
    finish();
    const token = ++seq;
    waitToken = token;
    const section = tab === "workflow-lifecycle" || tab === "workflow-settings" || tab === "workflow" ? "workflow" : tab;
    const begin = () => {
      if (token !== seq) return;
      if (typeof currentTab !== "undefined" && currentTab !== section) return;
      const steps = raw.filter((s) => (!s.when || s.when(ctx)) && resolve(s, ctx));
      if (steps.length) openTour(tab, steps, ctx);
    };
    if (section === "workflow") waitFor('[data-tour="wf-intro"]', 4000).then(begin);
    else begin();
    return true;
  }

  function openTour(tab, steps, ctx) {
    cleanup();
    const root = document.createElement("div");
    root.className = "tour-root";
    root.innerHTML =
      '<div class="tour-blocker"></div><div class="tour-spot" aria-hidden="true"></div>' +
      '<section class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tourTitle" tabindex="-1"></section>';
    document.body.appendChild(root);
    const blocker = root.querySelector(".tour-blocker");
    blocker.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); });
    blocker.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
    blocker.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
    blocker.addEventListener("mousedown", (e) => { e.preventDefault(); e.stopPropagation(); });
    state = {
      tab, steps, ctx, i: 0, root,
      spot: root.querySelector(".tour-spot"),
      card: root.querySelector(".tour-card"),
      target: null,
    };
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onViewport);
    window.addEventListener("scroll", onViewport, true);
    renderStep(0, 1);
  }

  window.GuideTour = {
    startSection,
    stop: finish,
    active: () => !!state,
  };
})();
