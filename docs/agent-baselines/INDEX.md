# Verification baselines

| Baseline | Tracked source | Applicability |
| --- | --- | --- |
| [schema12-master-20261202](records/schema12-master-20261202.md) | `7012bf358100db04af0de2ef7a20c57975c62f0c` | Isolated current master build/type/lint and PostgreSQL/packed baseline before schema-12 source changes |
| [fbp-pre-modernization-r2](records/fbp-pre-modernization-r2.md) | S00 merge4f350668083fe02c10ce53492d409e7c5c4adf8b | Historical dispatcher and dependency baseline; not a passing modern test suite |

Current adoption evidence is recorded separately in [S19 acceptance](../cursor_plans/fbp-slices/S19-execution.md). It does not rewrite the historical pre-modernization baseline or turn its known placeholder failure into a passing result.
