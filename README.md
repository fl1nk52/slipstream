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

SlipStream: оверлей для iRacing со светлой и тёмной темой. Один небольшой exe: без браузера, без Electron и без установки .NET.
Все виджеты рисуются напрямую, поэтому нагрузка на компьютер минимальная, а инпуты плавные даже на мониторе 240 Гц.

<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/overview-light.webp"><img src="screenshots/w2/overview-dark.webp" width="900" alt="SlipStream в игре"></picture><br><sub>Так SlipStream выглядит в игре: все виджеты живые, сняты из самой программы</sub></p>

### Виджеты
Каждый виджет ниже снят из самой программы на демо-гонке. Светлая или тёмная версия показывается по теме твоего GitHub.

<h3 align="center">Таблица</h3>
<p align="center">Позиции, +/- от старта, номер, флаг, имя, логотип марки, лицензия, iRating и прогноз iRating после гонки, отставание, интервал, «ко мне» с трендом, лучший и последний круг, темп за последние 3/5/10 чистых кругов, стинт, пит, флаги. Мультикласс отдельными блоками, SOF и число пилотов. Плавная анимация обгонов. Внизу твой прогноз iRating после гонки, например «iRating 2540 (+67)»; дельты соперников можно скрыть. Четыре стиля таблицы: Классика, Карточки, Эфир и Линии.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/standings-light.webp"><img src="screenshots/w2/standings-dark.webp" alt="Таблица"></picture></p>

<h3 align="center">Релатив</h3>
<p align="center">Машины рядом по трассе, цвета классов, круговые подсвечиваются фоном, флаги, дельта до сотых, сравнение темпа. Строка с твоим прогнозом iRating и строка с твоими инцидентами: сколько осталось до DT и DQ. В шапке время, круги до конца, погода и трасса.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/relative-light.webp"><img src="screenshots/w2/relative-dark.webp" alt="Релатив"></picture></p>

<h3 align="center">Топливо</h3>
<p align="center">Расход за круг, на сколько кругов хватит, сколько нужно до финиша, сколько залить, число пит-стопов и цель экономии.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/fuel-light.webp"><img src="screenshots/w2/fuel-dark.webp" alt="Топливо"></picture></p>

<h3 align="center">Спотер</h3>
<p align="center">Полосы слева и справа от центра экрана в масштабе машины: видно, насколько соперник впереди или сзади. Блок соперника стоит точно на его отрыве, засечки отмечают нос и хвост твоей машины. Полоса краснеет при сильном перекрытии. Три вида: радар, капсулы у центра экрана или оба сразу, радар и капсулы двигаются отдельно.</p>
<table align="center"><tr>
<td align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/radar-light.webp"><img src="screenshots/w2/radar-dark.webp" width="200" alt="Спотер: радар"></picture><br><b>Радар</b></td>
<td align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/both-light.webp"><img src="screenshots/w2/both-dark.webp" width="300" alt="Спотер: оба"></picture><br><b>Оба</b></td>
<td align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/spotter-light.webp"><img src="screenshots/w2/spotter-dark.webp" width="300" alt="Спотер: капсулы"></picture><br><b>Капсулы</b></td>
</tr></table>

<h3 align="center">Инпуты</h3>
<p align="center">График газа, тормоза и сцепления, ABS и TC на графике, руль, передача и скорость, подсветка переключений. Рисуется каждый кадр, плавно даже на 240 Гц.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/inputs-light.webp"><img src="screenshots/w2/inputs-dark.webp" alt="Инпуты"></picture></p>

<h3 align="center">Пит-лимитер</h3>
<p align="center">Баннер «лимитер включён», предупреждение без лимитера, скорость против лимита и расстояние до линии пит-лейна.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/pit-light.webp"><img src="screenshots/w2/pit-dark.webp" alt="Пит-лимитер"></picture></p>

<h3 align="center">Push-to-Pass / Overtake</h3>
<p align="center">Состояние P2P и OTS: доступен, активен, перезарядка, недоступен, своим цветом. Оставшееся время, таймер перезарядки и состояние соперников, если iRacing его отдаёт. Super Formula SF23, IndyCar, свои машины добавляются файлом.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/p2p-light.webp"><img src="screenshots/w2/p2p-dark.webp" alt="Push-to-Pass / Overtake"></picture></p>

<h3 align="center">Стоящая машина впереди</h3>
<p align="center">Предупреждение о машине, которая стоит или еле ползёт на трассе впереди: «4.2s | 180m», цвет по времени до неё. Боксы игнорируются, ложные срабатывания отсеиваются. Значение примерное.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/stopped-light.webp"><img src="screenshots/w2/stopped-dark.webp" alt="Стоящая машина"></picture></p>

