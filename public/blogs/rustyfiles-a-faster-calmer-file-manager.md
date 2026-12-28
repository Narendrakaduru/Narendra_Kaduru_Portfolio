# Rustyfiles: A Faster, Calmer File Manager

---

Open a folder with tens of thousands of files, or a network share that is having a slow day, and Windows File Explorer can stop answering. The window turns pale, the spinner appears, and there is nothing to do but wait. Finder on macOS has its own versions of the same pause.

[Rustyfiles](https://rustyfiles.com/) is an open-source attempt to remove that pause. It is a desktop file manager written in Rust, released under the MIT licence, and available for Windows 11 with betas for macOS and Linux. Its pitch is straightforward: work that waits on the disk belongs on a background thread, not on the thread responsible for painting the window.

I have not benchmarked Rustyfiles on my own hardware. This guide is based on the project's [README](https://github.com/gelenmedya/rustyfiles), [privacy policy](https://github.com/gelenmedya/rustyfiles/blob/main/PRIVACY.md), release notes and GitHub repository data checked on 28 December 2026. The aim is to separate what the project claims from what you should verify before trusting it with your files.

## Why File Explorer freezes, and what Rustyfiles changes

A file manager can repaint only as fast as its UI thread is allowed to run. If that thread is waiting for a directory listing, an icon lookup, a thumbnail, a network share or a file copy, the interface has nothing left to draw.

Rustyfiles moves those jobs off the window's thread. According to the README, listing, icons, thumbnails, the context menu and every copy operation run in the background. A slow share or a folder with 100,000 entries should therefore leave the window usable, even while the file list is still settling.

That design also gives the app room for features people usually install several tools to get: a dual-pane layout, bulk rename, archive browsing, quick previews, fast file-name search and file conversion.

## What Rustyfiles actually offers

The README lists a broad feature set. The main pieces are:

| Area | What it includes |
| --- | --- |
| Browsing | Tabs that can be dragged into new windows, saved sessions, dual panes, Details, grid, list, column and Photos views, colour tags, network shares, FTP and SFTP |
| File work | Undo and redo, bulk rename, folder sizes on demand, a disk-usage treemap, the full Explorer context menu, drag and drop, and a Git status column |
| Archives | ZIP, 7z, RAR, tar and ISO open like folders; ZIP, 7z and tar can be edited in place |
| Conversion | Right-click conversion for pictures, audio, video, documents, spreadsheets and archives |
| Search and preview | A name index across local drives, quick search on `Alt+Space` for apps, files, bookmarks and Windows settings, and `Space` previews through DirectLook |
| Sharing and integration | Ferry for encrypted device-to-device transfers on the local network, optional default file manager integration, and 49 languages |
| Add-ons | Optional extras installed from Settings › Add-ons, including a download manager, cloud folders, a task manager, a terminal, screen snipping and many community tools |

Under the hood, the Windows interface is drawn with [GPUI](https://gpui.rs), the UI framework behind the Zed editor, while the macOS app uses native AppKit over the same Rust core. A Linux port is now available as a beta with `.deb`, `.rpm` and AppImage packages on the Releases page.

The project is still very new. Its GitHub repository was created on 7 November 2026. By 28 December 2026 it had about 24,700 stars, 1,487 forks and 1,553 open issues and pull requests. The latest stable release was v1.3.4, published on 24 December, with v1.3.5-beta.3 following on 27 December. The README says one person builds the app, and more than a hundred contributors have sent code.

### How fast is it?

The README publishes benchmarks from the author's own PC: a Ryzen 7 9800X3D with 32 GB of RAM, an NVMe SSD and Windows 11. The figures compare Rustyfiles with File Explorer:

| Task | Rustyfiles | File Explorer |
| --- | ---: | ---: |
| Open a folder of 100,000 files, app already running | 101 ms | 1,148 ms |
| Open the same folder from a cold start | 237 ms | 1,148 ms |
| Copy 10,000 small files (40 MB) between NVMe drives | 1.0 s | 17.0 s |
| Send 20,000 files to the Recycle Bin | 0.02 s | 2.3 s |
| Extract a ZIP containing 10,000 files | 3.2 s | 26.2 s |

Those are vendor benchmarks, not an independent lab test. The app includes its own speed test under Settings, so you can repeat the measurements on your machine.

The README is also candid about where Rustyfiles does not win. For a single 4.3 GB file, FastCopy was a little quicker; for 10,000 small files copied to a DRAM-less SSD, robocopy was roughly twice as fast. Read the table as evidence that the architecture is promising, not as a promise for every drive and workload.

## Add-ons: a file manager that turns into a toolbox

Rustyfiles stays a file manager at its core, but its Add-ons page turns it into something closer to a small toolbox. Open **Settings › Add-ons** and you get a store-style list: each row opens for details, shows the author and source, and installs only when you click Install. The app downloads the add-on from its release page, checks it against a SHA-256 value pinned in Rustyfiles' add-on catalogue, and lets you remove it again from the same page. Some add-ons are built by the Rustyfiles author under the MIT licence; others are community projects with their own licences and maturity levels. None of them is required for the file manager to work.

### First-party add-ons

| Add-on | What it adds |
| --- | --- |
| [hyperdownload](https://github.com/gelenmedya/hyperdownload) | A download manager for Rustyfiles: multiple connections per file, pause and resume, torrents and magnet links, a browser extension, and videos that can start playing before the download finishes. Progress appears in Rustyfiles' Status Center. |
| [hyperdrive](https://github.com/gelenmedya/hyperdrive) | Cloud storage inside the file manager. It uses rclone to show Google Drive, OneDrive, Dropbox and other providers as folders in tabs and the sidebar, with transfers listed in the Status Center. Accounts stay in rclone's own configuration. |
| [HyperTask](https://github.com/gelenmedya/hypertask) | A Windows task manager designed not to hang under load. It collects processes, performance data and services on a background thread and draws snapshots in Rustyfiles' own look. |
| [inalterm](https://github.com/gelenmedya/inalterm) | An experimental GPU terminal for Windows, aimed at people who run coding agents such as Claude Code, Codex CLI or Gemini CLI all day. It has tabs, splits, a file tree, live glass and ConPTY, and is built to stay responsive during a flood of output. |
| [hypersnip](https://github.com/gelenmedya/hypersnip) | Screen capture with annotation: regions, windows or full screens, arrows, shapes, text, blur and pixelate, spotlight, crop, colour picker, undo and redo, plus short GIF clips. It is still marked experimental. |
| [rustyeq](https://github.com/gelenmedya/rustyeq) | A system-wide tone control with bass, treble, stereo width and a parametric equaliser, including corrections for thousands of headphones and speakers. It can also work alongside Equalizer APO. |

The first-party set already covers a surprising amount of everyday Windows work: downloads, cloud drives, process monitoring, terminal sessions, screenshots and audio tuning. The important detail is that they remain separate programs. You choose which ones to install, and each can be removed without taking the file manager with it.

### Community add-ons

The community section has grown quickly and is worth browsing even if you only use Rustyfiles as a replacement for File Explorer. As of 28 December 2026, the catalogue included 19 community add-ons alongside the six first-party ones. A few highlights:

| Add-on | What it does |
| --- | --- |
| **Quick Share** | Shares files, folders and clipboard text with nearby Android devices on Windows 11 x64 using Bluetooth and mDNS. It is based on an experimental client, may ask for a firewall rule, and its full Android transfer support was still unverified in the catalogue, so test it before relying on it. It is GPL-3.0-only. |
| **Notchi** | A living notch at the top of the screen with music and video controls, synced lyrics, clipboard history, a Pomodoro timer, to-dos, a drag-and-drop file shelf and system HUDs. It claims 0% CPU at rest and keeps clipboard history in memory unless you opt in to saving it. MIT licensed. |
| **RustyCursor** | A gallery of Windows cursor packs with previews, one-click installation without administrator rights, support for importing ZIP or folder packs, and a way to restore your previous cursors. Packs are checked by SHA-256, though the program itself is unsigned. MIT licensed. |
| **RustyNotes, Atonacht and rustypad** | Note-taking and writing tools: RustyNotes offers plain text and Markdown notes in a floating editor with instant search; Atonacht adds Markdown folders, to-dos, whiteboards and version history; rustypad is a lightweight native plain-text editor. |
| **RustyIsland, Ripple Island and Brimsy** | Three different takes on the notch or island idea: notifications, music and lyrics, clipboard tools, timers, file shelves, system HUDs and, in Brimsy's case, mascots and activity from AI helpers. Ripple Island leans on Rustyfiles' own look and includes drives, running copies and downloads. |
| **RustySweep** | Frees space that tends to come back on its own: browser, Electron and WebView2 caches, shader caches, temporary files and package caches. |
| **RustyGroups and RustyWallpaper** | Desktop extras: RustyGroups creates named zones for desktop icons or folders, while RustyWallpaper puts video, images, GIFs, web pages and Wallpaper Engine scenes behind the desktop icons. |
| **Glide, mrpicker, RUSTY-RDC, DockPlay and Obriva** | Smaller utilities that fit the same ecosystem: precision-touchpad gestures, a PowerToys-style colour picker, Remote Desktop and SSH connections, a now-playing capsule beside the Dock clock, and a local task workspace with Kanban boards. |

Beyond those, the catalogue also lists **BatTray**, a taskbar battery widget for wireless mice, keyboards, headsets and controllers, and **Wave**, an RGB lighting tool for Windows. There were 25 add-ons in total at the time of writing, and the list is still growing. Names, features, licences and stability vary from one entry to the next, and some community add-ons are unsigned or experimental. Check the author, source and licence on the Add-ons page before installing anything on a work machine.

## Free, MIT-licensed and quiet on the network

Rustyfiles has no paid plan, no account and no ads. The author accepts support through GitHub Sponsors and Buy Me a Coffee, but nothing is locked behind a donation. The MIT licence allows you to use, modify and redistribute the code, including in commercial work, provided you keep the copyright notice.

There is no server to self-host because this is a desktop application. You install it on each computer.

The project's privacy policy says it has no telemetry, analytics, crash reporting or accounts. The network connections it can make are limited to things such as update checks, the add-on catalogue, optional weather in the Dock, web search in HyperSearch, Ferry transfers on the local network, and links you choose to open. Each has a switch or a condition, and the policy explains how to turn it off. Automatic update checks, for example, contact GitHub every two hours while that setting is enabled.

## How to install it

### On Windows 11

1. Download `rustyfiles-win-Setup.exe` from the [latest GitHub release](https://github.com/gelenmedya/rustyfiles/releases/latest) or from [rustyfiles.com](https://rustyfiles.com/).
2. Run the installer. If Windows SmartScreen warns you, open **More info** and choose **Run anyway**. The installer is not code-signed yet, so check the risk notes below before continuing.
3. Rustyfiles starts after installation and appears in the Start menu. It does not need an administrator password, and updates install in the background.
4. Optional: enable **Settings › Advanced › Set as default file manager** if you want folders and `Win+E` to open in Rustyfiles. You can switch back at any time.

Scoop users can install it from the project's bucket:

```powershell
scoop bucket add rustyfiles https://github.com/gelenmedya/scoop-rustyfiles
scoop install rustyfiles/rustyfiles
```

A portable ZIP and an ARM64 installer are also available on the Releases page.

### On macOS (beta)

1. Download `rustyfiles-mac.dmg` from the latest release.
2. Open the disk image and drag Rustyfiles into Applications. The app is signed and notarised by Apple.

Or install it through Homebrew:

```bash
brew install --cask gelenmedya/rustyfiles/rustyfiles
```

The beta requires macOS 26 (Tahoe) on Apple silicon or Intel. Some Windows features, such as DirectLook, the Dock and HyperSearch, are not available on macOS yet; the Mac app uses Quick Look for previews instead.

### On Linux (beta)

The Releases page now includes Linux packages for x86-64 and ARM: a `.deb` for Debian and Ubuntu, an `.rpm` for Fedora and openSUSE, and an AppImage for other distributions. The Linux beta supports both Wayland and X11. The Windows shell features are not part of it, and it should be treated as early software.

### Build from source

You need Rust 1.100 or newer and the Visual Studio Build Tools with the Desktop development with C++ workload. Then run:

```powershell
git clone https://github.com/gelenmedya/rustyfiles
cd rustyfiles
.\scripts\install.ps1
```

## Alternatives worth comparing

- [Files](https://files.community/) is the best-known open-source File Explorer replacement for Windows. It is MIT-licensed, more established, and the Rustyfiles README credits its feature set as the checklist the project started from.
- [Arke](https://github.com/Koimsurai/Arke) is another performance-focused Windows file manager built with Rust and GPUI. It is licensed under AGPL-3.0 and appears alongside Rustyfiles in the project's own speed comparisons.
- [Double Commander](https://doublecmd.sourceforge.io/) is a long-running, cross-platform two-pane file manager for people who prefer a classic commander-style layout.

If your main requirement is a signed binary for a managed fleet, a mature project such as Files or Double Commander may be the safer first stop. If you want the newest GPU-rendered interface and are willing to test it, Rustyfiles is worth a look.

## Who should try it, and who should wait

Rustyfiles is most interesting if File Explorer regularly stalls on large folders or network drives, you want tabs and dual panes without paying, or you spend a lot of time inside archives. Developers may appreciate the Git status column and the ability to type commands such as `code .` or `wt` in the address bar.

Wait a little longer if you manage company PCs that only allow signed software, you need a long support history, or you depend on mature Linux or macOS integration. Mac users should treat the app as a beta, Linux users as an early beta, and anyone still on Windows 10 should note that the README recommends Windows 11 and tests Windows 10 less thoroughly.

There is no price to pay, so the real question is not whether Rustyfiles is worth the money. It is whether you are comfortable trusting a weeks-old file manager with your files.

## Risks and checks before you rely on it

- **It is very new.** The repository is less than two months old and ships releases almost daily. At the time of writing it had 1,553 open issues and pull requests. That number includes feature requests and pull requests, not just confirmed bugs, but it shows how quickly the project is moving.
- **The Windows installer is unsigned.** The README warns that Microsoft Defender and other antivirus tools may flag the download as a trojan and calls the warning a false positive. Code signing through SignPath Foundation is still pending. Every release links VirusTotal scans, so check them and make your own judgement.
- **Look-alike download sites exist.** The README says `rustyfiles.org` is not the project's site and served a copy containing a hidden cryptocurrency miner. Download only from GitHub Releases, `rustyfiles.com`, Scoop, Homebrew or the SourceForge mirror listed by the project.
- **Parts of the code are AI-written.** The README says so openly: much of the code is written with AI coding tools, while one developer decides what ships, tests changes and runs more than 4,000 automated tests before each push. The source is open for review under the MIT licence.
- **The benchmarks come from the author.** Run the built-in speed test on your own hardware before treating the numbers as representative.
- **Shell integration is optional and partly experimental.** Replacing File Explorer as the default manager is reversible. Running Rustyfiles as the Windows shell is still marked experimental, so leave it off on a work machine unless you have tested it thoroughly.

## Frequently asked questions

### Is Rustyfiles safe to install?

The code is open source and each release links VirusTotal scans. The Windows installer is not code-signed yet, so antivirus warnings are possible and you should only download it from the official sources listed in the README.

### Does Rustyfiles replace File Explorer completely?

It runs alongside File Explorer. You can optionally make it the default file manager, which makes folders and `Win+E` open in Rustyfiles and can also take over Open and Save dialogs. Turning that setting off or uninstalling the app returns those actions to Explorer.

### Is there a macOS or Linux version?

Yes. The macOS beta supports macOS 26 on Apple silicon and Intel and is signed and notarised. The Linux beta ships `.deb`, `.rpm` and AppImage packages on the Releases page. Some Windows-only features, such as the Dock, DirectLook and HyperSearch, are missing from the Mac build; Linux is earlier still.

### Does Rustyfiles work on Windows 10?

The README recommends Windows 11. It says Rustyfiles runs on Windows 10 as well, but is tested less there, and some Windows 11 visual effects fall back to plainer ones.

### Does it send any data?

The privacy policy says there is no telemetry, analytics, crash reporting or account system. The app checks GitHub for updates while automatic updates are enabled, and that check can be turned off. Optional features that use the network, such as Ferry or weather in the Dock, are listed in the policy with their off switches.

### Is it really free?

Yes. Rustyfiles is MIT-licensed, with no paid tier and no advertising. Donations through GitHub Sponsors and Buy Me a Coffee are optional.

## The real lesson

Rustyfiles is worth watching for one reason beyond its feature list: it treats disk I/O as background work and keeps the window thread free. That is the same reason a slow network folder should not be able to freeze a desktop app, and it is a useful test for any internal tool that touches files, cloud storage or remote systems.

If you are considering a switch, install it on a test machine, run the built-in speed test against your own folders, read the open issues and decide whether an unsigned, fast-moving project fits your risk tolerance. The architecture is impressive. The maturity is still catching up.
