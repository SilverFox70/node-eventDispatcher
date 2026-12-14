# Participant kit final review — December 3, 2026

**Four P2 gaps should be addressed before a measured participant session.** This is a local read-only review of the sealed prepared kit, not a participant run or authority to rewrite it. Original readiness checks remain valid for the type/lint/unit/stub conditions they tested. They did not establish the full exercise protocol or session custody workflow. No participant, timer, database/provider, push, publication or external synchronization was started. No fixes were applied to the sealed kit.

Reviewed kit: recorded through `coverage/nodedispatcher-ad1-participant-kit-active-root.txt`, archived SHA-256 `bd50e6887f1906ffcfc06c0b7f79032dc2010734ea072c5de323e7b4f4013762`. Starting reference remains `58f2ec6a54c2c825e204a3250c3853b29e12839d`. The [preparation journal](nodedispatcher-durable-adoption-session-kit.md) owns the earlier readiness and preservation receipt. New review root is recorded in ignored `coverage/nodedispatcher-ad1-kit-review-active-root.txt`; exact outcomes and preservation are in the review closeout receipt.

## K1 · P2 — The rule-change phase lacks a compatible matched task contract

Location: kit `participant/START_HERE.md:19`, `:28–30`; fixture `test/domain.test.ts:10`; shared `src/domain/rule-v2.ts:2`. The brief asks the developer to make a new limit current, but does not specify whether this means activating already-supplied v2 or editing its source. It prohibits changing the supplied tests. Those tests require an 80-character v2 input to remain valid; the shared parser accepts only rule IDs 1 and 2.

In a separate review copy, baseline units passed 6/6. A reasonable source change, v2 limit 80→60, then failed the fixed boundary test with INVALID_COMMAND (5 passed/1 failed). Exact restoration passed 6/6 again. Fresh-process profile inspection showed that the same shared edit changes **both** subjects’ v2 pins, while both v1 pins stay unchanged. The protocol uses one participant source workspace and gives no source-baseline reset/copy between subject phases, so the second subject can inherit the first subject’s changed rule/pins, not merely the participant’s learning.

Define one exact task and boundary: either explicitly activate the supplied v2 with unchanged expected limits/tests, or authorize a bounded source-evolution/test update with declared expected outcomes. Use separate verified starting copies per subject, or explicitly restore/capture their starting source baseline before the next phase. Keep v1 binding safety assertions. Otherwise task time and failures can measure incompatible instructions or different starting code instead of adoption. Evidence: `unit-baseline.log`, `unit-new-limit.log`, `unit-restored.log`, `pins-before.json`, `pins-after.json`, `rule-change-proof.json`. These are author-run DB-free review probes, not participant outcomes.

## K2 · P2 — The participant is told the injected failure before diagnosing it

Location: kit `participant/START_HERE.md:17–18`, contrasted with `facilitator/SESSION_GUIDE.md:25–29`. The participant brief says the facilitator will introduce an **accepted-but-lost reply**, then directs exact provider-evidence settlement. The facilitator protocol says to introduce the fault without explaining the diagnosis in advance, and the scorecard proposes observing diagnosis and safe-next-action reasoning.

The participant therefore receives a fact (provider acceptance) that the application-side observation is supposed to leave uncertain, plus the named failure and recovery route. A correct response cannot be counted as unprompted diagnosis under that protocol. Provide a symptom-only task and keep the injected mode/ground truth facilitator-only; retain general safety documentation. Alternatively explicitly label this as guided recovery and limit the resulting claims. No technical blinding or actor independence is inferred.

## K3 · P2 — Allowed instructions send the participant to prohibited evaluation material

Location: kit `participant/START_HERE.md:11`, fixture `README.md:11`, `CHECKPOINT.md:3`, and the supplied `results.md`. The brief allows the fixture README but excludes old evaluation summaries until both subjects finish. The README explicitly directs the reader to the results/coverage interpretation, and CHECKPOINT links the engineering results. Those results are present in the participant folder and disclose prior diagnoses, implementation fixes and the recommended next discovery step.

This is a conflicting permitted-reading path, not a demand for enforced security isolation. A participant following allowed guidance can accidentally incur reference/evaluation exposure or be marked assisted. Move evaluation/history pages and their forward links to the facilitator area, or clearly define a narrower allowed reading surface that does not direct them there. Keep original evidence separately preserved.

## K4 · P2 — The exposed custody commands do not implement the promised session closeout

Location: fixture `README.md:33–35`, `scripts/evidence.mjs:8`, `scripts/cleanup.mjs:1–21`, contrasted with kit `facilitator/SESSION_GUIDE.md:43–45` and participant brief `:30`. README still recommends the legacy evidence/cleanup scripts. The facilitator guide says these must not stand in for a new session seal, but supplies no alternative executable closeout path.

The evidence script stamps historical sourceHead `04c340d…` despite the kit reference `58f2ec6…` and a new participant index. It indexes only the participant-side source/artifacts/evidence and omits the sibling facilitator metadata, observations and event records. Cleanup validates that local seal and manifest/server identity, but never requires a verified recovery archive or records the promised final inventory.

An execution probe in the disposable review copy substituted **only the pg import** with an interceptor; all filesystem behavior was real, but no server existed and all SQL was intercepted. It confirmed the stale source stamp and omitted facilitator-record sentinel, then accepted four mock DROP statements with no backup-verification receipt. This is evidence about the script’s guards, **not a real DB cleanup or restore test**. The original kit was not executed or changed. Evidence: `custody-probe-result.json`, the two pg-substituted probe sources, `fake-pg.mjs`, `fake-drop-observations.jsonl` and probe logs.

Remove/disable misleading participant-facing custody commands and provide the facilitator with one concrete path that seals the actual starting/final index and observations, verifies the new recovery archive before any deletion, validates new server/container/manifests and checks the final database/role inventory. Preserve the legacy scripts as historical reference if needed.

## Disposition and unchanged boundaries

Participant selection/familiarity/order/date remaining unset is intentional, not a defect. No user or participant performance metric has been invented. Supplied library/runtime behavior was not reimplemented, admission stubs remain missing, no live session or DB was started, and the accepted 2919/consumer/restore evidence was not used as participant data. The rule mutation was restored in the review copy. Original kit/seal/archive and all earlier archives remain protected.

Recommended next action is a separate local kit revision addressing K1–K4, followed by DB-free task/reading/custody readiness checks and a new recovery archive. Retain the current sealed kit and review evidence. Do not start a participant to discover these protocol contradictions during the measured trial.

## Review custody closeout

Review evidence archive: local-only `coverage/nodedispatcher-ad1-participant-kit-review-20261203.tgz`, SHA-256 `095d0273022918649f3d4b865a729a4f73cb302165043df97e948e78a3a3ceec`; all 31 archived members byte-verified. Exact local receipt: `coverage/nodedispatcher-ad1-participant-kit-review-20261203-closeout.json`. After the probes and source restoration, all **5,124 protected files** and recorded permissions matched, including the original kit seal/archive, all older archives, 2919 evidence and checkpoint/restore history. Primary/checkpoint/reference/2919 refs and the original participant stub index remain unchanged. All 62 original kit compiled files match the restored review build. No participant/session/services, actual SQL deletion, fixes, commit, push, publication or Notion update.
