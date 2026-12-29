/* «أعمدة روما»: بابان رخاميان يلفّهما الياسمين الشامي ينفتحان بصوتهما على النور
   (كاميرا ثابتة)، وعند الثانية ٤٫٨ — حين يكتمل انفتاحهما ويتوهّج المدخل — تذوب الواجهة
   (الرواق نفسه) فوق الفيديو. الفيديو مقصوص من أصله (١٠ ث) ومسرَّع ×١٫٣٥ (٦٫٣ ث). */
(function () {
  "use strict";

  var FALLBACK = {
    groom: "Mufeed",
    bride: "Shimna",
    date: "2027-04-19T17:00:00",
    dateText: "19 April 2027",
    hijriDate: "12 Dul Qa'dha",
    timeText: "Monday · 5:00 PM",
    heroSub: "We joyfully invite you to\ntheir wedding celebration on",
    verse: "And among His signs is that He created for you spouses from among yourselves, that you may find tranquillity in them and He has placed between you love and mercy.",
    invitationText: "May Allah(SWT) bless them, surround them with good health and happiness, and shower His blessings upon them as they begin their new journey together. Ameen.",
    groomParents: "Together with their families",
    brideParents: "Together with their families",
    venueName: "The Flora by Sunflower Resort",
    venueAddr: "Arnathod Junction, Kollya Madhur.",
    mapUrl: "https://www.google.com/maps/search/?api=1&query=The+Flora+by+Sunflower+Resort+Arnathod+Junction+Kollya+Madhur",
    rsvpWhatsApp: "",
    closingNote: "When two hearts\nbecomes one,\nwritten by fate\nblessed by Allah.",
    program: [],
    notes: ["Kindly arrive ahead of the scheduled ceremony time", "We look forward to seeing you in your finest festive attire", "Your prayers and presence are our greatest blessing"],
    images: {}
  };

  var CONFIG = (window.__INVITE__ && window.__INVITE__.config) || FALLBACK;
  var IS_PLATFORM = !!window.__INVITE__;
  var REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SVG_NS = "http://www.w3.org/2000/svg";

  /* توقيت المشهد (الفيديو المقصوص ٦٫٣ ث): خيط النور بين المصراعين عند ٠٫٣ ث، ويكتمل
     انفتاحهما ويتوهّج المدخل قرابة ٤٫٨ ث — هناك تتقدّم الكاميرا نحوه ويملأ نوره الشاشة
     في ثانية واحدة والفيديو ما زال يتحرّك (٤٫٨ + ١ < ٦٫٣)، ثم يتلاشى النور عن الرواق */
  var REVEAL_AT = 4.8;
  var CROSSFADE_MS = 2000;   /* نورٌ يملأ الشاشة (١ث) ثم يتلاشى عن الرواق (١٫١ث بعد ٠٫٨٥ث) */
  var MUSIC_LEAD = 0.45;     /* حيث يمكن خفض صوت الفيديو: تدخل الموسيقى قبل الذوبان بهذا القدر */
  var MUSIC_FADE_MS = 2400;
  var VIDEO_FADE_MS = 1300;
  var REVEAL_HARD_MS = 9000; /* حارس أخير: الواجهة تظهر حتماً بعد هذا الوقت من الضغطة */
  var NAMES_AT_MS = 1050;    /* الأسماء تظهر حين يبدأ النور بالانحسار */
  var READY_FALLBACK_MS = 800;

  function byId(id) { return document.getElementById(id); }
    function toTitleCase(str) {
    if (!str) return "";
    return String(str)
      .toLowerCase()
      .replace(/(?:^|\s|-)\S/g, function (c) { return c.toUpperCase(); })
      .trim();
  }
  function clean(value) { return value == null ? "" : String(value).trim(); }
  function setText(id, value) { var node = byId(id); if (node) node.textContent = clean(value); }
  /* البرنامج والتنويهات تصل مهرّبة من المحوّل (escHtml) — نفكّها ثم نكتبها نصّاً خاماً */
  function unesc(value) {
    return clean(value)
      .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"")
      .replace(/&#0?39;/g, "'").replace(/&amp;/g, "&");
  }
  function isBlank(value) { var t = clean(value); return !t || t === "—"; }
  /* الأهل سطران: الأب، ثم «و السيّدة …» — فلا يبقى اسم الأم وحده في سطر (طلب كرار).
     موضع الكسر واو العطف المنفصلة أو الملتصقة بلقب الأم (نمط bab-wattar.ts)؛ الواو التي
     تبدأ اسماً («وائل»، «وليد») لا يليها فراغ ولا لقب فلا تُمسّ. سطورٌ كتبها الزبون تُحترم */
  var PARENTS_AND = /\s+(?:و(?:\s+|(?=ال(?:سي|حاج|مرحوم|دكتور|أستاذ)))|and\s+)/i;
  function parentLines(value) {
    var text = clean(value) || "—";
    var lines = text.split(/\s*\n\s*/).filter(Boolean);
    if (lines.length > 1) return lines;
    var flat = text.replace(/\s+/g, " ");
    var match = PARENTS_AND.exec(flat);
    var rest = match && match.index ? flat.slice(match.index + match[0].length) : "";
    return rest ? [flat.slice(0, match.index), match[0].replace(/^\s+/, "") + rest] : [flat];
  }
  function setParents(id, value) {
    var node = byId(id);
    if (!node) return;
    node.textContent = "";
    parentLines(value).forEach(function (line) {
      var span = document.createElement("span");
      span.className = "family__line";
      span.textContent = line;
      node.appendChild(span);
    });
  }
  /* عبارة الواجهة: أصحاب الدعوة («السيّدة … & السيّدة …») سطرٌ واحد، و«يتشرّفان …» تحته
     (طلب كرار). الكسر قبل فعل التشرّف (يتشرّف/تتشرّف/نتشرّف بأيّ تصريف وتشكيل) إن سبقه
     كلام، وسطورٌ كتبها الزبون تُحترم. عبارةٌ بلا أصحاب («يتشرّفان بدعوتكم …») تبقى كما كانت */
  var HONOR_AT = /\s+(?=[يتن][ً-ْ]*ت[ً-ْ]*ش[ً-ْ]*ر[ً-ْ]*ف)/;
  function heroSubLines(value) {
    var text = clean(value);
    var lines = text.split(/\s*\n\s*/).filter(Boolean);
    if (lines.length > 1) return lines;
    var flat = text.replace(/\s+/g, " ");
    var match = HONOR_AT.exec(flat);
    return match ? [flat.slice(0, match.index), flat.slice(match.index + match[0].length)] : [flat];
  }
  function setHeroSub(value) {
    var node = byId("heroSub");
    if (!node) return;
    var lines = heroSubLines(value);
    if (lines.length < 2) { node.textContent = lines[0]; return; }
    node.textContent = "";
    node.classList.add("has-hosts");
    lines.forEach(function (line, index) {
      var span = document.createElement("span");
      span.className = index ? "hero__honor" : "hero__hosts";
      span.textContent = line;
      node.appendChild(span);
    });
  }
  /* سطر أصحاب الدعوة يصغر خطّه حتى يتّسع بعرض الواجهة (نمط fitText في joury). ما لا يتّسع
     حتى ٧٠٪ من خطّه يلتفّ موزوناً بخطّه الأصلي بدل أن يصير دقيقاً لا يُقرأ */
  function fitHosts() {
    var line = document.querySelector(".hero__hosts");
    if (!line) return;
    line.classList.remove("is-wrapped");
    line.style.fontSize = "";
    var base = parseFloat(getComputedStyle(line).fontSize);
    var size = base, guard = 0;
    while (line.scrollWidth > line.clientWidth + 1 && guard < 10) {
      size -= base * .03;
      line.style.fontSize = size + "px";
      guard += 1;
    }
    if (line.scrollWidth > line.clientWidth + 1) {
      line.style.fontSize = "";
      line.classList.add("is-wrapped");
    }
  }
  /* اسما البوابة بسطر واحد ما اتّسعا؛ فإن التفّ الثاني تحت الأول تبقى «&» عالقةً بطرف
     السطر الأول، فنرصّهما عموداً (اسم، «&»، اسم) كما بالواجهة */
  function stackGateNames() {
    var names = byId("gateNames");
    var groom = byId("gateGroom");
    var bride = byId("gateBride");
    if (!names || !groom || !bride) return;
    names.classList.remove("is-stacked");
    if (!groom.textContent.trim() || !bride.textContent.trim()) return;
    if (Math.abs(groom.getBoundingClientRect().top - bride.getBoundingClientRect().top) > 2) {
      names.classList.add("is-stacked");
    }
  }
  function setupGateNames() {
    var width = window.innerWidth;
    stackGateNames();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(stackGateNames);
    window.addEventListener("resize", function () {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      stackGateNames();
    });
  }
  function setupHostsFit() {
    if (!document.querySelector(".hero__hosts")) return;
    var width = window.innerWidth;
    fitHosts();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHosts);
    /* شريط عنوان الهاتف يغيّر الارتفاع مع التمرير — العرض وحده يستدعي إعادة القياس */
    window.addEventListener("resize", function () {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      fitHosts();
    });
  }

  /* ============================================================
     تعبئة المحتوى
     ============================================================ */
  function fillContent() {
    var c = CONFIG;
    var groom = clean(c.groom);
    var bride = clean(c.bride);
    var names = [groom, bride].filter(Boolean).join(" & ");

    /* «أسماء أنعم» لدعوات بعينها — قبل القياس كي يُحسب رصّ البوابة بالحجم الجديد */
    if (c.namesSoft === true) document.documentElement.classList.add("names-soft");
    /* نصّ الواجهة فاتح فوق صورة زبون معتَّمة بالداكن — دعوات بعينها */
    if (c.heroTextLight === true) document.documentElement.classList.add("hero-text-light");
    setText("gateGroom", groom);
    setText("gateBride", bride);
    setText("gateDate", c.dateText);
    setText("heroBismillah", "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ");
    var groomTitle = toTitleCase(groom);
    var brideTitle = toTitleCase(bride);
    setText("heroGroom", groomTitle);
    setText("heroBride", brideTitle);
    var heroSubClean = clean(c.heroSub);
    setText("heroSub", heroSubClean || "We joyfully invite you to\ntheir wedding celebration on");
    setText("heroDate", c.dateText);
    setText("eventDate", c.eventDate || "Monday, 19 April 2027");
    setText("eventTime", c.eventTime || "5:00 PM · (12 Dul Qa'dha)");
    setText("eventVenue", c.venueName);
    setText("eventAddr", c.venueAddr);
    var eventMap = byId("eventMapButton");
    if (eventMap && c.mapUrl) eventMap.href = c.mapUrl;
    setText("verseText", c.verse);
    setText("invitationText", c.invitationText);
    setParents("groomParents", c.groomParents);
    setParents("brideParents", c.brideParents);
    setText("detailDate", c.dateText);
    setText("detailTime", c.timeText);
    setText("venueName", c.venueName);
    setText("venueAddr", c.venueAddr);

    if (c.nikah) {
      if (c.nikah.dateText) setText("nikahDate", c.nikah.dateText);
      if (c.nikah.timeText) setText("nikahTime", c.nikah.timeText);
      if (c.nikah.venueName) setText("nikahVenue", c.nikah.venueName);
      if (c.nikah.venueAddr) setText("nikahAddr", c.nikah.venueAddr);
      var nikahMap = byId("nikahMapButton");
      if (nikahMap && c.nikah.mapUrl) nikahMap.href = c.nikah.mapUrl;
    }
    if (c.reception) {
      if (c.reception.dateText) setText("receptionDate", c.reception.dateText);
      if (c.reception.timeText) setText("receptionTime", c.reception.timeText);
      if (c.reception.venueName) setText("receptionVenue", c.reception.venueName);
      if (c.reception.venueAddr) setText("receptionAddr", c.reception.venueAddr);
      var recMap = byId("receptionMapButton");
      if (recMap && c.reception.mapUrl) recMap.href = c.reception.mapUrl;
    }
    var budWrap = byId("budNamesWrap");
    if (budWrap) budWrap.style.display = "none";
    var whisperText = !isBlank(c.closingNote) ? c.closingNote : "When two hearts\nbecomes one,\nwritten by fate\nblessed by Allah.";
    var whisperEl = byId("budWhisper");
    if (whisperEl) whisperEl.textContent = whisperText;
    if (isBlank(c.verse)) byId("verseText").hidden = true;
    if (isBlank(c.heroSub)) byId("heroSub").hidden = true;

    /* صورة الزبون (إن رفعها) تدخل قوساً مذهّباً فوق الآية — الرواق نفسه يبقى الواجهة */
    var portraitBox = byId("portraitBox");
    var portrait = byId("portraitImage");
    var heroUrl = c.images && c.images.hero ? String(c.images.hero) : "";
    if (portraitBox && portrait && heroUrl) {
      portrait.src = heroUrl;
      portraitBox.hidden = false;
      portrait.addEventListener("error", function () { portraitBox.hidden = true; }, { once: true });
    }

    var map = byId("mapButton");
    if (map && clean(c.mapUrl)) map.href = c.mapUrl;
    else if (map) map.hidden = true;

    buildProgram(c.program);
    buildNotes(c.notes);
    hideEmptyFamilies(c);
    fillRoman(c.date);
    if (!IS_PLATFORM) {
      var kicker = document.querySelector(".gate__kicker");
      document.title = (kicker ? kicker.textContent : "") + " " + names;
    }
  }

  function hideEmptyFamilies(c) {
    var emptyGroom = isBlank(c.groomParents);
    var emptyBride = isBlank(c.brideParents);
    var groomEl = byId("groomParents");
    var brideEl = byId("brideParents");
    var familiesSec = byId("familiesSection");
    if (!groomEl && !brideEl) {
      if (familiesSec) familiesSec.hidden = false;
      return;
    }
    var groomCard = groomEl ? groomEl.closest(".family") : null;
    var brideCard = brideEl ? brideEl.closest(".family") : null;
    var heart = document.querySelector(".families__heart");
    if (groomCard) groomCard.hidden = emptyGroom;
    if (brideCard) brideCard.hidden = emptyBride;
    if (heart) heart.hidden = emptyGroom || emptyBride;
    /* بطاقة واحدة ظاهرة = عائلة واحدة، فلا يُقال «العائلتان» */
    setText("familiesTitle", emptyGroom !== emptyBride ? "تَتَشَرَّفُ العَائِلَةُ بِدَعْوَتِكُمْ" : "تَتَشَرَّفُ العَائِلَتَانِ بِدَعْوَتِكُمْ");
    if (emptyGroom && emptyBride && familiesSec) familiesSec.hidden = true;
  }

  function flowerSvg(size) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "-50 -50 100 100");
    svg.setAttribute("aria-hidden", "true");
    var use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", "#yjFlower");
    use.setAttribute("x", "-50");
    use.setAttribute("y", "-50");
    use.setAttribute("width", "100");
    use.setAttribute("height", "100");
    svg.append(use);
    if (size) { svg.style.width = size; svg.style.height = size; }
    return svg;
  }

  function buildProgram(items) {
    var list = byId("programList");
    if (!list) return;
    if ((!items || !items.length) && list.querySelector(".compliment-item")) {
      var sec = byId("programSection");
      if (sec) sec.hidden = false;
      return;
    }
    list.replaceChildren();
    (Array.isArray(items) ? items : []).forEach(function (item) {
      var title = unesc(item && item.title);
      var timeText = unesc(item && item.time);
      if (!title && !timeText) return;
      var row = document.createElement("li");
      var time = document.createElement("span");
      var dot = document.createElement("span");
      var card = document.createElement("div");
      row.className = "timeline__item";
      time.className = "timeline__time";
      dot.className = "timeline__dot";
      card.className = "timeline__card";
      dot.setAttribute("aria-hidden", "true");
      dot.append(flowerSvg());
      time.textContent = timeText;
      card.textContent = title;
      row.append(time, dot, card);
      list.append(row);
    });
    if (!list.children.length) byId("programSection").hidden = true;
  }

  function buildNotes(items) {
    var list = byId("notesList");
    if (!list) return;
    list.replaceChildren();
    (Array.isArray(items) ? items : []).forEach(function (note) {
      var value = unesc(note);
      if (!value) return;
      var row = document.createElement("li");
      var mark = document.createElement("span");
      var text = document.createElement("span");
      row.className = "notes__item";
      mark.className = "notes__mark";
      mark.setAttribute("aria-hidden", "true");
      text.textContent = value;
      row.append(mark, text);
      list.append(row);
    });
    if (!list.children.length) {
      /* «الملاحظة البارزة» المحقونة قبل القائمة تُنقل خارج القسم قبل إخفائه */
      var sec = byId("notesSection"), note = sec.querySelector("#da3wa-note");
      if (note) sec.before(note);
      sec.hidden = true;
    }
  }


  /* التاريخ محفوراً بالأرقام الرومانية: XVIII · XII · MMXXVI */
  function toRoman(value) {
    var n = Math.floor(value);
    if (!(n > 0 && n < 4000)) return "";
    var table = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
    var out = "";
    for (var i = 0; i < table.length; i += 1) {
      while (n >= table[i][0]) { out += table[i][1]; n -= table[i][0]; }
    }
    return out;
  }
  function fillRoman(dateValue) {
    var match = /^(\d{4})-(\d{2})-(\d{2})/.exec(clean(dateValue));
    if (!match) return;
    var text = [toRoman(+match[3]), toRoman(+match[2]), toRoman(+match[1])].join(" · ");
    ["heroRoman", "dialRoman"].forEach(function (id) {
      var node = byId(id);
      if (!node) return;
      node.textContent = text;
      node.hidden = false;
    });
  }

  function twoDigits(value) { return String(value).padStart(2, "0"); }

  /* العدّ التنازلي، وظلّ المِزولة يدور مع الثواني (دوراناً تراكمياً لا يرتدّ عند الصفر) */
  function setupCountdown() {
    var target = new Date(CONFIG.date).getTime();
    if (!Number.isFinite(target)) {
      byId("countdownSection").hidden = true;
      return;
    }
    var numerals = byId("dialNumerals");
    if (numerals) {
      for (var h = 1; h <= 12; h += 1) {
        var angle = (h / 12) * Math.PI * 2 - Math.PI / 2;
        var label = document.createElementNS(SVG_NS, "text");
        label.setAttribute("x", (Math.cos(angle) * 85).toFixed(1));
        label.setAttribute("y", (Math.sin(angle) * 85).toFixed(1));
        label.textContent = toRoman(h);
        numerals.append(label);
      }
    }
    var hand = byId("dialShadowHand");
    var steps = Math.floor(Date.now() / 1000);
    var timer = 0;
    function tick() {
      var remaining = target - Date.now();
      if (remaining <= 0) {
        byId("countdown").hidden = true;
        byId("countdownArrived").hidden = false;
        window.clearInterval(timer);
        return;
      }
      setText("cdDays", twoDigits(Math.floor(remaining / 86400000)));
      setText("cdHours", twoDigits(Math.floor((remaining % 86400000) / 3600000)));
      setText("cdMinutes", twoDigits(Math.floor((remaining % 3600000) / 60000)));
      setText("cdSeconds", twoDigits(Math.floor((remaining % 60000) / 1000)));
      if (hand) hand.style.transform = "rotate(" + ((steps % 100000) * 6) + "deg)";
      steps += 1;
    }
    timer = window.setInterval(tick, 1000);
    tick();
  }

  /* ============================================================
     الموسيقى: مشغّل المنصّة يُهيَّأ صامتاً ضمن ضغطة الفتح (شرط iPhone)
     ثم يُرفع صوته حين يذوب الفيديو في الرواق.
     ============================================================ */
  var MUSIC = { started: false, muted: false, fadeTimer: 0 };
  var CAN_FADE = null;
  function canFadeVideo(video) {
    if (CAN_FADE !== null) return CAN_FADE;
    try { video.volume = .5; CAN_FADE = Math.abs(video.volume - .5) < .01; video.volume = 1; } catch (_) { CAN_FADE = false; }
    return CAN_FADE;
  }

  function musicVolumeControl() {
    var audio = byId("da3wa-audio");
    if (audio) return { get: function () { return audio.volume * 100; }, set: function (v) { try { audio.volume = v / 100; } catch (_) {} } };
    var frame = byId("da3wa-yt");
    if (frame && window.YT && typeof window.YT.get === "function") {
      var player = window.YT.get("da3wa-yt");
      if (player && typeof player.setVolume === "function") {
        return { get: function () { try { return player.getVolume(); } catch (_) { return 70; } }, set: function (v) { try { player.setVolume(Math.round(v)); } catch (_) {} } };
      }
    }
    return null;
  }

  function fadeInMusic(duration) {
    var control = musicVolumeControl();
    if (!control) return;
    try { control.set(85); } catch (_) {}
  }

  function prepareMusic() {
    if (!IS_PLATFORM) return;
    if (typeof window.__da3waMusicPrime === "function") {
      try { window.__da3waMusicPrime(); } catch (_) {}
    }
  }

  function startMusic() {
    if (MUSIC.started) return;
    /* غياب الدالة يعني أن الباقة بلا موسيقى؛ يبقى القالب صامتاً */
    if (!IS_PLATFORM || typeof window.__da3waMusicGo !== "function") return;
    try { window.__da3waMusicGo(); } catch (_) { return; }
    MUSIC.started = true;
    MUSIC.muted = false;
    fadeInMusic(MUSIC_FADE_MS);
    showMusicButton();
  }

  function showMusicButton() {
    var button = byId("musicButton");
    if (!button) return;
    button.hidden = false;
    paintMusicButton();
  }

  function paintMusicButton() {
    var button = byId("musicButton");
    if (!button) return;
    button.textContent = MUSIC.muted ? "🔇" : "🔊";
    button.setAttribute("aria-label", MUSIC.muted ? "تشغيل الموسيقى" : "إيقاف الموسيقى");
  }

  function toggleMusic() {
    if (!MUSIC.started) {
      MUSIC.muted = false;
      startMusic();
      return;
    }
    MUSIC.muted = !MUSIC.muted;
    var action = MUSIC.muted ? window.__da3waMusicPause : window.__da3waMusicGo;
    if (typeof action === "function") {
      try { action(); } catch (_) {}
    }
    paintMusicButton();
  }

  /* ============================================================
     الرواق حيّاً: حلقة بتلات بلا صوت (٤ث) فوق صورتها الساكنة — والصورة أول إطاراتها.
     تُحمَّل عند ضغطة الفتح لا قبلها (كي لا تزاحم فيديو الأبواب)، وتعمل مع الذوبان،
     وتتوقّف حين تخرج الواجهة من الشاشة أو يُخفى التبويب. تبقى الصورة ساكنة مع تقليل
     الحركة وتوفير البيانات، وحين يمنع توفير الطاقة التشغيل، وتحت صورة خلفية الزبون.
     ============================================================ */
  var heroVideo = { prime: function () {}, start: function () {} };
  function setupHeroVideo() {
    var vid = byId("heroVid");
    if (!vid) return;
    var saveData = !!(navigator.connection && navigator.connection.saveData);
    if (REDUCED_MOTION || saveData) { vid.remove(); return; }
    vid.muted = true;
    vid.defaultMuted = true;
    var primed = false, wanted = false, visible = true, failed = false;
    function photoOn() { return document.body.classList.contains("da3wa-hero-photo-on"); }
    function prime() {
      if (primed) return;
      primed = true;
      vid.preload = "auto";
      try { vid.load(); } catch (_) {}
    }
    function play() {
      if (!wanted || failed || !visible || document.hidden || photoOn()) return;
      var request = vid.play();
      if (request && typeof request.catch === "function") request.catch(function () {});
    }
    function pause() { try { vid.pause(); } catch (_) {} }
    var hero = byId("hero");
    /* بتلات الفيديو الحقيقية تكفي: ياسمين الواجهة المرسوم يخفت حين تعمل الحلقة، ويبقى
       حركةَ الصورة الساكنة حين لا تعمل */
    function markLive() { vid.classList.add("is-live"); if (hero) hero.classList.add("has-live-video"); }
    vid.addEventListener("playing", function () {
      if (typeof vid.requestVideoFrameCallback === "function") vid.requestVideoFrameCallback(markLive);
      else window.setTimeout(markLive, 60);
    });
    function fail() { failed = true; vid.classList.remove("is-live"); if (hero) hero.classList.remove("has-live-video"); }
    vid.addEventListener("error", fail);
    Array.prototype.forEach.call(vid.querySelectorAll("source"), function (source) {
      source.addEventListener("error", fail);
    });
    document.addEventListener("visibilitychange", function () { if (document.hidden) pause(); else play(); });
    if (hero && "IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) play(); else pause();
      }).observe(hero);
    }
    heroVideo = { prime: prime, start: function () { wanted = true; prime(); play(); } };
  }

  /* ============================================================
     صوت الدقّة: طرقةٌ حقيقية (تسجيل «باب الفرح» نفسه) على قناة صوت خاصة بالقالب.
     الملف يُجلب بالتحميل، والقناة تُنشأ بأول دقّة — داخل لمسة حقيقية فتعمل على iPhone —
     ثم يُفكّ الترميز (أجزاء من الثانية لطرقة ٠٫٢ث). توليفٌ احتياطي حيث يتعذّر فكّه.
     القناة لا تُعرَض للمنصّة (__da3waAudioCtx) كي تبقى أغنية الملف على عنصرها وتدرّجها.
     ============================================================ */
  var KNOCK = { ctx: null, bytes: null, buffer: null, decoding: null };
  function loadKnock() {
    if (!window.fetch) return;
    fetch("assets/knock.wav")
      .then(function (response) { return response.ok ? response.arrayBuffer() : null; })
      .then(function (bytes) { KNOCK.bytes = bytes; })
      .catch(function () {});
  }
  function knockContext() {
    if (KNOCK.ctx) return KNOCK.ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { KNOCK.ctx = new AC(); } catch (_) { return null; }
    /* آيفون يكتم Web Audio بزرّ الصامت؛ «playback» يعامله كصوت الفيديو (iOS 16.4+) */
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (_) {}
    return KNOCK.ctx;
  }
  /* resume() غير فوري: صوتٌ يُجدوَل على قناة لم تستيقظ بعد يضيع (درس باب الفرح) */
  function whenLive(ctx, fn) {
    if (ctx.state === "running") { fn(); return; }
    try {
      var waking = ctx.resume();
      if (waking && typeof waking.then === "function") waking.then(fn, function () {});
      else fn();
    } catch (_) { fn(); }
  }
  function synthKnock(ctx) {
    try {
      var t = ctx.currentTime;
      var thump = ctx.createOscillator();
      var thumpGain = ctx.createGain();
      thump.type = "sine";
      thump.frequency.setValueAtTime(150, t);
      thump.frequency.exponentialRampToValueAtTime(58, t + .12);
      thumpGain.gain.setValueAtTime(.8, t);
      thumpGain.gain.exponentialRampToValueAtTime(.001, t + .16);
      thump.connect(thumpGain);
      thumpGain.connect(ctx.destination);
      thump.start(t);
      thump.stop(t + .18);
      var length = Math.floor(ctx.sampleRate * .06);
      var noise = ctx.createBuffer(1, length, ctx.sampleRate);
      var data = noise.getChannelData(0);
      for (var i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 2);
      var crack = ctx.createBufferSource();
      var band = ctx.createBiquadFilter();
      var crackGain = ctx.createGain();
      crack.buffer = noise;
      band.type = "bandpass";
      band.frequency.value = 850;
      band.Q.value = 1.1;
      crackGain.gain.value = .45;
      crack.connect(band);
      band.connect(crackGain);
      crackGain.connect(ctx.destination);
      crack.start(t);
    } catch (_) {}
  }
  function playKnock(rate) {
    var ctx = knockContext();
    if (!ctx) return;
    function fire(buffer) {
      whenLive(ctx, function () {
        try {
          var source = ctx.createBufferSource();
          var gain = ctx.createGain();
          source.buffer = buffer;
          source.playbackRate.value = rate;
          gain.gain.value = .95;
          source.connect(gain);
          gain.connect(ctx.destination);
          source.start();
        } catch (_) {}
      });
    }
    function fallback() { whenLive(ctx, function () { synthKnock(ctx); }); }
    if (KNOCK.buffer) { fire(KNOCK.buffer); return; }
    if (KNOCK.bytes && !KNOCK.decoding) {
      KNOCK.decoding = new Promise(function (resolve, reject) {
        /* سفاري ما زال يحتاج صيغة الاستدعاء بدوال، والأحدث يرجع وعداً */
        var decoded = ctx.decodeAudioData(KNOCK.bytes, resolve, reject);
        if (decoded && typeof decoded.then === "function") decoded.then(resolve, reject);
      }).then(function (buffer) { KNOCK.buffer = buffer; return buffer; });
    }
    if (KNOCK.decoding) KNOCK.decoding.then(fire, fallback);
    else fallback();
  }

  /* ============================================================
     الدخول: ثلاث دقّات على الباب، فينفتح المصراعان، وحين يغمر النور الإطار يذوب
     الفيديو في الرواق
     ============================================================ */
  function setupEntrance() {
    var gate = byId("gate");
    var video = byId("entranceVideo");
    var knockButton = byId("knockBtn");
    var hint = byId("knockHint");
    var progress = byId("gateProgress");
    var invite = byId("invite");
    if (!gate || !video || !invite) return;

    var started = false;
    var revealing = false;
    var finished = false;
    var frame = 0;
    var musicWaitUntil = Date.now() + 3000;
    var revealTimer = 0;
    var hardTimer = 0;
    var resumeTried = false;
    var mediaFailed = false;

    video.controls = false;
    video.removeAttribute("controls");

    /* لا تصل لمسات البوّابة إلى مستمعي المنصّة (حتى لا تبدأ الموسيقى قبل الفيديو) */
    ["pointerdown", "touchstart", "click"].forEach(function (type) {
      gate.addEventListener(type, function (event) { event.stopPropagation(); }, { passive: type === "touchstart" });
    });

    function musicReady() {
      if (!IS_PLATFORM) return true;
      if (window.__da3waMusicReady) return true;
      return Date.now() >= musicWaitUntil;
    }

    /* ⚠️ البوّابة تُدقّ من أول لحظة ولا تنتظر شيئاً (عقد «اللمسة الأولى» بإيماءة الدقّات
       الثلاث، كباب الفرح): begin() يتكفّل بفيديو لم يجهز بعد، وحارس REVEAL_HARD_MS يكشف
       الواجهة إن تعثّر. الجاهزية زينةٌ فقط (is-ready) لمن يصبر حتى يمتلئ الشريط. */
    if (knockButton) knockButton.disabled = false;
    var knocks = 0;
    var knockDots = gate.querySelectorAll(".knocks__dot");
    var knockGlow = byId("gateGlow");
    var knockTaps = byId("gateTaps");
    var joltTimer = 0;
    var lastKnockTime = 0;
    function knock(event) {
      var now = Date.now();
      if (now - lastKnockTime < 280) return; /* Prevent multiple rapid fires from event bubbling or ghost clicks */
      lastKnockTime = now;
      if (started || revealing || finished || knocks >= 3) return;
      knocks += 1;
      if (knocks === 1) {
        if (video.preload !== "auto") {
          video.preload = "auto";
          try { video.load(); } catch (_) {}
        }
        prepareMusic();
      }
      playKnock(1 + (knocks - 1) * .03); /* انحرافٌ طفيف كي لا تُسمع الدقّات عيّنةً مكرّرة */
      if (navigator.vibrate) { try { navigator.vibrate(24); } catch (_) {} }
      if (knockDots[knocks - 1]) knockDots[knocks - 1].classList.add("is-hit");
      if (knockTaps) {
        var ring = document.createElement("i");
        ring.style.left = (event && event.clientX ? event.clientX : window.innerWidth / 2) + "px";
        ring.style.top = (event && event.clientY ? event.clientY : window.innerHeight / 2) + "px";
        knockTaps.appendChild(ring);
        window.setTimeout(function () { if (ring.parentNode) ring.parentNode.removeChild(ring); }, 760);
      }
      if (knockGlow) {
        knockGlow.style.setProperty("--k", knocks);
        knockGlow.classList.remove("is-on");
        void knockGlow.offsetWidth; /* إعادة الحركة من أولها */
        knockGlow.classList.add("is-on");
      }
      gate.classList.add("is-knocked");
      window.clearTimeout(joltTimer);
      joltTimer = window.setTimeout(function () { gate.classList.remove("is-knocked"); }, 170);
      if (knocks >= 3) begin(event);
    }
    function ready() {
      if (revealing || finished || started) return;
      if (!musicReady()) { window.setTimeout(ready, 200); return; }
      if (progress) progress.style.width = "100%";
      gate.classList.add("is-ready");
    }

    function updateProgress() {
      if (!progress || !video.duration || !video.buffered || !video.buffered.length) return;
      var end = video.buffered.end(video.buffered.length - 1);
      progress.style.width = Math.max(8, Math.min(100, end / video.duration * 100)) + "%";
    }

    function fadeVideoAudio() {
      if (!canFadeVideo(video)) return; /* iPhone: يكفي إيقاف الفيديو عند نهاية الذوبان */
      var steps = 14;
      var step = 0;
      var start = video.volume;
      var timer = window.setInterval(function () {
        step += 1;
        try { video.volume = Math.max(0, start * (1 - step / steps)); } catch (_) {}
        if (step >= steps) window.clearInterval(timer);
      }, VIDEO_FADE_MS / steps);
    }

    function beginReveal() {
      if (revealing) return;
      revealing = true;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(revealTimer);
      window.clearTimeout(hardTimer);
      /* الإنهاء يُجدوَل أولاً كي لا يمنعه أي عطل صوتي لاحق */
      window.setTimeout(finishReveal, CROSSFADE_MS);
      window.setTimeout(revealHero, NAMES_AT_MS);
      invite.classList.add("visible");
      invite.setAttribute("aria-hidden", "false");
      gate.classList.add("is-ending");
      try { if (started) fadeVideoAudio(); } catch (_) {}
      try { startMusic(); } catch (_) {}
    }

    function musicMoment() { return canFadeVideo(video) ? REVEAL_AT - MUSIC_LEAD : REVEAL_AT; }

    function finishReveal() {
      if (finished) return;
      finished = true;
      gate.classList.add("is-finished");
      try { video.pause(); } catch (_) {}
      video.muted = true;
      document.body.classList.remove("locked");
      document.body.classList.add("is-open");
      window.scrollTo({ top: 0, behavior: "auto" });
      /* حلقة البتلات تبدأ بعد الانتقال لا خلاله (فكّ فيديو ثانٍ يُثقل الذوبان)، والصورة
         تحتها أول إطاراتها فلا يُرى الفرق */
      heroVideo.start();
      afterOpen();
    }

    function watch() {
      if (revealing) return;
      if (video.currentTime >= musicMoment()) { try { startMusic(); } catch (_) {} }
      if (video.currentTime >= REVEAL_AT) { beginReveal(); return; }
      frame = window.requestAnimationFrame(watch);
    }

    function failedPlayback() {
      gate.classList.remove("is-loading");
      if (hint) hint.textContent = "ادخلوا إلى الرواق";
      beginReveal();
    }

    /* الفيديو يظهر عند أول إطار معروض لا عند play(): بينهما يبقى الملصق (خلفية البوّابة) */
    function revealOnFirstFrame(v) {
      var done = false;
      function go() { if (done) return; done = true; v.classList.add("is-live"); }
      if (typeof v.requestVideoFrameCallback === "function") v.requestVideoFrameCallback(go);
      v.addEventListener("timeupdate", function onTime() {
        if (v.currentTime > 0.04) { v.removeEventListener("timeupdate", onTime); go(); }
      });
    }

    function begin(event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      if (started || revealing) return;
      started = true;
      heroVideo.prime();
      invite.classList.add("is-staged");
      prepareMusic();
      try { startMusic(); } catch (_) {}
      canFadeVideo(video);
      if (knockButton) knockButton.disabled = true;
      hardTimer = window.setTimeout(beginReveal, REVEAL_HARD_MS);
      if (hint) hint.textContent = "Opening the doors…";
      gate.classList.add("is-loading");
      /* صيغةٌ لا يفكّها الجهاز: play() عندها يبقى معلّقاً بلا رفض في كروميوم، فلا ننتظره */
      if (mediaFailed || video.networkState === 3) { failedPlayback(); return; }
      video.muted = false;
      try { video.volume = 1; } catch (_) {}
      try { video.currentTime = 0; } catch (_) {}
      var request = video.play();
      revealOnFirstFrame(video);
      if (request && typeof request.catch === "function") request.catch(function (error) {
        /* متصفحٌ يرفض التشغيل بالصوت حتى بعد اللمسة (متصفحات داخل التطبيقات، الإطارات):
           الأبواب تنفتح صامتةً خيرٌ من القفز إلى الرواق بلا مشهد */
        if (error && error.name === "NotAllowedError" && !video.muted) {
          video.muted = true;
          var silent = video.play();
          if (silent && typeof silent.catch === "function") silent.catch(failedPlayback);
          return;
        }
        failedPlayback();
      });
    }

    /* click لا pointerdown: الثالثة تشغّل الفيديو بصوته، وclick هو ما يحمل إذن اللمسة على
       كل المتصفحات. touch-action: manipulation في CSS يلغي مهلة اللمسة المزدوجة. زرّ
       لوحة المفاتيح داخل البوّابة، فنقرته تصل هنا دقّةً كذلك */
    // Single centralized click listener on gate to prevent event bubbling multi-knock bug
    gate.addEventListener("click", function (event) {
      knock(event);
    });

    video.addEventListener("loadedmetadata", updateProgress);
    video.addEventListener("progress", updateProgress);
    video.addEventListener("loadeddata", ready, { once: true });
    video.addEventListener("canplay", ready, { once: true });
    video.addEventListener("playing", function () {
      gate.classList.remove("is-loading");
      gate.classList.add("is-playing");
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(watch);
      /* ساعة حائط موازية: لو توقّف عدّاد الفيديو (كما يفعل iPhone عند تعارض الصوت) يقع الانتقال في موعده */
      window.clearTimeout(revealTimer);
      revealTimer = window.setTimeout(beginReveal, Math.max(0, REVEAL_AT - video.currentTime) * 1000 + 350);
    });
    video.addEventListener("timeupdate", function () {
      if (!started) return;
      if (video.currentTime >= musicMoment()) { try { startMusic(); } catch (_) {} }
      if (video.currentTime >= REVEAL_AT) beginReveal();
    });
    video.addEventListener("pause", function () {
      /* توقّف غير مقصود قبل الانتقال (مقاطعة صوتية على iPhone): محاولة استئناف واحدة ثم الانتقال */
      if (!started || revealing || finished || video.ended) return;
      if (!resumeTried) {
        resumeTried = true;
        var again = video.play();
        if (again && typeof again.catch === "function") again.catch(function () { beginReveal(); });
        window.setTimeout(function () { if (!revealing && video.paused) beginReveal(); }, 600);
      } else {
        beginReveal();
      }
    });
    video.addEventListener("ended", beginReveal);
    /* مع وسوم <source> يقع الخطأ على الوسم نفسه لا على الفيديو (video.error يبقى فارغاً):
       جهازٌ لا يفكّ الصيغة أو ملفٌّ لم يصل يكشف الواجهة فوراً بدل انتظار الحارس */
    function onMediaError() {
      mediaFailed = true;
      if (started) failedPlayback();
      else ready();
    }
    video.addEventListener("error", onMediaError);
    Array.prototype.forEach.call(video.querySelectorAll("source"), function (source) {
      source.addEventListener("error", onMediaError);
    });

    window.setTimeout(ready, READY_FALLBACK_MS);
    /* Video & audio preload lazily on first knock to keep initial load fast */

    /* لقطات المعرض والاختبارات: تخطّي الفيديو مباشرة إلى الرواق */
    if (/[?&]autoopen=1/.test(location.search)) {
      revealing = true;
      finished = true;
      gate.classList.add("is-finished");
      invite.classList.add("visible");
      invite.setAttribute("aria-hidden", "false");
      document.body.classList.remove("locked");
      document.body.classList.add("is-open");
      heroVideo.start();
      window.setTimeout(revealHero, 60);
      afterOpen();
    }
  }

  function revealHero() {
    document.querySelectorAll(".hero-reveal").forEach(function (element, index) {
      element.style.transitionDelay = 120 + index * 120 + "ms";
      window.requestAnimationFrame(function () { element.classList.add("is-visible"); });
    });
  }

  /* ما يلزمه أن تكون الدعوة مرئية (قياسات حقيقية) */
  var opened = false;
  function afterOpen() {
    if (opened) return;
    opened = true;
    window.requestAnimationFrame(function () {
      setupTimeline();
      setupReveal();
    });
  }

  /* ============================================================
     كرمة الياسمين: ساقٌ تُرسم، وأوراقٌ وزهورٌ تتفتّح على طولها
     ============================================================ */
  function vineNode(kind, x, y, size, angle, delay) {
    var group = document.createElementNS(SVG_NS, "g");
    group.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")" + (kind === "leaf" ? " rotate(" + angle.toFixed(1) + ")" : ""));
    var use = document.createElementNS(SVG_NS, "use");
    var w = kind === "leaf" ? size * .46 : size;
    use.setAttribute("href", kind === "leaf" ? "#yjLeaf" : "#yjFlower");
    use.setAttribute("x", (-w / 2).toFixed(1));
    use.setAttribute("y", (kind === "leaf" ? -size : -size / 2).toFixed(1));
    use.setAttribute("width", w.toFixed(1));
    use.setAttribute("height", size.toFixed(1));
    use.setAttribute("class", kind === "leaf" ? "vine__leaf" : "vine__flower");
    use.style.setProperty("--d", delay.toFixed(2) + "s");
    if (kind !== "leaf") use.style.setProperty("--rot", Math.round(Math.random() * 70) + "deg");
    group.append(use);
    return { group: group, use: use };
  }

  /* يوزّع الأوراق والزهور على مسار الساق ويعيد قائمتها مع موضع كلٍّ منها على الطول */
  function dressVine(svg, path, opts) {
    var length = path.getTotalLength();
    var nodes = [];
    var leafGap = opts.leafGap || 18;
    var flowerEvery = opts.flowerEvery || 4;
    var side = 1;
    var count = 0;
    for (var at = opts.start || 8; at < length - 4; at += leafGap + Math.random() * 6) {
      var p = path.getPointAtLength(at);
      var q = path.getPointAtLength(Math.min(length, at + 1));
      var tangent = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
      var delay = (opts.delayBase || 0) + (opts.duration || 0) * (at / length);
      count += 1;
      if (count % flowerEvery === 0) {
        var flower = vineNode("flower", p.x, p.y, opts.flower * (.8 + Math.random() * .45), 0, delay + .25);
        nodes.push({ at: at, el: flower.use, group: flower.group, flower: true });
      } else {
        var leaf = vineNode("leaf", p.x, p.y, opts.leaf * (.8 + Math.random() * .4), tangent + 90 + side * 55, delay);
        nodes.push({ at: at, el: leaf.use, group: leaf.group });
        side = -side;
      }
    }
    /* الأوراق أولاً ثم الزهور فوقها */
    nodes.filter(function (n) { return !n.flower; }).forEach(function (n) { svg.append(n.group); });
    nodes.filter(function (n) { return n.flower; }).forEach(function (n) { svg.append(n.group); });
    path.style.setProperty("--len", length.toFixed(1));
    return { length: length, nodes: nodes };
  }

    function setupComplimentsVine() {
    var vine = byId("complimentsVine");
    var sec = byId("programSection");
    if (!vine) return;
    vine.classList.remove("is-grown");
    if (REDUCED_MOTION) {
      vine.classList.add("is-grown");
      return;
    }
    if ("IntersectionObserver" in window && sec) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            vine.classList.add("is-grown");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12 });
      observer.observe(sec);
    } else {
      window.setTimeout(function () { vine.classList.add("is-grown"); }, 400);
    }
  }

  function setupArchVine() {
    var svg = byId("archVine");
    if (!svg) return;
    svg.classList.remove("is-grown");

    // Remove any previously generated drops or groups to prevent duplicates
    var oldDrops = svg.querySelectorAll(".vine__stem--drop");
    oldDrops.forEach(function (d) { d.remove(); });
    var oldGroups = svg.querySelectorAll("g");
    oldGroups.forEach(function (g) { g.remove(); });

    // Target the main arch stem
    var path = svg.querySelector(".vine__main-stem") || svg.querySelector("path:not(.vine__stem--drop)") || svg.querySelector(".vine__stem");
    if (!path) return;
    path.setAttribute("class", "vine__stem vine__main-stem");

    /* Two drops hanging from the arch shoulders */
    [[34, 78, 1], [326, 78, -1]].forEach(function (spec) {
      var drop = document.createElementNS(SVG_NS, "path");
      drop.setAttribute("class", "vine__stem vine__stem--drop");
      drop.setAttribute("d", "M" + spec[0] + " " + spec[1] + " c " + (spec[2] * 12) + " 12, " + (spec[2] * -4) + " 26, " + (spec[2] * 6) + " 42");
      svg.insertBefore(drop, path);
      dressVine(svg, drop, { leafGap: 11, leaf: 14, flower: 16, flowerEvery: 3, duration: .9, delayBase: 1.5, start: 6 });
    });
    dressVine(svg, path, { leafGap: 15, leaf: 19, flower: 22, flowerEvery: 3, duration: 2.4, start: 6 });

    if (REDUCED_MOTION) { svg.classList.add("is-grown"); return; }

    function triggerGrow() {
      if (svg.classList.contains("is-grown")) return;
      window.setTimeout(function () {
        svg.classList.add("is-grown");
      }, 100);
    }

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          triggerGrow();
          io.disconnect();
        });
      }, { threshold: 0.15 });
      io.observe(svg);
    } else {
      triggerGrow();
    }

    var onScroll = function () {
      var rect = svg.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.9 && rect.bottom > 0) {
        triggerGrow();
        window.removeEventListener("scroll", onScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.setTimeout(onScroll, 600);
  }

  /* ---------- RSVP & WhatsApp Integration ---------- */
  function setupRsvp() {
    var form = byId("da3wa-rsvp-form");
    var rsvpSection = byId("da3wa-rsvp");
    if (!form || !rsvpSection) return;

    var attPills = rsvpSection.querySelectorAll("#da3wa-att .pill");
    var selectedAtt = "yes";
    attPills.forEach(function (pill) {
      pill.addEventListener("click", function () {
        attPills.forEach(function (p) { p.setAttribute("aria-pressed", "false"); });
        pill.setAttribute("aria-pressed", "true");
        selectedAtt = pill.getAttribute("data-v") || "yes";
      });
    });

    var guestsDisplay = byId("da3wa-guests");
    var minusBtn = byId("da3wa-minus");
    var plusBtn = byId("da3wa-plus");
    var compCount = 0;
    if (minusBtn && guestsDisplay) {
      minusBtn.addEventListener("click", function () {
        if (compCount > 0) {
          compCount--;
          guestsDisplay.textContent = compCount;
        }
      });
    }
    if (plusBtn && guestsDisplay) {
      plusBtn.addEventListener("click", function () {
        if (compCount < 20) {
          compCount++;
          guestsDisplay.textContent = compCount;
        }
      });
    }

    var errEl = byId("da3wa-err");
    var formWrap = byId("da3wa-form-wrap");
    var AV = ["var(--gold, #b8955a)", "var(--olive, #6f7a45)", "#d9c49a", "var(--gold-deep, #8d703b)", "var(--gold-light, #e8d4a6)"];

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (errEl) errEl.textContent = "";

      var guestName = (form.guest_name ? form.guest_name.value : "").trim();
      if (!guestName) {
        if (errEl) errEl.textContent = "Please enter your name.";
        return;
      }
      var message = (form.message ? form.message.value : "").trim();
      var attLabel = selectedAtt === "yes" ? "Attending with joy! ✨" : (selectedAtt === "no" ? "Regretfully cannot attend 🙏" : "Tentatively Attending");

      var groomName = (CONFIG && CONFIG.groom) || "Mufeed";
      var brideName = (CONFIG && CONFIG.bride) || "Shimna";
      var waPhone = ((CONFIG && CONFIG.rsvpWhatsApp) || "").replace(/[^\d]/g, "");

      var waLines = [
        "🌸 *Wedding RSVP*",
        "🤵👰 *Couple:* " + groomName + " & " + brideName,
        "📅 *Date:* Monday, 19 April 2027 (12 Dul Qa'dha) · 5:00 PM",
        "📍 *Venue:* The Flora by Sunflower Resort, Arnathod Junction, Kollya Madhur.",
        "━━━━━━━━━━━━━━━━━━",
        "👤 *Guest Name:* " + guestName,
        "✨ *Attendance:* " + attLabel,
        "👥 *Accompanying Guests:* " + compCount,
        message ? ("💌 *Wishes:* " + message) : "💌 *Wishes:* Warmest congratulations to the lovely couple!",
        "━━━━━━━━━━━━━━━━━━",
        "Sent via Digital Wedding Invitation"
      ];
      var waText = waLines.join("\n");
      var waUrl = (waPhone ? "https://wa.me/" + waPhone : "https://wa.me/") + "?text=" + encodeURIComponent(waText);

      window.open(waUrl, "_blank");

      if (message) {
        if (typeof window.__addGuestWish === "function") {
          window.__addGuestWish({ name: guestName, relation: "Guest", message: message, mine: true });
        }
      }

      if (formWrap) {
        var waHint = waPhone
          ? "Your response has been prepared for WhatsApp."
          : "Choose a contact on WhatsApp to share your RSVP.";
        formWrap.innerHTML = '<div class="ok">' +
          '<div class="emoji">🌸</div>' +
          '<h3>Thank you for your RSVP!</h3>' +
          '<p class="sub">' + waHint + '</p>' +
          '<a href="' + waUrl + '" target="_blank" rel="noopener" class="gold-button" style="display:inline-flex; margin-top:14px; font-size:14px; padding:10px 22px; text-decoration:none;">Open WhatsApp Again →</a>' +
          '</div>';
      }

      if (typeof celebrate === "function") {
        celebrate();
      }
    });
  }

  /* كرمة البرنامج: تتسلّق مع التمرير، وكل فقرة تبلغها تتفتّح زهرتها */
  function setupTimeline() {
    var wrap = byId("timelineWrap");
    var list = byId("programList");
    var svg = byId("timelineVine");
    if (!wrap || !list || !svg || !list.children.length || byId("programSection").hidden) return;
    var items = Array.from(list.children);
    var vine = null;
    var stem = null;
    var target = 0, current = 0, animating = false;
    var builtHeight = 0;

    function build() {
      var height = Math.max(40, Math.round(wrap.getBoundingClientRect().height));
      /* شريط عنوان iPhone يطلق resize مع كل تمرير: لا نعيد رسم الكرمة (فتتبدّل أوراقها
         العشوائية تحت عين الضيف) إلا إن تغيّر طول البرنامج فعلاً */
      if (vine && Math.abs(height - builtHeight) < 3) return;
      builtHeight = height;
      svg.replaceChildren();
      svg.setAttribute("viewBox", "0 0 44 " + height);
      svg.setAttribute("height", String(height));
      var d = "M22 0";
      var y = 0;
      var flip = 1;
      while (y < height) {
        var next = Math.min(height, y + 64);
        d += " C " + (22 + flip * 14) + " " + (y + 20) + ", " + (22 + flip * 14) + " " + (next - 20) + ", 22 " + next;
        flip = -flip;
        y = next;
      }
      var track = document.createElementNS(SVG_NS, "path");
      track.setAttribute("class", "timeline__track-bg");
      track.setAttribute("d", d);
      stem = document.createElementNS(SVG_NS, "path");
      stem.setAttribute("class", "vine__stem");
      stem.setAttribute("d", d);
      svg.append(track, stem);
      vine = dressVine(svg, stem, { leafGap: 22, leaf: 17, flower: 15, flowerEvery: 5, duration: 0, start: 14 });
      stem.style.strokeDasharray = vine.length.toFixed(1);
      paint(current);
    }

    function paint(progress) {
      if (!vine || !stem) return;
      var reached = vine.length * progress;
      stem.style.strokeDashoffset = (vine.length - reached).toFixed(1);
      vine.nodes.forEach(function (node) { node.el.classList.toggle("is-on", node.at <= reached); });
      var wrapRect = wrap.getBoundingClientRect();
      var tip = wrapRect.height * progress;
      items.forEach(function (item) {
        var r = item.getBoundingClientRect();
        item.classList.toggle("is-passed", tip >= r.top - wrapRect.top + r.height / 2 - 6);
      });
    }

    function measure() {
      var rect = wrap.getBoundingClientRect();
      var focus = window.innerHeight * .62;
      /* الكرمة لا تنكمش إذا عاد الضيف للأعلى: ما تفتّح يبقى متفتّحاً */
      target = Math.max(target, Math.min(1, (focus - rect.top) / Math.max(1, rect.height)));
      if (REDUCED_MOTION) { current = target; paint(current); return; }
      if (!animating) { animating = true; window.requestAnimationFrame(step); }
    }
    function step() {
      current += (target - current) * .14;
      if (Math.abs(target - current) < .002) current = target;
      paint(current);
      if (current !== target) window.requestAnimationFrame(step); else animating = false;
    }

    build();
    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () { build(); measure(); }, 160);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { build(); measure(); });
    window.addEventListener("scroll", measure, { passive: true });
    measure();
  }

  function setupReveal() {
    var sections = Array.from(document.querySelectorAll(".reveal-section"));
    if (!("IntersectionObserver" in window)) {
      sections.forEach(function (section) { section.classList.add("is-visible"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: .1, rootMargin: "0px 0px -6%" });
    sections.forEach(function (section) { observer.observe(section); });
  }

  /* ذرّات نورٍ تطفو في الضوء (أعمدة متفرّقة كي لا تغطي النص) */
  function addMotes(container, count, topMax) {
    if (!container || REDUCED_MOTION) return;
    var columns = [4, 12, 22, 34, 50, 66, 78, 88, 96];
    for (var index = 0; index < count; index += 1) {
      var mote = document.createElement("i");
      var column = columns[index % columns.length];
      mote.style.left = Math.max(1, Math.min(99, column + (Math.random() * 8 - 4))) + "%";
      mote.style.top = (3 + Math.random() * topMax) + "%";
      mote.style.setProperty("--s", (1.6 + Math.random() * 2.8) + "px");
      mote.style.setProperty("--t", (3.2 + Math.random() * 4) + "s");
      mote.style.setProperty("--delay", (Math.random() * 5) + "s");
      container.append(mote);
    }
  }

  /* ياسمين يتساقط ويتقلّب — زهور كاملة وبتلات مفردة */
  function addJasmine(container, count, sizes) {
    if (!container || REDUCED_MOTION) return;
    for (var index = 0; index < count; index += 1) {
      var piece = document.createElement("i");
      if (index % 3 === 2) piece.className = "is-petal";
      piece.style.setProperty("--x", (2 + Math.random() * 96) + "%");
      piece.style.setProperty("--w", (sizes[0] + Math.random() * (sizes[1] - sizes[0])) + "px");
      piece.style.setProperty("--t", (12 + Math.random() * 10) + "s");
      piece.style.setProperty("--delay", (-Math.random() * 22) + "s");
      piece.style.setProperty("--drift", (Math.random() * 110 - 55) + "px");
      container.append(piece);
    }
  }

  function addGatePetals(container, count) {
    if (!container || REDUCED_MOTION) return;
    for (var index = 0; index < count; index += 1) {
      var petal = document.createElement("i");
      petal.style.setProperty("--x", (4 + Math.random() * 92) + "%");
      petal.style.setProperty("--w", (6 + Math.random() * 5) + "px");
      petal.style.setProperty("--t", (10 + Math.random() * 8) + "s");
      petal.style.setProperty("--delay", (-Math.random() * 16) + "s");
      petal.style.setProperty("--drift", (Math.random() * 70 - 35) + "px");
      container.append(petal);
    }
  }

  /* عبير الياسمين: خيوطٌ بيضاء رفيعة تتصاعد من شجيرات الدرج */
  function addScent(container) {
    if (!container || REDUCED_MOTION) return;
    var spots = [["3%", "70%"], ["13%", "77%"], ["78%", "71%"], ["88%", "78%"]];
    spots.forEach(function (spot, index) {
      var svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("viewBox", "0 0 70 150");
      svg.style.left = spot[0];
      svg.style.top = spot[1];
      var path = document.createElementNS(SVG_NS, "path");
      var bend = index % 2 ? -1 : 1;
      path.setAttribute("d", "M35 150 C " + (35 - 24 * bend) + " 120, " + (35 + 26 * bend) + " 98, 35 70 S " + (35 - 26 * bend) + " 22, " + (35 + 8 * bend) + " 0");
      path.style.setProperty("--t", (6 + Math.random() * 3) + "s");
      path.style.setProperty("--delay", (index * 1.6) + "s");
      svg.append(path);
      container.append(svg);
    });
  }


  fillContent();
  setupHostsFit();
  setupGateNames();
  setupCountdown();
  setupArchVine();
  setupComplimentsVine();
  setupRsvp();
  addMotes(byId("gateMotes"), 16, 88);
  addMotes(byId("heroMotes"), 24, 70);
  addMotes(byId("dialMotes"), 12, 80);
  addGatePetals(byId("gatePetals"), 9);
  addJasmine(byId("heroJasmine"), 13, [13, 22]);
  addJasmine(byId("pageDrift"), 9, [11, 17]);
  addScent(byId("heroScent"));
  // Defer non-critical ambient loops slightly until after initial paint
  setupHeroVideo();
  loadKnock();
  setupEntrance();

  var musicButton = byId("musicButton");
  if (musicButton) {
    var lastMusicToggle = 0;
    var handleMusicToggle = function (event) {
      if (event) {
        event.preventDefault();
        event.stopPropagation();
      }
      var now = Date.now();
      if (now - lastMusicToggle < 300) return;
      lastMusicToggle = now;
      toggleMusic();
    };
    musicButton.addEventListener("click", handleMusicToggle);
    musicButton.addEventListener("touchend", handleMusicToggle, { passive: false });
  }

  // Universal audio play guarantee on user gesture (iOS / Android / Desktop)
  var ensureAudioPlays = function () {
    var audio = byId("da3wa-audio");
    if (audio) {
      if (window.__da3waShouldPlayMusic && audio.paused) {
        audio.play().catch(function () {});
      }
    }
  };
  window.addEventListener("click", ensureAudioPlays, { passive: true });
  window.addEventListener("touchstart", ensureAudioPlays, { passive: true });
  window.addEventListener("scroll", ensureAudioPlays, { passive: true });
})();


