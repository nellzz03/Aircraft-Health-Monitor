# AERIS Fleet Intelligence — Design Direction

## Three visual approaches considered

### 1. Flight Operations Instrumentation
**Very Brief Intro:** A high-trust aerospace control room influenced by maintenance logbooks, precision instruments, and airport operations displays. The interface is calm, light, dense with relevant detail, and built around scan-friendly operational signals.

**Probability:** 0.07

### 2. Midnight Hangar Console
**Very Brief Intro:** A dramatic low-light command interface with luminous telemetry curves and deep carbon surfaces. It makes monitoring feel immersive and technical, but is intentionally not selected for daily analyst use.

**Probability:** 0.04

### 3. Aviation Technical Journal
**Very Brief Intro:** An editorial technical-report treatment with generous margins, tabular data, and restrained typography. It would be very legible but less immediately expressive as an active system.

**Probability:** 0.08

## Chosen approach: Flight Operations Instrumentation

### Design Movement
**Aviation operations design**, drawing from aircraft maintenance documentation, mission-control consoles, and calibrated analog instrumentation.

### Core Principles
1. **Operational clarity before decoration:** Every visual element should earn its space by improving scanning, status recognition, or task flow.
2. **Evidence in layers:** Strategic KPIs sit first, followed by trends, then the detailed maintenance record beneath.
3. **Calibrated emphasis:** Navy anchors the interface; only health state colors claim stronger attention.
4. **Technical warmth:** Soft paper-white surfaces, hairline rules, and aircraft photography prevent the dashboard from becoming sterile.

### Color Philosophy
The application uses **AERIS Navy** as the authority color: dependable, physical, and specific to aviation engineering. Warm off-white gives tables and technical copy an archival, inspection-ready foundation. Muted sky blue represents monitoring, green represents normal operation, amber signals a maintenance watch, and restrained red isolates critical faults without turning the product into an alarm wall.

### Layout Paradigm
The dashboard is a **cockpit workbench**: a fixed dark navigation rail at the left, a compact operations bar across the top, and a modular analytic field that flows from fleet-level signals into aircraft action lists. The login screen uses an asymmetric visual stage — aircraft imagery occupies the wide field while the authentication card rests like an equipment label over the image.

### Signature Elements
1. A narrow vertical **status rail** in AERIS Navy with concise navigation and live-system context.
2. **Calibration lines** — short uppercase section labels, fine borders, and precise unit annotations used consistently across cards and tables.
3. An **engine contour illustration** and low-key aircraft image, grounding the data in physical machinery.

### Interaction Philosophy
Interactions should feel controlled and safe: selected states use a clear filled rail treatment; hover states lift by only a few pixels and reveal useful detail rather than adding spectacle. Filters, tabs, navigation, and table rows should respond in under 180ms with no ambiguous movement.

### Animation
On page load, the navigation rail appears first, followed by metric cards in a 40ms stagger. Trend lines draw in gently once. Hover and focus transitions use a 160ms custom ease-out; table rows tint rather than slide. A faint scanning line moves through the login hero only when reduced-motion preference permits. All nonessential motion is disabled for reduced motion.

### Typography System
**Barlow Condensed** delivers tightly tracked, uppercase headings that echo aircraft placards and technical manuals. **Manrope** provides a highly readable interface body, data labels, and prose. Headlines are weight 600–700; numeric KPIs use 700 with tabular lining; labels are 10–11px uppercase with deliberate tracking.

### Brand Essence
**AERIS turns aircraft-engine reliability data into clear, credible action for fleet maintenance teams.**

Personality: **precise, reassuring, engineering-led.**

### Brand Voice
Headlines are concise and evidence-led; CTAs name the operational outcome; microcopy is specific about system status.

> “Fleet health, resolved to the engine.”

> “Review 12 engines requiring a maintenance decision.”

### Wordmark & Logo
The wordmark uses compact, tracked Barlow Condensed capitals. Its companion mark is a **navy radial turbine**: nine tapered blades in a circular sweep, cut by one forward motion notch. The symbol is designed to work independently in the sidebar and browser icon.

### Signature Brand Color
**AERIS Navy — #062D59.**
