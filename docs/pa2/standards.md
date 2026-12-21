# GEO-19 · Standards review

GeoGuide uses two international standards to review the design. The table describes what the team can check today. A formal conformity assessment is outside this review.

| Reference | What to check | Evidence and next action |
|---|---|---|
| [ISO/IEC/IEEE 29148:2018](https://www.iso.org/standard/72089.html) | Every requirement needs a stable ID, a reason and a way to verify it. | Sections 6.3–6.4 contain 26 IDs. [The matrix](srs-traceability.csv) links them to TC-01–26. FR-03 requires a calibrated threshold. Freeze its value before evaluation and check scores below, at and above it. |
| 29148, verification | A refusal and an accurate answer measure different things. | For FR-07, count refusals on unsupported questions separately from supported claims on answerable questions. Record denominators. The small demonstration cannot validate the full thresholds. |
| [ISO/IEC/IEEE 42010:2022](https://www.iso.org/standard/74393.html) | Identify the people who need each view and their concerns. | Tourists need recovery after failed scans (UC3). Editors need traceable sources (UC12). Developers need data boundaries and failure paths. Use sections 7.2–7.5 and the [ERD](../../diagrams/pa2/data.svg). |
| 42010, consistency | Check that decisions and data exchanges match the views. | ADR-01 requires a place ID and language. ADR-02 needs a source or a refusal. Show these in the sequence view under GEO-20. Mark external processing on the container view. |

## Kazakhstan

[Law No. 94-V on Personal Data and Their Protection](https://adilet.zan.kz/eng/docs/Z1300000094) is relevant when a photo, visit, account or message identifies a person. Review the current official text before using visitor data. Check consent and purpose, storage location, protection and cross-border transfers, particularly Articles 7–8, 12, 16 and 22. Confirm the legal basis and retention period with the university.

For FR-17, explain access before the OS prompt and offer search if GPS is denied. For NFR-02, discard the raw scan after processing by default. Keep reference images separate and record rights. Exclude precise location and photos from language-model requests. Redact personal details before saving feedback. Verify deletion with a storage and log inspection.


## National standards

The applicability of Kazakhstan national standards, including ST RK 34.015-2002, will be reviewed with the project supervisor. Relevant requirements will be incorporated into the project documentation where applicable.
