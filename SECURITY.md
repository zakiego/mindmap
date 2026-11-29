# Security policy

Mindmap keeps your maps on your own device, and the desktop app installs its own updates, so a way to read someone's maps or ship them a fake update matters a lot. Thanks for looking.

## Reporting a vulnerability

Please don't open a public issue. Report it privately through GitHub: go to the [Security tab](https://github.com/zakiego/mindmap/security/advisories/new) and choose "Report a vulnerability". Only the maintainer sees the report.

Include what you found, how to reproduce it, and what an attacker could do with it. A proof of concept helps but isn't required. Add the Mindmap version (the desktop app's About menu) or say it's the web app.

Test against your own copy, not someone else's maps.

You'll get a reply within 7 days. Once a fix ships, the advisory is published with credit to you, unless you'd rather stay anonymous.

## Supported versions

Only the latest release gets security fixes. The web app always runs the latest commit on `main`.

## Scope

In scope:

- A `.mindmap` file that runs code, reads other files or crashes the app when opened
- Getting the desktop app to install an update that wasn't signed with the release key
- Reading another site's or another user's maps from the web app's storage

Out of scope:

- Bugs in MyGo, the browser or the operating system. Report those to their projects.
- The desktop app being unsigned. That's known, and the docs say how to open it.
- The marketing site and docs, unless they expose something sensitive.

## How Mindmap protects data

- Maps never leave your device. The web app keeps them in the browser's IndexedDB, and the desktop app saves `.mindmap` files where you choose.
- There's no account, no server-side storage and no analytics in the editor.
- Desktop updates are downloaded from GitHub Releases and checked against a public key built into the app before they install.
