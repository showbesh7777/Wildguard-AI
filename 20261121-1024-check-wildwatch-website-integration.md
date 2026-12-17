# WildGuard AI — public website integration check

Checked: 21 Nov 2026, on https://wildwatch-village-alerts.lovable.app (phone-sized screen).

## Pages
| Page | Result |
|---|---|
| Home `/` | Loads, correct title |
| Dashboard `/dashboard` | Loads |
| Connect Camera `/dashboard/connect` | Loads, QR codes shown (pairing code generated) |
| Connected Devices `/dashboard/devices` | Loads |
| Warnings `/dashboard/warnings` | Loads, past warning photos display |
| Settings `/dashboard/settings` | Loads |
| Alert phone sign-up `/alerts` | Loads |
| Camera page `/camera?code=…` | Loads |

No errors were shown in the browser console on any page.

## Connections
- Database: devices and warnings are read correctly on the public site.
- Photo storage: captured photos load as images through the website.
- QR code: built from the address the page is opened on, so on the public site it sends phones to the public camera page.

## Not checked
- A live photo capture on the public site (it would add a real warning and ring every alert phone).
- Sound, vibration and notifications on a real phone.

## Notes
- History still holds 2 test "elephant" warnings and test cameras from setup.
- A custom address (wildguardai.com) needs a paid plan, then Project settings → Domains → Buy new domain.
