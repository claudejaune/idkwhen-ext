# idkwhen World Clock Extension

A port of Omarchy's [Elsewhen world clock](https://github.com/omacom/elsewhen/), but running in your browser's side panel.

I use it mostly to schedule my social media posts based on my global audience's time zones. Others use it for coordinating with their friends and family living in different timezones.

There's also a [web app](https://claudejaune.github.io/idkwhen/), if you're on mobile or don't want to install an extension.

Here's a nice video: 

https://github.com/user-attachments/assets/444812c4-d92a-4eae-bac2-98000926147f

Also a screenshot, just in case:

<img width="2424" height="2184" alt="image" src="https://github.com/user-attachments/assets/d4b02d54-c354-409d-94a6-31607ecc589c" />

> This is purely a world clock and omits the temperature, weather and currency features of Omarchy's clock.

## Install

It's not on Chrome web store, so you'll have to do it the hard way (or just ask your clanker to do it for you).

Clone this repo:

```bash
git clone https://github.com/claudejaune/idkwhen-ext/
```

Run the build script:

```bash
./build.sh                       # assembles ./dist/idkwhen/
```

Then:

1. Open `chrome://extensions` (in Brave: `brave://extensions`).
2. Turn on **Developer mode** in the top right corner.
3. Click **Load unpacked** → select the **`dist/idkwhen`** folder.
4. Pin the icon. Clicking it toggles the side panel.

## Features

First, here's a gif. Everyone loves gifs:

<img width="585" height="1092" alt="idkwhen-demo" src="https://github.com/user-attachments/assets/e76a4eca-328c-427a-87ad-9b9dd0b7e461" />

- **World clock**: See local times, dates and time differences at a glance.
- **Time travel**: Drag any daylight strip to preview a different time across all cities. Clocks automatically return to live time.
- **Home city**: Set your city and compare every other time zone against it.
- **Custom city list**: Search, add, remove and drag cities into your preferred order.
- **Daylight tracking**: See who's awake, check sunrise and sunset times, and discover tonight's moon phase.
- **Local greetings**: Hover over a city to see a greeting in its language.
- **Flexible formats**: Toggle between 12/24-hour clocks and home/UTC offsets.
- **Interactive globe**: Spin the Earth, select a city or jump straight to one by name.

## License

**idkwhen** is a browser port of **Elsewhen**, a Quickshell/QML world-clock
overlay for the Omarchy shell, by **Jason Fried**.

- Upstream project: <https://github.com/omacom/elsewhen/>
- Upstream license: <https://github.com/omacom/elsewhen/blob/main/LICENSE>
- A copy of that license is in this repo too: [`LICENSE-elsewhen`](LICENSE-elsewhen).

This port is released under the MIT License ([`LICENSE`](LICENSE)), Copyright (c)
2026 claudejaune.

The original Elsewhen license (also in [`LICENSE-elsewhen`](LICENSE-elsewhen))
