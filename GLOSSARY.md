# Tarana.ai

Tarana.ai plans trips and food stops around live traffic and weather. This glossary fixes the words for the planning domain so code, UI copy, and discussion mean the same thing.

## Language

**Itinerary**:
A day-by-day plan document: a title, days, and timed activities for one city.
_Avoid_: trip (a trip is the real-world journey; an Itinerary is its plan), plan (see **Plan**)

**Saved Trip**:
An **Itinerary** the user persisted so they can revisit, edit, or re-share it later.
_Avoid_: saved itinerary

**Plan**:
A generation session in Explore that produces an **Itinerary**, then calculates one **Route** per day.
_Avoid_: using "plan" for the **Itinerary** document itself

**Route**:
The calculated path for one day of an **Itinerary**, with traffic and travel times for its stops.
_Avoid_: itinerary (an Itinerary spans all days; a Route covers one day)

**Saved Meal**:
A persisted custom meal composition: chosen items, quantities, serving size, and the user's own notes.
_Avoid_: custom meal (that is only the display name pattern, such as "Custom Meal 3")

**Gala Credit**:
One unit of the daily generation allowance. Generating an **Itinerary** spends credits.
_Avoid_: token, credit point
