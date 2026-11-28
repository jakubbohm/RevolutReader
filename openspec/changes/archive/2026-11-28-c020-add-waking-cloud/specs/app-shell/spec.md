## MODIFIED Requirements

### Requirement: The app says the server is waking up
When the app's first request, asking who is signed in, has no answer after 1.5 seconds, the app SHALL show "Server se probouzí" with "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty." under the top bar. It SHALL stay until what it waits for has arrived (the balance, or the sign-in screen when nobody is signed in), which then takes its place.

#### Scenario: A sleeping server shows the waking-up screen after 1.5 seconds
- **GIVEN** the phone keeps no balance
- **AND** the server takes 28 seconds to wake up
- **WHEN** the app is opened
- **THEN** after 1.5 seconds it shows "Server se probouzí" with "Když ho chvíli nikdo nepoužívá, usne. První načtení trvá asi půl minuty."
- **AND** once the server has answered, the balance takes its place

## REMOVED Requirements

### Requirement: A slow wake offers to try again
**Reason**: The slow variant moves from 30 to 45 seconds: 15 of 41 normal waits had their data only after 30 seconds, and every one had it by 39 (measured 2026-11-28 to the data, design.md D1). Its scenario's name holds the 30 seconds, and a modified requirement keeps its scenarios' names (OpenSpec 1.14.3), so the requirement is replaced.
**Migration**: "A wake that takes unusually long offers to try again" below, with its scenario "A slow wake offers to try again after 45 seconds".

## ADDED Requirements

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
