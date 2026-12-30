// Student portal in Turkish and Russian (English stays the default).
// The language follows the website's choice (localStorage "eof_lang") or the device language.
// Works by translating the page's text as it is drawn, so the portal code stays in English.
// What teachers and students write (chat, feedback, diary, bios), names, badge and rank names
// and anything in English-learning content are never translated.

const KEY = "eof_lang";
export function portalLang() {
  let l = null; try { l = localStorage.getItem(KEY); } catch (e) { }
  l = (l || navigator.language || "en").slice(0, 2).toLowerCase();
  return ["tr", "ru"].includes(l) ? l : "en";
}
const LANG = portalLang();

// ---------------- exact phrases ----------------
const T = {
  tr: {
    "Student Portal": "Öğrenci Portalı", "Website": "Web sitesi", "Log out": "Çıkış yap", "← Back to website": "← Web sitesine dön",
    "Log in": "Giriş yap", "Email": "E-posta", "Password": "Şifre", "Forgot your password?": "Şifrenizi mi unuttunuz?",
    "Welcome back": "Tekrar hoş geldiniz", "Log in to see your student details, lesson days and attendance.": "Öğrenci bilgilerinizi, ders günlerinizi ve devamınızı görmek için giriş yapın.",
    "New student? Your teacher creates your account and you'll receive an email to set your password.": "Yeni öğrenci misiniz? Hesabınızı öğretmeniniz oluşturur; şifrenizi belirlemeniz için size bir e-posta gelir.",
    "Are you a teacher?": "Öğretmen misiniz?", "Teacher Login": "Öğretmen Girişi", "Questions?": "Sorunuz mu var?", "Message us on WhatsApp": "Bize WhatsApp'tan yazın", "message us on WhatsApp": "bize WhatsApp'tan yazın",
    "Privacy Policy": "Gizlilik Politikası", "Loading your account…": "Hesabınız yükleniyor…",
    "Your account isn't available right now": "Hesabınız şu anda kullanılamıyor",
    "Your student record may not be ready yet, or your portal access may be paused. Please contact your teacher or": "Öğrenci kaydınız henüz hazır olmayabilir veya portal erişiminiz durdurulmuş olabilir. Lütfen öğretmeninizle iletişime geçin ya da",
    "MY ACCOUNT": "HESABIM", "My Account": "Hesabım", "Hello,": "Merhaba,", "Change my avatar": "Avatarımı değiştir", "Choose your avatar": "Avatarınızı seçin",
    "Female": "Kadın", "Male": "Erkek", "Gender": "Cinsiyet", "Save": "Kaydet", "Close": "Kapat", "Cancel": "İptal",
    "STUDENT NUMBER": "ÖĞRENCİ NUMARASI", "Student number": "Öğrenci numarası", "Download my student card (PDF)": "Öğrenci kartımı indir (PDF)",
    "Chat": "Sohbet", "Ask a question or send a photo of your homework or a document.": "Soru sorun ya da ödevinizin fotoğrafını veya bir belge gönderin.",
    "🏫 The school": "🏫 Okul", "The school": "Okul", "Your teacher": "Öğretmeniniz", "Write a message…": "Bir mesaj yazın…", "Send": "Gönder", "Message": "Mesaj",
    "Send a photo or document": "Fotoğraf veya belge gönder", "Seen": "Görüldü", "Today": "Bugün", "Yesterday": "Dün", "Tomorrow": "Yarın",
    "We also email you at your login address when your teacher or the school sends you something.": "Öğretmeniniz veya okul size bir şey gönderdiğinde, giriş e-posta adresinize de bildirim gelir.",
    "🔔 Turn on alerts on this device": "🔔 Bu cihazda bildirimleri aç", "Notifications": "Bildirimler", "Mark all as read": "Tümünü okundu say", "No notifications yet.": "Henüz bildirim yok.",
    "Chat is being switched on — please try again a little later.": "Sohbet açılıyor — lütfen biraz sonra tekrar deneyin.",
    "No messages yet.": "Henüz mesaj yok.",
    "My progress": "İlerlemem", "Speaking (1:1)": "Konuşma (birebir)", "School — English Ahead (Units)": "Okul — English Ahead (Üniteler)", "Full course": "Tam kurs",
    "After your lessons your teacher can send you badges and feedback. They'll appear here.": "Derslerinizden sonra öğretmeniniz size rozet ve geri bildirim gönderebilir. Burada görünecekler.",
    "My certificates": "Sertifikalarım", "Download PDF": "PDF indir", "🎓 Download certificate (PDF)": "🎓 Sertifikayı indir (PDF)", "Preparing your PDF…": "PDF'iniz hazırlanıyor…",
    "My points & badges": "Puanlarım ve rozetlerim", "Freedom Points": "Freedom Puanı", "FREEDOM POINTS": "FREEDOM PUANI", "My badges": "Rozetlerim", "Not yet": "Henüz değil", "Recent activity": "Son etkinlikler",
    "Messages from my teacher": "Öğretmenimden mesajlar", "You can reply to any comment, badge or result.": "Her yoruma, rozete veya sonuca yanıt verebilirsiniz.",
    "Reply": "Yanıtla", "Answer": "Yanıt", "Write your reply…": "Yanıtınızı yazın…", "Congratulations!": "Tebrikler!",
    "Certificate": "Sertifika", "Badge": "Rozet", "Stamp": "Damga", "Result": "Sonuç", "Comment": "Yorum", "Milestone": "Başarı", "Update": "Güncelleme",
    "My timetable": "Ders programım", "Next lesson:": "Sonraki ders:", "Homework": "Ödev", "Homework:": "Ödev:", "New words:": "Yeni kelimeler:",
    "Changes to your timetable": "Ders programınızdaki değişiklikler", "Extra lesson": "Ek ders", "Moved": "Taşındı", "another day": "başka bir gün",
    "Your lesson days haven't been set yet. Your teacher will add them soon.": "Ders günleriniz henüz belirlenmedi. Öğretmeniniz yakında ekleyecek.",
    "lessons. We'll email you a reminder on the morning of each lesson and about 10 minutes before it starts.": "derse katıldınız. Her ders günü sabah ve dersten yaklaşık 10 dakika önce size e-posta ile hatırlatma göndereceğiz.",
    "lesson. We'll email you a reminder on the morning of each lesson and about 10 minutes before it starts.": "derse katıldınız. Her ders günü sabah ve dersten yaklaşık 10 dakika önce size e-posta ile hatırlatma göndereceğiz.",
    "lessons.": "derse katıldınız.", "lesson.": "derse katıldınız.",
    "My lesson diary": "Ders günlüğüm", "What you covered in each lesson, new words and homework.": "Her derste neler işlediğiniz, yeni kelimeler ve ödevler.",
    "My teacher": "Öğretmenim", "My details": "Bilgilerim", "Full name": "Ad soyad", "Course & level": "Kurs ve seviye", "Date of birth": "Doğum tarihi",
    "City / country": "Şehir / ülke", "Occupation": "Meslek", "Date of registration": "Kayıt tarihi", "Lesson days": "Ders günleri", "Teacher": "Öğretmen",
    "Parent / guardian": "Veli", "My level progress": "Seviye gelişimim", "My lesson agreement": "Ders sözleşmem",
    "Your lesson agreement with English Online Forum, filled in with your details. Download it, read it, sign the last page and send a copy back to the school by email or WhatsApp.": "English Online Forum ile ders sözleşmeniz, bilgilerinizle doldurulmuş olarak. İndirin, okuyun, son sayfayı imzalayın ve bir kopyasını e-posta veya WhatsApp ile okula geri gönderin.",
    "My results": "Sonuçlarım", "No results yet. Your test and exam scores will appear here.": "Henüz sonuç yok. Test ve sınav puanlarınız burada görünecek.",
    "Take the": "Giriş yapmışken", "placement test": "seviye testine girin;", "while you're logged in and your result is saved here automatically.": "sonucunuz otomatik olarak buraya kaydedilir.",
    "Open my result PDF": "Sonuç PDF'imi aç", "Open my feedback PDF": "Geri bildirim PDF'imi aç", "Your placement test feedback": "Seviye tespit sınavı geri bildiriminiz", "Your feedback is ready. Open the PDF to see your strengths, what to work on and your next steps.": "Geri bildiriminiz hazır. Güçlü yönlerinizi, üzerinde çalışmanız gerekenleri ve sonraki adımları görmek için PDF'i açın.", "Level": "Seviye", "Score": "Puan", "Skills": "Beceriler", "Passed": "Geçti", "Not passed": "Geçmedi",
    "My attendance": "Devam durumum", "Present": "Katıldı", "Absent": "Katılmadı", "Cancelled": "İptal edildi", "Rescheduled": "Ertelendi", "Not marked yet": "Henüz işaretlenmedi",
    "Attendance rate": "Devam oranı", "Date": "Tarih", "Day": "Gün", "Status": "Durum", "No lessons recorded yet.": "Henüz kayıtlı ders yok.",
    "Make-up lesson": "Telafi dersi", "Make-up": "Telafi", "make-up lesson": "telafi dersi", "double lesson": "çift ders", "Double": "Çift", "Single": "Tek", "double": "çift",
    "MY LESSON PASS": "DERS KARTIM", "lessons used": "ders kullanıldı", "In progress": "Devam ediyor", "Complete": "Tamamlandı", "Overused": "Aşıldı",
    "Enjoy your lessons!": "Derslerinizin tadını çıkarın!", "All lessons in your package are used — please speak to the school about your next package.": "Paketinizdeki tüm dersler kullanıldı — lütfen bir sonraki paketiniz için okulla görüşün.",
    "Almost finished — please speak to the school about your next package.": "Neredeyse bitti — lütfen bir sonraki paketiniz için okulla görüşün.",
    "You've had more lessons than your package — please speak to the school.": "Paketinizden daha fazla ders aldınız — lütfen okulla görüşün.",
    "Account": "Hesap", "Want to change your password? We'll email you a secure link.": "Şifrenizi değiştirmek mi istiyorsunuz? Size güvenli bir bağlantı e-postalayalım.",
    "Send password change link": "Şifre değiştirme bağlantısı gönder",
    "Your certificate has been downloaded.": "Sertifikanız indirildi.", "Your student card has been downloaded.": "Öğrenci kartınız indirildi.",
    "Couldn't create the PDF. Please check your connection and try again.": "PDF oluşturulamadı. Lütfen bağlantınızı kontrol edip tekrar deneyin.",
    "Couldn't create the PDF. Please try again.": "PDF oluşturulamadı. Lütfen tekrar deneyin.", "Try again": "Tekrar dene",
    "Mon": "Pzt", "Tue": "Sal", "Wed": "Çar", "Thu": "Per", "Fri": "Cum", "Sat": "Cmt", "Sun": "Paz",
    "My homework": "Ödevlerim", "Hand in your work here — your teacher marks it and you'll see the result.": "Ödevinizi buradan teslim edin — öğretmeniniz değerlendirir, sonucu burada görürsünüz.",
    "To do": "Yapılacak", "Handed in": "Teslim edildi", "Marked": "Değerlendirildi", "Overdue": "Süresi geçti", "Your teacher's mark": "Öğretmeninizin notu",
    "What you handed in": "Teslim ettiğiniz", "You can change it until your teacher marks it.": "Öğretmeniniz değerlendirene kadar değiştirebilirsiniz.",
    "📎 Attach a photo or file": "📎 Fotoğraf veya dosya ekle", "Hand in": "Teslim et", "Change what I handed in": "Teslim ettiğimi değiştir", "Uploading…": "Yükleniyor…", "Sending…": "Gönderiliyor…", "Opening…": "Açılıyor…",
    "Write your answer here (optional if you attach a file)": "Cevabınızı buraya yazın (dosya eklerseniz isteğe bağlı)",
    "Your homework has been handed in. 👏": "Ödeviniz teslim edildi. 👏", "Write your answer or attach a file first.": "Önce cevabınızı yazın veya bir dosya ekleyin.",
    "Couldn't hand it in. Please try again.": "Teslim edilemedi. Lütfen tekrar deneyin.", "You have 1 homework to do or check.": "Yapmanız veya kontrol etmeniz gereken 1 ödev var.",
    "📎 Attach a photo, video or file": "📎 Fotoğraf, video veya dosya ekle", "Write your answer here, or paste a link (optional if you attach a file)": "Cevabınızı buraya yazın veya bir bağlantı yapıştırın (dosya eklerseniz isteğe bağlı)",
    "Please keep this page open while your video is prepared.": "Videonuz hazırlanırken lütfen bu sayfayı açık tutun.",
    "▶ Watch video": "▶ Videoyu izle", "Loading video…": "Video yükleniyor…",
    "Sent to my teacher in chat": "Sohbette öğretmenime gönderdiklerim", "Your teacher's feedback": "Öğretmeninizin geri bildirimi",
    "React": "Tepki ver", "Change reaction": "Tepkiyi değiştir", "Remove": "Kaldır",
    "Show fewer": "Daha az göster", "Language is Freedom": "Language is Freedom"
  },
  ru: {
    "Student Portal": "Портал студента", "Website": "Сайт", "Log out": "Выйти", "← Back to website": "← Вернуться на сайт",
    "Log in": "Войти", "Email": "Эл. почта", "Password": "Пароль", "Forgot your password?": "Забыли пароль?",
    "Welcome back": "С возвращением", "Log in to see your student details, lesson days and attendance.": "Войдите, чтобы увидеть свои данные, дни занятий и посещаемость.",
    "New student? Your teacher creates your account and you'll receive an email to set your password.": "Новый студент? Аккаунт создаёт ваш преподаватель, а вам придёт письмо, чтобы задать пароль.",
    "Are you a teacher?": "Вы преподаватель?", "Teacher Login": "Вход для преподавателей", "Questions?": "Есть вопросы?", "Message us on WhatsApp": "Напишите нам в WhatsApp", "message us on WhatsApp": "напишите нам в WhatsApp",
    "Privacy Policy": "Политика конфиденциальности", "Loading your account…": "Загружаем ваш аккаунт…",
    "Your account isn't available right now": "Ваш аккаунт сейчас недоступен",
    "Your student record may not be ready yet, or your portal access may be paused. Please contact your teacher or": "Возможно, ваша карточка ещё не готова или доступ к порталу приостановлен. Свяжитесь с преподавателем или",
    "MY ACCOUNT": "МОЙ АККАУНТ", "My Account": "Мой аккаунт", "Hello,": "Здравствуйте,", "Change my avatar": "Сменить аватар", "Choose your avatar": "Выберите аватар",
    "Female": "Женский", "Male": "Мужской", "Gender": "Пол", "Save": "Сохранить", "Close": "Закрыть", "Cancel": "Отмена",
    "STUDENT NUMBER": "НОМЕР СТУДЕНТА", "Student number": "Номер студента", "Download my student card (PDF)": "Скачать студенческий билет (PDF)",
    "Chat": "Чат", "Ask a question or send a photo of your homework or a document.": "Задайте вопрос или отправьте фото домашнего задания или документ.",
    "🏫 The school": "🏫 Школа", "The school": "Школа", "Your teacher": "Ваш преподаватель", "Write a message…": "Напишите сообщение…", "Send": "Отправить", "Message": "Сообщение",
    "Send a photo or document": "Отправить фото или документ", "Seen": "Прочитано", "Today": "Сегодня", "Yesterday": "Вчера", "Tomorrow": "Завтра",
    "We also email you at your login address when your teacher or the school sends you something.": "Когда преподаватель или школа присылают вам что-то, мы также пишем на вашу почту для входа.",
    "🔔 Turn on alerts on this device": "🔔 Включить уведомления на этом устройстве", "Notifications": "Уведомления", "Mark all as read": "Отметить всё как прочитанное", "No notifications yet.": "Уведомлений пока нет.",
    "Chat is being switched on — please try again a little later.": "Чат включается — попробуйте чуть позже.",
    "No messages yet.": "Сообщений пока нет.",
    "My progress": "Мой прогресс", "Speaking (1:1)": "Разговорная практика (1:1)", "School — English Ahead (Units)": "Школа — English Ahead (разделы)", "Full course": "Полный курс",
    "After your lessons your teacher can send you badges and feedback. They'll appear here.": "После занятий преподаватель может присылать вам значки и отзывы. Они появятся здесь.",
    "My certificates": "Мои сертификаты", "Download PDF": "Скачать PDF", "🎓 Download certificate (PDF)": "🎓 Скачать сертификат (PDF)", "Preparing your PDF…": "Готовим ваш PDF…",
    "My points & badges": "Мои баллы и значки", "Freedom Points": "Баллы Freedom", "FREEDOM POINTS": "БАЛЛЫ FREEDOM", "My badges": "Мои значки", "Not yet": "Пока нет", "Recent activity": "Последние события",
    "Messages from my teacher": "Сообщения от преподавателя", "You can reply to any comment, badge or result.": "Вы можете ответить на любой комментарий, значок или результат.",
    "Reply": "Ответить", "Answer": "Ответ", "Write your reply…": "Напишите ответ…", "Congratulations!": "Поздравляем!",
    "Certificate": "Сертификат", "Badge": "Значок", "Stamp": "Отметка", "Result": "Результат", "Comment": "Комментарий", "Milestone": "Достижение", "Update": "Новость",
    "My timetable": "Моё расписание", "Next lesson:": "Следующее занятие:", "Homework": "Домашнее задание", "Homework:": "Домашнее задание:", "New words:": "Новые слова:",
    "Changes to your timetable": "Изменения в расписании", "Extra lesson": "Дополнительное занятие", "Moved": "Перенесено", "another day": "другой день",
    "Your lesson days haven't been set yet. Your teacher will add them soon.": "Дни занятий ещё не назначены. Преподаватель скоро их добавит.",
    "lessons. We'll email you a reminder on the morning of each lesson and about 10 minutes before it starts.": "(занятий). Мы напомним вам по почте утром в день занятия и примерно за 10 минут до начала.",
    "lesson. We'll email you a reminder on the morning of each lesson and about 10 minutes before it starts.": "(занятие). Мы напомним вам по почте утром в день занятия и примерно за 10 минут до начала.",
    "lessons.": "(занятий).", "lesson.": "(занятие).",
    "My lesson diary": "Дневник занятий", "What you covered in each lesson, new words and homework.": "Что вы прошли на каждом занятии, новые слова и домашние задания.",
    "My teacher": "Мой преподаватель", "My details": "Мои данные", "Full name": "Имя и фамилия", "Course & level": "Курс и уровень", "Date of birth": "Дата рождения",
    "City / country": "Город / страна", "Occupation": "Род занятий", "Date of registration": "Дата регистрации", "Lesson days": "Дни занятий", "Teacher": "Преподаватель",
    "Parent / guardian": "Родитель / опекун", "My level progress": "Мой рост по уровням", "My lesson agreement": "Мой договор на обучение",
    "Your lesson agreement with English Online Forum, filled in with your details. Download it, read it, sign the last page and send a copy back to the school by email or WhatsApp.": "Ваш договор с English Online Forum, заполненный вашими данными. Скачайте, прочитайте, подпишите последнюю страницу и отправьте копию в школу по почте или в WhatsApp.",
    "My results": "Мои результаты", "No results yet. Your test and exam scores will appear here.": "Результатов пока нет. Здесь появятся баллы за тесты и экзамены.",
    "Take the": "Пройдите", "placement test": "тест на уровень,", "while you're logged in and your result is saved here automatically.": "войдя в аккаунт, — и результат сохранится здесь автоматически.",
    "Open my result PDF": "Открыть мой результат (PDF)", "Open my feedback PDF": "Открыть мой отзыв (PDF)", "Your placement test feedback": "Отзыв о вашем тесте на определение уровня", "Your feedback is ready. Open the PDF to see your strengths, what to work on and your next steps.": "Ваш отзыв готов. Откройте PDF, чтобы увидеть сильные стороны, над чем работать и следующие шаги.", "Level": "Уровень", "Score": "Баллы", "Skills": "Навыки", "Passed": "Сдано", "Not passed": "Не сдано",
    "My attendance": "Моя посещаемость", "Present": "Был(а)", "Absent": "Пропуск", "Cancelled": "Отменено", "Rescheduled": "Перенесено", "Not marked yet": "Ещё не отмечено",
    "Attendance rate": "Посещаемость", "Date": "Дата", "Day": "День", "Status": "Статус", "No lessons recorded yet.": "Занятий пока нет.",
    "Make-up lesson": "Отработка", "Make-up": "Отработка", "make-up lesson": "отработка", "double lesson": "двойное занятие", "Double": "Двойное", "Single": "Одинарное", "double": "двойное",
    "MY LESSON PASS": "МОЙ АБОНЕМЕНТ", "lessons used": "занятий использовано", "In progress": "Идёт", "Complete": "Завершён", "Overused": "Превышен",
    "Enjoy your lessons!": "Приятных занятий!", "All lessons in your package are used — please speak to the school about your next package.": "Все занятия из пакета использованы — обратитесь в школу насчёт следующего пакета.",
    "Almost finished — please speak to the school about your next package.": "Пакет почти закончился — обратитесь в школу насчёт следующего.",
    "You've had more lessons than your package — please speak to the school.": "У вас было больше занятий, чем в пакете, — пожалуйста, обратитесь в школу.",
    "Account": "Аккаунт", "Want to change your password? We'll email you a secure link.": "Хотите сменить пароль? Мы пришлём защищённую ссылку на почту.",
    "Send password change link": "Отправить ссылку для смены пароля",
    "Your certificate has been downloaded.": "Сертификат скачан.", "Your student card has been downloaded.": "Студенческий билет скачан.",
    "Couldn't create the PDF. Please check your connection and try again.": "Не удалось создать PDF. Проверьте подключение и попробуйте снова.",
    "Couldn't create the PDF. Please try again.": "Не удалось создать PDF. Попробуйте снова.", "Try again": "Попробовать снова",
    "Mon": "Пн", "Tue": "Вт", "Wed": "Ср", "Thu": "Чт", "Fri": "Пт", "Sat": "Сб", "Sun": "Вс",
    "My homework": "Мои домашние задания", "Hand in your work here — your teacher marks it and you'll see the result.": "Сдавайте работы здесь — преподаватель проверит их, и вы увидите оценку.",
    "To do": "Сделать", "Handed in": "Сдано", "Marked": "Проверено", "Overdue": "Просрочено", "Your teacher's mark": "Оценка преподавателя",
    "What you handed in": "Что вы сдали", "You can change it until your teacher marks it.": "Можно изменить, пока преподаватель не проверил.",
    "📎 Attach a photo or file": "📎 Прикрепить фото или файл", "Hand in": "Сдать", "Change what I handed in": "Изменить сданную работу", "Uploading…": "Загрузка…", "Sending…": "Отправка…", "Opening…": "Открываем…",
    "Write your answer here (optional if you attach a file)": "Напишите ответ здесь (можно не писать, если прикрепили файл)",
    "Your homework has been handed in. 👏": "Домашнее задание сдано. 👏", "Write your answer or attach a file first.": "Сначала напишите ответ или прикрепите файл.",
    "Couldn't hand it in. Please try again.": "Не удалось сдать. Попробуйте снова.", "You have 1 homework to do or check.": "У вас 1 домашнее задание.",
    "📎 Attach a photo, video or file": "📎 Прикрепить фото, видео или файл", "Write your answer here, or paste a link (optional if you attach a file)": "Напишите ответ или вставьте ссылку (можно не писать, если прикрепили файл)",
    "Please keep this page open while your video is prepared.": "Пожалуйста, не закрывайте страницу, пока видео готовится.",
    "▶ Watch video": "▶ Смотреть видео", "Loading video…": "Загрузка видео…",
    "Sent to my teacher in chat": "Отправлено преподавателю в чате", "Your teacher's feedback": "Отзыв преподавателя",
    "React": "Реакция", "Change reaction": "Изменить реакцию", "Remove": "Убрать",
    "Show fewer": "Показать меньше", "Language is Freedom": "Language is Freedom"
  }
};

