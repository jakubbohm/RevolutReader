# app-shell Specification

## Purpose

The frame every screen of the app sits in: a top bar with the app's name above the screen's content. Later changes add the account menu to it.

## Requirements

### Requirement: The app's screens sit under a top bar with the app's name
Every screen of the app, except the install hint (spec app-installation) and the sign-in, no-access and signed-out screens (spec sign-in), which show the app's name large in their middle instead, SHALL sit under a top bar that shows the app's name, "Tarjeta Papá", written exactly so (capital P, with the accent). The name SHALL be marked as Spanish, so a screen reader pronounces it in Spanish; it is the only text in the app that is not Czech.

#### Scenario: The top bar shows the app name
- **GIVEN** the app is opened from the Home Screen of an iPhone
- **AND** someone is signed in
- **WHEN** it shows its first screen
- **THEN** the top bar shows "Tarjeta Papá"
- **AND** the name is marked as Spanish

### Requirement: The top bar holds the account menu
When someone is signed in, the top bar SHALL hold an account menu, opened from a button labelled "Účet a odhlášení". The menu SHALL show "Přihlášený účet", the account's name and email address, and the item "Odhlásit se". It SHALL hold "Zapnout upozornění" above "Odhlásit se" only while notifications are offered there (spec notification-opt-in). Nothing else goes in it.

#### Scenario: The account menu shows who is signed in
- **GIVEN** Lucie Nováková, `lucie@example.com`, is signed in
- **AND** her browser cannot have notifications
- **WHEN** she opens the account menu in the top bar
- **THEN** it shows "Přihlášený účet", "Lucie Nováková" and `lucie@example.com`
- **AND** the one item "Odhlásit se"

### Requirement: The app says the server is waking up
When the app's first request, asking who is signed in, has no answer after 1.5 seconds, the app SHALL show "Server se probouzí" with "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty." under the top bar. It SHALL stay until what it waits for has arrived (the balance, or the sign-in screen when nobody is signed in), which then takes its place.

#### Scenario: A sleeping server shows the waking-up screen after 1.5 seconds
- **GIVEN** the phone keeps no balance
- **AND** the server takes 28 seconds to wake up
- **WHEN** the app is opened
- **THEN** after 1.5 seconds it shows "Server se probouzí" with "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty."
- **AND** once the server has answered, the balance takes its place

### Requirement: A wake that takes unusually long offers to try again
When the first request has no answer after 45 seconds, the waking-up screen SHALL add "Trvá to déle než obvykle. Zkontroluj připojení, nebo to zkus znovu." with the button "Zkusit znovu", which sends the request again and starts the 45 seconds over.

#### Scenario: A slow wake offers to try again after 45 seconds
- **GIVEN** the server does not answer
- **WHEN** the app has waited 45 seconds
- **THEN** the waking-up screen adds "Trvá to déle než obvykle. Zkontroluj připojení, nebo to zkus znovu." and "Zkusit znovu", which it did not show before
- **AND** tapping "Zkusit znovu" asks the server again

### Requirement: The waking-up screen tells the story of the card waking the server
Between its sentence and its bar, the waking-up screen SHALL show the app's card trying to wake a sleeping cloud, the server, with growing impatience, as the design draws it. The drawing SHALL be hidden from screen readers. Its story SHALL start when the screen appears and go on when the wait turns slow; "Zkusit znovu" SHALL start it over. In dark mode it SHALL take its dark colours, and under reduced motion it SHALL stand still.

#### Scenario: The waking-up screen shows the card waking the sleeping cloud
- **GIVEN** the phone keeps no balance
- **AND** the server takes 28 seconds to wake up
- **WHEN** the app is opened and 1.5 seconds pass
- **THEN** the drawing of the card and the sleeping cloud shows between "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty." and the bar
- **AND** a screen reader meets the screen's text only, not the drawing

#### Scenario: The cloud's story goes on when the wake turns slow
- **GIVEN** the server does not answer
- **AND** the waking-up screen shows the cloud's story under way
- **WHEN** 45 seconds have passed and the screen adds "Trvá to déle než obvykle. Zkontroluj připojení, nebo to zkus znovu."
- **THEN** the cloud's story goes on, without starting over

#### Scenario: "Zkusit znovu" starts the cloud's story over
- **GIVEN** the server does not answer
- **AND** after 45 seconds the waking-up screen offers "Zkusit znovu"
- **WHEN** "Zkusit znovu" is tapped
- **THEN** the cloud's story starts over from its beginning

#### Scenario: The cloud's story plays on the iPhone
- **GIVEN** the server sleeps
- **WHEN** the app is opened from the iPhone's Home Screen and shows the waking-up screen
- **THEN** the card knocks on the sleeping cloud, shakes it, rings the alarm clock and facepalms, as the design's storyboard shows, and the cloud turns grey when it grumbles
- **AND** from 26 seconds into the story, about 27.5 seconds after opening, the cloud keeps nodding off and jerking awake, until the data takes the screen's place

