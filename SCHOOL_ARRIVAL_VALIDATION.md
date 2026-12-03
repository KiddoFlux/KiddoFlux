# School Arrival Validation

This guide explains how the app confirms that a driver has arrived at school. The check confirms the trip's arrival; it is not live tracking and does not confirm that a child is safe or has entered the school.

## Who can start a check

The signed-in driver must have a Firestore trip assigned to them for today, and the trip must be going to school. The app uses the school's coordinates from its Sibiu school list. If the trip, school, or coordinates cannot be identified, arrival validation cannot start.

Open **Confirmă sosirea la școală** from the Home screen. The app requests foreground location access while this screen is open. Camera access is needed only when a child on the trip requires a QR scan.

## What the app checks

### Proximity

The driver must stop within **50 metres** of the school for **10 continuous seconds**. To avoid counting an unreliable or moving location as a stop:

- Location accuracy must be 25 metres or better.
- If the phone reports speed, it must be no more than 1.2 m/s.
- The position must not drift more than 15 metres from the start of the stop.
- Location readings must be no more than 3 seconds apart.

If the phone moves, leaves the school radius, reports poor accuracy, drifts too far, or stops providing readings for too long, the 10-second timer starts over. A weak GPS signal can therefore delay confirmation.

### QR scan and age rules

The app calculates each child's age on the **trip date**, using the child's date of birth:

| Child's age on the trip date | Required checks |
| --- | --- |
| Under 12 | Proximity plus one barcode scan for that child |
| 12 or older | Proximity only |
| Date of birth missing or invalid | Proximity plus one barcode scan, as a safe fallback |

Each child who needs a scan is handled separately. Any barcode detected by the camera counts as a scan; the barcode content is not checked against the child's identity and is not stored. The scan and proximity check can be completed in either order. The trip is marked complete once proximity and all required scans have been recorded.

## What is saved

The trip stores:

- `qrConfirmatCopilIds`: IDs of children whose required QR scans were confirmed.
- `proximitateConfirmataLa`: when the proximity check was recorded.
- `sosireConfirmataLa`: when all requirements for the trip were complete.

The driver's location coordinates and route history are not saved. Location monitoring runs only in the foreground while the arrival screen is open, and stops when the proximity check succeeds or the screen closes. This feature does not send arrival notifications or missing-child alerts.

## If confirmation does not complete

- **No trip available:** Only today's Firestore school trip assigned to the signed-in driver can be validated.
- **Location permission denied or location services off:** Enable location access/services in the device settings, then retry.
- **Timer keeps restarting:** Stop within 50 metres of the school and wait for a stable, accurate GPS reading.
- **QR required:** Scan a barcode for each child under 12, or each child whose date of birth is missing or invalid.
- **School coordinates unavailable:** The app cannot verify proximity until it can match the trip's school to the Sibiu school list.

## Automated validation status

At implementation, the five focused arrival tests passed. They cover age rules, school-coordinate lookup, the 50-metre radius, the 10-second stationary requirement, and timer resets. Mobile and backend typechecks, targeted mobile ESLint, and `git diff --check` also passed. `npx expo lint` could not complete because of an Expo/ESLint version-check incompatibility. GPS and camera behavior still needs physical-device or simulator testing.
