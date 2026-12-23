---
title: M3 Humidifier Card Mini
type: m3-humidifier-card-mini
category: household
display: Humidifier Mini
summary: Compact humidifier controls with target humidity, modes and optional fan and tank readings
table_order: 13
section_order: 33
---

A compact companion to the full Humidifier Card, following the Climate Card Mini layout. It is designed for Home Assistant `humidifier.*` entities and leaves the full card unchanged.

```yaml
type: custom:m3-humidifier-card-mini
entity: humidifier.living_room
```

The card shows current and target humidity, power state and available modes. Use the minus and plus controls to adjust the target. Modes are read from `available_modes` and sent with `humidifier.set_mode`.

### Optional entities

```yaml
type: custom:m3-humidifier-card-mini
entity: humidifier.living_room
fan_entity: fan.humidifier
tank_entity: sensor.humidifier_tank
humidity_step: 1
```

- `fan_entity`: optional `fan`, `select` or `input_select` used for fan speed.
- `tank_entity`: optional sensor or binary sensor displayed as a tank reading.
- `controls` and `sensors`: optional chips.
- `min_humidity`, `max_humidity` and `humidity_step`: override the target range and increment.

The visual editor supports entity, name, icon, fan and tank entities, target range, glass background, active fill, colours, radius and animation. The original `custom:m3-humidifier-card` is separate and is not modified.
