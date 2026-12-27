![Lumen](docs/banner.png)

Lumen is a private YouTube app for Windows: no ads, no Google account, and your subscriptions stay on your PC. It is a modified version of [FreeTube](https://github.com/FreeTubeApp/FreeTube) with a frosted glass look and a watch page that feels like the YouTube website.

**[Download for Windows](https://github.com/meruin/Lumen/releases/latest)** · [Watch the 70 second tour](docs/lumen-tour.mp4)

[![Tour video](docs/tour-poster.png)](docs/lumen-tour.mp4)

## Compared with YouTube and FreeTube

The same video in the same window size:

![YouTube, FreeTube and Lumen side by side](docs/compare-watch.png)

|                                     | YouTube website | FreeTube 0.26.1 | Lumen |
|-------------------------------------|:---:|:---:|:---:|
| Free of ads                         | with Premium | ✅ | ✅ |
| Subscribe without an account        | – | ✅ | ✅ |
| Several profiles, each with its own channels | separate accounts | ✅ | ✅ |
| Photo or emoji as profile picture   | photo | – | ✅ |
| Video tabs inside the app           | browser tabs | – | ✅ |
| Side bar out of the way while watching | ✅ | – | ✅ |
| Chapters open next to the player    | ✅ | – | ✅ |
| Bell with new uploads               | ✅ | – | ✅ |
| Like, comment, sync between devices | ✅ | – | – |
| Works on macOS and Linux            | ✅ | ✅ | not tested |

### Speed

Measured on the same PC with the same 182 subscriptions. Median values, start measured five times:

|                      | FreeTube 0.26.1 | Lumen |
|----------------------|---:|---:|
| Start until the videos are visible | 0.67 s | 0.61 s |
| Open the subscriptions | 183 ms | 51 ms |
| Open the settings    | 199 ms | 34 ms |
| Open the history     | 164 ms | 3 ms |
| Memory               | 165 MB | 170 MB |

## What's new

### Videos open in tabs
Ctrl + click or middle click opens a video in the background. Tabs can be dragged, and Ctrl + Tab switches between them.

![Video tabs](docs/tabs.gif)

### A bigger player
The side bar disappears while you watch and slides in when you need it. Click blank space to close the description again.

![Watch page](docs/watch.gif)

### Timeline previews and chapters
![Timeline and chapters](docs/player.gif)

### Home
Your subscriptions, with more videos loading as you scroll.

![Home](docs/home.gif)

![Home in FreeTube and Lumen](docs/compare-home.png)

### Profiles and notifications
Give every profile a photo, an emoji or a colour. Any profile can be deleted, including "All Channels". The bell collects new uploads while Lumen is open.

![Profiles](docs/profiles.gif)

### Comments
They load right away, with the sizes and reply lines you know from YouTube.

![Replies](docs/replies.gif)

## Install

![The installer](docs/setup.png)

1. Download `Lumen.Setup.exe` from the [latest release](https://github.com/meruin/Lumen/releases/latest) and run it.
2. Windows may show "Windows protected your PC", because the installer isn't signed. Choose **More info**, then **Run anyway**.

Lumen doesn't update itself, so check the releases page now and then. If you already use FreeTube, Lumen copies your subscriptions, playlists and history the first time it starts. FreeTube itself is never changed, so you can use both.

## Build it yourself

You need [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io).

```
pnpm install
pnpm run build
.\installer\build.ps1 -App build\win-unpacked
```

The last line is for PowerShell on Windows and makes the installer in `build\installer`. The installer itself is written in C# and needs nothing extra.

## Credits and licence

Most of the work behind Lumen was done by the [FreeTube team and its contributors](https://github.com/FreeTubeApp/FreeTube). Lumen is based on FreeTube 0.26.1-beta and was modified in December 2026. It is not made or supported by the FreeTube team, so please report problems with Lumen [here](https://github.com/meruin/Lumen/issues) and not to them.

Licensed under the [GNU AGPL v3 or later](LICENSE), like FreeTube.

The pictures show films by [Blender Studio](https://studio.blender.org) (CC BY) and videos by NASA and ESA. Suggestions were replaced with videos of those channels, and names and pictures of commenters are blurred. Lumen is not affiliated with YouTube or Google.