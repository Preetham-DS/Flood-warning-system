# Karnataka Flood Watch

Build a High-Fidelity Frontend Prototype: AI-Driven Flood Warning & Community Response System

Create a polished, modern, responsive frontend prototype for an AI-driven flood early-warning and community response platform focused on Karnataka, India.

The project is currently a frontend-only presentation prototype. Do NOT build a real backend, database, ML model, authentication system, or real notification infrastructure yet. Use realistic mock data and simulated interactions, but structure the frontend cleanly so real APIs, ML predictions, location services, databases, and notification systems can be integrated later without redesigning the application.

The application should feel like a real public safety platform, not a generic analytics dashboard or a simple weather application.

1. Core Product Concept

The system combines:

Rainfall data

Weather/forecast data

Water-level information

Historical rainfall and flood data

Soil/environmental conditions

Geographic information

Historical flood patterns

AI/ML-based flood-risk prediction

Location-aware warnings

Community-generated reports

Emergency information

The system analyzes these inputs and communicates understandable, localized flood-risk information to citizens.

The central concept is:

Monitor → Analyze → Predict → Warn → Respond

The primary audience is the general public and local communities, including elderly users and people who may have limited technical knowledge.

The application should therefore prioritize:

Simplicity

Accessibility

Clear warnings

Location-specific information

Kannada language support

Mobile usability

Easy-to-understand explanations

2. Geographic Scope

Focus the prototype on Karnataka, India.

Use realistic Karnataka locations and districts in the mock data.

Include examples such as:

Bengaluru Rural

Bengaluru Urban

Mysuru

Kodagu

Hassan

Shivamogga

Chikkamagaluru

Dakshina Kannada

Udupi

Belagavi

Kalaburagi

Raichur

Tumakuru

Kolar

Chitradurga

The map should visually communicate different flood-risk levels across Karnataka.

Do not imply that the displayed mock data is real-time data.

Clearly structure the application so real geographical and environmental datasets can replace the mock data later.

3. Overall Visual Design

Create a professional public-safety interface.

Avoid making it look like:

A generic SaaS dashboard

A cryptocurrency dashboard

A futuristic cyberpunk interface

An overly decorative AI website

A simple weather application

Instead, combine:

modern emergency-management interface + accessible public-service application + professional data visualization.

Use:

Clean typography

Strong visual hierarchy

Spacious layouts

Rounded but professional cards

Subtle borders and shadows

Clear status indicators

Professional charts

Accessible warning colors

Risk colors:

LOW → Green

MODERATE → Yellow

HIGH → Orange

CRITICAL → Red

Never rely only on color. Always display the text label as well.

For example:

HIGH RISK

not just an orange circle.

4. Light and Dark Mode

Implement a complete theme toggle.

Users should be able to switch between:

Light Mode
and
Dark Mode

The entire interface must respond correctly to the selected theme.

The risk colors must remain readable and accessible in both modes.

Store the selected theme during the session.

Include a visible theme toggle in the header/profile/settings area.

5. Language Support

Implement a language switcher:

English | ಕನ್ನಡ

The public-facing interface must support both languages.

When Kannada is selected, translate:

Navigation

Buttons

Labels

Risk levels

Alerts

Emergency instructions

Location information

Notification content

Help text

User-facing explanations

Use natural, simple Kannada appropriate for general public use.

Do not use overly technical Kannada.

The application should be designed so additional languages can be added later.

The language selector should be clearly visible.

6. Accessibility

This is a public safety application.

Prioritize accessibility.

Use:

Large readable typography

Strong contrast

Clear icons

Simple language

Large warning indicators

Clearly labeled buttons

Keyboard accessibility

Screen-reader-friendly semantic structure

Text labels alongside icons

Responsive mobile design

Emergency information should never depend solely on color.

For example:

🔴 CRITICAL

rather than only showing a red indicator.

Make important warnings visually obvious without becoming visually overwhelming.

7. Responsive / Mobile-First Design

The application must work well on:

Mobile phones

Tablets

Laptops

Desktop monitors

The mobile interface is especially important because citizens may receive warnings primarily on their phones.

Desktop:

Use a sidebar navigation.

Mobile:

Use a compact header and bottom navigation or an appropriate mobile navigation pattern.

Make emergency warnings and important actions easy to access with one or two taps.

8. Application Navigation