#### Scenario: In dark mode the cloud takes its dark colours
- **GIVEN** the iPhone is in dark mode
- **AND** the server sleeps
- **WHEN** the app is opened from the Home Screen and shows the waking-up screen
- **THEN** the card, the cloud and the desk show in the drawing's dark colours, on the dark card

#### Scenario: Under reduced motion the cloud stands still
- **GIVEN** the iPhone has Reduce Motion on
- **AND** the server sleeps
- **WHEN** the app is opened from the Home Screen and shows the waking-up screen
- **THEN** the drawing stands still on the cloud yawning

### Requirement: A kept balance shows at once
With a balance kept on the phone (spec account-balance), the app SHALL show it with its time as soon as it is opened, before any answer. While the server wakes up, the waking-up screen SHALL stand below it, in the list's place.

#### Scenario: A stored balance shows at once while the server wakes
- **GIVEN** the phone keeps a balance of 286,40 € read two hours ago
- **AND** the server takes 20 seconds to wake up
- **WHEN** the app is opened
- **THEN** it shows 286,40 € with "Aktualizováno před 2 h" at once
- **AND** after 1.5 seconds "Server se probouzí" below it

### Requirement: The app says when the phone is offline
When a request is due while the phone is offline, the app SHALL send nothing; when a request gets no answer at all, it SHALL count as offline. Either way the app SHALL say it is offline: with a kept balance, its header, the warning "Jsi offline" with "Zkusit znovu", and "Pohyby se načtou, jakmile budeš online." below; with none, only "Jsi offline" and "Zůstatek a pohyby se načtou, jakmile budeš online.". An answer with an error status is not offline.

#### Scenario: Offline with a stored balance shows it with the offline banner
- **GIVEN** the phone keeps a balance of 286,40 € read two hours ago
- **AND** the phone is offline
- **WHEN** the app is opened
- **THEN** it shows 286,40 € with "Aktualizováno před 2 h"
- **AND** the warning "Jsi offline" with "Zkusit znovu", and "Pohyby se načtou, jakmile budeš online."

#### Scenario: Offline with nothing stored says the balance loads once online
- **GIVEN** the phone keeps no balance
- **AND** the phone is offline
- **WHEN** the app is opened
- **THEN** it shows only "Jsi offline" and "Zůstatek a pohyby se načtou, jakmile budeš online." under the top bar
- **AND** it sends no request

### Requirement: The app loads again when the phone is back online
When the phone comes back online, the app SHALL repeat what was under way: asking who is signed in, or reading the balance. "Zkusit znovu" on the offline banner SHALL do the same at once.

#### Scenario: Coming back online loads what was waiting
- **GIVEN** the app shows that the phone is offline, with no balance kept
- **AND** Lucie is signed in, and the bank holds 286.40 EUR
- **WHEN** the phone comes back online
- **THEN** the app shows 286,40 €

### Requirement: A refresh with no answer counts as offline
A refresh that has no answer after 60 seconds SHALL end as offline: the balance stays shown and the warning "Jsi offline" appears. The first load has no such limit; it shows the slow waking-up screen instead.

#### Scenario: A refresh with no answer for 60 seconds counts as offline
- **GIVEN** Lucie sees 286,40 € on the account screen
- **AND** the server stops answering
- **WHEN** she taps "Obnovit" and 60 seconds pass
- **THEN** 286,40 € stays shown
- **AND** the warning "Jsi offline" appears

### Requirement: An unexpected answer to who is signed in
When the server answers the app's first request with anything the app does not expect (a server error, a hosting error page, an unreadable answer), the app SHALL show the error banner "Zůstatek se nepodařilo načíst" with "Zkus to prosím za chvíli." and "Zkusit znovu" under the top bar, below a kept balance if there is one. "Zkusit znovu" SHALL ask again.

#### Scenario: An unexpected answer to who is signed in shows a banner with a retry
- **GIVEN** the server answers who is signed in with an error of its own
- **WHEN** the app is opened
- **THEN** it shows the error "Zůstatek se nepodařilo načíst" with "Zkus to prosím za chvíli." and "Zkusit znovu"
- **AND** tapping "Zkusit znovu" asks the server again

### Requirement: The app keeps the server awake while it is on the screen
While the app is on the screen, it SHALL ask the server's health check when it comes on the screen and every 4 minutes after, without waiting for the answer, so the server does not fall asleep while the app is in use. It SHALL ask nothing while it is not on the screen.

#### Scenario: The app keeps the server awake while it is on the screen
- **GIVEN** the app is opened and stays on the screen
- **WHEN** 8 minutes pass, and then it stays in the background for 8 more
- **THEN** it asked the health check when it opened, after 4 minutes and after 8 minutes
- **AND** none while it was in the background

### Requirement: The app lets the server sleep when nobody uses it
After 30 minutes on the screen without a tap or a key press, the app SHALL stop asking the health check, and SHALL start again with the next tap or key press, so an app left open on a screen does not keep the server running.

#### Scenario: The app lets the server sleep after 30 minutes without use
- **GIVEN** the app is opened and stays on the screen
- **AND** nobody taps it or presses a key
- **WHEN** 40 minutes pass
- **THEN** the last health check it asked was the one at 28 minutes
- **AND** it asks again as soon as someone taps it
