# ADR-02 · Handling questions without verified information

**Proposed** · GEO-22 · FR-07, FR-08, NFR-05 · TC-07, TC-08, TC-22

## Context

Visitors may ask questions about ticket prices, opening hours or other details that are missing from the knowledge base. Providing incorrect information could affect their travel plans.

## Decision

The system will retrieve information according to [ADR-01](ADR-01.md).

When a single verified passage matches the question, the prototype will display the original text and its source. Users will be able to open the source and view the passage used.

If no relevant information is found or multiple passages match, the system will display the following message:

> I could not find this in the verified sources, so I will not guess.

Empty questions will require user input. If an external service is unavailable, the application will display an error message and offer a retry option.

## Alternatives

Using a language model to generate answers could improve the handling of differently worded questions. However, generated answers would require additional verification.

Returning the first matching passage was also considered, but it could provide unrelated information.

## Consequences

This approach makes it easier to verify answers and reduces the risk of providing incorrect information. However, some valid questions may remain unanswered when their wording differs from the stored text.

## Verification

The following scenarios will be tested:

- A question with a verified answer and an accessible source.
- A question about a missing ticket price.
- A question matching multiple passages.
- An empty question.
- An unavailable external service.