Create the following primary sections:

Home

Risk Map

Predictions

Alerts

My Area

Community

Emergency

Insights

About

Also include:

Notification center

Language switcher

Light/dark mode

Location selector

User preferences

9. HOME PAGE — "Am I Safe?"

This is the most important screen.

The homepage should immediately answer:

What is my current flood risk?

At the top show the user's selected/current location.

Example:

📍 Hosur, Karnataka

Then a large risk card:

CURRENT FLOOD RISK

HIGH

78% flood probability

Show:

Risk increasing over the next 3 hours

Then display key conditions:

Rainfall: 86 mm

Water Level: 3.8 m

Forecast Rainfall: 126 mm

Soil Moisture: 74%

Temperature: 24°C

Humidity: 88%

Use realistic but clearly mock data.

Add a large interactive Karnataka risk map.

Below the map show:

What should you do?

For HIGH risk:

"Flood risk is high in your area. Avoid low-lying locations, avoid unnecessary travel, keep essential items ready, and monitor official warnings."

For CRITICAL:

"Immediate flood danger may be present. Move to a safer location and follow official emergency instructions."

The exact recommendation should change based on the mock risk level.

10. RISK MAP PAGE

Create a large interactive map focused on Karnataka.

Use an appropriate mapping library/component such as Leaflet if available.

Display:

Karnataka boundary

District-level risk

Risk markers

Important water bodies/rivers where appropriate

Selected location

Risk legend

Risk levels:

🟢 LOW
🟡 MODERATE
🟠 HIGH
🔴 CRITICAL

When the user clicks a district/location, display a detailed information panel.

Example:

Hosur

Risk Level: HIGH

Flood Probability: 82%

Rainfall: 94 mm

Water Level: 3.8 m

Forecast Rainfall: 126 mm

Risk Trend: Increasing

Expected Risk Window: 2–4 hours

Include a button:

View Detailed Prediction

The map should feel like a central feature of the product.

11. PREDICTIONS PAGE

Create a dedicated AI Flood Prediction interface.

Header:

AI Flood Prediction

Show:

Flood Probability: 82%

Risk Level: HIGH

Prediction Window: Next 24 Hours

Create a professional line/area chart showing predicted flood-risk probability over time.

Example:

Now → 3h → 6h → 12h → 18h → 24h

Show the risk increasing or decreasing over time.

Include a section:

Factors Influencing Prediction

Show visual contribution indicators for:

Current Rainfall

Forecast Rainfall

Previous Rainfall

Water Level

Soil Moisture

Historical Flood Pattern

Terrain/Elevation

Example:

Rainfall — 82% influence

Forecast Rainfall — 73%

Water Level — 68%

Soil Moisture — 51%

Historical Pattern — 45%

These are demonstration values only.

Clearly structure the UI so the real ML model can later provide these values.

Also include:

Prediction Explanation

Use simple public-facing language:

"Heavy rainfall combined with rising water levels has increased the predicted flood probability for this area."

Do not expose complex machine-learning terminology to normal users.

12. ALERTS PAGE

Create a dedicated warning center.

At the top show active alerts.

Support three alert levels:

ADVISORY — LOW/MODERATE

"Flood risk is increasing. Stay informed."

WARNING — HIGH

"High flood probability detected. Avoid low-lying areas and prepare for possible evacuation."

CRITICAL

"Immediate flood danger detected. Move to a safer location and follow official emergency instructions."

Each alert should contain:

Severity

Location

Time issued

Reason

Expected timeframe

Recommended action

Status

Include an alert history section.

Example:

Critical — Hosur — Active

High — Bengaluru Rural — Active

Moderate — Mysuru — Resolved

13. LOCATION-AWARE NOTIFICATION SYSTEM

This is an important core feature.

Create a simulated notification system that demonstrates how the application would warn users when their area becomes high risk.

Users should be able to:

Enable location-based alerts

Select a district manually

Select a local area

Enable/disable notifications

Choose alert levels

Example onboarding:

Set Your Location

"Allow location access"

OR

"Select your location manually"

Fields:

District

Taluk

Village / Area

Then:

Enable Flood Alerts

For the prototype, simulate notifications.

Example notification:

🔴 CRITICAL FLOOD WARNING

"Flood probability has increased significantly in your area."

Location:

Hosur, Karnataka