// ---------------- dates ----------------
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const M_TR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const M_RU = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
const M_RU_NOM = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
const SHORT_M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const D_TR = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const D_RU = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
const SD_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SD = { tr: ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"], ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"] };
const SM = { tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"], ru: ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"] };
const dayName = i => LANG === "tr" ? D_TR[i] : D_RU[i];
const month = i => LANG === "tr" ? M_TR[i] : M_RU[i];
const mi = m => MONTHS.indexOf(m), di = d => DAYS_EN.indexOf(d), smi = m => SHORT_M.indexOf(m.replace(/t$/, "")), sdi = d => SD_EN.indexOf(d);
const MRX = MONTHS.join("|"), DRX = DAYS_EN.join("|"), SMRX = "Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sept?|Oct|Nov|Dec", SDRX = SD_EN.join("|");
// "Mon 30 Nov" → "Pzt 30 Kas" / "Пн 30 ноя"
const shortDate = (d, n, m) => `${SD[LANG][sdi(d)]} ${n} ${SM[LANG][smi(m)]}`;
const replDates = t => t
  .replace(new RegExp(`\\b(${DRX}), (\\d{1,2}) (${MRX}) (\\d{4})\\b`, "g"), (_, d, n, m, y) => `${n} ${month(mi(m))} ${y}, ${dayName(di(d))}`)
  .replace(new RegExp(`\\b(\\d{1,2}) (${MRX}) (\\d{4})\\b`, "g"), (_, n, m, y) => `${n} ${month(mi(m))} ${y}`)
  .replace(new RegExp(`\\b(${SDRX}) (\\d{1,2}) (${SMRX})\\b`, "g"), (_, d, n, m) => shortDate(d, n, m))
  .replace(new RegExp(`\\b(\\d{1,2}) (${SMRX}) (\\d{4})\\b`, "g"), (_, n, m, y) => `${n} ${SM[LANG][smi(m)]} ${y}`)
  .replace(new RegExp(`\\b(${SMRX}) (\\d{4})\\b`, "g"), (_, m, y) => `${SM[LANG][smi(m)]} ${y}`)
  .replace(new RegExp(`\\b(${MRX}) (\\d{4})\\b`, "g"), (_, m, y) => `${LANG === "tr" ? M_TR[mi(m)] : M_RU_NOM[mi(m)]} ${y}`);