/* ============================================================
   تفاعلات الرواق: لمسةٌ تنثر الياسمين،
   برعمٌ يتفتّح تحت الإصبع عن همسة العروسين، وزخّة ياسمين بعد تأكيد الحضور.
   كل تفاعل مستقل ويتعطّل بهدوء إن غاب عنصره أو طُلب تقليل الحركة.
   ============================================================ */
(function () {
  "use strict";

  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function byId(id) { return document.getElementById(id); }
  var hero = byId("hero");
  var burstLayer = byId("heroBurst");

  /* ---------- نثر الياسمين من نقطة اللمس ---------- */
  function scatter(layer, x, y, flowers, sparks) {
    if (!layer || REDUCED) return;
    for (var i = 0; i < flowers; i += 1) {
      var piece = document.createElement("i");
      if (i % 4 === 3) piece.className = "is-petal";
      var angle = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.5;
      var distance = 50 + Math.random() * 110;
      piece.style.left = x + "px";
      piece.style.top = y + "px";
      piece.style.setProperty("--dx", (Math.cos(angle) * distance).toFixed(1) + "px");
      piece.style.setProperty("--dy", (Math.sin(angle) * distance).toFixed(1) + "px");
      piece.style.setProperty("--fall", (170 + Math.random() * 190).toFixed(0) + "px");
      piece.style.setProperty("--r", (Math.random() * 540 - 270).toFixed(0) + "deg");
      piece.style.setProperty("--w", (18 + Math.random() * 16).toFixed(1) + "px");
      piece.style.setProperty("--t", (1.9 + Math.random() * 1.1).toFixed(2) + "s");
      layer.append(piece);
      window.setTimeout(piece.remove.bind(piece), 3300);
    }
    for (var k = 0; k < sparks; k += 1) {
      var spark = document.createElement("b");
      var a = Math.random() * Math.PI * 2;
      var d = 20 + Math.random() * 60;
      spark.style.left = x + "px";
      spark.style.top = y + "px";
      spark.style.setProperty("--dx", (Math.cos(a) * d).toFixed(1) + "px");
      spark.style.setProperty("--dy", (Math.sin(a) * d).toFixed(1) + "px");
      layer.append(spark);
      window.setTimeout(spark.remove.bind(spark), 1000);
    }
    /* سقفٌ للعناصر الحيّة كي لا تثقل الهواتف الضعيفة عند النقر المتكرّر */
    while (layer.children.length > 140) layer.firstChild.remove();
  }

  var hint = byId("jasmineHint");
  if (hero && burstLayer && !REDUCED) {
    var pressed = false, moved = 0, downX = 0, downY = 0;
    hero.addEventListener("pointerdown", function (event) {
      if (event.target.closest("a, button")) return;
      pressed = true; moved = 0; downX = event.clientX; downY = event.clientY;
    });
    hero.addEventListener("pointermove", function (event) {
      if (pressed) moved += Math.abs(event.clientX - downX) + Math.abs(event.clientY - downY);
    });
    hero.addEventListener("pointerup", function (event) {
      if (!pressed) return;
      pressed = false;
      if (moved > 14 || event.target.closest("a, button")) return;
      var rect = hero.getBoundingClientRect();
      scatter(burstLayer, event.clientX - rect.left, event.clientY - rect.top, 14, 10);
      if (hint) hint.classList.add("is-done");
    });
    hero.addEventListener("pointercancel", function () { pressed = false; });
    if (hint) {
      hint.addEventListener("click", function () {
        var rect = hero.getBoundingClientRect();
        var names = hero.querySelector(".hero__names");
        var box = names ? names.getBoundingClientRect() : null;
        var x = box ? box.left - rect.left + box.width / 2 : rect.width / 2;
        var y = box ? box.top - rect.top + box.height / 2 : rect.height * .35;
        scatter(burstLayer, x, y, 22, 14);
        window.setTimeout(function () { scatter(burstLayer, x - rect.width * .22, y + 40, 10, 6); }, 220);
        window.setTimeout(function () { scatter(burstLayer, x + rect.width * .22, y + 30, 10, 6); }, 420);
        hint.classList.add("is-done");
      });
    }
  } else if (hint) {
    hint.hidden = true;
  }

  /* (لا عمق يتبع الفأرة أو ميل الهاتف — أُلغي بطلب كرار: الواجهة ثابتة تحت النص) */

  /* ---------- البرعم: ضغطٌ مطوّل يفتّحه بتلةً بتلة عن همسة العروسين ---------- */
  var bud = byId("budBox");
  var budButton = byId("budButton");
  var budFlower = byId("budFlower");
  var budRing = byId("budRing");
  var budCaption = byId("budCaption");
  if (bud && budButton && budFlower) {
    var HOLD_MS = REDUCED ? 300 : 1500;
    var openness = 0, holding = false, bloomed = false, last = 0, running = false;
    var paintBud = function () {
      budFlower.style.setProperty("--open", openness.toFixed(3));
      if (budRing) budRing.style.setProperty("--open", openness.toFixed(3));
    };
    var bloom = function () {
      if (bloomed) return;
      bloomed = true;
      openness = 1;
      paintBud();
      bud.classList.add("is-open");
      budButton.setAttribute("aria-label", "تفتّح الياسمين");
      if (budCaption) budCaption.textContent = "The secret has blossomed ✿";
      var section = bud.closest("section");
      var layer = document.createElement("div");
      layer.className = "hero__burst";
      section.append(layer);
      var rect = budButton.getBoundingClientRect();
      var sectionRect = section.getBoundingClientRect();
      scatter(layer, rect.left - sectionRect.left + rect.width / 2, rect.top - sectionRect.top + rect.height / 2, 20, 14);
      window.setTimeout(function () { layer.remove(); }, 3600);
      try { if (navigator.vibrate) navigator.vibrate(18); } catch (_) {}
    };
    var tick = function (now) {
      var dt = last ? now - last : 16;
      last = now;
      if (bloomed) { running = false; return; }
      openness += (holding ? 1 : -1.6) * dt / HOLD_MS;
      openness = Math.max(0, Math.min(1, openness));
      paintBud();
      if (openness >= 1) { bloom(); running = false; return; }
      if (!holding && openness <= 0) { running = false; return; }
      window.requestAnimationFrame(tick);
    };
    var press = function (event) {
      if (bloomed) return;
      if (event && event.cancelable) event.preventDefault();
      holding = true;
      if (!running) { running = true; last = 0; window.requestAnimationFrame(tick); }
    };
    var release = function () { holding = false; if (!running && !bloomed && openness > 0) { running = true; last = 0; window.requestAnimationFrame(tick); } };
    budButton.addEventListener("pointerdown", function (event) {
      try { budButton.setPointerCapture(event.pointerId); } catch (_) {}
      press(event);
    });
    budButton.addEventListener("pointerup", release);
    budButton.addEventListener("pointercancel", release);
    budButton.addEventListener("lostpointercapture", release);
    budButton.addEventListener("contextmenu", function (event) { event.preventDefault(); });
    budButton.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); press(); }
    });
    budButton.addEventListener("keyup", function (event) {
      if (event.key === "Enter" || event.key === " ") release();
    });
    paintBud();
  }

  /* ---------- زخّة ياسمين عند تأكيد الحضور (قسم المنصّة يضيف .ok عند النجاح) ---------- */
  var rsvp = byId("da3wa-rsvp");
  function celebrate() {
    if (REDUCED) return;
    var box = document.createElement("div");
    box.className = "celebrate";
    document.body.append(box);
    for (var i = 0; i < 64; i += 1) {
      var piece = document.createElement("i");
      if (i % 3 === 2) piece.className = "is-petal";
      piece.style.setProperty("--x", (Math.random() * 100) + "%");
      piece.style.setProperty("--t", (2.6 + Math.random() * 2.2) + "s");
      piece.style.setProperty("--delay", (Math.random() * 1.2) + "s");
      piece.style.setProperty("--w", (12 + Math.random() * 14) + "px");
      piece.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      box.append(piece);
    }
    window.setTimeout(function () { box.remove(); }, 5800);
  }
  if (rsvp && "MutationObserver" in window) {
    var watcher = new MutationObserver(function () {
      if (rsvp.querySelector(".ok")) { watcher.disconnect(); celebrate(); }
    });
    watcher.observe(rsvp, { childList: true, subtree: true });
  }
})();

