# M3 Notification Card

Displays Home Assistant **persistent notifications** directly in a Lovelace dashboard. It refreshes when the persistent-notification collection changes and supports dismissing individual notifications.

## YAML

```yaml
type: custom:m3-notification-card
title: Notifications
icon: mdi:bell-outline
max_visible: 10
show_dismiss: true
empty_message: No notifications
```

| Option | Default | Description |
| --- | --- | --- |
| `title` | `Notifications` | Card heading |
| `icon` | `mdi:bell-outline` | Header icon |
| `max_visible` | `10` | Maximum notifications shown |
| `show_dismiss` | `true` | Show a dismiss button on each notification |
| `empty_message` | `No notifications` | Text shown when the list is empty |

This card reads Home Assistant's `persistent_notification` collection. It does not collect mobile push notifications sent to companion apps or arbitrary `notify.*` services.