const replDays = t => t.replace(new RegExp(`\\b(${DRX})\\b`, "g"), (_, d) => dayName(di(d)));
const hasDate = t => new RegExp(`\\b(${MRX}|${DRX})\\b|\\b(${SMRX}) \\d{4}\\b|\\b(${SDRX}) \\d{1,2} (${SMRX})\\b|\\b\\d{1,2} (${SMRX})\\b`).test(t);

// ---------------- patterns for text with numbers / names ----------------
const P = {
  tr: [
    [/^Ask (.+) a question or send your homework\.$/, m => `${m[1]} öğretmenine soru sorun veya ödevinizi gönderin.`],
    [/^Teaches (.+)$/, m => `Verdiği dersler: ${m[1]}`],
    [/^(Today|Tomorrow) (\d{1,2}:\d{2})$/, m => `${m[1] === "Today" ? "Bugün" : "Yarın"} ${m[2]}`],
    [/^\(from (.+)\)$/, m => `(${replDates(m[1])} tarihli)`],
    [/^(\d+) more to become a (\S+)(.*)$/, m => `${m[2]} olmak için ${m[1]} puan daha${m[3]}`],
    [/^(.*?)(\d+) Freedom Points · (.+)$/, m => `${m[1]}${m[2]} Freedom Puanı · ${m[3]}`],
    [/^Times are in (.+?) \((.+?)\)\. This month you've attended$/, m => `Saatler ${m[1]} saatine göredir (${m[2]}). Bu ay`],
    [/^Times are in (.+?)\. This month you've attended$/, m => `Saatler ${m[1]} saatine göredir. Bu ay`],
    [/^(.+) time$/, m => `${m[1]} saati`],
    [/^Full month, no absences \((.+)\)$/, m => `Devamsızlıksız tam ay (${replDates(m[1])})`],
    [/^Ranks: (.+)$/, m => `Rütbeler: ${m[1]}`],
    [/^Show all (\d+) lessons$/, m => `${m[1]} dersin tümünü göster`],
    [/^(.+) · (Mr\.|Ms\.|Mrs\.) (.+) · (.+)$/, m => `${T.tr[m[1]] || m[1]} · ${m[2]} ${m[3]} · ${replDates(m[4])}`],
    [/^Download \((.+)\)$/, m => `İndir (${m[1]})`], [/^▶ Watch video (.+)$/, m => `▶ Videoyu izle ${m[1]}`], [/^from (.+)$/, m => `${m[1]} tarafından`], [/^(.+) · Watch video$/, m => `${m[1]} · Videoyu izle`], [/^Feedback on your (video|photo|recording|file): (.+)$/, m => `${{video:'Videonuz',photo:'Fotoğrafınız',recording:'Ses kaydınız',file:'Dosyanız'}[m[1]]} hakkında geri bildirim: ${m[2]}`],
    [/^You have (\d+) homework tasks to do or check\.$/, m => `Yapmanız veya kontrol etmeniz gereken ${m[1]} ödev var.`],
    [/^Due (.+)$/, m => `Teslim: ${replDates(m[1])}`],
    [/^Winter holidays: no lessons from (.+) to (.+)\. Lessons resume on (.+)\.$/, m => `Kış tatili: ${replDates(m[1])} – ${replDates(m[2])} arası ders yok. Dersler ${replDates(m[3])} tarihinde yeniden başlıyor.`]
  ],
  ru: [
    [/^Ask (.+) a question or send your homework\.$/, m => `Задайте вопрос преподавателю (${m[1]}) или отправьте домашнее задание.`],
    [/^Teaches (.+)$/, m => `Преподаёт: ${m[1]}`],
    [/^(Today|Tomorrow) (\d{1,2}:\d{2})$/, m => `${m[1] === "Today" ? "Сегодня" : "Завтра"} ${m[2]}`],
    [/^\(from (.+)\)$/, m => `(от ${replDates(m[1])})`],
    [/^(\d+) more to become a (\S+)(.*)$/, m => `Ещё ${m[1]} баллов до ранга ${m[2]}${m[3]}`],
    [/^(.*?)(\d+) Freedom Points · (.+)$/, m => `${m[1]}${m[2]} баллов Freedom · ${m[3]}`],
    [/^Times are in (.+?) \((.+?)\)\. This month you've attended$/, m => `Время указано по городу ${m[1]} (${m[2]}). В этом месяце вы посетили`],
    [/^Times are in (.+?)\. This month you've attended$/, m => `Время указано по городу ${m[1]}. В этом месяце вы посетили`],
    [/^(.+) time$/, m => `время: ${m[1]}`],
    [/^Full month, no absences \((.+)\)$/, m => `Полный месяц без пропусков (${replDates(m[1])})`],
    [/^Ranks: (.+)$/, m => `Ранги: ${m[1]}`],
    [/^Show all (\d+) lessons$/, m => `Показать все занятия (${m[1]})`],
    [/^(.+) · (Mr\.|Ms\.|Mrs\.) (.+) · (.+)$/, m => `${T.ru[m[1]] || m[1]} · ${m[2]} ${m[3]} · ${replDates(m[4])}`],
    [/^Download \((.+)\)$/, m => `Скачать (${m[1]})`], [/^▶ Watch video (.+)$/, m => `▶ Смотреть видео ${m[1]}`], [/^from (.+)$/, m => `от: ${m[1]}`], [/^(.+) · Watch video$/, m => `${m[1]} · Смотреть видео`], [/^Feedback on your (video|photo|recording|file): (.+)$/, m => `Отзыв на ${{video:'ваше видео',photo:'ваше фото',recording:'вашу запись',file:'ваш файл'}[m[1]]}: ${m[2]}`],
    [/^You have (\d+) homework tasks to do or check\.$/, m => `Домашних заданий: ${m[1]}.`],
    [/^Due (.+)$/, m => `Срок: ${replDates(m[1])}`],
    [/^Winter holidays: no lessons from (.+) to (.+)\. Lessons resume on (.+)\.$/, m => `Зимние каникулы: занятий нет с ${replDates(m[1])} по ${replDates(m[2])}. Занятия возобновятся ${replDates(m[3])}.`]
  ]
};
// Schedule summary: "Monday 18:00, Tuesday 18:00 double, Thursday 18:00 · İstanbul time"
const SCHED = new RegExp(`^((${DRX}) \\d{1,2}:\\d{2}( double)?(, )?)+( · .+ time)?$`);
function schedule(t) {
  let out = replDays(t).replace(/ double/g, " " + T[LANG].double);
  return out.replace(/ · (.+) time$/, (_, c) => LANG === "tr" ? ` · ${c} saati` : ` · время: ${c}`);
}


// Upload messages contain the file name, so they are translated piece by piece
const PIECES = {
  tr: [
    [/ Please record a shorter video \(about 1–2 minutes\), or upload it to Google Drive or YouTube and paste the link instead\./, " Lütfen daha kısa bir video çekin (yaklaşık 1–2 dakika) ya da videoyu Google Drive veya YouTube'a yükleyip bağlantısını yapıştırın."],
    [/^“(.+)” is (.+?) — too big\./, "“$1” $2 — çok büyük."],
    [/^“(.+)” is ([\d.,]+) minutes long\. Videos can be up to 3 minutes\./, "“$1” $2 dakika uzunluğunda. Videolar en fazla 3 dakika olabilir."],
    [/^“(.+)” is (.+?)\. This browser can't make videos smaller\./, "“$1” $2. Bu tarayıcı videoları küçültemiyor."],
    [/^Your browser didn't let the page prepare “(.+)”\./, "Tarayıcınız “$1” videosunun hazırlanmasına izin vermedi."],
    [/^“(.+)” couldn't be (opened as a video|made smaller on this device)\./, "“$1” işlenemedi."],
    [/^Even made smaller, “(.+)” is (.+?)\./, "Küçültüldükten sonra bile “$1” $2."],
    [/^“(.+)” is (.+?)\. The limit is 15 MB — please send a smaller file\.$/, "“$1” $2. Sınır 15 MB — lütfen daha küçük bir dosya gönderin."],
    [/^“(.+)” is (.+?)\. Files can be up to 15 MB \(videos up to 3 minutes\)\.$/, "“$1” $2. Dosyalar en fazla 15 MB olabilir (videolar en fazla 3 dakika)."],
    [/^Preparing your video… (\d+)% — please keep this page open$/, "Videonuz hazırlanıyor… %$1 — lütfen bu sayfayı açık tutun"],
    [/^Preparing video… (\d+)%$/, "Video hazırlanıyor… %$1"], [/^Uploading… (\d+)%$/, "Yükleniyor… %$1"]
  ],
  ru: [
    [/ Please record a shorter video \(about 1–2 minutes\), or upload it to Google Drive or YouTube and paste the link instead\./, " Запишите видео покороче (1–2 минуты) или загрузите его на Google Диск или YouTube и вставьте ссылку."],
    [/^“(.+)” is (.+?) — too big\./, "«$1»: $2 — слишком большой файл."],
    [/^“(.+)” is ([\d.,]+) minutes long\. Videos can be up to 3 minutes\./, "«$1» длится $2 мин. Видео может быть не длиннее 3 минут."],
    [/^“(.+)” is (.+?)\. This browser can't make videos smaller\./, "«$1»: $2. Этот браузер не умеет уменьшать видео."],
    [/^Your browser didn't let the page prepare “(.+)”\./, "Браузер не разрешил подготовить «$1»."],
    [/^“(.+)” couldn't be (opened as a video|made smaller on this device)\./, "Не удалось обработать «$1»."],
    [/^Even made smaller, “(.+)” is (.+?)\./, "Даже после уменьшения «$1»: $2."],
    [/^“(.+)” is (.+?)\. The limit is 15 MB — please send a smaller file\.$/, "«$1»: $2. Ограничение — 15 МБ, отправьте файл поменьше."],
    [/^“(.+)” is (.+?)\. Files can be up to 15 MB \(videos up to 3 minutes\)\.$/, "«$1»: $2. Файлы — до 15 МБ (видео — до 3 минут)."],
    [/^Preparing your video… (\d+)% — please keep this page open$/, "Готовим видео… $1% — не закрывайте страницу"],
    [/^Preparing video… (\d+)%$/, "Готовим видео… $1%"], [/^Uploading… (\d+)%$/, "Загрузка… $1%"]
  ]
};
function pieces(t) {
  if (!/^(“|Your browser|Even made smaller|Preparing|Uploading…)/.test(t)) return null;
  let out = t, hit = false;
  for (const [rx, r] of PIECES[LANG]) if (rx.test(out)) { out = out.replace(rx, r); hit = true; }
  return hit ? out : null;
}

// Content written by people (or names) — never translated
const SKIP = ".chat-txt, .chat-by, .chat-doc, .fd-body, .fd-replies p, #teacherBody p, .ci-main b, [data-no-i18n], .portal-brand b, #heroName, #fName, script, style";
function tr(text) {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t || !/[A-Za-z]/.test(t)) return null;
  const dict = T[LANG];
  if (dict[t] != null) return dict[t];
  const pc = pieces(t); if (pc) return pc;
  if (SCHED.test(t)) return schedule(t);
  for (const [rx, f] of P[LANG]) { const m = t.match(rx); if (m) return f(m); }
  if (hasDate(t)) { const r = replDates(t); if (r !== t) return r; if (new RegExp(`^(${DRX})$`).test(t)) return replDays(t); }
  return null;
}
function translateNode(n) {
  const p = n.parentElement; if (!p || p.closest(SKIP)) return;
  if (n.__eofDone === n.nodeValue) return;
  const out = tr(n.nodeValue);
  if (out != null) {
    const lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0];
    n.nodeValue = lead + out + trail;
  }
  n.__eofDone = n.nodeValue;
}
function translateAttrs(el) {
  if (el.closest && el.closest(SKIP)) return;
  ["placeholder", "title", "aria-label"].forEach(a => { const v = el.getAttribute(a); if (!v) return; const o = tr(v); if (o != null && o !== v) el.setAttribute(a, o); });
}
function walk(root) {
  if (root.nodeType === 3) { translateNode(root); return; }
  if (root.nodeType !== 1) return;
  translateAttrs(root);
  root.querySelectorAll("[placeholder],[title],[aria-label]").forEach(translateAttrs);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) translateNode(n);
}

// Language switch (EN / TR / RU) in the header
function mountSwitch() {
  const host = document.querySelector(".portal-top-actions"); if (!host || host.querySelector(".lang-switch")) return;
  const box = document.createElement("div"); box.className = "lang-switch"; box.setAttribute("data-no-i18n", "");
  box.innerHTML = ["en", "tr", "ru"].map(l => `<button type="button" data-lang="${l}" class="${l === LANG ? "on" : ""}" aria-label="${{ en: "English", tr: "Türkçe", ru: "Русский" }[l]}">${l.toUpperCase()}</button>`).join("");
  box.addEventListener("click", e => { const b = e.target.closest("[data-lang]"); if (!b || b.dataset.lang === LANG) return; try { localStorage.setItem(KEY, b.dataset.lang); } catch (x) { } location.reload(); });
  host.insertBefore(box, host.firstChild);
}

export function startPortalI18n() {
  const go = () => {
    mountSwitch();
    if (LANG === "en") return;
    document.documentElement.lang = LANG;
    document.title = document.title.replace("My Account", T[LANG]["My Account"]).replace("Student Login", LANG === "tr" ? "Öğrenci Girişi" : "Вход для студентов");
    walk(document.body);
    new MutationObserver(list => {
      for (const m of list) {
        if (m.type === "characterData") translateNode(m.target);
        else if (m.type === "attributes") translateAttrs(m.target);
        else m.addedNodes.forEach(walk);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label"] });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
}
startPortalI18n();
// Toasts and other messages built in code
export const t = s => (LANG === "en" ? s : (T[LANG][s] ?? s));