/* ============================================================
   Guest Wishes Chat Module
   Persists locally via localStorage (and supports optional
   shared backend via window.__INVITE__.config.wishesApiUrl).
   ============================================================ */
(function () {
  "use strict";

  var STORAGE_KEY = "ms_guest_wishes_v1";
  var LIKES_KEY = "ms_guest_wish_likes_v1";
  var OWNERS_KEY = "ms_guest_wish_owners_v1";
  var AVATAR_GRADIENTS = [
    "linear-gradient(135deg, #6f7a45, #4e5731)",
    "linear-gradient(135deg, #b8955a, #8d703b)",
    "linear-gradient(135deg, #9a7d4a, #6c5530)",
    "linear-gradient(135deg, #7d8754, #596236)"
  ];

  function byId(id) { return document.getElementById(id); }

  var form = byId("gwForm");
  var thread = byId("gwThread");
  var listEl = byId("gwMessagesList");
  var emptyNote = byId("gwEmptyNote");
  var countBadge = byId("gwCountBadge");
  var jumpCount = byId("gwJumpCount");
  var nameInput = byId("gwName");
  var relSelect = byId("gwRelation");
  var otherWrap = byId("gwOtherWrap");
  var otherInput = byId("gwRelationOther");
  var photoInput = byId("gwPhoto");
  var photoPreview = byId("gwPhotoPreview");
  var photoThumb = byId("gwPhotoThumb");
  var photoClear = byId("gwPhotoClear");
  var msgInput = byId("gwMessage");
  var errEl = byId("gwErr");
  var charEl = byId("gwChar");
  var editBanner = byId("gwEditingBanner");
  var cancelEditBtn = byId("gwCancelEdit");
  var sendBtn = byId("gwSendBtn");
  var lightbox = byId("gwLightbox");
  var lightboxImg = byId("gwLightboxImg");
  var lightboxCaption = byId("gwLightboxCaption");
  var lightboxClose = byId("gwLightboxClose");

  if (!form || !listEl || !thread) return;

  var apiUrl = (window.__INVITE__ && window.__INVITE__.config && window.__INVITE__.config.wishesApiUrl) || "";
  var pendingPhoto = "";
  var editingId = null;
  var wishes = [];
  var likedSet = {};
  var ownerTokens = {};
  var remoteAvailable = false;

  function loadOwnerTokens() {
    try {
      ownerTokens = JSON.parse(localStorage.getItem(OWNERS_KEY) || "{}") || {};
    } catch (_) {
      ownerTokens = {};
    }
  }
  function saveOwnerTokens() {
    try { localStorage.setItem(OWNERS_KEY, JSON.stringify(ownerTokens)); } catch (_) {}
  }

  function loadLikes() {
    try {
      likedSet = JSON.parse(localStorage.getItem(LIKES_KEY) || "{}") || {};
    } catch (_) {
      likedSet = {};
    }
  }
  function saveLikes() {
    try { localStorage.setItem(LIKES_KEY, JSON.stringify(likedSet)); } catch (_) {}
  }

  function loadLocalWishes() {
    try {
      var parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }
  function saveLocalWishes(items) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); } catch (_) {}
  }

  function initials(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "★";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function formatStamp(ts) {
    var d = new Date(ts);
    if (isNaN(d.getTime())) return "Just now";
    var date = d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    var time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    return date + " · " + time;
  }

  function avatarBg(name) {
    var sum = 0;
    for (var i = 0; i < String(name).length; i += 1) sum += String(name).charCodeAt(i);
    return AVATAR_GRADIENTS[sum % AVATAR_GRADIENTS.length];
  }

  function updateCounts() {
    var n = wishes.length;
    if (jumpCount) jumpCount.textContent = String(n);
    if (countBadge) {
      countBadge.textContent = n === 0 ? "Welcome" : (n === 1 ? "1 wish" : n + " wishes");
    }
    if (emptyNote) emptyNote.hidden = n > 0;
  }

  function openLightbox(src, caption) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    if (lightboxCaption) lightboxCaption.textContent = caption || "";
    lightbox.hidden = false;
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    if (lightboxImg) lightboxImg.src = "";
  }
  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox();
  });

  function renderWish(item) {
    var row = document.createElement("article");
    row.className = "gw-msg " + (item.mine ? "gw-msg--mine" : "gw-msg--other");
    row.setAttribute("data-id", item.id);

    // Avatar
    var avatar;
    if (item.photo) {
      avatar = document.createElement("button");
      avatar.type = "button";
      avatar.className = "gw-avatar gw-avatar--photo";
      avatar.setAttribute("aria-label", "View photo of " + item.name);
      var img = document.createElement("img");
      img.src = item.photo;
      img.alt = item.name;
      avatar.appendChild(img);
      avatar.addEventListener("click", function () {
        var cap = item.name + (item.relation ? " · " + item.relation : "");
        openLightbox(item.photo, cap);
      });
    } else {
      avatar = document.createElement("div");
      avatar.className = "gw-avatar";
      avatar.setAttribute("aria-hidden", "true");
      avatar.style.background = avatarBg(item.name);
      avatar.textContent = initials(item.name);
    }

    // Bubble
    var bubble = document.createElement("div");
    bubble.className = "gw-bubble";

    var meta = document.createElement("div");
    meta.className = "gw-meta";
    var nameEl = document.createElement("span");
    nameEl.className = "gw-name";
    nameEl.textContent = item.name;
    meta.appendChild(nameEl);

    if (item.relation) {
      var pill = document.createElement("span");
      pill.className = "gw-pill";
      pill.textContent = item.relation;
      meta.appendChild(pill);
    }
    if (item.mine) {
      var youPill = document.createElement("span");
      youPill.className = "gw-pill gw-pill--you";
      youPill.textContent = "You";
      meta.appendChild(youPill);
    }

    var textEl = document.createElement("p");
    textEl.className = "gw-text";
    textEl.textContent = item.message;

    bubble.appendChild(meta);
    bubble.appendChild(textEl);

    if (item.reply) {
      var replyBox = document.createElement("div");
      replyBox.className = "gw-reply";
      var replyLabel = document.createElement("small");
      replyLabel.textContent = "Reply from Mufeed & Shimna";
      var replyText = document.createElement("span");
      replyText.textContent = item.reply;
      replyBox.appendChild(replyLabel);
      replyBox.appendChild(replyText);
      bubble.appendChild(replyBox);
    }

    // Footer bar (like, edit/delete, timestamp, checkmarks)
    var foot = document.createElement("div");
    foot.className = "gw-foot";

    var likeBtn = document.createElement("button");
    likeBtn.type = "button";
    var liked = !!likedSet[item.id];
    var likeCount = Number(item.likes || 0) + (liked && !remoteAvailable ? 1 : 0);
    likeBtn.className = "gw-like" + (liked ? " is-liked" : "");
    likeBtn.setAttribute("aria-pressed", liked ? "true" : "false");
    likeBtn.setAttribute("aria-label", liked ? "Unlike wish" : "Like wish");
    var heart = document.createElement("span");
    heart.className = "gw-heart";
    heart.textContent = liked ? "♥" : "♡";
    likeBtn.appendChild(heart);
    if (likeCount > 0) {
      var countTxt = document.createElement("span");
      countTxt.textContent = String(likeCount);
      likeBtn.appendChild(countTxt);
    }
    likeBtn.addEventListener("click", function () {
      var nextLiked = !likedSet[item.id];
      var delta = nextLiked ? 1 : -1;
      likedSet[item.id] = nextLiked;
      saveLikes();
      if (remoteAvailable && apiUrl && window.fetch) {
        item.likes = Math.max(0, (Number(item.likes) || 0) + delta);
        renderAll();
        fetch(apiUrl, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "like", id: item.id, delta: delta })
        }).then(function (r) { return r.ok ? r.json() : null; }).then(function (data) {
          if (data && data.wish) {
            item.likes = data.wish.likes;
            renderAll();
          }
        }).catch(function () {});
      } else {
        renderAll();
      }
    });
    foot.appendChild(likeBtn);

    if (item.mine) {
      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "gw-act-btn";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", function () {
        startEdit(item);
      });
      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "gw-act-btn gw-act-btn--del";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", function () {
        var delId = item.id;
        var token = ownerTokens[delId] || "";
        wishes = wishes.filter(function (w) { return w.id !== delId; });
        delete likedSet[delId];
        delete ownerTokens[delId];
        saveLocalWishes(wishes);
        saveLikes();
        saveOwnerTokens();
        if (editingId === delId) stopEdit();
        renderAll();
        if (remoteAvailable && apiUrl && window.fetch && token) {
          fetch(apiUrl + "?id=" + encodeURIComponent(delId), {
            method: "DELETE",
            headers: { "x-owner-token": token }
          }).catch(function () {});
        }
      });
      foot.appendChild(editBtn);
      foot.appendChild(delBtn);
    }

    var footRight = document.createElement("span");
    footRight.className = "gw-foot-right";
    var timeEl = document.createElement("span");
    timeEl.className = "gw-time";
    timeEl.textContent = formatStamp(item.createdAt) + (item.edited ? " (edited)" : "");
    footRight.appendChild(timeEl);
    if (item.mine) {
      var ticks = document.createElement("span");
      ticks.className = "gw-ticks";
      ticks.setAttribute("aria-hidden", "true");
      ticks.textContent = "✓✓";
      footRight.appendChild(ticks);
    }
    foot.appendChild(footRight);

    bubble.appendChild(foot);
    row.appendChild(avatar);
    row.appendChild(bubble);
    return row;
  }

  function renderAll() {
    listEl.textContent = "";
    wishes.forEach(function (item) {
      listEl.appendChild(renderWish(item));
    });
    updateCounts();
  }

  function scrollToLatest() {
    window.requestAnimationFrame(function () {
      thread.scrollTop = thread.scrollHeight;
    });
  }

  function syncChar() {
    if (charEl && msgInput) charEl.textContent = msgInput.value.length + " / 500";
  }

  function autoGrow() {
    if (!msgInput) return;
    msgInput.style.height = "auto";
    msgInput.style.height = Math.min(112, Math.max(40, msgInput.scrollHeight)) + "px";
  }

  function setPhotoPreview(dataUrl) {
    pendingPhoto = dataUrl || "";
    if (!photoPreview || !photoThumb) return;
    if (pendingPhoto) {
      photoThumb.src = pendingPhoto;
      photoPreview.hidden = false;
    } else {
      photoThumb.src = "";
      photoPreview.hidden = true;
      if (photoInput) photoInput.value = "";
    }
  }

  function startEdit(item) {
    editingId = item.id;
    nameInput.value = item.name || "";
    var preset = ["Family", "Friend", "Cousin", "Brother", "Sister", "Colleague", "Neighbour"];
    if (!item.relation) {
      relSelect.value = "";
      otherWrap.hidden = true;
      otherInput.value = "";
    } else if (preset.indexOf(item.relation) !== -1) {
      relSelect.value = item.relation;
      otherWrap.hidden = true;
      otherInput.value = "";
    } else {
      relSelect.value = "__other";
      otherWrap.hidden = false;
      otherInput.value = item.relation;
    }
    msgInput.value = item.message || "";
    setPhotoPreview(item.photo || "");
    if (editBanner) editBanner.hidden = false;
    syncChar();
    autoGrow();
    msgInput.focus();
  }

  function stopEdit() {
    editingId = null;
    if (editBanner) editBanner.hidden = true;
    form.reset();
    otherWrap.hidden = true;
    setPhotoPreview("");
    syncChar();
    autoGrow();
    if (errEl) errEl.textContent = "";
  }

  function compressImage(file, cb) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var max = 120;
        var canvas = document.createElement("canvas");
        canvas.width = max;
        canvas.height = max;
        var ctx = canvas.getContext("2d");
        var scale = Math.max(max / img.width, max / img.height);
        var w = img.width * scale;
        var h = img.height * scale;
        ctx.drawImage(img, (max - w) / 2, (max - h) / 2, w, h);
        try {
          cb(canvas.toDataURL("image/jpeg", 0.78));
        } catch (_) {
          cb("");
        }
      };
      img.onerror = function () { cb(""); };
      img.src = ev.target.result;
    };
    reader.onerror = function () { cb(""); };
    reader.readAsDataURL(file);
  }

  function addWishRecord(data) {
    var payload = {
      name: String(data.name || "").trim().slice(0, 60),
      relation: String(data.relation || "").trim().slice(0, 32),
      message: String(data.message || "").trim().slice(0, 500),
      photo: data.photo || ""
    };
    if (!payload.name || !payload.message) return null;

    var tempEntry = {
      id: "w_" + Date.now() + "_" + Math.floor(Math.random() * 10000),
      name: payload.name,
      relation: payload.relation,
      message: payload.message,
      photo: payload.photo,
      likes: 0,
      mine: data.mine !== false,
      createdAt: Date.now()
    };
    wishes.push(tempEntry);
    saveLocalWishes(wishes);
    renderAll();
    scrollToLatest();

    if (apiUrl && window.fetch) {
      fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (res) {
          if (res && res.wish && res.wish.id) {
            remoteAvailable = true;
            if (res.ownerToken) {
              ownerTokens[res.wish.id] = res.ownerToken;
              saveOwnerTokens();
            }
            wishes = wishes.map(function (w) {
              if (w.id !== tempEntry.id) return w;
              return Object.assign({}, res.wish, { mine: true });
            });
            saveLocalWishes(wishes);
            renderAll();
          }
        })
        .catch(function () {});
    }
    return tempEntry;
  }

  window.__addGuestWish = function (data) {
    return addWishRecord(data || {});
  };

  // Wire events
  relSelect.addEventListener("change", function () {
    otherWrap.hidden = relSelect.value !== "__other";
    if (!otherWrap.hidden) otherInput.focus();
  });

  if (photoInput) {
    photoInput.addEventListener("change", function () {
      var file = photoInput.files && photoInput.files[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) {
        if (errEl) errEl.textContent = "Please choose an image under 8 MB.";
        photoInput.value = "";
        return;
      }
      compressImage(file, function (url) {
        if (url) setPhotoPreview(url);
        if (errEl) errEl.textContent = "";
      });
    });
  }
  if (photoClear) photoClear.addEventListener("click", function () { setPhotoPreview(""); });
  if (cancelEditBtn) cancelEditBtn.addEventListener("click", stopEdit);

  document.querySelectorAll(".gw-chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      msgInput.value = chip.getAttribute("data-wish") || chip.textContent;
      syncChar();
      autoGrow();
      msgInput.focus();
    });
  });

  msgInput.addEventListener("input", function () {
    syncChar();
    autoGrow();
  });
  msgInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (form.requestSubmit) form.requestSubmit();
      else if (sendBtn) sendBtn.click();
    }
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (errEl) errEl.textContent = "";
    var name = nameInput.value.trim();
    var msg = msgInput.value.trim();
    var rel = relSelect.value === "__other" ? otherInput.value.trim() : relSelect.value;

    if (!name) {
      if (errEl) errEl.textContent = "Please enter your name.";
      nameInput.focus();
      return;
    }
    if (!msg) {
      if (errEl) errEl.textContent = "Please write a short wish or dua.";
      msgInput.focus();
      return;
    }

    if (editingId) {
      var targetId = editingId;
      var editToken = ownerTokens[targetId] || "";
      wishes = wishes.map(function (w) {
        if (w.id !== targetId) return w;
        return Object.assign({}, w, {
          name: name,
          relation: rel,
          message: msg,
          photo: pendingPhoto,
          edited: true
        });
      });
      saveLocalWishes(wishes);
      stopEdit();
      renderAll();
      if (remoteAvailable && apiUrl && window.fetch && editToken) {
        fetch(apiUrl, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "edit",
            id: targetId,
            ownerToken: editToken,
            name: name,
            relation: rel,
            message: msg,
            photo: pendingPhoto
          })
        }).catch(function () {});
      }
      return;
    }

    addWishRecord({ name: name, relation: rel, message: msg, photo: pendingPhoto, mine: true });
    msgInput.value = "";
    setPhotoPreview("");
    syncChar();
    autoGrow();
  });

  // Initial load: try shared API first, gracefully fall back to localStorage
  loadLikes();
  loadOwnerTokens();
  wishes = loadLocalWishes();
  renderAll();

  if (apiUrl && window.fetch) {
    fetch(apiUrl)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (remote) {
        if (Array.isArray(remote)) {
          remoteAvailable = true;
          wishes = remote.map(function (w) {
            return Object.assign({}, w, { mine: !!ownerTokens[w.id] });
          });
          renderAll();
        }
      })
      .catch(function () {});
  }

  // Hide corner floating buttons on mobile while Guest Wishes chat is in view
  var gwSec = byId("guestWishesSection");
  if (gwSec && "IntersectionObserver" in window) {
    var gwObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        document.body.classList.toggle("gw-in-view", entry.isIntersecting);
      });
    }, { threshold: 0.12 });
    gwObserver.observe(gwSec);
  }
})();

