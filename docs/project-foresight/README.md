# MetaPet Project Foresight

AST-DTE100 development branch for the shared MetaPet experience. The baseline is `0077f02`, tagged locally as `metapet-foresight-baseline`.

## Home and discovery

The Home link opens `/app` from the existing bottom navigation. The searchable activity directory connects to existing routes and keeps the companion status card. Classroom and Field navigation use the existing route policy. The directory and quick navigation share the MetaPet Home route; the directory entries live in `src/lib/metapetFeatures.ts`.

```mermaid
flowchart TD
  Nav["Home in bottom navigation"] --> Home["MetaPet Home"]
  Home --> Care["Care"]
  Home --> Play["Play and explore"]
  Home --> Create["Create"]
  Home --> Learn["Learn and investigate"]
  Play --> Compass["Existing compass and activities"]
  Home --> Search["Search across all activities"]
```

## Mirror World review

The three fictional scenes cover pressure and refusal, checking evidence, and fairness and repair. Each choice has an authored consequence and reflection, with an action for recovery where applicable. The scene state stays in the current page and has no effect on pet state, rewards or learning evidence. Help and exit are available at every stage.

```mermaid
flowchart TD
  Map["Choose a story"] --> Choice["Make a choice"]
  Choice --> Result["Consequence and reflection"]
  Result --> Repair["Ask for help or make amends"]
  Result --> Choice
  Repair --> Choice
  Choice --> Exit["Leave and clear scene state"]
  Result --> Exit
  Repair --> Exit
```

Run `npm run dev` and open `/app/mirror-world` for local adult review. For a protected Vercel Preview, set `METAPET_MIRROR_REVIEW=1` in the Preview environment. The source is visible in the repository and the preview setting is a release gate. Deployment Protection controls access to a hosted preview. The route is disabled in production and in schools-profile builds.

Australian review references include [eSafety’s best practice framework](https://www.esafety.gov.au/educators/best-practice-framework) and [online boundaries and consent resources](https://www.esafety.gov.au/educators/classroom-resources/online-boundaries-and-consent).

## AST-DTE100 release evidence

| Pillar | Evidence to review |
| --- | --- |
| Practicality | Home connects to existing activities and companion status. |
| Usability | Search accepts several terms and announces no results. |
| Explorability | Four intent groups provide a way to browse before searching. |
| Accessibility | Check keyboard focus, 44 px controls, zoom and screen readers on target devices. |
| Navigation | Check Home, browser Back and deep links on phone and desktop. |
| Ethics | Independently review all scenes for developmental suitability and safeguarding. |
| Foresight | Review the complete directory inventory and release gates before expanding scope. |
| Resilience | Verify offline cold starts and activity-specific resume across devices. |
| Interoperability | Validate portable saves and imports before revising their formats. |
| Evolution | Check legacy saves and classroom sessions before broader rollout. |

Complete the 100-point review only after collecting evidence for each pillar. The original design also calls for the broader settings, storage, offline, and identity work. Those systems require their own implementation, migration and verification passes. The Mirror World content is an adult review build pending independent educator and safeguarding review.
