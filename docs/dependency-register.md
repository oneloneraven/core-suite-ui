# Dependency screening register

Every dependency and vendor this project uses, screened against the BDS
movement's
[consumer boycott priority targets](https://bdsmovement.net/Guide-to-BDS-Boycott)
and its
[No Tech for Oppression, Apartheid or Genocide campaign](https://bdsmovement.net/no-tech-oppression-apartheid-or-genocide)
(ADR-0002 (in the vault)). A PR
that adds a dependency or vendor adds its row.

Last checked against both lists on 2026-10-28.

| Dependency or vendor | Used for | Maintainer | On a list? | Decision |
|---|---|---|---|---|
| GitHub (repository, Actions, Dependabot, Projects) | Hosting the repository, CI, dependency updates and the project board | Microsoft | Yes | Free tier, industry standard, no viable alternative: allowed under the free-tool exception. Nothing is paid. |
| pnpm | Installing packages and running scripts | pnpm project (independent open source) | No | Allowed |
| Vitest | Running unit tests | VoidZero Inc. | No | Allowed |
| Biome | Linting and formatting | Biome project (independent open source) | No | Allowed |
| TypeScript (`tsc`) | Type checking | Microsoft | Yes | Free, dev-only, no maintained non-Microsoft JavaScript type checker: allowed under the free-tool exception. |