/* ============================================================
   Interactive 2D Animated Road Map (Kasaragod / Mogral Puthur / Kumbla / Cherkala)
   Geographically accurate NH-66 -> Vidyanagar -> Madhur Rd -> The Flora.
   ============================================================ */
(function () {
  "use strict";

  var card = document.getElementById("routeMapCard");
  if (!card) return;

  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DEST_NAME = "The Flora";
  var DEST_QUERY = "The+Flora+by+Sunflower+Resort+Arnathod+Junction+Kollya+Madhur";

  var ROUTES = {
    kasaragod: {
      label: "Kasaragod",
      query: "Kasaragod,+Kerala",
      meta: "🚗 ~8 km · ~18 min drive",
      note: "Via Vidyanagar → Madhur Road",
      dur: 2800
    },
    mogralputhur: {
      label: "Mogral Puthur",
      query: "Mogral+Puthur,+Kasaragod,+Kerala",
      meta: "🚗 ~6 km · ~12 min drive",
      note: "Via Mogral Puthur – Madhur Road",
      dur: 2600
    },
    kumbla: {
      label: "Kumbla",
      query: "Kumbla,+Kerala",
      meta: "🚗 ~15 km · ~26 min drive",
      note: "Via NH-66 → Kasaragod → Vidyanagar → Madhur Rd",
      dur: 3400
    },
    cherkala: {
      label: "Cherkala",
      query: "Cherkala,+Kerala",
      meta: "🚗 ~11 km · ~20 min drive",
      note: "Via NH-66 → Vidyanagar → Madhur Road",
      dur: 3100
    }
  };

  var baseLine = document.getElementById("routeBaseLine");
  var progressLine = document.getElementById("routeProgressLine");
  var vehicle = document.getElementById("routeVehicle");
  var destGroup = document.getElementById("routeDest");
  var sparkGroup = document.getElementById("routeArrivalSpark");
  var infoLabel = document.getElementById("routeInfoLabel");
  var infoMeta = document.getElementById("routeInfoMeta");
  var infoNote = document.getElementById("routeInfoNote");
  var replayBtn = document.getElementById("routeReplayBtn");
  var dirBtn = document.getElementById("routeDirectionsBtn");
  var originPills = Array.from(document.querySelectorAll("#routeOriginPills .route-pill"));
  var mapNodes = Array.from(document.querySelectorAll(".route-node"));

  var activeOrigin = "kasaragod";
  var rafId = 0;

  function updateUI() {
    var originData = ROUTES[activeOrigin];
    originPills.forEach(function (btn) {
      var on = btn.getAttribute("data-origin") === activeOrigin;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    mapNodes.forEach(function (node) {
      node.classList.toggle("is-selected", node.getAttribute("data-node") === activeOrigin);
    });
    infoLabel.textContent = originData.label + " → " + DEST_NAME;
    infoMeta.textContent = originData.meta;
    infoNote.textContent = originData.note;
    if (dirBtn) {
      dirBtn.href = "https://www.google.com/maps/dir/?api=1&origin=" + originData.query + "&destination=" + DEST_QUERY + "&travelmode=driving";
    }
  }

  function playRoute() {
    if (rafId) window.cancelAnimationFrame(rafId);
    var pathEl = document.getElementById("rp-" + activeOrigin);
    if (!pathEl) return;

    var d = pathEl.getAttribute("d");
    baseLine.setAttribute("d", d);
    progressLine.setAttribute("d", d);
    updateUI();

    destGroup.classList.remove("is-arrived");
    sparkGroup.classList.remove("is-on");

    var totalLen = pathEl.getTotalLength();
    progressLine.style.strokeDasharray = totalLen.toFixed(1);

    function placeAt(t) {
      var dist = Math.max(0, Math.min(totalLen, totalLen * t));
      var p = pathEl.getPointAtLength(dist);
      var ahead = pathEl.getPointAtLength(Math.min(totalLen, dist + 2));
      var behind = pathEl.getPointAtLength(Math.max(0, dist - 2));
      var angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * (180 / Math.PI);
      vehicle.setAttribute("transform", "translate(" + p.x.toFixed(1) + ", " + p.y.toFixed(1) + ") rotate(" + angle.toFixed(1) + ")");
      progressLine.style.strokeDashoffset = (totalLen - dist).toFixed(1);
    }

    if (REDUCED) {
      placeAt(1);
      destGroup.classList.add("is-arrived");
      return;
    }

    var duration = ROUTES[activeOrigin].dur || 3200;
    var start = 0;

    function step(now) {
      if (!start) start = now;
      var raw = Math.min(1, (now - start) / duration);
      var eased = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
      placeAt(eased);
      if (raw < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        rafId = 0;
        destGroup.classList.add("is-arrived");
        void sparkGroup.offsetWidth;
        sparkGroup.classList.add("is-on");
        infoMeta.textContent = ROUTES[activeOrigin].meta + " · Arrived ✿";
      }
    }

    placeAt(0);
    rafId = window.requestAnimationFrame(step);
  }

  originPills.forEach(function (btn) {
    btn.addEventListener("click", function () {
      activeOrigin = btn.getAttribute("data-origin") || "kasaragod";
      playRoute();
    });
  });
  mapNodes.forEach(function (node) {
    node.addEventListener("click", function () {
      activeOrigin = node.getAttribute("data-node") || "kasaragod";
      playRoute();
    });
  });
  if (replayBtn) {
    replayBtn.addEventListener("click", playRoute);
  }

  // Initial static frame
  updateUI();
  var initPath = document.getElementById("rp-kasaragod");
  if (initPath) {
    var d0 = initPath.getAttribute("d");
    baseLine.setAttribute("d", d0);
    progressLine.setAttribute("d", d0);
    var p0 = initPath.getPointAtLength(0);
    vehicle.setAttribute("transform", "translate(" + p0.x.toFixed(1) + ", " + p0.y.toFixed(1) + ")");
  }

  // Auto-play smoothly once scrolled into view
  var autoPlayed = false;
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting || autoPlayed) return;
        autoPlayed = true;
        playRoute();
        io.disconnect();
      });
    }, { threshold: 0.35 });
    io.observe(card);
  } else {
    playRoute();
  }
})();