Flood Probability:

84%

Expected:

Within 2 hours

Recommended Action:

Move away from low-lying areas and follow local emergency instructions.

The notification center should be accessible through a bell icon in the header.

Show unread notification count.

14. NOTIFICATION CENTER

Create a notification dropdown/page.

Example:

Notifications

🔴 Critical Flood Warning
Your area — 10:42 AM

🟠 Flood Risk Increasing
Your district — 9:15 AM

ℹ️ Weather Update
Heavy rainfall expected — 8:30 AM

Allow:

Mark as read

Mark all as read

View alert details

The notification content must also be translated into Kannada when Kannada mode is selected.

15. KANNADA EMERGENCY WARNINGS

This is a major accessibility feature.

When Kannada is selected, demonstrate the same warning in Kannada.

Example:

ತೀವ್ರ ಪ್ರವಾಹದ ಎಚ್ಚರಿಕೆ

"ಮುಂದಿನ 2 ಗಂಟೆಗಳಲ್ಲಿ ನಿಮ್ಮ ಪ್ರದೇಶದಲ್ಲಿ ಪ್ರವಾಹ ಉಂಟಾಗುವ ಸಾಧ್ಯತೆ ಹೆಚ್ಚಾಗಿದೆ."

"ದಯವಿಟ್ಟು ಸುರಕ್ಷಿತ ಸ್ಥಳಕ್ಕೆ ತೆರಳಿ ಮತ್ತು ಅಧಿಕೃತ ತುರ್ತು ಸೂಚನೆಗಳನ್ನು ಅನುಸರಿಸಿ."

Make Kannada warning text large and highly readable.

Include an optional button:

🔊 ಕೇಳಿ / Listen

This represents a future text-to-speech feature for elderly and visually impaired users.

If practical, implement browser text-to-speech for Kannada and English; otherwise provide the UI and structure for future implementation.

16. MY AREA PAGE

Create a personalized location page.

Example:

My Area

📍 Hosur, Karnataka

Current Risk:

HIGH — 78%

Show:

Current rainfall

Water level

Forecast

Flood probability

Risk trend

Nearby risk areas

Nearby emergency locations

Active alerts

Create a 6-hour risk timeline:

Now — HIGH

+2h — HIGH

+4h — CRITICAL

+6h — CRITICAL

Allow the user to change their selected area.

17. COMMUNITY PAGE

This is a key differentiating feature.

The platform should allow citizens to contribute local information.

Create:

Report an Issue

Users can report:

Flooded road

Rising water

Blocked drainage

Fallen tree

Damaged infrastructure

People needing assistance

Other emergency situation

Create a simple reporting form:

Location

Issue Type

Description

Optional photo upload

Submit Report

Also create a community report feed.

Example:

Waterlogging reported

📍 Electronic City

12 minutes ago

7 people confirmed this report.

Buttons:

Confirm Report

View Location

Use realistic mock community reports.

This should visually communicate:

Citizen → System

rather than only:

System → Citizen

18. EMERGENCY PAGE

Create a dedicated emergency assistance page.

Include:

Emergency Contacts

Use clearly labeled mock entries and indicate that these are demonstration values.

Nearby Safe Locations

Show:

Shelter

School

Community center

Relief center

Evacuation Information

Show recommended safe routes conceptually.

Flood Safety Guide

Include concise sections:

Before a Flood

During a Flood

After a Flood

Make this information available in English and Kannada.

Do not fabricate real emergency contact numbers or claim mock locations are operational.

Clearly mark demonstration data where necessary.

19. INSIGHTS PAGE

Create a data/insights section for users who want more information.

Include:

Rainfall Trends

Chart showing recent rainfall.

Historical Comparison

Compare current rainfall against historical average.

Example:

"Current rainfall is 34% above the historical average."

District Risk Comparison

Show Karnataka districts ranked by flood risk.

Water-Level Trends

Chart showing rising/falling water levels.

Seasonal Patterns

Show historical flood/rainfall trends.

Use realistic mock data.

Structure these components so they can later consume real datasets.

20. ABOUT / SYSTEM PAGE

Create an About page explaining the proposed system.

Show the conceptual workflow:

Data Collection

↓

Data Processing

↓

AI/ML Flood Prediction

↓

Risk Assessment

↓

Location-Based Warning

↓

Community Response