<h3 align="center">Темп</h3>
<p align="center">Средний темп за последние 3, 5 или 10 чистых кругов против соседей своего класса. Круги с боксами, вылетами, жёлтыми и первый круг гонки не считаются. Мало данных: N/A.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/pace-light.webp"><img src="screenshots/w2/pace-dark.webp" alt="Темп"></picture></p>

<h3 align="center">Ветер</h3>
<p align="center">Откуда дует ветер относительно носа твоей машины. Стрелка поворачивается вместе с машиной, полоски воздуха движутся быстрее при сильном ветре. Скорость в км/ч, м/с или mph.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/wind-light.webp"><img src="screenshots/w2/wind-dark.webp" alt="Ветер"></picture></p>

<h3 align="center">Магнитола</h3>
<p align="center">Интернет-радио прямо поверх игры. Ручка включает звук и меняет громкость, шесть кнопок станций, на дисплее станция и песня. Всё нажимается мышкой, не выходя из игры. Станции ищутся по названию в каталоге Radio Browser.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/radio-light.webp"><img src="screenshots/w2/radio-dark.webp" alt="Магнитола"></picture></p>

<h3 align="center">Чат стрима</h3>
<p align="center">Twitch, YouTube и VK Video Live в одном чате поверх игры. Вход и ключи не нужны: достаточно имени канала. Эмодзи, донаты подсвечиваются.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/chat-light.webp"><img src="screenshots/w2/chat-dark.webp" alt="Чат стрима"></picture></p>

### Приложение
Все настройки в одном окне: слева список виджетов, справа живое превью, ниже настройки и цвета этого виджета. Светлая и тёмная тема, профили раскладок, ливреи Trading Paints, OBS.
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/window-light.webp"><img src="screenshots/w2/window-dark.webp" width="900" alt="Окно SlipStream"></picture></p>

### Возможности
- Всё настраивается: колонки, шапки, размеры, прозрачность, шрифт, точность времени, анимации.
- **Цвета в один клик:** готовые пресеты перекрашивают все оверлеи сразу, а на странице каждого виджета можно поменять его собственные цвета.
- Расстановка мышью: перетаскивание, масштаб за край, прилипание к краям и центру, кнопки выравнивания.
- **12 языков интерфейса:** русский, английский, немецкий, французский, испанский, итальянский, португальский, нидерландский, польский, румынский, китайский и японский. При первом запуске язык берётся из Windows.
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

SlipStream is an overlay for iRacing with a light and a dark theme. One small exe: no browser, no Electron, no .NET install.
Widgets are drawn directly, so it barely touches your CPU, and inputs stay smooth even on a 240 Hz monitor.

<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/overview-light-en.webp"><img src="screenshots/w2/overview-dark-en.webp" width="900" alt="SlipStream in game"></picture><br><sub>SlipStream in game: every widget is live, captured from the app itself</sub></p>

### Widgets
Every widget below is captured from the app itself on the demo race. The light or dark version follows your GitHub theme.

<h3 align="center">Standings</h3>
<p align="center">Position, gained/lost since start, number, flag, name, car brand logo, licence, iRating and projected iRating change, gap, interval, gap to you with trend, best and last lap, pace over the last 3/5/10 clean laps, stint, pit, flags. Multiclass blocks, SOF and driver count. Smooth overtake animations. Your projected iRating after the race in the footer, like "iRating 2540 (+67)"; other drivers' deltas can be hidden. Four table styles: Classic, Cards, Broadcast and Lines.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/standings-light-en.webp"><img src="screenshots/w2/standings-dark-en.webp" alt="Standings"></picture></p>

<h3 align="center">Relative</h3>
<p align="center">Cars around you on track, class colours, lapped cars highlighted, flags, delta in hundredths, pace comparison. A line with your projected iRating and a line with your incidents: how many are left to DT and DQ. Time, laps left, weather and track in the header.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/relative-light-en.webp"><img src="screenshots/w2/relative-dark-en.webp" alt="Relative"></picture></p>

<h3 align="center">Fuel</h3>
<p align="center">Usage per lap, laps in tank, fuel to finish, fuel to add, number of stops and the fuel-save target.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/fuel-light-en.webp"><img src="screenshots/w2/fuel-dark-en.webp" alt="Fuel"></picture></p>

