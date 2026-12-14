# Adoption alignment

format: nodeflow.adoption-alignment / version 1

Level: offline structural alignment only. This report grants no runtime authority.

Bundle: equipment-starter / bundle-v1
semanticBundleDigest: f9efb6ef381531376c161ad4580a377022f95b794e010ef51fab9ea3fa30178d
descriptorDigest: ee2c520ad654fcfe683ff643850fe5ab251e32e038776efb8e1f79ffd3bc7212

Manifest/scenarios version2; rules/identities/provider version1.
Resource order meanings:
One equipment request within a trusted workspace, shared across all dispatch graphs.
Host locks the request row, checks expectedRevision and increments once in the admission transaction.

manifest.json: c1256de434343f7bc9049e5ed8fd6dd3a6ff96e4a1edfe23395af6c24ad8a21f
business-rules.json: 3048c289f12781b5d8f0a87602726a428e712e116e42ef8fe51d514555aa7010
identities.json: d75c9cea7ca87284a929429f74a8a49c368fadd9bf39db507a9314f67842f2b3
provider.json: 708580f5cea6ea7bea23af75fe633fdadeadf82f41899729c69898567098fb3e
graph.json: 8d5c0d61e28f7ddd649f373fc0c29e05be30e730be6e9bc18cec9509c8e84902
scenarios.json: 7de1965a053a49502a976d7d4aa3370ff3dfb4d8e69ed5894c0331e4cf6a6d47

policy → equipment.policy@1 → policy → automatic-boundary,reviewed-order,policy-reject,stock-reject,capacity-reject,review-approve,review-decline,invalid,forbidden
stock → equipment.stock@1 → stock → automatic-boundary,reviewed-order,policy-reject,stock-reject,capacity-reject,review-approve,review-decline,invalid,forbidden
capacity → equipment.capacity@1 → capacity → automatic-boundary,reviewed-order,policy-reject,stock-reject,capacity-reject,review-approve,review-decline,invalid,forbidden

Limits: one external delivery; no runtime, provider truth or business confirmation proof.
