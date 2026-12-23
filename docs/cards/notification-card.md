---
title: M3 Notification Card
type: m3-notification-card
category: household
display: Notifications
summary: Persistent Home Assistant notifications displayed directly in a dashboard
table_order: 70
section_order: 70
---

Displays Home Assistant persistent notifications directly in a Lovelace dashboard.
The list refreshes when persistent notifications change. Each item shows its
title, message and creation date, and can be dismissed from the card.

```yaml
type: custom:m3-notification-card
title: Notifications
icon: mdi:bell-outline
max_visible: 10
show_dismiss: true
empty_message: No notifications
```

### Configuration options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | string | `Notifications` | Card heading |
| `icon` | icon | `mdi:bell-outline` | Header icon |
| `max_visible` | number | `10` | Maximum number of notifications shown |
| `show_dismiss` | boolean | `true` | Show a dismiss button for each notification |
| `empty_message` | string | `No notifications` | Message shown when there are no notifications |

This card reads Home Assistant's persistent-notification collection. It does
not collect mobile push notifications sent through `notify.*` services.
