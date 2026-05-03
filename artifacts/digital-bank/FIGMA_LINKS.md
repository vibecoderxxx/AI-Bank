# Digital Bank — Figma Deliverables (Task #4)

The Expo `digital-bank` artifact's screens have been transferred to Figma.
No app code was changed; this file captures the deliverables.

## Files

- **Design file — Digital Bank — App Screens**
  https://www.figma.com/design/5Az4dR26kDVcmUlMzLQ1YT
  Contains 12 mobile-viewport screen captures uploaded as labeled image
  frames on the default page.

- **FigJam flow — Digital Bank — Screen Flow**
  https://www.figma.com/board/vWV2HbVgI5110qJgAYN4Zu
  Contains one node per screen and arrows representing in-app navigation
  (tab bar, modals from Home, beneficiary linkage between Send/Request,
  Tikkie reachable from Chat and Home).

## Screen inventory

| #  | Label              | Route              | Source file                                  |
|----|--------------------|--------------------|----------------------------------------------|
| 01 | Home               | `/`                | `app/(tabs)/index.tsx`                       |
| 02 | Insights           | `/transactions`    | `app/(tabs)/transactions.tsx`                |
| 03 | Cards              | `/cards`           | `app/(tabs)/cards.tsx`                       |
| 04 | Rewards            | `/rewards`         | `app/(tabs)/rewards.tsx`                     |
| 05 | Profile            | `/profile`         | `app/(tabs)/profile.tsx` (hidden tab)        |
| 06 | Account Details    | `/account-details` | `app/account-details.tsx` (modal)            |
| 07 | Send Money         | `/transfer`        | `app/transfer.tsx`                           |
| 08 | Request Money      | `/request-money`   | `app/request-money.tsx`                      |
| 09 | Add Beneficiary    | `/add-beneficiary` | `app/add-beneficiary.tsx` (modal)            |
| 10 | Notifications      | `/notifications`   | `app/notifications.tsx`                      |
| 11 | AI Assistant Chat  | `/chat`            | `app/chat.tsx`                               |
| 12 | Tikkie             | `/tikkie`          | `app/tikkie.tsx`                             |

## How it was produced

1. Each route was screenshotted at the mobile viewport (402×874) against
   the running Expo dev server.
2. A label header bar was composited onto each capture with ImageMagick
   so the Figma layer name and the on-canvas image both carry the screen
   name.
3. The Figma design and FigJam files were created via the Figma MCP
   (`createNewFile`), screenshots uploaded via `uploadAssets`, and the
   navigation diagram generated via `generateDiagram` with a Mermaid
   graph describing tab interconnects, modals, and cross-links.
