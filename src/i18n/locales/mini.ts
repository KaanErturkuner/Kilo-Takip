import type { Bundle } from '..';

/**
 * "mini" alanının metinleri: sohbet, gün raporu, yer tutucu cevaplar ve
 * tanıtım turu. Anahtarlar `mini.` ile başlar. "Mini" adı çevrilmez.
 *
 * `mini.meal.*` yalnızca GÖSTERİM içindir: kayıttaki öğün adı Türkçe kalır
 * (anahtar), Mini.tsx'teki `mealLabel` bilinen adları buraya eşler.
 */
const mini: Bundle = {
  tr: {
    'mini.greeting': 'Merhaba, ben Mini. Nasıl yardımcı olabilirim?',
    'mini.a11y.open': 'Mini yardımcıyı aç',
    'mini.a11y.openHint': 'Sürükleyerek ekranın sağ ya da sol kenarında istediğin yere taşıyabilirsin',
    'mini.a11y.close': 'Mini sohbetini kapat',
    'mini.a11y.you': 'Sen',
    'mini.a11y.typing': 'Mini yazıyor',
    'mini.input.label': "Mini'ye yaz",
    'mini.input.placeholder': 'Ne yapmak istiyorsun?',
    'mini.input.a11y': "Mini'ye mesajın",
    'mini.send': 'Gönder',

    'mini.report.morning': 'Günaydın',
    'mini.report.afternoon': 'İyi günler',
    'mini.report.evening': 'İyi akşamlar',
    'mini.report.title': '{hello}! Bugünün özeti:',
    'mini.report.waterGoal': '💧 {ml} / {goal} ml su',
    'mini.report.water': '💧 {ml} ml su',
    'mini.report.meals': '🍽️ {eaten} / {expected} kcal · {status}',
    'mini.report.pending': '{n} öğün bekliyor',
    'mini.report.mealsDone': 'öğünler tamam',
    'mini.report.noMenu': '🍽️ Menü kurulmamış',
    'mini.report.workouts': '🏋️ {done}/{total} antrenman',
    'mini.report.noWorkout': '🏋️ Bugün antrenman yok',

    'mini.done.water': '{ml} ml su eklendi',
    'mini.done.mealEaten': '{meal} yedim olarak işaretlendi',
    'mini.done.mealSkipped': '{meal} atladım olarak işaretlendi',
    'mini.done.weight': '{kg} kg kaydedildi',
    'mini.done.workoutAdd': 'antrenman planı eklendi',
    'mini.done.unknownType': 'Bu antrenman türünü tanımıyorum, kayıt açmadım.',
    'mini.done.workoutDone': 'antrenman yapıldı olarak işaretlendi',
    'mini.done.waterGoal': 'su hedefi {ml} ml yapıldı',
    'mini.done.foodAdd': '{meal}: {food} eklendi',
    'mini.done.mealSet': '{meal}: {foods} olarak değiştirildi',
    'mini.done.mealCleared': '{meal} boşaltıldı',
    'mini.done.foodRemove': '{meal}: {food} çıkarıldı',
    'mini.done.workoutRemove': 'antrenman kaldırıldı',
    'mini.done.appOpen': 'ekran açıldı',

    'mini.refusal': 'Bunu şu an yapamıyorum: isteğine uyan bir aracım yok.',
    'mini.okay': 'Tamamdır.',
    'mini.err.notConnected': 'Henüz bir yapay zekâya bağlı değilim.',
    'mini.err.rateLimited': 'Şu an çok yoğunum, birazdan tekrar dener misin?',
    'mini.err.offline': 'Sana ulaşamıyorum — bağlantını kontrol edip tekrar dener misin?',
    'mini.err.generic': 'Bir şeyler ters gitti, tekrar dener misin?',

    'mini.meal.breakfast': 'Kahvaltı',
    'mini.meal.lunch': 'Öğle',
    'mini.meal.dinner': 'Akşam',
    'mini.meal.snack': 'Ara öğün',
    'mini.meal.midMorning': 'Kuşluk',
    'mini.meal.afternoon': 'İkindi',
    'mini.meal.night': 'Gece',

    'mini.offline.empty': 'Henüz bir şey yazmadın. Ne yapmak istediğini yazabilirsin.',
    'mini.offline.understood':
      'Anladım: {what} istiyorsun. Ama henüz bir yapay zekâya bağlı değilim, bu yüzden bunu şimdilik senin adına yapamıyorum. Bağlandığımda ilk işim bu olacak.',
    'mini.offline.noted':
      'Ne istediğini not aldım, ama henüz bir yapay zekâya bağlı değilim; cevap uydurmak istemiyorum. Bağlandığımda buradan sorabileceksin.',
    'mini.hint.water': 'su eklemek',
    'mini.hint.meal': 'öğün işaretlemek',
    'mini.hint.weight': 'kilo kaydetmek',
    'mini.hint.workoutAdd': 'antrenman planı eklemek',
    'mini.hint.workoutDone': 'antrenmanı yapıldı işaretlemek',

    'mini.tour.welcome.title': 'Merhaba, ben Mini!',
    'mini.tour.welcome.text':
      'Sana uygulamayı gezdireceğim. Bazı adımlarda bir şeyi birlikte deneyeceğiz. Devam etmek için ekranın herhangi bir yerine dokun.',
    'mini.tour.home.title': 'Bugün',
    'mini.tour.home.text':
      'Günün özeti burada: kilon, su, diyet ve spor tek ekranda. Her sabah ilk buraya bakarsın.',
    'mini.tour.weight.title': 'Sabah tartısı',
    'mini.tour.weight.text':
      'Her sabah aç karnına tartıl ve kilonu buraya gir. Düne ve geçen haftaya göre farkı ben hesaplarım. Yanlış girersen "Düzelt" ile değiştirirsin.',
    'mini.tour.tiles.title': 'Günün kutucukları',
    'mini.tour.tiles.text':
      'Su, diyet ve spor. Her birine dokununca ilgili bölüm açılır; çubuklar hedefin ne kadarının dolduğunu gösterir.',
    'mini.tour.waterAdd.title': 'Su ekleyelim',
    'mini.tour.waterAdd.text':
      'Haydi deneyelim: aydınlık kutuya dokun, bir bardak su eklensin. Daha büyük kaplar yanında, özel miktar da "Kendin gir"de.',
    'mini.tour.waterUndo.title': 'Yanlış mı girdin?',
    'mini.tour.waterUndo.text':
      'Sorun değil. Bu kutuya dokununca son giriş silinir. Şimdi dene, az önce eklediğini geri al.',
    'mini.tour.dietMeals.title': 'Besin ekleyelim',
    'mini.tour.dietMeals.text':
      'Bir öğüne dokun, açılan pencerede "Besin ekle" ile listeden bir besin seç ve kaydet. Yedim / Atladım düğmeleri de öğünü tek dokunuşla işaretler.',
    'mini.tour.sportProgram.title': 'Antrenman programı',
    'mini.tour.sportProgram.text':
      'Programını buradan kurarsın: ister ben hazırlayayım, ister hareket havuzundan kendin seç. Dokun ve programını oluştur ya da düzenle.',
    'mini.tour.sport.title': 'Spor',
    'mini.tour.sport.text':
      'Takvimden bir güne dokunup antrenman planlarsın. Salona gidince "Salonda başla" ile set set ağırlık ve tekrar girersin.',
    'mini.tour.diet.title': 'Diyet',
    'mini.tour.diet.text':
      'Günün öğünleri, kalori ve makroların. Öğünü sadece o güne özel değiştirebilirsin; haftalık menün bozulmaz.',
    'mini.tour.menu.title': 'Menü',
    'mini.tour.menu.text':
      'Fotoğrafla öğün kaydı, tariflerin, başarımların ve rozetlerin, ölçüler, tahliller ve ayarlar burada.',
    'mini.tour.end.title': 'Ben hep buradayım',
    'mini.tour.end.text':
      'Bana dokunup "bir bardak su ekle" ya da "öğle yemeğine yumurta ekle" diyebilirsin. Bu turu Ayarlar’dan tekrar açabilirsin. Kolay gelsin!',
    'mini.tour.cheerTitle': 'Harika, oldu!',
    'mini.tour.cheerText': 'Gördün mü, ne kadar kolay. Sıradakine geçiyoruz…',
    'mini.tour.close': 'Turu kapat',
    'mini.tour.skipStep': 'Bu adımı geç',
    'mini.tour.tapFinish': 'Bitirmek için dokun',
    'mini.tour.tapNext': 'Devam için dokun',
  },

  en: {
    'mini.greeting': 'Hi, I’m Mini. How can I help?',
    'mini.a11y.open': 'Open the Mini assistant',
    'mini.a11y.openHint': 'Drag it anywhere along the left or right edge of the screen',
    'mini.a11y.close': 'Close Mini chat',
    'mini.a11y.you': 'You',
    'mini.a11y.typing': 'Mini is typing',
    'mini.input.label': 'Message Mini',
    'mini.input.placeholder': 'What would you like to do?',
    'mini.input.a11y': 'Your message to Mini',
    'mini.send': 'Send',

    'mini.report.morning': 'Good morning',
    'mini.report.afternoon': 'Good afternoon',
    'mini.report.evening': 'Good evening',
    'mini.report.title': '{hello}! Here’s your day so far:',
    'mini.report.waterGoal': '💧 {ml} / {goal} ml water',
    'mini.report.water': '💧 {ml} ml water',
    'mini.report.meals': '🍽️ {eaten} / {expected} kcal · {status}',
    'mini.report.pending': 'meals left: {n}',
    'mini.report.mealsDone': 'all meals logged',
    'mini.report.noMenu': '🍽️ No menu set up',
    'mini.report.workouts': '🏋️ {done}/{total} workouts',
    'mini.report.noWorkout': '🏋️ No workout today',

    'mini.done.water': 'added {ml} ml of water',
    'mini.done.mealEaten': '{meal} marked as eaten',
    'mini.done.mealSkipped': '{meal} marked as skipped',
    'mini.done.weight': 'logged {kg} kg',
    'mini.done.workoutAdd': 'workout plan added',
    'mini.done.unknownType': 'I don\'t recognize that workout type, so I didn\'t record it.',
    'mini.done.workoutDone': 'workout marked as done',
    'mini.done.waterGoal': 'water goal set to {ml} ml',
    'mini.done.foodAdd': '{meal}: added {food}',
    'mini.done.mealSet': '{meal}: changed to {foods}',
    'mini.done.mealCleared': '{meal} cleared',
    'mini.done.foodRemove': '{meal}: removed {food}',
    'mini.done.workoutRemove': 'workout removed',
    'mini.done.appOpen': 'screen opened',

    'mini.refusal': 'I can’t do that right now — I don’t have a tool for it.',
    'mini.okay': 'Done.',
    'mini.err.notConnected': 'I’m not connected to an AI yet.',
    'mini.err.rateLimited': 'I’m a bit busy right now. Could you try again in a moment?',
    'mini.err.offline': 'I can’t connect right now. Could you check your connection and try again?',
    'mini.err.generic': 'Something went wrong. Could you try again?',

    'mini.meal.breakfast': 'Breakfast',
    'mini.meal.lunch': 'Lunch',
    'mini.meal.dinner': 'Dinner',
    'mini.meal.snack': 'Snack',
    'mini.meal.midMorning': 'Morning snack',
    'mini.meal.afternoon': 'Afternoon snack',
    'mini.meal.night': 'Late snack',

    'mini.offline.empty': 'You haven’t written anything yet. Tell me what you’d like to do.',
    'mini.offline.understood':
      'Got it: you want to {what}. But I’m not connected to an AI yet, so I can’t do this for you for now. It’ll be the first thing I do once I’m connected.',
    'mini.offline.noted':
      'I’ve noted what you want, but I’m not connected to an AI yet and I don’t want to make up an answer. Once I’m connected, you can ask me here.',
    'mini.hint.water': 'add water',
    'mini.hint.meal': 'mark a meal',
    'mini.hint.weight': 'log your weight',
    'mini.hint.workoutAdd': 'add a workout plan',
    'mini.hint.workoutDone': 'mark a workout as done',

    'mini.tour.welcome.title': 'Hi, I’m Mini!',
    'mini.tour.welcome.text':
      'I’ll show you around the app. In some steps, we’ll try things out together. Tap anywhere on the screen to continue.',
    'mini.tour.home.title': 'Today',
    'mini.tour.home.text':
      'Your day at a glance: weight, water, diet and workouts on one screen. This is the first place to check each morning.',
    'mini.tour.weight.title': 'Morning weigh-in',
    'mini.tour.weight.text':
      'Weigh yourself every morning on an empty stomach and enter your weight here. I’ll work out the change since yesterday and last week. Made a typo? Fix it with “Edit”.',
    'mini.tour.tiles.title': 'Today’s tiles',
    'mini.tour.tiles.text':
      'Water, diet and workouts. Tap one to open that section; the bars show how much of your goal you’ve reached.',
    'mini.tour.waterAdd.title': 'Let’s add water',
    'mini.tour.waterAdd.text':
      'Let’s try it: tap the highlighted tile to add a glass of water. Bigger containers are right next to it, and you can enter any amount with “Enter your own”.',
    'mini.tour.waterUndo.title': 'Made a mistake?',
    'mini.tour.waterUndo.text':
      'No problem. Tapping this tile removes the last entry. Try it now and undo what you just added.',
    'mini.tour.dietMeals.title': 'Let’s add a food',
    'mini.tour.dietMeals.text':
      'Tap a meal, choose “Add food” in the window that opens, pick a food from the list and save. The Eaten / Skipped buttons mark a meal with a single tap.',
    'mini.tour.sportProgram.title': 'Workout program',
    'mini.tour.sportProgram.text':
      'This is where you set up your program: I can build it for you, or you can pick exercises from the library yourself. Tap to create or edit your program.',
    'mini.tour.sport.title': 'Workout',
    'mini.tour.sport.text':
      'Tap a day in the calendar to plan a workout. At the gym, use “Start at the gym” to log weight and reps set by set.',
    'mini.tour.diet.title': 'Diet',
    'mini.tour.diet.text':
      'Today’s meals, calories and macros. You can change a meal for just that day; your weekly menu stays the same.',
    'mini.tour.menu.title': 'Menu',
    'mini.tour.menu.text':
      'Photo meal logging, your recipes, achievements and badges, measurements, lab results and settings are all here.',
    'mini.tour.end.title': 'I’m always here',
    'mini.tour.end.text':
      'Tap me and say “add a glass of water” or “add eggs to lunch”. You can restart this tour from Settings. Enjoy!',
    'mini.tour.cheerTitle': 'Great, you did it!',
    'mini.tour.cheerText': 'See how easy that was? On to the next one…',
    'mini.tour.close': 'Close tour',
    'mini.tour.skipStep': 'Skip this step',
    'mini.tour.tapFinish': 'Tap to finish',
    'mini.tour.tapNext': 'Tap to continue',
  },

  de: {
    'mini.greeting': 'Hallo, ich bin Mini. Wie kann ich dir helfen?',
    'mini.a11y.open': 'Mini-Assistenten öffnen',
    'mini.a11y.openHint': 'Du kannst ihn an eine beliebige Stelle am linken oder rechten Bildschirmrand ziehen',
    'mini.a11y.close': 'Mini-Chat schließen',
    'mini.a11y.you': 'Du',
    'mini.a11y.typing': 'Mini schreibt',
    'mini.input.label': 'Nachricht an Mini',
    'mini.input.placeholder': 'Was möchtest du tun?',
    'mini.input.a11y': 'Deine Nachricht an Mini',
    'mini.send': 'Senden',

    'mini.report.morning': 'Guten Morgen',
    'mini.report.afternoon': 'Guten Tag',
    'mini.report.evening': 'Guten Abend',
    'mini.report.title': '{hello}! Dein Tag bisher:',
    'mini.report.waterGoal': '💧 {ml} / {goal} ml Wasser',
    'mini.report.water': '💧 {ml} ml Wasser',
    'mini.report.meals': '🍽️ {eaten} / {expected} kcal · {status}',
    'mini.report.pending': 'offene Mahlzeiten: {n}',
    'mini.report.mealsDone': 'alle Mahlzeiten erledigt',
    'mini.report.noMenu': '🍽️ Kein Menü eingerichtet',
    'mini.report.workouts': '🏋️ {done}/{total} Trainings',
    'mini.report.noWorkout': '🏋️ Heute kein Training',

    'mini.done.water': '{ml} ml Wasser hinzugefügt',
    'mini.done.mealEaten': '{meal} als gegessen markiert',
    'mini.done.mealSkipped': '{meal} als ausgelassen markiert',
    'mini.done.weight': '{kg} kg gespeichert',
    'mini.done.workoutAdd': 'Trainingsplan hinzugefügt',
    'mini.done.workoutDone': 'Training als erledigt markiert',
    'mini.done.waterGoal': 'Wasserziel auf {ml} ml gesetzt',
    'mini.done.foodAdd': '{meal}: {food} hinzugefügt',
    'mini.done.mealSet': '{meal}: geändert zu {foods}',
    'mini.done.mealCleared': '{meal} geleert',
    'mini.done.foodRemove': '{meal}: {food} entfernt',
    'mini.done.workoutRemove': 'Training entfernt',
    'mini.done.appOpen': 'Bildschirm geöffnet',

    'mini.refusal': 'Das kann ich gerade nicht: Mir fehlt das passende Werkzeug dafür.',
    'mini.okay': 'Erledigt.',
    'mini.err.notConnected': 'Ich bin noch mit keiner KI verbunden.',
    'mini.err.rateLimited': 'Ich bin gerade sehr beschäftigt. Versuchst du es gleich noch mal?',
    'mini.err.offline': 'Ich komme gerade nicht durch. Prüfst du deine Verbindung und versuchst es noch mal?',
    'mini.err.generic': 'Etwas ist schiefgelaufen. Versuchst du es noch mal?',

    'mini.meal.breakfast': 'Frühstück',
    'mini.meal.lunch': 'Mittagessen',
    'mini.meal.dinner': 'Abendessen',
    'mini.meal.snack': 'Snack',
    'mini.meal.midMorning': 'Vormittagssnack',
    'mini.meal.afternoon': 'Nachmittagssnack',
    'mini.meal.night': 'Spätsnack',

    'mini.offline.empty': 'Du hast noch nichts geschrieben. Schreib mir, was du tun möchtest.',
    'mini.offline.understood':
      'Verstanden: Du möchtest {what}. Ich bin aber noch mit keiner KI verbunden und kann das deshalb vorerst nicht für dich erledigen. Sobald ich verbunden bin, ist das mein Erstes.',
    'mini.offline.noted':
      'Ich habe notiert, was du möchtest, bin aber noch mit keiner KI verbunden und will mir keine Antwort ausdenken. Sobald ich verbunden bin, kannst du mich hier fragen.',
    'mini.hint.water': 'Wasser hinzufügen',
    'mini.hint.meal': 'eine Mahlzeit markieren',
    'mini.hint.weight': 'dein Gewicht eintragen',
    'mini.hint.workoutAdd': 'einen Trainingsplan hinzufügen',
    'mini.hint.workoutDone': 'ein Training als erledigt markieren',

    'mini.tour.welcome.title': 'Hallo, ich bin Mini!',
    'mini.tour.welcome.text':
      'Ich zeige dir die App. Bei einigen Schritten probieren wir etwas zusammen aus. Tippe irgendwo auf den Bildschirm, um weiterzumachen.',
    'mini.tour.home.title': 'Heute',
    'mini.tour.home.text':
      'Dein Tag auf einen Blick: Gewicht, Wasser, Ernährung und Training auf einem Bildschirm. Hier schaust du jeden Morgen zuerst vorbei.',
    'mini.tour.weight.title': 'Morgendliches Wiegen',
    'mini.tour.weight.text':
      'Wiege dich jeden Morgen nüchtern und trage dein Gewicht hier ein. Den Unterschied zu gestern und zur Vorwoche rechne ich aus. Vertippt? Mit „Bearbeiten“ korrigierst du es.',
    'mini.tour.tiles.title': 'Deine Tageskacheln',
    'mini.tour.tiles.text':
      'Wasser, Ernährung und Training. Tippe auf eine Kachel, um den Bereich zu öffnen; die Balken zeigen, wie viel deines Ziels erreicht ist.',
    'mini.tour.waterAdd.title': 'Wasser hinzufügen',
    'mini.tour.waterAdd.text':
      'Probier’s aus: Tippe auf die hervorgehobene Kachel, um ein Glas Wasser hinzuzufügen. Größere Gefäße findest du daneben, eine eigene Menge unter „Selbst eingeben“.',
    'mini.tour.waterUndo.title': 'Falsch eingetragen?',
    'mini.tour.waterUndo.text':
      'Kein Problem. Tippst du auf diese Kachel, wird der letzte Eintrag gelöscht. Probier es jetzt und mach den eben hinzugefügten rückgängig.',
    'mini.tour.dietMeals.title': 'Lebensmittel hinzufügen',
    'mini.tour.dietMeals.text':
      'Tippe auf eine Mahlzeit, wähle im Fenster „Lebensmittel hinzufügen“, such dir etwas aus der Liste aus und speichere. Mit den Tasten Gegessen / Ausgelassen markierst du eine Mahlzeit mit einem Tipp.',
    'mini.tour.sportProgram.title': 'Trainingsprogramm',
    'mini.tour.sportProgram.text':
      'Hier richtest du dein Programm ein: Ich kann es für dich erstellen, oder du wählst die Übungen selbst aus der Übungsbibliothek. Tippe, um dein Programm zu erstellen oder zu bearbeiten.',
    'mini.tour.sport.title': 'Training',
    'mini.tour.sport.text':
      'Tippe im Kalender auf einen Tag, um ein Training zu planen. Im Studio trägst du mit „Im Studio starten“ Satz für Satz Gewicht und Wiederholungen ein.',
    'mini.tour.diet.title': 'Ernährung',
    'mini.tour.diet.text':
      'Die Mahlzeiten des Tages, deine Kalorien und Makros. Du kannst eine Mahlzeit nur für diesen Tag ändern; dein Wochenmenü bleibt unverändert.',
    'mini.tour.menu.title': 'Menü',
    'mini.tour.menu.text':
      'Mahlzeiten per Foto erfassen, deine Rezepte, Erfolge und Abzeichen, Maße, Laborwerte und Einstellungen – alles hier.',
    'mini.tour.end.title': 'Ich bin immer da',
    'mini.tour.end.text':
      'Tippe mich an und sag zum Beispiel „Füge ein Glas Wasser hinzu“ oder „Füge Eier zum Mittagessen hinzu“. Die Tour kannst du in den Einstellungen erneut starten. Viel Erfolg!',
    'mini.tour.cheerTitle': 'Super, geschafft!',
    'mini.tour.cheerText': 'Siehst du, ganz einfach. Weiter geht’s…',
    'mini.tour.close': 'Tour beenden',
    'mini.tour.skipStep': 'Schritt überspringen',
    'mini.tour.tapFinish': 'Zum Beenden tippen',
    'mini.tour.tapNext': 'Zum Fortfahren tippen',
  },

  es: {
    'mini.greeting': 'Hola, soy Mini. ¿En qué te ayudo?',
    'mini.a11y.open': 'Abrir el asistente Mini',
    'mini.a11y.openHint': 'Arrástralo a cualquier punto del borde izquierdo o derecho de la pantalla',
    'mini.a11y.close': 'Cerrar el chat de Mini',
    'mini.a11y.you': 'Tú',
    'mini.a11y.typing': 'Mini está escribiendo',
    'mini.input.label': 'Escribe a Mini',
    'mini.input.placeholder': '¿Qué quieres hacer?',
    'mini.input.a11y': 'Tu mensaje para Mini',
    'mini.send': 'Enviar',

    'mini.report.morning': 'Buenos días',
    'mini.report.afternoon': 'Buenas tardes',
    'mini.report.evening': 'Buenas noches',
    'mini.report.title': '¡{hello}! Así va tu día:',
    'mini.report.waterGoal': '💧 {ml} / {goal} ml de agua',
    'mini.report.water': '💧 {ml} ml de agua',
    'mini.report.meals': '🍽️ {eaten} / {expected} kcal · {status}',
    'mini.report.pending': 'comidas pendientes: {n}',
    'mini.report.mealsDone': 'comidas completas',
    'mini.report.noMenu': '🍽️ No hay menú configurado',
    'mini.report.workouts': '🏋️ {done}/{total} entrenamientos',
    'mini.report.noWorkout': '🏋️ Hoy no hay entrenamiento',

    'mini.done.water': 'se añadieron {ml} ml de agua',
    'mini.done.mealEaten': '{meal} marcado como comido',
    'mini.done.mealSkipped': '{meal} marcado como saltado',
    'mini.done.weight': 'se registraron {kg} kg',
    'mini.done.workoutAdd': 'plan de entrenamiento añadido',
    'mini.done.workoutDone': 'entrenamiento marcado como hecho',
    'mini.done.waterGoal': 'objetivo de agua fijado en {ml} ml',
    'mini.done.foodAdd': '{meal}: se añadió {food}',
    'mini.done.mealSet': '{meal}: cambiado a {foods}',
    'mini.done.mealCleared': '{meal} vaciado',
    'mini.done.foodRemove': '{meal}: se quitó {food}',
    'mini.done.workoutRemove': 'entrenamiento eliminado',
    'mini.done.appOpen': 'pantalla abierta',

    'mini.refusal': 'Ahora no puedo hacerlo: no tengo una herramienta para eso.',
    'mini.okay': 'Listo.',
    'mini.err.notConnected': 'Todavía no estoy conectado a una IA.',
    'mini.err.rateLimited': 'Ahora mismo estoy muy ocupado. ¿Lo intentas de nuevo en un momento?',
    'mini.err.offline': 'No consigo conectarme. ¿Revisas tu conexión y lo intentas de nuevo?',
    'mini.err.generic': 'Algo salió mal. ¿Lo intentas de nuevo?',

    'mini.meal.breakfast': 'Desayuno',
    'mini.meal.lunch': 'Almuerzo',
    'mini.meal.dinner': 'Cena',
    'mini.meal.snack': 'Tentempié',
    'mini.meal.midMorning': 'Media mañana',
    'mini.meal.afternoon': 'Merienda',
    'mini.meal.night': 'Tentempié nocturno',

    'mini.offline.empty': 'Todavía no has escrito nada. Cuéntame qué quieres hacer.',
    'mini.offline.understood':
      'Entendido: quieres {what}. Pero todavía no estoy conectado a una IA, así que por ahora no puedo hacerlo por ti. Será lo primero que haga cuando me conecte.',
    'mini.offline.noted':
      'He tomado nota de lo que quieres, pero todavía no estoy conectado a una IA y no quiero inventarme una respuesta. Cuando me conecte, podrás preguntarme aquí.',
    'mini.hint.water': 'añadir agua',
    'mini.hint.meal': 'marcar una comida',
    'mini.hint.weight': 'registrar tu peso',
    'mini.hint.workoutAdd': 'añadir un plan de entrenamiento',
    'mini.hint.workoutDone': 'marcar un entrenamiento como hecho',

    'mini.tour.welcome.title': '¡Hola, soy Mini!',
    'mini.tour.welcome.text':
      'Te voy a enseñar la app. En algunos pasos probaremos cosas juntos. Toca cualquier parte de la pantalla para continuar.',
    'mini.tour.home.title': 'Hoy',
    'mini.tour.home.text':
      'El resumen de tu día: peso, agua, dieta y entrenamiento en una sola pantalla. Es lo primero que mirarás cada mañana.',
    'mini.tour.weight.title': 'Pesaje de la mañana',
    'mini.tour.weight.text':
      'Pésate cada mañana en ayunas y anota tu peso aquí. Yo calculo la diferencia con ayer y con la semana pasada. Si te equivocas, cámbialo con «Editar».',
    'mini.tour.tiles.title': 'Las tarjetas del día',
    'mini.tour.tiles.text':
      'Agua, dieta y entrenamiento. Toca cualquiera para abrir su sección; las barras muestran cuánto de tu objetivo llevas.',
    'mini.tour.waterAdd.title': 'Añadamos agua',
    'mini.tour.waterAdd.text':
      'Vamos a probar: toca la tarjeta iluminada para añadir un vaso de agua. Los recipientes más grandes están al lado, y una cantidad personalizada en «Introducir cantidad».',
    'mini.tour.waterUndo.title': '¿Te equivocaste?',
    'mini.tour.waterUndo.text':
      'No pasa nada. Al tocar esta tarjeta se borra el último registro. Pruébalo ahora y deshaz lo que acabas de añadir.',
    'mini.tour.dietMeals.title': 'Añadamos un alimento',
    'mini.tour.dietMeals.text':
      'Toca una comida, elige «Añadir alimento» en la ventana que se abre, selecciona un alimento de la lista y guarda. Los botones Comido / Saltado marcan la comida con un solo toque.',
    'mini.tour.sportProgram.title': 'Programa de entrenamiento',
    'mini.tour.sportProgram.text':
      'Aquí creas tu programa: puedo prepararlo yo, o puedes elegir tú los ejercicios del catálogo. Toca para crear o editar tu programa.',
    'mini.tour.sport.title': 'Deporte',
    'mini.tour.sport.text':
      'Toca un día en el calendario para planificar un entrenamiento. En el gimnasio, con «Empezar en el gimnasio» anotas peso y repeticiones serie a serie.',
    'mini.tour.diet.title': 'Dieta',
    'mini.tour.diet.text':
      'Las comidas del día, tus calorías y macros. Puedes cambiar una comida solo para ese día; tu menú semanal no se altera.',
    'mini.tour.menu.title': 'Menú',
    'mini.tour.menu.text':
      'Registro de comidas con foto, tus recetas, logros e insignias, medidas, análisis y ajustes están aquí.',
    'mini.tour.end.title': 'Siempre estoy aquí',
    'mini.tour.end.text':
      'Tócame y dime «añade un vaso de agua» o «añade huevos al almuerzo». Puedes volver a ver este recorrido desde Ajustes. ¡Ánimo!',
    'mini.tour.cheerTitle': '¡Genial, lo lograste!',
    'mini.tour.cheerText': '¿Ves qué fácil? Pasamos al siguiente…',
    'mini.tour.close': 'Cerrar recorrido',
    'mini.tour.skipStep': 'Omitir este paso',
    'mini.tour.tapFinish': 'Toca para terminar',
    'mini.tour.tapNext': 'Toca para continuar',
  },

  ar: {
    'mini.greeting': 'مرحبًا، أنا Mini. كيف يمكنني مساعدتك؟',
    'mini.a11y.open': 'فتح المساعد Mini',
    'mini.a11y.openHint': 'اسحبه إلى أي مكان على الحافة اليمنى أو اليسرى من الشاشة',
    'mini.a11y.close': 'إغلاق محادثة Mini',
    'mini.a11y.you': 'أنت',
    'mini.a11y.typing': 'Mini يكتب',
    'mini.input.label': 'اكتب إلى Mini',
    'mini.input.placeholder': 'ماذا تريد أن تفعل؟',
    'mini.input.a11y': 'رسالتك إلى Mini',
    'mini.send': 'إرسال',

    'mini.report.morning': 'صباح الخير',
    'mini.report.afternoon': 'نهارك سعيد',
    'mini.report.evening': 'مساء الخير',
    'mini.report.title': '{hello}! ملخص يومك:',
    'mini.report.waterGoal': '💧 {ml} / {goal} مل من الماء',
    'mini.report.water': '💧 {ml} مل من الماء',
    'mini.report.meals': '🍽️ {eaten} / {expected} kcal · {status}',
    'mini.report.pending': 'وجبات متبقية: {n}',
    'mini.report.mealsDone': 'اكتملت الوجبات',
    'mini.report.noMenu': '🍽️ لم يتم إعداد قائمة طعام',
    'mini.report.workouts': '🏋️ {done}/{total} تمارين',
    'mini.report.noWorkout': '🏋️ لا يوجد تمرين اليوم',

    'mini.done.water': 'تمت إضافة {ml} مل من الماء',
    'mini.done.mealEaten': 'تم تحديد {meal} كوجبة مأكولة',
    'mini.done.mealSkipped': 'تم تحديد {meal} كوجبة متروكة',
    'mini.done.weight': 'تم تسجيل {kg} كغ',
    'mini.done.workoutAdd': 'تمت إضافة خطة التمرين',
    'mini.done.workoutDone': 'تم تحديد التمرين كمنجز',
    'mini.done.waterGoal': 'تم ضبط هدف الماء على {ml} مل',
    'mini.done.foodAdd': '{meal}: تمت إضافة {food}',
    'mini.done.mealSet': '{meal}: تم التغيير إلى {foods}',
    'mini.done.mealCleared': 'تم إفراغ {meal}',
    'mini.done.foodRemove': '{meal}: تمت إزالة {food}',
    'mini.done.workoutRemove': 'تمت إزالة التمرين',
    'mini.done.appOpen': 'تم فتح الشاشة',

    'mini.refusal': 'لا أستطيع فعل ذلك الآن: ليست لديّ أداة مناسبة لطلبك.',
    'mini.okay': 'تم.',
    'mini.err.notConnected': 'لست متصلًا بالذكاء الاصطناعي بعد.',
    'mini.err.rateLimited': 'أنا مشغول جدًا الآن، هل تحاول مجددًا بعد قليل؟',
    'mini.err.offline': 'لا أستطيع الاتصال الآن. هل تتحقق من اتصالك وتحاول مجددًا؟',
    'mini.err.generic': 'حدث خطأ ما، هل تحاول مجددًا؟',

    'mini.meal.breakfast': 'الفطور',
    'mini.meal.lunch': 'الغداء',
    'mini.meal.dinner': 'العشاء',
    'mini.meal.snack': 'وجبة خفيفة',
    'mini.meal.midMorning': 'وجبة خفيفة صباحية',
    'mini.meal.afternoon': 'وجبة خفيفة بعد الظهر',
    'mini.meal.night': 'وجبة خفيفة ليلية',

    'mini.offline.empty': 'لم تكتب شيئًا بعد. اكتب لي ما تريد فعله.',
    'mini.offline.understood':
      'فهمت: تريد {what}. لكنني لست متصلًا بالذكاء الاصطناعي بعد، لذا لا أستطيع فعل ذلك نيابةً عنك حاليًا. سيكون هذا أول ما أفعله عند الاتصال.',
    'mini.offline.noted':
      'سجّلت ما تريده، لكنني لست متصلًا بالذكاء الاصطناعي بعد ولا أريد اختلاق إجابة. عندما أتصل، يمكنك أن تسألني من هنا.',
    'mini.hint.water': 'إضافة الماء',
    'mini.hint.meal': 'تحديد حالة وجبة',
    'mini.hint.weight': 'تسجيل وزنك',
    'mini.hint.workoutAdd': 'إضافة خطة تمرين',
    'mini.hint.workoutDone': 'تحديد تمرين كمنجز',

    'mini.tour.welcome.title': 'مرحبًا، أنا Mini!',
    'mini.tour.welcome.text':
      'سأعرّفك على التطبيق. في بعض الخطوات سنجرّب شيئًا معًا. المس أي مكان على الشاشة للمتابعة.',
    'mini.tour.home.title': 'اليوم',
    'mini.tour.home.text':
      'ملخص يومك هنا: الوزن والماء والنظام الغذائي والرياضة في شاشة واحدة. هذا أول ما تنظر إليه كل صباح.',
    'mini.tour.weight.title': 'وزن الصباح',
    'mini.tour.weight.text':
      'زن نفسك كل صباح على معدة فارغة وأدخل وزنك هنا. سأحسب الفرق مقارنةً بالأمس والأسبوع الماضي. إن أخطأت في الإدخال، غيّره عبر «تعديل».',
    'mini.tour.tiles.title': 'بطاقات اليوم',
    'mini.tour.tiles.text':
      'الماء والنظام الغذائي والرياضة. المس أيًّا منها لفتح القسم الخاص بها؛ وتُظهر الأشرطة مقدار ما حققته من هدفك.',
    'mini.tour.waterAdd.title': 'لنُضِف الماء',
    'mini.tour.waterAdd.text':
      'هيا نجرّب: المس البطاقة المضيئة لإضافة كوب من الماء. الأوعية الأكبر بجانبها، ويمكنك إدخال كمية مخصصة عبر «أدخلها بنفسك».',
    'mini.tour.waterUndo.title': 'أخطأت في الإدخال؟',
    'mini.tour.waterUndo.text':
      'لا مشكلة. عند لمس هذه البطاقة يُحذف آخر إدخال. جرّب الآن وتراجع عمّا أضفته للتو.',
    'mini.tour.dietMeals.title': 'لنُضِف طعامًا',
    'mini.tour.dietMeals.text':
      'المس وجبة، ثم اختر «إضافة طعام» في النافذة التي تظهر، واختر طعامًا من القائمة واحفظه. وتحدد أزرار «أكلت / تخطيت» حالة الوجبة بلمسة واحدة.',
    'mini.tour.sportProgram.title': 'برنامج التمرين',
    'mini.tour.sportProgram.text':
      'من هنا تُعدّ برنامجك: يمكنني إعداده لك، أو يمكنك اختيار التمارين بنفسك من مكتبة التمارين. المس لإنشاء برنامجك أو تعديله.',
    'mini.tour.sport.title': 'الرياضة',
    'mini.tour.sport.text':
      'المس يومًا في التقويم لتخطط لتمرين. وفي النادي، استخدم «ابدأ في النادي» لتسجيل الوزن والتكرارات مجموعةً تلو الأخرى.',
    'mini.tour.diet.title': 'الحمية',
    'mini.tour.diet.text':
      'وجبات اليوم والسعرات والعناصر الغذائية الكبرى. يمكنك تغيير وجبة لهذا اليوم فقط دون أن تتغير قائمتك الأسبوعية.',
    'mini.tour.menu.title': 'القائمة',
    'mini.tour.menu.text':
      'تسجيل الوجبات بالصور، ووصفاتك، وإنجازاتك وشاراتك، والقياسات، والتحاليل، والإعدادات، كلها هنا.',
    'mini.tour.end.title': 'أنا هنا دائمًا',
    'mini.tour.end.text':
      'المسني وقل «أضف كوب ماء» أو «أضف بيضًا إلى الغداء». يمكنك إعادة هذه الجولة من الإعدادات. بالتوفيق!',
    'mini.tour.cheerTitle': 'رائع، نجحت!',
    'mini.tour.cheerText': 'أرأيت كم هو سهل؟ ننتقل إلى الخطوة التالية…',
    'mini.tour.close': 'إغلاق الجولة',
    'mini.tour.skipStep': 'تخطَّ هذه الخطوة',
    'mini.tour.tapFinish': 'المس للإنهاء',
    'mini.tour.tapNext': 'المس للمتابعة',
  },

  zh: {
    'mini.greeting': '你好，我是 Mini。有什么可以帮你的？',
    'mini.a11y.open': '打开 Mini 助手',
    'mini.a11y.openHint': '可以拖动到屏幕左侧或右侧边缘的任意位置',
    'mini.a11y.close': '关闭 Mini 对话',
    'mini.a11y.you': '你',
    'mini.a11y.typing': 'Mini 正在输入',
    'mini.input.label': '给 Mini 发消息',
    'mini.input.placeholder': '你想做什么？',
    'mini.input.a11y': '你给 Mini 的消息',
    'mini.send': '发送',

    'mini.report.morning': '早上好',
    'mini.report.afternoon': '下午好',
    'mini.report.evening': '晚上好',
    'mini.report.title': '{hello}！今日概况：',
    'mini.report.waterGoal': '💧 饮水 {ml} / {goal} ml',
    'mini.report.water': '💧 饮水 {ml} ml',
    'mini.report.meals': '🍽️ {eaten} / {expected} kcal · {status}',
    'mini.report.pending': '还有 {n} 餐待记录',
    'mini.report.mealsDone': '各餐已完成',
    'mini.report.noMenu': '🍽️ 尚未设置菜单',
    'mini.report.workouts': '🏋️ 训练 {done}/{total}',
    'mini.report.noWorkout': '🏋️ 今天没有训练',

    'mini.done.water': '已添加 {ml} ml 饮水',
    'mini.done.mealEaten': '{meal}已标记为已吃',
    'mini.done.mealSkipped': '{meal}已标记为跳过',
    'mini.done.weight': '已记录 {kg} kg',
    'mini.done.workoutAdd': '已添加训练计划',
    'mini.done.workoutDone': '训练已标记为完成',
    'mini.done.waterGoal': '饮水目标已设为 {ml} ml',
    'mini.done.foodAdd': '{meal}：已添加{food}',
    'mini.done.mealSet': '{meal}：已改为{foods}',
    'mini.done.mealCleared': '{meal}已清空',
    'mini.done.foodRemove': '{meal}：已移除{food}',
    'mini.done.workoutRemove': '已删除训练',
    'mini.done.appOpen': '已打开页面',

    'mini.refusal': '我现在做不到：没有适合这个请求的工具。',
    'mini.okay': '好的，搞定了。',
    'mini.err.notConnected': '我还没有连接到 AI。',
    'mini.err.rateLimited': '我现在有点忙，请稍后再试一次好吗？',
    'mini.err.offline': '暂时无法连接。请检查网络后再试一次好吗？',
    'mini.err.generic': '出了点问题，请再试一次好吗？',

    'mini.meal.breakfast': '早餐',
    'mini.meal.lunch': '午餐',
    'mini.meal.dinner': '晚餐',
    'mini.meal.snack': '加餐',
    'mini.meal.midMorning': '上午加餐',
    'mini.meal.afternoon': '下午加餐',
    'mini.meal.night': '夜宵',

    'mini.offline.empty': '你还没有输入内容。告诉我你想做什么吧。',
    'mini.offline.understood':
      '明白了：你想{what}。不过我还没有连接到 AI，所以暂时无法替你完成。连接后我会第一时间处理。',
    'mini.offline.noted':
      '我记下了你的需求，但我还没有连接到 AI，不想编造答案。连接后，你就可以在这里问我了。',
    'mini.hint.water': '添加饮水',
    'mini.hint.meal': '标记一餐',
    'mini.hint.weight': '记录体重',
    'mini.hint.workoutAdd': '添加训练计划',
    'mini.hint.workoutDone': '将训练标记为完成',

    'mini.tour.welcome.title': '你好，我是 Mini！',
    'mini.tour.welcome.text': '我带你逛一逛这个应用。有些步骤我们会一起动手试试。轻点屏幕任意位置继续。',
    'mini.tour.home.title': '今天',
    'mini.tour.home.text': '这里是今日概况：体重、饮水、饮食和运动都在一个页面。每天早上先来这里看看。',
    'mini.tour.weight.title': '晨起称重',
    'mini.tour.weight.text':
      '每天早上空腹称重，并在这里输入体重。我会算出与昨天和上周相比的变化。输错了可以点“编辑”修改。',
    'mini.tour.tiles.title': '今日卡片',
    'mini.tour.tiles.text': '饮水、饮食和运动。轻点任一卡片即可打开对应板块；进度条显示目标完成了多少。',
    'mini.tour.waterAdd.title': '来记录饮水',
    'mini.tour.waterAdd.text':
      '来试试吧：轻点高亮的卡片，添加一杯水。旁边有更大的容器，自定义数量可以在“自行输入”中填写。',
    'mini.tour.waterUndo.title': '输错了？',
    'mini.tour.waterUndo.text': '没关系。轻点这张卡片会删除最后一条记录。现在试试，撤销刚才添加的那条。',
    'mini.tour.dietMeals.title': '来添加食物',
    'mini.tour.dietMeals.text':
      '轻点一餐，在弹出的窗口中选择“添加食物”，从列表中选一种食物并保存。“已吃 / 跳过”按钮可以一键标记这一餐。',
    'mini.tour.sportProgram.title': '训练计划',
    'mini.tour.sportProgram.text':
      '在这里制定你的计划：可以让我帮你安排，也可以自己从动作库里挑选动作。轻点即可创建或编辑计划。',
    'mini.tour.sport.title': '运动',
    'mini.tour.sport.text':
      '在日历中轻点某一天即可安排训练。到了健身房，用“在健身房开始”逐组记录重量和次数。',
    'mini.tour.diet.title': '饮食',
    'mini.tour.diet.text': '今天的各餐、热量和宏量营养素。你可以只修改当天的某一餐，每周菜单不会受影响。',
    'mini.tour.menu.title': '菜单',
    'mini.tour.menu.text': '拍照记录饮食、你的食谱、成就和徽章、围度、化验和设置都在这里。',
    'mini.tour.end.title': '我一直都在',
    'mini.tour.end.text':
      '点我，说“添加一杯水”或“午餐加个鸡蛋”就行。你可以在设置中重新打开这个导览。加油！',
    'mini.tour.cheerTitle': '太棒了，完成了！',
    'mini.tour.cheerText': '是不是很简单？我们继续下一步…',
    'mini.tour.close': '关闭导览',
    'mini.tour.skipStep': '跳过此步',
    'mini.tour.tapFinish': '轻点结束',
    'mini.tour.tapNext': '轻点继续',
  },

  ja: {
    'mini.greeting': 'こんにちは、Mini です。何をお手伝いしましょうか？',
    'mini.a11y.open': 'Mini アシスタントを開く',
    'mini.a11y.openHint': 'ドラッグして、画面の左右の端の好きな位置に移動できます',
    'mini.a11y.close': 'Mini のチャットを閉じる',
    'mini.a11y.you': '自分',
    'mini.a11y.typing': 'Mini が入力中',
    'mini.input.label': 'Mini にメッセージ',
    'mini.input.placeholder': '何をしたいですか？',
    'mini.input.a11y': 'Mini へのメッセージ',
    'mini.send': '送信',

    'mini.report.morning': 'おはようございます',
    'mini.report.afternoon': 'こんにちは',
    'mini.report.evening': 'こんばんは',
    'mini.report.title': '{hello}！今日のまとめです：',
    'mini.report.waterGoal': '💧 水分 {ml} / {goal} ml',
    'mini.report.water': '💧 水分 {ml} ml',
    'mini.report.meals': '🍽️ {eaten} / {expected} kcal · {status}',
    'mini.report.pending': '未記録の食事 {n} 件',
    'mini.report.mealsDone': '食事はすべて記録済み',
    'mini.report.noMenu': '🍽️ メニューが未設定です',
    'mini.report.workouts': '🏋️ トレーニング {done}/{total}',
    'mini.report.noWorkout': '🏋️ 今日はトレーニングなし',

    'mini.done.water': '水分を {ml} ml 追加しました',
    'mini.done.mealEaten': '{meal}を「食べた」にしました',
    'mini.done.mealSkipped': '{meal}を「スキップ」にしました',
    'mini.done.weight': '{kg} kg を記録しました',
    'mini.done.workoutAdd': 'トレーニング予定を追加しました',
    'mini.done.workoutDone': 'トレーニングを完了にしました',
    'mini.done.waterGoal': '水分の目標を {ml} ml にしました',
    'mini.done.foodAdd': '{meal}：{food}を追加しました',
    'mini.done.mealSet': '{meal}：{foods}に変更しました',
    'mini.done.mealCleared': '{meal}を空にしました',
    'mini.done.foodRemove': '{meal}：{food}を削除しました',
    'mini.done.workoutRemove': 'トレーニングを削除しました',
    'mini.done.appOpen': '画面を開きました',

    'mini.refusal': '今はそれができません。対応できる機能がありません。',
    'mini.okay': '完了しました。',
    'mini.err.notConnected': 'まだ AI に接続されていません。',
    'mini.err.rateLimited': '今とても混み合っています。少し時間をおいて、もう一度お試しいただけますか？',
    'mini.err.offline': '接続できません。通信状況を確認して、もう一度お試しいただけますか？',
    'mini.err.generic': '問題が発生しました。もう一度お試しいただけますか？',

    'mini.meal.breakfast': '朝食',
    'mini.meal.lunch': '昼食',
    'mini.meal.dinner': '夕食',
    'mini.meal.snack': '間食',
    'mini.meal.midMorning': '午前の間食',
    'mini.meal.afternoon': '午後の間食',
    'mini.meal.night': '夜食',

    'mini.offline.empty': 'まだ何も入力されていません。したいことを書いてください。',
    'mini.offline.understood':
      'わかりました。{what}したいのですね。ただ、まだ AI に接続されていないため、今は代わりに行うことができません。接続されたら、まずこれに対応します。',
    'mini.offline.noted':
      'ご要望はメモしましたが、まだ AI に接続されていないので、答えをでっち上げることはしません。接続されたら、ここで質問できるようになります。',
    'mini.hint.water': '水分を記録',
    'mini.hint.meal': '食事を記録',
    'mini.hint.weight': '体重を記録',
    'mini.hint.workoutAdd': 'トレーニング予定を追加',
    'mini.hint.workoutDone': 'トレーニングを完了に',

    'mini.tour.welcome.title': 'こんにちは、Mini です！',
    'mini.tour.welcome.text':
      'アプリをご案内します。いくつかのステップでは一緒に実際に操作してみましょう。画面のどこかをタップすると次に進みます。',
    'mini.tour.home.title': '今日',
    'mini.tour.home.text':
      '一日のまとめはここです。体重、水分、食事、運動がひとつの画面で確認できます。毎朝まずここをチェックしましょう。',
    'mini.tour.weight.title': '朝の体重測定',
    'mini.tour.weight.text':
      '毎朝、空腹時に体重を測ってここに入力してください。前日や先週との差は Mini が計算します。入力を間違えたら「編集」で直せます。',
    'mini.tour.tiles.title': '今日のタイル',
    'mini.tour.tiles.text':
      '水分、食事、運動です。タップするとそれぞれの画面が開きます。バーは目標の達成度を表しています。',
    'mini.tour.waterAdd.title': '水分を記録しましょう',
    'mini.tour.waterAdd.text':
      '試してみましょう。明るく表示されたタイルをタップすると、コップ1杯分の水分が追加されます。大きな容器はその隣に、好きな量は「自分で入力」から記録できます。',
    'mini.tour.waterUndo.title': '入力を間違えたら？',
    'mini.tour.waterUndo.text':
      '大丈夫です。このタイルをタップすると最後の記録が削除されます。今追加した分を取り消してみましょう。',
    'mini.tour.dietMeals.title': '食品を追加しましょう',
    'mini.tour.dietMeals.text':
      '食事をタップし、開いた画面で「食品を追加」からリストの食品を選んで保存します。「食べた / 抜いた」ボタンを使えば、ワンタップで食事を記録できます。',
    'mini.tour.sportProgram.title': 'トレーニングプログラム',
    'mini.tour.sportProgram.text':
      'ここでプログラムを作成します。Mini に作らせることも、種目ライブラリから自分で選ぶこともできます。タップしてプログラムを作成・編集しましょう。',
    'mini.tour.sport.title': '運動',
    'mini.tour.sport.text':
      'カレンダーの日付をタップしてトレーニングを予定に入れます。ジムでは「ジムで開始」から、セットごとに重量と回数を記録できます。',
    'mini.tour.diet.title': '食事',
    'mini.tour.diet.text':
      '今日の食事、カロリー、PFC バランスです。その日だけ食事を変更しても、週のメニューはそのまま残ります。',
    'mini.tour.menu.title': 'メニュー',
    'mini.tour.menu.text':
      '写真での食事記録、レシピ、実績とバッジ、サイズ、検査結果、設定はここにあります。',
    'mini.tour.end.title': 'いつでもここにいます',
    'mini.tour.end.text':
      'Mini をタップして「水を1杯追加して」「昼食に卵を追加して」のように話しかけてください。このツアーは設定からもう一度見られます。がんばりましょう！',
    'mini.tour.cheerTitle': 'すばらしい、できました！',
    'mini.tour.cheerText': '簡単でしたね。次に進みます…',
    'mini.tour.close': 'ツアーを閉じる',
    'mini.tour.skipStep': 'このステップをスキップ',
    'mini.tour.tapFinish': 'タップして終了',
    'mini.tour.tapNext': 'タップして次へ',
  },
};

export default mini;
