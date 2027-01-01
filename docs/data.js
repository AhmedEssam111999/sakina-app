window.APP_DATA = {
  reciters: {
    alafasy: {
      name: "مشاري راشد العفاسي",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/mishary-alafasy/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://server8.mp3quran.net/afs/${String(n).padStart(3, "0")}.mp3`
    },
    minshawi: {
      name: "محمد صديق المنشاوي",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://server10.mp3quran.net/minsh/${String(n).padStart(3, "0")}.mp3`
    },
    husary: {
      name: "محمود خليل الحصري",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/mahmoud-husary/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/mahmoud-husary/r1/${String(n).padStart(3, "0")}.mp3`
    },
    abdulbasit: {
      name: "عبدالباسط عبدالصمد",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/${String(n).padStart(3, "0")}.mp3`
    },
    maher: {
      name: "ماهر المعيقلي",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/maher-muaiqly/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/maher-muaiqly/r1/${String(n).padStart(3, "0")}.mp3`
    },
    dosari: {
      name: "ياسر الدوسري",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/yasser-dosari/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/yasser-dosari/r1/${String(n).padStart(3, "0")}.mp3`
    },
    qatami: {
      name: "ناصر القطامي",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/nasser-qatami/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/nasser-qatami/r1/${String(n).padStart(3, "0")}.mp3`
    },
    ajmi: {
      name: "أحمد بن علي العجمي",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/${String(n).padStart(3, "0")}.mp3`
    },
    ghamdi: {
      name: "سعد الغامدي",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/saad-ghamdi/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/saad-ghamdi/r1/${String(n).padStart(3, "0")}.mp3`
    },
    abkar: {
      name: "إدريس أبكر",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/idrees-abkar/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/idrees-abkar/r1/${String(n).padStart(3, "0")}.mp3`
    },
    abbad: {
      name: "فارس عباد",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/fares-abbad/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/fares-abbad/r1/${String(n).padStart(3, "0")}.mp3`
    },
    luhaidan: {
      name: "محمد اللحيدان",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/${String(n).padStart(3, "0")}.mp3`
    },
    sudais: {
      name: "عبدالرحمن السديس",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/${String(n).padStart(3, "0")}.mp3`
    },
    shuraim: {
      name: "سعود الشريم",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/saud-shuraim/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/saud-shuraim/r1/${String(n).padStart(3, "0")}.mp3`
    },
    jalil: {
      name: "خالد الجليل",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/khalid-jalil/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/khalid-jalil/r1/${String(n).padStart(3, "0")}.mp3`
    },
    hudhaifi: {
      name: "علي الحذيفي",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/${String(n).padStart(3, "0")}.mp3`
    },
    ayyub: {
      name: "محمد أيوب",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/${String(n).padStart(3, "0")}.mp3`
    },
    shatri: {
      name: "أبو بكر الشاطري",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/abubakr-shatri/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/abubakr-shatri/r1/${String(n).padStart(3, "0")}.mp3`
    },
    baleela: {
      name: "بندر بليلة",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/bandar-baleela/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/bandar-baleela/r1/${String(n).padStart(3, "0")}.mp3`
    },
    yamani: {
      name: "وديع اليمني",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/wadee-yamani/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/wadee-yamani/r1/${String(n).padStart(3, "0")}.mp3`
    },
    jibreel: {
      name: "محمد جبريل",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/muhammad-jibreel/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/muhammad-jibreel/r1/${String(n).padStart(3, "0")}.mp3`
    },
    tablawi: {
      name: "محمد الطبلاوي",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/muhammad-tablawi/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/muhammad-tablawi/r1/${String(n).padStart(3, "0")}.mp3`
    },
    ismail: {
      name: "مصطفى إسماعيل",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/mustafa-ismail/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/mustafa-ismail/r1/${String(n).padStart(3, "0")}.mp3`
    },
    banna: {
      name: "محمود علي البنا",
      getPrimaryUrl: (n) => `https://cdn.mp3quran.net/audio/mahmoud-banna/r1/${String(n).padStart(3, "0")}.mp3`,
      getFallbackUrl: (n) => `https://cdn.mp3quran.net/audio/mahmoud-banna/r1/${String(n).padStart(3, "0")}.mp3`
    }
  },

  popularSurahs: [
    { number: 1, name: "الفاتحة" },
    { number: 2, name: "البقرة" },
    { number: 3, name: "آل عمران" },
    { number: 12, name: "يوسف" },
    { number: 18, name: "الكهف" },
    { number: 19, name: "مريم" },
    { number: 20, name: "طه" },
    { number: 36, name: "يس" },
    { number: 55, name: "الرحمن" },
    { number: 56, name: "الواقعة" },
    { number: 67, name: "الملك" },
    { number: 78, name: "النبأ" },
    { number: 87, name: "الأعلى" },
    { number: 112, name: "الإخلاص" }
  ],

  adhkarCategories: {
    morning: [
      { id: "m1", text: "آية الكرسي", target: 1, note: "حفظ من الشيطان حتى يمسي" },
      { id: "m2", text: "المعوذات (الإخلاص والفلق والناس)", target: 3, note: "تكفيك من كل شيء" },
      { id: "m3", text: "أصبحنا وأصبح الملك لله، والحمد لله لا إله إلا الله وحده لا شريك له", target: 1, note: "ذكر افتتاح الصباح" },
      { id: "m4", text: "اللهم إني أسألك علماً نافعاً، ورزقاً طيباً، وعملاً متقبلاً", target: 1, note: "سؤال العلم والبركة" },
      { id: "m5", text: "سيد الاستغفار: اللهم أنت ربي لا إله إلا أنت خلقتني وأنا عبدك...", target: 1, note: "مغفرة الذنوب" },
      { id: "m6", text: "بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم", target: 3, note: "حفظ وعافية" },
      { id: "m7", text: "رضيت بالله رباً، وبالإسلام ديناً، وبمحمد ﷺ نبياً", target: 3, note: "شكر ورضا" },
      { id: "m8", text: "حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم", target: 7, note: "كفاية الهموم" },
      { id: "m9", text: "يا حي يا قيوم برحمتك أستغيث أصلح لي شأني كله ولا تكلني إلى نفسي طرفة عين", target: 1, note: "توفيق وإعانة" },
      { id: "m10", text: "سبحان الله وبحمده، عدد خلقه، ورضا نفسه، وزنة عرشه، ومداد كلماته", target: 3, note: "أجر عظيم" },
      { id: "m11", text: "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير", target: 10, note: "حرز من الشيطان وعتق رقاب" },
      { id: "m12", text: "سبحان الله وبحمده", target: 100, note: "حُطت خطاياه وإن كانت مثل زبد البحر" },
      { id: "m13", text: "أستغفر الله العظيم وأتوب إليه", target: 100, note: "مغفرة وتيسير للأمر" }
    ],
    evening: [
      { id: "e1", text: "آية الكرسي", target: 1, note: "حفظ حتى يصبح" },
      { id: "e2", text: "المعوذات (الإخلاص والفلق والناس)", target: 3, note: "تكفيك من كل شيء" },
      { id: "e3", text: "أمسينا وأمسى الملك لله، والحمد لله لا إله إلا الله وحده لا شريك له", target: 1, note: "ذكر المساء" },
      { id: "e4", text: "سيد الاستغفار: اللهم أنت ربي لا إله إلا أنت...", target: 1, note: "مغفرة الذنوب" },
      { id: "e5", text: "بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم", target: 3, note: "حفظ من كل سوء" },
      { id: "e6", text: "أعوذ بكلمات الله التامات من شر ما خلق", target: 3, note: "تحصين المساء" },
      { id: "e7", text: "حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم", target: 7, note: "كفاية الهموم" },
      { id: "e8", text: "اللهم صلِّ وسلم على نبينا محمد", target: 10, note: "صلاة على النبي ﷺ" },
      { id: "e9", text: "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير", target: 10, note: "حرز من الشيطان" },
      { id: "e10", text: "سبحان الله وبحمده", target: 100, note: "حُطت خطاياه وإن كانت مثل زبد البحر" },
      { id: "e11", text: "أستغفر الله العظيم وأتوب إليه", target: 100, note: "مغفرة وتيسير للأمر" }
    ],
    afterPrayer: [
      { id: "p1", text: "أستغفر الله (3 مرات)، اللهم أنت السلام ومنك السلام تباركت يا ذا الجلال والإكرام", target: 1, note: "ختام الصلاة" },
      { id: "p2", text: "سبحان الله", target: 33, note: "تسبيح بعد الفريضة" },
      { id: "p3", text: "الحمد لله", target: 33, note: "حمد بعد الفريضة" },
      { id: "p4", text: "الله أكبر", target: 33, note: "تكبير بعد الفريضة" },
      { id: "p5", text: "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير", target: 1, note: "تمام المائة" },
      { id: "p6", text: "آية الكرسي", target: 1, note: "عقب كل مكتوبة" },
      { id: "p7", text: "اللهم أعنّي على ذكرك وشكرك وحسن عبادتك", target: 1, note: "دعاء دبر الصلاة" }
    ],
    sleep: [
      { id: "s1", text: "آية الكرسي", target: 1, note: "حافظ من الله حتى تصبح" },
      { id: "s2", text: "النفث بالمعوذات الثلاث في الكفين ومسح الجسد", target: 3, note: "سنة نبوية قبل النوم" },
      { id: "s3", text: "باسمك ربي وضعت جنبي وبك أرفعه...", target: 1, note: "دعاء الاضطجاع" },
      { id: "s4", text: "تسبيح النوم: سبحان الله (33)، الحمد لله (33)، الله أكبر (34)", target: 1, note: "قوة ونشاط في البدن" },
      { id: "s5", text: "اللهم قِني عذابك يوم تبعث عبادك", target: 3, note: "دعاء النوم" }
    ],
    tasbeeh: [
      { id: "t1", text: "سبحان الله وبحمده", target: 100, note: "حُطت خطاياه وإن كانت مثل زبد البحر" },
      { id: "t2", text: "سبحان الله وبحمده، سبحان الله العظيم", target: 33, note: "كلمتان خفيفتان على اللسان ثقيلتان في الميزان" },
      { id: "t3", text: "لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير", target: 10, note: "أجر عظيم وحرز من الشيطان" },
      { id: "t4", text: "أستغفر الله العظيم وأتوب إليه", target: 100, note: "تفريج الهم وتيسير الرزق والفهم" },
      { id: "t5", text: "لا حول ولا قوة إلا بالله", target: 33, note: "كنز من كنوز الجنة" },
      { id: "t6", text: "اللهم صلِّ وسلم وبارك على نبينا محمد", target: 50, note: "يصلي الله عليك بها عشراً" }
    ],
    studyExams: [
      { id: "se1", text: "ربِّ اشرح لي صدري، ويسّر لي أمري، واحلل عقدةً من لساني يفقهوا قولي", target: 1, note: "تيسير الفهم وانشراح الصدر قبل المذاكرة والامتحان" },
      { id: "se2", text: "اللهم لا سهل إلا ما جعلته سهلاً، وأنت تجعل الحزن إذا شئت سهلاً", target: 3, note: "لتسهيل الصعب وتذليل المسائل" },
      { id: "se3", text: "اللهم انفعني بما علمتني، وعلّمني ما ينفعني، وزدني علماً", target: 1, note: "دعاء مأثور لطلب العلم النافع والبركة" },
      { id: "se4", text: "اللهم إني أسألك علماً نافعاً، ورزقاً طيباً، وعملاً متقبلاً", target: 1, note: "توجيه النية وتوفيق الله في السعي" },
      { id: "se5", text: "اللهم إني أسألك فهم النبيين وحفظ المرسلين والملائكة المقربين، اللهم اجعل ألسنتنا عامرة بذكرك وقلوبنا بخشيتك وأسرارنا بطاعتك", target: 1, note: "استفتاح المذاكرة وطلب صفاء الذهن" },
      { id: "se6", text: "اللهم إني أستودعك ما قرأت وما حفظت وما تعلّمت، فردّه إليّ عند حاجتي إليه، إنك على كل شيء قدير", target: 1, note: "عند الانتهاء من المذاكرة لحفظ المعلومات" },
      { id: "se7", text: "رَبِّ أَدْخِلْنِي مُدْخَلَ صِدْقٍ وَأَخْرِجْنِي مُخْرَجَ صِدْقٍ وَاجْعَل لِّي مِن لَّدُنكَ سُلْطَانًا نَّصِيرًا", target: 1, note: "عند دخول قاعة الامتحان أو بدء الاختبار" },
      { id: "se8", text: "يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله ولا تكلني إلى نفسي طرفة عين", target: 3, note: "عند التشتت أو تعسّر مسألة في الامتحان" },
      { id: "se9", text: "وَمَا تَوْفِيقِي إِلَّا بِاللَّهِ ۚ عَلَيْهِ تَوَكَّلْتُ وَإِلَيْهِ أُنِيبُ", target: 3, note: "التوكل على الله وطلب التوفيق والسداد" },
      { id: "se10", text: "لا إله إلا أنت سبحانك إني كنت من الظالمين", target: 7, note: "تفريج الكرب والقلق قبل النتيجة والامتحانات" },
      { id: "se11", text: "حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم", target: 7, note: "السكينة والطمأنينة في التوفيق والنتائج" }
    ],
    repentance: [
      { id: "rep1", text: "اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك عليّ وأبوء بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت", target: 1, note: "سيد الاستغفار — من قالها موقناً بها فمات من يومه دخل الجنة" },
      { id: "rep2", text: "أستغفر الله العظيم الذي لا إله إلا هو الحي القيوم وأتوب إليه", target: 3, note: "غُفر له وإن كان فرّ من الزحف" },
      { id: "rep3", text: "رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ", target: 1, note: "دعاء أبينا آدم عليه السلام في التوبة والإنابة" },
      { id: "rep4", text: "لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ", target: 3, note: "دعوة ذي النون — لم يدعُ بها مسلم قط إلا استُجيب له" },
      { id: "rep5", text: "رَبِّ إِنِّي ظَلَمْتُ نَفْسِي فَاغْفِرْ لِي", target: 3, note: "دعاء نبي الله موسى عليه السلام لطلب المغفرة" },
      { id: "rep6", text: "اللهم اغفر لي ذنبي كلّه: دِقّه وجِلّه، وأوّله وآخره، وعلانيته وسرّه", target: 1, note: "دعاء النبي ﷺ الجامع للمغفرة" },
      { id: "rep7", text: "اللهم إني ظلمت نفسي ظلماً كثيراً، ولا يغفر الذنوب إلا أنت، فاغفر لي مغفرةً من عندك وارحمني إنك أنت الغفور الرحيم", target: 1, note: "دعاء التوبة المأثور الذي علّمه النبي ﷺ لأبي بكر الصديق" },
      { id: "rep8", text: "ربِّ اغفر لي وتب عليّ إنك أنت التواب الرحيم", target: 33, note: "سنة نبوية متواترة في الاستغفار والتوبة" }
    ],
    work: [
      { id: "w1", text: "اللهم إني أعوذ بك من الهم والحزن، والعجز والكسل، والبخل والجبن، وضلع الدين، وغلبة الرجال", target: 1, note: "دعاء النبي ﷺ للاستعاذة من الكسل والعجز والهم" },
      { id: "w2", text: "اللهم إني أسألك علماً نافعاً، ورزقاً طيباً، وعملاً متقبلاً", target: 1, note: "سنة نبوية بعد الفجر للبركة في العمل والرزق" },
      { id: "w3", text: "حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم", target: 7, note: "من قالها كفاه الله ما أهمه — صدق التوكل على الله" },
      { id: "w4", text: "يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله ولا تكلني إلى نفسي طرفة عين", target: 3, note: "تفويض الأمر كله لله وطلب الإعانة والتوفيق" },
      { id: "w5", text: "اللهم اكفني بحلالك عن حرامك، وأغنني بفضلك عمّن سواك", target: 3, note: "طلب الرزق الحلال والغنى عن الخلق" },
      { id: "w6", text: "اللهم بارك لي في وقتي وجهدي، وارزقني الإخلاص والإتقان في العمل", target: 1, note: "استحضار النية وطلب البركة والإتقان" },
      { id: "w7", text: "لا حول ولا قوة إلا بالله العلي العظيم", target: 33, note: "التبرؤ من الحول والقوة والاستعانة بالله على كل عمل" }
    ]
  },

  studyReminders: [
    "«من سلك طريقاً يلتمس فيه علماً سهّل الله له به طريقاً إلى الجنة»",
    "جدّد نيتك أن مذاكرتك عبادة وإتقان ينفع الله به.",
    "قليلٌ دائم خيرٌ من كثيرٍ منقطع — ركّز في خطوة واحدة الآن.",
    "اللهم لا سهل إلا ما جعلته سهلاً وأنت تجعل الحزن إذا شئت سهلاً."
  ]
};
