# Pre-Pilot User Research Summary

> **Data Notice:** The 12 survey responses analyzed in this document come from `data/survey_responses.csv` — a **simulated pre-pilot benchmark dataset** created alongside the MVP to demonstrate the research synthesis template and pipeline. Replace with live student interview notes and Google Form responses before publishing a real campus pilot report.

## 1. Methodology
- **Format:** Short structured pre-pilot questionnaire (12 responses across 1st–4th year students).
- **Focus:** Typical break windows, self-reported walk-in queue wait times, top pain points, and minimum features required to adopt a pre-ordering tool.

## 2. Quantitative Snapshot (`data/survey_responses.csv`)

| Metric | Result |
| --- | --- |
| Responses | 12 |
| Average self-reported wait time | 9.8 minutes (range: 6 to 15 min) |
| Peak break window | `12:10–12:30` (8 of 12 respondents, 66.7%) |
| Would use pre-ordering (`Yes`) | 10 of 12 (83.3%) |
| Would use pre-ordering (`Maybe`) | 2 of 12 (16.7%) |
| Would use pre-ordering (`No`) | 0 of 12 (0.0%) |

## 3. Top Pain Points Identified
1. **Queue length during lunch rush (5 of 12):** Most acute between `12:10` and `12:30`.
2. **Missing lectures or skipping meals (3 of 12):** Wait times exceed 10-minute breaks.
3. **Unpredictable wait & counter confusion (2 of 12):** Students cannot tell how long preparation will take before ordering.
4. **Sold-out items discovered too late (1 of 12)** and **cash change delays (1 of 12)**.

## 4. Product Decisions Driven by Research
- **Sub-60-second checkout:** Kept ordering on a single screen with sticky cart and default-selected next available slot.
- **Live `Sold Out` badges:** Built directly into the operator view so stockouts reflect immediately on the student menu.
- **UPI or Cash at pickup:** Avoided blocking MVP launch on payment gateway KYC while still solving change friction for the 70%+ UPI-preferring cohort.
- **Fixed 10-minute pickup slots with capacity caps:** Directly addresses the `12:10–12:30` bottleneck by balancing orders across adjacent windows.