Include data sources as conceptual cards:

Rainfall Data

Weather Forecast

Water-Level Data

Historical Data

Geographic/Terrain Data

Community Reports

Also show:

System Status

Weather Data — Connected (Demo)

Rainfall Data — Connected (Demo)

Water-Level Data — Connected (Demo)

AI Prediction Engine — Running (Demo)

Community Reporting — Available

Make it clear that these are prototype/demo connections.

21. DATA ARCHITECTURE

Do not implement the backend yet.

However, organize the frontend code so that mock data is separated from UI components.

Create a clear mock-data/service layer.

The future architecture should be easy to evolve into:

Frontend

↓

Backend API

↓

Data Processing

↓

ML Prediction Engine

↓

Database / External APIs

The frontend should not be tightly coupled to hardcoded values inside components.

22. Mock Data

Use realistic demonstration data for Karnataka.

Include multiple districts with different risk levels.

For example:

Hosur — HIGH — 82%

Kodagu — MODERATE — 57%

Mysuru — LOW — 22%

Shivamogga — HIGH — 76%

Udupi — CRITICAL — 91%

Bengaluru Rural — MODERATE — 48%

These are fictional demonstration values.

Add timestamps such as:

"Updated 10 minutes ago"

but clearly keep them as prototype data.

23. Interactions

The prototype should feel functional.

Implement:

Navigation between pages

District selection

Location selection

Map selection

Risk detail panels

Notification dropdown

Mark notifications as read

Language switching

Theme switching

Alert filtering

Prediction chart interactions

Community report submission using mock state

Emergency information navigation

"View Prediction" actions

"Enable Alerts" interaction

Mobile responsive navigation

Avoid dead buttons wherever possible.

If an action is not actually connected to a backend, simulate the interaction and provide appropriate UI feedback.

24. Design Quality

The final result should look presentation-ready.

Pay particular attention to:

Consistent spacing

Typography

Icon consistency

Card hierarchy

Chart quality

Map presentation

Responsive behavior

Empty states

Loading states

Error states

Warning states

Accessibility

Light/dark themes

English/Kannada layouts

Avoid excessive animations.

Use subtle transitions only where useful.

The interface should look credible enough to demonstrate to engineering faculty as a serious proposed system.

25. Important Product Principle

The application must communicate this distinction:

A normal weather application says:

"It is raining."

Our system should communicate:

"Based on multiple environmental factors and AI analysis, flood risk in your area is increasing, and here is what you should do."

A normal monitoring system says:

"Water level = 3.8 m."

Our system says:

"Water level is rising, the predicted flood probability is 82%, and your area may reach critical risk within the next few hours."

A normal alert system broadcasts warnings.

Our system should provide:

localized + predictive + accessible + community-driven warnings.

26. Technical Expectations

Use a modern frontend stack suitable for later development.

Prefer:

React

TypeScript

Tailwind CSS

Component-based architecture

Reusable UI components

Chart library

Interactive mapping library

Clean state management

Use a maintainable folder/component structure.

Do not introduce unnecessary technologies.

Do not build a backend.

Do not implement real authentication.

Do not require API keys.

Do not depend on paid external services for the prototype.

Use mock data wherever real services would otherwise be required.

27. Final Goal

The final prototype should allow us to demonstrate this scenario during our project presentation:

A citizen opens the application.

The system identifies/selects their Karnataka location.

The citizen sees the current flood risk.

They open the Karnataka risk map.

They inspect their area's prediction.

The AI prediction shows increasing flood probability.

The system generates a high/critical flood warning.

The citizen receives a location-based notification.

The citizen switches the interface to Kannada.

The warning is displayed clearly in Kannada.

The citizen views emergency guidance.

The citizen can submit a local flood report.

The report appears in the community feed.

The citizen can view nearby safe locations/emergency information.

The application should make this complete Monitor → Predict → Warn → Respond workflow visually obvious.

Build this as a high-quality, presentation-ready frontend prototype, with realistic mock data and clean architecture for future integration with our actual AI model, APIs, datasets, and notification services.

Do not reduce the scope to a generic dashboard. The defining characteristics of the product are:

AI prediction + Karnataka-specific flood risk + location-aware warnings + Kannada accessibility + community reporting + emergency response.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c7814a96-208e-4d3b-abb4-4b843ab5506b).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