<h3 align="center">Spotter</h3>
<p align="center">Bars to the left and right of the screen centre, to scale of your car: shows how far ahead or behind the other car is. Its block sits exactly at its gap, marks show your car's nose and tail. The bar turns red on a big overlap. Three looks: the radar, capsules near the screen centre, or both at once, each moved on its own.</p>
<table align="center"><tr>
<td align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/radar-light.webp"><img src="screenshots/w2/radar-dark.webp" width="200" alt="Spotter: radar"></picture><br><b>Radar</b></td>
<td align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/both-light.webp"><img src="screenshots/w2/both-dark.webp" width="300" alt="Spotter: both"></picture><br><b>Both</b></td>
<td align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/spotter-light-en.webp"><img src="screenshots/w2/spotter-dark-en.webp" width="300" alt="Spotter: capsules"></picture><br><b>Capsules</b></td>
</tr></table>

<h3 align="center">Inputs</h3>
<p align="center">Throttle, brake and clutch trace, ABS and TC on the trace, steering wheel, gear and speed, shift glow. Drawn every frame, smooth even at 240 Hz.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/inputs-light-en.webp"><img src="screenshots/w2/inputs-dark-en.webp" alt="Inputs"></picture></p>

<h3 align="center">Pit limiter</h3>
<p align="center">"Limiter on" banner, warning without the limiter, speed against the limit and distance to the pit lane line.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/pit-light-en.webp"><img src="screenshots/w2/pit-dark-en.webp" alt="Pit limiter"></picture></p>

<h3 align="center">Push-to-Pass / Overtake</h3>
<p align="center">P2P and OTS state: available, active, cooldown, unavailable, each in its own colour. Time left, cooldown timer and rivals' state when iRacing provides it. Super Formula SF23, IndyCar, more cars can be added with a file.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/p2p-light-en.webp"><img src="screenshots/w2/p2p-dark-en.webp" alt="Push-to-Pass / Overtake"></picture></p>

<h3 align="center">Stopped car ahead</h3>
<p align="center">Warns about a car that is stopped or crawling on track ahead: "4.2s | 180m", coloured by time to reach it. Pit lane is ignored and false alarms are filtered out. The value is approximate.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/stopped-light-en.webp"><img src="screenshots/w2/stopped-dark-en.webp" alt="Stopped car"></picture></p>

<h3 align="center">Pace</h3>
<p align="center">Average pace over the last 3, 5 or 10 clean laps against cars in your class. Laps with pit stops, offs, cautions and race lap 1 are skipped. Not enough data: N/A.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/pace-light-en.webp"><img src="screenshots/w2/pace-dark-en.webp" alt="Pace"></picture></p>

<h3 align="center">Wind</h3>
<p align="center">Where the wind comes from relative to your car's nose. The arrow turns with the car, the air streaks move faster in stronger wind. Speed in km/h, m/s or mph.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/wind-light-en.webp"><img src="screenshots/w2/wind-dark-en.webp" alt="Wind"></picture></p>

<h3 align="center">Radio</h3>
<p align="center">Internet radio right over the game. The knob switches it on and sets the volume, six station buttons, the display shows the station and the song. Everything is clicked with the mouse without leaving the game. Find stations by name in the Radio Browser directory.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/radio-light-en.webp"><img src="screenshots/w2/radio-dark-en.webp" alt="Radio"></picture></p>

<h3 align="center">Stream chat</h3>
<p align="center">Twitch, YouTube and VK Video Live in one chat on top of the game. No login or keys: the channel name is enough. Emotes, highlighted donations.</p>
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/chat-light-en.webp"><img src="screenshots/w2/chat-dark-en.webp" alt="Stream chat"></picture></p>

### The app
Every setting in one window: the widget list on the left, a live preview on the right, the settings and colours of that widget below it. Light and dark theme, layout profiles, Trading Paints liveries, OBS.
<p align="center"><picture><source media="(prefers-color-scheme: light)" srcset="screenshots/w2/window-light-en.webp"><img src="screenshots/w2/window-dark-en.webp" width="900" alt="SlipStream window"></picture></p>

### Features
- Everything is configurable: columns, headers, size, opacity, font, time precision, animations.
- **One-click colours:** ready presets recolour every overlay at once, and each widget page lets you change that widget's own colours.
- Mouse layout: drag, resize by the edge, snap to edges and centre, alignment buttons.
- **12 UI languages:** Russian, English, German, French, Spanish, Italian, Portuguese, Dutch, Polish, Romanian, Chinese and Japanese. On the first start the language follows Windows.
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
