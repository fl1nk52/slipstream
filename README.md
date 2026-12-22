<div align="center">

# SlipStream

**Лёгкий оверлей для iRacing · Lightweight iRacing overlay**

[![Download](https://img.shields.io/github/v/release/fl1nk52/slipstream?label=%D0%A1%D0%BA%D0%B0%D1%87%D0%B0%D1%82%D1%8C%20%2F%20Download&style=for-the-badge&color=111111)](https://github.com/fl1nk52/slipstream/releases/latest)
![Windows](https://img.shields.io/badge/Windows-10%20%2F%2011-333333?style=for-the-badge)
![Downloads](https://img.shields.io/github/downloads/fl1nk52/slipstream/total?style=for-the-badge&color=333333)
[![Discord](https://img.shields.io/badge/Discord-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.gg/cHj5M7EyY)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-%E2%98%95-FF5E5B?style=for-the-badge&logo=ko-fi&logoColor=white)](https://ko-fi.com/fl1nkq)

🌐 **[slipstream-overlay.com](https://slipstream-overlay.com)**

[Русский](#русский) · [English](#english)

</div>

---

## Русский

SlipStream: оверлей для iRacing в строгом тёмном стиле. Один небольшой exe: без браузера, без Electron и без установки .NET.
Все виджеты рисуются напрямую, поэтому нагрузка на компьютер минимальная, а инпуты плавные даже на мониторе 240 Гц.

<p align="center"><img src="screenshots/overview.webp" width="900" alt="SlipStream в игре"><br><sub>Так SlipStream выглядит в игре: все виджеты живые, сняты из самой программы</sub></p>

### Виджеты
Каждый виджет ниже снят из самой программы на демо-гонке и показан во всех готовых палитрах.

<h3 align="center">Таблица</h3>
<p align="center">Позиции, +/- от старта, номер, флаг, имя, логотип марки, лицензия, iRating и прогноз iRating после гонки, отставание, интервал, «ко мне» с трендом, лучший и последний круг, темп за последние 3/5/10 чистых кругов, стинт, пит, флаги. Мультикласс отдельными блоками, SOF и число пилотов. Плавная анимация обгонов. Внизу твой прогноз iRating после гонки, например «iRating 2540 (+67)»; дельты соперников можно скрыть. Четыре стиля таблицы: Классика, Карточки, Эфир и Линии.</p>
<p align="center"><img src="screenshots/w/standings.webp" alt="Таблица"></p>

<h3 align="center">Релатив</h3>
<p align="center">Машины рядом по трассе, цвета классов, круговые подсвечиваются фоном, флаги, дельта до сотых, сравнение темпа. Строка с твоим прогнозом iRating. В шапке время, круги до конца, погода и трасса.</p>
<p align="center"><img src="screenshots/w/relative.webp" alt="Релатив"></p>

<h3 align="center">Топливо</h3>
<p align="center">Расход за круг, на сколько кругов хватит, сколько нужно до финиша, сколько залить, число пит-стопов и цель экономии.</p>
<p align="center"><img src="screenshots/w/fuel.webp" alt="Топливо"></p>

<h3 align="center">Спотер</h3>
<p align="center">Полосы слева и справа от центра экрана в масштабе машины: видно, насколько соперник впереди или сзади. Блок соперника стоит точно на его отрыве, засечки отмечают нос и хвост твоей машины. Полоса краснеет при сильном перекрытии. Два стиля: капсула у центра экрана и радар без фона.</p>
<p align="center"><img src="screenshots/w/spotter.webp" alt="Спотер"></p>

<h3 align="center">Инпуты</h3>
<p align="center">График газа, тормоза и сцепления, ABS и TC на графике, руль, передача и скорость, подсветка переключений. Рисуется каждый кадр, плавно даже на 240 Гц.</p>
<p align="center"><img src="screenshots/w/inputs.webp" alt="Инпуты"></p>

<h3 align="center">Пит-лимитер</h3>
<p align="center">Баннер «лимитер включён», предупреждение без лимитера, скорость против лимита и расстояние до линии пит-лейна.</p>
<p align="center"><img src="screenshots/w/pit.webp" alt="Пит-лимитер"></p>

<h3 align="center">Калькулятор Safety Rating</h3>
<p align="center">Какой SR будет, если сессия закончится сейчас, и прогноз к финишу без новых инцидентов. Пройденные повороты, инциденты, поворотов на инцидент и сколько инцидентов ещё можно взять без потери SR. Учитывает скачок ±0.40 при переходе через целое число вверх и вниз, класс лицензии и тип сессии. Формулу iRacing не публикует, поэтому это оценка.</p>
<p align="center"><img src="screenshots/w/safety.webp" alt="Калькулятор Safety Rating"></p>

<h3 align="center">Push-to-Pass / Overtake</h3>
<p align="center">Состояние P2P и OTS: доступен, активен, перезарядка, недоступен, своим цветом. Оставшееся время, таймер перезарядки и состояние соперников, если iRacing его отдаёт. Super Formula SF23, IndyCar, свои машины добавляются файлом.</p>
<p align="center"><img src="screenshots/w/p2p.webp" alt="Push-to-Pass / Overtake"></p>

<h3 align="center">Стоящая машина впереди</h3>
<p align="center">Предупреждение о машине, которая стоит или еле ползёт на трассе впереди: «4.2s | 180m», цвет по времени до неё. Боксы игнорируются, ложные срабатывания отсеиваются. Значение примерное.</p>
<p align="center"><img src="screenshots/w/stopped.webp" alt="Стоящая машина"></p>

<h3 align="center">Темп</h3>
<p align="center">Средний темп за последние 3, 5 или 10 чистых кругов против соседей своего класса. Круги с боксами, вылетами, жёлтыми и первый круг гонки не считаются. Мало данных: N/A.</p>
<p align="center"><img src="screenshots/w/pace.webp" alt="Темп"></p>

<h3 align="center">Ветер</h3>
<p align="center">Откуда дует ветер относительно носа твоей машины. Стрелка поворачивается вместе с машиной, полоски воздуха движутся быстрее при сильном ветре. Скорость в км/ч, м/с или mph.</p>
<p align="center"><img src="screenshots/w/wind.webp" alt="Ветер"></p>

<h3 align="center">Чат стрима</h3>
<p align="center">Twitch, YouTube и VK Video Live в одном чате поверх игры. Вход и ключи не нужны: достаточно имени канала. Эмодзи, донаты подсвечиваются.</p>
<p align="center"><img src="screenshots/w/chat.webp" alt="Чат стрима"></p>

### Приложение
Все настройки в одном окне: виджеты, внешний вид, цвета, ливреи Trading Paints.
<table>
<tr><td><img src="screenshots/app/widgets.webp" alt="Виджеты"></td><td><img src="screenshots/app/look.webp" alt="Внешний вид"></td></tr>
<tr><td><img src="screenshots/app/colors.webp" alt="Цвета"></td><td><img src="screenshots/app/paints.webp" alt="Ливреи"></td></tr>
<tr><td><img src="screenshots/app/obs.webp" alt="OBS"></td><td><img src="screenshots/app/behaviour.webp" alt="Настройки"></td></tr>
</table>

### Возможности
- Всё настраивается: колонки, шапки, размеры, прозрачность, шрифт, точность времени, анимации.
- **Цвета в один клик:** готовые палитры перекрашивают все оверлеи сразу, можно сохранить свои.
- Расстановка мышью: перетаскивание, масштаб за край, прилипание к краям и центру, кнопки выравнивания.
- Русский и английский интерфейс, переключатель в окне настроек. При первом запуске язык берётся из Windows.
- **Три монитора без NVIDIA Surround:** мониторы находятся сами, каждому виджету можно выбрать левый, центральный или правый экран, позиции сохраняются.
- **OBS Browser Source:** у каждого виджета свой локальный адрес с прозрачным фоном для стрима, размер и прозрачность настраиваются.
- **Автообновление:** программа сама скачивает новую версию и ставит её, когда ты вышел из машины.

### Установка
1. Скачай `SlipStream.exe` из [последнего релиза](https://github.com/fl1nk52/slipstream/releases/latest).
2. Положи его в отдельную папку, например `C:\Games\SlipStream`, и запусти оттуда. Не запускай прямо из архива, иначе автообновление не сможет заменить файл.
3. Если Windows покажет «Система Windows защитила ваш компьютер», нажми «Подробнее», затем «Выполнить в любом случае».
4. Расставь оверлеи мышью и нажми `Ctrl+Shift+L`, чтобы закрепить их. В iRacing включи режим окна **Borderless** или **Windowed**.

**Горячие клавиши:** `Ctrl+Shift+L` закрепить или двигать, `Ctrl+Shift+H` скрыть всё, `Ctrl+Shift+S` настройки.

### Discord
Баги, идеи и вопросы: **[наш Discord](https://discord.gg/cHj5M7EyY)**.

### Поддержать
Если SlipStream тебе пригодился, можно поддержать автора:

[![Ko-fi](https://img.shields.io/badge/Ko--fi-%D0%9F%D0%BE%D0%B4%D0%B4%D0%B5%D1%80%D0%B6%D0%B0%D1%82%D1%8C-FF5E5B?style=for-the-badge&logo=ko-fi&logoColor=white)](https://ko-fi.com/fl1nkq)

---

## English

SlipStream is a clean dark overlay for iRacing. One small exe: no browser, no Electron, no .NET install.
Widgets are drawn directly, so it barely touches your CPU, and inputs stay smooth even on a 240 Hz monitor.

<p align="center"><img src="screenshots/overview-en.webp" width="900" alt="SlipStream in game"><br><sub>SlipStream in game: every widget is live, captured from the app itself</sub></p>

### Widgets
Every widget below is captured from the app itself on the demo race and shown in all the ready-made palettes.

<h3 align="center">Standings</h3>
<p align="center">Position, gained/lost since start, number, flag, name, car brand logo, licence, iRating and projected iRating change, gap, interval, gap to you with trend, best and last lap, pace over the last 3/5/10 clean laps, stint, pit, flags. Multiclass blocks, SOF and driver count. Smooth overtake animations. Your projected iRating after the race in the footer, like "iRating 2540 (+67)"; other drivers' deltas can be hidden. Four table styles: Classic, Cards, Broadcast and Lines.</p>
<p align="center"><img src="screenshots/w/standings-en.webp" alt="Standings"></p>

<h3 align="center">Relative</h3>
<p align="center">Cars around you on track, class colours, lapped cars highlighted, flags, delta in hundredths, pace comparison. A line with your projected iRating. Time, laps left, weather and track in the header.</p>
<p align="center"><img src="screenshots/w/relative-en.webp" alt="Relative"></p>

<h3 align="center">Fuel</h3>
<p align="center">Usage per lap, laps in tank, fuel to finish, fuel to add, number of stops and the fuel-save target.</p>
<p align="center"><img src="screenshots/w/fuel-en.webp" alt="Fuel"></p>

<h3 align="center">Spotter</h3>
<p align="center">Bars to the left and right of the screen centre, to scale of your car: shows how far ahead or behind the other car is. Its block sits exactly at its gap, marks show your car's nose and tail. The bar turns red on a big overlap. Two styles: a capsule near the screen centre and a radar with no background.</p>
<p align="center"><img src="screenshots/w/spotter-en.webp" alt="Spotter"></p>

<h3 align="center">Inputs</h3>
<p align="center">Throttle, brake and clutch trace, ABS and TC on the trace, steering wheel, gear and speed, shift glow. Drawn every frame, smooth even at 240 Hz.</p>
<p align="center"><img src="screenshots/w/inputs-en.webp" alt="Inputs"></p>

<h3 align="center">Pit limiter</h3>
<p align="center">"Limiter on" banner, warning without the limiter, speed against the limit and distance to the pit lane line.</p>
<p align="center"><img src="screenshots/w/pit-en.webp" alt="Pit limiter"></p>

<h3 align="center">Safety Rating calculator</h3>
<p align="center">The SR you would have if the session ended now, and the projection at the finish with no more incidents. Corners done, incidents, corners per incident and how many more incidents you can take without losing SR. Accounts for the 0.40 jump when crossing a whole number up or down, your licence class and the session type. iRacing does not publish the formula, so this is an estimate.</p>
<p align="center"><img src="screenshots/w/safety-en.webp" alt="Safety Rating calculator"></p>

<h3 align="center">Push-to-Pass / Overtake</h3>
<p align="center">P2P and OTS state: available, active, cooldown, unavailable, each in its own colour. Time left, cooldown timer and rivals' state when iRacing provides it. Super Formula SF23, IndyCar, more cars can be added with a file.</p>
<p align="center"><img src="screenshots/w/p2p-en.webp" alt="Push-to-Pass / Overtake"></p>

<h3 align="center">Stopped car ahead</h3>
<p align="center">Warns about a car that is stopped or crawling on track ahead: "4.2s | 180m", coloured by time to reach it. Pit lane is ignored and false alarms are filtered out. The value is approximate.</p>
<p align="center"><img src="screenshots/w/stopped-en.webp" alt="Stopped car"></p>

<h3 align="center">Pace</h3>
<p align="center">Average pace over the last 3, 5 or 10 clean laps against cars in your class. Laps with pit stops, offs, cautions and race lap 1 are skipped. Not enough data: N/A.</p>
<p align="center"><img src="screenshots/w/pace-en.webp" alt="Pace"></p>

<h3 align="center">Wind</h3>
<p align="center">Where the wind comes from relative to your car's nose. The arrow turns with the car, the air streaks move faster in stronger wind. Speed in km/h, m/s or mph.</p>
<p align="center"><img src="screenshots/w/wind-en.webp" alt="Wind"></p>

<h3 align="center">Stream chat</h3>
<p align="center">Twitch, YouTube and VK Video Live in one chat on top of the game. No login or keys: the channel name is enough. Emotes, highlighted donations.</p>
<p align="center"><img src="screenshots/w/chat-en.webp" alt="Stream chat"></p>

### The app
All settings in one window: widgets, look, colours, Trading Paints liveries.
<table>
<tr><td><img src="screenshots/app/widgets-en.webp" alt="Widgets"></td><td><img src="screenshots/app/look-en.webp" alt="Look"></td></tr>
<tr><td><img src="screenshots/app/colors-en.webp" alt="Colours"></td><td><img src="screenshots/app/paints-en.webp" alt="Liveries"></td></tr>
<tr><td><img src="screenshots/app/obs-en.webp" alt="OBS"></td><td><img src="screenshots/app/behaviour-en.webp" alt="Settings"></td></tr>
</table>

### Features
- Everything is configurable: columns, headers, size, opacity, font, time precision, animations.
- **One-click colours:** ready palettes recolour every overlay at once, and you can save your own.
- Mouse layout: drag, resize by the edge, snap to edges and centre, alignment buttons.
- Russian and English UI with a switch in the settings window. On the first start the language follows Windows.
- **Three monitors without NVIDIA Surround:** monitors are found automatically, each widget can go on the left, centre or right screen, positions are saved.
- **OBS Browser Source:** every widget has its own local address with a transparent background for streaming, with adjustable size and opacity.
- **Auto-update:** downloads new versions by itself and installs them when you are out of the car.

### Install
1. Download `SlipStream.exe` from the [latest release](https://github.com/fl1nk52/slipstream/releases/latest).
2. Put it in its own folder, e.g. `C:\Games\SlipStream`, and run it from there. Don't run it from inside a zip, or auto-update can't replace the file.
3. If Windows shows "Windows protected your PC", click "More info", then "Run anyway".
4. Place the overlays with the mouse and press `Ctrl+Shift+L` to lock them. Run iRacing in **Borderless** or **Windowed** mode.

**Hotkeys:** `Ctrl+Shift+L` lock or move, `Ctrl+Shift+H` hide all, `Ctrl+Shift+S` settings.

### Discord
Bugs, ideas and questions: **[join our Discord](https://discord.gg/cHj5M7EyY)**.

### Support
If SlipStream is useful to you, you can support the author:

[![Ko-fi](https://img.shields.io/badge/Ko--fi-Support%20me-FF5E5B?style=for-the-badge&logo=ko-fi&logoColor=white)](https://ko-fi.com/fl1nkq)

---

<sub>Not affiliated with iRacing.com Motorsport Simulations. Car brand logos are trademarks of their owners.</sub>
